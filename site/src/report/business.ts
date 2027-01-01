/**
 * SEO3: a business model (engine/businesses.ts) as the project report's simple walk takes it, typed as a borrower would
 * type it: the business page works its figures from this state, and the report's example list opens the same state for
 * the borrower to put today's prices in (`/project-report/?example=<id>`). The numbers are the engine's walk; this only
 * writes them into the boxes.
 */
import type { BusinessModel } from '../../../engine/businesses';
import { inr } from '../../../engine/util';
import { monthAfter } from '../../../engine/loan';
import { exampleSellFrom } from './example';
import { EMPTY, monthOfDay, withPurpose, type ReportState } from './model';

/** A whole number with its commas, a fraction as typed (35.77). */
const typed = (n: number) => (Number.isInteger(n) ? inr(n) : String(n));
/** A month typed as the report takes it ("2027-04"), so many months later. */
const later = (month: string, k: number) => { const t = monthAfter(month, k); return `${t.year}-${String(t.month).padStart(2, '0')}`; };

export function businessState(m: BusinessModel, today: Date): ReportState {
  const w = m.walk, cost = { ...EMPTY.cost };
  // A stock held from the start (a layer farm's first flock, UX-72) is no fixed asset: it goes beside the working capital.
  w.cost.forEach((c) => { if (c.head !== 'stock') cost[c.head] = typed(c.amount); });
  const held = w.cost.find((c) => c.head === 'stock');
  return withPurpose({
    ...EMPTY, asOf: monthOfDay(today), mode: 'simple', kind: m.kind ?? 'making', sellFrom: later(exampleSellFrom(today), m.buildMonths ?? 0), wcBy: 'none', security: 'neither',
    // The model takes nothing out for the owner to live on, so neither does the report: the page says so.
    borrower: 'proprietor', drawings: '0', scheme: '', cost, ...(held ? { standingStock: { label: 'the first flock', amount: typed(held.amount) } } : {}),
    // UX-72: the stock's cash-credit limit, typed as a borrower would, at the term loan's rate.
    ...(w.cashCredit ? { wcBy: 'typed' as const, wcLimit: typed(w.cashCredit.limit), wcRate: typed(w.cashCredit.ratePct) } : {}),
    products: [w.product, ...(w.also ?? [])].map((p) => ({ name: p.name, units: typed(p.perMonthFull), price: typed(p.price), unit: p.unit })),
    // The model's prices and costs stay where they are each year, as the scheme prints them.
    utilisation: w.utilisationPct.join(', '), priceGrowth: '0', variablePct: typed(w.variablePct), fixedMonth: '', fixedGrowth: '', fixedYears: w.fixedYears.map(typed).join('; '),
    loan: { ...EMPTY.loan, amount: typed(w.loan), ratePct: typed(w.ratePct), repayment: w.repayment ?? 'monthly' }, years: String(w.years),
  }, 'new');
}
