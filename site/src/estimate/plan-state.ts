/**
 * The planning estimate's answers as the page keeps them (UXR7): the state, the six questions' choices, the engine's input
 * and what is still needed, and every change the page makes. Only the rules (engine/architect-rules.ts), never the library
 * or the working, so the page can ask its questions while plan-model.ts, the estimate in words, loads after them
 * (plan-work.ts). plan-model.ts re-exports all of it. Pure, no DOM.
 */
import { ALL_ANSWERED, questionsLeft } from '../verdict';
import {
  BATHS, BHKS, CITIES, EXTRAS, FLOORS, FLOORS_ADDED, LEVELS, PLOT_SIDE, R, ROOM_SIDE, STEEL, SIZE_WORDS, bathsOf, bedroomsOf, WORK_KINDS, WORKERS, SHED_LEAST_SQM, SHED_MOST_SQM, levelName, PARTS, HOLDS, BLOCK_OWN, architectNeeds, blockShows, builds, houseOf, leastBuiltSqm, lifted, steelBand, steelFor, wordName, extentsOf, extentSections,
} from '../../../engine/architect-rules';
import type { ArchitectInput, Bhk, ExtraKind, Holds, Level, Part, SizeWord, WorkKind } from '../../../engine/architect';
import { parseAmount } from '../../../engine/parse';
import { inr } from '../../../engine/util';
import { FT_PER_M, SQFT_PER_SQM } from '../../../engine/units';
import { senseOf } from '../../../engine/sense';
import type { SenseAt } from '../sense';
import type { ChoiceGroup, HouseRuleView, LineView, PlanPreview, PlotView } from './plan-model';
import { fitted } from './choices';
export type Home = 'flat' | 'house';
export type AreaUnit = 'sqft' | 'sqm';
/** What only the document needs, asked beside the download. */
export interface PlanFacts { owner: string; property: string; lender: string; preparedBy: string }
export interface PlanState {
  kind?: WorkKind; home?: Home;
  /** One part of a renovation on its own (D-UX-276): the kitchen, the bathrooms or the painting. */
  part?: Part;
  /** A new house's floors, asked instead of flat or house (A3). */
  floors?: number;
  city?: string;
  /** The carpet area as typed, or a new house's built-up area of all floors, in `unit`. */
  area: string; unit: AreaUnit; bhk?: Bhk;
  /** The package: the level chosen in question 6, or on the strip. */
  level?: Level;
  /** Against the package: sections switched on or off, a section's own level, a line's own item. */
  sections: Record<string, boolean>; sliders: Record<string, Level>; items: Record<string, string>;
  /** A brand chosen for a line, named in the documents. It does not change the rate: brands are priced by level (A4). */
  brands: Record<string, string>;
  /** The ceiling height in metres as typed; empty for the rule's. */
  height: string;
  /** A room's own size by its id, its two sides as typed in the page's unit: feet for sq ft, metres for sq m (E3). */
  rooms: Record<string, { l: string; b: string }>;
  /** A room's own level by its id (A4, A8). */
  roomLevels: Record<string, Level>;
  /** A room's size word by its id (R1); Medium is left out. */
  roomWords: Record<string, SizeWord>;
  /** The bathrooms in order (R2), each the id of the bedroom it is attached to or null for a common one; absent, the programme's. */
  baths?: (string | null)[];
  /** The balcony taken out (R2): false; absent, the programme's. */
  balcony?: boolean;
  /** The rooms added (R2b), in the buttons' order; absent, none. */
  extras?: ExtraKind[];
  /** A new house's plot, its two sides as typed in the page's unit; empty for the rule's plot round the outline (E5). */
  plot: { l: string; b: string };
  /** A new house: the city's sewer reaches the plot, so it takes the septic tank's place (E5). */
  sewer: boolean;
  /** A new house's lift, in or out, in Professional (UX-39.2); absent, the rule's by its floors. */
  lift?: boolean;
  /** A new house's steel in kg a sq ft as typed, in Professional (UX-39.2); empty or absent, the rule's. */
  steel?: string;
  /** A factory shed (EST9): its workers as typed; its width in metres as typed in Professional, empty for the rule's. */
  workers?: string; width?: string;
  /** A commercial building (EST10): its floors above the ground as typed, what it holds, and its basements as typed in Professional, empty for the rule's. */
  storeys?: string; holds?: Holds; basements?: string;
  /** A commercial building's own values in Professional, as typed (EST10b): its car spaces, the columns' spacing in metres, its
   * stairs, the outer walls' glass and the common areas as a percent; empty or absent, the rule's. Its plot is `plot`. */
  own?: Partial<Record<BlockOwnKey, string>>;
  /** The last change to the estimate, for What changed: its words, and the engine's input before and after it. */
  change?: Made;
  doc: PlanFacts;
}
export interface Made { what: string; before: ArchitectInput; after: ArchitectInput }

export const EMPTY_PLAN: PlanState = {
  area: '', unit: 'sqft', sections: {}, sliders: {}, items: {}, brands: {}, height: '', rooms: {}, roomLevels: {}, roomWords: {}, plot: { l: '', b: '' }, sewer: false,
  doc: { owner: '', property: '', lender: '', preparedBy: '' },
};

// ---- The six questions (A3) ----

export const WORK_CHOICES: { value: WorkKind; label: string; hint: string }[] = [
  { value: 'build', label: WORK_KINDS.build.label, hint: 'On your plot: the structure, the terrace and outside walls, and every finish inside' },
  { value: 'extend', label: WORK_KINDS.extend.label, hint: 'One or two floors on your house: the structure, the stair and tank carried up, and every finish inside' },
  { value: 'renovate', label: WORK_KINDS.renovate.label, hint: 'Floors, walls, bathrooms, kitchen, doors, wiring and plumbing renewed' },
  { value: 'interiors', label: WORK_KINDS.interiors.label, hint: 'Wardrobes, kitchen, ceilings, lights, paint and appliances in a finished home' },
  { value: 'factory', label: WORK_KINDS.factory.label, hint: 'On your plot: footings, a steel frame, roof and walls, the shop floor, lights, an office and toilets, water and the site' },
  { value: 'commercial', label: WORK_KINDS.commercial.label, hint: 'Shops, offices or both on your plot: the frame and basements, the outer walls, lifts, fire safety, toilets, water and the site' },
];
/** What a commercial building holds (EST10): the parking, the toilets and who comes set by it. */
export const HOLDS_CHOICES: { value: Holds; label: string; hint: string }[] = HOLDS.map((h) => ({
  value: h.id, label: h.label, hint: h.id === 'shops' ? 'Shops on every floor' : h.id === 'offices' ? 'Offices on every floor' : 'Shops on the ground floor, offices above',
}));
/** The parts a renovation can be asked for on its own, under the first question (D-UX-276). */
export const PART_CHOICES: { value: Part; label: string }[] = PARTS.map((x) => ({ value: x.id, label: x.label }));
export const HOME_CHOICES: { value: Home; label: string; hint?: string }[] = [
  { value: 'flat', label: 'Flat' },
  { value: 'house', label: 'House', hint: 'The rooms inside, worked out as for a flat' },
];
export const FLOOR_CHOICES = FLOORS.map((f) => ({ value: String(f.n), label: f.label, hint: f.n === 1 ? 'One storey' : `${f.n} storeys${lifted(f.n) ? ', with a lift' : ''}` }));
/** An extension's floors (E5b), asked in the same place. */
export { builds };
export const ADDED_CHOICES = FLOORS_ADDED.map((f) => ({ value: String(f.n), label: f.label, hint: 'On top of the house' }));
/** The second question for a kind that builds floors: its words and choices. */
export const floorsQuestion = (kind?: WorkKind) => (kind === 'extend' ? { legend: 'How many floors are you adding?', options: ADDED_CHOICES } : { legend: 'How many floors?', options: FLOOR_CHOICES });
export const OTHER_CITY = 'other';
export const CITY_CHOICES = [...CITIES.map((c) => ({ value: c.id, label: c.name })), { value: OTHER_CITY, label: 'Another place (the six cities’ average)' }];
export const BHK_CHOICES = BHKS.map((b) => ({ value: b.id, label: b.id === '5' ? '5+ BHK' : b.label }));
export const LEVEL_CHOICES = LEVELS.map((l) => ({ value: String(l.n), label: l.name, hint: l.means }));
export const LEVEL_NAMES = LEVELS.map((l) => l.name);
/** The levels as a shed reads them (EST9b): a home's words never under a factory. */
export const levelChoices = (kind?: string) => kind === 'factory' ? LEVELS.map((l) => ({ value: String(l.n), label: l.shedName ?? l.name, hint: l.shed ?? l.means })) : LEVEL_CHOICES;

/** A number as typed: 850 or 1,150.5; null when not understood, undefined when empty. */
/**
 * The largest measure taken, in the unit typed (FLOW2, found by the journeys: 99,99,99,99,999 sq ft hung the page, the
 * plan laying out some hundred million windows). Not a rule about homes or a rate: a bound far past any home, so that a
 * slip of the keys is asked again and the page never hangs.
 */
export const MOST = 1_000_000;
export const AREA_BIG = 'That is far larger than a home. Check the area.';
/** The same, for a factory shed or a building (EST9b). */
export const areaBig = (kind?: string) => kind === 'factory' ? 'That is far larger than any shed. Check the area.' : kind === 'commercial' ? 'That is far larger than any building. Check the area.' : AREA_BIG;
/** A shed's bound sits above the engine's own (`SHED_MOST_SQM` in sq ft), so the engine's words on the largest shed show (EST9c). */
export const mostFor = (kind?: string) => kind === 'factory' ? 10 * MOST : MOST;
export const tooBig = (t: string, most = MOST) => { const n = parseAmount(t.replace(/\s*(sq\.?\s*ft|sq\.?\s*m|sqft|sqm|ft|feet|m)\s*$/i, ''), false); return n !== undefined && n > most; };
export function plainOf(t: string, most = MOST): number | null | undefined {
  if (!t.trim()) return undefined;
  if (tooBig(t, most)) return null;
  const n = parseAmount(t.replace(/\s*(sq\.?\s*ft|sq\.?\s*m|sqft|sqm|ft|feet|m)\s*$/i, ''), false);
  return n === undefined || !(n > 0) ? null : n;
}

/** A ceiling height as typed, in metres, when it is one the engine takes (2 to 6 m); null when typed but not such a height. */
export function heightOf(t: string): number | null | undefined {
  const h = plainOf(t);
  return h === undefined ? undefined : h !== null && h >= 2 && h <= 6 ? h : null;
}

/** Steel as typed, in kg a sq ft, when it is one the engine takes (1 to 10); null when typed but not such a figure. */
export function steelOf(t: string | undefined): number | null | undefined {
  const n = plainOf(t ?? '');
  return n === undefined ? undefined : n !== null && n >= STEEL.min && n <= STEEL.max ? n : null;
}

/** Metres in one of the page's length units. */
const METRES: Record<AreaUnit, number> = { sqft: 0.3048, sqm: 1 };
/** The length unit that goes with the area's: ft with sq ft, m with sq m. */
export const sideUnit = (u: AreaUnit) => (u === 'sqm' ? 'm' : 'ft');
/** The sides a room can take, in the page's unit, for the field's message: 1 to 98 ft, or 0.3 to 30 m. */
export const sideRange = (u: AreaUnit) => (u === 'sqm' ? [ROOM_SIDE.min, ROOM_SIDE.max] : [Math.ceil(ROOM_SIDE.min / 0.3048), Math.floor(ROOM_SIDE.max / 0.3048)]);

/** A room's side as typed, in metres, when it is one the engine takes; null when typed but not such a side. */
export function sideOf(t: string, u: AreaUnit): number | null | undefined {
  const n = plainOf(t);
  if (typeof n !== 'number') return n;
  const m = n * METRES[u];
  return m >= ROOM_SIDE.min - 1e-9 && m <= ROOM_SIDE.max + 1e-9 ? m : null;
}
/** The sides a plot can take, in the page's unit, for the field's message: 10 to 984 ft, or 3 to 300 m. */
export const plotRange = (u: AreaUnit) => (u === 'sqm' ? [PLOT_SIDE.min, PLOT_SIDE.max] : [Math.ceil(PLOT_SIDE.min / 0.3048), Math.floor(PLOT_SIDE.max / 0.3048)]);
/** A plot's side as typed, in metres, when it is one the engine takes; null when typed but not such a side. */
export function plotSideOf(t: string, u: AreaUnit): number | null | undefined {
  const n = plainOf(t);
  if (typeof n !== 'number') return n;
  const m = n * METRES[u];
  return m >= PLOT_SIDE.min - 1e-9 && m <= PLOT_SIDE.max + 1e-9 ? m : null;
}
/** The plot in metres, when both sides are typed and understood. */
function plotOf(s: PlanState): { l: number; b: number } | undefined {
  const l = plotSideOf(s.plot.l, s.unit), b = plotSideOf(s.plot.b, s.unit);
  return typeof l === 'number' && typeof b === 'number' ? { l, b } : undefined;
}
/**
 * A plot's side read as it is typed (EDGE2, UX-49.2): narrower than the least the engine takes (a stair well and its
 * walls), or past the most, said at the box with the range, before the box is left. Never clamped.
 */
export function plotSense(u: AreaUnit): SenseAt {
  const [lo, hi] = plotRange(u), unit = sideUnit(u);
  return (t) => {
    const n = plainOf(t);
    if (typeof n !== 'number') return undefined;
    const m = n * METRES[u];
    if (m <= 0) return { level: 'wrong', text: `A side is more than 0. Type at least ${lo} ${unit}.` };
    if (m < PLOT_SIDE.min - 1e-9) return { level: 'wrong', text: `Narrower than a stair and its walls. Type at least ${lo} ${unit}${u === 'sqm' ? '' : `, or switch to sq m if you meant ${qtyText(n)} m`}.` };
    if (m > PLOT_SIDE.max + 1e-9) return { level: 'wrong', text: `Past ${qtyText(hi)} ${unit} a side. Check the figure${u === 'sqm' ? '' : `; if it is in inches, ${qtyText(n / 12)} ft`}.` };
    return undefined;
  };
}
/**
 * The area box read as it is typed (EDGE2, UX-49.2). A house too small for its floors, the engine's own test, is said
 * with the least that fits; then the usual sense of a home's area in sq ft (a slip of sq m, a figure past any home).
 * A shed and a block take larger floors, so only the first applies to them.
 */
export function areaSense(s: PlanState): SenseAt {
  const i = builds(s.kind) && s.floors ? inputOf(s) : undefined, ft = s.unit !== 'sqm', unit = ft ? 'sq ft' : 'sq m';
  const lst = i && s.floors ? leastBuiltSqm(s.floors, i.heightM ?? R.height.m, s.kind === 'extend', { lift: i.lift, steel: i.steel }) : undefined;
  const at = lst === undefined ? undefined : Math.ceil(ft ? lst * SQFT_PER_SQM : lst), home = s.kind !== 'factory' && s.kind !== 'commercial';
  return (t) => {
    const n = plainOf(t, mostFor(s.kind));
    if (typeof n === 'number' && n > 0 && at !== undefined && n < at) {
      const f = s.floors as number;
      return { level: 'wrong', text: `Too small for ${f} floor${f > 1 ? 's' : ''}: the outer walls and stairs would take more than half. Type at least ${qtyText(at)} ${unit}, or choose fewer floors.` };
    }
    if (typeof n === 'number' && n <= 0) return { level: 'wrong', text: `An area is more than 0. Type it in ${unit}, like ${ft ? '850' : '80'}.` };
    return home && ft ? senseOf('sqft', t) : undefined;
  };
}
/** The rooms' own sizes in metres: only those with both sides typed and understood. */
function roomSizes(s: PlanState): Record<string, { l: number; b: number }> {
  const out: Record<string, { l: number; b: number }> = {};
  for (const [id, x] of Object.entries(s.rooms)) {
    const l = sideOf(x.l, s.unit), b = sideOf(x.b, s.unit);
    if (typeof l === 'number' && typeof b === 'number') out[id] = { l, b };
  }
  return out;
}

/**
 * The engine's input from the answers. A height or a room's size not understood is not passed on: the rule's, or the
 * planned size, stays until it is typed again. What the early choices rule out is not passed on either (FLOW1, `fitted`).
 */
export function inputOf(state: PlanState): ArchitectInput {
  const s = fitted(state);
  const factory = s.kind === 'factory', block = s.kind === 'commercial', area = areaOf(s), h = factory ? eaveOf(s.height) : block ? storeyOf(s.height) : heightOf(s.height), steel = s.kind === 'build' ? steelOf(s.steel) : undefined, rooms = roomSizes(s), plot = s.kind === 'build' ? plotOf(s) : undefined, floors = builds(s.kind) && s.floors;
  return {
    kind: s.kind, ...(s.kind === 'renovate' && s.part ? { part: s.part } : {}), property: builds(s.kind) ? 'house' : s.home, ...(floors ? { floors } : {}),
    city: s.city, ...(typeof area === 'number' ? { area } : {}), areaUnit: s.unit, ...(factory || block ? {} : { bhk: s.bhk }), level: s.level,
    sections: s.sections, sliders: s.sliders, items: s.items, ...(typeof h === 'number' ? { heightM: h } : {}),
    ...(Object.keys(rooms).length ? { rooms } : {}), ...(Object.keys(s.roomLevels).length ? { roomLevels: s.roomLevels } : {}),
    ...(Object.keys(s.roomWords).length ? { roomWords: s.roomWords } : {}), ...(s.baths ? { baths: s.baths } : {}), ...(s.balcony === false ? { balcony: false } : {}),
    ...(s.extras?.length ? { extras: s.extras } : {}), ...(plot ? { plot } : {}), ...(s.kind === 'build' && s.sewer ? { sewer: true } : {}),
    ...(s.kind === 'build' && s.lift !== undefined ? { lift: s.lift } : {}), ...(typeof steel === 'number' ? { steel } : {}),
    ...(factory ? shedInput(s) : {}), ...(block ? blockInput(s) : {}),
  };
}

/** What is still needed, in the order asked. A new house's floors come from the engine; the others ask flat or house. */
export function planNeeds(s: PlanState): string[] {
  const needs = architectNeeds(inputOf(s));
  if (!s.home && !builds(s.kind) && s.kind !== 'factory' && s.kind !== 'commercial') needs.splice(s.kind ? 0 : 1, 0, 'Flat or house');
  // A building's basements are asked like its floors (UX-48.2): each is a whole floor dug below, never taken from the parking unasked.
  if (s.kind === 'commercial' && typeof basementsOf(s.basements) !== 'number') {
    const at = needs.indexOf('Which level');
    needs.splice(at < 0 ? needs.length : at, 0, basementsOf(s.basements) === null ? `Basements from 0 to ${R.commercial.basement.max}, a whole number` : 'How many basements');
  }
  return needs;
}
/** The area question's words, by the kind (A3). */
export const areaLabel = (kind?: WorkKind) => (kind === 'factory' ? 'Floor area of the shed' : kind === 'commercial' ? 'Built-up area of all floors above the ground' :kind === 'extend' ? 'Built-up area being added' : kind === 'build' ? 'Built-up area of all floors' : 'Carpet area, the floor inside the walls');

/** A quantity to two places, without trailing zeros: 12.5, 40. */
export const qtyText = (n: number) => inr(n, 2).replace(/\.?0+$/, '');

// ---- Changes, as the page makes them ----

export const same = (a: ArchitectInput, b: ArchitectInput) => JSON.stringify(a) === JSON.stringify(b);
/** The state after a change to the estimate, the change noted for What changed; one that leaves the input as it was keeps the last. */
function noted(s: PlanState, next: PlanState, what: string): PlanState {
  const before = inputOf(s), after = inputOf(next);
  return { ...next, change: same(before, after) ? s.change : { what, before, after } };
}
const sectionName = (id: string) => R.sections.find((x) => x.id === id)?.name ?? id;

/** A new kind: its own sections on (D-UX-19); the sliders and items stay. A whole kind leaves a part, and the height and
 *  the lift, which mean another thing in each kind (a room's ceiling, a shed's eaves, a floor to floor; a house's lift, a building's). */
export const withKind = (s: PlanState, kind: WorkKind): PlanState => ({ ...s, kind, part: undefined, sections: {}, ...(kind !== s.kind ? { height: EMPTY_PLAN.height, lift: undefined } : {}), ...(kind === 'extend' && (s.floors ?? 0) > FLOORS_ADDED.length ? { floors: undefined } : {}) });
/** One part on its own (D-UX-276): a renovation, with the part's own sections on. */
export const withPart = (s: PlanState, part: Part): PlanState => ({ ...s, kind: 'renovate', part, sections: {} });
/** A new package, from question 6 or the strip: every section and room at that level again. */
export const withLevel = (s: PlanState, level: Level): PlanState =>
  noted(s, { ...s, level, sliders: {}, items: {}, brands: {}, roomLevels: {} }, `Every section to ${levelName(level, s.kind)}`);
/** How much work (ledger UX-26.2): a tier switches the sections as it says; the level, the rooms and the items stay. */
export function withExtent(s: PlanState, id: string): PlanState {
  const kind = s.kind as WorkKind, tier = extentsOf(kind, s.part).find((t) => t.id === id);
  if (!tier) return s;
  return noted(s, { ...s, sections: extentSections(kind, tier, builds(kind) ? s.floors ?? null : null, inputOf(s)) }, tier.name);
}
/** A section's slider moved: its lines all follow it, so the items chosen in it are set aside (A4). */
export function withSlider(s: PlanState, section: string, level: Level, keysIn: string[]): PlanState {
  const items = { ...s.items }, brands = { ...s.brands };
  for (const k of keysIn) { delete items[k]; delete brands[k]; }
  const sliders = { ...s.sliders };
  if (level === s.level) delete sliders[section]; else sliders[section] = level;
  return noted(s, { ...s, sliders, items, brands }, `${sectionName(section)} to ${levelName(level, s.kind)}`);
}
export const withSection = (s: PlanState, section: string, on: boolean): PlanState =>
  noted(s, { ...s, sections: { ...s.sections, [section]: on } }, `${sectionName(section)} switched ${on ? 'on' : 'off'}`);
/** A line's own item (null: back to the level's), and a brand of it or none; `what` names the change for What changed. */
export function withItem(s: PlanState, key: string, entry: string | null, brand?: string, what = 'An item of your own'): PlanState {
  const items = { ...s.items }, brands = { ...s.brands };
  if (entry === null) delete items[key]; else items[key] = entry;
  if (brand) brands[key] = brand; else delete brands[key];
  return noted(s, { ...s, items, brands }, what);
}
/** A new unit for the area: the rooms' sides typed so far are turned into it. */
export function withUnit(s: PlanState, unit: AreaUnit): PlanState {
  if (unit === s.unit) return s;
  const turn = (t: string) => { const n = plainOf(t); return typeof n === 'number' ? qtyText((n * METRES[s.unit]) / METRES[unit]) : t; };
  const rooms = Object.fromEntries(Object.entries(s.rooms).map(([id, x]) => [id, { l: turn(x.l), b: turn(x.b) }]));
  return { ...s, unit, rooms, plot: { l: turn(s.plot.l), b: turn(s.plot.b) } };
}
/** A side of a new house's plot as typed; both sides empty: back to the rule's plot round the outline (E5). */
export function withPlotSide(s: PlanState, side: 'l' | 'b', text: string): PlanState {
  const plot = { ...s.plot, [side]: text };
  return noted(s, { ...s, plot }, plot.l.trim() || plot.b.trim() ? `The plot to ${plot.l.trim()} × ${plot.b.trim()} ${sideUnit(s.unit)}` : 'The plot back to the planned one');
}
export const withPlotReset = (s: PlanState): PlanState => noted(s, { ...s, plot: { l: '', b: '' } }, 'The plot back to the planned one');
/** Whether the city's sewer reaches a new house's plot: then a sewer connection takes the septic tank's place. */
export const withSewer = (s: PlanState, on: boolean): PlanState =>
  noted(s, { ...s, sewer: on }, on ? 'The sewer in place of a septic tank' : 'A septic tank in place of the sewer');
/** A new house's floors, or an extension's, noted so What changed says what moved with them (UX-39.3). */
export const withFloors = (s: PlanState, floors: number): PlanState =>
  noted(s, { ...s, floors }, floorsQuestion(s.kind).options.find((o) => o.value === String(floors))?.label ?? `${floors} floors`);
/** A new house's lift in or out (UX-39.2); undefined puts the rule's back. */
export const withLift = (s: PlanState, on: boolean | undefined): PlanState =>
  noted(s, { ...s, lift: on }, on === undefined ? 'The lift back to the rule' : s.kind === 'commercial' ? (on ? 'Lifts in' : 'No lifts') : on ? 'A lift in' : 'No lift');
/** A new house's steel a sq ft as typed (UX-39.2); empty puts the rule's back. */
export const withSteel = (s: PlanState, text: string): PlanState =>
  noted(s, { ...s, steel: text }, text.trim() ? `Steel to ${text.trim()} kg a sq ft` : 'The steel back to the rule');
/** The ceiling height as typed; empty puts the rule's back. */
export const withHeight = (s: PlanState, text: string): PlanState => {
  const what = s.kind === 'factory' ? 'The height to the eaves' : s.kind === 'commercial' ? 'The floor-to-floor height' : 'The ceiling';
  return noted(s, { ...s, height: text }, text.trim() ? `${what} to ${text.trim()} m` : `${what} back to the rule`);
};
/** A factory shed's workers as typed (EST9). */
export const withWorkers = (s: PlanState, text: string): PlanState => noted(s, { ...s, workers: text }, `Workers to ${text.trim()}`);
/** A factory shed's width in metres as typed (EST9); empty puts the rule's back. */
export const withWidth = (s: PlanState, text: string): PlanState =>
  noted(s, { ...s, width: text }, text.trim() ? `The shed's width to ${text.trim()} m` : 'The shed’s width back to the rule');
/** The height to the eaves the rule takes, in metres (EST9). */
export const RULE_EAVE = R.factory.eave.m;
const shedSqm = (s: PlanState) => { const a = areaOf(s); return typeof a === 'number' ? (s.unit === 'sqm' ? a : a * 0.3048 * 0.3048) : NaN; };
/** A shed's height to the eaves as typed, when the engine takes it (4 to 15 m); null when typed but not such a height. */
export function eaveOf(t: string): number | null | undefined {
  const n = plainOf(t), E = R.factory.eave;
  return typeof n !== 'number' ? n : n >= E.min && n <= E.max ? n : null;
}
/** A shed's width as typed, in metres, when it fits its floor (6 m up to the floor over 6 m); null when typed but not such a width. */
export function shedWidthOf(s: PlanState): number | null | undefined {
  const n = plainOf(s.width ?? ''), least = R.factory.plan.minW;
  return typeof n !== 'number' ? n : n >= least && !(n > shedSqm(s) / least + 1e-9) ? n : null;
}
/** The area as typed, held to its kind's bound. */
export const areaOf = (s: Pick<PlanState, 'area' | 'kind'>) => plainOf(s.area, mostFor(s.kind));
/** The workers as typed, any figure, so the engine names one it cannot take. */
function shedInput(s: PlanState): Pick<ArchitectInput, 'workers' | 'widthM'> {
  const w = plainOf(s.workers ?? ''), wd = shedWidthOf(s);
  return { ...(typeof w === 'number' ? { workers: w } : {}), ...(typeof wd === 'number' ? { widthM: wd } : {}) };
}
/** What a shed's box says where it is typed when its figure will not do, with what to type (EST9; Rahul's repeat 1). */
export function shedSaid(s: PlanState): { area?: string; workers?: string; height?: string; width?: string } {
  const sqm = shedSqm(s), w = plainOf(s.workers ?? ''), F = R.factory, out: { area?: string; workers?: string; height?: string; width?: string } = {};
  if (sqm > 0 && sqm < SHED_LEAST_SQM - 1e-9) out.area = `A shed floor of at least ${SHED_LEAST_SQM} sq m (${Math.ceil(SHED_LEAST_SQM / 0.3048 / 0.3048)} sq ft).`;
  else if (sqm > SHED_MOST_SQM + 1e-9) out.area = `A shed floor of at most ${inr(SHED_MOST_SQM)} sq m (${inr(Math.floor(SHED_MOST_SQM / 0.3048 / 0.3048))} sq ft): a larger works, a shed at a time.`;
  if (w === null || (typeof w === 'number' && !(Number.isInteger(w) && w >= WORKERS.min && w <= WORKERS.max))) out.workers = `Type a whole number of workers from ${WORKERS.min} to ${inr(WORKERS.max)}, like 60.`;
  if (eaveOf(s.height) === null) out.height = `Type a height from ${F.eave.min} to ${F.eave.max} metres, like 7. Until then the estimate uses ${RULE_EAVE} m.`;
  if (shedWidthOf(s) === null) out.width = `Type a width from ${F.plan.minW}${sqm > 0 ? ` to ${inr(Math.floor((sqm / F.plan.minW) * 100) / 100, 2)}` : ''} metres. Until then the shed is laid out twice as long as wide.`;
  return out;
}
/** A commercial building's floors above the ground as typed (EST10). */
export const withStoreys = (s: PlanState, text: string): PlanState => noted(s, { ...s, storeys: text }, `Floors to ${text.trim()}`);
/** What a commercial building holds (EST10). */
export const withHolds = (s: PlanState, holds: Holds): PlanState => noted(s, { ...s, holds }, `It holds ${HOLDS.find((h) => h.id === holds)?.label.toLowerCase() ?? holds}`);
/** A commercial building's basements as typed (EST10, UX-48.2): a question of its own, like the floors. */
export const withBasements = (s: PlanState, text: string): PlanState => noted(s, { ...s, basements: text }, `Basements to ${text.trim()}`);
/** The floor-to-floor height the rule takes, in metres (EST10). */
export const RULE_STOREY = R.commercial.storey.m;
/** A floor-to-floor height as typed, when the engine takes it (3 to 6 m); null when typed but not such a height. */
export function storeyOf(t: string): number | null | undefined {
  const n = plainOf(t), S = R.commercial.storey;
  return typeof n !== 'number' ? n : n >= S.min && n <= S.max ? n : null;
}
/** Basements as typed, a whole number from 0 to the rule's most; null when typed but not such a count. */
export function basementsOf(t: string | undefined): number | null | undefined {
  const x = (t ?? '').trim();
  if (!x) return undefined;
  return /^\d+$/.test(x) && Number(x) <= R.commercial.basement.max ? Number(x) : null;
}
/** The building's answers for the engine: the floors as typed, any figure, so the engine names one it cannot take. */
function blockInput(s: PlanState): Pick<ArchitectInput, 'floors' | 'holds' | 'basements' | 'lift' | 'cars' | 'bayM' | 'stairs' | 'glassShare' | 'commonsShare' | 'plot'> {
  const n = plainOf(s.storeys ?? ''), b = basementsOf(s.basements), o = (k: BlockOwnKey) => blockOwnOf(k, s.own?.[k]);
  const cars = o('cars'), bay = o('bay'), stairs = o('stairs'), glass = o('glass'), commons = o('commons'), plot = blockPlot(s);
  return {
    ...(typeof n === 'number' ? { floors: n } : {}), ...(s.holds ? { holds: s.holds } : {}), ...(typeof b === 'number' ? { basements: b } : {}), ...(s.lift !== undefined ? { lift: s.lift } : {}),
    ...(typeof cars === 'number' ? { cars } : {}), ...(typeof bay === 'number' ? { bayM: bay } : {}), ...(typeof stairs === 'number' ? { stairs } : {}),
    ...(typeof glass === 'number' ? { glassShare: glass } : {}), ...(typeof commons === 'number' ? { commonsShare: commons } : {}), ...(plot && !('short' in plot) ? { plot } : {}),
  };
}
/** A building's own values in Professional (EST10b): the car spaces, the columns' spacing, the stairs, the glass and the common areas. */
export type BlockOwnKey = 'cars' | 'bay' | 'stairs' | 'glass' | 'commons';
/** An own value as typed, when the engine takes it (the glass and the common areas typed as a percent, given as a share); null when typed but not such a value. */
export function blockOwnOf(k: BlockOwnKey, t: string | undefined): number | null | undefined {
  const x = (t ?? '').trim().replace(/\s*%$/, '').replace(/,/g, '');
  if (!x) return undefined;
  if (!/^\d+(\.\d+)?$/.test(x)) return null;
  const share = k === 'glass' || k === 'commons', n = share ? Number(x) / 100 : Number(x), b = BLOCK_OWN[k];
  return n >= b.min - 1e-9 && n <= b.max + 1e-9 && (k === 'cars' || k === 'stairs' ? Number.isInteger(n) : true) ? n : null;
}
/** A building's plot in metres when both sides are typed and understood, or the floor it is too small to hold (EST10b). */
function blockPlot(s: PlanState): { l: number; b: number } | { short: { l: number; w: number } } | undefined {
  const p = plotOf(s);
  if (!p) return undefined;
  const f = blockShows({ kind: 'commercial', area: areaOf(s) ?? undefined, areaUnit: s.unit, floors: plainOf(s.storeys ?? '') ?? undefined, holds: s.holds });
  return f && (Math.max(p.l, p.b) < f.l - 1e-9 || Math.min(p.l, p.b) < f.w - 1e-9) ? { short: { l: f.l, w: f.w } } : p;
}
/** A building's own value as typed (EST10b), named for What changed; empty puts the rule's back. */
export function withBlockOwn(s: PlanState, k: BlockOwnKey, text: string): PlanState {
  const own = { ...s.own, [k]: text }, name = { cars: 'The car spaces', bay: 'The columns\u2019 spacing', stairs: 'The stairs', glass: 'The glass', commons: 'The common areas' }[k];
  const unit = { cars: '', bay: ' m', stairs: '', glass: '%', commons: '%' }[k], x = text.trim().replace(/\s*%$/, '');
  if (!x) delete own[k];
  return noted(s, { ...s, own }, x ? `${name} to ${x}${unit}` : `${name} back to the rule`);
}
/** What a building's box says where it is typed when its figure will not do, with what to type (EST10; Rahul's repeat 1). */
export type BlockSaid = Partial<Record<'area' | 'floors' | 'height' | 'basements' | 'plot' | BlockOwnKey, string>>;
export function blockSaid(s: PlanState): BlockSaid {
  const C = R.commercial, n = plainOf(s.storeys ?? ''), out: BlockSaid = {};
  const nOk = typeof n === 'number' && Number.isInteger(n) && n >= C.floors.min && n <= C.floors.max, sqm = shedSqm(s);
  if ((s.storeys ?? '').trim() && !nOk) out.floors = `Type a whole number of floors from ${C.floors.min} to ${C.floors.max}, like 4.`;
  if (nOk && sqm > 0 && sqm / n < C.least.plate - 1e-9) {
    const least = C.least.plate * n;
    out.area = `A built-up area of at least ${s.unit === 'sqm' ? `${inr(least)} sq m` : `${inr(Math.ceil(least / 0.3048 / 0.3048))} sq ft`} for ${n} floors: ${C.least.plate} sq m a floor.`;
  }
  if (storeyOf(s.height) === null) out.height = `Type a height from ${C.storey.min} to ${C.storey.max} metres, like ${RULE_STOREY}. Until then the estimate uses ${RULE_STOREY} m.`;
  if (basementsOf(s.basements) === null) out.basements = `Type a whole number from 0 to ${C.basement.max}, like 1.`;
  // Professional's own values (EST10b): what to type, and what the estimate uses until then.
  const O = BLOCK_OWN, r = boxRules(s).block, bad = (k: BlockOwnKey) => blockOwnOf(k, s.own?.[k]) === null;
  if (bad('cars')) out.cars = `Type a whole number of car spaces up to ${inr(O.cars.max)}, like ${r?.ruleCars ?? 20}.${r ? ` Until then the estimate uses the bye-laws\u2019 ${r.ruleCars}.` : ''}`;
  if (bad('bay')) out.bay = `Type a spacing from ${O.bay.min} to ${O.bay.max} metres, like ${C.bay.m}. Until then the estimate uses ${C.bay.m} m.`;
  if (bad('stairs')) out.stairs = `Type a whole number from ${O.stairs.min} to ${O.stairs.max}, like 2.${r ? ` Until then the estimate uses ${r.stairs}.` : ''}`;
  if (bad('glass')) out.glass = `Type a share from ${Math.round(O.glass.min * 100)} to ${Math.round(O.glass.max * 100)}%, like ${Math.round(C.walls.glazed * 100)}. Until then the estimate uses ${Math.round(C.walls.glazed * 100)}%.`;
  if (bad('commons')) out.commons = `Type a share from ${Math.round(O.commons.min * 100)} to ${Math.round(O.commons.max * 100)}%, like ${Math.round(C.commons.share * 100)}. Until then the estimate uses ${Math.round(C.commons.share * 100)}%.`;
  const p = blockPlot(s), ft = s.unit !== 'sqm', side = (m: number) => qtyText(Math.ceil((ft ? m * FT_PER_M : m) * 100 - 1e-6) / 100), [lo, hi] = plotRange(s.unit), unit = sideUnit(s.unit);
  const any = !!(s.plot.l.trim() || s.plot.b.trim()), l = plotSideOf(s.plot.l, s.unit), b = plotSideOf(s.plot.b, s.unit);
  if (any && (l === null || b === null)) out.plot = `Type each side from ${lo} to ${hi} ${unit}. Until then the planned plot is used.`;
  else if (any && (l === undefined || b === undefined)) out.plot = 'One side is missing. Type both sides. Until then the planned plot is used.';
  else if (p && 'short' in p) out.plot = `A floor of the building is ${side(p.short.l)} × ${side(p.short.w)} ${unit}: type a plot at least that big. Until then the planned plot is used.`;
  return out;
}
/** The basements question's hint (UX-48.2): what the parking asks, once the area, floors and use are in, and what a basement is. */
export function basementsHint(s: PlanState): string {
  const b = boxRules(s).block, open = R.commercial.parking.openUpTo, each = 'Each one is a whole floor below the ground, dug, walled and waterproofed.';
  if (!b) return each;
  const cars = `Its ${b.cars} ${b.cars === 1 ? 'car' : 'cars'}`;
  return `${b.basements ? `${cars} need ${b.basements} ${b.basements === 1 ? 'basement' : 'basements'}, ${open} parked in the open.` : `${cars} can park in the open.`} ${each}`;
}

/**
 * The rules behind Professional's linked boxes, from the answers alone (UX-48.1): a new house's lift, steel and plot once its
 * floors (and, for the plot, its area) are in; a building's parking and lifts once its area, floors and use are. Here and
 * not in the finished view, so each box shows on the first pass as soon as its own facts are in.
 */
export interface BoxRules { house?: HouseRuleView; plot?: PlotView; block?: BlockRules }
/** A building's rules for its Professional boxes (EST10, EST10b): the basements, cars and lift by the rules alone; the bye-laws' cars, the
 * stairs the Code asks with the basements given, the grid, the glass and the common areas as typed in a box, and the planned plot. */
export interface BlockRules { basements: number; cars: number; lift: boolean; ruleCars: number; stairs: number; bay: string; glass: string; commons: string; plot: PlotView }
export function boxRules(s: PlanState): BoxRules {
  const out: BoxRules = {};
  if (s.kind === 'build' && s.floors) {
    const n = s.floors, band = steelBand(n), sqm = shedSqm(s);
    out.house = { steel: qtyText(steelFor(n)), band: `${qtyText(band.low)} to ${qtyText(band.high)}`, lift: lifted(n), liftWhy: `A lift from ${R.house.lift.from} floors; the bye-laws ask for one from ${R.house.lift.atM} m.` };
    if (sqm > 0) out.plot = plotView(s, sqm, n);
  }
  if (s.kind === 'commercial') {
    const i = inputOf(s), b = blockShows({ ...i, basements: undefined, lift: undefined }), f = blockShows({ ...i, stairs: undefined, plot: undefined });
    if (b && f) {
      const C = R.commercial, ft = s.unit !== 'sqm', side = (m: number) => qtyText(ft ? m * FT_PER_M : m);
      out.block = {
        basements: b.basements, cars: b.cars, lift: b.lift, ruleCars: f.ruleCars, stairs: f.ruleStairs, bay: qtyText(C.bay.m), glass: qtyText(C.walls.glazed * 100), commons: qtyText(C.commons.share * 100),
        plot: { l: s.plot.l, b: s.plot.b, planned: { l: side(f.planned.l), b: side(f.planned.b) }, own: !!i.plot },
      };
    }
  }
  return out;
}
/** A new house's plot for its fields (E5): the sides as typed, the planned ones round the house's outline, in the page's unit. */
function plotView(s: PlanState, sqm: number, floors: number): PlotView {
  const h = houseOf(sqm, floors, R.height.m), ft = s.unit !== 'sqm', side = (m: number) => qtyText(ft ? m * FT_PER_M : m), m = R.house.plot, unit = sideUnit(s.unit);
  const [lo, hi] = plotRange(s.unit), l = plotSideOf(s.plot.l, s.unit), b = plotSideOf(s.plot.b, s.unit), any = !!(s.plot.l.trim() || s.plot.b.trim());
  const bad = !any ? undefined : l === null || b === null ? `Out of range. Type each side from ${lo} to ${hi} ${unit}.` : l === undefined || b === undefined ? 'One side is missing. Type both sides.' : undefined;
  return { l: s.plot.l, b: s.plot.b, planned: { l: side(h.l + m.front + m.rear), b: side(h.b + 2 * m.side) }, own: !!plotOf(s), ...(bad ? { bad } : {}) };
}
/** A linked field's one-tap fix (UX-39.3): the answers the engine's misfit names, put in. */
export function withTake(s: PlanState, take: { lift?: boolean; steel?: number; heightM?: number; floors?: number; plot?: undefined }): PlanState {
  if (take.lift !== undefined) return withLift(s, take.lift);
  if (take.steel !== undefined) return withSteel(s, qtyText(take.steel));
  if (take.heightM !== undefined) return withHeight(s, qtyText(take.heightM));
  if (take.floors !== undefined) return withFloors(s, take.floors);
  if ('plot' in take) return withPlotReset(s);
  return s;
}
/** A side of a room's own size as typed (`name` for What changed); both sides empty: back to the planned size. */
export function withRoomSide(s: PlanState, id: string, side: 'l' | 'b', text: string, name: string): PlanState {
  const x = { ...(s.rooms[id] ?? { l: '', b: '' }), [side]: text }, rooms = { ...s.rooms, [id]: x };
  if (!x.l.trim() && !x.b.trim()) delete rooms[id];
  return noted(s, { ...s, rooms }, rooms[id] ? `${name} to ${x.l.trim()} × ${x.b.trim()} ${sideUnit(s.unit)}` : `${name} back to its planned size`);
}
export function withRoomReset(s: PlanState, id: string, name: string): PlanState {
  const rooms = { ...s.rooms };
  delete rooms[id];
  return noted(s, { ...s, rooms }, `${name} back to its planned size`);
}
/**
 * A room's size word (R1): Medium is the plan's own, so it is left out. A word puts a typed size aside, the planned size
 * back at that word, and the other planned rooms share what is left.
 */
export function withRoomWord(s: PlanState, id: string, word: SizeWord, name: string): PlanState {
  const roomWords = { ...s.roomWords }, rooms = { ...s.rooms }, typed = !!rooms[id];
  if (word === 'medium') delete roomWords[id]; else roomWords[id] = word;
  delete rooms[id];
  return noted(s, { ...s, roomWords, rooms }, `${name} to ${wordName(word)}${typed ? ', in place of your size' : ''}`);
}
// ---- Rooms added and taken out (R2) ----

const BHK_ORDER: Bhk[] = ['1RK', '1', '2', '3', '4', '5'];
const bhkLabel = (bhk: Bhk) => BHK_CHOICES.find((b) => b.value === bhk)?.label ?? bhk;
/** The bathrooms as the estimate has them: the user's, or the programme's. */
const bathList = (s: PlanState): (string | null)[] => s.baths ?? (s.bhk ? bathsOf(s.bhk) : []);
/**
 * The state with every record kept by a room's id moved by `move` (an id to its new id, or null to drop it): the sizes,
 * words and levels by room, the items and brands by line (`<room>:<family>:<rule>`), and the bathrooms' bedrooms.
 */
function moveRooms(s: PlanState, move: (id: string) => string | null): PlanState {
  const byRoom = <T>(r: Record<string, T>) => Object.fromEntries(Object.entries(r).flatMap(([id, x]) => { const to = move(id); return to ? [[to, x]] : []; })) as Record<string, T>;
  const byLine = <T>(r: Record<string, T>) => Object.fromEntries(Object.entries(r).flatMap(([key, x]) => {
    const at = key.indexOf(':'), to = move(key.slice(0, at));
    return to ? [[`${to}${key.slice(at)}`, x]] : [];
  })) as Record<string, T>;
  return {
    ...s, rooms: byRoom(s.rooms), roomLevels: byRoom(s.roomLevels), roomWords: byRoom(s.roomWords), items: byLine(s.items), brands: byLine(s.brands),
    ...(s.baths ? { baths: s.baths.map((of) => (of === null ? null : move(of))) } : {}),
  };
}
/** Moves the rooms of a kind up past the one taken out: bedroom-3 to bedroom-2 when bedroom-2 goes, which is dropped. */
const without = (kind: 'bedroom' | 'bath', k: number) => (id: string): string | null => {
  const m = id.match(kind === 'bedroom' ? /^bedroom-(\d+)$/ : /^bath-(\d+)$/);
  if (!m) return id;
  const j = Number(m[1]);
  return j === k ? null : j > k ? `${kind}-${j - 1}` : id;
};

/** The bathrooms kept only when they differ from the programme's, as Medium is left out (R1): so a new count of bedrooms brings its own. */
function canon(s: PlanState): PlanState {
  if (!s.baths || !s.bhk || JSON.stringify(s.baths) !== JSON.stringify(bathsOf(s.bhk))) return s;
  const { baths: _, ...rest } = s;
  return rest;
}
/** A new count of bedrooms, from the question or the buttons: a bathroom of one's own attached to a bedroom now gone becomes common. */
export function withBhk(s: PlanState, bhk: Bhk): PlanState {
  const was = canon(s), beds = new Set(bedroomsOf(bhk));
  return canon({ ...was, bhk, ...(was.baths ? { baths: was.baths.map((of) => (of !== null && beds.has(of) ? of : null)) } : {}) });
}
/** + Bedroom (R2): the next count of bedrooms; the rooms are planned again for it. */
export function withBedroomAdded(s: PlanState): PlanState {
  const i = BHK_ORDER.indexOf(s.bhk as Bhk);
  if (i < 0 || i === BHK_ORDER.length - 1) return s;
  return noted(s, withBhk(s, BHK_ORDER[i + 1]), `A bedroom added, now ${bhkLabel(BHK_ORDER[i + 1])}`);
}
/** × on a bedroom (R2): one bedroom fewer, the later ones moving up with their own sizes, words, levels and items; a 1 BHK becomes a 1 RK. */
export function withBedroomTakenOut(s: PlanState, id: string, name: string): PlanState {
  const i = BHK_ORDER.indexOf(s.bhk as Bhk), k = Number(id.replace('bedroom-', ''));
  if (i <= 0 || !(k >= 1)) return s;
  return noted(s, withBhk(moveRooms(s, without('bedroom', k)), BHK_ORDER[i - 1]), `${name} taken out, now ${bhkLabel(BHK_ORDER[i - 1])}`);
}
/** + Bathroom (R2): a common bathroom more; the other rooms share what is left. */
export function withBathAdded(s: PlanState): PlanState {
  const baths = bathList(s);
  return baths.length >= BATHS.max ? s : noted(s, canon({ ...s, baths: [...baths, null] }), 'A bathroom added');
}
/** × on a bathroom (R2): the later ones move up with their own sizes, words, levels and items; one is always kept. */
export function withBathTakenOut(s: PlanState, id: string, name: string): PlanState {
  const baths = bathList(s), k = Number(id.replace('bath-', ''));
  if (baths.length <= BATHS.min || !(k >= 1 && k <= baths.length)) return s;
  return noted(s, canon({ ...moveRooms(s, without('bath', k)), baths: baths.filter((_, i) => i !== k - 1) }), `${name} taken out`);
}
/**
 * Attached bathroom on a bedroom (R2): on, the first common bathroom opens into the bedroom instead, or a new one is added
 * attached to it when none is common; off, its bathroom becomes common.
 */
export function withAttached(s: PlanState, bedroom: string, on: boolean, name: string): PlanState {
  const baths = [...bathList(s)], at = baths.indexOf(on ? null : bedroom);
  if (on === baths.includes(bedroom)) return s;
  if (!on) { baths[at] = null; return noted(s, canon({ ...s, baths }), `${name}'s bathroom made common`); }
  if (at < 0 && baths.length >= BATHS.max) return s;
  if (at >= 0) baths[at] = bedroom; else baths.push(bedroom);
  return noted(s, canon({ ...s, baths }), at >= 0 ? `${baths.length > 1 ? `Bathroom ${at + 1}` : 'The bathroom'} attached to ${name}` : `A bathroom added, attached to ${name}`);
}
/**
 * + Pooja room, + Study, + Utility or + Store room (R2b), or its × to take it out: the other rooms share the area again,
 * and what was kept by the room's id (its size, word, level and items) goes with it.
 */
export function withExtra(s: PlanState, kind: ExtraKind, on: boolean): PlanState {
  const now = s.extras ?? [], name = R.extras.find((x) => x.kind === kind)?.name ?? kind;
  if (on === now.includes(kind)) return s;
  const extras = on ? EXTRAS.filter((k) => k === kind || now.includes(k)) : now.filter((k) => k !== kind);
  const { extras: _, ...rest } = on ? s : moveRooms(s, (id) => (id === kind ? null : id));
  return noted(s, extras.length ? { ...rest, extras } : rest, on ? `${name} added` : `${name} taken out`);
}
/** × on the balcony, or + Balcony to put it back (R2). */
export function withBalcony(s: PlanState, on: boolean): PlanState {
  const { balcony: _, ...rest } = s;
  return noted(s, on ? rest : { ...s, balcony: false }, on ? 'The balcony put back' : 'The balcony taken out');
}

/** A room's own level, or null for the sections' levels again. */
export function withRoomLevel(s: PlanState, id: string, level: Level | null, name: string): PlanState {
  const roomLevels = { ...s.roomLevels };
  if (level === null) delete roomLevels[id]; else roomLevels[id] = level;
  return noted(s, { ...s, roomLevels }, level === null ? `${name} back to the sections' levels` : `${name} at ${LEVEL_NAMES[level - 1]}`);
}

/** A date as the page writes it: 31-10-2026. */
export { dmy } from '../dates';
import { dmy } from '../dates';

export const WORD_CHOICES: { value: SizeWord; label: string }[] = SIZE_WORDS.map((w) => ({ value: w.id, label: w.name }));

export function checkedLine(l: LineView): string {
  return l.checked ? `Verified at ${l.sources.length === 1 ? 'its page' : 'their pages'} on ${dmy(l.checked)}.` : 'Needs review: as reported, not confirmed.';
}

/** "All questions answered", or "2 questions left". */
export const statusText = (p: PlanPreview, more: string[] = []) =>
  p.blocked ? 'No figures' : p.needs.length + more.length ? questionsLeft(p.needs.length + more.length) : ALL_ANSWERED;

/** A drawer group's key in the page's record of the groups opened or closed by a tap. */
export const groupKey = (key: string, g: ChoiceGroup) => `${key}:${g.level ?? 'other'}`;

/** The ceiling height the estimate uses, for the assumption's field. */
export const RULE_HEIGHT = R.height.m;
