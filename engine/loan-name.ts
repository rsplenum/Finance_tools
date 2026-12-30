/**
 * One name for each running loan (ELIG-BOOST, Rahul, 30-12-2026: never "Loan 1"): the borrower's own words for it, else its
 * type numbered among the loans of that type ("Personal loan 2"), on the screen, in every note and on the paper. Pure.
 */
import { rs } from './util';

const TYPE: Record<string, string> = { 'Credit card': 'Credit card EMI', Other: 'Other loan' };
/** A type as the name it gives: "Personal" is a Personal loan. */
export const loanKind = (type?: string): string => (type ? TYPE[type] ?? `${type} loan` : 'Running loan');

type Named = { type?: string; name?: string };
/** The loans' names, in the order entered. */
export function loanNames(loans: readonly Named[] | undefined): string[] {
  const seen = new Map<string, number>();
  return (loans ?? []).map((l) => {
    const kind = loanKind(l.type), n = (seen.get(kind) ?? 0) + 1;
    seen.set(kind, n);
    return l.name?.trim() || `${kind} ${n}`;
  });
}
export const loanName = (loans: readonly Named[] | undefined, k: number): string => loanNames(loans)[k] ?? `Running loan ${k + 1}`;
/** The name with its EMI, in short: Personal loan 1 (₹10,956/mo). */
export const loanTag = (loans: readonly (Named & { emi?: number })[] | undefined, k: number): string => {
  const emi = loans?.[k]?.emi;
  return `${loanName(loans, k)}${emi !== undefined && Number.isFinite(emi) ? ` (${rs(emi)}/mo)` : ''}`;
};
