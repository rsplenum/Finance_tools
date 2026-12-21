/**
 * The restaurant (SEO-TODO row 14): a dine-in restaurant from its seats, the guests each seat serves a day, the average bill,
 * the food cost and the rent, at the illustrative 2026 starting figures in engine/data/businesses/restaurant.json (`start`),
 * turned into the project report's answers as the farms are (`walkOf` in engine/businesses.ts), so the page, its table by
 * seats and the report run one engine.
 *
 * The chain a lender walks: the fit-out and the kitchen are paid before the first guest (the project cost); the guests a day
 * times the bill is the day's sales; the kitchen's food, the gas and the small costs move with every bill; the staff, the
 * rent and the power are paid whether the tables fill or not; what is left repays the loan. The first year serves a share
 * of the settled guests (`firstYearPct`), the usual underwriting allowance for a new place. Guests pay at the table and the
 * suppliers give a week's credit, so no working capital is funded (`why.workingCapital`).
 */
import R from './data/businesses/restaurant.json';
import { walkOf, type BusinessModel, type CostHead, type ModelYear } from './businesses';
import { emi, round2 } from './util';

/** What a reader sets on the restaurant page: the seats, the four figures of the place and the loan. */
export interface RestaurantInputs {
  seats: number; turns: number; bill: number; foodPct: number; rentSqft: number;
  marginPct: number; ratePct: number; years: number;
}
const S = R.start;
export const SEAT_SIZES: number[] = R.seats.sizes;
export const RESTAURANT_START: RestaurantInputs = { seats: R.seats.default, turns: S.turns, bill: S.bill, foodPct: S.foodPct, rentSqft: S.rentSqft, marginPct: S.marginPct, ratePct: S.ratePct, years: S.years };
export const RESTAURANT_FACTS = { date: S.date, sure: S.sure, note: S.note, why: S.why, openDays: S.openDays, firstYearPct: S.firstYearPct, sqftPerSeat: S.sqftPerSeat,
  gasPct: S.gasPct, otherPct: S.otherPct, staffMonth: S.staffMonth, seatsPerWorker: S.seatsPerWorker, depositMonths: S.depositMonths };
export const RESTAURANT_SCHEMES = R.schemes;
const CASE_YEARS = 8;
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** The floor the seats need, in sq ft. */
export const areaOf = (seats: number) => seats * S.sqftPerSeat;

/** The staff the seats need: the full-time ones, and a part-timer paid for the share of a month left over, so no seat count
 * jumps a step in cost (Rahul, UX-69.3). */
export function staffOf(seats: number) {
  const need = seats / S.seatsPerWorker, full = Math.floor(need + 1e-9), partPct = Math.round((need - full) * 100);
  return { need, full, partPct, yearly: need * S.staffMonth * 12 };
}

/** The share of each bill that goes out with it: the food, the gas and the small costs, in per cent. */
export const variablePctOf = (v: Pick<RestaurantInputs, 'foodPct'>) => v.foodPct + S.gasPct + S.otherPct;

/** A settled year's running costs that do not move with the guests: staff, rent, power and water, licences. */
export function fixedOf(v: Pick<RestaurantInputs, 'seats' | 'rentSqft'>) {
  const area = areaOf(v.seats), staff = staffOf(v.seats).yearly, rent = area * v.rentSqft * 12, power = area * S.powerSqft * 12;
  return { staff, rent, power, licences: S.licencesYear, total: staff + rent + power + S.licencesYear };
}

/** A settled day: the guests, the sales, and a month's rent and its share of the sales. */
export function dayOf(v: RestaurantInputs) {
  const guests = v.seats * v.turns, sales = guests * v.bill, rentMonth = areaOf(v.seats) * v.rentSqft;
  return { guests, sales, rentMonth, rentPct: (rentMonth * 12 * 100) / (sales * S.openDays), deposit: rentMonth * S.depositMonths };
}

/** The fit-out, the kitchen and the furniture the seats need: the project cost's lines. */
export function capitalOf(seats: number): { line: string; amount: number; head: CostHead }[] {
  const area = areaOf(seats);
  return [
    { line: 'Interiors and fit-out of the rented place', amount: area * S.fitoutSqft, head: 'furniture' },
    { line: 'Tables and chairs', amount: seats * S.furnitureSeat, head: 'furniture' },
    { line: 'Kitchen equipment', amount: S.kitchenBase + seats * S.kitchenSeat, head: 'machinery' },
    { line: 'Air conditioning', amount: area * S.coolingSqft, head: 'machinery' },
    ...S.fixedKit.map((k) => ({ line: k.line, amount: k.amount, head: k.head as CostHead })),
  ];
}

/** The term loan and its monthly instalment at the reader's margin, rate and years: the items less the owner's margin. */
export function loanOf(v: RestaurantInputs) {
  const total = sum(capitalOf(v.seats).map((x) => x.amount)), amount = total * (1 - v.marginPct / 100);
  return { total, amount, emi: emi(amount, v.ratePct, v.years * 12) };
}

/**
 * The guests a day at which a settled year's sales just pay the running costs, and at which they pay the loan's
 * instalments too, before tax: the fixed costs (and the instalments) over what each guest leaves after the food, the gas
 * and the small costs, spread over the days open.
 */
export function breakEvenOf(v: RestaurantInputs) {
  const left = v.bill * (1 - variablePctOf(v) / 100), fixed = fixedOf(v).total, instalments = loanOf(v).emi * 12;
  if (!(left > 0)) return undefined;
  return { left, running: fixed / (left * S.openDays), withLoan: (fixed + instalments) / (left * S.openDays), instalments };
}

/** Where ₹100 of a settled year's bills go: the food, the gas and small costs, staff, rent, power and licences, the
 * instalments, and what is left; the parts add to 100, the last negative when the bills fall short. */
export function splitOf(v: RestaurantInputs) {
  const d = dayOf(v), sales = d.sales * S.openDays, f = fixedOf(v), inst = loanOf(v).emi * 12, of = (x: number) => (x * 100) / sales;
  const parts = { food: v.foodPct, small: S.gasPct + S.otherPct, staff: of(f.staff), rent: of(f.rent), power: of(f.power + f.licences), loan: of(inst) };
  return { sales, ...parts, left: 100 - sum(Object.values(parts)) };
}

/** The restaurant at the reader's figures, as a model the project report runs. */
export function restaurantCase(c: Partial<RestaurantInputs> = {}): BusinessModel {
  const v = { ...RESTAURANT_START, ...c }, n = v.seats;
  if (!Number.isInteger(n) || n < 1) throw new Error(`A restaurant has a whole number of seats, not ${n}`);
  const f = fixedOf(v), varPct = variablePctOf(v);
  const years: ModelYear[] = Array.from({ length: CASE_YEARS }, (_, y) => {
    const output = n * v.turns * S.openDays * (y === 0 ? S.firstYearPct / 100 : 1), sales = output * v.bill;
    const variable = [
      { line: 'Food and drink bought for the kitchen', amount: round2((sales * v.foodPct) / 100) },
      { line: 'Cooking gas', amount: round2((sales * S.gasPct) / 100) },
      { line: 'Packing, cleaning, card charges and repairs', amount: round2((sales * S.otherPct) / 100) },
    ];
    const fixed = [
      { line: 'Staff', amount: round2(f.staff) }, { line: 'Rent', amount: round2(f.rent) },
      { line: 'Electricity and water', amount: round2(f.power) }, { line: 'Licences, insurance and accounts', amount: f.licences },
    ];
    const vt = round2(sum(variable.map((x) => x.amount))), fx = round2(sum(fixed.map((x) => x.amount)));
    return { output, sales, variable: vt, fixed: fx, surplus: sales - vt - fx, lines: { variable, fixed } };
  });
  const lines = capitalOf(n), total = sum(lines.map((x) => x.amount));
  return {
    id: R.id, business: R.business, unit: `${n} seats, about ${n * v.turns} guests a day`, source: R.source, capital: { page: '', lines, total }, years, slips: [],
    leftOut: [{ line: 'Sales on delivery apps', amounts: [], why: S.why.leftOut }, { line: 'Rent deposit', amounts: [], why: S.why.deposit }],
    quoted: { page: '', irrPct: 0, bcr: 0, npw: 0, discountPct: 0 }, cover: { page: '', years: [] },
    walk: walkOf(years, lines, { name: 'Meals', unit: 'guest', price: v.bill }, varPct, { marginPct: v.marginPct, ratePct: v.ratePct, years: v.years }, 6, 'emi'),
    jobs: staffOf(n).full, kind: 'service',
  };
}
