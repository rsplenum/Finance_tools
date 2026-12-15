/** Reading what the borrower types into an engine fact, and writing a fact back as they gave it. Plumbing only: each
 * concept words its own questions. */
import { amountOf, groupTyped, inr, numberOf, periodText, rs } from './format';
import { borrowerLabel, LONGEST_MONTHS, type FactId, type Facts } from './engine';

export type Kind = 'choice' | 'amount' | 'pct' | 'years';
export const KIND: Record<FactId, Kind> = {
  borrower: 'choice', profit: 'amount', depreciation: 'amount', cc: 'amount', growth: 'pct', emi: 'amount', drawings: 'amount', amount: 'amount', rate: 'pct', years: 'years',
};
/** Facts where "none" (0) is a real answer, offered as a tap, never preselected. */
export const NONE_OK = new Set<FactId>(['depreciation', 'cc', 'emi', 'drawings']);
export const MAX_YEARS = LONGEST_MONTHS / 12;

/** The typed text read as the fact's value, or why it cannot be read. */
export function parseFact(id: FactId, text: string): { value: number } | { error: string } {
  const k = KIND[id];
  if (k === 'amount') {
    const v = amountOf(text);
    if (v === undefined || v < 0) return { error: 'Type an amount in rupees, like 12,00,000 or 12 lakh.' };
    if (id === 'amount' && v <= 0) return { error: 'Type the amount to borrow.' };
    return { value: v };
  }
  const v = numberOf(text);
  if (v === undefined) return { error: k === 'years' ? 'Type the years as a number, like 5.' : 'Type a percentage, like 10.' };
  if (id === 'rate' && (v <= 0 || v > 40)) return { error: 'Type the yearly rate, between 0 and 40 per cent.' };
  if (id === 'growth' && (v < -50 || v > 100)) return { error: 'Type the growth between -50 and 100 per cent.' };
  if (k === 'years' && (v <= 0 || v > MAX_YEARS)) return { error: `Type a period from 1 to ${MAX_YEARS} years.` };
  return { value: v };
}

/** A fact as the borrower gave it: "₹12,00,000", "10%", "5 years", "None". */
export function showFact(f: Facts, id: FactId): string {
  const v = f[id];
  if (id === 'borrower') return borrowerLabel(f.borrower);
  if (v === undefined) return '';
  const k = KIND[id];
  if (k === 'amount') return v === 0 ? 'none' : rs(v as number);
  if (k === 'pct') return `${v}%`;
  return periodText(Math.round((v as number) * 12));
}
/** The fact as text to edit: digits grouped the Indian way. */
export const draftOf = (f: Facts, id: FactId): string => {
  const v = f[id];
  if (v === undefined || id === 'borrower') return '';
  return KIND[id] === 'amount' ? inr(v as number) : String(Math.round((v as number) * 100) / 100);
};
export { groupTyped };
