/**
 * The credit officer on a loan eligibility (DESK-ELIG): every ceiling a bank holds a loan to, side by side, and the one
 * that binds; whether the whole purchase is funded; what closing each running loan adds, takes and leaves; what a rise in a
 * floating rate does; three postures (a cushion, the standard sanction, the most with loans closed); the ways to meet a
 * shortfall; and how far each may slip. Each trial is the whole eligibility run again
 * (`elig-seat.ts`), the answers shown worked twice (`checkedEligibility`). Levels and caps: data/elig-officer.json.
 * Nothing here is a lender's norm. Pure, no DOM.
 */
import DATA from './data/elig-officer.json';
import { RBI_LTV, assetCost, buysOn, capOf, chargesIn, eligibility, purposeRule, rateOf, type EligInput, type Eligibility, type IncomeLine, type LoanView } from './eligibility';
import { carriesAt, ceilTo, closedOf, floorTo, maskOf, openLoans, priceOf, runElig, seatOf, withClosed, withSeat, type EligSeat, type EligSeatId } from './elig-seat';
import { loanName } from './loan-name';
import { incomeSupports } from './mend-elig';
import { lakhCrore, leastWhole, rs, roomTone, type RoomTone } from './util';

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

/** A loan in words: ₹14.28 lakh, ₹1.2 crore; under a lakh, whole rupees. */
const big = (n: number) => lakhCrore(Math.round(n), { about: false });
const anyOf = (l: string[]) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} or ${l[l.length - 1]}`);
const all = (l: string[]) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`);
const Cap = (s: string) => s[0].toUpperCase() + s.slice(1);

/** The rise that the loan cannot take: the rule, both ways to meet it, and the loan that still fits (UX-104.1). */
function rateRiseSays(i: EligInput, r: EligRead, s: StressRow): string {
  const first = r.stepped ? 'first ' : '', ratio = i.loan === 'lrd' ? 'EMI to net rent' : 'FOIR';
  // Tiers can fail in a later tier while the first instalment is inside the norm: the reading is then the loan that still fits.
  const over = s.foir > r.norm ? `which takes the ${ratio} to ${p1(s.foir)}, over the limit of ${p1(r.norm)}` : 'and in a later period it is more than the income supports';
  const held = r.stepped ? '' : s.months === undefined ? ` Today’s EMI would no longer cover the interest.` : s.pastAge && r.exit ? ` Keeping today’s EMI instead would run the loan to ${tenure(s.months)}, past ${outlasts(i)}.` : '';
  return `A floating rate can rise during the loan, so lenders look at the EMI ${s.points} percentage point${s.points === 1 ? '' : 's'} higher. At ${p1(s.ratePct)} p.a. the ${first}EMI goes from ${rs(r.emi)} to ${rs(s.emi)}, ${over}.${held} A loan of up to ${big(s.largest)} still fits at that rate.`;
}

// ---- The ceilings ----

export type CeilingId = 'income' | 'property' | 'age' | 'own';
export interface Ceiling { id: CeilingId; name: string; amount: number }
/** One running loan closed alone (ELIG-BOOST): what it adds to the loan within every limit (`unlocks`), the cash it takes
 * (`balance`), what is left of the one after the other (`net`, under nil when it costs more than it adds) and the loan each
 * rupee brings (`times`); `capped`, the property stops it adding more. */
export interface Closure { k: number; who: number; emi: number; balance?: number; eligible: number; unlocks: number; net?: number; times?: number; capped: boolean }
/** The extra loan set against the cash that brings it. */
export const payoffOf = (unlocks: number, balance?: number): Pick<Closure, 'net' | 'times'> =>
  ok(balance) ? { net: unlocks - balance, ...(balance > 0 ? { times: unlocks / balance } : {}) } : {};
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
  const open = openLoans(e), shut = (i.loans ?? []).flatMap((l, k) => (l.closed ? [k] : [])), after = (ls: LoanView[]) => {
    const x = runElig(withClosed({ ...i, wanted: undefined }, [...shut, ...ls.map((l) => l.k)])), big = x.main ? x.ways[x.main]!.largest : eligible;
    return { eligible: big, unlocks: big - eligible, property: x.limit === 'property' };
  };
  const balance = (ls: LoanView[]) => { const b = ls.map((l) => i.loans?.[l.k]?.balance); return b.every(ok) ? { balance: (b as number[]).reduce((s, n) => s + n, 0) } : {}; };
  const closures = open.map((l) => { const a = after([l]); return { k: l.k, who: l.who, emi: l.counted!, ...balance([l]), eligible: a.eligible, unlocks: a.unlocks, ...payoffOf(a.unlocks, i.loans?.[l.k]?.balance), capped: a.property }; });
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
  tone: 'stop' | 'ask';
  /** The lender's rule, this case's own figures under it, then what can be done (ELIG-BOOST). */
  says: string; question: string;
  is: number; norm?: number; by?: number; unit: 'rupees' | 'percent' | 'months';
}
const SELF = ['business', 'profession'];
/** What an appraising officer asks of the figures entered; none until an answer is worked. */
export function eligOfficerQueries(i: EligInput, e: Eligibility): EligQuery[] {
  const r = eligRead(i, e), out: EligQuery[] = [];
  if (!r) return out;
  const add = (q: EligQuery) => out.push(q);
  const over = r.loan > r.eligible, sought = r.asked ? 'The loan you asked for' : 'The loan this purchase needs', ltv = r.property, unaged = least(r.income, ltv), ageBy = unaged - least(r.aged, ltv), closeUp = r.closeAll && r.closeAll.unlocks > 0 ? r.closeAll : undefined;
  const at = e.horizon?.months ?? r.months, room = i.applicants.length < DATA.caps.partnerMost && ages(i);
  const longer = r.longest !== undefined && e.horizon?.sets === 'asked' && r.longest > e.horizon.months ? r.longest : undefined;
  /** What raises the loan the income carries, on this case alone. */
  const raise = [...(longer ? [`a longer tenure, up to ${span(longer)}`] : []), ...(closeUp ? ['closing a running loan'] : []), ...(room ? ['an earning co-applicant'] : [])];
  if (r.binds === 'income' && over) add({ id: 'foirCap', field: 'wanted', tone: 'stop', is: r.loan, norm: r.aged, by: r.loan - r.aged, unit: 'rupees',
    says: `${i.loan === 'lrd' ? `Lenders let the EMI take up to ${p1(r.norm)} of the net rent.` : i.loan === 'pension' ? `Lenders keep the EMI within ${p1(r.norm)} of the pension, so that enough is left for household expenses.` : `Lenders keep all your EMIs, running and new, within ${p1(r.norm)} of the income counted (the FOIR limit), so that enough is left for household expenses.`} On that limit you can borrow ${big(r.aged)}. ${sought}, ${big(r.loan)}, would take ${p1(r.foir)}. ${Cap(anyOf([...raise, 'a smaller loan']))} meets the limit.`,
    question: closeUp ? 'Will an existing loan be closed, a co-applicant added, or the loan reduced?' : 'Will a co-applicant be added, or the loan reduced?' });
  if (ltv !== undefined && r.loan > ltv && e.cap) add({ id: 'ltvCap', field: e.cap.sets === 'rbi' ? 'value' : 'margin', tone: 'stop', is: r.loan, norm: ltv, by: r.loan - ltv, unit: 'rupees',
    says: `${e.cap.sets === 'rbi' ? `RBI caps a home loan of this size at ${p1(e.cap.rbi!.pct)} of the property’s value` : `The lender’s margin is ${p1(e.cap.marginPct)}, so it finances the other ${p1(100 - e.cap.marginPct)} of the price`}, which is ${big(ltv)} here. ${sought} is ${big(r.loan)}, so ${big(r.loan - ltv)} has to come from your own money or a lower price.${r.aged > ltv ? ` More income would not help: yours already supports ${big(r.aged)}.` : ''}`,
    question: 'Where does the rest of the price come from?' });
  if (ages(i) && ageBy > 0 && ageBy >= (r.income * Q.agePct) / 100) {
    const drops = `(from ${big(unaged)} to ${big(unaged - ageBy)})`, full = Math.max(e.horizon?.asked ?? 0, e.horizon?.byLoan ?? 0), solo = i.applicants.length === 1 ? i.applicants[0] : undefined;
    const ends = e.lines.filter((l) => l.counted > 0 && ok(l.exitAge)).map((l) => l.exitAge!), last = ends.length ? Math.max(...ends) : undefined;
    const by = solo && last !== undefined ? (solo.retireAge === last ? `retirement at age ${last}` : `age ${last}, when lenders stop counting the income`) : 'the month the last applicant’s income stops';
    add({ id: 'ageCap', field: 'retireAge', tone: r.binds === 'age' && over ? 'stop' : 'ask', is: at, norm: e.horizon?.asked ?? e.horizon?.byLoan, by: ageBy, unit: 'months',
      says: e.horizon?.sets === 'exit' ? `Because your loan must end by ${by}${full > at ? ` (${span(at)} left instead of ${span(full)})` : ''}, your maximum eligible loan drops by ${big(ageBy)} ${drops}. Adding a younger earning co-applicant can extend the tenure.`
        : `One of the incomes stops before the loan ends, and lenders size the EMIs after that on the income left. That lowers your maximum eligible loan by ${big(ageBy)} ${drops}. A younger earning co-applicant can carry the EMIs after that.`,
      question: solo ? 'Is the retirement age entered the one your employer or lender will use?' : 'Are the retirement ages entered the ones the lender will use?' });
  }
  const f = r.funding;
  if (f && f.gap > 0) {
    const ways = ['more own money', ...(r.binds !== 'property' && closeUp ? [`closing running loans, which raises the loan by up to ${big(closeUp.unlocks)}`] : []), ...(r.binds !== 'property' && room ? ['an earning co-applicant'] : []), 'a lower price'];
    add({ id: 'gap', field: 'own', tone: 'stop', is: f.gap, norm: 0, by: f.gap, unit: 'rupees',
      says: `A lender releases the loan once the rest of the purchase is paid for. The ${f.charges === undefined ? 'price comes to' : 'price and charges come to'} ${big(f.cost)}; a loan of ${big(f.loan)} and your own money of ${big(f.own)} leave ${big(f.gap)} still to arrange${f.charges === undefined ? ', before stamp duty and registration' : ''}. It can come from ${anyOf(ways)}.`,
      question: closeUp ? 'Will it come from more own money, closed loans, a co-applicant or a lower price?' : 'Will it come from more own money, a co-applicant or a lower price?' });
  } else if (r.ownCap !== undefined && f && f.spare === 0 && r.ownCap < f.loan) add({ id: 'ownCap', field: 'own', tone: 'ask', is: r.ownCap, norm: f.loan, by: f.loan - r.ownCap, unit: 'rupees',
    says: `Lenders ask you to pay your own share of the price, the margin, before they release the loan. Once the charges are paid, your ${big(f.own)} covers the margin on a loan of ${big(r.ownCap)}, not ${big(f.loan)}. More savings or a family gift towards the down payment closes the difference.`, question: 'What else can go towards the down payment?' });
  if (r.closeAll && r.closeAll.unlocks > 0 && r.closeAll.unlocks >= (r.eligible * Q.emiPct) / 100) {
    const c = r.closeAll, n = r.closures.length, names = n <= 3 ? all(r.closures.map((x) => loanName(i.loans, x.k))) : `all ${n} running loans`, net = c.balance === undefined ? undefined : c.unlocks - c.balance;
    add({ id: 'emis', field: 'emis', tone: 'ask', is: c.emi, by: c.unlocks, unit: 'rupees',
      says: `Lenders take running EMIs off the limit before they size the new one, and yours come to ${rs(c.emi)} per month. Closing ${names} raises your eligible loan by ${big(c.unlocks)}${c.property ? ', up to what the property allows' : ''}. ${net === undefined ? `Enter the outstanding balance of ${all(r.closures.filter((x) => x.balance === undefined).map((x) => loanName(i.loans, x.k)))} to see the cash that takes.` : net > 0 ? `That takes ${big(c.balance!)} in cash, so you are ${big(net)} better off towards the purchase.` : `That takes ${big(c.balance!)} in cash, ${net === 0 ? 'the same as' : 'more than'} the extra loan, so close only the loans that add more than they cost.`}`,
      question: 'Can these loans be closed before the application?' });
  }
  // Only the first rise, and only when it leaves the loan unserviceable (UX-104.1): at the longest tenure the age allows, any
  // loan outlasts it if the EMI is held, so that alone is no query; At a glance carries it.
  const s1 = r.stress[1];
  if (s1?.breaks && r.stress[0].fits && r.loan <= r.eligible) add({ id: 'rateRise', field: 'rate', tone: 'ask', is: s1.foir, norm: r.norm, by: s1.emi - r.emi, unit: 'percent',
    says: rateRiseSays(i, r, s1), question: 'If the rate rises, will the EMI rise or part of the loan be repaid?' });
  // The quality of the income, from the lines the engine counted.
  const total = e.lines.reduce((s, l) => s + (l.from <= 1 && !l.out ? l.counted : 0), 0);
  i.applicants.forEach((a, w) => {
    const extra = e.lines.filter((l) => l.who === w + 1 && (l.kind === 'variable' || l.kind === 'bonus') && l.counted > 0), v = extra.reduce((s, l) => s + l.counted, 0);
    const many = i.applicants.length > 1, who = many ? { who: w + 1 } : {}, whose = many ? `Applicant ${w + 1}’s` : 'Your';
    if (v > 0 && total > 0 && (v / total) * 100 >= Q.variablePct) add({ id: 'variable', field: extra[0].kind === 'bonus' ? 'bonus' : 'variable', ...who, tone: 'ask', is: (v / total) * 100, norm: Q.variablePct, unit: 'percent',
      says: `Bonus and variable pay are not assured, so lenders usually average ${Q.variableYears} years or more and count only part of the average. ${whose} variable pay adds ${rs(v)} per month here, ${p1((v / total) * 100)} of the income counted. Form 16 and payslips for those years let the lender count it.`, question: `Do Form 16 and the payslips show it in each of the last ${Q.variableYears} years?` });
    const rent = e.lines.find((l) => l.who === w + 1 && (l.kind === 'rent' || l.kind === 'future') && l.counted > 0);
    if (rent) add({ id: 'rent', field: rent.kind === 'future' ? 'letRent' : 'amount', ...who, tone: 'ask', is: rent.counted, norm: rent.monthly, unit: 'rupees',
      says: rent.kind === 'future' ? `Lenders typically count ${p1((rent.counted / rent.monthly) * 100)} of expected rent (${rs(rent.counted)} per month out of ${rs(rent.monthly)} per month) to allow for vacancy and upkeep, and may require a signed lease before sanction.`
        : rent.counted < rent.monthly ? `Lenders count rent after the taxes and upkeep on it: ${rs(rent.counted)} per month out of ${rs(rent.monthly)} per month here. A registered lease and 12 months of bank credits let them count it.`
        : `${whose} rent of ${rs(rent.monthly)} per month is counted in full, as no tax or upkeep on it is entered. Many lenders count only part of it, and only with a registered lease and bank credits to show for it.`,
      question: rent.kind === 'future' ? 'Is a tenant ready to sign one?' : 'Is there a registered lease, and do the bank statements show the rent?' });
    const own = a.incomes.find((l) => SELF.includes(l.kind) && ok(l.amount) && l.amount > 0);
    if (own) add({ id: 'selfIncome', field: own.kind === 'business' ? 'profit' : 'amount', ...who, tone: 'ask', is: own.amount!, unit: 'rupees',
      says: `Lenders count ${own.kind === 'business' ? 'business' : 'professional'} income from the returns filed, not from the figure told to them. ${whose} ${rs(own.amount)} per year should agree with the ITR, the books, the GST returns and the bank credits, so keep the last 2 to 3 years of each ready.`, question: 'Do the last 2 to 3 ITRs, the GST turnover and the bank credits agree?' });
    const line = e.lines.filter((l) => l.who === w + 1 && [...SELF, 'other', 'rent'].includes(l.kind) && l.counted > 0 && ok(l.exitAge) && l.exitAge > Q.selfAge), age = e.ages?.[w];
    if (own && line.length && ok(age) && age * 12 + r.months > Q.selfAge * 12) add({ id: 'selfAge', field: 'exitAge', ...who, tone: 'ask', is: Math.floor((age * 12 + r.months) / 12), norm: Q.selfAge, unit: 'months',
      says: `Many lenders stop counting self-employment income at an age between 65 and ${Q.selfAge}. This loan ends when ${many ? `applicant ${w + 1} is` : 'you are'} ${Math.floor(age + r.months / 12)}, so its last EMIs would rest on income the lender may not count. A shorter tenure or a younger co-applicant avoids that.`, question: 'Will the lender count the income to that age, or should the tenure be shorter?' });
    if (e.assumed.includes('noRetire') && a.noRetire !== false && !ok(a.retireAge) && a.incomes.some((l) => l.kind === 'salary' && ok(l.amount) && l.amount > 0)) add({ id: 'retire', field: 'retireAge', ...who, tone: 'ask', is: at, unit: 'months',
      says: `Lenders count a salary only up to retirement, often at 60. No retirement age is entered, so ${many ? `applicant ${w + 1}’s` : 'your'} salary is counted past 60 here. Enter the age to see the tenure and the loan it allows.`, question: 'At what age does the job end?' });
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
  const causes = gains.filter(([, g]) => g > 0 && g >= (short * DATA.diagnosis.sharePct) / 100).sort((a, b) => b[1] - a[1]);
  const base: EligDriver = r.loan <= r.eligible ? 'own' : r.binds === 'property' ? 'property' : 'income';
  // Where the causes together leave part of it unexplained, the income itself carries too little: said first.
  const thin = base === 'income' && r.loan > r.income && causes.reduce((s, [, g]) => s + g, 0) < short;
  const drivers = [...(base !== 'income' || thin ? [base] : []), ...causes.map(([d]) => d)].slice(0, 2);
  if (!drivers.length) drivers.push('income');
  const gain = Object.fromEntries(gains) as Record<EligDriver, number>;
  const say: Record<EligDriver, string> = {
    emis: `the running EMIs of ${rs(r.closeAll?.emi)} per month take ${big(gain.emis)} off it`,
    age: `the age at which the income stops takes ${big(gain.age)} off it`,
    tenure: `the tenure asked is shorter than the ${span(r.longest ?? r.months)} allowed, which takes ${big(gain.tenure)} off it`,
    property: `the property supports ${big(r.property!)} at most`,
    own: `your own money of ${big(f?.own ?? 0)} does not cover your part of the price and charges`,
    income: `the income counted supports ${big(drivers.includes('age') ? r.income : r.aged)} at most`,
  };
  return { short, drivers, says: `${r.loan > r.eligible ? 'The loan' : 'The money for the purchase'} is ${big(short)} short: ${drivers.map((d) => say[d]).join(', and ')}.` };
}

// ---- Three postures (ELIG-BOOST) ----

export type EligStanceId = 'conservative' | 'balanced' | 'aggressive';
export interface EligMove { id: EligSeatId; from?: number; to: number }
export interface EligRun { input: EligInput; e: ReturnType<typeof runElig>; read?: EligRead }
/** One step of the most a lender may sanction, and the loan it adds once the steps before it are taken: together they are the
 * whole of what the posture adds. A loan closed carries its cash and what is left after it. */
export interface EligAction extends Pick<Closure, 'net' | 'times'> { id: 'months' | 'close'; k?: number; to?: number; extra: number; balance?: number }
/** Why a posture is no different from the one before it, so its card is not shown: the property sets the loan; closing takes
 * more cash than it adds; there is nothing left to do; or the running EMIs alone fill the lower FOIR, so it allows no loan. */
export type EligSame = 'property' | 'cost' | 'nothing' | 'emis';
export interface EligStance {
  id: EligStanceId; label: string; says: string; seat: EligSeat; run: EligRun;
  /** The largest loan under it, with its first instalment and FOIR. */
  loan: number; emi: number; stepped?: true; foir: number; norm: number;
  /** That loan against the standard sanction's: under nil for the cushion, above it for the most. */
  extra: number; actions: EligAction[]; same?: EligSame;
  /** The case stands with it: the loan is within every limit and the purchase is funded. */
  works: boolean; moves: EligMove[];
  /** The cash that closes the loans it closes, when every balance is given; `clears` how many it closes. */
  clear?: number; clears: number; room: EligFragility;
  /** What the purchase still takes from the borrower's own money: the whole of it, and the part not in hand when some is. */
  own?: { needed: number; more?: number };
}

/** The seat as entered: the loan asked for, or 0 where none is, so the loan follows what the case allows. */
export const eligSeatRead = (i: EligInput, e: Eligibility): EligSeat | undefined => { const r = eligRead(i, e); return r && seatOf(i, e, r.asked ? r.loan : 0); };
/** The whole case again with a seat on it. `i` and `e` are the case as entered. */
export function runEligSeat(i: EligInput, e: Eligibility, s: EligSeat): EligRun {
  const input = withSeat(i, e, s), x = runElig(input), read = eligRead(input, x);
  return { input, e: x, ...(read ? { read } : {}) };
}
/** Nothing falls short: the loan is within every ceiling and the purchase is funded. */
export const eligWorks = (run: EligRun) => !!run.read && eligStands(run.read);

/** The largest loan a run allows, with its first instalment, its FOIR and its share of the price, each beside its limit. */
export interface EligBest { loan: number; emi: number; stepped?: true; foir: number; norm: number; ltv?: number; ltvMost?: number; binds: EligRead['binds'] }
export function eligBest(run: EligRun): EligBest | undefined {
  const r = run.read, at = r && repaid(run.input, r.eligible), cost = run.e.cap?.cost;
  return r && { loan: r.eligible, emi: at?.emi ?? 0, ...(at?.stepped ? { stepped: true as const } : {}), foir: at?.foir ?? 0, norm: at?.norm ?? r.norm, binds: r.binds,
    ...(cost && r.property !== undefined ? { ltv: (r.eligible / cost) * 100, ltvMost: (r.property / cost) * 100 } : {}) };
}

/** The most the case allows as its answer leads with it; nil when no answer is worked. */
const mostOf = (i: EligInput): number => { const e = eligibility({ ...i, wanted: undefined }); return e.provisional || !e.main ? 0 : e.ways[e.main]!.largest; };

/** The running loans worth closing, best first: one that adds more loan than its balance takes, on top of those before it (one
 * whose balance is not given, when it adds any); none kept that the others make needless. */
function worthClosing(i: EligInput, e: Eligibility, from: number): { k: number; extra: number }[] {
  const already = closedOf(seatOf(i, e, 0).close), at = (ks: number[]) => mostOf(withClosed(i, [...already, ...ks]));
  const cash = (k: number) => i.loans?.[k]?.balance, pays = (k: number, extra: number) => extra > (cash(k) ?? 0);
  const alone = openLoans(e).map((l) => ({ k: l.k, extra: at([l.k]) - from })).filter((x) => pays(x.k, x.extra));
  const rank = (x: { k: number; extra: number }) => { const c = cash(x.k); return c === undefined ? -1 : c > 0 ? x.extra / c : Infinity; };
  let ks: number[] = [], top = from;
  // Up to four loans, every combination is tried: the one that leaves the most cash after what it takes to close (near the
  // property's limit one loan can do the work of two), then the larger loan. More than four, one at a time in that order.
  if (alone.length > 1 && alone.length <= 4) {
    const all = Array.from({ length: 2 ** alone.length - 1 }, (_, m) => alone.filter((_x, n) => ((m + 1) >> n) & 1).map((x) => x.k));
    const tried = all.map((set) => { const n = set.length === 1 ? from + alone.find((x) => x.k === set[0])!.extra : at(set); return { set, top: n, net: n - from - set.reduce((c, k) => c + (cash(k) ?? 0), 0) }; });
    ({ set: ks, top } = tried.sort((x, y) => y.net - x.net || y.top - x.top || x.set.length - y.set.length)[0]);
    ks = [...ks].sort((x, y) => at([y]) - at([x]) || x - y);
  } else for (const x of alone.sort((a, b) => rank(b) - rank(a) || b.extra - a.extra || a.k - b.k)) { const n = at([...ks, x.k]); if (pays(x.k, n - top)) { ks.push(x.k); top = n; } }
  for (const k of [...ks]) { const less = ks.filter((x) => x !== k); if (ks.length > 1 && at(less) >= top) ks = less; }
  let was = from;
  return ks.map((k, n) => { const now = at(ks.slice(0, n + 1)), extra = now - was; was = now; return { k, extra }; });
}

function stanceOf(i: EligInput, e: Eligibility, r: EligRead, d: (typeof DATA.stances)[number]): EligStance {
  const base = seatOf(i, e, r.asked ? r.loan : 0), property = r.binds === 'property';
  let seat: EligSeat = { ...base, foir: base.foir + d.foirPoints }, same: EligSame | undefined;
  const actions: EligAction[] = [];
  if (d.actions) {
    let x = { ...i, wanted: undefined }, top = r.eligible;
    if (e.longest !== undefined && e.longest > base.months) {
      const y = { ...x, years: undefined }, n = mostOf(y);
      if (n > top) { actions.push({ id: 'months', to: e.longest, extra: n - top }); seat = { ...seat, months: e.longest }; x = y; top = n; }
    }
    const shut = worthClosing(x, e, top);
    for (const { k, extra } of shut) { const balance = i.loans?.[k]?.balance; actions.push({ id: 'close', k, extra, ...(balance !== undefined ? { balance } : {}), ...payoffOf(extra, balance) }); }
    seat = { ...seat, close: maskOf([...closedOf(base.close), ...shut.map((c) => c.k)]) };
    if (!actions.length) same = property ? 'property' : openLoans(e).length ? 'cost' : 'nothing';
  }
  const input = { ...withSeat(i, e, seat), wanted: undefined }, loan = d.foirPoints || actions.length ? mostOf(input) : r.eligible, at = repaid(input, loan);
  if (d.foirPoints && loan >= r.eligible) same = 'property';
  else if (d.foirPoints && loan <= 0) same = 'emis';
  if (r.asked) seat = { ...seat, loan };
  const run = runEligSeat(i, e, seat), v = assetCost(i), buys = buysOn(i) && v !== undefined, needed = buys ? Math.max(0, v + (ok(i.charges) ? i.charges : 0) - loan) : 0;
  const ids: EligSeatId[] = ['loan', 'price', 'months', 'rate', 'foir', 'close', 'partner', 'own'], closes = actions.filter((a) => a.id === 'close'), cash = closes.map((a) => a.balance);
  return { id: d.id as EligStanceId, label: d.label, says: d.says, seat, run, loan, emi: at?.emi ?? 0, ...(at?.stepped ? { stepped: true as const } : {}), foir: at?.foir ?? 0, norm: at?.norm ?? 0,
    extra: loan - r.eligible, actions, ...(same ? { same } : {}), works: eligWorks(run) && loan > 0,
    moves: ids.filter((id) => seat[id] !== undefined && seat[id] !== base[id]).map((id): EligMove => ({ id, ...(base[id] !== undefined ? { from: base[id] } : {}), to: seat[id]! })),
    clears: closes.length, ...(closes.length && cash.every(ok) ? { clear: (cash as number[]).reduce((s, n) => s + n, 0) } : {}),
    // The cushion is read against the rule's own FOIR, not the lower one the posture keeps to.
    room: loan > 0 ? eligFragilityOf({ ...input, foirShift: i.foirShift }, loan) : {}, ...(buys ? { own: { needed, ...(ok(i.own) ? { more: Math.max(0, needed - i.own) } : {}) } } : {}) };
}
/** The three postures, each by the largest loan it allows: a cushion under the FOIR limit; the standard sanction; and the
 * most with a longer tenure and the running loans worth closing. One no different from the standard sanction says why
 * (`same`) and shows no card of its own. None until an answer is worked. */
export function eligMakeItWork(i: EligInput, e: Eligibility = runElig(i), only?: readonly EligStanceId[]): EligStance[] {
  const r = eligRead(i, e);
  if (!r) return [];
  return DATA.stances.filter((d) => !only || only.includes(d.id as EligStanceId)).map((d) => stanceOf(i, e, r, d));
}
/** One line for the postures that are not shown, and why. */
export function sameSays(i: EligInput, e: Eligibility, found: Partial<Record<EligStanceId, EligSame>>): string | undefined {
  const r = eligRead(i, e), low = found.conservative, high = found.aggressive;
  if (!r || (!low && !high)) return undefined;
  const cap = e.cap?.sets === 'rbi' ? `RBI’s ${p1(e.cap.rbi!.pct)} cap on the property’s value` : e.cap ? `The lender’s limit of ${p1(100 - e.cap.marginPct)} of the property’s price` : 'The property’s limit', at = big(r.eligible);
  const none = low === 'emis' ? `There is no conservative figure: at a FOIR 10 percentage points below the lender’s limit, ${e.running ? 'your running EMIs leave nothing for a new EMI' : 'your income supports no EMI'}.` : '';
  if (low === 'property' && high === 'property') return `${cap} sets the loan at ${at}, not your income. A lower FOIR gives the same loan and closing a running loan adds nothing, so there is one figure to plan with.`;
  if (high === 'property') return `${none ? `${none} ` : ''}${cap} stops the loan at ${at}, so closing a running loan or extending the tenure would add nothing.`;
  const more = high === 'cost' ? 'Closing any one of your running loans takes more cash than the extra loan it brings, so the balanced figure is also your maximum.' : high === 'nothing' ? 'You have no running loan to close and the tenure is already the longest allowed here, so the balanced figure is also your maximum.' : '';
  return [none, low === 'property' ? `${cap} sets the loan at ${at}, so a lower FOIR gives the same figure.` : '', more].filter(Boolean).join(' ');
}

// ---- The running loans, one by one ----

/** A running loan on the closure checklist: ticked or not, what closing it adds with the others as they stand. `soon`: a year
 * or less left, so its EMI is not counted and there is nothing to gain. */
export interface ClosureRow extends Pick<Closure, 'net' | 'times' | 'balance'> { k: number; name: string; emi: number; closed: boolean; soon: boolean; left?: number; extra: number; capped: boolean }
export function closureRows(i: EligInput, run: EligRun): ClosureRow[] {
  const shut = closedOf(seatOf(run.input, run.e, 0).close), now = mostOf(run.input);
  return (run.e.loans ?? []).filter((l) => l.soon || l.closed || openLoans(run.e).includes(l)).map((l): ClosureRow => {
    const closed = !l.soon && shut.includes(l.k), balance = i.loans?.[l.k]?.balance, other = l.soon ? undefined : run.e.loans && eligibility({ ...withClosed(run.input, closed ? shut.filter((k) => k !== l.k) : [...shut, l.k]), wanted: undefined });
    const then = other && !other.provisional && other.main ? other.ways[other.main]!.largest : now, extra = Math.max(0, closed ? now - then : then - now);
    return { k: l.k, name: loanName(i.loans, l.k), emi: i.loans?.[l.k]?.emi ?? l.counted ?? 0, closed, soon: !!l.soon, ...(l.monthsLeft !== undefined ? { left: l.monthsLeft } : {}), extra,
      ...(balance !== undefined ? { balance } : {}), ...(l.soon ? {} : payoffOf(extra, balance)), capped: !l.soon && (closed ? run.e.limit : other?.limit) === 'property' };
  });
}

// ---- The ways to meet a shortfall ----

export type BridgeId = 'months' | 'close' | 'bonus' | 'depreciation' | 'plInterest' | 'other' | 'partner' | 'own' | 'price';
/** One way to raise the loan or fund the purchase, on this case's own figures. `field` and `who`: the question it opens;
 * `seat`: what it sets when it is a change the page can make at once. `does` says its effect. */
export interface Bridge { id: BridgeId; name: string; does: string; gain?: number; field?: string; who?: number; seat?: Partial<EligSeat>; k?: number; enough?: boolean }
export function bridgesOf(i: EligInput, e: Eligibility): { short: number; list: Bridge[] } | undefined {
  const r = eligRead(i, e);
  if (!r) return undefined;
  const short = Math.max(r.loan - r.eligible, r.funding?.gap ?? 0), list: Bridge[] = [];
  if (short <= 0) return undefined;
  const property = r.binds === 'property', base = seatOf(i, e, 0), clear = { ...i, wanted: undefined }, up = (n: number) => `raises the loan by ${big(n)}`, enough = (n: number) => n >= short;
  if (!property) {
    if (e.longest !== undefined && e.longest > base.months) { const gain = mostOf({ ...clear, years: undefined }) - r.eligible; if (gain > 0) list.push({ id: 'months', name: `Extend the tenure to ${span(e.longest)}`, does: Cap(up(gain)), gain, seat: { months: e.longest }, enough: enough(gain) }); }
    for (const c of r.closures) if (c.unlocks > 0) list.push({ id: 'close', k: c.k, name: `Close ${loanName(i.loans, c.k)}`, gain: c.unlocks, seat: { close: maskOf([...closedOf(base.close), c.k]) }, enough: enough(c.net ?? c.unlocks),
      does: `${Cap(up(c.unlocks))}${c.balance === undefined ? '; enter its balance to see the cash it takes' : c.net! > 0 ? `. Closing it takes ${big(c.balance)}, which leaves ${big(c.net!)} of net extra cash` : `, but closing it takes ${big(c.balance)}, which is ${c.net! <= -1 ? 'more than' : 'the same as'} the extra loan`}` });
    // An income or an add-back not entered yet: what each lakh a year of it would add, the whole case run again.
    const LAKH = 100000, each = (of: string, n: number) => (n > 0 ? `Each ₹1 lakh of ${of} ${up(n)}` : undefined);
    const tried = (w: number, f: (a: EligInput['applicants'][number]) => EligInput['applicants'][number]) => mostOf({ ...clear, applicants: i.applicants.map((a, k) => (k === w ? f(a) : a)) }) - r.eligible;
    i.applicants.forEach((a, w) => {
      const has = (...k: string[]) => a.incomes.some((l) => k.includes(l.kind) && ok(l.amount) && l.amount > 0), at = { who: w + 1 }, of = i.applicants.length > 1 ? ` (applicant ${w + 1})` : '';
      const line = (x: Partial<IncomeLine> & Pick<IncomeLine, 'kind'>) => (b: typeof a) => ({ ...b, incomes: [...b.incomes, { verifiable: true, continuous: true, all3: true, amount: LAKH, ...x }] });
      if (has('salary') && !has('bonus', 'variable')) list.push({ id: 'bonus', field: 'bonus', ...at, name: `Add the annual bonus${of}`, does: each('annual bonus', tried(w, line({ kind: 'bonus' }))) ?? 'Half of the average bonus is counted' });
      const biz = a.incomes.findIndex((l) => l.kind === 'business' && ok(l.amount) && l.amount > 0);
      if (biz >= 0 && !(a.incomes[biz].depreciation ?? 0)) list.push({ id: 'depreciation', field: 'depreciation', ...at, name: `Add back depreciation${of}`, does: each('annual depreciation', tried(w, (b) => ({ ...b, incomes: b.incomes.map((l, n) => (n === biz ? { ...l, depreciation: LAKH } : l)) }))) ?? 'It is a cost that takes no cash, so it counts as income' });
      if (biz >= 0 && !ok(a.plInterest) && openLoans(e).some((l) => (l.who ?? 1) === w + 1)) list.push({ id: 'plInterest', field: 'plInterest', ...at, name: `Add back loan interest already in the accounts${of}`, does: each('annual loan interest', tried(w, (b) => ({ ...b, plInterest: LAKH }))) ?? 'Your profit has already paid this interest, and the full EMI is deducted again, so the interest is added back' });
      if (biz >= 0 && !has('rent', 'other')) list.push({ id: 'other', field: 'has', ...at, name: `Add rent or other regular income${of}`, does: each('annual rent or other income', tried(w, line({ kind: 'other', exitAge: a.incomes[biz].exitAge }))) ?? 'Income shown in the ITR is counted' });
    });
    const want = Math.max(r.loan, r.eligible) + (r.loan > r.eligible ? 0 : short), goal = Math.min(want, r.property ?? Infinity), most = Math.ceil((2 * (e.counted ?? 0)) / DATA.caps.partnerStep);
    if (ages(i) && i.applicants.length < DATA.caps.partnerMost && most > 0) {
      const at = (n: number) => mostOf(withSeat(clear, e, { ...base, partner: n * DATA.caps.partnerStep }));
      const n = at(most) >= goal ? leastWhole(0, most, (k) => at(k) >= goal) : 0;
      if (n > 0) list.push({ id: 'partner', name: 'Add an earning co-applicant', does: `A co-applicant with ${rs(n * DATA.caps.partnerStep)} of monthly take-home pay raises the loan to ${big(goal)}`, seat: { partner: n * DATA.caps.partnerStep }, enough: goal >= want });
      else if (!n) list.push({ id: 'partner', name: 'Add an earning co-applicant', does: 'Their income is counted with yours' });
    }
  }
  // Property the limit, or money still to find: only the borrower's own money or the price moves it.
  if (property || (r.funding?.gap ?? 0) > 0) list.push({ id: 'own', field: 'own', name: 'Bring more own money', does: `Add ${big(short)} from savings or family to cover the shortfall` });
  if (priceOf(i) !== undefined && buysOn(i)) list.push({ id: 'price', field: 'value', name: 'Choose a lower price', does: property ? 'A lower price needs a smaller loan and less of your own money' : 'A lower price needs a smaller loan' });
  return { short, list };
}
