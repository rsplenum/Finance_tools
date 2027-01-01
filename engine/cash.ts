/**
 * Cash for a loan, and the repayment designed from it (UX-128): what the borrower can pay, when each source of it starts
 * and stops, and a schedule that never asks for more than that. Each month's interest is the balance's own; what the cash
 * leaves after it is the most principal that month can take. Pure, no DOM; engine/schedule.ts runs it month by month and
 * engine/cash-check.ts works it again by present values.
 */
import type { Every, Plan, Run } from './schedule';

/** What a source of cash is: it decides what is asked of it. */
export type CashWhat = 'income' | 'rent' | 'freed' | 'season' | 'once';
export const CASH_WHATS: CashWhat[] = ['income', 'rent', 'freed', 'season', 'once'];

/** One source of cash for this loan. Months count from the loan's first month, 1. */
export interface Stream {
  what: CashWhat;
  /** Per month while it lasts; for `once`, the whole sum. */
  amount: number;
  /** Its first month; for `once`, its only one. */
  from: number;
  /** Its last month; none when it lasts as long as the loan. */
  to?: number;
  /** How much it rises every 12 months from its first. */
  risePct?: number;
  /** Calendar months it comes in (1 January to 12 December), for `season`; the loan's start month is then needed. */
  months?: number[];
}

/** How the principal is taken from the cash. */
export type Take = 'even' | 'share' | 'equal' | 'first' | 'later' | 'soonest' | 'own';
export const TAKES: Take[] = ['even', 'share', 'equal', 'first', 'later', 'soonest', 'own'];

export interface CashPlan {
  streams: Stream[];
  take: Take;
  /** Cash kept for every ₹1 paid: 1.25 pays at most 1 ÷ 1.25 of the cash. None: all of it may be paid. */
  cover?: number;
}

/** The sources a borrower may list: enough for every one a lender would read, few enough to check by eye. */
export const STREAMS_MOST = 12;
/** The cushion the page accepts. */
export const COVER_MOST = 5;

const whole = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n);
const ok = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);

export type CashNeed = 'cash' | 'cashRow' | 'cashStart' | 'take' | 'cover' | 'own';

/** What the cash plan still needs, in the order the page asks it. */
export function cashNeeds(p: Plan): CashNeed[] {
  const c = p.cash, out: CashNeed[] = [];
  const s = c?.streams ?? [];
  if (!s.length && c?.take !== 'own') out.push('cash');
  if (s.length > STREAMS_MOST || s.some((x) => !CASH_WHATS.includes(x.what) || !ok(x.amount) || x.amount <= 0 || !whole(x.from) || x.from < 1
    || (x.to !== undefined && (!whole(x.to) || x.to < x.from)) || (x.risePct !== undefined && (!ok(x.risePct) || x.risePct <= -100 || x.risePct > 100))
    || (x.what === 'season' && (!x.months?.length || x.months.some((m) => !whole(m) || m < 1 || m > 12))))) out.push('cashRow');
  if (s.some((x) => x.what === 'season') && !p.start) out.push('cashStart');
  if (!c?.take || !TAKES.includes(c.take)) out.push('take');
  if (c?.cover !== undefined && (!ok(c.cover) || c.cover < 1 || c.cover > COVER_MOST)) out.push('cover');
  if (c?.take === 'own') {
    const r = p.runs ?? [], n = ((p.tenureMonths as number) - (p.holidayMonths as number)) / (p.every as number);
    if (!r.length || r.some((x) => !whole(x.count) || x.count < 1 || !ok(x.principal) || (x.principal as number) < 0) || r.reduce((a, x) => a + x.count, 0) !== n) out.push('own');
  }
  return out;
}

/** The calendar month (1 to 12) of the loan's month `k`, from its start 'YYYY-MM'. */
export const calendarOf = (start: string, k: number) => ((Number(start.slice(5, 7)) - 1 + k - 1) % 12) + 1;

/** One source's cash in the loan's month `k`; a one-time sum is not in it (`onceIn`). */
export function streamAt(s: Stream, k: number, start?: string): number {
  if (s.what === 'once' || k < s.from || (s.to !== undefined && k > s.to)) return 0;
  if (s.what === 'season' && !(start && s.months?.includes(calendarOf(start, k)))) return 0;
  return s.amount * Math.pow(1 + (s.risePct ?? 0) / 100, Math.floor((k - s.from) / 12));
}
/** The regular cash of month `k`, every source together. */
export const cashIn = (c: CashPlan, k: number, start?: string) => c.streams.reduce((a, s) => a + streamAt(s, k, start), 0);

/** Each instalment's cash: the regular cash of its months, and the one-time sums that fall in them (one before the first
 * instalment's months goes with the first). From 1; [0] unused. */
export function cashByInstalment(p: Plan, n: number): { cash: number[]; once: number[] } {
  const c = p.cash as CashPlan, H = p.holidayMonths as number, every = p.every as Every, cash = [0], once = [0];
  for (let j = 1; j <= n; j++) {
    let a = 0;
    for (let m = 1; m <= every; m++) a += cashIn(c, H + (j - 1) * every + m, p.start);
    cash.push(a); once.push(0);
  }
  for (const s of c.streams) if (s.what === 'once') {
    const j = Math.max(1, Math.ceil((s.from - H) / every));
    if (j <= n) once[j] += s.amount;
  }
  return { cash, once };
}

/** The own principal of instalment `j`, from the periods typed. */
export function ownAt(runs: Run[], j: number): number {
  let upTo = 0;
  for (const r of runs) { upTo += r.count; if (j <= upTo) return r.principal as number; }
  return 0;
}

/** The weight of instalment `j` of `n` on a straight line from `a` to `b`. */
const line = (a: number, b: number, j: number, n: number) => (n === 1 ? 1 : a + ((b - a) * (j - 1)) / (n - 1));
/** "More principal first" takes three times as much principal at the start as at the end; "less first" starts its share of
 * the cash at a third of where it ends. */
const HEAVY = 1.5, LIGHT = 0.5;

/** What instalment `j` pays, before the balance caps it: never above the cash, and never below the interest while the cash
 * covers it. `x` is the one number solved for (an instalment, a share of the cash, or a principal, by the way chosen). */
export function payAt(take: Take, x: number, j: number, n: number, cap: number, interest: number, own: number): number {
  const want = take === 'soonest' ? Infinity
    : take === 'own' ? interest + own
      : take === 'even' ? x
        : take === 'share' ? x * cap
          : take === 'later' ? x * cap * line(LIGHT, HEAVY, j, n)
            : interest + x * (take === 'first' ? line(HEAVY, LIGHT, j, n) : 1);
  return Math.min(cap, Math.max(interest, want));
}

export interface CashRun {
  /** What each instalment pays, from 1; the last takes what is left. */
  pay: number[];
  /** The number solved for; none when nothing is solved (`soonest`, `own`) or the cash cannot repay the loan. */
  x?: number;
  /** What is left of each instalment's one-time sums after the interest its own cash could not pay: it repays principal. */
  sum: number[];
  /** What the cash leaves unpaid after the last instalment; 0 when the loan is repaid. */
  left: number;
}

/**
 * The payments that repay `base` from the cash the way chosen. `interestOn(balance, j)` is the instalment's interest as the
 * schedule charges it (rounded or exact), so the payments solved here are the ones its rows pay, to the rupee.
 */
export function designCash(p: Plan, base: number, n: number, interestOn: (balance: number, j: number) => number): CashRun {
  const c = p.cash as CashPlan, { cash, once } = cashByInstalment(p, n), cover = c.cover ?? 1;
  // No cash given with one's own principal: nothing to hold the payments to yet.
  const open = c.take === 'own' && !c.streams.some((s) => s.what !== 'once');
  const down = p.exact ? (v: number) => v : (v: number) => Math.floor(v + 1e-6);
  const up = p.exact ? (v: number) => v : (v: number) => Math.ceil(v - 1e-9);
  const caps = cash.map((v) => (open ? Infinity : down(v / cover)));
  const run = (take: Take, x: number): CashRun => {
    const pay = [0], sum = [0];
    let b = base;
    for (let j = 1; j <= n && b > 1e-7; j++) {
      const i = interestOn(b, j), regular = up(payAt(take, x, j, n, caps[j], i, take === 'own' ? ownAt(p.runs as Run[], j) : 0));
      // Interest first, from a one-time sum too: whatever the month's own cash leaves of it.
      const extra = Math.min(once[j], Math.max(0, i - regular)), due = Math.min(b + i, regular + extra);
      pay.push(due); sum.push(once[j] - extra);
      b = Math.max(0, b + i - due - sum[j]);
    }
    return { pay, sum, left: b <= (p.exact ? base * 1e-9 : 0) ? 0 : b };
  };
  if (c.take === 'own' || c.take === 'soonest') return run(c.take, 0);
  const all = run('soonest', 0);
  if (all.left > 0) return all;
  // The least `x` that repays the loan by the last instalment: what is left only falls as it rises.
  let lo = 0, hi = c.take === 'share' ? 1 : c.take === 'later' ? 1 / LIGHT : base * 3 + Math.max(...cash);
  for (let t = 0; t < 200 && hi - lo > Math.abs(hi) * 1e-15; t++) {
    const mid = (lo + hi) / 2;
    if (mid === lo || mid === hi) break;
    if (run(c.take, mid).left > 0) lo = mid; else hi = mid;
  }
  return { ...run(c.take, hi), x: hi };
}
