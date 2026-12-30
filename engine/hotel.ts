/**
 * The hotel (SEO-TODO row 15): a small hotel with a restaurant that serves no liquor, from its rooms, the share of them sold
 * on an average night (occupancy), the average room tariff, the restaurant's sales beside the rooms' and the staff cost a
 * room, in an owned building or a leased one, at the illustrative 2026 starting figures in engine/data/businesses/hotel.json
 * (`start`), turned into the project report's answers as the farms are (`walkOf` in engine/businesses.ts), so the page, its
 * table by rooms and the report run one engine.
 *
 * The chain a lender walks: the building (when owned), the interiors and the furnishing are paid before the first guest (the
 * project cost); the rooms sold a night times the tariff is the night's room sales, and the restaurant adds its share; the
 * toiletries, laundry, booking commission, the restaurant's food and each room's power move with every room sold; the staff,
 * upkeep, licences and, when leased, the rent are paid whether the rooms fill or not; what is left repays the loan. A hotel's
 * nights are not even: each month sells its own share of rooms (`season`), so a lean month can fall short of the instalment
 * while the year covers it twice over. The first year sells a share of the settled nights (`firstYearPct`).
 */
import H from './data/businesses/hotel.json';
import { walkOf, type BusinessModel, type CostHead, type ModelYear } from './businesses';
import { emi, round2 } from './util';
import REPORT from './data/report.json';
import PMEGP from './data/pmegp-list.json';

export type Premises = 'owned' | 'leased';
/** What a reader sets on the hotel page: the building owned or leased, the rooms, the four figures of the hotel and the loan. */
export interface HotelInputs {
  kind: Premises; rooms: number; occupancyPct: number; adr: number; fbPct: number; staffRoom: number;
  marginPct: number; ratePct: number; years: number;
}
const S = H.start;
export const ROOM_SIZES: number[] = H.rooms.sizes;
export const PREMISES: Premises[] = ['owned', 'leased'];
/** The starting figures of an owned or a leased hotel: the same hotel, the loan's years its own (`why.years`). */
export function hotelStart(kind: Premises = S.kind as Premises): HotelInputs {
  return { kind, rooms: H.rooms.default, occupancyPct: S.occupancyPct, adr: S.adr, fbPct: S.fbPct, staffRoom: S.staffRoom, marginPct: S.marginPct, ratePct: S.ratePct, years: S[kind].years };
}
export const HOTEL_START = hotelStart();
export const HOTEL_FACTS = { date: S.date, sure: S.sure, note: S.note, why: S.why, nights: S.nightsAYear, firstYearPct: S.firstYearPct, sqftPerRoom: S.sqftPerRoom,
  roomCostPct: S.roomCostPct, foodCostPct: S.foodCostPct, powerNight: S.powerNight, staffMonth: S.staffMonth, rentRoom: S.rentRoom, season: S.season, depositMonths: S.depositMonths };
export const HOTEL_SCHEMES = H.schemes;
const CASE_YEARS = 10;
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
/** The calendar's months, January first, as `season` lists them. */
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** The floor the rooms need, in sq ft. */
export const areaOf = (rooms: number) => rooms * S.sqftPerRoom;

/** The staff the rooms need at the staff cost a room: the cost, and the full-time people it pays at a month's wage. */
export function staffOf(v: Pick<HotelInputs, 'rooms' | 'staffRoom'>) {
  const month = v.rooms * v.staffRoom, need = month / S.staffMonth, full = Math.floor(need + 1e-9);
  return { month, yearly: month * 12, need, full, partPct: Math.round((need - full) * 100) };
}

/** A room night sold, settled: what it earns in the room and in the restaurant, what goes out with it, and what it leaves. */
export function nightOf(v: Pick<HotelInputs, 'adr' | 'fbPct'>) {
  const fb = (v.adr * v.fbPct) / 100, sales = v.adr + fb;
  const variable = (v.adr * S.roomCostPct) / 100 + (fb * S.foodCostPct) / 100 + S.powerNight;
  return { room: v.adr, fb, sales, variable, left: sales - variable, variablePct: (variable * 100) / sales };
}

/** A settled year's running costs that do not move with the rooms sold: staff, the common power, upkeep, licences and
 * taxes, marketing, and the rent when the building is leased. */
export function fixedOf(v: Pick<HotelInputs, 'kind' | 'rooms' | 'staffRoom'>) {
  const n = v.rooms, staff = staffOf(v).yearly, power = n * S.commonPowerRoom * 12, upkeep = n * S.upkeepRoom, licences = S.licencesBase + n * S.licencesRoom;
  const rent = v.kind === 'leased' ? n * S.rentRoom * 12 : 0;
  return { staff, power, upkeep, licences, marketing: S.marketingYear, rent, total: staff + power + upkeep + licences + S.marketingYear + rent };
}

/** The building (when owned), the interiors, the furnishing, the kitchen and the shared kit: the project cost's lines. */
export function capitalOf(v: Pick<HotelInputs, 'kind' | 'rooms'>): { line: string; amount: number; head: CostHead }[] {
  const n = v.rooms, area = areaOf(n);
  return [
    ...(v.kind === 'owned' ? [{ line: 'Building on the owner’s land', amount: area * S.buildingSqft, head: 'building' as CostHead }] : []),
    { line: v.kind === 'owned' ? 'Interiors' : 'Interiors of the leased building', amount: area * S.interiorsSqft, head: 'furniture' },
    { line: 'Beds, furniture, linen and televisions', amount: n * S.furnishingRoom, head: 'furniture' },
    { line: 'Air conditioners for the rooms', amount: n * S.coolingRoom, head: 'machinery' },
    { line: 'Restaurant kitchen', amount: S.kitchenBase + n * S.kitchenRoom, head: 'machinery' },
    ...S.fixedKit.map((k) => ({ line: k.line, amount: k.amount, head: k.head as CostHead })),
  ];
}

/** The term loan and its monthly instalment at the reader's margin, rate and years: the items less the owner's margin. */
export function loanOf(v: HotelInputs) {
  const total = sum(capitalOf(v).map((x) => x.amount)), amount = total * (1 - v.marginPct / 100);
  return { total, amount, emi: emi(amount, v.ratePct, v.years * 12) };
}

/**
 * The occupancy at which a month's room nights pay its share of the year's running costs and the month's instalment, before
 * tax: (fixed ÷ 12 + EMI) over what a room night leaves × the rooms × the nights in an average month. Below it, the month
 * draws on cash kept aside.
 */
export function breakEvenOf(v: HotelInputs) {
  const left = nightOf(v).left, fixedMonth = fixedOf(v).total / 12, inst = loanOf(v).emi, nights = (v.rooms * S.nightsAYear) / 12;
  if (!(left > 0)) return undefined;
  return { left, fixedMonth, emi: inst, running: (fixedMonth * 100) / (left * nights), withLoan: ((fixedMonth + inst) * 100) / (left * nights) };
}

/** One month of a year: its occupancy (the year's average × its season), the room nights sold, what they leave after the
 * costs that move with them, less the month's share of the fixed costs and the instalment. */
export interface HotelMonth { month: string; occupancyPct: number; nights: number; left: number; fixed: number; emi: number; cash: number }
/**
 * The twelve months of a year, April first as the financial year runs: settled (`share` 1) or the first year (`firstYearPct`).
 * Each month is a twelfth of the year's 365 nights, so the months' room nights add to the year's.
 */
export function monthsOf(v: HotelInputs, share = 1): HotelMonth[] {
  const n = nightOf(v), fixed = fixedOf(v).total / 12, inst = loanOf(v).emi, nightsMonth = (v.rooms * S.nightsAYear) / 12;
  return Array.from({ length: 12 }, (_, i) => {
    const m = (i + 3) % 12, occupancyPct = v.occupancyPct * share * S.season[m], nights = (nightsMonth * occupancyPct) / 100, left = nights * n.left;
    return { month: MONTHS[m], occupancyPct, nights, left, fixed, emi: inst, cash: left - fixed - inst };
  });
}

/**
 * The cash a hotel must hold for its lean months: the deepest the running total of the months' cash falls below where it
 * stood, the year read round (March runs into April), before tax. Nil when no run of months falls short.
 */
export function leanBufferOf(months: HotelMonth[]) {
  let worst = 0, from = -1, to = -1;
  for (let s = 0; s < 12; s++) {
    let run = 0;
    for (let k = 0; k < 12; k++) {
      run += months[(s + k) % 12].cash;
      if (run < worst - 1e-9) { worst = run; from = s; to = (s + k) % 12; }
    }
  }
  return { need: worst < 0 ? -worst : 0, ...(from >= 0 ? { from: months[from].month, to: months[to].month } : {}), short: months.filter((m) => m.cash < 0).length };
}

/** The hotel at the reader's figures, as a model the project report runs. */
export function hotelCase(c: Partial<HotelInputs> = {}): BusinessModel {
  const v = { ...hotelStart(c.kind), ...c }, n = v.rooms;
  if (!Number.isInteger(n) || n < 1) throw new Error(`A hotel has a whole number of rooms, not ${n}`);
  const f = fixedOf(v), night = nightOf(v), roomPct = S.roomCostPct, foodPct = S.foodCostPct;
  const years: ModelYear[] = Array.from({ length: CASE_YEARS }, (_, y) => {
    const output = (n * S.nightsAYear * v.occupancyPct * (y === 0 ? S.firstYearPct : 100)) / 10000;
    const rooms = output * night.room, fb = output * night.fb, sales = rooms + fb;
    const variable = [
      { line: 'Toiletries, laundry, booking commission and card charges', amount: round2((rooms * roomPct) / 100) },
      ...(fb > 0 ? [{ line: 'Food, drinks and gas for the restaurant', amount: round2((fb * foodPct) / 100) }] : []),
      { line: 'Power and water for the rooms sold', amount: round2(output * S.powerNight) },
    ];
    const fixed = [
      { line: 'Staff', amount: round2(f.staff) }, ...(f.rent ? [{ line: 'Rent of the building', amount: round2(f.rent) }] : []),
      { line: 'Power for the lobby, corridors and lifts', amount: round2(f.power) }, { line: 'Repairs and upkeep', amount: round2(f.upkeep) },
      { line: 'Licences, insurance and property tax', amount: round2(f.licences) }, { line: 'Marketing, software and accounts', amount: round2(f.marketing) },
    ];
    const vt = round2(sum(variable.map((x) => x.amount))), fx = round2(sum(fixed.map((x) => x.amount)));
    return { output, sales, variable: vt, fixed: fx, surplus: sales - vt - fx, lines: { variable, fixed } };
  });
  const lines = capitalOf(v), total = sum(lines.map((x) => x.amount));
  const leftOut = [{ line: 'A bar, and banquets', amounts: [], why: S.why.leftOut }, ...(v.kind === 'leased' ? [{ line: 'Rent deposit', amounts: [], why: S.why.rent }] : [])];
  return {
    id: H.id, business: H.business, unit: `${n} rooms, ${v.kind === 'owned' ? 'in its own building' : 'in a leased building'}`, source: H.source, capital: { page: '', lines, total }, years, slips: [],
    leftOut, quoted: { page: '', irrPct: 0, bcr: 0, npw: 0, discountPct: 0 }, cover: { page: '', years: [] },
    walk: walkOf(years, lines, { name: 'Room nights', unit: 'room night', price: v.adr }, night.variablePct, { marginPct: v.marginPct, ratePct: v.ratePct, years: v.years }, 6, 'emi',
      // With no restaurant sales there is no second product: priced at nil, it stopped the whole report.
      night.fb > 0 ? [{ name: 'Restaurant, food and soft drinks', unit: 'room night', price: night.fb }] : []),
    jobs: staffOf(v).full, kind: 'service', ...(S[v.kind].buildMonths ? { buildMonths: S[v.kind].buildMonths } : {}),
  };
}

/** The room nights a settled year sells, those of the first year, and the settled year's room sales. */
export function roomNightsOf(v: Pick<HotelInputs, 'rooms' | 'occupancyPct' | 'adr'>) {
  const year = (v.rooms * S.nightsAYear * v.occupancyPct) / 100;
  return { year, first: (year * S.firstYearPct) / 100, roomSales: year * v.adr };
}

/** The rooms sold on an average night of a settled year. */
export const roomsSoldOf = (v: Pick<HotelInputs, 'rooms' | 'occupancyPct'>) => (v.rooms * v.occupancyPct) / 100;

/**
 * The hotel against PMEGP's two limits for a service unit (engine/data/pmegp-list.json `perWorker`, para 9; the ceiling in
 * engine/data/report.json `schemes.pmegp.ceiling.service`): the project cost against the ceiling, and the fixed capital (every
 * item the project buys: the hotel has no working capital) over the full-time jobs against the plains' and the hills' figure.
 */
export function pmegpFitOf(v: HotelInputs) {
  const cost = loanOf(v).total, jobs = staffOf(v).full, ceiling = REPORT.schemes.pmegp.ceiling.service;
  const perJob = jobs > 0 ? cost / jobs : Infinity;
  return { cost, jobs, perJob, ceiling, plains: PMEGP.perWorker.plains, hills: PMEGP.perWorker.hills,
    withinCeiling: cost <= ceiling, withinPlains: perJob <= PMEGP.perWorker.plains, withinHills: perJob <= PMEGP.perWorker.hills };
}
