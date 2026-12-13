/** T6 (LAW1c): the dues unpaid at the return's date as typed, read into the engine's `Dues` (the boxes: `Dues.tsx`). */
import { parseAmount } from '../../engine/parse';
import type { Dues } from '../../engine/tax';

/** The three answers as given: the sum, the year it is for and the year it is paid ('later': after the years shown). */
export interface DuesText { amount?: string; owed?: string; paid?: string }

/** The engine's `Dues` from the answers: undefined while all are blank; a sum blank or not understood beside a year chosen
 * is NaN, so the engine asks it (`duesNeeds`), never taken as nil (CLAUDE.md 14). */
export function duesIn(t?: DuesText): Dues | undefined {
  if (!t || ![t.amount, t.owed, t.paid].some((x) => x?.trim())) return undefined;
  const amount = t.amount?.trim() ? parseAmount(t.amount) ?? NaN : NaN;
  return { amount, ...(t.owed ? { owed: t.owed } : {}), ...(t.paid ? { paid: t.paid } : {}) };
}

/** Whether the sum typed is not understood. */
export const duesWrong = (t?: DuesText) => !!t?.amount?.trim() && parseAmount(t.amount) === undefined;

/** The years the dues may be for: the year before the first shown (the books' year, whose dues are paid in the first year
 * shown) and the years shown. */
export function duesYears(years: string[]): string[] {
  if (!years.length || !/^\d{4}-\d{2}$/.test(years[0])) return years;
  const a = Number(years[0].slice(0, 4)) - 1;
  return [`${a}-${String((a + 1) % 100).padStart(2, '0')}`, ...years];
}
