/**
 * Linked fields on the repayment schedule (FLOW3, D-UX-435; the project report's are `report-links.ts`, the DSCR's
 * `dscr-links.ts`, the estimate's `estimate-links.ts`): which of a plan's answers follow which, and when one the borrower
 * typed no longer fits after another changed. Pure comparisons on the plan (`schedule.ts` `count`, `repaymentYears`): the
 * page shows each misfit on its step, with the values that fit and, where one value is plain, one tap that puts it in, and
 * lists them on Your schedule. A misfit is a note, never enforced: the schedule waits on it as on any need. Nothing here
 * works out a figure of the schedule.
 *
 * The map: the holiday and how often set which tenures fit (the months after the holiday split into whole instalments);
 * the tenure, the holiday and how often set the count of instalments, which a tiered or negotiated plan's counts add up to,
 * the repayment years a staggered plan's shares are given for, and the instalments a lump sum or a rate change falls on;
 * the amount bounds a balloon. A flag rises only on a value the borrower typed; one left blank is a need, never a misfit.
 */
import { count, MOST, repaymentYears, type Plan } from './schedule';
import { inr } from './util';

/** An answer that follows others. */
export type ScheduleLinkField = 'tenure' | 'shares' | 'tiers' | 'runs' | 'balloon' | 'prepay' | 'rates';

/** For each answer, the answers that follow it. */
export const SCHEDULE_LINKS: Record<'tenure' | 'holiday' | 'every' | 'amount', ScheduleLinkField[]> = {
  tenure: ['tenure', 'shares', 'tiers', 'runs', 'prepay', 'rates'],
  holiday: ['tenure', 'shares', 'tiers', 'runs', 'prepay', 'rates'],
  every: ['tenure', 'shares', 'tiers', 'runs', 'prepay', 'rates'],
  amount: ['balloon'],
};

/** An answer that no longer fits the rest of the plan: what, why, the values that fit and the one tap that fixes it. */
export interface ScheduleMisfit {
  field: ScheduleLinkField;
  what: string;
  why: string;
  /** The values that fit, in words ("84 or 87 months"). */
  fits: string;
  /** The fix: the tenure in months, every year's share, or the last tier's or run's count of instalments. */
  take?: ScheduleTake;
  takeText?: string;
  /** Another value that fits, where the reader may have meant that one (a longer tenure for more instalments). */
  also?: { take: ScheduleTake; takeText: string };
}
export type ScheduleTake = { tenure: number } | { shares: number[] } | { lastCount: number };

const months = (n: number) => `${n} month${n === 1 ? '' : 's'}`;
const instalments = (n: number) => `${n} instalment${n === 1 ? '' : 's'}`;
const EVERY_WORDS: Record<number, string> = { 1: 'month', 3: 'quarter', 6: 'half year', 12: 'year' };
const fine = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const whole = (x: unknown): x is number => fine(x) && Number.isInteger(x);

/** Shares of 100 in whole numbers over `y` years, the rest on the last: 3 years are 33, 33 and 34. */
export function evenShares(y: number): number[] {
  const each = Math.floor(100 / y);
  return Array.from({ length: y }, (_, i) => (i === y - 1 ? 100 - each * (y - 1) : each));
}

/** The answers the borrower set that no longer fit the plan, in the order the walk asks them. Empty for a plan with none.
 * `open` counts the tiers or periods still to be typed: while one is, instalments left over are its own, not a misfit. */
export function scheduleMisfits(p: Plan, open: { tiers?: number; runs?: number } = {}): ScheduleMisfit[] {
  const out: ScheduleMisfit[] = [];
  const T = p.tenureMonths, H = p.holidayMonths ?? 0, e = p.every ?? 1;
  const base = whole(T) && T >= 1 && whole(H) && H >= 0 && [1, 3, 6, 12].includes(e);

  // The tenure: the months after the holiday split into whole instalments of `e` months. The nearest that fit are the
  // holiday and a whole count of instalments, below and above; the tap takes the nearer, the longer on a tie.
  if (base && T <= H) {
    out.push({ field: 'tenure', what: 'Tenure', why: `A tenure of ${months(T)} ends ${T === H ? 'as' : 'before'} the moratorium of ${months(H)} does, so no instalment falls in it.`, fits: `more than ${months(H)}, or a shorter moratorium` });
  } else if (base && (T - H) % e !== 0) {
    const k = Math.floor((T - H) / e), low = H + k * e, high = H + (k + 1) * e;
    const to = k >= 1 && T - low < high - T ? low : high;
    out.push({
      field: 'tenure', what: 'Tenure',
      why: H ? `With one instalment every ${EVERY_WORDS[e]}, the time after the moratorium must be a whole number of ${EVERY_WORDS[e]}s. After the moratorium of ${months(H)}, ${months(T - H)} ${T - H === 1 ? 'is' : 'are'} left.` : `With one instalment every ${EVERY_WORDS[e]}, the tenure must be a whole number of ${EVERY_WORDS[e]}s, and ${months(T)} is not.`,
      fits: `a total tenure of ${k >= 1 ? `${months(low)} or ${months(high)}` : months(high)}${H ? ', including the moratorium' : ''}`,
      take: { tenure: to }, takeText: `Use ${months(to)}`,
    });
  }
  const n = base && T > H && (T - H) % e === 0 ? count({ tenureMonths: T, holidayMonths: H, every: e as Plan['every'] }) : undefined;

  // Each year's share, typed for another count of years.
  const s = p.shares ?? [];
  if (p.kind === 'staggered' && n !== undefined && s.length > 0) {
    const y = repaymentYears({ tenureMonths: T, holidayMonths: H, every: e as Plan['every'] });
    if (s.length !== y) {
      out.push({
        field: 'shares', what: 'Each year’s share',
        why: `Shares are typed for ${s.length} year${s.length === 1 ? '' : 's'}; the instalments now run over ${y} year${y === 1 ? '' : 's'}.`,
        fits: `a share for each of ${y} year${y === 1 ? '' : 's'}, adding to 100%`,
        take: { shares: evenShares(y) }, takeText: y === 1 ? 'Use 100% in the one year' : `Use ${evenShares(y).join(', ')}`,
      });
    }
  }

  // The tiers' and the periods' counts add up to every instalment: short of it, the last takes the rest; over it, either
  // the last gives some up or the tenure grows to hold them all (Rahul's video, UX-124: 120 and 180 typed against 240).
  const counted = (field: 'tiers' | 'runs', list: { count: number }[] | undefined, one: string) => {
    const c = list ?? [], left = open[field] ?? 0;
    if (n === undefined || c.length + left < (field === 'tiers' ? 2 : 1) || !c.length || c.some((x) => !whole(x.count) || x.count < 1)) return;
    const sum = c.reduce((a, x) => a + x.count, 0);
    // A period left wholly empty once the others take every instalment is not needed, so it is not a misfit.
    if (sum === n && (!left || field === 'runs')) return;
    if (sum < n && left) return;
    const last = n - (sum - c[c.length - 1].count), longer = H + sum * e, over = sum > n && longer <= MOST.tenureMonths;
    const cut = last >= 1 && !left ? { take: { lastCount: last }, takeText: `Use ${instalments(last)} for the last ${one}` } : undefined;
    const grow = over ? { take: { tenure: longer }, takeText: `Use a tenure of ${months(longer)}` } : undefined;
    out.push({
      field, what: 'The number of instalments',
      why: sum === n ? `The ${one}s typed already take all ${instalments(n)}, so nothing is left for the empty one.`
        : `Your ${one}s add up to ${instalments(sum)}, but the tenure of ${months(T as number)}${H ? ` less the moratorium of ${months(H)}` : ''} has ${n}.`,
      fits: `${one}s that add up to ${n}${over ? `, or a tenure of ${months(longer)}` : ''}`,
      ...(cut ?? grow ?? {}), ...(cut && grow ? { also: grow } : {}),
    });
  };
  if (p.kind === 'tiered') counted('tiers', p.tiers, 'tier');
  if (p.kind === 'negotiated' || (p.kind === 'cash' && p.cash?.take === 'own')) counted('runs', p.runs, 'period');

  // The last payment is a part of the loan.
  if (p.kind === 'balloon' && fine(p.balloon) && fine(p.amount) && p.amount > 0 && p.balloon >= p.amount) {
    out.push({ field: 'balloon', what: 'The last payment', why: `₹${inr(p.balloon)} is the whole loan of ₹${inr(p.amount)} or more.`, fits: `more than nil and less than ₹${inr(p.amount)}` });
  }

  // A lump sum before the last instalment, a rate change on one there is.
  if (n !== undefined && (p.prepay ?? []).some((x) => whole(x.at) && x.at >= n)) {
    out.push({ field: 'prepay', what: 'A lump sum', why: `The tenure has ${instalments(n)}; a lump sum paid with the last, or after it, has nothing left to prepay.`, fits: n >= 2 ? `with instalment 1 to ${n - 1}` : 'none: the loan has one instalment' });
  }
  if (n !== undefined && (p.rates ?? []).some((x) => whole(x.at) && x.at > n)) {
    out.push({ field: 'rates', what: 'A rate change', why: `The tenure has ${instalments(n)}; a change from a later one never comes.`, fits: `from instalment 1 to ${n}` });
  }
  return out;
}
