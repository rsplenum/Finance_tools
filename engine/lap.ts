/**
 * A loan against property on a monthly income (Gate 2, /eligibility/loan-against-property/, Rahul's brief of 28-12-2026).
 * Pure, no DOM. The EMI of the loan asked for, rounded up to the rupee as a lender's is, and the interest in all, month by
 * month, the last instalment being whatever is left; the most the property allows, a share of its value (LTV); and the most
 * the income carries, the loan whose EMI, with the EMIs already running, stays within a share of the net income (FOIR). The
 * largest loan is the lower of the two. The shares are the reader's or a commonly quoted level (engine/data/norms.json),
 * never a lender's own. A figure two ways of working part on is withheld.
 */
import { emi, outstandingAfter, principalFromEmi } from './util';

export interface LapIn { value: number; loan: number; ratePct: number; years: number; income: number; running: number; ltvPct: number; foirPct: number }
export interface Lap {
  emi: number; months: number; interest: number; paid: number;
  /** The most the property allows, and the loan asked for as a share of the value. */
  cap: number; ltvPct: number;
  /** What the income leaves for a new EMI, and the loan that EMI repays, rounded down to the nearest ₹1,000. */
  room: number; carries: number;
  /** All the EMIs with the loan asked for, as a share of the net income. */
  foirPct: number;
  largest: number; binds: 'property' | 'income'; fits: boolean;
}
const ROUND_TO = 1000, MOST_YEARS = 30, MOST_RATE = 60;

/** The interest on a loan repaid by a level EMI, added up month by month: the last instalment is what is left. */
export function interestInAll(loan: number, ratePct: number, months: number, e = emi(loan, ratePct, months)): number | undefined {
  const r = ratePct / 1200;
  let left = loan, interest = 0, k = 0;
  while (left > 0.005 && k < months) { const i = left * r, pay = Math.min(e, left + i); interest += i; left += i - pay; k += 1; }
  // Again by the closed form: what is still owed after the whole months paid in full, and that balance's last interest.
  const before = outstandingAfter(loan, ratePct, months, k - 1, e), again = (k - 1) * e + before * (1 + r) - loan;
  return left <= 0.005 && Math.abs(again - interest) <= 1 ? interest : undefined;
}

export function propertyLoanOn(x: LapIn): Lap | undefined {
  const months = Math.round(x.years * 12);
  if (![x.value, x.loan, x.income].every((n) => Number.isFinite(n) && n > 0) || !Number.isFinite(x.running) || x.running < 0) return undefined;
  if (!(x.ratePct > 0 && x.ratePct <= MOST_RATE) || !(months >= 1 && x.years <= MOST_YEARS) || !(x.ltvPct > 0 && x.ltvPct <= 100) || !(x.foirPct > 0 && x.foirPct <= 100)) return undefined;
  const e = emi(x.loan, x.ratePct, months), interest = interestInAll(x.loan, x.ratePct, months, e);
  if (interest === undefined) return undefined;
  const cap = (x.value * x.ltvPct) / 100, room = Math.max(0, (x.income * x.foirPct) / 100 - x.running);
  let carries = room > 0 ? Math.floor(principalFromEmi(room, x.ratePct, months) / ROUND_TO) * ROUND_TO : 0;
  // An EMI is rounded up, so a loan at the very edge can ask a rupee too much: then the next ₹1,000 down.
  if (carries > 0 && emi(carries, x.ratePct, months) > room) carries -= ROUND_TO;
  if (carries > 0 && emi(carries, x.ratePct, months) > room) return undefined;
  const largest = Math.min(cap, carries);
  return {
    emi: e, months, interest, paid: x.loan + interest, cap, ltvPct: (x.loan / x.value) * 100, room, carries, foirPct: ((e + x.running) / x.income) * 100,
    largest, binds: carries < cap ? 'income' : 'property', fits: x.loan <= largest,
  };
}
