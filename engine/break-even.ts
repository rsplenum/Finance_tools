/**
 * Break-even (SEO2b): the sales at which a year's contribution (its sales less the costs that move with them) just meets
 * its fixed costs, depreciation, the preliminary write-off and all interest included; and the cash break-even, the same
 * without the costs that are not paid out. The project report's own sum (engine/report.ts reads it for every year) and
 * the break-even guide's calculator (site/src/guide/report-guides.ts, SchemeCalc.tsx). Worked twice: as sales × fixed ÷
 * contribution, and again by checking that the profit at those sales, at the year's own share of contribution, is nil;
 * undefined when the two part. engine/report-check.ts works the report's again from its own variable share. Pure, no DOM.
 */

export interface BreakEvenIn {
  sales: number;
  /** Sales less the costs that move with them. */
  contribution: number;
  /** The fixed costs with depreciation, the preliminary write-off and all interest. */
  fixed: number;
  /** The same less depreciation and the write-off: what is paid out. */
  cashFixed: number;
  /** The price of one unit, when the business sells by the unit: break-even in units too. */
  price?: number;
}
export interface BreakEven {
  /** Contribution as a share of sales, the P/V ratio (%). */
  pvPct: number;
  bepPct: number; bepSales: number; cashBepPct: number; cashBepSales: number;
  /** How far sales may fall before the year makes a loss: sales less break-even sales, and that as a share of sales. */
  safety: number; safetyPct: number;
  /** Units to sell to break even, when a price is given. */
  units?: number;
}

const near = (a: number, scale: number) => Math.abs(a) <= 0.005 + 1e-9 * Math.abs(scale);

/** A year's break-even, or undefined when sales or contribution are not above nil, a cost is below nil or the two routes
 * part. The arithmetic of the three shares is report.ts's own, kept to the last bit. */
export function breakEven(x: BreakEvenIn): BreakEven | undefined {
  if (!(x.sales > 0) || !(x.contribution > 0) || !(x.fixed >= 0) || !(x.cashFixed >= 0)) return undefined;
  const bepPct = (x.fixed / x.contribution) * 100, bepSales = (x.sales * x.fixed) / x.contribution;
  const cashBepPct = (x.cashFixed / x.contribution) * 100, cashBepSales = (x.sales * x.cashFixed) / x.contribution;
  const pv = x.contribution / x.sales;
  // The second route: at break-even sales the contribution earned, at the year's own P/V ratio, meets the fixed costs.
  if (!near(bepSales * pv - x.fixed, x.fixed) || !near(cashBepSales * pv - x.cashFixed, x.cashFixed)) return undefined;
  const units = x.price !== undefined && x.price > 0 ? x.fixed / (x.price * pv) : undefined;
  if (units !== undefined && !near(units * x.price! - bepSales, bepSales)) return undefined;
  return { pvPct: pv * 100, bepPct, bepSales, cashBepPct, cashBepSales, safety: x.sales - bepSales, safetyPct: ((x.sales - bepSales) / x.sales) * 100, ...(units !== undefined ? { units } : {}) };
}
