/**
 * The figures a credit officer moves on a loan eligibility (DESK-ELIG): the loan, the property's price, the tenure, the
 * existing loans closed, a co-applicant's income and the applicants' own money. A seat put on the case is the whole
 * engine run again, never a figure worked by another rule.
 */
import { eligibility, rateOf, type Applicant, type EligInput, type Eligibility, type LoanView } from './eligibility';
import { checkedEligibility } from './eligibility-check';
import { incomeSupports } from './mend-elig';
import DATA from './data/elig-officer.json';

export type EligSeatId = 'loan' | 'price' | 'months' | 'close' | 'partner' | 'own';
export interface EligSeat {
  loan: number;
  /** The property's price (the plot and the construction together when both are asked). */
  price?: number;
  /** Whole months; the longest the age and the loan allow when the borrower asks for none. */
  months: number;
  /** How many existing loans are closed, the largest EMI first. */
  close: number;
  /** A co-applicant's income a month, in hand. */
  partner: number;
  own?: number;
}
const ok = (n: number | undefined): n is number => n !== undefined && Number.isFinite(n);
/** The round step a loan or a price moves in. */
export const eligStep = (n: number) => Math.max(DATA.caps.stepLeast, 10 ** Math.floor(Math.log10(Math.max(1, n))) / DATA.caps.stepOfLoan);
export const floorTo = (n: number, s: number) => Math.floor(n / s + 1e-9) * s;
export const ceilTo = (n: number, s: number) => Math.ceil(n / s - 1e-9) * s;

export const priceOf = (i: EligInput): number | undefined => {
  const p = (i.asset?.plot !== undefined && i.purpose === 'plot-build' ? i.asset.plot : 0) + (i.asset?.value ?? NaN);
  return ok(p) && p > 0 ? p : undefined;
};
/** The loans still running that take room from the new EMI, the largest EMI first. */
export const openLoans = (e: Eligibility): LoanView[] =>
  (e.loans ?? []).filter((l) => (l.counted ?? 0) > 0 && (l.monthsLeft === undefined || l.monthsLeft > 0)).sort((a, b) => (b.counted ?? 0) - (a.counted ?? 0) || a.k - b.k);

/** Whose loan: people are counted from 1, and a loan that names no one is the first applicant's (as the engine reads it). */
const whose = (l: { who?: number }) => (ok(l.who) && l.who >= 1 ? l.who : 1);
/** The case with these loans (their places in `loans`) closed. */
export function withClosed(i: EligInput, ks: readonly number[]): EligInput {
  if (!ks.length || !i.loans) return i;
  const loans = i.loans.filter((_, k) => !ks.includes(k)), who = new Set(loans.map(whose));
  return { ...i, loans, ...(loans.length ? {} : { anyRunning: false }),
    applicants: i.applicants.map((a, k) => (i.loans!.some((l) => whose(l) === k + 1) && !who.has(k + 1) ? { ...a, noLoans: true } : a)) };
}
/** The co-applicant tried: the first applicant's age, an income in hand that stops when the first applicant's does. */
function partnerOf(i: EligInput, e: Eligibility, monthly: number): Applicant {
  const a = i.applicants[0], exits = e.lines.filter((l) => l.who === 1 && ok(l.exitAge)).map((l) => l.exitAge!);
  return { ...(a.dob ? { dob: a.dob } : { age: a.age }), noRetire: true, noLoans: true, itr: { tax: 0 },
    incomes: [{ kind: 'other', amount: monthly * 12, verifiable: true, continuous: true, all3: true, ...(exits.length ? { exitAge: Math.max(...exits) } : {}) }] };
}
export const seatOf = (i: EligInput, e: Eligibility, loan: number): EligSeat =>
  ({ loan, price: priceOf(i), months: e.horizon?.months ?? 0, close: 0, partner: 0, ...(ok(i.own) ? { own: i.own } : {}) });

/** The case with the seat on it. `e` is the case as entered. */
export function withSeat(i: EligInput, e: Eligibility, s: EligSeat): EligInput {
  let x = withClosed(i, openLoans(e).slice(0, s.close).map((l) => l.k));
  const from = priceOf(i);
  if (s.price !== undefined && from !== undefined && s.price !== from) {
    const f = s.price / from, plot = ok(i.asset?.plot) && i.purpose === 'plot-build' ? Math.round(i.asset!.plot! * f) : undefined;
    x = { ...x, asset: { ...x.asset, value: s.price - (plot ?? 0), ...(plot !== undefined ? { plot } : {}) }, ...(ok(i.charges) ? { charges: Math.round(i.charges * f) } : {}) };
  }
  if (s.partner > 0 && x.applicants.length < DATA.caps.partnerMost) x = { ...x, joint: true, applicants: [...x.applicants, partnerOf(i, e, s.partner)] };
  if (s.months !== (e.horizon?.months ?? 0)) x = { ...x, years: s.months === e.longest ? undefined : s.months / 12 };
  if (ok(s.own)) x = { ...x, own: s.own };
  return { ...x, wanted: s.loan > 0 ? s.loan : undefined };
}

/** What the income carries (its own lender's rule), at a rate `points` higher. */
export const carriesAt = (i: EligInput, points = 0): number => {
  const e = eligibility({ ...i, wanted: undefined, ...(points ? { ratePct: rateOf(i).pct + points } : {}) });
  return e.provisional ? 0 : incomeSupports(e) ?? 0;
};
/** The case worked twice; its ways are withheld when the two routes part. */
export const runElig = (i: EligInput) => checkedEligibility(i);
