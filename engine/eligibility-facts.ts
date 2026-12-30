/**
 * ELIG2's facts by date and by terms (Rahul, 28-11-2026, reviews EL-1 and EL-4, D-POL-31). Pure: no DOM.
 *
 * - Dates: a date of birth, a possession or finish month and a running loan's last EMI become months, counted from
 *   today's month, which the page passes in (`today`). The loan's month 1 is next month.
 * - A running loan by its terms: the rate solved from the amount, the EMI and the EMIs from the month after it opened to
 *   its last; last year's interest from the schedule run back from the balance today (after this month's EMI). The engine
 *   adds that interest back to the profit of the applicant whose books carry the loan, at the part of the EMI the
 *   applicants pay, and takes that part of the EMI off the room. `eligibility-check.ts` works the interest again as the
 *   EMIs paid in the year less the fall in the balance over it; the schedule run on from the amount is compared with the
 *   balance typed, and a difference of more than one EMI is said (a part prepayment, a rate reset).
 */
import DATA from './data/eligibility.json';
import DEFAULTS from './data/defaults.json';
import { annuityFactor, fyOf, monthsFrom, solveRate } from './loan';
import { ageYM, outstandingAfter } from './util';

export const DATES = DATA.dates;
export const RUNNING_INTEREST = DATA.runningInterest;
export const PROFIT_YEAR = DEFAULTS.assumptions.find((a) => a.id === 'profitYear') as { id: string; what: string; shown: string; why: string; reason: string };

const ok = (n: number | undefined): n is number => typeof n === 'number' && Number.isFinite(n);

/** A month as a count of months, from 'YYYY-MM' or 'YYYY-MM-DD'; undefined when it does not read. */
export function monthOf(s?: string): number | undefined {
  const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(s ?? '');
  if (!m) return undefined;
  const y = Number(m[1]), mo = Number(m[2]), d = m[3] ? Number(m[3]) : 1;
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return undefined;
  return y * 12 + mo - 1;
}

/** Months from today's month to a month: next month is 1, this month 0, a month gone negative. */
export function monthsTo(today: string | undefined, to: string | undefined): number | undefined {
  return monthOf(today) === undefined || monthOf(to) === undefined ? undefined : monthsFrom(today as string, to as string);
}

/** Whole years of age on today's date ('YYYY-MM' read as its 1st). */
export function ageOn(dob: string | undefined, today: string | undefined): number | undefined {
  if (monthOf(dob) === undefined || monthOf(today) === undefined) return undefined;
  const day = (s: string) => (s.length === 7 ? `${s}-01` : s);
  const months = ageYM(day(dob as string), day(today as string)).totalMonths;
  return months < 0 ? undefined : Math.floor(months / 12);
}

/** The months an income counts from next month: through the month the applicant turns the exit age (DATA.dates). */
export function monthsToExit(dob: string | undefined, exitAge: number, today: string | undefined): number | undefined {
  const b = monthOf(dob), t = monthOf(today);
  if (b === undefined || t === undefined) return undefined;
  return Math.max(0, b + exitAge * 12 - t);
}

/** The year the last financial year ended (April to March) before today: 2026 for 28-11-2026 (2025-26), the year
 * today's financial year began. */
export function lastFyEnd(today: string | undefined): number | undefined {
  const t = monthOf(today);
  return t === undefined ? undefined : Number(fyOf(Math.floor(t / 12), (t % 12) + 1).slice(0, 4));
}
/** '2025-26' for the year ending in March 2026. */
export const fyLabel = (end: number) => fyOf(end, 3);

/** A running loan, each asked on its own (EL-4): its EMI, its last EMI's month and who pays it; for an applicant whose
 * books charge its interest, its amount, the balance today and the month it opened. */
export interface RunningLoan {
  /** The applicant who pays it (1 is the first; blank is the first, ELIG23 point 7: each applicant's EMIs are asked on
   * their own); its interest is added back to their profit. */
  who?: number;
  /** ELIG23 point 7: the loan's type as the applicant says it (home, vehicle, gold), for the paper; never read by the maths. */
  type?: string;
  /** ELIG-BOOST: the borrower's own name for it ("car loan"), printed in place of its type and number. */
  name?: string;
  /** The loan's whole EMI a month: the one fact a running loan needs (ELIG23 point 7). */
  emi?: number;
  /** The month of its last EMI, 'YYYY-MM'; blank, it runs through the whole new loan (`defaults.json` `runningEnd`). */
  ends?: string;
  /** ELIG-BOOST: the months left from next month, typed in place of the last EMI's month (`ends` rules when both are). */
  left?: number;
  /** ELIG-BOOST: closed before the new loan starts (a plan's or a ticked loan's): its EMI is not counted, while the interest
   * the profit bore for it still comes back, as it stops too. Set by the engine's plans, never asked. */
  closed?: boolean;
  /** All of the EMI is paid by the applicants (alone, or with another applicant on this loan), or a part, shared with
   * someone who is not applying. Blank: all of it (ELIG23 point 7, `defaults.json` `runningShare`). */
  pays?: 'all' | 'part';
  /** A part: what the applicants pay of it a month. */
  part?: number;
  /** ELIG23 point 7: the applicants' share of its EMI, a percent (0 < x ≤ 100); blank, 100 (`defaults.json` `runningShare`).
   * Read before `pays` and `part`, which saved cases keep. */
  sharePct?: number;
  /** Its interest was charged in last year's profit and loss of the payer's business or profession. */
  inBooks?: boolean;
  amount?: number;
  balance?: number;
  /** The month it opened, 'YYYY-MM'; the first EMI falls the month after. */
  opened?: string;
}

/** The share of a loan's EMI the applicants pay (1 for all, and for blank: ELIG23 point 7, `defaults.json`
 * `runningShare`), undefined while a part said is not typed. */
export function shareOf(l: RunningLoan): number | undefined {
  if (!ok(l.emi) || l.emi <= 0) return undefined;
  if (ok(l.sharePct)) return l.sharePct > 0 && l.sharePct <= 100 ? l.sharePct / 100 : undefined;
  if (l.pays === 'part') return ok(l.part) && l.part > 0 && l.part <= l.emi ? l.part / l.emi : undefined;
  return 1;
}

/** Last year's interest on a running loan in the books, from its terms. */
export interface LoanInterest {
  /** The rate the terms imply, % a year (monthly × 12). */
  ratePct: number;
  /** EMIs in all, and paid by today (this month's included). */
  n: number; paid: number;
  /** The financial year (its end year) and the EMIs in it. */
  fyEnd: number; months: number;
  /** The year's interest on the whole loan, and the part added back (× the applicants' share). */
  interest: number; share: number; added: number;
  /** The balance today on the schedule run on from the amount, against the balance typed. */
  onSchedule: number; balance: number; differs: boolean;
  /** The month numbers (of the loan's EMIs) in the year: first and last. */
  k0: number; k1: number;
}

export type TermsFault = 'terms' | 'opened' | 'balance';

/** Last year's interest on a running loan whose interest the books charged: undefined with a fault when the terms do not
 * hold together (the EMIs cannot repay the amount, it opened after today, the balance is above the amount). */
export function lastYearInterest(l: RunningLoan, today: string | undefined, fyEnd: number | undefined): LoanInterest | { fault: TermsFault } | undefined {
  if (!ok(l.amount) || !ok(l.emi) || !ok(l.balance) || !l.opened || !l.ends || fyEnd === undefined) return undefined;
  const O = monthOf(l.opened), N = monthOf(l.ends), T = monthOf(today);
  if (O === undefined || N === undefined || T === undefined) return undefined;
  if (O > T) return { fault: 'opened' };
  if (l.balance < 0 || l.balance > l.amount) return { fault: 'balance' };
  const n = N - O, paid = Math.min(n, T - O);
  const r = solveRate(l.amount, l.emi, n);
  if (r === undefined || n < 1) return { fault: 'terms' };
  const share = shareOf(l) ?? 1;
  // The year's EMIs: April of the year before its end to March, those of this loan.
  const fyFrom = (fyEnd - 1) * 12 + 3, fyTo = fyEnd * 12 + 2;
  const k0 = Math.max(1, fyFrom - O), k1 = Math.min(n, fyTo - O, paid);
  // Balances run back from today's: B(k) = B(paid) / (1+r)^(paid-k) + E × a(paid - k).
  const back = (k: number) => l.balance! * Math.pow(1 + r, -(paid - k)) + l.emi! * annuityFactor(r, paid - k);
  let interest = 0;
  for (let k = k0; k <= k1; k++) interest += back(k - 1) * r;
  const onSchedule = outstandingAfter(l.amount, r * 1200, n, paid, l.emi);
  return {
    ratePct: r * 1200, n, paid, fyEnd, months: Math.max(0, k1 - k0 + 1), interest, share, added: interest * share,
    onSchedule, balance: l.balance, differs: Math.abs(onSchedule - l.balance) > l.emi * RUNNING_INTEREST.agreeWithinEmis, k0, k1,
  };
}
