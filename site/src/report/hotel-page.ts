/**
 * The hotel's page (SEO-TODO row 15): the reader picks the building (owned or leased), the rooms (10 to 60) and four
 * figures of the hotel, the occupancy, the average room tariff, the restaurant's share and the staff cost a room; each move
 * runs the hotel again (engine/hotel.ts `hotelCase`, at illustrative 2026 figures) and works the whole project report and
 * the lender's checks (industry-view.ts), the same engine the report runs. Nothing is worked out here: this only reads the
 * engine's figures into words, rows and the season chart.
 */
import { HOTEL_FACTS, HOTEL_START, PREMISES, ROOM_SIZES, areaOf, breakEvenOf, hotelCase, hotelStart, leanBufferOf, monthsOf, nightOf, roomNightsOf, staffOf, type HotelInputs, type Premises } from '../../../engine/hotel';
import { inr } from '../../../engine/util';
import { HOTEL } from '../../../engine/data/industries/hotel';
import { LOAN_SLIDERS, caseView, fixPartOf, rs, staffWords, type CaseView, type FixSlider } from './industry-view';

export type HotelKey = keyof HotelInputs;
export { HOTEL_START, ROOM_SIZES, HOTEL_FACTS, PREMISES };
const one = (n: number) => { const r = Math.round(n * 10) / 10; return Number.isInteger(r) ? String(r) : r.toFixed(1); };

export interface Slider extends FixSlider { key: Exclude<HotelKey, 'kind' | 'rooms'>; spoken: (n: number) => string }
/** How each of the hotel's own sliders reads; their ranges come from the industry contract (engine/data/industries/hotel.ts). */
const SHOWN: Record<string, Pick<Slider, 'show' | 'spoken'>> = {
  occupancyPct: { show: (n) => `${n}%`, spoken: (n) => `${n} percent of the rooms sold on an average night` },
  adr: { show: (n) => `₹${inr(n)}`, spoken: (n) => `${n} rupees per room a night` },
  fbPct: { show: (n) => `${n}%`, spoken: (n) => `${n} percent of the room sales` },
  staffRoom: { show: (n) => `₹${inr(n)}`, spoken: (n) => `${n} rupees per room per month` },
};
/** The four in the order the money runs (the rooms sold, their tariff, the restaurant, the staff), then the loan. Both
 * buildings share them (the contract's kinds). */
export const HOTEL_SLIDERS: Slider[] = [
  ...HOTEL.sectorDrivers.map((d) => ({ key: d.key as Slider['key'], label: d.label, min: d.min, max: d.max, step: d.step, ...SHOWN[d.key], ...fixPartOf(d) })),
  ...LOAN_SLIDERS.map((x) => ({ ...x })),
];
export const PREMISES_LABEL: Record<Premises, string> = Object.fromEntries(HOTEL.kinds!.map((k) => [k.key, k.label])) as Record<Premises, string>;

/** A switch of building: that building's starting figures and its own years to repay (owned 10, leased 7); the rooms, the
 * hotel's four figures, the margin and the rate stay as the reader set them. */
export const switchKind = (v: HotelInputs, kind: Premises): HotelInputs => ({ ...v, kind, years: hotelStart(kind).years });

export interface HotelView extends CaseView {
  /** The figure under each control that it moves. */
  under: Partial<Record<HotelKey, string>>;
  /** The changes from the starting figures, for the page's address and the report's link. */
  query: string;
}

/** The figures that differ from the page's opening ones, by name: the building, then each figure against that building's start. */
export function changesOf(v: HotelInputs): Partial<HotelInputs> {
  const s = hotelStart(v.kind), keys: HotelKey[] = ['rooms', ...HOTEL_SLIDERS.map((x) => x.key)];
  return { ...(v.kind !== HOTEL_START.kind ? { kind: v.kind } : {}), ...Object.fromEntries(keys.filter((k) => v[k] !== s[k]).map((k) => [k, v[k]])) };
}
export const queryOf = (v: HotelInputs) => new URLSearchParams(Object.entries(changesOf(v)).map(([k, n]) => [k, String(n)])).toString();

/** The hotel as the reader has set it, worked by the engine; a reason only when the engine cannot work it. */
export function hotelView(v: HotelInputs, today: Date): HotelView | { reason: string } {
  const c = caseView(hotelCase(v), today);
  if ('reason' in c) return c;
  const n = nightOf(v), nights = roomNightsOf(v), staff = staffOf(v);
  const under: Partial<Record<HotelKey, string>> = {
    rooms: `${staffWords(staff)}; about ${inr(areaOf(v.rooms))} sq ft`,
    occupancyPct: `${inr(Math.round(nights.year))} room nights per year, ${inr(Math.round(nights.first))} in the first year`,
    adr: `Annual room sales: ${rs(nights.roomSales)}`,
    fbPct: n.fb > 0 ? `The restaurant adds ${rs(n.fb)} to each room night` : 'No restaurant sales. The kitchen’s cost is still in the project cost.',
    staffRoom: `Total staff cost: ${rs(staff.month)} per month`,
  };
  return { ...c, under: { ...under, marginPct: c.own }, query: queryOf(v) };
}

/** One row of the table by rooms: the same hotel owned and leased, at the starting figures of each. */
export interface RoomRow { rooms: number; ownedCost: string; leasedCost: string; ownedLowest: string; leasedLowest: string; fit: string }
export function roomRows(today: Date): RoomRow[] {
  return ROOM_SIZES.map((rooms) => {
    const [o, l] = PREMISES.map((kind) => {
      const out = hotelView({ ...hotelStart(kind), rooms }, today);
      if ('reason' in out) throw new Error(`The ${kind} hotel of ${rooms} rooms could not be worked out: ${out.reason}`);
      return out;
    });
    return { rooms, ownedCost: o.cost, leasedCost: l.cost, ownedLowest: o.lowest?.dscr ?? 'Not counted', leasedLowest: l.lowest?.dscr ?? 'Not counted',
      fit: o.fit === l.fit ? o.fit : `Owned: ${o.fit}; leased: ${l.fit}` };
  });
}

/** A link's changes back into the hotel's figures: a known building, rooms among the sizes, each figure in its range. */
export function hotelChangeOf(search: string): Partial<HotelInputs> {
  const q = new URLSearchParams(search), out: Partial<HotelInputs> = {}, num = (k: string) => { const raw = q.get(k); return raw === null ? NaN : Number(raw); };
  const kind = q.get('kind') as Premises | null;
  if (kind && PREMISES.includes(kind)) out.kind = kind;
  const n = num('rooms');
  if (ROOM_SIZES.includes(n)) out.rooms = n;
  HOTEL_SLIDERS.forEach((s) => { const x = num(s.key); if (Number.isFinite(x) && x >= s.min && x <= s.max) out[s.key] = x; });
  return out;
}

/**
 * The season chart: each month's occupancy in the first year (its share of the settled nights) or a settled one, against
 * the occupancy where a month pays its share of the running costs and where it pays the instalment too; and the cash the
 * lean months need. All the engine's (`monthsOf`, `breakEvenOf`, `leanBufferOf`).
 */
export interface SeasonMonth { month: string; occupancyPct: number; cash: number; short: boolean }
export interface Season {
  rooms: number; kind: Premises; first: boolean; months: SeasonMonth[]; running?: number; withLoan?: number; top: number;
  peak: SeasonMonth; lean: SeasonMonth; need: number; from?: string; to?: string; short: number;
}
export function seasonOf(v: HotelInputs, first: boolean): Season {
  const ms = monthsOf(v, first ? HOTEL_FACTS.firstYearPct / 100 : 1), b = breakEvenOf(v), lean = leanBufferOf(ms);
  const months = ms.map((m) => ({ month: m.month, occupancyPct: m.occupancyPct, cash: m.cash, short: m.cash < 0 }));
  const peak = months.reduce((a, m) => (m.occupancyPct > a.occupancyPct ? m : a)), low = months.reduce((a, m) => (m.occupancyPct < a.occupancyPct ? m : a));
  return { rooms: v.rooms, kind: v.kind, first, months, running: b?.running, withLoan: b?.withLoan, top: 100, peak, lean: low, need: lean.need, from: lean.from, to: lean.to, short: lean.short };
}
export const pctWords = (n: number) => `${one(n)}%`;
