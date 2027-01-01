/**
 * Lease rental discounting as Rahul works it (D-POL-69): the eligible loan is the lowest of three amounts.
 * 1. Rent: the net rent (after TDS) discounted at the loan's own rate over the months it repays, less the margin on it.
 * 2. Value: the property's market value less the margin on it.
 * 3. Cover: the loan whose EMI the net rent pays after the property tax and the other statutory dues.
 * Rent already received in advance pays no EMI, so those months come off the tenure. No maintenance is taken off the
 * rent (the margin does that work) and there are no bullet repayments.
 *
 * Both margins are the borrower's to give: a bank sets its own, so none is assumed here. A missing fact is listed in
 * `missing` and never taken as nil; each amount shows from its own facts, the loan only when every fact is in and a
 * second computation (`lrd-check.ts`) agrees.
 */
import ELIG from './data/eligibility.json';
import { annuity, annuityFactor } from './loan';
import { lrdAgain } from './lrd-check';

export interface LrdInput {
  /** The rent receivable a month, net of TDS. */
  netRent?: number;
  /** The property tax and any other statutory dues on the property, a year. */
  duesYear?: number;
  /** The months left on the lease. */
  leaseMonths?: number;
  /** The months of rent received in advance: 0 when none. */
  advanceMonths?: number;
  /** The bank's margin on the discounted rent, %. */
  rentMarginPct?: number;
  marketValue?: number;
  /** The bank's margin on the property's market value, %. */
  valueMarginPct?: number;
  /** The loan's interest rate, % p.a. */
  ratePct?: number;
  /** A shorter loan than the lease allows, when asked for. */
  askedMonths?: number;
}
export type LrdField = Exclude<keyof LrdInput, 'askedMonths'>;
export const LRD_FIELDS: LrdField[] = ['netRent', 'duesYear', 'leaseMonths', 'advanceMonths', 'rentMarginPct', 'marketValue', 'valueMarginPct', 'ratePct'];
/** The longest such a loan runs (`eligibility.json`, the loan kinds' `maxYears`), in months. */
export const LRD_MOST_MONTHS = (ELIG.loans as { id: string; maxYears?: number }[]).find((l) => l.id === 'lrd')!.maxYears! * 12;

export interface Lrd {
  /** Facts still needed for the loan. */
  missing: LrdField[];
  /** Facts given that cannot be right: below nil, a margin over 100%, not a number. */
  wrong: (keyof LrdInput)[];
  /** The months the loan can run, and what ends it there. */
  months?: number;
  ends?: 'lease' | 'asked' | 'most';
  /** The net rent of those months at today's value, before its margin. */
  rentWorth?: number;
  byRent?: number;
  byValue?: number;
  byCover?: number;
  loan?: number;
  /** Which of the three decides the loan. */
  sets?: 'rent' | 'value' | 'cover';
  emi?: number;
  /** The net rent left a month after the EMI and the month's share of the dues. */
  left?: number;
  /** The two computations differ: no loan is shown. */
  disagree?: true;
}

const MARGIN: (keyof LrdInput)[] = ['rentMarginPct', 'valueMarginPct'];
const bad = (k: keyof LrdInput, v: number) => !Number.isFinite(v) || v < 0 || (MARGIN.includes(k) && v > 100);

export function lrdLoan(i: LrdInput): Lrd {
  const wrong = [...LRD_FIELDS, 'askedMonths' as const].filter((k) => i[k] !== undefined && bad(k, i[k]!));
  const has = (...ks: LrdField[]) => ks.every((k) => i[k] !== undefined && !wrong.includes(k));
  const out: Lrd = { missing: LRD_FIELDS.filter((k) => i[k] === undefined), wrong };

  if (has('marketValue', 'valueMarginPct')) out.byValue = i.marketValue! * (1 - i.valueMarginPct! / 100);
  if (has('leaseMonths', 'advanceMonths') && !wrong.includes('askedMonths')) {
    const lease = Math.max(0, Math.floor(i.leaseMonths!) - Math.ceil(i.advanceMonths!));
    const asked = i.askedMonths ? Math.floor(i.askedMonths) : Infinity;
    out.months = Math.min(lease, asked, LRD_MOST_MONTHS);
    out.ends = out.months === lease ? 'lease' : out.months === asked ? 'asked' : 'most';
  }
  if (out.months === undefined || !has('netRent', 'ratePct')) return out;
  const r = i.ratePct! / 1200, worth = annuityFactor(r, out.months);
  out.rentWorth = i.netRent! * worth;
  if (has('rentMarginPct')) out.byRent = out.rentWorth * (1 - i.rentMarginPct! / 100);
  if (has('duesYear')) out.byCover = Math.max(0, i.netRent! - i.duesYear! / 12) * worth;
  const { byRent, byValue, byCover } = out;
  if (byRent === undefined || byValue === undefined || byCover === undefined) return out;

  const loan = Math.min(byRent, byValue, byCover), again = lrdAgain(i as Required<LrdInput>, out.months);
  if (Math.abs(loan - again) > Math.max(0.01, loan * 1e-9)) return { ...out, disagree: true };
  out.loan = loan;
  out.sets = loan === byRent ? 'rent' : loan === byValue ? 'value' : 'cover';
  out.emi = loan > 0 ? annuity(loan, r, out.months) : 0;
  out.left = i.netRent! - out.emi - i.duesYear! / 12;
  return out;
}
