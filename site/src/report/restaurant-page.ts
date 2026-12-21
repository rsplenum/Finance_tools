/**
 * The restaurant's page (SEO-TODO row 14): the reader picks the seats (20 to 150) and four figures of the place, the guests
 * each seat serves a day, the average bill, the food cost and the rent; each move runs the restaurant again
 * (engine/restaurant.ts `restaurantCase`, at illustrative 2026 figures) and works the whole project report and the lender's
 * checks (industry-view.ts), the same engine the report runs. Nothing is worked out here: this only reads the engine's
 * figures into words, rows and the guests-a-day line.
 */
import { RESTAURANT_FACTS, RESTAURANT_START, SEAT_SIZES, areaOf, breakEvenOf, dayOf, restaurantCase, splitOf, staffOf, type RestaurantInputs } from '../../../engine/restaurant';
import { inr } from '../../../engine/util';
import { RESTAURANT } from '../../../engine/data/industries/restaurant';
import { LOAN_SLIDERS, caseView, fixPartOf, rs, staffWords, type CaseView, type FixSlider } from './industry-view';

export type RestaurantKey = keyof RestaurantInputs;
export { RESTAURANT_START, SEAT_SIZES, RESTAURANT_FACTS };
const one = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

export interface Slider extends FixSlider { key: Exclude<RestaurantKey, 'seats'>; spoken: (n: number) => string }
/** How each of the place's own sliders reads; their ranges come from the industry contract (engine/data/industries/restaurant.ts). */
const SHOWN: Record<string, Pick<Slider, 'show' | 'spoken'>> = {
  turns: { show: (n) => one(n), spoken: (n) => `${one(n)} guests a day for each seat` },
  bill: { show: (n) => `₹${inr(n)}`, spoken: (n) => `${n} rupees a guest` },
  foodPct: { show: (n) => `${n}%`, spoken: (n) => `${n} percent of sales` },
  rentSqft: { show: (n) => `₹${n}`, spoken: (n) => `${n} rupees a square foot a month` },
};
/** The four in the order the money runs (the guests, the bill, the kitchen, the rent), then the loan. */
export const RESTAURANT_SLIDERS: Slider[] = [
  ...RESTAURANT.sectorDrivers.map((d) => ({ key: d.key as Slider['key'], label: d.label, min: d.min, max: d.max, step: d.step, ...SHOWN[d.key], ...fixPartOf(d) })),
  ...LOAN_SLIDERS.map((x) => ({ ...x })),
];

export interface RestaurantView extends CaseView {
  /** The figure under each control that it moves. */
  under: Partial<Record<RestaurantKey, string>>;
  /** The changes from the starting figures, for the page's address and the report's link. */
  query: string;
}

/** The figures that differ from the page's opening ones, by name. */
export function changesOf(v: RestaurantInputs): Partial<RestaurantInputs> {
  const keys: RestaurantKey[] = ['seats', ...RESTAURANT_SLIDERS.map((x) => x.key)];
  return Object.fromEntries(keys.filter((k) => v[k] !== RESTAURANT_START[k]).map((k) => [k, v[k]]));
}
export const queryOf = (v: RestaurantInputs) => new URLSearchParams(Object.entries(changesOf(v)).map(([k, n]) => [k, String(n)])).toString();

/** The restaurant as the reader has set it, worked by the engine; a reason only when the engine cannot work it. */
export function restaurantView(v: RestaurantInputs, today: Date): RestaurantView | { reason: string } {
  const c = caseView(restaurantCase(changesOf(v)), today);
  if ('reason' in c) return c;
  const d = dayOf(v), s = splitOf(v);
  const under: Partial<Record<RestaurantKey, string>> = {
    seats: `${staffWords(staffOf(v.seats))}; about ${inr(areaOf(v.seats))} sq ft`,
    turns: `${one(d.guests)} guests a day, ${one((d.guests * RESTAURANT_FACTS.firstYearPct) / 100)} in the first year`,
    bill: `Sales a day: ${rs(d.sales)}`,
    foodPct: `₹${one(Math.round(s.food * 10) / 10)} of each ₹100 goes to the kitchen’s food`,
    rentSqft: `Rent ${rs(d.rentMonth)} a month, ${one(Math.round(d.rentPct * 10) / 10)}% of sales`,
  };
  return { ...c, under: { ...under, marginPct: c.own }, query: queryOf(v) };
}

/** One row of the table by seats, on the starting figures. */
export interface SeatRow { seats: number; cost: string; loan: string; own: string; emi: string; lowest: string; fit: string }
export function seatRows(today: Date): SeatRow[] {
  return SEAT_SIZES.map((seats) => {
    const out = restaurantView({ ...RESTAURANT_START, seats }, today);
    if ('reason' in out) throw new Error(`The restaurant of ${seats} seats did not work: ${out.reason}`);
    return { seats, cost: out.cost, loan: out.loan, own: out.ownMoney, emi: out.emi, lowest: out.lowest?.dscr ?? 'Not counted', fit: out.fit };
  });
}

/** A link's changes back into the restaurant's figures: seats among the sizes, each figure in its range. */
export function restaurantChangeOf(search: string): Partial<RestaurantInputs> {
  const q = new URLSearchParams(search), out: Partial<RestaurantInputs> = {}, num = (k: string) => { const raw = q.get(k); return raw === null ? NaN : Number(raw); };
  const n = num('seats');
  if (SEAT_SIZES.includes(n)) out.seats = n;
  RESTAURANT_SLIDERS.forEach((s) => { const x = num(s.key); if (Number.isFinite(x) && x >= s.min && x <= s.max) out[s.key] = x; });
  return out;
}

/** The guests-a-day line: where a settled year's running costs and then the instalments are met, against the guests the
 * place serves in its first year and once settled; and where ₹100 of the bills go. All the engine's. */
export interface GuestLine { seats: number; running?: number; withLoan?: number; first: number; settled: number; top: number;
  split: { key: string; label: string; pct: number }[]; left: number; instalments: number }
export function guestLine(v: RestaurantInputs): GuestLine {
  const b = breakEvenOf(v), d = dayOf(v), s = splitOf(v), first = (d.guests * RESTAURANT_FACTS.firstYearPct) / 100;
  const top = Math.max(d.guests, b?.withLoan ?? 0) * 1.25;
  return { seats: v.seats, running: b?.running, withLoan: b?.withLoan, first, settled: d.guests, top, instalments: b?.instalments ?? 0, left: s.left,
    split: [
      { key: 'food', label: 'Food', pct: s.food }, { key: 'small', label: 'Gas and small costs', pct: s.small }, { key: 'staff', label: 'Staff', pct: s.staff },
      { key: 'rent', label: 'Rent', pct: s.rent }, { key: 'power', label: 'Power, water, licences', pct: s.power }, { key: 'loan', label: 'Loan instalments', pct: s.loan },
    ] };
}
