/**
 * What the loan eligibility's issued paper reads (ELIG-PAPER6): the written proof of the maximum eligible loan step by step,
 * the stresses on the interest rate, the income and the property's value, the repayment methods set side by side for one
 * loan, and its repayment schedule year by year. Each is the engine run again or its own schedule; the paper computes
 * nothing. Worked a second way in `tests/elig-paper.test.ts`.
 */
import DATA from './data/elig-officer.json';
import { assetCost, buysOn, capOf, rateOf, RBI_LTV, WAYS, type Cap, type CountedLine, type EligInput, type Eligibility, type Stretch, type WayId } from './eligibility';
import { eligRead, repaid, type EligRead } from './elig-officer';
import { carriesAt, ceilTo, runElig } from './elig-seat';
import { castWithTotal } from './cast';
import { annuityFactor } from './loan';
import { loanName } from './loan-name';
import { isSchedule, repaymentSchedule, tierAim, type Plan, type Schedule } from './schedule';

const ok = (n: number | undefined): n is number => n !== undefined && Number.isFinite(n);
const least = (...n: (number | undefined)[]) => Math.min(...n.filter(ok));
const Q = DATA.queries, ROUND = 1000;

/** The case read at a loan of this amount: every reading the engine's own, as if that loan had been sought. */
export function readAt(i: EligInput, r: EligRead, loan: number): EligRead | undefined {
  if (loan === r.loan) return r;
  const x = { ...i, wanted: loan };
  return eligRead(x, runElig(x));
}

// ---- The written proof ----

export type StepId = 'income' | 'property' | 'needed';
export interface ProofIncome { who: number; line: CountedLine; amount: number }
export interface ProofLoan { k?: number; name: string; amount: number }
export interface EligProof {
  /** The months of the loan the proof stands on: those whose surplus holds the EMI down. */
  from: number; to: number;
  /** Step 1: each income counted in those months, a month, and their total (whole rupees, the parts adding to it). */
  incomes: ProofIncome[]; income: number;
  /** Step 2: the part of the income retained for living expenses, the most the FOIR allows for every EMI, each existing
   * EMI off it, and the surplus. */
  keep: number; foirPct: number; most: number; loans: ProofLoan[]; surplus: number;
  /** Step 3: the loan that surplus repays as one EMI. `perLakh` the EMI on ₹1,00,000 at the rate and tenure, only where the
   * surplus divided by it is the engine's loan, to as many decimals as give that loan back; `exact` that loan before it is rounded down; `more` what a repayment
   * other than one EMI adds to it. */
  ratePct: number; months: number; instalments: number; perLakh?: number; exact?: number; one?: number; more?: number; way: WayId; byIncome: number;
  /** Step 4: the property's limits. `capped`: RBI's ceiling is the most its band allows, under its share of the cost. */
  cap?: Cap; capped?: boolean;
  /** Step 5: cost and charges less the applicants' own money, up to the next thousand. */
  needed?: { price: number; charges?: number; own: number; net: number; loan: number };
  /** The lowest of the steps, and which it is. `supported` the lowest without step 5, the most the case supports. */
  loan: number; binds: StepId; supported: number; steps: { id: StepId; amount: number }[];
}
const countedAt = (l: CountedLine, k: number) => (k < l.from || (l.to !== undefined && k > l.to) ? 0 : l.restored && k >= l.restored.from ? l.restored.counted : l.counted);

/** What the purchase needs of the bank, when the price and the applicants' own money are given. */
export function neededOf(i: EligInput): EligProof['needed'] {
  const price = assetCost(i);
  if (!buysOn(i) || price === undefined || !ok(i.own)) return undefined;
  const net = Math.max(0, price + (i.charges ?? 0) - i.own);
  return { price, ...(ok(i.charges) ? { charges: i.charges } : {}), own: i.own, net, loan: ceilTo(net, ROUND) };
}

/** The maximum eligible loan proved line by line. None where the lines do not add to the engine's own month. */
export function eligProof(i: EligInput, e: Eligibility, r: EligRead): EligProof | undefined {
  const main = e.main && e.ways[e.main], one = e.ways.emi, base = one ?? main;
  if (!main || !base) return undefined;
  const span = e.stretches.filter((s) => s.to > e.hold && s.from <= base.months);
  if (!span.length) return undefined;
  const s = span.reduce<Stretch>((a, b) => (b.room < a.room ? b : a), span[0]), at = Math.max(s.from, e.hold + 1);
  const lines = e.lines.map((line) => ({ line, exact: countedAt(line, at) })).filter((l) => l.exact !== 0);
  const open = (e.loans ?? []).filter((l) => !l.soon && !l.closed && (l.counted ?? 0) > 0 && (l.monthsLeft === undefined || l.monthsLeft >= at));
  const loans: ProofLoan[] = open.map((l) => ({ k: l.k, name: loanName(i.loans, l.k), amount: l.counted! }));
  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
  if (Math.abs(sum(lines.map((l) => l.exact)) - s.income) > 0.01) return undefined;
  if (Math.abs(sum(loans.map((l) => l.amount)) - s.running) > 0.01) {
    if (loans.length || s.running <= 0) return undefined;
    loans.push({ name: 'Existing EMIs', amount: s.running });
  }
  const cast = castWithTotal(lines.map((l) => l.exact)), emis = castWithTotal(loans.map((l) => l.amount));
  // Whole rupees, each line taken off the one above it, so the column casts and the amount retained is the rule's own.
  const keep = Math.round(s.keep), most = cast.total - keep, surplus = Math.max(0, most - emis.total);
  const byIncome = r.aged, oneLoan = one ? one.carries ?? one.largest : undefined;
  const rate = rateOf(i).pct, m = rate / 1200, n = base.instalments, grown = e.hold > 0 && i.build?.interest === 'added' ? Math.pow(1 + m, e.hold) : 1;
  const whole1 = one && n > 0 ? (100000 * grown) / annuityFactor(m, n) : undefined, back = (p: number) => { const x = (surplus / p) * 100000; return oneLoan !== undefined && x >= oneLoan && x - oneLoan < 2 * ROUND; };
  const perLakh = whole1 && [2, 3, 4, 6].map((d) => Number(whole1.toFixed(d))).find(back), exact = perLakh ? (surplus / perLakh) * 100000 : undefined;
  const whole = one && ok(exact) && !one.bullets?.length && oneLoan !== undefined && exact >= oneLoan && exact - oneLoan < 2 * ROUND;
  const needed = neededOf(i);
  const steps: EligProof['steps'] = [{ id: 'income', amount: byIncome }, ...(e.cap ? [{ id: 'property' as const, amount: e.cap.amount }] : []), ...(needed && needed.loan > 0 ? [{ id: 'needed' as const, amount: needed.loan }] : [])];
  const low = steps.reduce((a, b) => (b.amount < a.amount ? b : a)), loan = Math.min(low.amount, r.eligible);
  return { from: at, to: Math.min(s.to, base.months), incomes: lines.map((l, k) => ({ who: l.line.who, line: l.line, amount: cast.parts[k] })), income: cast.total,
    keep, foirPct: s.income > 0 ? ((s.income - s.keep) / s.income) * 100 : 0, most, loans: loans.map((l, k) => ({ ...l, amount: emis.parts[k] })), surplus,
    ratePct: rate, months: base.months, instalments: n, ...(whole ? { perLakh, exact: Math.floor(exact! + 1e-6) } : {}), ...(oneLoan !== undefined ? { one: oneLoan } : {}), ...(oneLoan !== undefined && byIncome > oneLoan ? { more: byIncome - oneLoan } : {}), way: e.main!, byIncome,
    ...(e.cap ? { cap: e.cap, ...(e.cap.rbi && e.cap.rbi.amount + ROUND <= (e.cap.cost * e.cap.rbi.pct) / 100 ? { capped: true } : {}) } : {}), ...(needed ? { needed } : {}), loan, binds: low.id, supported: r.eligible, steps };
}

/** Closing existing loans, on the paper's own definition of the maximum: never past what the purchase needs. `from` the
 * maximum with every EMI paid; `alone` every loan whose closure by itself gives all that closing every loan gives, least balance first. */
export interface PaperClosure { emi: number; balance?: number; eligible: number; unlocks: number; net?: number }
export interface EligClosures { from: number; needed?: number; rows: (PaperClosure & { k: number })[]; all?: PaperClosure & { property: boolean; needs: boolean }; alone: number[] }
export function eligClosures(i: EligInput, r: EligRead): EligClosures {
  const need = neededOf(i)?.loan, top = need !== undefined && need > 0 ? need : undefined, from = least(r.eligible, top);
  const at = (c: { emi: number; balance?: number; eligible: number }): PaperClosure => { const eligible = Math.max(from, least(c.eligible, top)), unlocks = eligible - from;
    return { emi: c.emi, ...(ok(c.balance) ? { balance: c.balance, net: unlocks - c.balance } : {}), eligible, unlocks }; };
  const rows = r.closures.map((c) => ({ k: c.k, ...at(c) })), all = r.closeAll && { ...at(r.closeAll), property: r.closeAll.property && least(r.closeAll.eligible, top) === r.closeAll.eligible, needs: top !== undefined && top < r.closeAll.eligible };
  const alone = all && all.unlocks > 0 && rows.length > 1 ? rows.filter((c) => c.unlocks === all.unlocks).sort((a, b) => (a.balance ?? Infinity) - (b.balance ?? Infinity) || a.emi - b.emi).map((c) => c.k) : [];
  return { from, ...(top !== undefined ? { needed: top } : {}), rows, ...(all ? { all } : {}), alone };
}

/** The income the loan sought calls for, in its parts: its own EMI, the existing EMIs and what is retained for living
 * expenses. None on a pension or a lease, whose rule is another. */
export function soughtIncome(i: EligInput, e: Eligibility): { emi: number; running: number; keep: number; income: number } | undefined {
  const w = e.wanted;
  if (!w || i.loan === 'pension' || i.loan === 'lrd') return undefined;
  const keep = w.incomeNeeded - w.emi - w.running;
  return keep >= 0 && Math.abs(w.need - w.emi - w.running) < 1 ? { emi: w.emi, running: w.running, keep, income: w.incomeNeeded } : undefined;
}

/** RBI's band a home loan of this amount falls in: its ceiling, and the amounts the band runs between. */
export function bandOf(loan: number): { pct: number; over: number; upTo?: number } {
  const b = RBI_LTV.bands, k = b.findIndex((x) => x.upTo === undefined || loan <= x.upTo);
  return { pct: b[k].pct, over: k ? b[k - 1].upTo! : 0, ...(b[k].upTo !== undefined ? { upTo: b[k].upTo } : {}) };
}

/** The loan the paper's repayment, stress and schedule are worked on: the loan sought where the case supports it, else the
 * maximum eligible loan the proof ends on. */
export const assessedLoan = (r: EligRead, p?: EligProof): number => Math.min(r.eligible, r.asked ? r.loan : p?.loan ?? r.eligible);

// ---- The stresses ----

export type StressId = 'base' | 'rate' | 'income' | 'value';
/** One line of the stress table on one loan: its EMI, FOIR and LTV then, and the maximum eligible loan left. `cut` what
 * the loan would have to come down by to stay within it. */
export interface EligStress { id: StressId; by: number; ratePct: number; emi: number; foir: number; norm: number; ltv?: number; eligible: number; change: number; cut: number }
export interface EligStresses { loan: number; rows: EligStress[];
  /** The loan stands at what the income or the property allows, less than ₹1,000 below it. */
  full?: 'foir' | 'ltv' }

/** The property worth this much less. */
export const valueCut = (i: EligInput, pct: number): EligInput => ({ ...i, asset: { ...i.asset, ...(ok(i.asset?.value) ? { value: (i.asset!.value! * (100 - pct)) / 100 } : {}), ...(ok(i.asset?.plot) ? { plot: (i.asset!.plot! * (100 - pct)) / 100 } : {}) } });
/** Every income counted (a lease's rent too) this much lower. */
export const incomeCut = (i: EligInput, pct: number): EligInput => (i.loan === 'lrd' ? { ...i, lease: i.lease && { ...i.lease, ...(ok(i.lease.rent) ? { rent: (i.lease.rent * (100 - pct)) / 100 } : {}) } } : { ...i, incomePct: ((i.incomePct ?? 100) * (100 - pct)) / 100 });

export function eligStresses(i: EligInput, r: EligRead, loan: number): EligStresses | undefined {
  const at = readAt(i, r, loan);
  if (!at) return undefined;
  const base = { ...i, wanted: undefined }, row = (id: StressId, by: number, x: Partial<EligStress> & { eligible: number }): EligStress => ({
    id, by, ratePct: at.ratePct, emi: at.emi, foir: at.foir, norm: at.norm, ...(ok(at.ltv) ? { ltv: at.ltv } : {}), ...x, change: x.eligible - at.eligible, cut: Math.max(0, loan - x.eligible) });
  const rows = at.stress.map((s) => row(s.points ? 'rate' : 'base', s.points, { ratePct: s.ratePct, emi: s.emi, foir: s.foir, eligible: s.largest }));
  for (const by of Q.incomePoints) {
    const then = repaid(incomeCut(i, by), loan, true);
    // A lower income changes the EMI's share of it, never the EMI. A lease's taxes do not fall with its rent, so its share is read off the rent then left.
    rows.push(row('income', by, { foir: i.loan === 'lrd' && then ? then.foir : at.foir * (100 / (100 - by)), ...(then ? { norm: then.norm } : {}), eligible: least(carriesAt(incomeCut(base, by)), at.property) }));
  }
  if (at.property !== undefined) for (const by of Q.valuePoints) {
    const c = capOf(valueCut(i, by));
    if (c) rows.push(row('value', by, { ltv: (loan / c.cost) * 100, eligible: least(at.aged, c.amount) }));
  }
  const full = loan + ROUND > at.aged ? 'foir' as const : at.property !== undefined && loan + ROUND > at.property ? 'ltv' as const : undefined;
  return { loan, rows, ...(full ? { full } : {}) };
}

// ---- The repayment methods on one loan ----

/** One method on the loan: its first and final month's payment, the interest in all and what it saves against one EMI.
 * `fits`: every payment within the surplus. */
export interface EligMethod { id: WayId; first: number; last: number; months: number; interest: number; saved: number; fits: boolean; chosen: boolean; schedule: Schedule }

const planOf = (i: EligInput, e: Eligibility, loan: number, months: number, kind: Plan['kind']): Plan =>
  ({ amount: loan, ratePct: rateOf(i).pct, tenureMonths: months, holidayMonths: e.hold, every: 1, kind, ...(e.hold > 0 ? { holidayInterest: i.build?.interest === 'added' ? 'added' as const : 'paid' as const } : {}) });
const made = (p: Plan): Schedule | undefined => { const s = repaymentSchedule(p); return isSchedule(s) ? s : undefined; };
const ends = (s: Schedule, hold: number) => ({ first: s.rows.find((x) => x.k === hold + 1)?.paid ?? 0, last: s.rows[s.rows.length - 1].paid });

/** The method the loan is repaid by and its whole schedule, the engine's own for that sum. */
export function eligSchedule(i: EligInput, loan: number): { way: WayId; schedule: Schedule; hold: number } | undefined {
  const x = { ...i, wanted: loan }, e = runElig(x), at = repaid(x, loan), w = e.wanted;
  if (!at || !w) return undefined;
  const id = at.stepped && e.main ? e.main : 'emi', way = e.ways[id], got = (schedule: Schedule | undefined) => (schedule ? { way: id, schedule, hold: e.hold } : undefined);
  if (way && way.largest === loan) return got(way.schedule);
  if (id === 'emi') return got(made(planOf(x, e, loan, w.months, 'emi')));
  // The tiers the answer reads for this loan, by the same plan, so that the interest is the same to the rupee.
  const aim = id !== 'tiered' ? undefined : w.aims?.firstLow ? 'firstLow' as const : w.aims?.leastInterest ? 'leastInterest' as const : undefined, tiers = w.aims?.[aim ?? 'firstLow']?.tiers;
  if (aim && tiers) {
    const q = tierAim({ ...planOf(x, e, loan, tiers[tiers.length - 1].to, 'tiered'), tiers: tiers.map((t) => ({ count: t.to - t.from + 1, surplus: t.room })) }, aim);
    return 'needs' in q ? undefined : got(made(q));
  }
  return got(w.ways?.[id]?.schedule);
}

export function eligMethods(i: EligInput, loan: number): EligMethod[] {
  const x = { ...i, wanted: loan }, e = runElig(x), w = e.wanted, own = eligSchedule(i, loan);
  if (!w || !own) return [];
  const one = made(planOf(x, e, loan, w.months, 'emi')), out: EligMethod[] = [], plain = !w.bullets && one;
  const room = (k: number) => Math.floor((e.stretches.find((s) => k >= s.from && k <= s.to)?.room ?? 0) + 1e-6);
  const add = (id: WayId, s: Schedule | undefined) => {
    if (!s || out.some((m) => m.id === id)) return;
    out.push({ id, ...ends(s, e.hold), months: s.rows[s.rows.length - 1].k, interest: s.interest, saved: plain ? plain.interest - s.interest : 0, fits: id === own.way || s.rows.every((q) => q.k <= e.hold || q.paid <= room(q.k)), chosen: id === own.way, schedule: s });
  };
  if (!plain) { add(own.way, own.schedule); return out; }
  add('emi', plain);
  add(own.way, own.schedule);
  add('principal', made(planOf(x, e, loan, w.months, 'equal-principal')));
  // Tiers and an EMI that steps up are set beside the others only where the case repays by them.
  for (const id of WAYS) if (id !== 'tiered' && id !== 'ends') add(id, w.ways?.[id]?.schedule);
  return out;
}
