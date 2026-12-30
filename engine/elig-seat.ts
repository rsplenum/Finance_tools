/**
 * The figures a credit officer moves on a loan eligibility (DESK-ELIG): the loan, the property's price, the tenure, the
 * interest rate, the FOIR, the running loans closed, a co-applicant's income and the applicants' own money. A seat put on
 * the case is the whole engine run again, never a figure worked by another rule.
 */
import { eligibility, rateOf, type Applicant, type EligInput, type Eligibility, type LoanView } from './eligibility';
import { checkedEligibility } from './eligibility-check';
import { incomeSupports } from './mend-elig';
import DATA from './data/elig-officer.json';

export type EligSeatId = 'loan' | 'price' | 'months' | 'rate' | 'foir' | 'close' | 'partner' | 'own';
export interface EligSeat {
  loan: number;
  /** The property's price (the plot and the construction together when both are asked). */
  price?: number;
  /** Whole months; the longest the age and the loan allow when the borrower asks for none. */
  months: number;
  /** The rate, % a year. */
  rate: number;
  /** Percentage points on the rule's own FOIR (`EligInput.foirShift`): 0 as the rule sets it, −10 ten points lower. */
  foir: number;
  /** Which running loans are closed (ELIG-BOOST): one number, a bit a loan at its place in `loans` (`maskOf`, `closedOf`). */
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
/** The running loans at these places as one number, and back. */
export const maskOf = (ks: readonly number[]) => [...new Set(ks)].reduce((n, k) => n + 2 ** k, 0);
export const closedOf = (mask: number): number[] => { const out: number[] = []; for (let k = 0, n = mask; n > 0; k++, n = Math.floor(n / 2)) if (n % 2) out.push(k); return out; };
/** The loans closed on the case as it stands. */
export const closedIn = (i: EligInput) => maskOf((i.loans ?? []).flatMap((l, k) => (l.closed ? [k] : [])));

/** The loans still running that take room from the new EMI, the largest EMI first: never one with a year or less left, whose
 * EMI is not counted, nor one already closed. */
export const openLoans = (e: Eligibility): LoanView[] =>
  (e.loans ?? []).filter((l) => !l.soon && !l.closed && (l.counted ?? 0) > 0 && (l.monthsLeft === undefined || l.monthsLeft > 0)).sort((a, b) => (b.counted ?? 0) - (a.counted ?? 0) || a.k - b.k);

/** The case with these loans (their places in `loans`) closed, and no other: each stays on the case, marked, so the interest
 * a profit bore for it still comes back. */
export function withClosed(i: EligInput, ks: readonly number[]): EligInput {
  if (!i.loans || (!ks.length && !i.loans.some((l) => l.closed))) return i;
  return { ...i, loans: i.loans.map(({ closed: _, ...l }, k) => (ks.includes(k) ? { ...l, closed: true } : l)) };
}
/** The co-applicant tried: the first applicant's age, an income in hand that stops when the first applicant's does. */
function partnerOf(i: EligInput, e: Eligibility, monthly: number): Applicant {
  const a = i.applicants[0], exits = e.lines.filter((l) => l.who === 1 && ok(l.exitAge)).map((l) => l.exitAge!);
  return { ...(a.dob ? { dob: a.dob } : { age: a.age }), noRetire: true, noLoans: true, itr: { tax: 0 },
    incomes: [{ kind: 'other', amount: monthly * 12, verifiable: true, continuous: true, all3: true, ...(exits.length ? { exitAge: Math.max(...exits) } : {}) }] };
}
/** The months the loan runs: the tenure asked, else what the way of repaying it takes. One EMI ends with the income that stops at
 * retirement though another income goes on, so it can be shorter than the longest the case allows. */
export const termOf = (e: Eligibility): number => {
  const h = e.horizon?.months ?? 0, w = e.main && e.horizon?.sets !== 'asked' ? e.ways[e.main] : undefined;
  return w && w.months > 0 ? Math.min(h, w.months) : h;
};
export const seatOf = (i: EligInput, e: Eligibility, loan: number): EligSeat =>
  ({ loan, price: priceOf(i), months: termOf(e), rate: rateOf(i).pct, foir: i.foirShift ?? 0, close: closedIn(i), partner: 0, ...(ok(i.own) ? { own: i.own } : {}) });

/** The case with the seat on it. `e` is the case as entered. */
export function withSeat(i: EligInput, e: Eligibility, s: EligSeat): EligInput {
  let x = withClosed(i, closedOf(s.close));
  if (s.rate !== rateOf(i).pct) x = { ...x, ratePct: s.rate };
  if (s.foir !== (i.foirShift ?? 0)) x = { ...x, foirShift: s.foir || undefined };
  const from = priceOf(i);
  if (s.price !== undefined && from !== undefined && s.price !== from) {
    const f = s.price / from, plot = ok(i.asset?.plot) && i.purpose === 'plot-build' ? Math.round(i.asset!.plot! * f) : undefined;
    x = { ...x, asset: { ...x.asset, value: s.price - (plot ?? 0), ...(plot !== undefined ? { plot } : {}) }, ...(ok(i.charges) ? { charges: Math.round(i.charges * f) } : {}) };
  }
  if (s.partner > 0 && x.applicants.length < DATA.caps.partnerMost) x = { ...x, joint: true, applicants: [...x.applicants, partnerOf(i, e, s.partner)] };
  if (s.months !== termOf(e)) x = { ...x, years: s.months === e.longest ? undefined : s.months / 12 };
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
