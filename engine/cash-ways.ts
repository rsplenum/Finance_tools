/**
 * When the cash cannot repay the loan (UX-128): every change that would, each found by running the whole schedule again,
 * never by a formula beside it. And for the principal a borrower decides themselves: what it adds up to against the loan.
 * Pure, no DOM; engine/cash-check.ts works the largest loan and the amount left a second way.
 */
import { asPaid, MOST, count, isSchedule, repaymentSchedule, type Plan } from './schedule';
import { cashIn, type CashPlan } from './cash';

export type CashWay =
  | { id: 'more'; perMonth: number; from: number }
  | { id: 'tenure'; months: number; more: number }
  | { id: 'amount'; amount: number; less: number }
  | { id: 'lump'; amount: number }
  | { id: 'rate'; ratePct: number }
  | { id: 'holidayPaid'; added: number }
  | { id: 'cover' }
  /** One's own principal given up for every rupee the cash allows. */
  | { id: 'take' }
  /** One's own periods: the last one's principal raised to repay what the earlier ones leave. */
  | { id: 'rest'; principal: number };

/** What the cash leaves unpaid under a plan; undefined when the plan cannot be worked. */
const leftOf = (p: Plan): number | undefined => { const r = repaymentSchedule(p); return isSchedule(r) ? r.cash?.left : undefined; };
const repays = (p: Plan) => leftOf(p) === 0;

/** The least whole number from `lo` (fails) to `hi` (works) that works; none when `hi` does not. */
function least(lo: number, hi: number, works: (n: number) => boolean): number | undefined {
  if (!works(hi)) return undefined;
  while (hi - lo > 1) { const mid = Math.floor((lo + hi) / 2); if (works(mid)) hi = mid; else lo = mid; }
  return hi;
}

/** One's own principal, each period moved by the same rupees a month, so the periods' ratio stays readable. */
const withMore = (p: Plan, x: number): Plan => {
  const c = p.cash as CashPlan;
  if (c.take === 'own') return { ...p, runs: (p.runs ?? []).map((r) => ({ ...r, principal: (r.principal as number) + x * (p.every as number) })) };
  return { ...p, cash: { ...c, streams: [...c.streams, { what: 'income', amount: x * (c.cover ?? 1), from: (p.holidayMonths as number) + 1 }] } };
};
/** A longer tenure; one's own last period runs on to it. */
export function withTenure(p: Plan, months: number): Plan {
  const q = { ...p, tenureMonths: months };
  if (p.cash?.take !== 'own' || !p.runs?.length) return q;
  const n = count(q), before = p.runs.slice(0, -1).reduce((a, r) => a + r.count, 0);
  return { ...q, runs: p.runs.map((r, i) => (i === p.runs!.length - 1 ? { ...r, count: n - before } : r)) };
}

/** The same cash with every rupee of it repaying the loan, whatever principal was typed. */
const soonest = (p: Plan): Plan => ({ ...p, runs: undefined, cash: { ...(p.cash as CashPlan), take: 'soonest' } });
/** What stays unpaid when one's own principal is given up for all of the cash, where that leaves less; the most this cash
 * can do, so a borrower sees whether the principal or the cash is the limit. */
export function allCash(p: Plan): { left: number } | undefined {
  if (p.cash?.take !== 'own' || !p.cash.streams.some((x) => x.what !== 'once')) return undefined;
  const left = leftOf(soonest(p)), now = leftOf(p);
  return left !== undefined && now !== undefined && left < now - 1 ? { left } : undefined;
}

/**
 * The changes that repay the loan, each alone and each verified by its own run, in the order a borrower can act on them;
 * none when the loan is repaid already. A way is left out when it does not exist within the page's limits.
 */
export function cashWays(p: Plan): CashWay[] {
  const left = leftOf(p);
  if (!left) return [];
  const out: CashWay[] = [], c = p.cash as CashPlan, every = p.every as number, n = count(p), H = p.holidayMonths as number;
  // More a month, to the next ₹100: an equal share of what is left is more than enough once interest stops growing on it.
  if (c.take === 'own' && allCash(p)?.left === 0) out.push({ id: 'take' });
  const step = 100, top = Math.ceil((left / (n * every) + left) / step) + 1;
  const more = least(0, top, (x) => repays(withMore(p, x * step)));
  // One's own principal with cash given is held to the cash: more principal alone may not fit in it.
  if (more) out.push({ id: 'more', perMonth: more * step, from: H + 1 });
  if (c.take === 'own' && (p.runs?.length ?? 0) > 1) {
    const s = repaymentSchedule(p), runs = p.runs!, z = runs[runs.length - 1], before = runs.slice(0, -1).reduce((a, r) => a + r.count * (r.principal as number), 0);
    const once = c.streams.reduce((a, x) => a + (x.what === 'once' ? x.amount : 0), 0);
    const principal = isSchedule(s) ? Math.ceil((s.base - before - once) / z.count) : 0;
    if (principal > (z.principal as number) && repays(withWay(p, { id: 'rest', principal }))) out.push({ id: 'rest', principal });
  }
  // A longer tenure, in whole years where one works, else the last months the page takes.
  const now = p.tenureMonths as number, room = Math.floor((MOST.tenureMonths - now) / 12);
  const years = room > 0 ? least(0, room, (y) => repays(withTenure(p, now + y * 12))) : undefined;
  if (years) out.push({ id: 'tenure', months: now + years * 12, more: years * 12 });
  // The largest loan this repays, to the ₹1,000 below.
  const amount = p.amount as number, k = least(0, Math.max(1, Math.ceil(amount / 1000) - 1), (x) => repays({ ...p, amount: amount - x * 1000 }));
  if (k && amount - k * 1000 > 0) out.push({ id: 'amount', amount: amount - k * 1000, less: k * 1000 });
  out.push({ id: 'lump', amount: Math.ceil(left) });
  // The rate at which the same cash repays it, to 0.05 below.
  const rate = p.ratePct as number, r = (x: number) => Math.round((rate - x * 0.05) * 100) / 100;
  if (rate > 0.05 && !(p.rates ?? []).length && c.take !== 'own') { const x = least(0, Math.floor(rate / 0.05), (t) => repays({ ...p, ratePct: r(t) })); if (x) out.push({ id: 'rate', ratePct: r(x) }); }
  if (H > 0 && p.holidayInterest === 'added') {
    const paid = { ...p, holidayInterest: 'paid' as const }, s = repaymentSchedule(p);
    if (repays(paid) && isSchedule(s)) out.push({ id: 'holidayPaid', added: s.base - amount });
  }
  if ((c.cover ?? 1) > 1 && repays({ ...p, cash: { ...c, cover: undefined } })) out.push({ id: 'cover' });
  return out;
}

/** A way carried into the plan (the page does the same with the boxes): for the tests, and for a way's own schedule. */
export function withWay(p: Plan, w: CashWay): Plan {
  const c = p.cash as CashPlan;
  switch (w.id) {
    case 'more': return withMore(p, w.perMonth);
    case 'tenure': return withTenure(p, w.months);
    case 'amount': return { ...p, amount: w.amount };
    case 'lump': return { ...p, cash: { ...c, streams: [...c.streams, { what: 'once', amount: w.amount, from: p.tenureMonths as number }] } };
    case 'rate': return { ...p, ratePct: w.ratePct };
    case 'holidayPaid': return { ...p, holidayInterest: 'paid' };
    case 'rest': return { ...p, runs: (p.runs ?? []).map((r, i, a) => (i === a.length - 1 ? { ...r, principal: w.principal } : r)) };
    case 'cover': return { ...p, cash: { ...c, cover: undefined } };
    case 'take': return soonest(p);
  }
}

/** One's own principal against the loan: what the periods add up to, and the level principal that would repay it all. */
export interface OwnPrincipal { total: number; owed: number; short: number; level: number; firstInterest: number }
export function ownPrincipal(p: Plan): OwnPrincipal | undefined {
  const s = repaymentSchedule(p);
  if (!isSchedule(s) || p.cash?.take !== 'own') return undefined;
  const once = p.cash.streams.reduce((a, x) => a + (x.what === 'once' ? x.amount : 0), 0);
  const total = (p.runs ?? []).reduce((a, r) => a + r.count * (r.principal as number), 0) + once;
  const first = s.rows.find((r) => r.instalment);
  return { total, owed: s.base, short: Math.max(0, s.base - total), level: Math.ceil((s.base - once) / s.planned), firstInterest: first ? first.interest * (p.every as number) : 0 };
}

/** The most principal the first instalment's cash leaves after its interest, and the months whose own principal is more. */
export function cashLimits(p: Plan): { first: number; cash: number; interest: number } | undefined {
  const s = repaymentSchedule(p);
  if (!isSchedule(s) || !p.cash?.streams.length) return undefined;
  const k = s.rows.findIndex((r) => r.instalment), every = p.every as number, period = s.rows.slice(k - every + 1, k + 1);
  const cash = period.reduce((a, r) => a + (r.cash ?? 0), 0), interest = period.reduce((a, r) => a + r.interest, 0);
  return { cash, interest, first: Math.max(0, Math.floor(cash / (p.cash.cover ?? 1)) - interest) };
}

/** The moratorium's interest against the cash listed for those months: whether any is listed, and what it leaves to other funds. */
export function moratoriumCash(p: Plan): { listed: boolean; months: number; short: number } | undefined {
  const s = repaymentSchedule(p), H = p.holidayMonths ?? 0;
  if (!isSchedule(s) || !p.cash || !H || p.holidayInterest !== 'paid') return undefined;
  const at = s.rows.slice(0, H).map((r) => ({ cash: cashIn(p.cash as CashPlan, r.k, p.start), paid: r.paid })), less = at.filter((x) => x.paid - x.cash > 0.5);
  return { listed: at.some((x) => x.cash > 0), months: less.length, short: less.reduce((a, x) => a + x.paid - x.cash, 0) };
}

/** One stretch of the repayment over which the cash stays the same: what comes in, what is paid and what is still owed. */
export interface CashPhase { from: number; to: number; cash: number; low: number; high: number; interest: number; principal: number; closing: number }
/** The stretches the cash itself makes, the moratorium first when there is one; none when the cash changes too often to
 * list (a rise every year, a season), where the year-wise table says it. Sums of the schedule's own rows. */
export function cashPhases(p: Plan, most = 8): CashPhase[] {
  const made = repaymentSchedule(p);
  if (!isSchedule(made) || p.kind !== 'cash') return [];
  const s = asPaid(p, made);
  const out: CashPhase[] = [], H = p.holidayMonths as number;
  for (const r of s.rows) {
    const cash = r.cash ?? 0, z = out[out.length - 1];
    const same = z && (r.k <= H ? z.to < H : z.from > H && Math.abs(z.cash - cash) < 0.005);
    const pays = r.k <= H ? r.paid : r.instalment ? r.paid : undefined;
    if (same) { z.to = r.k; z.interest += r.interest; z.principal += r.principal + (r.prepaid ?? 0); z.closing = r.closing; if (pays !== undefined) { z.low = Math.min(z.low, pays); z.high = Math.max(z.high, pays); } }
    else out.push({ from: r.k, to: r.k, cash: r.k <= H ? 0 : cash, low: pays ?? Infinity, high: pays ?? 0, interest: r.interest, principal: r.principal + (r.prepaid ?? 0), closing: r.closing });
  }
  return out.length <= most ? out.map((x) => ({ ...x, low: Number.isFinite(x.low) ? x.low : x.high })) : [];
}

/** A flat rate is charged on the whole loan to the end: its level instalment, and the yearly rate on the reducing balance
 * that gives the same instalment (bisection; checked by putting it back through the annuity). Undefined when unreadable. */
export function flatRate(amount: number, flatPct: number, months: number, every: number): { instalment: number; ratePct: number } | undefined {
  const n = months / every;
  if (!(amount > 0) || !(flatPct >= 0) || !Number.isInteger(n) || n < 1) return undefined;
  const instalment = (amount * (1 + (flatPct * months) / 1200)) / n;
  if (flatPct === 0) return { instalment, ratePct: 0 };
  const pay = (pct: number) => { const r = (pct * every) / 1200; return (amount * r) / (1 - Math.pow(1 + r, -n)); };
  let lo = 0, hi = flatPct * 4 + 1;
  for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2; if (m > 0 && pay(m) > instalment) hi = m; else lo = m; }
  return { instalment, ratePct: (lo + hi) / 2 };
}
