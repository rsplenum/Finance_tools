/**
 * The largest loan a borrower's cash repays (UX-128, Rahul 01-01-2027), however many sources start and stop. Two limits,
 * neither of them bends: in every period the interest on the balance and the principal together stay within that period's
 * cash, and the last instalment leaves nothing. Each rupee of cash repays what it is worth today at the loan's own rate, so
 * the worth of all of it is the first limit; the interest that each period's cash can pay on the balance then standing is
 * the second. Worked from those sums, then held to the schedule itself, run row by row (`holds`). Pure, no DOM.
 */
import { cashByInstalment, cashIn, type CashPlan, type CashWhat, type Take } from './cash';
import { count, isSchedule, MOST, rateAt, repaymentSchedule, type Every, type Plan, type Schedule } from './schedule';

/** What decides the largest loan: all the cash there is, or one period whose cash must pay the interest on the balance. */
export type MostLimit = { by: 'total' } | { by: 'interest'; /** Its first month and its last. */ from: number; to: number; cash: number } | { by: 'moratorium'; k: number; cash: number };
/** What one source repays on its own, of the loan as borrowed. */
export interface SourceWorth { what: CashWhat; worth: number }
export interface CashMost {
  /** The largest loan, to the ₹1,000 below (the rupee, when it is under ₹1 lakh); 0 when none can be repaid. */
  amount: number;
  limit: MostLimit;
  sources: SourceWorth[];
  /** What all the cash is worth as a loan: above `amount` when a period's interest decides. */
  total: number;
  /** The month of its last instalment. */
  ends: number;
  plan: Plan;
}
/** The three ways to pay compared: every rupee as it comes, one EMI throughout, the same principal throughout. */
export type MostTake = Extract<Take, 'soonest' | 'even' | 'equal'>;
export const MOST_TAKES: MostTake[] = ['soonest', 'even', 'equal'];

const grain = (x: number) => (x >= 1e5 ? 1000 : 1);
/** The months of the moratorium whose interest the listed cash has to pay: from the first month that has any. */
function paysInMoratorium(p: Plan): number[] {
  const c = p.cash as CashPlan, H = p.holidayMonths ?? 0;
  if (!H || p.holidayInterest !== 'paid') return [];
  const months = Array.from({ length: H }, (_, i) => i + 1), first = months.find((k) => cashIn(c, k, p.start) > 0);
  return first === undefined ? [] : months.slice(first - 1);
}

/** Both limits kept, read off the schedule's own rows: repaid in full, every period's interest met from its cash. */
export function holds(p: Plan, made?: Schedule): boolean {
  const s = made ?? repaymentSchedule(p);
  if (!isSchedule(s) || !s.cash || s.cash.left > 0 || s.cash.unpaid.length) return false;
  const cover = p.cash?.cover ?? 1;
  return paysInMoratorium(p).every((k) => s.rows[k - 1].paid <= cashIn(p.cash as CashPlan, k, p.start) / cover + 0.5);
}

/** The cash of a plan as its instalments meet it: each one's most, its one-time sums, its rate and what ₹1 then is worth now. */
function terms(p: Plan) {
  const n = count(p), c = p.cash as CashPlan, { cash, once } = cashByInstalment(p, n), i = [0], v = [1];
  for (let j = 1; j <= n; j++) { i.push((rateAt(p, j) * (p.every as number)) / 1200); v.push(v[j - 1] / (1 + i[j])); }
  // A loan is carried to its first instalment by the moratorium: the balance then, for each ₹1 borrowed.
  const r = repaymentSchedule({ ...p, amount: 1e9, exact: true, kind: 'emi', cash: undefined, runs: undefined });
  return { n, caps: cash.map((x) => x / (c.cover ?? 1)), once, i, v, carried: isSchedule(r) ? r.base / 1e9 : NaN };
}

/** The largest loan a way of paying allows, from the sums: an upper bound the schedule then confirms. */
function bound(p: Plan, take: MostTake): { loan: number; limit: MostLimit; total: number; carried: number } {
  const { n, caps, once, i, v, carried } = terms(p), H = p.holidayMonths as number, every = p.every as number;
  const made = cashByInstalment(p, n);
  let worth = 0, best = Infinity, limit: MostLimit = { by: 'total' };
  const at = (j: number): MostLimit => ({ by: 'interest', from: H + (j - 1) * every + 1, to: H + j * every, cash: made.cash[j] + made.once[j] });
  if (n === 1) take = 'soonest';
  const q = once.reduce((a, x) => a + x, 0);
  let early = 0, level = 0;
  for (let j = 1; j <= n; j++) {
    // Interest first: the balance before instalment j, were all the cash before it paid, at most what its cash can carry.
    const most = i[j] > 0 ? worth + ((caps[j] + once[j]) / i[j]) * v[j - 1] : Infinity;
    // The first month of a tie: a stretch of the same thin cash holds the balance where it is, month after month.
    if (take === 'soonest' && most < best - 1) { best = most; limit = at(j); }
    if (take === 'equal') {
      const a = 1 / n + i[j] * (1 - (j - 1) / n), b = -q / n + i[j] * (((j - 1) * q) / n - early), x = (caps[j] - b) / a;
      if (x < best - 1e-9) { best = x; limit = at(j); }
    }
    worth += (caps[j] + once[j]) * v[j]; early += once[j]; level += v[j];
  }
  if (take === 'even') {
    const low = Math.min(...caps.slice(1)), k = caps.findIndex((x, j) => j > 0 && x === low);
    best = low * level + once.reduce((a, x, j) => a + x * v[j], 0);
    limit = at(k);
  }
  if (worth <= best + 1e-6) { best = worth; limit = { by: 'total' }; }
  let loan = best / carried;
  const r = (p.ratePct as number) / 1200;
  if (r > 0) for (const k of paysInMoratorium(p)) {
    const cash = cashIn(p.cash as CashPlan, k, p.start), x = cash / (p.cash!.cover ?? 1) / r;
    if (x < loan - 1e-9) { loan = x; limit = { by: 'moratorium', k, cash }; }
  }
  return { loan, limit, total: worth / carried, carried };
}

const with_ = (p: Plan, take: MostTake, amount: number): Plan => ({ ...p, kind: 'cash', runs: undefined, amount, cash: { ...(p.cash as CashPlan), take } });
/** A way of paying kept pure: one EMI is one amount, equal principal one principal, neither bent to a thin month's cash. */
function pure(p: Plan, take: MostTake): boolean {
  const s = repaymentSchedule(p);
  if (!isSchedule(s) || !holds(p, s)) return false;
  if (take === 'even') return s.largest - s.first < 1.5;
  if (take === 'equal') { const x = s.rows.filter((r) => r.instalment), a = x[0].principal; return x.every((r) => r.principal - a < 2); }
  return true;
}

/** The largest loan for one way of paying; undefined while anything but the loan amount is still missing. */
export function cashMost(p: Plan, take: MostTake = 'soonest'): CashMost | undefined {
  if (!isSchedule(repaymentSchedule(with_(p, take, 1e5)))) return undefined;
  const b = bound(with_(p, take, 1e5), take), g = grain(b.loan), c = p.cash as CashPlan;
  let amount = Number.isFinite(b.loan) ? Math.floor(b.loan / g + 1e-9) * g : 0;
  // Interest is rounded to the rupee in the schedule, so the sum can stand a step above what its rows repay, never more.
  for (let t = 0; t < 12 && amount > 0 && !pure(with_(p, take, amount), take); t++) amount -= g;
  if (amount > 0 && !pure(with_(p, take, amount), take)) {
    let lo = 0, hi = amount / g;
    while (hi - lo > 1) { const mid = Math.floor((lo + hi) / 2); if (pure(with_(p, take, mid * g), take)) lo = mid; else hi = mid; }
    amount = lo * g;
  }
  amount = Math.max(0, amount);
  const { v, n } = terms(with_(p, take, 1e5));
  const sources = c.streams.map((s): SourceWorth => {
    const alone = cashByInstalment({ ...p, cash: { ...c, streams: [s] } }, n);
    return { what: s.what, worth: alone.cash.reduce((a, x, j) => a + (x / (c.cover ?? 1) + alone.once[j]) * v[j], 0) / b.carried };
  });
  const plan = with_(p, take, amount), s = amount > 0 ? repaymentSchedule(plan) : undefined;
  const ends = s && isSchedule(s) ? [...s.rows].reverse().find((r) => r.instalment)?.k ?? 0 : 0;
  return { amount, limit: b.limit, sources, total: b.total, ends, plan };
}

/** One change to the terms or the cash, and the largest loan after it: what raises the answer, each worked whole. */
export type MostMove =
  | { id: 'every'; every: Every; amount: number }
  | { id: 'moratorium'; months: number; amount: number }
  | { id: 'tenure'; months: number; amount: number }
  | { id: 'rate'; ratePct: number; amount: number }
  | { id: 'cash'; perMonth: number; from: number; amount: number }
  | { id: 'cover'; amount: number }
  | { id: 'added'; amount: number };

export function applyMove(p: Plan, m: MostMove): Plan {
  const c = p.cash as CashPlan;
  switch (m.id) {
    case 'every': return { ...p, every: m.every };
    case 'moratorium': return { ...p, holidayMonths: m.months, holidayInterest: 'added' };
    case 'tenure': return { ...p, tenureMonths: m.months };
    case 'rate': return { ...p, ratePct: m.ratePct };
    case 'cash': return { ...p, cash: { ...c, streams: [...c.streams, { what: 'income', amount: m.perMonth, from: m.from }] } };
    case 'cover': return { ...p, cash: { ...c, cover: undefined } };
    case 'added': return { ...p, holidayInterest: 'added' };
  }
}
/** What raises the largest loan, in the order a borrower can act on it; a change that adds nothing is left out. */
export function mostMoves(p: Plan, now: CashMost, take: MostTake = 'soonest'): MostMove[] {
  const out: MostMove[] = [], H = p.holidayMonths as number, T = p.tenureMonths as number, every = p.every as number;
  const ask = (m: MostMove) => { const r = cashMost(applyMove(p, m), take); if (r && r.amount > now.amount) out.push({ ...m, amount: r.amount }); };
  if (now.limit.by === 'interest') {
    // A thin period among full ones: the instalments fewer and further apart, each with a whole round of the cash.
    const fewer = ([3, 6, 12] as Every[]).filter((e) => e > every && (T - H) % e === 0).map((e) => ({ id: 'every' as const, every: e, amount: cashMost({ ...p, every: e }, take)?.amount ?? 0 }));
    const top = fewer.reduce((a, x) => (x.amount > a.amount * 1.02 ? x : a), { id: 'every' as const, every: every as Every, amount: now.amount });
    if (top.every !== every && top.amount > now.amount) out.push(top);
    // A thin start: the instalments begin only when a later source does.
    const starts = [...new Set((p.cash as CashPlan).streams.filter((x) => x.what !== 'season').map((x) => x.from - 1))];
    // A one-time sum alone repays the loan at once; any other source needs a year of instalments.
    const least = (p.cash as CashPlan).streams.every((x) => x.what === 'once') ? 1 : 12;
    const waits = starts.filter((m) => m > H && T - m >= least && (T - m) % every === 0).map((months) => ({ id: 'moratorium' as const, months, amount: cashMost({ ...p, holidayMonths: months, holidayInterest: 'added' }, take)?.amount ?? 0 }));
    const wait = waits.sort((a, b) => b.amount - a.amount)[0];
    if (wait && wait.amount > now.amount) out.push(wait);
  }
  if (now.limit.by === 'moratorium') ask({ id: 'added', amount: 0 });
  const longer = Math.min(MOST.tenureMonths, T + 60);
  if (longer > T && (longer - T) % every === 0) ask({ id: 'tenure', months: longer, amount: 0 });
  ask({ id: 'cash', perMonth: 10000, from: H + 1, amount: 0 });
  const rate = p.ratePct as number;
  if (rate > 1 && !(p.rates ?? []).length) ask({ id: 'rate', ratePct: Math.round((rate - 0.5) * 100) / 100, amount: 0 });
  if ((p.cash?.cover ?? 1) > 1) ask({ id: 'cover', amount: 0 });
  return out;
}
