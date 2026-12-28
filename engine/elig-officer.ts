/**
 * The credit officer on a loan eligibility (DESK-ELIG): every ceiling a bank holds a loan to, side by side, and the one
 * that binds; whether the whole purchase is funded; what closing existing loans unlocks; what a rise in a floating rate
 * does; three arrangements that work; and how far each may slip. Each trial is the whole eligibility run again
 * (`elig-seat.ts`), the answers shown worked twice (`checkedEligibility`). Levels and caps: data/elig-officer.json.
 * Nothing here is a lender's norm. Pure, no DOM.
 */
import DATA from './data/elig-officer.json';
import { RBI_LTV, assetCost, buysOn, capOf, chargesIn, purposeRule, rateOf, type EligInput, type Eligibility, type LoanView } from './eligibility';
import { carriesAt, ceilTo, eligStep, floorTo, openLoans, priceOf, runElig, seatOf, withClosed, withSeat, type EligSeat, type EligSeatId } from './elig-seat';
import { incomeSupports } from './mend-elig';
import { leastWhole, rs, roomTone, type RoomTone } from './util';

const Q = DATA.queries, ROUND = 1000;
const ok = (n: number | undefined): n is number => n !== undefined && Number.isFinite(n);
const p1 = (n: number) => `${(Math.round(n * 10) / 10).toFixed(1).replace(/\.0$/, '')}%`;
/** Months in words: 14 years, 15 years 6 months. */
export const span = (m: number) => {
  const y = Math.floor(m / 12), r = Math.round(m % 12);
  return [y ? `${y} year${y === 1 ? '' : 's'}` : '', r ? `${r} month${r === 1 ? '' : 's'}` : ''].filter(Boolean).join(' ') || 'no time';
};

/** The case stands: the loan is within what the income, the property and the age allow, and the purchase is funded in full. */
export const eligStands = (r: EligRead) => r.loan <= r.eligible && (r.funding?.gap ?? 0) <= 0;
/** Months in short, as a tenure is written beside an EMI: 15y 6m, 18 yrs, 9m. */
export const tenure = (m: number) => { const y = Math.floor(m / 12), r = Math.round(m % 12); return y && r ? `${y}y ${r}m` : y ? `${y} yr${y === 1 ? '' : 's'}` : `${r}m`; };
/** What today's EMI would outlast, by whose income repays the loan. */
export const outlasts = (i: EligInput) => (i.loan === 'lrd' ? 'the end of the lease' : i.loan === 'pension' ? 'the age limit' : 'retirement');

/** The rise that the loan cannot take, said as the two ways to meet it, neither of which works (UX-101.1). */
function rateRiseSays(i: EligInput, r: EligRead, s: StressRow): string {
  const at = `At ${p1(s.ratePct)} (+${s.points}%)`, first = r.stepped ? 'first ' : '';
  // Tiers can fail in a later tier while the first instalment is inside the norm: the reading is then the loan that still fits.
  const over = s.foir > r.norm ? ` (${i.loan === 'lrd' ? 'EMI to net rent' : 'FOIR'} ${p1(s.foir)} > ${p1(r.norm)})` : ', and in a later period the EMI is more than the income supports';
  const raised = `${tenure(r.instalments)} raises the ${first}EMI to ${rs(s.emi)}${over}`;
  const held = r.stepped ? `${at}, keeping ${raised}.` : s.months === undefined ? `${at}, today’s ${rs(r.emi)} EMI would no longer cover the interest, while keeping ${raised}.`
    : s.pastAge && r.exit ? `${at}, keeping today’s ${rs(r.emi)} EMI would stretch the tenure to ${tenure(s.months)} (past ${outlasts(i)}), while keeping ${raised}.` : `${at}, keeping ${raised}.`;
  return `${held} A loan of ${rs(s.largest)} still fits.`;
}

// ---- The ceilings ----

export type CeilingId = 'income' | 'property' | 'age' | 'own';
export interface Ceiling { id: CeilingId; name: string; amount: number }
export interface Closure { k: number; who: number; emi: number; balance?: number; eligible: number; unlocks: number }
export interface StressRow { points: number; ratePct: number; emi: number; foir: number; largest: number; fits: boolean;
  /** Months from the loan's start at this rate with today's EMI held; none when that EMI no longer covers the interest,
   * or when the instalments are not one EMI (`stepped`), where nothing is said of it. */
  months?: number; pastAge: boolean;
  /** The rise leaves the loan unserviceable: today's EMI would run past the age limit, and an EMI that repays it within
   * that limit is over the most the income carries. A tenure that can still be extended, or an EMI that still fits, is not this. */
  breaks: boolean }
export interface Funding {
  price: number; charges?: number; cost: number;
  loan: number; own: number;
  /** Cost − loan − own money: nil or more to find; `spare` when the money in hand is more than needed. */
  gap: number; spare: number;
}
export interface EligRead {
  /** The most the income carries as if no income stopped with age (FOIR), what the property allows (margin and RBI's
   * bands), what is left once each income stops at its age, and the loan the borrower's own money supports. */
  ceilings: Ceiling[];
  /** The lowest of the income's, the property's and the age's. */
  eligible: number; binds: Exclude<CeilingId, 'own'>;
  /** The most the income carries before any limit by age, and after it. */
  income: number; aged: number; property?: number; ownCap?: number;
  /** The loan the readings below are for: the loan sought, else what the purchase needs, else the largest. */
  loan: number; asked: boolean;
  /** `emi` is the first instalment and `foir` its reading when `stepped` (tiers, a way picked). `months` run from the
   * loan's start, any wait for possession inside; `instalments` are the EMIs alone. */
  emi: number; months: number; instalments: number; interest: number; foir: number; norm: number; stepped?: true; ltv?: number; ratePct: number;
  longest?: number; exit: boolean;
  funding?: Funding;
  /** Paid each existing loan off alone, and all of them. */
  closures: Closure[]; closeAll?: { emi: number; balance?: number; eligible: number; unlocks: number; property: boolean };
  stress: StressRow[];
}

/** The largest loan the borrower's own money supports: what is left of it after the charges is the margin, on the
 * lender's margin and, for a home, on RBI's bands (a band's loan runs from the band below it to its own limit). */
export function ownCeiling(i: EligInput): number | undefined {
  const m = i.asset?.marginPct;
  if (!buysOn(i) || !ok(i.own) || !ok(m) || m <= 0) return undefined;
  // On a small home the charges are part of the cost, so they need no money of their own first.
  const left = Math.max(0, i.own - (ok(i.charges) ? Math.max(0, i.charges - chargesIn(i)) : 0));
  const bands = i.loan === 'home' && i.purpose && purposeRule(i.purpose).ltv !== false ? RBI_LTV.bands : [{ pct: 100 } as { upTo?: number; pct: number }];
  let best = 0, lo = 0;
  for (const b of bands) {
    const share = Math.min(b.pct, 100 - m) / 100, x = Math.min((left * share) / (1 - share), b.upTo ?? Infinity);
    if (x > lo) best = Math.max(best, x);
    lo = b.upTo ?? Infinity;
  }
  return floorTo(best, ROUND);
}

/** The whole purchase: the price and the charges against the loan and the money in hand. */
export function fundingOf(i: EligInput, loan: number): Funding | undefined {
  const price = assetCost(i);
  if (!buysOn(i) || price === undefined || !ok(i.own)) return undefined;
  const cost = price + (ok(i.charges) ? i.charges : 0), net = cost - loan - i.own;
  return { price, ...(ok(i.charges) ? { charges: i.charges } : {}), cost, loan, own: i.own, gap: Math.max(0, net), spare: Math.max(0, -net) };
}

/** Whether the officer reads this case: an answer is worked and an income or a rent repays the loan. */
const reads = (i: EligInput, e: Eligibility) => !e.provisional && !e.noCost && !e.dscr && e.main !== undefined && i.loan !== undefined;
const ages = (i: EligInput) => i.loan !== 'lrd' && i.loan !== 'pension';

interface Repaid { emi: number; months: number; instalments: number; interest: number; foir: number; norm: number; income: number; stepped?: true;
  /** The instalments after any wait for possession, in runs of one amount, and what one rupee lent grows to by then. */
  runs: { n: number; emi: number }[]; grown: number;
  /** Sums repaid at once beside the EMIs (at retirement, at the end, a bullet), each after its count of instalments. */
  sums?: { n: number; amount: number }[] }

/** What a run of instalments is worth at its start, at a monthly rate. */
const worthOfRuns = (runs: Repaid['runs'], r: number) => {
  let at = 1, sum = 0;
  for (const { n, emi } of runs) { const d = r > 0 ? Math.pow(1 + r, -n) : 1; sum += emi * at * (r > 0 ? (1 - d) / r : n); at *= d; }
  return sum;
};

/** What the sums repaid at once are worth where the instalments start. */
const worthOfSums = (sums: Repaid['sums'], r: number) => (sums ?? []).reduce((v, s) => v + s.amount / Math.pow(1 + r, s.n), 0);

/** The loan at this input repaid as the answer repays it. One EMI where one EMI carries it; else the way the answer
 * leads with (tiers, a rest repaid at retirement, the way picked), read at its first instalment, where the room is least. */
function repaid(i: EligInput, loan: number, flat = false): Repaid | undefined {
  const e = runElig({ ...i, wanted: loan }), w = e.wanted;
  if (!w || !w.stretches.length || loan <= 0) return undefined;
  const at = (s: { income: number; running: number; keep: number }, emi: number) => ({ foir: s.income > 0 ? ((s.running + emi) / s.income) * 100 : Infinity, norm: s.income > 0 ? ((s.income - s.keep) / s.income) * 100 : 0, income: s.income });
  const id = e.main && e.main !== 'emi' ? e.main : undefined, way = id ? e.ways[id]! : undefined;
  if (!flat && way && loan <= way.largest && (e.chosen || loan > (e.ways.emi?.largest ?? 0))) {
    // The tiers the page shows for this loan; else the way's own schedule, in proportion to the loan.
    const aim = id === 'tiered' && loan < way.largest ? w.aims?.firstLow ?? w.aims?.leastInterest : undefined, k = loan / way.largest;
    const runs: Repaid['runs'] = [];
    for (const n of aim ? aim.tiers.map((t) => ({ n: t.to - t.from + 1, emi: t.emi })) : way.schedule.rows.filter((x) => x.k > e.hold).map((x) => ({ n: 1, emi: x.paid * k }))) {
      const last = runs[runs.length - 1];
      if (last && last.emi === n.emi) last.n += n.n; else runs.push({ ...n });
    }
    if (!runs.length) return undefined;
    const base = rateOf(i).pct / 1200, sums = aim ? [] : way.schedule.rows.filter((x) => x.k > e.hold).map((x) => ({ n: x.k - e.hold, amount: (x.opening + x.interest - x.closing - x.paid) * k })).filter((x) => x.amount > 1);
    const emi = aim ? aim.first : Math.ceil(way.first * k - 1e-9);
    return { emi, months: way.months, instalments: way.instalments, interest: aim ? aim.interest : way.interest * k, ...at(w.stretches[0], emi), stepped: true, runs, ...(sums.length ? { sums } : {}), grown: e.hold ? (worthOfRuns(runs, base) + worthOfSums(sums, base)) / loan : 1 };
  }
  const s = w.stretches.reduce((a, b) => (b.room < a.room ? b : a)), n = w.months - e.hold, r = rateOf(i).pct / 1200;
  return { emi: w.emi, months: w.months, instalments: n, interest: w.interest, ...at(s, w.emi), runs: [{ n, emi: w.emi }], grown: e.hold && !w.bullets ? worthOfRuns([{ n, emi: w.emi }], r) / loan : 1, ...(w.bullets ? { stepped: true, sums: (e.bullets ?? []).filter((b) => !b.out && (b.at === 'end' || (b.month ?? Infinity) <= w.months)).map((b) => ({ n: (b.at === 'end' ? w.months : b.month!) - e.hold, amount: b.amount })) } : {}) };
}

const least = (...n: (number | undefined)[]) => Math.min(...n.filter(ok));
const cached = new WeakMap<Eligibility, EligRead | null>();
/** Every reading the desk, the papers and the workbook share, for the case as it stands. */
export function eligRead(i: EligInput, e: Eligibility): EligRead | undefined {
  const hit = cached.get(e);
  if (hit !== undefined) return hit ?? undefined;
  const r = readOf(i, e);
  cached.set(e, r ?? null);
  return r;
}
function readOf(i: EligInput, e: Eligibility): EligRead | undefined {
  const aged = incomeSupports(e);
  if (!reads(i, e) || aged === undefined) return undefined;
  const income = ages(i) ? Math.max(aged, carriesAt({ ...i, ageless: true })) : aged;
  const property = e.cap?.amount, ownCap = ownCeiling(i), eligible = e.ways[e.main!]!.largest;
  const binds = property !== undefined && property < aged ? 'property' : aged < income ? 'age' : 'income';
  const ceilings: Ceiling[] = [
    { id: 'income', name: i.loan === 'lrd' ? 'Rent' : i.loan === 'pension' ? 'Pension' : 'Income (FOIR)', amount: income },
    ...(property !== undefined ? [{ id: 'property' as const, name: 'Property (LTV)', amount: property }] : []),
    ...(ages(i) && aged < income ? [{ id: 'age' as const, name: 'Age at maturity', amount: aged }] : []),
    ...(ownCap !== undefined ? [{ id: 'own' as const, name: 'Own money', amount: ownCap }] : []),
  ];
  const price = assetCost(i), buys = buysOn(i);
  const need = buys && price !== undefined && ok(i.own) ? Math.max(0, price + (ok(i.charges) ? i.charges : 0) - i.own) : undefined;
  const asked = ok(i.wanted) && i.wanted > 0;
  const loan = asked ? i.wanted! : need !== undefined && need > 0 ? ceilTo(need, ROUND) : eligible;
  const at = repaid(i, loan);
  if (!at) return undefined;
  const ratePct = rateOf(i).pct, funding = fundingOf(i, Math.min(eligible, loan));
  // Paying off existing loans: the whole answer again without them.
  const open = openLoans(e), after = (ls: LoanView[]) => {
    const x = runElig(withClosed({ ...i, wanted: undefined }, ls.map((l) => l.k))), big = x.main ? x.ways[x.main]!.largest : eligible;
    return { eligible: big, unlocks: big - eligible, property: x.limit === 'property' };
  };
  const balance = (ls: LoanView[]) => { const b = ls.map((l) => i.loans?.[l.k]?.balance); return b.every(ok) ? { balance: (b as number[]).reduce((s, n) => s + n, 0) } : {}; };
  const closures = open.map((l) => { const a = after([l]); return { k: l.k, who: l.who, emi: l.counted!, ...balance([l]), eligible: a.eligible, unlocks: a.unlocks }; });
  const closeAll = open.length ? { emi: open.reduce((s, l) => s + l.counted!, 0), ...balance(open), ...after(open) } : undefined;
  const limit = e.horizon?.byExit ?? Infinity;
  const stress = [0, ...Q.ratePoints].map((points): StressRow => {
    const largest = points ? least(carriesAt(i, points), property) : eligible, r = (ratePct + points) / 1200;
    const fits = loan <= least(points ? carriesAt(i, points) : aged);
    // A shorter tenure than the age allows can be extended to that limit before the loan stops being serviceable.
    const longer = () => limit < Infinity && at.months < limit && loan <= carriesAt({ ...i, years: limit / 12 }, points);
    const row = { points, ratePct: ratePct + points, largest, fits };
    // Interest added till possession grows with the rate; paid till then, the loan stands as lent.
    const g = Math.abs(at.grown - 1) < 1e-4 || ratePct <= 0 ? 1 : Math.pow(at.grown, Math.log(1 + r) / Math.log(1 + ratePct / 1200));
    if (at.stepped) {
      // The sums repaid at once stay as they are; every instalment is raised in one proportion, so that together they repay the loan at the new rate.
      const emi = points ? Math.ceil((at.emi * (loan * g - worthOfSums(at.sums, r))) / worthOfRuns(at.runs, r) - 1e-9) : at.emi, inc = at.foir > 0 && Number.isFinite(at.foir) ? (emi - at.emi) / at.income * 100 : 0;
      return { ...row, emi, foir: at.foir + inc, pastAge: false, breaks: points > 0 && !fits };
    }
    const b = points ? repaid({ ...i, ratePct: ratePct + points }, loan, true) ?? at : at;
    // n = −ln(1 − P r ÷ E) ÷ ln(1 + r): the months today's EMI takes at the new rate, after any wait for possession.
    const left = r > 0 ? 1 - (loan * g * r) / at.emi : 1, months = !points ? at.months : left > 0 ? at.months - at.instalments + Math.ceil(r > 0 ? -Math.log(left) / Math.log(1 + r) - 1e-9 : loan / at.emi) : undefined;
    return { ...row, emi: b.emi, foir: b.foir, ...(months !== undefined ? { months } : {}), pastAge: months === undefined || months > limit, breaks: points > 0 && !fits && (limit === Infinity || months === undefined || months > limit) && !longer() };
  });
  return { ceilings, eligible, binds, income, aged, ...(property !== undefined ? { property } : {}), ...(ownCap !== undefined ? { ownCap } : {}), loan, asked, emi: at.emi, months: at.months, instalments: at.instalments, interest: at.interest, foir: at.foir, norm: at.norm, ...(at.stepped ? { stepped: true as const } : {}),
    ...(e.cap ? { ltv: (loan / e.cap.cost) * 100 } : {}), ratePct, ...(e.longest !== undefined ? { longest: e.longest } : {}), exit: e.horizon?.sets === 'exit',
    ...(funding ? { funding } : {}), closures, ...(closeAll ? { closeAll } : {}), stress };
}

// ---- The questions ----

export type EligQueryId = 'foirCap' | 'ltvCap' | 'ageCap' | 'gap' | 'ownCap' | 'emis' | 'rateRise' | 'variable' | 'rent' | 'selfIncome' | 'selfAge' | 'retire';
export interface EligQuery {
  id: EligQueryId;
  /** The question of the walk it is about (`QuestionId`), with the applicant (from 1) where one is meant. */
  field: string; who?: number;
  tone: 'stop' | 'ask'; eq: string; says: string; question: string;
  is: number; norm?: number; by?: number; unit: 'rupees' | 'percent' | 'months';
}
const SELF = ['business', 'profession'];
/** What an appraising officer asks of the figures entered; none until an answer is worked. */
export function eligOfficerQueries(i: EligInput, e: Eligibility): EligQuery[] {
  const r = eligRead(i, e), out: EligQuery[] = [];
  if (!r) return out;
  const add = (q: EligQuery) => out.push(q);
  const over = r.loan > r.eligible, sought = r.asked ? 'sought' : 'needed', ltv = r.property, unaged = least(r.income, ltv), ageBy = unaged - least(r.aged, ltv), closeUp = r.closeAll && r.closeAll.unlocks > 0 ? r.closeAll : undefined;
  const name = i.loan === 'lrd' ? 'rent' : i.loan === 'pension' ? 'pension' : 'FOIR', at = e.horizon?.months ?? r.months;
  if (r.binds === 'income' && over) add({ id: 'foirCap', field: 'wanted', tone: 'stop', is: r.loan, norm: r.aged, by: r.loan - r.aged, unit: 'rupees',
    eq: `${rs(r.loan)} ${sought}; ${name} allows ${rs(r.aged)}`,
    says: `Capped by ${name} at ${rs(r.aged)}${ltv !== undefined ? `; the property’s LTV allows ${rs(ltv)}` : ''}. The loan ${sought} takes the FOIR to ${p1(r.foir)}, over the limit of ${p1(r.norm)}.`,
    question: closeUp ? 'Will an existing loan be closed, a co-applicant added, or the loan reduced?' : 'Will a co-applicant be added, or the loan reduced?' });
  if (ltv !== undefined && r.loan > ltv && e.cap) add({ id: 'ltvCap', field: e.cap.sets === 'rbi' ? 'value' : 'margin', tone: 'stop', is: r.loan, norm: ltv, by: r.loan - ltv, unit: 'rupees',
    eq: `${rs(r.loan)} ÷ ${rs(e.cap.cost)} = ${p1((r.loan / e.cap.cost) * 100)} LTV`,
    says: `Capped by the property at ${rs(ltv)}: ${e.cap.sets === 'rbi' ? `RBI allows at most ${p1(e.cap.rbi!.pct)} of the price at this size of loan` : `the lender’s margin is ${p1(e.cap.marginPct)}`}${r.aged > ltv ? `, though the income supports ${rs(r.aged)}` : ''}.`,
    question: 'Where does the rest of the price come from?' });
  if (ages(i) && ageBy > 0 && ageBy >= (r.income * Q.agePct) / 100) add({ id: 'ageCap', field: 'retireAge', tone: r.binds === 'age' && over ? 'stop' : 'ask', is: at, norm: e.horizon?.asked ?? e.horizon?.byLoan, by: ageBy, unit: 'months',
    eq: `${rs(unaged)} − ${rs(unaged - ageBy)} = ${rs(ageBy)} less`,
    says: e.horizon?.sets === 'exit' ? `Age caps the tenure at ${span(at)}, reducing eligibility by ${rs(ageBy)}.` : `An income that stops during the loan reduces eligibility by ${rs(ageBy)}.`,
    question: 'Can a younger earning co-applicant join the loan?' });
  const f = r.funding;
  if (f && f.gap > 0) add({ id: 'gap', field: 'own', tone: 'stop', is: f.gap, norm: 0, by: f.gap, unit: 'rupees',
    eq: `${rs(f.cost)} − ${rs(f.loan)} − ${rs(f.own)} = ${rs(f.gap)} short`,
    says: `The ${f.charges === undefined ? 'price' : 'price and charges'} of ${rs(f.cost)}, less the loan and your own money, leave${f.charges === undefined ? 's' : ''} ${rs(f.gap)} unfunded${f.charges === undefined ? ', before stamp duty and registration' : ''}.${closeUp ? ` Closing existing loans can raise the eligible loan by up to ${rs(closeUp.unlocks)}.` : ''}`,
    question: closeUp ? 'Will it come from more own money, closed loans, a co-applicant or a lower price?' : 'Will it come from more own money, a co-applicant or a lower price?' });
  else if (r.ownCap !== undefined && f && f.spare === 0 && r.ownCap < f.loan) add({ id: 'ownCap', field: 'own', tone: 'ask', is: r.ownCap, norm: f.loan, by: f.loan - r.ownCap, unit: 'rupees',
    eq: `${rs(f.own)} supports a loan of ${rs(r.ownCap)}`, says: 'The money in hand is less than the margin this loan needs once the charges are paid.', question: 'What else can go towards the down payment?' });
  if (r.closeAll && r.closeAll.unlocks > 0 && r.closeAll.unlocks >= (r.eligible * Q.emiPct) / 100) {
    const c = r.closeAll;
    add({ id: 'emis', field: 'emis', tone: 'ask', is: c.emi, by: c.unlocks, unit: 'rupees',
      eq: `${rs(r.eligible)} + ${rs(c.unlocks)} = ${rs(c.eligible)}`,
      says: `Closing ${rs(c.emi)} a month in existing EMIs adds ${rs(c.unlocks)} of loan eligibility${c.property ? ', up to what the property allows' : ''}. ${c.balance !== undefined ? `Closing them takes ${rs(c.balance)}.` : 'Enter the loan balances to see what closing them needs.'}`,
      question: 'Can these loans be closed before the application?' });
  }
  // Only the first rise, and only when it leaves the loan unserviceable (UX-101.1): at the longest tenure the age allows, any
  // loan outlasts it if the EMI is held, so that alone is no query; At a glance carries it.
  const s1 = r.stress[1];
  if (s1?.breaks && r.stress[0].fits && r.loan <= r.eligible) add({ id: 'rateRise', field: 'rate', tone: 'ask', is: s1.foir, norm: r.norm, by: s1.emi - r.emi, unit: 'percent',
    eq: `${p1(r.ratePct)} + ${s1.points} = ${p1(s1.ratePct)}, ${r.stepped ? 'first ' : ''}EMI ${rs(s1.emi)}`,
    says: rateRiseSays(i, r, s1),
    question: 'If the rate rises, will the EMI rise or part of the loan be repaid?' });
  // The quality of the income, from the lines the engine counted.
  const total = e.lines.reduce((s, l) => s + (l.from <= 1 && !l.out ? l.counted : 0), 0);
  i.applicants.forEach((a, w) => {
    const extra = e.lines.filter((l) => l.who === w + 1 && (l.kind === 'variable' || l.kind === 'bonus') && l.counted > 0), v = extra.reduce((s, l) => s + l.counted, 0);
    const who = i.applicants.length > 1 ? { who: w + 1 } : {}, his = i.applicants.length > 1 ? `Applicant ${w + 1}’s ` : '';
    const start = (s: string) => (his ? his + s : s[0].toUpperCase() + s.slice(1));
    if (v > 0 && total > 0 && (v / total) * 100 >= Q.variablePct) add({ id: 'variable', field: extra[0].kind === 'bonus' ? 'bonus' : 'variable', ...who, tone: 'ask', is: (v / total) * 100, norm: Q.variablePct, unit: 'percent',
      eq: `${rs(v)} of ${rs(total)} a month = ${p1((v / total) * 100)}`, says: `${start('variable pay and bonus')} make up a large part of the income counted. Lenders usually take the average of ${Q.variableYears} years and count only part of it.`, question: `Do Form 16 and the payslips show it in each of the last ${Q.variableYears} years?` });
    const rent = e.lines.find((l) => l.who === w + 1 && (l.kind === 'rent' || l.kind === 'future') && l.counted > 0);
    if (rent) add({ id: 'rent', field: rent.kind === 'future' ? 'letRent' : 'amount', ...who, tone: 'ask', is: rent.counted, norm: rent.monthly, unit: 'rupees',
      eq: `${rs(rent.counted)} a month counted`, says: rent.counted < rent.monthly ? `${start(rent.kind === 'future' ? 'expected rent' : 'rent')} is counted at ${rs(rent.counted)} of ${rs(rent.monthly)} a month.` : `${start('rent')} is counted less the taxes on it. Many lenders count only part of it, and only with documents that prove it.`, question: rent.kind === 'future' ? 'Will the lender count rent that has not started?' : 'Is there a registered agreement, and does the rent reach the bank account each month?' });
    const own = a.incomes.find((l) => SELF.includes(l.kind) && ok(l.amount) && l.amount > 0);
    if (own) add({ id: 'selfIncome', field: own.kind === 'business' ? 'profit' : 'amount', ...who, tone: 'ask', is: own.amount!, unit: 'rupees',
      eq: `${rs(own.amount)} a year from ${own.kind === 'business' ? 'the business' : 'the profession'}`, says: `${start('income')} is counted from the returns filed, so the ITR, the books, the GST returns and the bank credits should agree.`, question: 'Do the last 2 to 3 ITRs, the GST turnover and the bank credits agree?' });
    const line = e.lines.filter((l) => l.who === w + 1 && [...SELF, 'other', 'rent'].includes(l.kind) && l.counted > 0 && ok(l.exitAge) && l.exitAge > Q.selfAge), age = e.ages?.[w];
    if (own && line.length && ok(age) && age * 12 + r.months > Q.selfAge * 12) add({ id: 'selfAge', field: 'exitAge', ...who, tone: 'ask', is: Math.floor((age * 12 + r.months) / 12), norm: Q.selfAge, unit: 'months',
      eq: `${age} + ${span(r.months)} = ${Math.floor(age + r.months / 12)} at the last EMI`, says: `The loan ends after ${his ? `applicant ${w + 1}` : 'the applicant'} turns ${Q.selfAge}; many lenders stop counting self-employment income at an age between 65 and ${Q.selfAge}.`, question: 'Will the lender count the income to that age, or should the tenure be shorter?' });
    if (e.assumed.includes('noRetire') && a.noRetire !== false && !ok(a.retireAge) && a.incomes.some((l) => l.kind === 'salary' && ok(l.amount) && l.amount > 0)) add({ id: 'retire', field: 'retireAge', ...who, tone: 'ask', is: at, unit: 'months',
      eq: 'Retirement age not entered', says: `${start('salary')} is counted past the age of 60, as no retirement age is entered. If the job ends sooner, the tenure is shorter and the loan smaller.`, question: 'At what age does the job end?' });
  });
  return out;
}

// ---- How far it may slip ----

export interface EligRoom { room: number; beyond?: boolean }
export interface EligFragility { rate?: EligRoom; income?: EligRoom; value?: EligRoom }
/** The rise in the rate (points), the fall in income (%) and the cut in the valuation (%) the loan on the table stands,
 * each found by bounded halving; none for a loan that does not fit as it stands. */
export function eligFragilityOf(i: EligInput, loan: number): EligFragility {
  const cap = capOf(i), base = { ...i, wanted: undefined };
  const room = (most: number, per: number, fails: (n: number) => boolean): EligRoom | undefined => {
    if (fails(0)) return undefined;
    if (!fails(most)) return { room: most / per, beyond: true };
    return { room: (leastWhole(0, most, fails) - 1) / per };
  };
  const rate = room(DATA.breaks.rateUpTo * 100, 100, (n) => loan > carriesAt(base, n / 100));
  const income = i.loan === 'lrd' ? undefined : room(1000, 10, (n) => loan > carriesAt({ ...base, incomePct: 100 - n / 10 }));
  const cut = (n: number): EligInput => ({ ...i, asset: { ...i.asset, value: (i.asset!.value! * (1000 - n)) / 1000, ...(ok(i.asset?.plot) ? { plot: (i.asset!.plot! * (1000 - n)) / 1000 } : {}) } });
  const value = cap ? room(999, 10, (n) => loan > (capOf(cut(n))?.amount ?? 0)) : undefined;
  return { ...(rate ? { rate } : {}), ...(income ? { income } : {}), ...(value ? { value } : {}) };
}
export const eligRoomTones = (f: EligFragility): { rate?: RoomTone; income?: RoomTone; value?: RoomTone } => ({
  ...(f.rate ? { rate: roomTone(f.rate.room, DATA.rooms.rate) } : {}), ...(f.income ? { income: roomTone(f.income.room, DATA.rooms.income) } : {}), ...(f.value ? { value: roomTone(f.value.room, DATA.rooms.value) } : {}) });

// ---- Why it falls short ----

export type EligDriver = 'emis' | 'age' | 'tenure' | 'property' | 'own' | 'income';
export interface EligDiagnosis { short: number; drivers: EligDriver[]; says: string }
/** The rupees short and what takes them, each cause found by trying the case without it. */
export function eligDiagnosisOf(i: EligInput, e: Eligibility): EligDiagnosis | undefined {
  const r = eligRead(i, e);
  if (!r) return undefined;
  const f = r.funding, short = Math.max(r.loan - r.eligible, f?.gap ?? 0);
  if (short <= 0) return undefined;
  const longer = r.longest !== undefined && e.horizon?.sets === 'asked' && r.longest > e.horizon.months ? runElig({ ...i, years: undefined, wanted: undefined }) : undefined;
  const gains: [EligDriver, number][] = [['emis', r.closeAll?.unlocks ?? 0], ['tenure', longer?.main ? longer.ways[longer.main]!.largest - r.eligible : 0], ['age', r.binds === 'age' ? least(r.income, r.property) - r.eligible : 0]];
  const big = gains.filter(([, g]) => g > 0 && g >= (short * DATA.diagnosis.sharePct) / 100).sort((a, b) => b[1] - a[1]);
  const base: EligDriver = r.loan <= r.eligible ? 'own' : r.binds === 'property' ? 'property' : 'income';
  // Where the causes together leave part of it unexplained, the income itself carries too little: said first.
  const thin = base === 'income' && r.loan > r.income && big.reduce((s, [, g]) => s + g, 0) < short;
  const drivers = [...(base !== 'income' || thin ? [base] : []), ...big.map(([d]) => d)].slice(0, 2);
  if (!drivers.length) drivers.push('income');
  const gain = Object.fromEntries(gains) as Record<EligDriver, number>;
  const say: Record<EligDriver, string> = {
    emis: `the existing EMIs of ${rs(r.closeAll?.emi)} a month reduce the loan by ${rs(gain.emis)}`,
    age: `the age at which the income stops reduces the loan by ${rs(gain.age)}`,
    tenure: `the tenure asked is shorter than the ${span(r.longest ?? r.months)} allowed, which reduces the loan by ${rs(gain.tenure)}`,
    property: `the property allows a loan of ${rs(r.property)} at most`,
    own: `your own money of ${rs(f?.own)} does not cover your part of the price and charges`,
    income: `the income counted supports ${rs(drivers.includes('age') ? r.income : r.aged)} at most`,
  };
  return { short, drivers, says: `${rs(short)} short: ${drivers.map((d) => say[d]).join(', and ')}.` };
}

// ---- Three arrangements ----

export type EligStanceId = 'conservative' | 'balanced' | 'aggressive';
export interface EligMove { id: EligSeatId; from?: number; to: number }
export interface EligRun { input: EligInput; e: ReturnType<typeof runElig>; read?: EligRead }
export interface EligStance {
  id: EligStanceId; label: string; says: string; seat: EligSeat; run: EligRun; works: boolean;
  /** It also fits with the rate `points` higher. */
  points: number; held: boolean; moves: EligMove[];
  /** The money that closes the loans it closes, when every balance is given; `clears` how many it closes. */
  clear?: number; clears: number; room: EligFragility;
  /** The own money the purchase takes when none was entered. */
  ownNeeded?: number;
}
export interface EligMakeAsk { /** The levers the borrower keeps as entered. */ locked?: EligSeatId[] }

/** The seat as entered: the loan on the table. */
export const eligSeatRead = (i: EligInput, e: Eligibility): EligSeat | undefined => { const r = eligRead(i, e); return r && seatOf(i, e, r.loan); };
/** The whole case again with a seat on it. `i` and `e` are the case as entered. */
export function runEligSeat(i: EligInput, e: Eligibility, s: EligSeat): EligRun {
  const input = withSeat(i, e, s), x = runElig(input), read = eligRead(input, x);
  return { input, e: x, ...(read ? { read } : {}) };
}
/** Nothing falls short: the loan is within every ceiling and the purchase is funded. */
export const eligWorks = (run: EligRun) => !!run.read && eligStands(run.read);

function stanceOf(i: EligInput, e: Eligibility, r: EligRead, d: (typeof DATA.stances)[number], ask: EligMakeAsk): EligStance {
  const free = (id: EligSeatId) => !ask.locked?.includes(id), base = seatOf(i, e, r.loan), price = base.price, cost0 = assetCost(i);
  const buys = buysOn(i) && price !== undefined && cost0 !== undefined, c = buys && ok(i.charges) ? i.charges : 0, own0 = buys ? base.own : undefined;
  /** What the loan must be for a price, with this much own money. */
  const need = (v: number, own: number) => v + (price ? Math.round((c * v) / price) : 0) - own;
  const least0 = own0 === undefined ? 0 : Math.max(0, need(price!, own0)), short = r.loan > r.eligible || (r.funding?.gap ?? 0) > 0;
  // Enough money in hand to buy with no loan at all, or more asked than the purchase needs: the loan on the table stands.
  const target = own0 === undefined ? r.loan : Math.max(least0, r.asked || !least0 ? Math.min(r.loan, need(price!, 0)) : 0);
  const topMost = own0 !== undefined && free('own') ? floorTo((price! * d.ownPct) / 100, ROUND) : 0;
  /** The most the income carries on a seat, holding the rise in the rate the stance holds. */
  const carries = (s: EligSeat) => { const x = { ...withSeat(i, e, s), wanted: undefined }; return Math.min(carriesAt(x), d.ratePoints ? carriesAt(x, d.ratePoints) : Infinity); };
  const capAt = (s: EligSeat) => { const x = withSeat(i, e, s); return capOf(x)?.amount ?? Infinity; };
  const top = (s: EligSeat) => Math.min(carries(s), capAt(s));

  const longest = e.longest ?? base.months, open = openLoans(e).length;
  const shapes: EligSeat[] = [base];
  const push = (s: Partial<EligSeat>) => shapes.push({ ...shapes[shapes.length - 1], ...s });
  if (free('months') && longest > base.months) push({ months: longest });
  if (free('close')) for (let k = 1; k <= Math.min(open, d.closeMost); k++) push({ close: k });
  let seat: EligSeat | undefined, most = 0;
  for (const s of shapes) {
    most = top(s);
    if (most >= Math.max(least0 - topMost, own0 === undefined || r.asked && !least0 ? target : 0)) { seat = s; break; }
  }
  if (!seat) {
    seat = shapes[shapes.length - 1];
    // A co-applicant's income, the least that carries it, in whole thousands.
    const income = e.counted ?? 0, cap = short && free('partner') && ages(i) && i.applicants.length < DATA.caps.partnerMost ? Math.floor((income * d.partnerPct) / 100 / DATA.caps.partnerStep) : 0;
    const from = seat, at = (n: number): EligSeat => ({ ...from, partner: n * DATA.caps.partnerStep });
    // Never one that brings nothing: where the property is the limit an income more is no help.
    if (cap > 0 && carries(from) < capAt(from)) {
      const goal = Math.min(target - topMost, capAt(from)), n = carries(at(cap)) >= goal ? leastWhole(0, cap, (k) => carries(at(k)) >= goal) : cap;
      seat = at(n); most = top(seat);
    }
  }
  let loan = Math.min(most, target), own = own0, v = price;
  if (own0 !== undefined && loan < least0) {
    // The rest from more own money within its cap, then a lower price.
    const gap = least0 - loan, step = eligStep(price!);
    if (gap <= topMost) { own = own0 + ceilTo(gap, 1); }
    else {
      own = own0 + topMost;
      if (free('price')) {
        // The way that repays the most can change with the price, so each price is the whole case again.
        const s0 = seat, funded = (k: number) => { const x = price! - k * step; return x <= 0 || need(x, own!) <= top({ ...s0, price: x }); };
        const k = funded(0) ? 0 : leastWhole(0, Math.ceil(price! / step), funded);
        v = Math.max(0, price! - k * step);
        // On a price of nothing there is no purchase to fund: the price stays as asked and falls short.
        if (v <= 0) v = price;
        most = top({ ...seat, price: v });
      }
    }
    loan = Math.max(0, Math.min(most, ceilTo(Math.max(0, need(v!, own!)), ROUND)));
    // Own money is never raised past what the lower price needs.
    if (v !== price) own = Math.min(own, Math.max(0, need(v!, 0) - loan));
    if (own < own0) own = own0;
  }
  // The largest loan the arrangement carries, never more than the purchase costs.
  if (d.loan === 'most' && free('loan')) loan = Math.max(loan, Math.min(most, buys ? floorTo(need(v!, 0), ROUND) : Infinity));
  if (!free('loan')) loan = r.loan;
  if (own0 !== undefined && own !== undefined && loan > 0 && free('own') && d.loan === 'most') own = Math.max(0, Math.min(own, need(v!, 0) - loan));
  seat = { ...seat, loan: Math.floor(loan), ...(v !== undefined ? { price: v } : {}), ...(own !== undefined ? { own } : {}) };
  const run = runEligSeat(i, e, seat), works = eligWorks(run) && seat.loan > 0;
  const plain = { ...run.input, wanted: undefined };
  const ids: EligSeatId[] = ['loan', 'price', 'months', 'close', 'partner', 'own'];
  const moves = ids.filter((id) => seat![id] !== undefined && seat![id] !== base[id]).map((id): EligMove => ({ id, ...(base[id] !== undefined ? { from: base[id] } : {}), to: seat![id]! }));
  const cleared = openLoans(e).slice(0, seat.close).map((l) => i.loans?.[l.k]?.balance);
  return { id: d.id as EligStanceId, label: d.label, says: d.says, seat, run, works, points: d.ratePoints, held: works && seat.loan <= carriesAt(plain, d.ratePoints), moves, clears: seat.close,
    ...(cleared.length && cleared.every(ok) ? { clear: (cleared as number[]).reduce((s, n) => s + n, 0) } : {}), room: works ? eligFragilityOf(run.input, seat.loan) : {},
    ...(buys && own0 === undefined ? { ownNeeded: Math.max(0, need(v!, 0) - seat.loan) } : {}) };
}
/** Three arrangements of the case, least change first within each: nothing new to arrange; a practical mix; the most a
 * bank may lend. None until an answer is worked. */
export function eligMakeItWork(i: EligInput, e: Eligibility = runElig(i), ask: EligMakeAsk = {}, only?: readonly EligStanceId[]): EligStance[] {
  const r = eligRead(i, e);
  if (!r) return [];
  return DATA.stances.filter((d) => !only || only.includes(d.id as EligStanceId)).map((d) => stanceOf(i, e, r, d, ask));
}
