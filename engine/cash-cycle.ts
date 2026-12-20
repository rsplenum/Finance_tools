/**
 * The cash cycle and drawing power (row 6a, /cma/working-capital/, docs/rows/wc-rewrite.md). Pure, no DOM.
 *
 * The cycle: how long a business's money stays in its trade, and how many rupees that is. Each balance stands on its own
 * base: stock and creditors at what the goods cost (cost of sales × days ÷ 365), debtors at the selling price (sales ×
 * days ÷ 365). So the rupees come from the three balances, never from the cycle's days × one day's sales: at 0 days the
 * rupees can still be above nil, as the debtors carry the margin and the creditors do not. Creditor days are on cost of
 * sales here, the same as on purchases when stock holds steady. Each balance is whole rupees, as a balance sheet carries
 * it, and the cash tied up is their sum; the closed form works it again and the result is withheld when the two part.
 *
 * Drawing power, as a monthly stock statement works it: the stock not yet paid for comes off (creditors, down to nil),
 * the debtors past the lender's age limit come off, a margin is kept back on each, and the business can draw the lower of
 * the drawing power and the sanctioned limit. The margins, the age limit and whether creditors above the stock come off
 * the debtors too are lender practice (engine/data/working-capital.json, marked for review).
 */
import DATA from './data/working-capital.json';

export const CYCLE_RULES = DATA.cycle;
export const DP_RULES = DATA.drawingPower;
export const SECTORS = DATA.sectors.rows;
export type CreditorsOff = 'stock' | 'both';

const YEAR = DATA.cycle.daysInYear;
const near = (a: number, b: number, tol: number) => Math.abs(a - b) <= tol;
const ok = (n: number) => Number.isFinite(n) && n >= 0;

export interface CycleIn { sales: number; costPct: number; stockDays: number; debtorDays: number; creditorDays: number }
export interface Cycle {
  /** Cost of sales: sales × the cost share. */
  cost: number;
  /** Stock days + debtor days − creditor days; below nil when suppliers wait longer than stock and debtors together. */
  days: number;
  /** The balances, whole rupees: stock and creditors on the cost of sales, debtors on the sales. */
  stock: number; debtors: number; creditors: number;
  /** Stock + debtors − creditors: the cash tied up in trade (operating working capital); below nil, cash the trade frees. */
  tied: number;
  /** Suppliers' credit covers the whole wait: creditor days at or above stock and debtor days together. */
  covered: boolean;
}

/** The cycle for a year's sales. Undefined for a figure below nil, sales at nil, a cost share above 100%, or two routes apart. */
export function cashCycle(x: CycleIn): Cycle | undefined {
  const { sales, costPct, stockDays, debtorDays, creditorDays } = x;
  if (!(sales > 0) || !ok(costPct) || costPct > 100 || !ok(stockDays) || !ok(debtorDays) || !ok(creditorDays)) return undefined;
  const cost = (sales * costPct) / 100;
  const stock = Math.round((cost * stockDays) / YEAR), debtors = Math.round((sales * debtorDays) / YEAR), creditors = Math.round((cost * creditorDays) / YEAR);
  const tied = stock + debtors - creditors, days = stockDays + debtorDays - creditorDays;
  // Again in one line: a day's cost × (stock days − creditor days) + a day's sales × debtor days; the three roundings part
  // the two by at most a rupee and a half.
  const again = ((sales * costPct) / 100 / YEAR) * (stockDays - creditorDays) + (sales / YEAR) * debtorDays;
  if (!near(tied, again, 1.5)) return undefined;
  return { cost, days, stock, debtors, creditors, tied, covered: creditorDays >= stockDays + debtorDays };
}

export interface Growth { pct: number; sales: number; at: Cycle; /** Cash tied up at the grown sales less today's: below nil, more cash freed. */ extra: number }
/** The same days on sales grown by `pct`: the balances grow with the sales at once, so the cash tied up grows by the same
 * share. Worked as the cycle at the grown sales less today's, and again as today's cash tied up × the growth. */
export function cycleGrowth(x: CycleIn, pct: number): Growth | undefined {
  const now = cashCycle(x);
  if (!now || !Number.isFinite(pct) || pct <= -100) return undefined;
  const sales = x.sales * (1 + pct / 100), at = cashCycle({ ...x, sales });
  if (!at) return undefined;
  const extra = at.tied - now.tied;
  if (!near(extra, (now.tied * pct) / 100, 3)) return undefined;
  return { pct, sales, at, extra };
}

export interface Days { stockDays: number; debtorDays: number; creditorDays: number; days: number }
/** The days from a year's balances, the other way round: stock ÷ cost of sales × 365, debtors ÷ sales × 365, creditors ÷
 * the base given (purchases, or cost of sales where purchases are not known) × 365. */
export function daysOf(b: { sales: number; cost: number; stock: number; debtors: number; creditors: number; purchases?: number }): Days | undefined {
  const base = b.purchases ?? b.cost;
  if (!(b.sales > 0) || !(b.cost > 0) || !(base > 0) || !ok(b.stock) || !ok(b.debtors) || !ok(b.creditors)) return undefined;
  const stockDays = (b.stock / b.cost) * YEAR, debtorDays = (b.debtors / b.sales) * YEAR, creditorDays = (b.creditors / base) * YEAR;
  return { stockDays, debtorDays, creditorDays, days: stockDays + debtorDays - creditorDays };
}

export interface DpIn {
  stock: number; creditors: number; debtors: number;
  /** Debtors past the lender's age limit, inside `debtors`. */
  oldDebtors: number;
  /** The sanctioned limit: the year's ceiling. */
  limit: number;
  /** The lender's margins and how creditors come off; engine/data/working-capital.json when left out. */
  stockMarginPct?: number; debtorMarginPct?: number; creditorsOff?: CreditorsOff;
}
export interface DrawingPower {
  /** Stock less the creditors who are not yet paid for it, never below nil. */
  paidStock: number;
  /** Creditors above the stock: taken off the debtors only when the lender nets them ('both'). */
  overStock: number;
  /** Debtors within the age limit, less any creditors above the stock netted against them. */
  eligibleDebtors: number;
  stockMargin: number; debtorMargin: number;
  /** Paid stock and eligible debtors, less the margin kept back on each. */
  power: number;
  limit: number;
  /** The lower of the drawing power and the sanctioned limit: what the business can draw this month. */
  canDraw: number;
  /** Which of the two sets it. */
  binds: 'power' | 'limit';
  /** How far the drawing power falls below the limit: the part of the limit the business cannot use this month. */
  belowLimit: number;
  /** Paid stock and debtors within the age limit together, and the two margins together: drawing power is the one less the other. */
  base: number; margins: number;
  rules: { stockMarginPct: number; debtorMarginPct: number; creditorsOff: CreditorsOff };
}

/** Drawing power from a month's stock statement. Undefined for a figure below nil, old debtors above all the debtors, a
 * margin outside 0 to 100%, or two routes apart. */
export function drawingPower(x: DpIn): DrawingPower | undefined {
  const sm = x.stockMarginPct ?? DP_RULES.stockMarginPct, dm = x.debtorMarginPct ?? DP_RULES.debtorMarginPct;
  const off: CreditorsOff = x.creditorsOff ?? (DP_RULES.creditorsOff as CreditorsOff);
  if (![x.stock, x.creditors, x.debtors, x.oldDebtors, x.limit].every(ok) || x.oldDebtors > x.debtors) return undefined;
  if (!(sm >= 0 && sm <= 100) || !(dm >= 0 && dm <= 100)) return undefined;
  const paidStock = Math.max(0, x.stock - x.creditors), overStock = Math.max(0, x.creditors - x.stock);
  const eligibleDebtors = Math.max(0, x.debtors - x.oldDebtors - (off === 'both' ? overStock : 0));
  const stockMargin = (paidStock * sm) / 100, debtorMargin = (eligibleDebtors * dm) / 100;
  const power = paidStock - stockMargin + (eligibleDebtors - debtorMargin);
  // Again: what the bank lends on each, as the share it keeps (1 − margin) of the part that counts.
  const again = Math.max(0, x.stock - Math.min(x.stock, x.creditors)) * (1 - sm / 100) + eligibleDebtors * (1 - dm / 100);
  if (!near(power, again, 0.01)) return undefined;
  const canDraw = Math.min(power, x.limit);
  return { paidStock, overStock, eligibleDebtors, stockMargin, debtorMargin, power, limit: x.limit, canDraw, binds: power < x.limit ? 'power' : 'limit', belowLimit: Math.max(0, x.limit - power), base: paidStock + eligibleDebtors, margins: stockMargin + debtorMargin,
    rules: { stockMarginPct: sm, debtorMarginPct: dm, creditorsOff: off } };
}
