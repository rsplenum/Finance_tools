/**
 * One loan worked by both of the engine's routes, for `/methodology/` (TRUST, SEO10): the schedule as every tool runs it
 * (loan.ts: the balance carried month by month) beside the independent check (dscr-check.ts: each balance in closed form,
 * the financial year from the calendar). The page shows both columns and the largest gap between them, so a reader sees
 * the second computation the tools hold every figure to (CLAUDE.md 12, 15). Pure, no DOM.
 */
import { levelInstalment, schedule, type LoanTerms } from './loan';
import { levelCheck, scheduleCheck } from './dscr-check';

export interface TwiceYear { fy: string; interest: [number, number]; principal: [number, number]; closing: [number, number] }
export interface Twice { terms: LoanTerms; instalment: [number, number]; years: TwiceYear[]; gap: number }

/** The sample loan: ₹10,00,000 at 10% a year, drawn April 2026, 120 monthly EMIs, no holiday (the cases' outside worked figure, EMI 13,215.07). */
export const SAMPLE_LOAN: LoanTerms = { amount: 10_00_000, ratePct: 10, disbursed: '2026-04', moratoriumMonths: 0, instalments: 120, frequency: 'monthly', style: 'emi' };

/** Both calculations, year by year; `gap` the largest difference in rupees on any figure. Throws if the calculations list different years. */
export function twice(t: LoanTerms = SAMPLE_LOAN): Twice {
  const a = schedule(t), b = scheduleCheck(t);
  if (a.length !== b.length || a.some((y, k) => y.fy !== b[k].fy)) throw new Error('The two calculations list different years.');
  const years = a.map((y, k): TwiceYear => ({ fy: y.fy, interest: [y.interest, b[k].interest], principal: [y.principal, b[k].principal], closing: [y.closing, b[k].closing] }));
  const instalment: [number, number] = [levelInstalment(t), levelCheck(t)];
  const gap = Math.max(Math.abs(instalment[0] - instalment[1]), ...years.flatMap((y) => [y.interest, y.principal, y.closing].map(([p, q]) => Math.abs(p - q))));
  return { terms: t, instalment, years, gap };
}
