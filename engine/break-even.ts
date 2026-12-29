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

/** A business by its unit (AIO3): what a unit sells for and costs, a month's sales and full capacity, and the year's loads. */
export interface ThreeIn { price: number; variable: number; sold: number; capacity: number; fixedMonth: number; depreciation: number; instalments: number }
/** One break-even: the fixed load it covers in a year, the units and sales a year, and the share of capacity. */
export interface Level { load: number; units: number; unitsMonth: number; sales: number; capacityPct: number; /** Units sold above it, as a share of units sold (%); below nil, the shortfall. */ safetyPct: number }
export interface Three { unit: number; pvPct: number; soldPct: number; cash: Level; accounting: Level; loan: Level; /** The year's contribution, and what is left after the fixed cash costs and the instalments, before tax. */ contribution: number; left: number }
/**
 * The three break-evens of one business in a settled year: cash (the fixed costs paid out), accounting (depreciation too,
 * before loan interest) and with the loan (the fixed cash costs and the year's instalments, principal and interest). Each
 * is a load ÷ the contribution of a unit, and is checked as `breakEven` works it, as a share of the sales at full capacity.
 */
export function threeBreakEvens(x: ThreeIn): Three | undefined {
  const unit = x.price - x.variable, fixed = x.fixedMonth * 12;
  if (!Object.values(x).every(Number.isFinite) || !(x.price > 0) || !(x.variable >= 0) || !(unit > 0) || !(x.sold > 0) || !(x.capacity > 0) || Math.min(x.fixedMonth, x.depreciation, x.instalments) < 0) return undefined;
  const full = x.capacity * 12 * x.price, level = (load: number): Level | undefined => {
    const units = load / unit, two = breakEven({ sales: full, contribution: x.capacity * 12 * unit, fixed: load, cashFixed: load, price: x.price });
    const pct = (units * 100) / (x.capacity * 12);
    if (!two || Math.abs(two.bepPct - pct) > 1e-6 * Math.max(1, pct) || Math.abs(two.bepSales - units * x.price) > 0.01 + 1e-9 * two.bepSales) return undefined;
    return { load, units, unitsMonth: units / 12, sales: units * x.price, capacityPct: pct, safetyPct: ((x.sold * 12 - units) * 100) / (x.sold * 12) };
  };
  const cash = level(fixed), accounting = level(fixed + x.depreciation), loan = level(fixed + x.instalments), contribution = x.sold * 12 * unit;
  return cash && accounting && loan ? { unit, pvPct: (unit * 100) / x.price, soldPct: (x.sold * 100) / x.capacity, cash, accounting, loan, contribution, left: contribution - fixed - x.instalments } : undefined;
}
