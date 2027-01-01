/**
 * The second computation of the lease rental loan (CLAUDE.md rule 15), written apart from `lrd.ts`: no annuity formula.
 * Each month's rent is brought back one month at a time, the EMI is found by running the balance to nil, and the cover is
 * D-POL-69's own words: where the rent after the dues does not pay the EMI, the loan falls in proportion until it does.
 */
import type { LrdInput } from './lrd';

/** What is owed after `n` months when `emi` is paid each month. */
function owedAfter(loan: number, r: number, emi: number, n: number): number {
  let b = loan;
  for (let k = 0; k < n; k++) b += b * r - emi;
  return b;
}

export function lrdAgain(i: Required<Omit<LrdInput, 'askedMonths'>>, n: number): number {
  if (n <= 0) return 0;
  const r = i.ratePct / 100 / 12;
  let worth = 0;
  for (let k = 0; k < n; k++) worth = (worth + i.netRent) / (1 + r);
  const loan = Math.min(worth - (worth * i.rentMarginPct) / 100, i.marketValue - (i.marketValue * i.valueMarginPct) / 100);
  if (!(loan > 0)) return 0;
  // The balance left is a straight line in the EMI, so two runs of it give the EMI that leaves nil.
  const none = owedAfter(loan, r, 0, n), one = owedAfter(loan, r, loan / n, n);
  const emi = (none / (none - one)) * (loan / n), free = Math.max(0, i.netRent - i.duesYear / 12);
  return emi <= free ? loan : (loan * free) / emi;
}
