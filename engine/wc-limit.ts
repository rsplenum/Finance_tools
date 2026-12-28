/**
 * The working capital limit out of a year's sales and three numbers of days (Gate 2, /cma/working-capital/, Rahul's brief of
 * 28-12-2026). Pure, no DOM. The days make the stock, the debtors and the creditors (engine/cash-cycle.ts); those balances
 * go through both methods of engine/guide-schemes.ts `ccLimit`, the turnover method on the sales and the second method on
 * the current assets; and each limit, drawn in full, gives the current ratio the business would then show. The net working
 * capital the business already has is asked, never assumed: without it each limit is the most the method allows once the
 * borrower brings that method's margin, and the shortfall is left out.
 */
import { cashCycle, type Cycle, type CycleIn } from './cash-cycle';
import { ccLimit, type CcLimit } from './guide-schemes';

export interface WcLimit {
  cycle: Cycle; currentAssets: number;
  turnover: CcLimit['turnover']; second: CcLimit['second']; aboveLine: boolean;
  /** Current assets ÷ (creditors + the limit drawn in full), by each method; left out when nothing is owed. */
  ratio: { turnover?: number; second?: number };
  /** The turnover method's limit above the gap: more bank money than the trade's own balances call for. */
  overGap: number;
}
export function wcLimit(x: CycleIn, nwc = 0): WcLimit | undefined {
  const cycle = cashCycle(x);
  if (!cycle) return undefined;
  const currentAssets = cycle.stock + cycle.debtors;
  const l = ccLimit(x.sales, nwc, currentAssets, cycle.creditors);
  if (!l) return undefined;
  const cr = (limit: number) => (cycle.creditors + limit > 0 ? currentAssets / (cycle.creditors + limit) : undefined);
  const gap = currentAssets - cycle.creditors;
  if (Math.abs(gap - cycle.tied) > 1.5) return undefined;
  return { cycle, currentAssets, ...l, ratio: { turnover: cr(l.turnover.limit), second: cr(l.second.limit) }, overGap: Math.max(0, l.turnover.limit - Math.max(0, gap)) };
}
