/**
 * The check that makes it work, on the eligibility (MEND1c; MEND1 and MEND1b carried, docs/design-reference/review-11/
 * REVIEW.md "The plan" point 2). The eligibility's benchmark is the FOIR, not a DSCR: a loan fits while, every month it
 * is repaid, the running EMIs and the new one stay within what the income counted leaves after what the lender keeps for
 * living. So the check reads the loan wanted, month by month:
 * - the count: the limits it misses of those read (what the income supports; what the property allows, when asked);
 * - the cause: the tightest stretch of months, the one where the EMIs take most of the income, with its rupees short
 *   worked twice (the EMI less the room; the FOIR needed less the FOIR allowed, on that stretch's income), and what
 *   drives it: `running` loans already running take the room and without them it would fit; `exit` an income stops
 *   (a retirement, a lease's end) so the stretch earns less than an earlier one; `thin` none of these;
 * - the plans, least change first: the same loan repaid another way that carries it, the same loan over the shortest
 *   longer whole-year tenure that fits, a smaller loan with the rest the borrower's own money. Each is the engine's own
 *   answer for that input (`eligibility` run again), never a figure worked here by another rule.
 * - the locks: "I cannot bring more money" sets the smaller loan aside; "The loan's terms stay as asked" the other two.
 * Pure, no DOM.
 */
import { eligibility, type EligInput, type Eligibility, type Stretch, type WayId } from './eligibility';

export type EligLimit = 'income' | 'property';
export type EligCauseKind = 'running' | 'exit' | 'thin';
export interface EligCause {
  kind: EligCauseKind; from: number; to: number; income: number; keep: number; running: number; room: number; emi: number;
  /** Rupees a month the room falls short of the EMI in the tightest stretch. */
  short: number;
  /** The FOIR the loan needs there (running and new EMIs over the income counted) and the FOIR the take-home allows, %. */
  foirNeeded?: number; foirAllowed?: number;
  /** `exit`: the earlier stretch with the most income, the one the income falls from. */
  before?: { from: number; to: number; income: number };
}
/** A stretch of the loan's months against the EMI; `short` the room's gap to it, 0 where it fits. */
export interface EligBar { from: number; to: number; room: number; emi: number; short: number }
export type EligPlanId = 'way' | 'longer' | 'smaller';
export interface EligPlan {
  id: EligPlanId; amount: number; own: number; months: number; first: number; interest: number;
  /** `way`: the way that carries it; `longer`: the whole years asked. */
  way?: WayId; years?: number;
}
export interface EligMend { misses: EligLimit[]; read: number; bars: EligBar[]; cause?: EligCause; plans: EligPlan[] }

export const ELIG_LOCK_IDS = ['money', 'terms'] as const;
export type EligLockId = (typeof ELIG_LOCK_IDS)[number];
export const ELIG_LOCKS: Record<EligLockId, EligPlanId[]> = { money: ['smaller'], terms: ['way', 'longer'] };
export const eligPlansLeft = (plans: EligPlan[], locks: readonly EligLockId[]) =>
  plans.filter((p) => !locks.some((l) => ELIG_LOCKS[l].includes(p.id)));

/** The cause of the tightest stretch, when its room falls short of the EMI; none when every month fits. The short worked
 * twice: the EMI less the room, and the FOIR needed less the FOIR allowed on that stretch's income; withheld when the two
 * differ by more than a rupee. */
export function eligCauseOf(stretches: Stretch[], emi: number): EligCause | undefined {
  if (!stretches.length) return undefined;
  const y = stretches.reduce((a, b) => (b.room < a.room ? b : a));
  const short = emi - y.room;
  if (!(short > 0)) return undefined;
  let foir: { foirNeeded: number; foirAllowed: number } | undefined;
  if (y.income > 0) {
    const foirNeeded = ((y.running + emi) / y.income) * 100, foirAllowed = ((y.income - y.keep) / y.income) * 100;
    if (Math.abs(((foirNeeded - foirAllowed) / 100) * y.income - short) > 1) return undefined;
    foir = { foirNeeded, foirAllowed };
  } else if (Math.abs(y.running + emi - (y.income - y.keep) - short) > 1) return undefined;
  const earlier = stretches.filter((s) => s.to < y.from).reduce<Stretch | undefined>((a, b) => (!a || b.income > a.income ? b : a), undefined);
  const kind: EligCauseKind = y.running > 0 && y.room + y.running >= emi ? 'running'
    : earlier && earlier.income > y.income ? 'exit' : 'thin';
  return { kind, from: y.from, to: y.to, income: y.income, keep: y.keep, running: y.running, room: y.room, emi, short, ...foir,
    ...(kind === 'exit' && earlier ? { before: { from: earlier.from, to: earlier.to, income: earlier.income } } : {}) };
}

/** What the income supports: the main way's largest, or, when the property sets the limit, what the income alone carries. */
export const incomeSupports = (e: Eligibility) => {
  const main = e.main ? e.ways[e.main] : undefined;
  return main ? (e.limit === 'property' ? e.carries ?? main.largest : main.largest) : undefined;
};

/** The check for the loan wanted, when it misses a limit; none when it fits or nothing is worked yet. `I` the input the
 * answer `e` was worked from: the plans run it again. */
export function eligMendOf(I: EligInput, e: Eligibility): EligMend | undefined {
  const w = e.wanted, main = e.main ? e.ways[e.main] : undefined, can = incomeSupports(e);
  if (!w || !main || can === undefined || e.provisional) return undefined;
  const misses: EligLimit[] = [...(w.amount > can ? ['income' as const] : []), ...(w.overCap ? ['property' as const] : [])];
  if (!misses.length) return undefined;
  const bars = w.stretches.map((s) => ({ from: s.from, to: s.to, room: s.room, emi: w.emi, short: Math.max(0, w.emi - s.room) }));
  const cause = misses.includes('income') ? eligCauseOf(w.stretches, w.emi) : undefined;
  const plans: EligPlan[] = [];
  // The same loan another way: the first other way shown that carries it, as the engine repaid it (`wanted.ways`).
  if (!w.overCap) {
    const way = (Object.entries(w.ways ?? {}) as [WayId, NonNullable<NonNullable<typeof w.ways>[WayId]>][]).find(([id, x]) => id !== 'emi' && x && x.largest >= w.amount);
    if (way) plans.push({ id: 'way', way: way[0], amount: w.amount, own: 0, months: way[1].months, first: way[1].first, interest: way[1].interest });
  }
  // The same loan over the shortest longer tenure that fits, whole years, up to the longest the loan may run.
  if (!w.overCap && e.horizon?.sets === 'asked' && I.years !== undefined && e.longest !== undefined) {
    for (let y = Math.floor(I.years) + 1; y * 12 <= e.longest; y++) {
      const r = eligibility({ ...I, years: y }), rw = r.wanted;
      // One EMI over the longer tenure, within the room every month: the plan says one EMI, so it must carry it alone.
      if (rw && !r.provisional && rw.fits && !rw.overCap && rw.stretches.every((x) => x.room >= rw.emi)) { plans.push({ id: 'longer', years: y, amount: w.amount, own: 0, months: rw.months, first: rw.emi, interest: rw.interest }); break; }
    }
  }
  // A smaller loan: the most the income and the property both allow, the rest the borrower's own money, repaid the
  // answer's own way (its tiers, when tiers carry it): the answer's figures, never one EMI the room cannot carry.
  const most = main.largest;
  if (most > 0 && most < w.amount) plans.push({ id: 'smaller', way: main.id, amount: most, own: w.amount - most, months: main.months, first: main.first, interest: main.interest });
  return { misses, read: 1 + (e.cap ? 1 : 0), bars, ...(cause ? { cause } : {}), plans };
}
