import { senseOf, type Sense, type SenseKind } from '../../engine/sense';

/**
 * Which kind of figure each box takes, by its id (EDGE2, ledger UX-49.2): one table for every tool, so a box says an
 * impossible or absurd figure as it is typed, with the likely slip. A box not named here says nothing, save a ₹ box,
 * which says a figure past ₹10 lakh crore. The words come from the engine (`engine/sense.ts`); a box only shows them.
 */
const KINDS: [RegExp, SenseKind][] = [
  // The project report's own rates (`fld-tl-rate`, `fld-wcRate`) are asked by its bands, with a Yes that keeps them.
  [/^(fld-fd-rate|fld-proj-tlRate|fld-proj-wcRate)$|^loan-\d+-rate$/, 'loanRate'],
  [/^(fld-tl-rate|fld-rate|fld-wcRate|in-fld-dscr-partners-rate)$|^cell-rate-/, 'rate'],
  [/^(fld-fd-growth|fld-proj-growth)$|^cell-(stepPct|downPct)-/, 'growth'],
  [/^fld-variablePct$|^cell-margin-/, 'share'],
  [/^fld-salesGrowth$/, 'growth'],
  [/^years-in$|^cell-years-/, 'years'],
  [/^fld-tenure$|^loan-\d+-tenure$/, 'months'],
  [/^(repay-holiday|fld-holiday|fld-tl-moratorium)$|^loan-\d+-holiday$/, 'holiday'],
  [/-count$|^(fld-floors|fld-basements|fld-workers)$/, 'count'],
  [/^(fld-fd-amount|fld-tl-amount|fld-amount)$|^cell-wanted-|^loan-\d+-amount$/, 'positive'],
  [/^fld-cost-|^fld-cma-[a-z0-9]+-sales$|^(fld-proj-last-sales|fld-proj-est)$|^cell-value-/, 'big'],
  [/^fld-cma-[a-z0-9]+-|^fld-proj-last-|^cell-(profit|priorProfit|depreciation|itrTax|takeHome)-/, 'amount'],
];

export const kindOf = (id: string, unit?: string): SenseKind | undefined => KINDS.find(([re]) => re.test(id))?.[1] ?? (unit === '₹' ? 'amount' : undefined);

/** A box's own check where its kind needs more than its text (the estimate's area and its floors). */
export type SenseAt = (text: string) => Sense | undefined;

/** What a box says of the text in it now: its own check first, else its kind's. */
export function senseAt(id: string, text: string, own?: SenseAt | false, unit?: string): Sense | undefined {
  if (own === false) return undefined;
  const k = kindOf(id, unit);
  return own?.(text) ?? (k ? senseOf(k, text) : undefined);
}
export type { Sense };
