/**
 * SEO3: a business model (engine/businesses.ts) as the project report's simple walk takes it, typed as a borrower would
 * type it: the business page works its figures from this state, and the report's example list opens the same state for
 * the borrower to put today's prices in (`/project-report/?example=<id>`). The numbers are the engine's walk; this only
 * writes them into the boxes.
 */
import type { BusinessModel } from '../../../engine/businesses';
import { inr } from '../../../engine/util';
import { exampleSellFrom } from './example';
import { EMPTY, withPurpose, type ReportState } from './model';

/** A whole number with its commas, a fraction as typed (35.77). */
const typed = (n: number) => (Number.isInteger(n) ? inr(n) : String(n));

export function businessState(m: BusinessModel, today: Date): ReportState {
  const w = m.walk, cost = { ...EMPTY.cost };
  w.cost.forEach((c) => { cost[c.head] = typed(c.amount); });
  return withPurpose({
    ...EMPTY, mode: 'simple', kind: 'making', sellFrom: exampleSellFrom(today), wcBy: 'none', security: 'neither',
    // The model takes nothing out for the owner to live on, so neither does the report: the page says so.
    borrower: 'proprietor', drawings: '0', scheme: '', cost,
    products: [{ name: w.product.name, units: typed(w.product.perMonthFull), price: typed(w.product.price), unit: w.product.unit }],
    // The model's prices and costs stay where they are each year, as the scheme prints them.
    utilisation: w.utilisationPct.join(', '), priceGrowth: '0', variablePct: typed(w.variablePct), fixedMonth: '', fixedGrowth: '', fixedYears: w.fixedYears.map(typed).join('; '),
    loan: { ...EMPTY.loan, amount: typed(w.loan), ratePct: typed(w.ratePct), repayment: w.repayment ?? 'monthly' }, years: String(w.years),
  }, 'new');
}
