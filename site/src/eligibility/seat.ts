/**
 * An arrangement of the eligibility (DESK-ELIG) in words, and written back into the borrower's own answers. Nothing is
 * worked out here (rule 12): `engine/elig-seat.ts` puts a seat on the case and `engine/elig-officer.ts` reads it; this
 * says what moved and what follows from it.
 */
import type { EligInput, Eligibility } from '../../../engine/eligibility';
import { eligSeatRead, runEligSeat, type EligRun } from '../../../engine/elig-officer';
import { openLoans, withSeat, type EligSeat, type EligSeatId } from '../../../engine/elig-seat';
import type { Moved } from '../desk/Cockpit';
import { brief } from '../desk/inputs';
import { rupees } from '../money';
import { termWords } from '../term';
import { ratioName, share } from './glance';

/** The sliders moved, each with where it stands; none, the case as entered. */
export type EligMoved = Partial<EligSeat>;
export const PLANNED: EligMoved = {};
/** The order an officer weighs them in: what is borrowed, for what, over how long, then what lifts the limit. */
export const IDS: EligSeatId[] = ['loan', 'price', 'months', 'close', 'partner', 'own'];
export const sameSeat = (a: EligMoved, b: EligMoved) => IDS.every((k) => a[k] === b[k]);
/** The arrangement less every slider left where the case already is. */
export function trim(i: EligInput, e: Eligibility, seat: EligMoved): EligMoved {
  const at = eligSeatRead(i, e), out: EligMoved = {};
  for (const k of IDS) if (seat[k] !== undefined && seat[k] !== at?.[k]) out[k] = seat[k];
  return out;
}
export const full = (i: EligInput, e: Eligibility, a: EligMoved): EligSeat => ({ ...eligSeatRead(i, e)!, ...a });

/** The arrangement written into the answers as typed; `e` is the case they came from. */
export const applyEligSeat = (own: EligInput, i: EligInput, e: Eligibility, a: EligMoved): EligInput => withSeat(own, e, full(i, e, a));

export const SEAT_WORDS: Record<EligSeatId, { head: string; short: string }> = {
  loan: { head: 'Loan amount', short: 'Loan' },
  price: { head: 'Property price', short: 'Price' },
  months: { head: 'Tenure', short: 'Tenure' },
  close: { head: 'Existing loans closed', short: 'Loans closed' },
  partner: { head: 'Co-applicant’s monthly income', short: 'Co-applicant' },
  own: { head: 'Own money', short: 'Own money' },
};
/** A lever's name on this loan: a vehicle's price is not a property's. */
export const headOf = (id: EligSeatId, i: EligInput) => (id !== 'price' ? SEAT_WORDS[id].head : i.loan === 'vehicle' ? 'Vehicle price' : i.loan === 'consumer' ? 'Price' : SEAT_WORDS.price.head);
const loans = (n: number) => (n ? `${n} loan${n === 1 ? '' : 's'}` : 'None');
/** One lever's figure in words. */
export const said = (id: EligSeatId, v: number | undefined): string =>
  v === undefined ? '—' : id === 'months' ? termWords(v) : id === 'close' ? loans(v) : id === 'partner' && !v ? 'None' : rupees(v);
/** "60 → 84m", "₹40 L → ₹60 L": a move as the trial line writes it. */
const briefly = (id: EligSeatId, was: number | undefined, now: number) =>
  id === 'months' ? `${was} → ${now}m` : id === 'close' ? `${was ?? 0} → ${now}` : id === 'partner' && !was ? `+${brief(now)}/mo` : was === undefined ? brief(now) : `${brief(was)} → ${brief(now)}`;

/** What the reader set, a row a slider. */
export function movesOf(i: EligInput, e: Eligibility, a: EligMoved): Moved[] {
  const at = eligSeatRead(i, e);
  return IDS.filter((k) => a[k] !== undefined).map((k) => ({ key: k, label: headOf(k, i), was: said(k, at?.[k]), now: said(k, a[k]), brief: `${SEAT_WORDS[k].short} ${briefly(k, at?.[k], a[k]!)}` }));
}

/** The balances of the loans it closes, when each is given: the largest EMI first, as the slider counts them. */
export function closing(i: EligInput, e: Eligibility, n: number): number | undefined {
  const b = openLoans(e).slice(0, n).map((l) => i.loans?.[l.k]?.balance);
  return b.length && b.every((x) => x !== undefined && Number.isFinite(x)) ? (b as number[]).reduce((s, x) => s + x, 0) : undefined;
}

/** What follows from it: the largest loan, the EMI, the share of income, the interest and what is left to fund. */
export function effectsOf(i: EligInput, e: Eligibility, a: EligMoved, b: EligRun = runEligSeat(i, e, full(i, e, a))): Moved[] {
  const x = runEligSeat(i, e, full(i, e, PLANNED)).read, y = b.read;
  if (!x || !y) return [];
  const row = (key: string, label: string, p: number | undefined, q: number | undefined, say: (n: number) => string): Moved[] =>
    p === undefined || q === undefined || say(p) === say(q) ? [] : [{ key, label, was: say(p), now: say(q) }];
  const money = (n: number) => rupees(Math.round(n));
  return [
    ...row('eligible', 'Maximum eligible loan', x.eligible, y.eligible, money),
    ...row('emi', y.stepped || x.stepped ? 'First EMI' : 'EMI', x.emi, y.emi, money),
    ...row('foir', ratioName(i), x.foir, y.foir, share),
    ...row('interest', 'Total interest', x.interest, y.interest, money),
    ...row('gap', 'Funding gap', x.funding?.gap, y.funding?.gap, money),
  ];
}
