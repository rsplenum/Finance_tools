/**
 * The engine as the architect (D-UX-18). From six answers (the work, flat or house or the floors, city, area, bedrooms,
 * level) it plans the rooms, places the doors and windows, measures every surface by the IS 1200 rules, puts in what each
 * room needs at each level from the library, prices it for the city, and adds it up by section, by room and at all five
 * levels. For a new house it first draws the outline from the built-up area and the floors, takes the outer walls and the
 * stairs off it for the rooms, and adds the structure (rules of thumb a sq ft), the terrace, the outside walls, the stairs
 * with the cabin over the one to the terrace (D-UX-23), the outside works round the plot and the water, and splits the cost
 * into the stages a construction loan pays by (E5). A room can take the user's own size and its own level (E3): the size
 * replaces the planned one, and the level stands above the section's slider for every line in the room. A room's size word
 * (R1) moves it along its reported range, and the planned rooms share the area by those sizes. The bathrooms can be more or
 * fewer than the programme's, each common or attached to a bedroom, and the balcony can be taken out (R2). A level is a band
 * of choices (L1): a line can take the item its family names at that level or any other the library puts there, and the
 * package's range runs from the cheapest priced choice at the level in every line to the dearest.
 * Pure, no DOM. Every rule is in engine/data/architect.json with its source or reason, and every rate in
 * engine/data/library/ with its source. architect-check.ts works every figure a second way; nothing is returned unless
 * both agree.
 */
import {
  R, LEVELS, SECTIONS, WORK_KINDS, PARTS, partOf, CITIES, SIZE_WORDS, BHKS, FLOORS, FLOORS_ADDED, builds, ROOM_SIDE, EXTRAS, BATHS, PLOT_SIDE, cityFactor, wordOf, sizeAt, bedroomsOf, bathsOf, houseOf, leastBuiltSqm, architectNeeds, wordName, levelName,
  LEVEL_NAMES, WORD_AT, isNum, steelFor, liftOn, basementsOf, OWN_WALK, extentsOf, extentSections, blockOwn, type ExtentRule,
} from './architect-rules';
import { CFT_PER_CUM, choices, ENTRIES, FAMILIES, FT_PER_M, LIBRARY_DATE, LIBRARY_STATUS, ladder, per, price, SQFT_PER_SQM, type Entry, type Family, type ItemKind, type Unit } from './library';
import { inr, round2 as r2 } from './util';
import { shedOf, measureFactory, FAC_DIM, type Shed } from './factory';
import { blockOf, measureCommercial, COM_DIM, type Block, type CommercialRules } from './commercial';
import { architectCheck, checkRate, type ArchitectCheck } from './architect-check';
import type { Blocked, Needs } from './dscr';

// The rules the questions need, apart so the page can ask before the library loads (UXR7).
export { extentsOf, extentSections, HOLDS, blockBasics, blockOwn, BLOCK_OWN, type BlockOwn, type ExtentRule } from './architect-rules';
export {
  R, LEVELS, SECTIONS, WORK_KINDS, PARTS, partOf, CITIES, SIZE_WORDS, BHKS, FLOORS, FLOORS_ADDED, builds, ROOM_SIDE, EXTRAS, BATHS, PLOT_SIDE, cityFactor, wordOf, sizeAt, bedroomsOf, bathsOf, houseOf, leastBuiltSqm, architectNeeds, wordName, levelName,
} from './architect-rules';

export type WorkKind = 'build' | 'extend' | 'renovate' | 'interiors' | 'factory' | 'commercial';
/** What a commercial building holds (EST10): shops, offices, or shops below and offices above. */
export type Holds = 'shops' | 'offices' | 'both';
/** One part of the home renovated on its own (D-UX-276): its rooms, or every room's walls and ceilings. */
export type Part = 'kitchen' | 'bathrooms' | 'paint';
export type Bhk = '1RK' | '1' | '2' | '3' | '4' | '5';
export type Level = 1 | 2 | 3 | 4 | 5;
export type RoomKind = 'living' | 'bedroom' | 'kitchen' | 'bath' | 'passage' | 'balcony' | ExtraKind;
/** The rooms a home may add to its programme (R2b): one of each, planned in this order after the bathrooms. */
export type ExtraKind = 'pooja' | 'study' | 'utility' | 'store';
/** A room's size by a word (R1): where it sits on the room's reported range. */
export type SizeWord = 'compact' | 'medium' | 'above' | 'spacious';
export type OpeningType = 'main' | 'bedroom' | 'bath' | 'kitchen' | 'balcony' | 'window' | 'kitchenWindow' | 'ventilator' | 'pooja' | 'study' | 'utility' | 'store';

interface Sourced { src: string[]; why: string }
interface Valued extends Sourced { value: number }
export interface Slot { family: string; section: string; qty: string; kinds?: WorkKind[]; needs?: string; name?: string; maxLevel?: number }
/** A room of a programme, with its reported range of sizes in sq ft: its size word puts it along the range (R1). */
interface ProgrammeRoom { kind: RoomKind; name: string; range: [number, number]; master?: boolean; attached?: boolean }
/** A room a home may add (R2b): its kind, name and reported range in sq ft, with the range's source. */
interface ExtraRoom { kind: ExtraKind; name: string; range: [number, number]; src: string[]; why: string }
export interface Programme extends Sourced { rooms: ProgrammeRoom[]; balcony: number; typical: [number, number] | null }
type Size = { w: number; h: number; sill?: number } & Sourced;
export interface Rules {
  title: string; date: string; status: string;
  levels: { n: Level; name: string; owner: string; means: string; /** The level for a factory shed (EST9b), from the shed's own library. */ shed?: string; /** Its name for a shed (EST9c). */ shedName?: string }[];
  /** A section with `kinds` is shown only for those kinds of work. */
  /** A section with `floors` is a new house's of so many floors and up only (the lift, EST-G4). */
  /** `follows`: the section whose switch it takes when it has none of its own, with why (`followsWhy`). */
  sections: { id: string; name: string; slider: boolean; kinds?: WorkKind[]; floors?: number; below?: boolean; follows?: string; followsWhy?: string }[];
  /** The sections a budget may leave for later (NEW4's fit my budget): bought once the work is done, never built in. */
  later: { ids: string[]; date: string } & Sourced;
  kinds: Record<WorkKind, { label: string; on: string[]; why: string }>;
  /** How much of the work, beside how good (ledger UX-26.2): tiers of sections on, a list a kind; an extension takes a new house’s.
   * Then the parts people ask for alone (UX-27), each for the kinds it names. */
  extents: { date: string; src: string; why: string; just: (ExtentRule & { kinds: WorkKind[]; meansBy?: Partial<Record<WorkKind, string>> })[] } & Record<'build' | 'renovate' | 'interiors' | 'factory' | 'commercial', ExtentRule[]>;
  /** A factory shed's rules (EST9), each with its source and reason. */
  factory: FactoryRules;
  /** A commercial building's rules (EST10), each with its source and reason. */
  commercial: CommercialRules;
  /** One part renovated on its own: the kinds of room it takes (null, every room), its sections on, and the whole home's
   * families it keeps, each measured over its rooms (D-UX-276). */
  parts: Record<Part, { label: string; name: string; rooms: RoomKind[] | null; on: string[]; shown?: string[]; whole: string[]; why: string;
    /** A part with rooms of its own (FLOW1): the short reason of each assumption said of those rooms only. */
    assumed?: { rooms: string; words: string; typed: string; openings: string; points: string; src: string[]; why: string } }>;
  programmes: Record<Bhk, Programme>;
  bathrooms: { rule: string } & Sourced;
  extras: ExtraRoom[];
  shares: { passage: Valued; walls: Valued };
  /** The size words, each a point along a room's range: 0 its bottom, 1 its top (R1). */
  sizes: { words: { id: SizeWord; name: string; at: number }[] } & Sourced;
  aspect: Record<RoomKind, number> & Sourced;
  /** The ceiling height assumed, and the Code's minimum for a habitable room (drawn beside it). */
  height: { m: number; min: number } & Sourced;
  minimums: { habitable: number; kitchen: number; bath: number } & Sourced;
  openings: Record<OpeningType, Size> & { windowShare: Valued; walls: { internal: number; external: number } & Sourced };
  is1200: { noDeduction: number; oneFace: number } & Sourced;
  skirting: { m: number } & Sourced;
  tileHeights: { mm: (number | 'ceiling')[]; existing: number } & Sourced;
  waterproofing: { upturn: number; showerWidth: number; showerHeight: number; balconyUpturn: number } & Sourced;
  showerScreen: { w: number; h: number } & Sourced;
  kitchen: { layout: string; depth: number; dado: number } & Sourced;
  wardrobes: { mainWidth: number; otherWidth: number; clearance: number; height: number; loft: number; fullHeightFrom: number; units: Record<string, { w: number; h: number; from: number; room: RoomKind }> } & Sourced;
  falseCeiling: { byLevel: { rooms: string[]; cover: 'none' | 'border' | 'full' }[]; border: number; coveInset: number } & Sourced;
  feature: { living: number; master: number } & Sourced;
  points: Record<RoomKind, Partial<Record<'lights' | 'fans' | 'sockets' | 'power' | 'ac' | 'tv' | 'exhaust' | 'masterExtra', number>>> & Sourced;
  plumbing: Record<'bath' | 'kitchen' | 'balcony' | 'utility' | 'washer', { supply: number; drain: number }> & Sourced;
  cladding: Sourced;
  ac: { from: number; allBedroomsFrom: number } & Sourced;
  debris: { sqftPerLot: number } & Sourced;
  makingGood: { share: number } & Sourced;
  cities: { list: { id: string; name: string; cost: [number, number] }[]; range: { for: string; upTo: number } & Sourced } & Sourced;
  gst: { pct: number } & Sourced;
  checks: { paintRatio: [number, number]; areaSlack: number } & Sourced;
  quote: { farOut: number } & Sourced;
  house: {
    floors: { open: number } & Sourced; shape: { aspect: number } & Sourced; slab: { m: number } & Sourced; parapet: { m: number } & Sourced; terraceUpturn: { m: number } & Sourced;
    stair: { w: number; l: number; going: number; gap: number; flight: number; treads: number; landing: number; riserMax: number } & Sourced;
    cabin: { h: number } & Sourced;
    /** A house of `from` floors and up has a lift (EST-G4): its well's width (the door's side) and depth, the door, the pit and the height over the top floor, in metres. */
    lift: { from: number; /** The height in metres from which the bye-laws ask for a lift (UX-39.3). */ atM: number; w: number; d: number; door: number; pit: number; overhead: number } & Sourced;
    /** A house of `from` floors and up takes this much steel a sq ft, in place of the rule of thumb's (EST-G4). */
    tall: { from: number; steel: number; /** The kg a sq ft that fits a house of up to `upTo` floors (the last band: any more), for a figure typed over the rule (UX-39.3). */ bands: { upTo?: number; low: number; high: number }[]; bandsWhy: string } & Sourced;
    thumb: { cement: number; steel: number; sand: number; aggregate: number; bricks: number } & Sourced;
    plot: { front: number; rear: number; side: number } & Sourced;
    outside: { wall: number; gate: { w: number; h: number } } & Sourced;
    water: {
      persons: { by: Record<Bhk, number>; lpcd: number } & Sourced; sump: { days: number; step: number } & Sourced;
      tank: { days: number; sizes: number[] } & Sourced; septic: { litres: Record<Bhk, number> } & Sourced; rwh: Sourced;
    };
    extension: { floors: number[] } & Sourced;
    stages: { shares: Record<'foundation' | 'frame' | 'walls', [number, number]>; list: { id: string; name: string; what: string; /** Added to `what` for a house with a lift. */ lift?: string }[] } & Sourced;
  };
  templates: Record<'flat' | RoomKind, Slot[]>;
}

type Val<T> = T & { why: string; src: string[] };
/** The rules of a factory shed (EST9) in engine/data/architect.json's `factory` block. */
export interface FactoryRules {
  date: string; eave: Val<{ m: number; min: number; max: number }>; plan: Val<{ ratio: number; minW: number; maxSqm: number; maxWhy: string }>; span: Val<{ m: number }>; bay: Val<{ m: number }>;
  slope: Val<{ value: number }>; laps: Val<{ value: number }>; steel: Val<{ kgSqm: number }>; dado: Val<{ m: number; thick: number }>;
  shutter: Val<{ w: number; h: number; perSqm: number; min: number }>; skylight: Val<{ share: number }>; vent: Val<{ sqm: number }>;
  footing: Val<{ cum: number }>; plinth: Val<{ b: number; d: number }>; slab: Val<{ m: number; barKgM: number; spacing: number }>;
  concrete: Val<{ mix: number[]; dry: number; cementKgCum: number; bagKg: number; steelKgCum: number }>; mortar: Val<{ mix: number[]; dry: number }>;
  brick: Val<{ perCum: number }>; lights: Val<{ sqm: number }>; extinguisher: Val<{ sqm: number; min: number }>;
  latrines: Val<{ first: number; per: number; then: number; womenPer: number }>; urinals: Val<{ first: number; per: number; then: number }>; women: Val<{ share: number }>;
  toilet: Val<{ latrineSqm: number; urinalSqm: number }>; office: Val<{ share: number; min: number }>; lunch: Val<{ workers: number }>; canteen: Val<{ workers: number }>;
  water: Val<{ lpcd: number; sumpDays: number; tankDays: number; step: number }>; rwh: Val<{ sqm: number }>; plot: Val<{ front: number; side: number; rear: number }>; gate: Val<{ w: number; h: number }>;
  stages: { id: string; name: string; what: string; sections: string[] }[];
}
export interface ArchitectInput {
  kind?: WorkKind;
  /** With repair or renovate only: one part of the home on its own (D-UX-276). */
  part?: Part;
  property?: 'flat' | 'house';
  /** For a new house: its floors, 1 (the ground floor only) to 5 (G+4); for an extension, the floors being added on top, 1 or 2. */
  floors?: number;
  /** A city's id from the list, or 'other'. */
  city?: string;
  /** The carpet area, or for a new house the built-up area of all floors (for an extension, of the floors added), in `areaUnit` (sq ft unless said). */
  area?: number;
  areaUnit?: 'sqft' | 'sqm';
  bhk?: Bhk;
  level?: Level;
  /** Sections switched on or off against the kind's own list. */
  sections?: Record<string, boolean>;
  /** A section's own level (its slider), against the package level. */
  sliders?: Record<string, Level>;
  /** A line's own item, by the line's key: the user's choice of brand or quality. */
  items?: Record<string, string>;
  /** The ceiling height in metres, against the rule's. */
  heightM?: number;
  /** A room's own size, by the room's id (living, bedroom-2, bath-1…): its two sides in metres, the longer one its length. */
  rooms?: Record<string, { l: number; b: number }>;
  /** A room's own level, by the room's id: above the section's slider and below a line's own item (A4). */
  roomLevels?: Record<string, Level>;
  /** A room's size word, by the room's id (R1): Medium when not given; the passage and the balcony take none. */
  roomWords?: Record<string, SizeWord>;
  /** The bathrooms in order (R2): each the id of the bedroom it is attached to, or null for a common one; absent, the programme's. */
  baths?: (string | null)[];
  /** The balcony (R2): false takes it out; absent or true, the programme's, if it has one. */
  balcony?: boolean;
  /** The rooms added to the programme (R2b), each at most once: a pooja room, a study, a utility, a store; absent, none. */
  extras?: ExtraKind[];
  /** For a new house or a commercial building (EST10b): the plot's two sides in metres, the longer one its length; else the plot is the outline with the rule's margins. */
  plot?: { l: number; b: number };
  /** For a new house: the city's sewer reaches the plot, so a sewer connection takes the septic tank's place. */
  sewer?: boolean;
  /** For a new house: a lift or none, over the rule's (a lift from its floors up); Professional's (UX-39.2). */
  lift?: boolean;
  /** For a new house or an extension: the kg of steel a sq ft, over the rule's; Professional's (UX-39.2). */
  steel?: number;
  /** For a factory shed (EST9): the workers on its largest shift, for its toilets and water; and its width across the frames, Professional's. */
  workers?: number;
  widthM?: number;
  /** For a commercial building (EST10): what it holds; and its basements, Professional's, over the parking's (the floors, the
   * area of all floors above the ground, the floor-to-floor height as heightM and the lift as lift). */
  holds?: Holds;
  basements?: number;
  /** For a commercial building, Professional's over the rules (EST10b): the car spaces, the columns' spacing in metres, the stairs,
   * the outer walls' share of glass and the common areas' share of the area, each a share from 0 to 1. */
  cars?: number;
  bayM?: number;
  stairs?: number;
  glassShare?: number;
  commonsShare?: number;
}

export interface Room {
  id: string; kind: RoomKind; name: string; master: boolean; attached: boolean; sqm: number; l: number; b: number;
  /** The size is the user's own, not the plan's. */
  typed: boolean;
  /** The room's own level, or null when its lines follow the sections. */
  level: Level | null;
  /** The room's size word, which sets its share of the area when it is planned; null for the passage and the balcony. */
  word: SizeWord | null;
  /** A bathroom's bedroom when it is attached to one, its door opening into it; null for a common one, and for other rooms. */
  of: string | null;
  /** The floor it is on, 0 the entrance floor (the ground floor, or an extension's first new floor); a flat's rooms all 0 (D-UX-396). */
  floor: number;
}
export interface Opening { id: string; type: OpeningType; room: string; other: string | null; w: number; h: number; sill: number; door: boolean }
export interface Line {
  key: string; room: string | null; roomName: string; section: string; family: string; name: string;
  entry: string; entryName: string; spec: string; brands: string[]; level: Level | null; chosen: boolean;
  /** The level whose item the line takes: its room's, its section's or the package's, no higher than the slot allows (L1). */
  at: Level;
  qty: number; unit: Unit; rate: number; amount: number; kind: ItemKind; how: string; rateHow: string[]; sources: string[]; note?: string;
  /** The day its rate, and each part's, was last read on its page (E2); none while any is as reported. */
  checked?: string;
}
export interface Unpriced { key: string; roomName: string; section: string; name: string; entry: string; entryName: string; spec: string; brands: string[]; qty: number; unit: Unit; at: Level; chosen: boolean }
export interface SectionTotal { id: string; name: string; on: boolean; slider: boolean; level: Level | null; amount: number; lines: number }
/** An assumption (NEW4): `brief` its value in a few words and `reason` why in one short sentence, read at a glance; `shown`
 * the whole value and `why` the whole reason, with its sources, on tap. */
export interface Assumption { what: string; brief: string; shown: string; reason: string; why: string; src: string[] }
/**
 * Something to check (A8). `decides` when the answers raised it, a figure outside what the rules or the sources expect or
 * an item with no rate, so it can change the decision; the rest hold for every estimate of its kind. `n` is the rupees of
 * the estimate it is about (the total, a section, a room's items), so the largest come first (V1).
 */
/** `field`: the reader's own figure the note is about, where `estimate-links.ts` may say the same with its fix. */
export interface Flag { text: string; decides: boolean; n: number; field?: 'height' | 'lift' | 'plot' }
/** A new house's plot: its sides in metres (the longer one its length), whether they are the user's, and whether the outline fits in it. */
export interface Plot { l: number; b: number; sqm: number; own: boolean; fits: boolean }
/** A new house's outline: lengths in metres, areas in sq m, each floor alike; a stair on each floor and a cabin over the top one. */
export interface House { floors: number; /** An extension's floors on top of a house (E5b), not a new house. */ added: boolean; /** The kg of steel a sq ft: the professional's, else the rule's (UX-39.2). */ steel: number; builtSqm: number; footprint: number; l: number; b: number; wall: number; stair: number; /** The lift well's area on each floor, sq m; 0 with no lift. */ lift: number; carpetSqm: number; floorToFloor: number; cabin: number; plot: Plot }
/** A stage of a new house for a construction loan's payments: what is done by then, and its amount (E5). */
export interface Stage { id: string; name: string; what: string; amount: number; share: number }
/** A part of the carpet area: a room, the passage, or the inside walls (id 'walls'); its share of the carpet area. */
export interface RoomShare { id: string; name: string; kind: RoomKind | 'walls'; share: number }
export interface ArchitectEstimate {
  kind: WorkKind; part: Part | null; property: 'flat' | 'house'; city: string; cityName: string; cityFactor: number; bhk: Bhk; level: Level; heightM: number;
  carpetSqm: number; carpetSqft: number;
  /** A new house's outline, and the area the cost a sq ft is of: the built-up area for a new house, the floor of the kitchen
   * or the bathrooms done on their own, else the carpet area. */
  house: House | null; per: 'built-up' | 'carpet' | 'kitchen' | 'bathrooms' | 'shed' | 'block';
  /** A factory shed's outline and quantities (EST9); the cost a sq ft is of its floor. Null for other work. */
  shed: Shed | null;
  /** A commercial building's floors, frame, parking and services (EST10); the cost a sq ft is of its built-up area above the ground. Null for other work. */
  block: Block | null;
  rooms: Room[]; openings: Opening[]; lines: Line[]; unpriced: Unpriced[];
  /** The rooms and the passage (not the balcony), and what the carpet area leaves for them after the inside walls; sq m. */
  roomsSqm: number; plannedSqm: number;
  sections: SectionTotal[]; byRoom: { room: string | null; name: string; amount: number }[];
  total: number; perSqft: number; split: Record<ItemKind, number>;
  /** A new house's stages, adding up to the total; null for other work. */
  stages: Stage[] | null;
  /** Each room's share of the carpet area, the passage's and the inside walls' (not the balcony, which is outside it): the bar of shares (R1). */
  shares: RoomShare[];
  /** The rooms below the Code's minimum: the minimum in sq m, by the room's id. Flagged, never changed. */
  below: Record<string, number>;
  /** Largest first; the page shows those that decide with the answer and the rest one tap away (V1). */
  assumptions: Assumption[]; flags: Flag[]; ratesDate: string;
  /** The range by the choices at each line's level (L1), when asked for: the package's, in `levelRuns`. */
  range?: LevelRange;
}
/**
 * A level as a band of choices (L1): the estimate with the cheapest priced choice at each line's level in every line, and
 * with the dearest, each at the middle of its rate on the line's quantity; `lines` of the `of` lines priced offer more than
 * one. A line with an item of the user's own counts at that item; the items with no rate yet are left out, as from the total.
 */
export interface LevelRange { low: number; high: number; lines: number; of: number }

// To the paisa, half up, an exact half kept from floating point (as library.ts).
const f2 = (x: number) => x.toFixed(2);
const AREA_RULES = ['floor', 'floor-skirting', 'paint', 'feature', 'cladding', 'false-ceiling', 'bath-tiles', 'dado', 'wp-bath', 'wp-balcony', 'counter-top', 'wardrobe', 'loft', 'windows', 'shower-screen', 'protect', 'carpet', 'making-good', 'old-terrace', 'built-up', 'plinth', 'terrace', 'exterior-walls', 'stair-finish', 'stair-walls', 'compound-paint', 'gate', 'paving'];
const LENGTH_RULES = ['cove', 'counter-run', 'stair-railing', 'compound-wall'];
const VOLUME_RULES = ['sump', 'tank', 'septic'];
/** 'material': a structure's rule of thumb, in the material's own unit (bags, kg, cu m, bricks). 'volume': a tank's litres. */
export type Dimension = 'area' | 'length' | 'count' | 'material' | 'volume';
export const dimensionOf = (rule: string): Dimension => FAC_DIM[rule] ?? COM_DIM[rule] ?? (AREA_RULES.includes(rule) || rule.startsWith('unit:') ? 'area' : LENGTH_RULES.includes(rule) ? 'length' : rule.startsWith('struct:') ? 'material' : VOLUME_RULES.includes(rule) ? 'volume' : 'count');
const UNIT_OF: Record<Dimension, Unit[]> = { area: ['sqft', 'sqm'], length: ['rft', 'm'], count: ['nos', 'set', 'lot', 'tr'], material: ['bag', 'kg', 'cum', 'nos'], volume: ['litre'] };



/** A planned room before its size: its id, kind, name and reported range; a bathroom's bedroom when it is attached to one. */
interface Planned { id: string; kind: RoomKind; name: string; range: [number, number]; master: boolean; of: string | null }


/**
 * A BHK's rooms before their sizes (R2): the living room, the bedrooms and the kitchen as the programme has them, then the
 * programme's bathrooms, or the user's: each of the programme's bathroom range, common or attached to a bedroom, and named
 * by its place ("Bathroom 2 (attached to Bedroom 2)"); then the rooms the user added, in their order (R2b).
 */
function programmeOf(bhk: Bhk, baths?: (string | null)[], extras?: ExtraKind[]): Planned[] {
  const added = R.extras.filter((x) => extras?.includes(x.kind)).map((x): Planned => ({ id: x.kind, kind: x.kind, name: x.name, range: x.range, master: false, of: null }));
  return [...programmeBaths(bhk, baths), ...added];
}
function programmeBaths(bhk: Bhk, baths?: (string | null)[]): Planned[] {
  const p = R.programmes[bhk], own = p.rooms.filter((r) => r.kind === 'bath');
  let bed = 0;
  const out: Planned[] = p.rooms.filter((r) => r.kind !== 'bath')
    .map((r) => ({ id: r.kind === 'bedroom' ? `bedroom-${++bed}` : r.kind, kind: r.kind, name: r.name, range: r.range, master: !!r.master, of: null }));
  if (!baths) { const of = bathsOf(bhk); return [...out, ...own.map((r, i) => ({ id: `bath-${i + 1}`, kind: r.kind, name: r.name, range: r.range, master: false, of: of[i] }))]; }
  const main = out.find((r) => r.master)?.id, nameOf = (id: string) => out.find((r) => r.id === id)?.name ?? id;
  return [...out, ...baths.map((of, i): Planned => ({
    id: `bath-${i + 1}`, kind: 'bath', range: own[0].range, master: false, of,
    name: `${baths.length > 1 ? `Bathroom ${i + 1}` : 'Bathroom'}${of === null ? '' : of === main ? ' (attached)' : ` (attached to ${nameOf(of)})`}`,
  }))];
}

/** The floors' names in the rooms' names: an upper floor's passage and open terrace say which floor they are on. */
const FLOOR_WORDS = ['ground', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh'];
/** An upper floor's open terrace is inside its floor's carpet area; a balcony or a sit-out is outside it. */
export const outsideCarpet = (r: Pick<Room, 'id' | 'kind'>) => r.kind === 'balcony' && !r.id.startsWith('terrace-');

/**
 * Each planned room's floor (D-UX-396), so that on each floor the rooms come as near their planned sizes as can be: the
 * shared rooms on the entrance floor and the main bedroom with its own bathrooms on the floor above; every other bedroom
 * with its own bathrooms, and the study, tried on every floor, each choice's common bathrooms then put one on each floor
 * with a bedroom that has none of its own (the entrance floor first, while any are left, the rest on the entrance floor).
 * Of the choices that leave no floor empty below a floor with rooms, the one kept has the least sum of each floor's squared
 * log of its open area over its rooms' sizes, with the rule's weight for each floor left empty (an open terrace); the
 * first such choice in order on a tie.
 */
/** `sizes` and `open` (a floor's open area) in sq ft. */
function floorsFor(list: Planned[], sizes: number[], n: number, open: number): number[] {
  const base = list.map(() => 0);
  if (n <= 1) return base;
  const own = (i: number) => list.flatMap((r, j) => (r.of === list[i].id ? [j] : []));
  const units = list.flatMap((r, i) => ((r.kind === 'bedroom' && !r.master) || r.kind === 'study' ? [i] : []));
  const main = list.findIndex((r) => r.kind === 'bedroom' && r.master);
  const common = list.flatMap((r, i) => (r.kind === 'bath' && r.of === null ? [i] : []));
  const place = (at: number[], i: number, f: number) => { at[i] = f; for (const j of own(i)) at[j] = f; };
  if (main >= 0) place(base, main, 1);
  let best: number[] = base, cost = Infinity;
  const tryAll = (k: number, at: number[]) => {
    if (k < units.length) { for (let f = 0; f < n; f++) { const next = [...at]; place(next, units[k], f); tryAll(k + 1, next); } return; }
    const spare = [...common];
    for (let f = 0; f < n; f++) if (spare.length && list.some((r, i) => r.kind === 'bedroom' && at[i] === f && !own(i).length)) at[spare.shift() as number] = f;
    for (const i of spare) at[i] = 0;
    const load = Array.from({ length: n }, (_, f) => list.reduce((t, _r, i) => t + (at[i] === f ? sizes[i] : 0), 0));
    if (load.some((x, f) => x === 0 && load.slice(f + 1).some((y) => y > 0))) return;
    const c = load.reduce((t, x) => t + (x > 0 ? Math.log(open / x) ** 2 : R.house.floors.open), 0);
    if (c < cost - 1e-12) { cost = c; best = at; }
  };
  tryAll(0, base);
  return best;
}

/**
 * The rooms of a home (R1, D-UX-396): its programme's rooms, with the user's bathrooms if given (R2) and the rooms they added
 * (R2b), each on its floor; on each floor they share the floor's carpet area left after its passage and its walls in
 * proportion to their sizes at their words (Medium, the middle of each reported range, unless a word is given), and its
 * passage takes its share; an upper floor no room is on is an open terrace beside its passage. A balcony at its own size,
 * unless taken out (R2): a new house's is the sit-out at its front door, as a ground floor has no balcony. The bedrooms and
 * bathrooms are numbered in floor order. A flat, or a house of one floor, is one floor.
 */
export function planRooms(bhk: Bhk, carpetSqm: number, words: Record<string, SizeWord> = {}, layout: Pick<ArchitectInput, 'baths' | 'balcony' | 'extras'> = {}, house: Pick<House, 'floors' | 'added'> | null = null): Room[] {
  const p = R.programmes[bhk], list = programmeOf(bhk, layout.baths, layout.extras);
  const share = 1 - R.shares.passage.value - R.shares.walls.value;
  const sizes = list.map((r) => sizeAt(r.range, wordOf(words[r.id])));
  const n = Math.max(1, house?.floors ?? 1), c = carpetSqm / n, at = floorsFor(list, sizes, n, c * share * SQFT_PER_SQM);
  const sum = Array.from({ length: n }, (_, f) => list.reduce((t, _r, i) => t + (at[i] === f ? sizes[i] : 0), 0));
  const out = list.map((r, i) => room(r.id, r.kind, r.name, (c * share * sizes[i]) / sum[at[i]], r.master, r.of, wordOf(words[r.id]), at[i]));
  const upper = (f: number) => `${FLOOR_WORDS[f] ?? `floor ${f}`} floor`;
  for (let f = 0; f < n; f++) {
    out.push(room(f ? `passage-${f}` : 'passage', 'passage', f ? `Passage (${upper(f)})` : 'Passage and foyer', c * R.shares.passage.value, false, null, null, f));
    if (!sum[f]) out.push(room(`terrace-${f}`, 'balcony', `Open terrace (${upper(f)})`, c * share, false, null, null, f));
  }
  if (p.balcony > 0 && layout.balcony !== false) out.push(room('balcony', 'balcony', house && !house.added ? 'Sit-out' : 'Balcony', p.balcony / SQFT_PER_SQM, false, null, null, 0));
  return n > 1 ? byFloor(out) : out;
}
/** The bedrooms and bathrooms numbered in floor order, the other bedrooms from 2 after the main bedroom (D-UX-396). */
function byFloor(rooms: Room[]): Room[] {
  const order = (k: RoomKind) => rooms.filter((r) => r.kind === k).sort((a, b) => a.floor - b.floor || Number(b.master) - Number(a.master));
  const beds = order('bedroom'), baths = order('bath'), main = beds.find((r) => r.master)?.id;
  const others = beds.filter((r) => /^Bedroom \d+$/.test(r.name)), bedName = new Map(others.map((r, i) => [r.id, `Bedroom ${i + 2}`]));
  const bathName = new Map(baths.map((r, i) => [r.id, `${baths.length > 1 ? `Bathroom ${i + 1}` : 'Bathroom'}${r.of === null ? '' : r.of === main ? ' (attached)' : ` (attached to ${bedName.get(r.of) ?? r.of})`}`]));
  return rooms.map((r) => ({ ...r, name: bedName.get(r.id) ?? bathName.get(r.id) ?? r.name }));
}
function room(id: string, kind: RoomKind, name: string, sqm: number, master: boolean, of: string | null, word: SizeWord | null, floor = 0): Room {
  const l = Math.sqrt(sqm * R.aspect[kind]);
  return { id, kind, name, master, attached: of !== null, of, sqm, l, b: sqm / l, typed: false, level: null, word, floor };
}

/** The user's own sizes and levels on the planned rooms (E3): a size's longer side is the room's length. */
export function ownRooms(rooms: Room[], input: Pick<ArchitectInput, 'rooms' | 'roomLevels'>): Room[] {
  return rooms.map((r) => {
    const size = input.rooms?.[r.id], level = input.roomLevels?.[r.id] ?? null;
    if (!size) return { ...r, level };
    const l = Math.max(size.l, size.b), b = Math.min(size.l, size.b);
    return { ...r, l, b, sqm: l * b, typed: true, level };
  });
}


/** A room's electrical points by the rule for its kind, the main bedroom's extra with them: the lines' count and the drawing's. */
export function pointsOf(r: Pick<Room, 'kind' | 'master'>): number {
  return Object.entries(R.points[r.kind]).reduce((s, [k, v]) => s + (k === 'masterExtra' ? (r.master ? v ?? 0 : 0) : v ?? 0), 0);
}

/** A new house's water for a BHK: the people it houses, their litres a day, the sump (its days, rounded up to the rule's step),
 * the overhead tank (the next size sold for a day) and the septic tank by the rule; the lines' figures and the drawing's. */
export function waterOf(bhk: Bhk): { people: number; lpcd: number; day: number; sump: number; tank: number; septic: number } {
  const w = R.house.water, people = w.persons.by[bhk], day = people * w.persons.lpcd;
  const sump = Math.ceil((day * w.sump.days) / w.sump.step - 1e-9) * w.sump.step;
  const tank = w.tank.sizes.find((x) => x >= day * w.tank.days - 1e-9) ?? w.tank.sizes[w.tank.sizes.length - 1];
  return { people, lpcd: w.persons.lpcd, day, sump, tank, septic: w.septic.litres[bhk] };
}

/**
 * Doors and windows: each in its own room's wall, a door's other side named; enough windows for a tenth of a habitable room's
 * floor. A room opens to the passage on its own floor (D-UX-396). A study opens to the passage, a pooja room to the living
 * room, a utility to the kitchen, a store to the passage (R2b). With `front` (a new house), the balcony is the sit-out at
 * the front door, which opens onto it; otherwise a balcony opens off the living room. An open terrace opens off its floor's passage.
 */
export function planOpenings(rooms: Room[], front = false): Opening[] {
  const out: Opening[] = [];
  const has = (id: string) => rooms.some((r) => r.id === id);
  const passOf = (r: Room) => rooms.find((x) => x.kind === 'passage' && x.floor === r.floor)?.id ?? null;
  const add = (type: OpeningType, roomId: string, other: string | null, n = 1) => {
    const s = R.openings[type];
    for (let i = 0; i < n; i++)
      out.push({ id: `${roomId}:${type}${n > 1 ? `-${i + 1}` : ''}`, type, room: roomId, other, w: s.w / 1000, h: s.h / 1000, sill: (s.sill ?? 0) / 1000, door: !['window', 'kitchenWindow', 'ventilator'].includes(type) });
  };
  const win = R.openings.window, winSqm = (win.w / 1000) * (win.h / 1000);
  const windows = (r: Room) => Math.max(1, Math.ceil((r.sqm * R.openings.windowShare.value) / winSqm - 1e-9));
  for (const r of rooms) {
    if (r.id === 'passage') add('main', r.id, front && has('balcony') ? 'balcony' : null);
    if (r.kind === 'balcony' && r.id.startsWith('terrace-')) add('balcony', passOf(r) as string, r.id);
    if (r.kind === 'bedroom') { add('bedroom', r.id, passOf(r)); add('window', r.id, null, windows(r)); }
    if (r.kind === 'living') { add('window', r.id, null, windows(r)); if (has('balcony') && !front) add('balcony', r.id, 'balcony'); }
    if (r.kind === 'kitchen') { add('kitchen', r.id, has('living') ? 'living' : 'passage'); add('kitchenWindow', r.id, null); }
    if (r.kind === 'bath') { add('bath', r.id, r.of ?? passOf(r) ?? 'passage'); add('ventilator', r.id, null); }
    if (r.kind === 'study') { add('study', r.id, passOf(r)); add('window', r.id, null, windows(r)); }
    if (r.kind === 'pooja') add('pooja', r.id, has('living') ? 'living' : 'passage');
    if (r.kind === 'utility') { add('utility', r.id, has('kitchen') ? 'kitchen' : 'passage'); add('ventilator', r.id, null); }
    if (r.kind === 'store') add('store', r.id, passOf(r));
  }
  return out;
}


/**
 * The estimate, or what is needed, or blocked when the two computations disagree. With `banded`, also its range by the
 * choices at each line's level (L1), worked twice too. `check` is for tests only.
 */
export function architect(input: ArchitectInput, check: typeof architectCheck = architectCheck, banded = false): ArchitectEstimate | Needs | Blocked {
  const needs = architectNeeds(input);
  if (needs.length) return { needs };
  const e = work(input, banded);
  const where = disagreement(e, check(input, banded));
  return where ? { blocked: `The two computations disagree on ${where}, so no figures are shown. Please report this.` } : e;
}

/** The package at a level: every slider, room level and own item set aside; the sizes and the sections on stay. */
const packageAt = (input: ArchitectInput, level: Level): ArchitectInput => ({ ...input, level, sliders: {}, items: {}, roomLevels: {} });

/**
 * The total and each section's amount with the whole estimate at each of the five levels (the strip and Compare), and the
 * chosen level's range by its choices (L1).
 */
/** `floor`: the main room's floor at each level, by the item's name, for the level's picture (the largest lived-in room's
 *  floor in the run, else the floor family's item at that level; null where neither is). */
export interface LevelRuns { totals: number[]; sections: Record<string, number[]>; range: LevelRange; floor: (string | null)[] }

/**
 * The estimate as a package at each of the five levels: its total and each section's amount, for the strip and Compare;
 * and at the chosen level, its range from the cheapest priced choice at the level in every line to the dearest (L1).
 * Each run is worked twice, as every estimate is (its lines, sections, total and range against the second computation).
 */
export function levelRuns(input: ArchitectInput, check: typeof architectCheck = architectCheck): LevelRuns | Needs | Blocked {
  const totals: number[] = [], sections: Record<string, number[]> = {}, floor: (string | null)[] = [];
  let range: LevelRange | undefined;
  for (const level of [1, 2, 3, 4, 5] as Level[]) {
    const e = architect(packageAt(input, level), check, level === input.level);
    if (!('total' in e)) return e;
    totals.push(e.total);
    for (const s of e.sections) (sections[s.id] ??= []).push(s.amount);
    range ??= e.range;
    floor.push(floorAt(e, level));
  }
  return { totals, sections, range: range as LevelRange, floor };
}

/** The floor a level's run lays in its largest lived-in room, by the item's name; else the floor family's item at the level. */
function floorAt(e: ArchitectEstimate, level: Level): string | null {
  if (e.block) { const l = e.lines.find((x) => x.family === 'floor'); if (l) return l.entryName; }
  if (e.shed) {
    const l = e.lines.find((x) => x.family === 'ind-floor-coat') ?? e.lines.find((x) => x.family === 'ind-floor-lay');
    if (l) return l.entryName;
    const f = FAMILIES.get('ind-floor-coat'), x = f ? ladder(f, level) : null, g = FAMILIES.get('ind-floor-lay'), y = g ? ladder(g, level) : null;
    return (x ?? y) ? ENTRIES.get((x ?? y) as string)?.name ?? null : null;
  }
  const lived = e.rooms.filter((r) => r.kind === 'living' || r.kind === 'bedroom').sort((a, b) => b.l * b.b - a.l * a.b)[0];
  const line = e.lines.find((l) => l.section === 'flooring' && l.family === 'floor' && l.room === lived?.id) ?? e.lines.find((l) => l.section === 'flooring' && l.family === 'floor');
  if (line) return line.entryName;
  const fam = FAMILIES.get('floor'), id = fam ? ladder(fam, level) : null;
  return id ? ENTRIES.get(id)?.name ?? null : null;
}

/** The total at each of the five levels, the sliders, room levels and own items set aside; or what blocks it. */
export function strip(input: ArchitectInput, check: typeof architectCheck = architectCheck): number[] | Needs | Blocked {
  const runs = levelRuns(input, check);
  return 'totals' in runs ? runs.totals : runs;
}

/** The user’s switch for a section, or, with none, the switch of the section it follows (Lights and decoration took the
 * light fittings out of Electrical on 08-12-2026: an estimate saved before then keeps its total). */
function switchOf(input: ArchitectInput, id: string): boolean | undefined {
  const by = R.sections.find((x) => x.id === id)?.follows;
  return input.sections?.[id] ?? (by ? input.sections?.[by] : undefined);
}
/** The sections on for an input, as the estimate reads them (the kind’s own list, or the user’s switches over it). */
function sectionsOn(input: ArchitectInput): string[] {
  const kind = input.kind as WorkKind, part = partOf(input), floors = builds(kind) ? input.floors ?? null : null;
  const base = (part ? R.parts[part] : R.kinds[kind]).on;
  return SECTIONS.filter((s) => sectionFor(s.id, kind, part, floors, liftOn(input), basementsOf(input)) && (switchOf(input, s.id) ?? base.includes(s.id))).map((s) => s.id);
}
/** The tier whose sections are the input’s, or null when the user’s own switches match none. */
export function extentAt(input: ArchitectInput): string | null {
  const kind = input.kind as WorkKind, floors = builds(kind) ? input.floors ?? null : null, on = sectionsOn(input).join(',');
  return extentsOf(kind, partOf(input)).find((t) => Object.entries(extentSections(kind, t, floors, input)).filter(([, v]) => v).map(([k]) => k).join(',') === on)?.id ?? null;
}
/** Each tier's `on`: the sections it switches on, for its picture. */
export interface ExtentRuns { tiers: { id: string; name: string; means: string; total: number; just: boolean; on: string[] }[]; at: string | null; /** The kind's own tier, before any switch. */ usual: string | null }
/**
 * The estimate at each tier of how much work (ledger UX-26.2): the sections switched as the tier says, every other choice
 * the user made kept (the level, the sliders, the rooms, the items). Each run is worked twice, as every estimate is.
 */
export function extentRuns(input: ArchitectInput, check: typeof architectCheck = architectCheck): ExtentRuns | Needs | Blocked {
  const kind = input.kind as WorkKind, floors = builds(kind) ? input.floors ?? null : null, tiers: ExtentRuns['tiers'] = [];
  for (const t of extentsOf(kind, partOf(input))) {
    const e = architect({ ...input, sections: extentSections(kind, t, floors, input) }, check);
    if (!('total' in e)) return e;
    tiers.push({ id: t.id, name: t.name, means: t.means, total: e.total, just: !!t.just, on: t.on.filter((id) => e.sections.some((x) => x.id === id && x.on)) });
  }
  return { tiers, at: tiers.length ? extentAt(input) : null, usual: tiers.length ? extentAt({ ...input, sections: {} }) : null };
}

interface Ctx {
  input: ArchitectInput; kind: WorkKind; part: Part | null; home: 'flat' | 'house'; H: number; carpetSqm: number; rooms: Room[];
  /** The rooms the work is in: all of them, or a part's own (D-UX-276). */
  scope: Room[]; openings: Opening[];
  /** A section's level, in a room when given: the room's own level, else the section's slider, else the package (A4). */
  on: (section: string) => boolean; levelOf: (section: string, r?: Room | null) => Level; house: House | null; bhk: Bhk;
  /** A factory shed (EST9): its rules are the `fac:` ones. */
  shed: Shed | null;
  /** A commercial building (EST10): its rules are the `com:` ones. */
  block: Block | null;
}
/** Whether a section is shown for a kind of work; one with `floors` (the lift) only for a new house of so many floors or a
 * building with lifts, one `below` (the basement works) only for a building with basements (EST10). */
export const sectionFor = (section: string, kind: WorkKind, part?: Part | null, floors?: number | null, lift?: boolean, basements?: number) => {
  const s = R.sections.find((x) => x.id === section), k = s?.kinds;
  // The lift's section follows the house's lift: the professional's answer, else its floors (UX-39.2).
  return (!k ? !OWN_WALK.includes(kind) : k.includes(kind)) && (!s?.floors || (lift ?? (floors ?? 0) >= s.floors)) && (!s?.below || (basements ?? 0) > 0) && (!part || (PART_SECTIONS.get(part) as Set<string>).has(section));
};
/** The sections a part can reach: those of its rooms' slots and of the whole home's families it keeps, for a renovation;
 * of those only its own list when it has one (painting reaches every room but shows two). */
const PART_SECTIONS = new Map((Object.keys(R.parts) as Part[]).map((p) => {
  const x = R.parts[p], kinds = x.rooms ?? (Object.keys(R.templates).filter((k) => k !== 'flat') as RoomKind[]);
  const slots = [...kinds.flatMap((k) => R.templates[k]), ...R.templates.flat.filter((t) => x.whole.includes(t.family))];
  const reach = new Set(slots.filter((t) => !t.kinds || t.kinds.includes('renovate')).map((t) => t.section));
  return [p, x.shown ? new Set(x.shown.filter((s) => reach.has(s))) : reach];
}));

function work(input: ArchitectInput, banded = false): ArchitectEstimate {
  const kind = input.kind as WorkKind, bhk = input.bhk as Bhk, level = input.level as Level, part = partOf(input);
  const factory = kind === 'factory', commercial = kind === 'commercial', home = factory || commercial || builds(kind) || input.property === 'house' ? 'house' : 'flat';
  const whole = factory ? 'Whole factory' : commercial ? 'Whole building' : `Whole ${home}`;
  const typedSqm = input.areaUnit === 'sqm' ? (input.area as number) : (input.area as number) / SQFT_PER_SQM;
  const factor = cityFactor(input.city as string);
  const city = factor ?? 1;
  const H = input.heightM ?? (factory ? R.factory.eave.m : commercial ? R.commercial.storey.m : R.height.m);
  const shed = factory ? shedOf(typedSqm, input.workers as number, H, input.widthM) : null;
  const block = commercial ? blockOf(typedSqm, input.floors as number, input.holds as Holds, blockOwn(input)) : null;
  const house = builds(kind) ? houseOf(typedSqm, input.floors as number, H, kind === 'build' ? input.plot : undefined, kind === 'extend', { lift: input.lift, steel: input.steel }) : null;
  const carpetSqm = house ? house.carpetSqm : typedSqm;
  const own = shed || block, rooms = own ? [] : ownRooms(planRooms(bhk, carpetSqm, input.roomWords, input, house), input), openings = own ? [] : planOpenings(rooms, !!house && !house.added);
  // A part takes its rooms only, and of the whole home's lines the ones it keeps, measured over those rooms (D-UX-276).
  const P = part ? R.parts[part] : null, scope = P?.rooms ? rooms.filter((r) => (P.rooms as RoomKind[]).includes(r.kind)) : rooms;
  // The lift's section follows the house's lift or the building's lifts; the basement works, its basements (EST10).
  const lifted = house ? house.lift > 0 : block ? block.lifts > 0 : undefined, sunk = block?.basements;
  const on = (s: string) => sectionFor(s, kind, part, house?.floors, lifted, sunk) && (switchOf(input, s) ?? (P ?? R.kinds[kind]).on.includes(s));
  const slider = (s: string) => R.sections.find((x) => x.id === s)?.slider ?? false;
  const levelOf = (s: string, r?: Room | null): Level => (slider(s) ? r?.level ?? input.sliders?.[s] ?? level : level);
  const ctx: Ctx = { input, kind, part, home, H, carpetSqm, rooms, scope, openings, on, levelOf, house, bhk, shed, block };

  const lines: Line[] = [], unpriced: Unpriced[] = [], band = { low: 0, high: 0, lines: 0 };
  // Each choice's rate once a run (L1): the rooms share their families.
  const rates = new Map<string, number | null>(), rateOf = (id: string) => { if (!rates.has(id)) rates.set(id, price(id, city, R.gst.pct, undefined, input.city)?.rate ?? null); return rates.get(id) as number | null; };
  const place = (slot: Slot, r: Room | null) => {
    if (!on(slot.section) || (slot.kinds && !slot.kinds.includes(kind)) || (slot.needs && !on(slot.needs))) return;
    const fam = FAMILIES.get(slot.family);
    if (!fam) throw new Error(`No family ${slot.family} in the library`);
    const isSlider = slider(slot.section) && !fam.fixed;
    const lv = Math.min(levelOf(slot.section, r), slot.maxLevel ?? 5) as Level;
    const key = `${r?.id ?? 'flat'}:${slot.family}:${slot.qty}`;
    const own = input.items?.[key];
    const id = own && ENTRIES.has(own) ? own : ladder(fam, lv);
    if (!id) return;
    const m = measure(slot.qty, r, lv, ctx);
    if (m.base <= 0) return;
    const ent = ENTRIES.get(id) as Entry;
    const dim = dimensionOf(slot.qty);
    if (!UNIT_OF[dim].includes(ent.unit)) throw new Error(`${id} is priced by ${ent.unit}, but ${slot.qty} gives ${dim}`);
    const qtyIn = (u: Unit) => r2(dim === 'count' || dim === 'material' || dim === 'volume' ? m.base : m.base * per(dim === 'area' ? 'sqm' : 'm', u));
    const qty = qtyIn(ent.unit);
    const roomName = r?.name ?? whole;
    const name = slot.name ?? fam.name;
    const p = price(id, city, R.gst.pct, undefined, input.city);
    if (!p) { unpriced.push({ key, roomName, section: slot.section, name, entry: id, entryName: ent.name, spec: ent.spec, brands: ent.brands ?? [], qty, unit: ent.unit, at: lv, chosen: !!own && ENTRIES.has(own) }); return; }
    const chosen = !!own && ENTRIES.has(own), amount = r2(qty * p.rate);
    lines.push({
      key, room: r?.id ?? null, roomName, section: slot.section, family: slot.family, name, entry: id, entryName: ent.name, spec: ent.spec,
      brands: ent.brands ?? [], level: isSlider ? lv : null, chosen, at: lv, qty, unit: ent.unit, rate: p.rate, amount,
      kind: fam.kind ?? 'fixed', how: m.how, rateHow: p.how, sources: [...new Set([...ent.src, ...partSources(ent)])], ...(ent.note ? { note: ent.note } : {}), ...(checkedOn(ent) ? { checked: checkedOn(ent) } : {}),
    });
    if (!banded) return;
    // The choices at the line's level (L1), each at the middle of its rate on the line's quantity in its own unit.
    let low = amount, high = amount, n = 1;
    if (!chosen) {
      [low, high, n] = [Infinity, -Infinity, 0];
      for (const b of bandOf(fam, lv, UNIT_OF[dim])) {
        const rate = rateOf(b);
        if (rate === null) continue;
        const x = r2(qtyIn((ENTRIES.get(b) as Entry).unit) * rate);
        [low, high, n] = [Math.min(low, x), Math.max(high, x), n + 1];
      }
    }
    band.low += low; band.high += high; band.lines += n > 1 ? 1 : 0;
  };
  for (const r of scope) for (const slot of R.templates[r.kind]) place(slot, r);
  for (const slot of R.templates.flat) if (!P || P.whole.includes(slot.family)) place(slot, null);

  const sections: SectionTotal[] = R.sections.filter((s) => sectionFor(s.id, kind, part, house?.floors, lifted, sunk)).map((s) => {
    const ls = lines.filter((l) => l.section === s.id);
    return { id: s.id, name: s.name, on: on(s.id), slider: s.slider, level: s.slider ? levelOf(s.id) : null, amount: r2(ls.reduce((t, l) => t + l.amount, 0)), lines: ls.length };
  });
  const byRoom = [...scope.map((r) => ({ room: r.id as string | null, name: r.name })), { room: null, name: whole }]
    .map((x) => ({ ...x, amount: r2(lines.filter((l) => l.room === x.room).reduce((t, l) => t + l.amount, 0)) }));
  const total = r2(sections.reduce((t, s) => t + s.amount, 0));
  const carpetSqft = carpetSqm * SQFT_PER_SQM;
  const roomsSqm = rooms.filter((r) => !outsideCarpet(r)).reduce((t, r) => t + r.sqm, 0), plannedSqm = own ? 0 : carpetSqm * (1 - R.shares.walls.value);
  // The kitchen or the bathrooms on their own: the cost a sq ft of their floor; painting, of the carpet area as a renovation's.
  const partSqft = P?.rooms ? scope.reduce((t, r) => t + r.sqm, 0) * SQFT_PER_SQM : 0;
  const perSqft = r2(total / (house ? house.builtSqm * SQFT_PER_SQM : partSqft || carpetSqft));
  // A shed's cost a sq ft is of its floor, as sheds are quoted; the office beside it is in the total.
  const split = { fixed: 0, movable: 0, appliance: 0 } as Record<ItemKind, number>;
  for (const l of lines) split[l.kind] = r2(split[l.kind] + l.amount);
  const cityName = R.cities.list.find((c) => c.id === input.city)?.name ?? 'Other';
  const stages = house ? stagesOf(house, sections, split, total, lines) : shed ? ownStages(R.factory.stages, sections, total) : block ? ownStages(R.commercial.stages, sections, total) : null;
  // The bar of shares: each room's share of the carpet area (the balcony is outside it), and the inside walls' (R1).
  const shares: RoomShare[] = own ? [] : [
    ...rooms.filter((r) => !outsideCarpet(r)).map((r) => ({ id: r.id, name: r.name, kind: r.kind, share: r.sqm / carpetSqm })),
    { id: 'walls', name: 'Inside walls', kind: 'walls' as const, share: R.shares.walls.value },
  ];
  const below = belowCode(rooms);
  return {
    kind, part, property: home, city: input.city as string, cityName, cityFactor: city, bhk, level, heightM: H, carpetSqm, carpetSqft,
    house, shed, block, per: house ? 'built-up' : shed ? 'shed' : block ? 'block' : partSqft ? (part as 'kitchen' | 'bathrooms') : 'carpet',
    rooms, openings, lines, unpriced, roomsSqm, plannedSqm, sections, byRoom, total, perSqft, split, stages, shares, below,
    assumptions: shed ? shedAssumed(ctx, shed, cityName, factor) : block ? blockAssumed(ctx, block, cityName, factor) : assumptions(ctx, bhk, cityName, factor),
    flags: shed ? shedFlags(ctx, shed, lines, unpriced, factor) : block ? blockFlags(ctx, block, lines, unpriced, factor) : flags(ctx, bhk, carpetSqft, lines, unpriced, factor, perSqft, roomsSqm, plannedSqm, below), ratesDate: LIBRARY_DATE,
    ...(banded ? { range: { low: r2(band.low), high: r2(band.high), lines: band.lines, of: lines.length } } : {}),
  };
}

/**
 * The choices at a level (L1): the item the family names at that level, then its other items usually at that level, each
 * priced by a unit the line's quantity can take. Ids, the level's item first.
 */
export function bandOf(fam: Family, level: Level, units: Unit[]): string[] {
  const key = `${fam.id}:${level}:${units.join(',')}`;
  let ids = BANDS.get(key);
  if (!ids) {
    const named = ladder(fam, level);
    ids = [...(named ? [named] : []), ...choices(fam.id).filter((e) => e.level === level && e.id !== named).map((e) => e.id)].filter((id) => units.includes((ENTRIES.get(id) as Entry).unit));
    BANDS.set(key, ids);
  }
  return ids;
}
// The library does not change while the page runs, so each family's choices at a level are found once.
const BANDS = new Map<string, string[]>();

/** Whether any room has a size word other than Medium. */
const worded = (rooms: Room[]) => rooms.some((r) => r.word !== null && r.word !== 'medium');
/** The Code's minimum for a kind of room in sq m, or 0 where it sets none (the passage, the balcony, a pooja room, a utility, a store); a study is habitable. */
const codeMinimum = (kind: RoomKind) => (kind === 'living' || kind === 'bedroom' || kind === 'study' ? R.minimums.habitable : kind === 'kitchen' ? R.minimums.kitchen : kind === 'bath' ? R.minimums.bath : 0);
/** The rooms below the Code's minimum, by id: the minimum in sq m. */
function belowCode(rooms: Room[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const r of rooms) { const want = codeMinimum(r.kind); if (want && r.sqm < want - 1e-9) out[r.id] = want; }
  return out;
}

/** The floors' names, for the slabs' stages. */
const FLOOR_NAMES = ['Ground floor', 'First floor', 'Second floor', 'Third floor', 'Fourth floor'];
/** A stage's share of the structure: the middle of its reported share of a house's cost, over the three middles. */
export function stageShare(id: 'foundation' | 'frame' | 'walls'): number {
  const sh = R.house.stages.shares, m = (k: 'foundation' | 'frame' | 'walls') => (sh[k][0] + sh[k][1]) / 2;
  return m(id) / (m('foundation') + m('frame') + m('walls'));
}

/** The keys of an extension's lines for the old terrace taken up (E5b), its first stage. */
export const TAKE_UP = new Set(['flat:demolish-floor:old-terrace', 'flat:debris:debris']);
/**
 * A new house's stages for a construction loan (E5): the structure split by the published shares (foundation and plinth,
 * each floor's frame and slab alike, the walls and plaster taking what is left so the three add up to the structure), then
 * the finishes, the outside works and water, and any movable items from the estimate's own lines. An extension's (E5b):
 * the old terrace taken up first, from its own lines; no foundation, so the rest of the structure goes to the frame and
 * slabs and to the walls by their two shares; the overhead tank for the water. Stages of nil are left out.
 */
function stagesOf(h: House, sections: SectionTotal[], split: Record<ItemKind, number>, total: number, lines: Line[]): Stage[] {
  const amt = (id: string) => sections.find((x) => x.id === id)?.amount ?? 0, list = R.house.stages.list;
  // A house with a lift: its stage says so, the lift being among the finishes' lines.
  const named = (id: string) => { const x = list.find((y) => y.id === id) as { id: string; name: string; what: string; lift?: string }; return { id: x.id, name: x.name, what: x.what + (h.lift && amt('lift') ? x.lift ?? '' : '') }; };
  const takeUp = h.added ? r2(lines.filter((l) => TAKE_UP.has(l.key)).reduce((t, l) => t + l.amount, 0)) : 0;
  const S = amt('structure'), rest = r2(S - takeUp);
  const frameShare = h.added ? stageShare('frame') / (stageShare('frame') + stageShare('walls')) : stageShare('frame');
  const foundation = h.added ? 0 : r2(S * stageShare('foundation')), slab = r2((rest * frameShare) / h.floors);
  const walls = r2(rest - foundation - slab * h.floors), outside = r2(amt('outside') + amt('water')), movable = split.movable;
  const finishing = r2(total - S - outside - movable);
  const floorName = (i: number) => (h.added ? (h.floors === 1 ? 'The new floor\'s roof slab' : `${['First', 'Second'][i]} new floor's ${named('slab').name}`) : h.floors === 1 ? 'Roof slab' : `${FLOOR_NAMES[i]} ${named('slab').name}`);
  const slabs = Array.from({ length: h.floors }, (_, i) => ({ id: `slab-${i + 1}`, name: floorName(i), what: named('slab').what, amount: slab }));
  const first = h.added ? { ...named('terrace'), amount: takeUp } : { ...named('foundation'), amount: foundation };
  const rows = [first, ...slabs, { ...named('walls'), amount: walls }, { ...named('finishing'), amount: finishing }, { ...named(h.added ? 'water' : 'outside'), amount: outside }, { ...named('movable'), amount: movable }];
  return rows.filter((x) => Math.abs(x.amount) >= 0.005).map((x) => ({ ...x, share: total > 0 ? x.amount / total : 0 }));
}

/** The day an item's rate was read on its page, with its parts' (E2): the latest, or none while any is unread. */
export const checkedOn = (e: Entry): string | undefined => {
  const days = [e.rate ? e.checked : '', ...(e.parts ?? []).map((p) => checkedOn(ENTRIES.get(p.id) as Entry))];
  return days.includes(undefined) ? undefined : days.filter(Boolean).sort().at(-1);
};
const partSources = (e: Entry): string[] => (e.parts ?? []).flatMap((p) => { const x = ENTRIES.get(p.id) as Entry; return [...x.src, ...partSources(x)]; });

// ---- Measuring, by the rules in engine/data/architect.json. Lengths in metres, areas in square metres. ----

const perimeter = (r: Room) => 2 * (r.l + r.b);
/** A kind of room in words, where its id is not one: "bathroom", "pooja room", "store room". */
const KIND_WORD: Partial<Record<RoomKind, string>> = { bath: 'bathroom', pooja: 'pooja room', utility: 'utility room', store: 'store room' };
const area = (o: Opening) => o.w * o.h;
const external = (o: Opening) => o.other === null || o.other === 'balcony' || o.other.startsWith('terrace-');
/** IS 1200: the area an opening takes off its own room's face. */
const ownDeduction = (o: Opening) => (area(o) <= R.is1200.noDeduction ? 0 : area(o));
/** IS 1200: the area an opening takes off the other room's face: only an opening over 3 sq m. */
const otherDeduction = (o: Opening) => (area(o) > R.is1200.oneFace ? area(o) : 0);
/** IS 1200: an opening over 3 sq m adds its reveals: the jambs and the head, and the sill of a window. */
const reveals = (o: Opening) => (area(o) > R.is1200.oneFace ? (2 * o.h + o.w + (o.door ? 0 : o.w)) * ((external(o) ? R.openings.walls.external : R.openings.walls.internal) / 1000) : 0);

function tileHeight(ctx: Ctx, r: Room): number {
  if (!ctx.on('bathrooms')) return Math.min(R.tileHeights.existing / 1000, ctx.H);
  const t = R.tileHeights.mm[ctx.levelOf('bathrooms', r) - 1];
  return t === 'ceiling' ? ctx.H : Math.min(t / 1000, ctx.H);
}
const counterRun = (r: Room) => r.l + r.b - R.kitchen.depth;
const featureArea = (r: Room, ctx: Ctx) => {
  if (!ctx.on('walls')) return 0;
  const lv = ctx.levelOf('walls', r);
  if (r.kind === 'living' && lv >= R.feature.living) return r.l * ctx.H;
  if (r.kind === 'bedroom' && r.master && lv >= R.feature.master) return r.b * ctx.H;
  return 0;
};
/** A pooja room's stone on the walls: the back wall, the longer one, floor to ceiling (R2b). */
const claddingArea = (r: Room, ctx: Ctx) => (r.kind === 'pooja' && ctx.on('walls') ? r.l * ctx.H : 0);
const bathHasCeiling = (ctx: Ctx, r: Room) => { const f = FAMILIES.get('bath-ceiling'); return ctx.on('bathrooms') && !!f && !!ladder(f, ctx.levelOf('bathrooms', r)); };
const doorsOf = (r: Room, ctx: Ctx) => ctx.openings.filter((o) => o.door && (o.room === r.id || o.other === r.id));
function ceilingCover(r: Room, lv: Level): 'none' | 'border' | 'full' {
  const spec = R.falseCeiling.byLevel[lv - 1];
  const inRooms = spec.rooms.includes(r.kind) || (spec.rooms.includes('master') && r.master);
  return inRooms ? spec.cover : 'none';
}
function wardrobeWidth(r: Room): number {
  const want = (r.master ? R.wardrobes.mainWidth : R.wardrobes.otherWidth) / 1000;
  return Math.min(want, Math.max(0, r.l - R.wardrobes.clearance / 1000));
}

/** The quantity a rule gives for a room (or the flat when `r` is null), in its base unit, and how it was worked out. */
function measure(rule: string, r: Room | null, lv: Level, ctx: Ctx): { base: number; how: string } {
  const H = ctx.H, t = (x: number) => f2(x);
  if (r === null) {
    if (ctx.shed) { const m = measureFactory(rule, ctx.shed, ctx.on('amenities')); if (m) return m; }
    if (ctx.block) { const m = measureCommercial(rule, ctx.block); if (m) return m; }
    if (ctx.house) { const m = measureHouse(rule, ctx.house, ctx); if (m) return m; }
    if (rule === 'one') return { base: 1, how: `One for the ${ctx.home}` };
    // A part's own rooms (D-UX-276), named as such; else the whole home's.
    const own = ctx.scope !== ctx.rooms, of = ctx.part === 'kitchen' ? 'the kitchen' : 'the bathrooms';
    if (rule === 'carpet') {
      if (!own) return { base: ctx.carpetSqm, how: `The carpet area: ${t(ctx.carpetSqm)} sq m` };
      const a = ctx.scope.reduce((s, x) => s + x.sqm, 0);
      return { base: a, how: `The floor of ${of}: ${t(a)} sq m` };
    }
    if (rule === 'protect') {
      const a = ctx.scope.filter((x) => x.kind !== 'bath' && x.kind !== 'balcony').reduce((s, x) => s + x.sqm, 0);
      return { base: a, how: own ? `The floor of ${of}: ${t(a)} sq m` : `The floors of the rooms, the passage and the kitchen: ${t(a)} sq m` };
    }
    if (rule === 'making-good') {
      const walls = ctx.scope.filter((x) => x.kind !== 'balcony').reduce((s, x) => s + perimeter(x) * H, 0);
      return { base: walls * R.makingGood.share, how: own ? `${R.makingGood.share * 100}% of the walls of ${of}, ${t(walls)} sq m` : `${R.makingGood.share * 100}% of the walls' ${t(walls)} sq m` };
    }
    if (rule === 'debris') {
      const baths = ctx.on('bathrooms') && ctx.kind === 'renovate' ? ctx.scope.filter((x) => x.kind === 'bath').length : 0;
      const floorSqft = ctx.on('flooring') && ctx.kind === 'renovate' ? ctx.scope.filter((x) => x.kind !== 'bath').reduce((s, x) => s + x.sqm, 0) * SQFT_PER_SQM : 0;
      const lots = baths + Math.ceil(floorSqft / R.debris.sqftPerLot - 1e-9);
      return { base: lots, how: `${baths} for the bathrooms and ${lots - baths} for ${Math.round(floorSqft)} sq ft of floor taken up` };
    }
    throw new Error(`No rule ${rule} for the whole flat`);
  }
  const P = perimeter(r), dims = `${t(r.l)} × ${t(r.b)} m`;
  switch (rule) {
    case 'floor': return { base: r.sqm, how: `${dims} floor: ${t(r.sqm)} sq m` };
    case 'floor-skirting': {
      const run = Math.max(0, P - doorsOf(r, ctx).reduce((s, o) => s + o.w, 0)), sk = run * R.skirting.m;
      return { base: r.sqm + sk, how: `${dims} floor ${t(r.sqm)} sq m, and skirting ${t(run)} m long × ${R.skirting.m} m = ${t(sk)} sq m` };
    }
    case 'paint': {
      let walls: number, how: string;
      if (r.kind === 'balcony') return { base: 0, how: '' };
      if (r.kind === 'bath') {
        const th = tileHeight(ctx, r);
        let above = P * Math.max(0, H - th);
        for (const o of ctx.openings.filter((x) => x.room === r.id && area(x) > R.is1200.noDeduction)) above -= o.w * Math.max(0, o.sill + o.h - Math.max(o.sill, th));
        walls = Math.max(0, above);
        how = `walls above the tiles: ${t(P)} m × ${t(Math.max(0, H - th))} m = ${t(walls)} sq m`;
      } else {
        const gross = P * H;
        let ded = 0, rev = 0;
        for (const o of ctx.openings) {
          if (o.room === r.id) { ded += ownDeduction(o); rev += reveals(o); } else if (o.other === r.id) ded += otherDeduction(o);
        }
        const dado = r.kind === 'kitchen' ? counterRun(r) * R.kitchen.dado : 0, feat = featureArea(r, ctx), clad = claddingArea(r, ctx);
        walls = Math.max(0, gross - ded + rev - dado - feat - clad);
        how = `walls ${t(P)} m × ${t(H)} m = ${t(gross)} sq m, less ${t(ded)} sq m of openings (IS 1200)${rev ? `, plus ${t(rev)} sq m of reveals` : ''}${dado ? `, less ${t(dado)} sq m of tiles above the counter` : ''}${feat ? `, less the ${t(feat)} sq m feature wall` : ''}${clad ? `, less the ${t(clad)} sq m of stone on the back wall` : ''}`;
      }
      const ceiling = r.kind === 'bath' && bathHasCeiling(ctx, r) ? 0 : r.sqm;
      return { base: walls + ceiling, how: `${how}; ceiling ${t(ceiling)} sq m` };
    }
    case 'cladding': { const a = claddingArea(r, ctx); return { base: a, how: `The back wall, the longer one, floor to ceiling: ${t(r.l)} × ${t(H)} m = ${t(a)} sq m` }; }
    case 'feature': { const a = featureArea(r, ctx); return { base: a, how: `${r.kind === 'living' ? 'The longer wall' : 'The wall behind the bed'}: ${t(r.kind === 'living' ? r.l : r.b)} × ${t(H)} m` }; }
    case 'false-ceiling': {
      const c = ceilingCover(r, lv), bd = R.falseCeiling.border;
      if (c === 'none') return { base: 0, how: '' };
      const a = c === 'full' ? r.sqm : r.sqm - Math.max(0, r.l - 2 * bd) * Math.max(0, r.b - 2 * bd);
      return { base: a, how: c === 'full' ? `The whole ceiling, ${dims}: ${t(a)} sq m` : `A ${bd} m border around ${dims}: ${t(a)} sq m` };
    }
    case 'cove': {
      if (ceilingCover(r, lv) === 'none') return { base: 0, how: '' };
      const i = R.falseCeiling.coveInset, len = 2 * (Math.max(0, r.l - 2 * i) + Math.max(0, r.b - 2 * i));
      return { base: len, how: `Around the ceiling ${i} m in from the walls: ${t(len)} m` };
    }
    case 'bath-tiles': {
      const th = tileHeight(ctx, r);
      let a = P * th;
      for (const o of ctx.openings.filter((x) => x.room === r.id && area(x) > R.is1200.noDeduction)) a -= o.w * Math.max(0, Math.min(o.sill + o.h, th) - o.sill);
      return { base: Math.max(0, a), how: `${t(P)} m of wall × ${t(th)} m high, less the door: ${t(Math.max(0, a))} sq m` };
    }
    case 'dado': { const run = counterRun(r), a = run * R.kitchen.dado; return { base: a, how: `${t(run)} m of counter × ${R.kitchen.dado} m: ${t(a)} sq m` }; }
    case 'wp-bath': {
      const w = R.waterproofing, a = r.sqm + P * w.upturn + w.showerWidth * (w.showerHeight - w.upturn);
      return { base: a, how: `floor ${t(r.sqm)} sq m + ${t(P)} m × ${w.upturn} m up the walls + the shower ${w.showerWidth} × ${t(w.showerHeight - w.upturn)} m: ${t(a)} sq m` };
    }
    case 'wp-balcony': { const a = r.sqm + P * R.waterproofing.balconyUpturn; return { base: a, how: `floor ${t(r.sqm)} sq m + ${t(P)} m × ${R.waterproofing.balconyUpturn} m: ${t(a)} sq m` }; }
    case 'counter-run': { const run = counterRun(r); return { base: run, how: `An L along two walls: ${t(r.l)} + ${t(r.b)} − ${R.kitchen.depth} m = ${t(run)} m` }; }
    case 'counter-top': { const run = counterRun(r), a = run * R.kitchen.depth; return { base: a, how: `${t(run)} m × ${R.kitchen.depth} m deep: ${t(a)} sq m` }; }
    case 'wardrobe': {
      const w = wardrobeWidth(r), h = lv >= R.wardrobes.fullHeightFrom ? H : R.wardrobes.height / 1000;
      return { base: w * h, how: `${t(w)} m wide × ${t(h)} m high: ${t(w * h)} sq m of front` };
    }
    case 'loft': {
      if (lv >= R.wardrobes.fullHeightFrom) return { base: 0, how: '' };
      const w = wardrobeWidth(r), h = R.wardrobes.loft / 1000;
      return { base: w * h, how: `${t(w)} m wide × ${t(h)} m: ${t(w * h)} sq m` };
    }
    case 'windows': {
      const ws = ctx.openings.filter((o) => o.room === r.id && (o.type === 'window' || o.type === 'kitchenWindow'));
      const a = ws.reduce((s, o) => s + area(o), 0);
      return { base: a, how: `${ws.length} window${ws.length === 1 ? '' : 's'} of ${t(ws[0]?.w ?? 0)} × ${t(ws[0]?.h ?? 0)} m: ${t(a)} sq m` };
    }
    case 'window-count': {
      const n = ctx.openings.filter((o) => o.room === r.id && o.type === 'window').length, w = R.openings.window;
      return { base: n, how: `${n} window${n === 1 ? '' : 's'} of ${f2(w.w / 1000)} × ${f2(w.h / 1000)} m` };
    }
    case 'shower-screen': { const s = R.showerScreen; return { base: s.w * s.h, how: `${s.w} × ${s.h} m across the shower` }; }
    case 'door': { const n = ctx.openings.filter((o) => o.room === r.id && o.type === r.kind).length; return { base: n, how: `${n} door` }; }
    // The main door, and the shoe rack beside it, in the room it opens from: an upper floor's passage has neither (D-UX-396).
    case 'main-door': { const n = ctx.openings.filter((o) => o.room === r.id && o.type === 'main').length; return { base: n, how: `The ${ctx.home}'s main door` }; }
    case 'one': return { base: 1, how: `One in ${r.name.toLowerCase()}` };
    case 'ac': {
      const n = r.kind === 'living' || r.master ? (lv >= R.ac.from ? 1 : 0) : r.kind === 'bedroom' && lv >= R.ac.allBedroomsFrom ? 1 : 0;
      return { base: n, how: `${n} split AC` };
    }
    case 'points': case 'light-points': case 'fan-points': case 'exhaust-points': {
      const p = R.points[r.kind];
      const n = rule === 'light-points' ? p.lights ?? 0 : rule === 'fan-points' ? p.fans ?? 0 : rule === 'exhaust-points' ? p.exhaust ?? 0 : pointsOf(r);
      return { base: n, how: `${n} ${rule === 'points' ? '' : `${rule.split('-')[0]} `}point${n === 1 ? '' : 's'}, by the rule for a ${KIND_WORD[r.kind] ?? r.kind}` };
    }
    case 'supply-points': case 'drain-points': {
      // A utility takes the washing machine's points from the kitchen (R2b).
      const p = (R.plumbing as Record<string, { supply: number; drain: number } | undefined>)[r.kind];
      const w = r.kind === 'kitchen' && ctx.rooms.some((x) => x.kind === 'utility') ? R.plumbing.washer : null;
      const n = p ? (rule === 'supply-points' ? p.supply - (w?.supply ?? 0) : p.drain - (w?.drain ?? 0)) : 0;
      return { base: n, how: `${n} ${rule === 'supply-points' ? 'water' : 'drainage'} point${n === 1 ? '' : 's'}${w ? ', the washing machine\'s in the utility' : ''}` };
    }
    default:
      if (rule.startsWith('unit:')) {
        const u = R.wardrobes.units[rule.slice(5)];
        if (!u) throw new Error(`No unit ${rule}`);
        if (r.kind !== u.room || lv < u.from || (u.room === 'passage' && !ctx.openings.some((o) => o.room === r.id && o.type === 'main'))) return { base: 0, how: '' };
        const a = (u.w / 1000) * (u.h / 1000);
        return { base: a, how: `${f2(u.w / 1000)} × ${f2(u.h / 1000)} m of front: ${t(a)} sq m` };
      }
      throw new Error(`No rule ${rule}`);
  }
}

/**
 * A new house's own quantities: the structure's materials by the rules of thumb a sq ft of built-up area and the stair
 * cabin (in their own units), its labour on the same area and the anti-termite treatment on the plinth, the terrace inside
 * the parapet with the upturn, the outside walls of every floor, the parapet and the cabin, and each floor's stair (its
 * railing, finish and walls). Round the plot: the compound wall, its paint, the gate and the paving. The water: the sump,
 * the overhead tank, the septic tank or the sewer connection, and the rainwater recharge pit. For an extension's floors
 * (E5b): the materials less the foundation's share, and the old terrace's finish taken up with its debris. Null for a rule
 * that is not the house's.
 */
function measureHouse(rule: string, h: House, ctx: Ctx): { base: number; how: string } | null {
  const s = R.house, t = R.openings.walls.external / 1000, built = h.builtSqm + h.cabin, sqft = built * SQFT_PER_SQM;
  const floors = `${h.floors} floor${h.floors > 1 ? 's' : ''}`, st = s.stair, stairs = `${h.floors} stair${h.floors > 1 ? 's' : ''}`;
  const cabinName = h.lift ? 'the cabin over the stair and the lift' : 'the stair cabin';
  if (rule === 'built-up') return { base: built, how: `The built-up area of ${floors}, ${f2(h.builtSqm)} sq m, and ${cabinName} on the terrace, ${f2(h.cabin)} sq m: ${f2(built)} sq m` };
  if (rule === 'plinth') return { base: h.footprint, how: `The ground floor's outline, ${f2(h.l)} × ${f2(h.b)} m: ${f2(h.footprint)} sq m` };
  if (rule.startsWith('struct:')) {
    // An extension's floors stand on the house's columns (E5b): the rules of thumb, a whole house's, less the foundation's share.
    const keep = h.added ? 1 - stageShare('foundation') : 1, what = rule.slice(7) as 'cement' | 'steel' | 'sand' | 'aggregate' | 'bricks', each = what === 'steel' ? h.steel : s.thumb[what], n = each * sqft * keep;
    const on = `${f2(sqft)} sq ft of built-up area and ${h.lift ? 'cabin' : 'stair cabin'}${h.added ? ` × ${(keep * 100).toFixed(2)}%, less the foundation and plinth's share of the structure` : ''}`;
    if (what === 'sand' || what === 'aggregate') return { base: n / CFT_PER_CUM, how: `${each} cft a sq ft × ${on} = ${f2(n)} cft = ${f2(n / CFT_PER_CUM)} cu m` };
    const word = what === 'cement' ? 'bags' : what === 'steel' ? 'kg' : 'bricks';
    return { base: n, how: `${each} ${word} a sq ft × ${on} = ${f2(n)} ${word}` };
  }
  const li = h.l - 2 * t, bi = h.b - 2 * t, inner = 2 * (li + bi), well = 2 * (st.w + st.l);
  if (rule === 'old-terrace') {
    const roof = li * bi;
    return { base: roof, how: `The old roof inside its parapet, the new floors' outline less the outer walls: ${f2(li)} × ${f2(bi)} m = ${f2(roof)} sq m` };
  }
  if (rule === 'debris' && h.added) {
    const roof = li * bi * SQFT_PER_SQM, lots = Math.ceil(roof / R.debris.sqftPerLot - 1e-9);
    return { base: lots, how: `${lots} for ${Math.round(roof)} sq ft of old terrace taken up, one for each ${R.debris.sqftPerLot} sq ft` };
  }
  if (rule === 'terrace') {
    const roof = li * bi, edge = inner * s.terraceUpturn.m;
    return { base: roof + edge, how: `The roof inside the parapet, ${f2(li)} × ${f2(bi)} m = ${f2(roof)} sq m, and ${f2(inner)} m × ${s.terraceUpturn.m} m up the parapet = ${f2(edge)} sq m` };
  }
  if (rule === 'exterior-walls') {
    // IS 1200: openings up to 3 sq m come off one face only, the inside's (as `paint` measures it), so none off the outside.
    // A lift's well stands against the stair's by its door's side, so the cabin's outline is longer by twice the well's depth.
    const round = well + (h.lift ? 2 * s.lift.d : 0), P = 2 * (h.l + h.b), up = h.floors * h.floorToFloor + s.parapet.m, cabin = round * s.cabin.h, a = P * up + inner * s.parapet.m + cabin;
    return { base: a, how: `Outside ${f2(P)} m × (${floors} × ${f2(h.floorToFloor)} m + a ${f2(s.parapet.m)} m parapet) = ${f2(P * up)} sq m, the parapet's inside ${f2(inner)} m × ${f2(s.parapet.m)} m = ${f2(inner * s.parapet.m)} sq m, and ${h.lift ? 'the outside of the cabin over the stair and the lift' : 'the stair cabin\'s outside'} ${f2(round)} m × ${f2(s.cabin.h)} m = ${f2(cabin)} sq m; openings come off the inside only (IS 1200)` };
  }
  if (rule === 'stair-railing') {
    const flight = Math.sqrt(st.going ** 2 + (h.floorToFloor / 2) ** 2), len = h.floors * (2 * flight + st.gap);
    return { base: len, how: `${stairs}, the top one to the terrace, each two flights of ${f2(flight)} m (${f2(st.going)} m along, ${f2(h.floorToFloor / 2)} m up) and ${f2(st.gap)} m at the landing: ${f2(len)} m` };
  }
  if (rule === 'stair-finish') {
    const treads = 2 * st.flight * st.going, risers = st.flight * h.floorToFloor, landing = st.landing * st.w, top = (st.l - st.going - st.landing) * st.w;
    const each = treads + risers + landing + top;
    return { base: h.floors * each, how: `${stairs}, each: treads 2 × ${f2(st.flight)} × ${f2(st.going)} m = ${f2(treads)} sq m, risers ${f2(st.flight)} m × ${f2(h.floorToFloor)} m = ${f2(risers)} sq m, the landing ${f2(st.landing)} × ${f2(st.w)} m = ${f2(landing)} sq m and the floor's landing ${f2(st.l - st.going - st.landing)} × ${f2(st.w)} m = ${f2(top)} sq m: ${f2(each)} sq m; ${f2(h.floors * each)} sq m` };
  }
  if (rule === 'stair-walls') {
    const up = h.floors * h.floorToFloor + s.cabin.h, a = well * up;
    return { base: a, how: `The stair well's walls, ${f2(well)} m round, from the ${h.added ? 'first new' : 'ground'} floor to the cabin's roof (${floors} × ${f2(h.floorToFloor)} m + ${f2(s.cabin.h)} m = ${f2(up)} m): ${f2(a)} sq m, openings not taken off` };
  }
  if (rule === 'terrace-door') return { base: 1, how: 'One, from the stair cabin to the terrace' };
  const o = s.outside, P = 2 * (h.plot.l + h.plot.b), wall = Math.max(0, P - o.gate.w);
  const plotWords = `${f2(h.plot.l)} × ${f2(h.plot.b)} m${h.plot.own ? ', your size' : ''}`;
  if (rule === 'compound-wall') return { base: wall, how: `Round the plot (${plotWords}), 2 × (${f2(h.plot.l)} + ${f2(h.plot.b)}) m = ${f2(P)} m, less the ${f2(o.gate.w)} m gate: ${f2(wall)} m` };
  if (rule === 'compound-paint') return { base: 2 * wall * o.wall, how: `Both faces of ${f2(wall)} m of wall, ${f2(o.wall)} m high: ${f2(2 * wall * o.wall)} sq m` };
  if (rule === 'gate') return { base: o.gate.w * o.gate.h, how: `A gate ${f2(o.gate.w)} m wide and ${f2(o.gate.h)} m high: ${f2(o.gate.w * o.gate.h)} sq m` };
  if (rule === 'paving') {
    const open = h.plot.sqm - h.footprint;
    return { base: Math.max(0, open), how: `The plot, ${plotWords} = ${f2(h.plot.sqm)} sq m, less the house's ${f2(h.footprint)} sq m: ${f2(open)} sq m` };
  }
  const w = s.water, x = waterOf(ctx.bhk), people = x.people, day = x.day;
  if (rule === 'sump') {
    const need = day * w.sump.days, litres = x.sump;
    return { base: litres, how: `${people} people × ${w.persons.lpcd} litres a day × ${w.sump.days} days = ${inr(need)} litres, rounded up to ${inr(litres)} litres` };
  }
  if (rule === 'tank') {
    const need = day * w.tank.days, litres = x.tank;
    return { base: litres, how: `${people} people × ${w.persons.lpcd} litres a day${w.tank.days !== 1 ? ` × ${w.tank.days} days` : ''} = ${inr(need)} litres; the next size sold, ${inr(litres)} litres` };
  }
  if (rule === 'septic') {
    const litres = ctx.input.sewer ? 0 : w.septic.litres[ctx.bhk];
    return { base: litres, how: `HouseYog's tank for a ${BHKS.find((x) => x.id === ctx.bhk)?.label}: ${inr(litres)} litres, with a soak pit` };
  }
  if (rule === 'sewer') return { base: ctx.input.sewer ? 1 : 0, how: 'One connection from the house\'s drain to the city\'s sewer' };
  if (rule === 'rwh') return { base: 1, how: 'One recharge pit with a filter, for the roof\'s water' };
  return null;
}

/** Each assumption's reason in one short sentence (NEW4), drawn from its whole reason in engine/data/architect.json; no
 * figure here that is not composed from the data. */
const REASON = {
  rooms: 'Each room at the middle of its reported size, the passage and foyer between them, sharing out your carpet area.',
  roomsTyped: 'Your sizes as typed; the other rooms, and the passage and foyer between them, keep their planned share.',
  roomsWords: 'Each room where its size word puts it, the passage and foyer between them, sharing out your carpet area.',
  baths: 'One for each bedroom, as reported layouts have.',
  height: 'Flats are usually built a little above the Code’s minimum.',
  kinds: {
    build: 'A whole new house; things often bought later start off.',
    extend: 'New floors on the house; what the house already has is not priced.',
    renovate: 'A renovation renews finishes and services; things bought separately start off.',
    interiors: 'The floors, bathrooms and services are done; interiors fit out and furnish.',
    factory: 'A shed from its footings to its site; the machinery, power and wiring are its own.',
    commercial: 'The building and its services; the tenants often do their own air conditioning and floors.',
  } as Record<WorkKind, string>,
  parts: { kitchen: 'Just the kitchen, from its floor to its paint.', bathrooms: 'Just the bathrooms, from waterproofing to fittings.', paint: 'Just the paint on the walls and ceilings.' } as Record<Part, string>,
  city: 'Labour costs differ by city; a product costs the same across India.',
  noCity: 'No reported figure for this place, so the rates stand as they are.',
  rates: 'The middle of each item’s reported price range.',
  openings: 'Usual door sizes, and windows enough to light each room.',
  points: 'Set so a home’s total falls inside the range reported for its size.',
  shape: 'An outline a little longer than wide, as on a usual plot.',
  floor: 'A slab of the usual thickness for a house’s spans.',
  plot: 'The house with the usual open space round it.',
  plotOwn: 'The size you typed.',
  thumb: 'Rules of thumb for an RCC house, until an engineer’s design.',
  thumbAdded: 'A whole house’s rules of thumb, less the foundation the new floors do without.',
  outside: 'A compound wall and gate for a car, the open ground paved.',
  water: 'Sized for the people a home of this size houses.',
  stages: 'As a construction loan pays out, stage by stage.',
  lift: 'Five floors are a high-rise by the model bye-laws, which ask for lifts at 15 m and above.',
  tall: 'A taller frame carries more, so more steel than a low house’s rule of thumb.',
  added: 'New floors stand on the house’s columns, so they need no foundation.',
  supply: 'A common house’s bore and plant; the driller’s and the installer’s quotes replace them.',
};

/**
 * The rooms as a buyer counts them (NEW4 review, point 4: "It's 2bhk how can it have 8 rooms"): "2 bedrooms, living and
 * dining, kitchen, 2 bathrooms, balcony", never one number of "rooms". The passage is priced too, and said in the reason.
 */
const COUNTED = ['bedroom', 'living', 'kitchen', 'bath', 'pooja', 'study', 'utility', 'store', 'balcony'];
export function counted(rooms: Room[]): string {
  const kinds = [...COUNTED, ...new Set(rooms.map((r) => r.kind).filter((k) => k !== 'passage' && !COUNTED.includes(k)))];
  return kinds.flatMap((k) => {
    const rs = rooms.filter((r) => r.kind === k), n = rs.length;
    if (!n) return [];
    const one = k === 'bath' ? 'bathroom' : k === 'bedroom' ? (rs[0].name === 'Room' ? 'room' : 'bedroom') : rs[0].name.replace(/\s*\(.*\)$/, '').replace(/\s+\d+$/, '').toLowerCase();
    return [k === 'bath' || k === 'bedroom' ? `${n} ${one}${n === 1 ? '' : 's'}` : n === 1 ? one : `${n} ${one.replace(/y$/, 'ie')}s`];
  }).join(', ');
}

function assumptions(ctx: Ctx, bhk: Bhk, cityName: string, factor: number | null): Assumption[] {
  const p = R.programmes[bhk], sqft = (x: number) => Math.round(x * SQFT_PER_SQM);
  const m = ctx.input.areaUnit === 'sqm', side = (x: number) => String(+(m ? x : x * FT_PER_M).toFixed(2));
  // FLOW1: the kitchen or the bathrooms on their own speak of their own rooms only; painting reaches every room.
  const P = ctx.part ? R.parts[ctx.part] : null, mine = P?.rooms ? P.assumed : undefined, rs = mine ? ctx.scope : ctx.rooms;
  const word = (r: Room) => (!r.typed && r.word && r.word !== 'medium' ? `, ${wordName(r.word)}` : '');
  const noBalcony = !mine && p.balcony > 0 && ctx.input.balcony === false ? '; no balcony, taken out' : '';
  // The unit said once, before the list (REP4): "In sq ft: Living and dining 305; Main bedroom 299; …".
  // REP4: the unit said once, before the rooms; a room on its own keeps it after its size.
  const one = rs.length === 1;
  const rooms = (one ? '' : 'In sq ft: ') + rs.map((r) => `${r.name} ${sqft(r.sqm)}${one ? ' sq ft' : ''}${r.typed ? ` (${side(r.l)} × ${side(r.b)} ${m ? 'm' : 'ft'}, your size)` : ''}${word(r)}${r.level ? `, at ${levelName(r.level)}` : ''}`).join('; ') + noBalcony;
  const own = rs.some((r) => r.typed) ? ` A size you typed is used as it is, and the other ${mine ? 'rooms of the home' : 'rooms'} keep their planned sizes.` : '';
  const words = worded(rs) ? ` ${R.sizes.why}` : '';
  const added = R.extras.filter((x) => rs.some((r) => r.kind === x.kind)), addedWhy = added.map((x) => ` ${x.why}`).join('');
  const baths = rs.filter((r) => r.kind === 'bath').length;
  const on = R.sections.filter((s) => ctx.on(s.id)).map((s) => s.name).join(', ');
  const h = ctx.house, typed = rs.filter((r) => r.typed).length;
  const can = R.sections.filter((s) => sectionFor(s.id, ctx.kind, ctx.part, h?.floors, h ? h.lift > 0 : undefined)), nOn = can.filter((s) => ctx.on(s.id)).length, off = can.length - nOn;
  return [
    ...(h ? houseAssumed(ctx, h, side, m) : []),
    { what: 'Rooms', brief: `${counted(rs)}${typed ? `; ${typed} sized by you` : ''}`, shown: rooms,
      reason: mine ? (typed ? mine.typed : words ? mine.words : mine.rooms) : typed ? REASON.roomsTyped : words ? REASON.roomsWords : REASON.rooms,
      why: `${p.why}${addedWhy}${words} ${R.shares.passage.why} ${R.shares.walls.why}${own}`, src: [...new Set([...p.src, ...added.flatMap((x) => x.src), ...R.shares.passage.src, ...(words ? R.sizes.src : [])])] },
    // The number of bathrooms, wherever the work reaches one: not for the kitchen on its own.
    ...(baths ? [{ what: 'Bathrooms', brief: `${baths}${ctx.input.baths ? ', as you chose' : ''}`, shown: `${baths}${ctx.input.baths ? ', as you chose' : ''}`, reason: ctx.input.baths ? 'As you chose.' : REASON.baths, why: R.bathrooms.why, src: R.bathrooms.src }] : []),
    heightRow(ctx.H, ctx.input.heightM !== undefined),
    sectionsRow(nOn, off, on, ctx.kind, ctx.part),
    cityRow(cityName, factor),
    ratesRow(),
    mine ? partOpenings(rs, mine.openings) : openingsRow(added),
    // Only where the work reaches the wiring: painting on its own does not.
    ...(!sectionFor('electrical', ctx.kind, ctx.part) ? [] : mine ? [partPoints(rs, mine.points)] : [pointsRow()]),
  ];
}

/** The rows that need no room and no area: one builder each, read by the whole estimate and by what is assumed so far. */
const heightRow = (H: number, given: boolean): Assumption => ({ what: 'Ceiling height', brief: `${f2(H)} m`, shown: `${f2(H)} m`, reason: given ? 'As you gave it.' : REASON.height, why: R.height.why, src: R.height.src });
const sectionsRow = (nOn: number, off: number, on: string, kind: WorkKind, part: Part | null): Assumption => ({ what: 'Sections', brief: `${nOn} on${off ? `, ${off} off` : ''}`, shown: on, reason: part ? REASON.parts[part] : REASON.kinds[kind], why: part ? R.parts[part].why : R.kinds[kind].why, src: ['own'] });
const cityRow = (cityName: string, factor: number | null): Assumption => ({ what: 'City', brief: factor === null ? `${cityName}: rates as they are` : `${cityName}: labour × ${factor.toFixed(3)}`, shown: factor === null ? `${cityName}: no city figure, so the rates are used as they are` : `${cityName}: labour and fitted rates × ${factor.toFixed(3)}`, reason: factor === null ? REASON.noCity : REASON.city, why: R.cities.why, src: R.cities.src });
const ratesRow = (): Assumption => ({ what: 'Rates', brief: `As reported, ${LIBRARY_DATE.split('-').reverse().join('-')}`, shown: `As reported on ${LIBRARY_DATE.split('-').reverse().join('-')}, the middle of each range`, reason: REASON.rates, why: LIBRARY_STATUS, src: [] });
const openingsRow = (added: { kind: ExtraKind; name: string }[]): Assumption => ({ what: 'Doors and windows', brief: 'The Code’s sizes', shown: `Main door 1000 mm, bedroom doors 900 mm, bathroom doors 750 mm${added.map((x) => `, ${x.kind === 'utility' ? 'the utility\'s opening' : `the ${x.name.toLowerCase()}'s door`} ${R.openings[x.kind].w} mm`).join('')}, all 2100 mm high; 4 × 4 ft windows, at least a tenth of each room's floor`, reason: REASON.openings, why: `${R.openings.windowShare.why}`, src: [...new Set([...R.openings.main.src, ...added.flatMap((x) => R.openings[x.kind].src), ...R.openings.windowShare.src])] });
const pointsRow = (): Assumption => ({ what: 'Electrical points', brief: 'By the room', shown: 'By the room: a 2BHK about 40, a 3BHK about 50', reason: REASON.points, why: R.points.why, src: R.points.src });

/**
 * What the estimate assumes so far (MODE4b, mended: before, the engine gave no assumption until all six answers were in).
 * Whole once the estimate works out; before that, each row that needs no missing fact, in the same words as the whole
 * estimate's: the ceiling height and the rates from the start, the sections and the openings once the work is known, the
 * city's factor once the city is. A row that needs the area, the bedrooms or the floors (the rooms, the plot, the water)
 * waits for them: nothing missing is defaulted (CLAUDE.md 14).
 */
export function assumedSoFar(input: Partial<ArchitectInput>): Assumption[] {
  const e = input.kind ? architect(input as ArchitectInput) : null;
  if (e && 'total' in e) return e.assumptions;
  const out: Assumption[] = [heightRow(input.heightM ?? R.height.m, input.heightM !== undefined)];
  const kind = input.kind, part = kind ? partOf(input as ArchitectInput) : null;
  if (kind) {
    const all = new Set(sectionsOn(input as ArchitectInput)), floors = builds(kind) ? input.floors ?? null : null;
    const can = R.sections.filter((s) => sectionFor(s.id, kind, part, floors, liftOn(input), basementsOf(input as ArchitectInput))), on = can.filter((s) => all.has(s.id));
    out.push(sectionsRow(on.length, can.length - on.length, on.map((s) => s.name).join(', '), kind, part));
  }
  if (input.city) { const f = cityFactor(input.city); out.push(cityRow(R.cities.list.find((c) => c.id === input.city)?.name ?? 'Other', f)); }
  out.push(ratesRow());
  if (kind && !(part && R.parts[part].rooms)) out.push(openingsRow([]));
  if (kind && sectionFor('electrical', kind, part) && !(part && R.parts[part].rooms)) out.push(pointsRow());
  return out;
}

/** The kitchen's or the bathrooms' own doors and windows (FLOW1): the openings of those rooms only, from the data. */
function partOpenings(rs: Room[], reason: string): Assumption {
  const O = R.openings, ft = (mm: number) => +(mm / 304.8).toFixed(1), kitchen = rs.some((r) => r.kind === 'kitchen');
  const [door, win] = kitchen ? [O.kitchen, O.kitchenWindow] : [O.bath, O.ventilator];
  const shown = kitchen
    ? `The kitchen's opening ${door.w} mm wide, ${door.h} mm high, with no door priced; a ${ft(win.w)} × ${ft(win.h)} ft window, its sill ${win.sill} mm above the floor`
    : `Each bathroom's door ${door.w} mm wide, ${door.h} mm high; a ${ft(win.w)} × ${ft(win.h)} ft ventilator, its sill ${win.sill} mm above the floor`;
  return { what: 'Doors and windows', brief: kitchen ? 'An opening and a window' : 'A door and a ventilator each', shown, reason, why: `${door.why} ${win.why}`, src: [...new Set([...door.src, ...win.src])] };
}

/** The kitchen's or the bathrooms' own electrical points (FLOW1): each room's by the rule for its kind, as its lines count them. */
const POINT_WORD: Record<string, [string, string]> = { lights: ['light', 'lights'], fans: ['fan', 'fans'], sockets: ['socket', 'sockets'], power: ['power point', 'power points'], ac: ['AC point', 'AC points'], tv: ['TV point', 'TV points'], exhaust: ['exhaust point', 'exhaust points'] };
function partPoints(rs: Room[], reason: string): Assumption {
  const kinds = [...new Set(rs.map((r) => r.kind))], total = rs.reduce((t, r) => t + pointsOf(r), 0);
  const each = kinds.map((k) => {
    const n = rs.filter((r) => r.kind === k), one = pointsOf(n[0]);
    const parts = Object.entries(R.points[k]).filter(([w, v]) => w !== 'masterExtra' && v).map(([w, v]) => `${v} ${POINT_WORD[w]?.[v === 1 ? 0 : 1] ?? w}`).join(', ');
    return `${n.length > 1 ? `${one} in each ${KIND_WORD[k] ?? k}` : `${one} in the ${KIND_WORD[k] ?? k}`}: ${parts}`;
  });
  return { what: 'Electrical points', brief: `${total} point${total === 1 ? '' : 's'}`, shown: `${each.join('; ')}${rs.length > 1 ? `; ${total} in all` : ''}`, reason, why: R.points.why, src: R.points.src };
}

/**
 * A house's bore well, its pump and its rooftop solar, when their section is on (ledger UX-27): the sizes the library
 * prices, read from its sets, so the depth and the plant are said, not left in a line. An extension keeps the house's own
 * bore, so it takes only the solar.
 */
function supplyAssumed(ctx: Ctx): Assumption[] {
  if (!ctx.on('supply')) return [];
  const set = (family: string) => ENTRIES.get(FAMILIES.get(family)?.fixed ?? '') as Entry;
  const n = (e: Entry, part: string) => e.parts?.find((p) => p.id === part)?.n ?? 0;
  const bore = set('borewell'), pump = set('pump'), solar = set('solar'), drill = ENTRIES.get('bw-drill') as Entry;
  const kw = /([\d.]+) kW/.exec(solar.name)?.[1], house = ctx.kind === 'build';
  const lc = (x: string) => x[0].toLowerCase() + x.slice(1);
  const plant = `${lc(solar.spec)}, priced before the central subsidy the owner claims once it is installed`;
  return [{
    what: house ? 'Bore well and solar' : 'Solar',
    brief: house ? `A ${n(bore, 'bw-drill')} ft bore; ${kw} kW of solar` : `${kw} kW on the new terrace`,
    reason: REASON.supply,
    shown: house ? `${bore.spec}; ${lc(pump.spec)} (${n(pump, 'pump-pipe')} ft of pipe and ${n(pump, 'pump-cable')} m of cable down the bore); ${plant}` : `${solar.spec[0]}${plant.slice(1)}`,
    why: `A bore's depth depends on the ground water where you build, and a plant's size on the roof and the bills; ours are a common house's.${house ? ` ${drill.note}` : ''} ${solar.note}`,
    src: [...new Set([...(house ? [...bore.src, ...pump.src, 'jkcement-borewell'] : []), ...solar.src, 'delhi-solar-subsidy'])],
  }];
}

/** A new house's own assumptions: its outline and stairs, the floors, the plot, the structure, the outside works, the water and the stages. */
function houseAssumed(ctx: Ctx, h: House, side: (x: number) => string, m: boolean): Assumption[] {
  const hs = R.house, th = hs.thumb, w = hs.water, sqft = (x: number) => Math.round(x * SQFT_PER_SQM);
  const area = (x: number) => (m ? `${f2(x)} sq m` : `${inr(sqft(x))} sq ft`), unit = m ? 'm' : 'ft';
  const { people, sump, tank } = waterOf(ctx.bhk);
  const pct = (x: number) => `${(x * 100).toFixed(2)}%`, P = 2 * (h.plot.l + h.plot.b), wall = Math.max(0, P - hs.outside.gate.w);
  const plot = `${side(h.plot.l)} × ${side(h.plot.b)} ${unit}, ${area(h.plot.sqm)}`;
  const steel = h.steel, tall = steel !== th.steel, ownSteel = ctx.input.steel !== undefined;
  if (h.added) {
    // An extension (E5b): the new floors on the house, no plot, outside works, sump or septic tank of its own.
    const keep = 1 - stageShare('foundation'), x = hs.extension, frame = stageShare('frame') / (stageShare('frame') + stageShare('walls'));
    const n = (k: 'cement' | 'steel' | 'sand' | 'aggregate' | 'bricks') => String(+(th[k] * keep).toFixed(2));
    return [
      { what: 'The new floors', brief: `${h.floors} new floor${h.floors > 1 ? 's' : ''}, ${sqft(h.footprint)} sq ft${h.floors > 1 ? ' each' : ''}`, reason: REASON.added, shown: `${FLOORS_ADDED[h.floors - 1].label} on the house: ${h.floors > 1 ? `${h.floors} floors, each ` : ''}${sqft(h.footprint)} sq ft, ${f2(h.l)} × ${f2(h.b)} m outside with ${R.openings.walls.external} mm outer walls, and a ${hs.stair.w} × ${hs.stair.l} m stair on each new floor, the top one rising to a ${f2(hs.cabin.h)} m cabin on the new terrace; ${sqft(h.carpetSqm)} sq ft of carpet area left for the rooms`, why: `${x.why} ${hs.stair.why} ${hs.cabin.why}`, src: [...new Set([...x.src, ...hs.stair.src, ...hs.cabin.src])] },
      { what: 'Floor to floor', brief: `${f2(h.floorToFloor)} m`, reason: REASON.floor, shown: `${f2(h.floorToFloor)} m: the ceiling and a ${hs.slab.m * 1000} mm slab; a ${f2(hs.parapet.m)} m parapet on the new terrace`, why: `${hs.slab.why} ${hs.parapet.why}`, src: [...hs.slab.src, ...hs.parapet.src] },
      { what: 'Structure', brief: 'Rules of thumb, no foundation', reason: REASON.thumbAdded, shown: `For each sq ft of built-up area and of the stair cabin, a whole house's rules of thumb less the foundation and plinth's ${pct(stageShare('foundation'))}: ${n('cement')} bags of cement, ${n('steel')} kg of steel, ${n('sand')} cft of sand, ${n('aggregate')} cft of aggregate and ${n('bricks')} bricks, and the labour by stage without the foundation's`, why: `${th.why} ${x.why}`, src: [...new Set([...th.src, ...x.src])] },
      { what: 'Water', brief: `An overhead tank of ${inr(tank)} litres`, reason: REASON.water, shown: `${people} people at ${w.persons.lpcd} litres a day: an overhead tank of ${inr(tank)} litres (a day) for the new home on the new terrace; the sump, the septic tank or sewer and the rainwater pit are the house's own`, why: `${w.persons.why} ${w.tank.why}`, src: [...new Set([...w.persons.src, ...w.tank.src])] },
      ...supplyAssumed(ctx),
      { what: 'Stages', brief: 'Terrace, frame, walls, finishes', reason: REASON.stages, shown: `The old terrace taken up first, from its own lines; no foundation, so the rest of the structure is split ${pct(frame)} to the frame and slabs, alike for each new floor, and ${pct(1 - frame)} to the walls and plaster; the finishes and the overhead tank from the estimate's own lines`, why: hs.stages.why, src: hs.stages.src },
    ];
  }
  return [
    { what: 'The house', brief: `${h.floors} floor${h.floors > 1 ? 's' : ''} of ${sqft(h.footprint)} sq ft`, reason: REASON.shape, shown: `${FLOORS[h.floors - 1].label}: ${h.floors} floor${h.floors > 1 ? 's' : ''} of ${sqft(h.footprint)} sq ft, ${f2(h.l)} × ${f2(h.b)} m outside with ${R.openings.walls.external} mm outer walls, and a ${hs.stair.w} × ${hs.stair.l} m stair on each floor, the top one rising to a ${f2(hs.cabin.h)} m cabin on the terrace${h.lift ? `; a lift's well of ${hs.lift.w} × ${hs.lift.d} m beside the stair on every floor, under the same cabin` : ''}; ${sqft(h.carpetSqm)} sq ft of carpet area left for the rooms`, why: `${hs.shape.why} ${hs.stair.why} ${hs.cabin.why}`, src: [...hs.shape.src, ...hs.stair.src, ...hs.cabin.src] },
    ...(h.lift ? [{ what: 'Lift', brief: 'One, for 6 persons', reason: REASON.lift, shown: `One passenger lift serving all ${h.floors} floors, in a well ${hs.lift.w} m wide and ${hs.lift.d} m deep beside the stair's landing: the Indian Standard's well for 6 persons, with a ${hs.lift.door} m door, a pit ${hs.lift.pit} m deep and ${hs.lift.overhead} m over the top floor; ${ctx.on('lift') ? 'priced in the Lift section at its level' : 'the Lift section is switched off, so its well is kept and the lift is not priced'}`, why: hs.lift.why, src: hs.lift.src }] : []),
    { what: 'Floor to floor', brief: `${f2(h.floorToFloor)} m`, reason: REASON.floor, shown: `${f2(h.floorToFloor)} m: the ceiling and a ${hs.slab.m * 1000} mm slab; a ${f2(hs.parapet.m)} m parapet on the terrace`, why: `${hs.slab.why} ${hs.parapet.why}`, src: [...hs.slab.src, ...hs.parapet.src] },
    { what: 'The plot', brief: `${side(h.plot.l)} × ${side(h.plot.b)} ${unit}, ${area(h.plot.sqm)}`, reason: h.plot.own ? (h.plot.fits ? REASON.plotOwn : 'The size you typed, smaller than the house’s outline.') : REASON.plot, shown: h.plot.own ? `${plot}, your size${h.plot.fits ? '' : ', smaller than the house\'s outline'}` : `${plot}: the house's outline with ${hs.plot.front} m in front, ${hs.plot.rear} m behind and ${hs.plot.side} m on each side`, why: hs.plot.why, src: hs.plot.src },
    ownSteel
      ? { what: 'Structure', brief: `Rules of thumb; ${steel} kg of steel a sq ft`, reason: 'The steel you typed; the rest by the rules of thumb.', shown: `For each sq ft of built-up area and of the cabin: ${th.cement} bags of cement, ${steel} kg of steel (your figure), ${th.sand} cft of sand, ${th.aggregate} cft of aggregate and ${th.bricks} bricks, and the labour by stage`, why: `${hs.tall.bandsWhy} ${th.why}`, src: [...new Set([...hs.tall.src, ...th.src])] }
      : tall
      ? { what: 'Structure', brief: `Rules of thumb; ${steel} kg of steel a sq ft`, reason: REASON.tall, shown: `For each sq ft of built-up area and of the cabin: ${th.cement} bags of cement, ${steel} kg of steel (a house of ${hs.tall.from} floors; ${th.steel} kg for a lower one), ${th.sand} cft of sand, ${th.aggregate} cft of aggregate and ${th.bricks} bricks, and the labour by stage`, why: `${hs.tall.why} ${th.why}`, src: [...new Set([...hs.tall.src, ...th.src])] }
      : { what: 'Structure', brief: 'Rules of thumb a sq ft', reason: REASON.thumb, shown: `For each sq ft of built-up area and of the stair cabin: ${th.cement} bags of cement, ${th.steel} kg of steel, ${th.sand} cft of sand, ${th.aggregate} cft of aggregate and ${th.bricks} bricks, and the labour by stage`, why: th.why, src: th.src },
    { what: 'Outside works', brief: 'Wall, gate and paving', reason: REASON.outside, shown: `A brick compound wall ${f2(hs.outside.wall)} m high round the plot, ${f2(wall)} m with a ${f2(hs.outside.gate.w)} m gate, painted on both faces; the open ground round the house paved, ${area(Math.max(0, h.plot.sqm - h.footprint))}`, why: hs.outside.why, src: hs.outside.src },
    { what: 'Water', brief: `${people} people; ${ctx.input.sewer ? 'the city’s sewer' : 'a septic tank'}`, reason: REASON.water, shown: `${people} people at ${w.persons.lpcd} litres a day: a sump of ${inr(sump)} litres (${w.sump.days} days), an overhead tank of ${inr(tank)} litres (a day), ${ctx.input.sewer ? 'the city\'s sewer in place of a septic tank' : `a septic tank of ${inr(w.septic.litres[ctx.bhk])} litres with a soak pit`}, and a rainwater recharge pit`, why: `${w.persons.why} ${w.sump.why} ${w.tank.why} ${w.septic.why} ${w.rwh.why}`, src: [...new Set([...w.persons.src, ...w.sump.src, ...w.tank.src, ...w.septic.src, ...w.rwh.src])] },
    ...supplyAssumed(ctx),
    { what: 'Stages', brief: 'Foundation, frame, walls', reason: REASON.stages, shown: `The structure split ${pct(stageShare('foundation'))} to the foundation and plinth, ${pct(stageShare('frame'))} to the frame and slabs, alike for each floor, and ${pct(stageShare('walls'))} to the walls and plaster; the finishes, outside works and water from the estimate's own lines`, why: hs.stages.why, src: hs.stages.src },
  ];
}

/** A factory shed's or a commercial building's stages for a construction loan's payments (EST9, EST10): each stage the
 * sections it finishes, adding up to the total. */
function ownStages(list: { id: string; name: string; what: string; sections: string[] }[], sections: SectionTotal[], total: number): Stage[] {
  const amt = (id: string) => sections.find((x) => x.id === id && x.on)?.amount ?? 0;
  return list.map((x) => ({ id: x.id, name: x.name, what: x.what, amount: r2(x.sections.reduce((t, id) => t + amt(id), 0)) }))
    .filter((x) => Math.abs(x.amount) >= 0.005).map((x) => ({ ...x, share: total > 0 ? x.amount / total : 0 }));
}

/** What a factory shed assumes (EST9): its outline, height, frame, walls, shutters, toilets, office, water and plot, each with its reason. */
function shedAssumed(ctx: Ctx, s: Shed, cityName: string, factor: number | null): Assumption[] {
  const F = R.factory, n = (x: number, one: string, many = `${one}s`) => `${x} ${x === 1 ? one : many}`;
  const can = R.sections.filter((x) => sectionFor(x.id, 'factory')), nOn = can.filter((x) => ctx.on(x.id)).length;
  const on = can.filter((x) => ctx.on(x.id)).map((x) => x.name).join(', ');
  const toilets = ctx.on('amenities'), water = ctx.on('water'), site = ctx.on('outside');
  return [
    { what: 'Shed', brief: `${f2(s.l)} × ${f2(s.w)} m`, shown: `${f2(s.l)} m long, ${f2(s.w)} m wide${s.ownWidth ? ' (your width)' : ''}; ${n(s.spans, 'span')} of ${f2(s.spanW)} m; ${s.frames} frames ${F.bay.m} m apart`,
      reason: s.ownWidth ? 'Your width; the length from your floor area.' : 'Twice as long as wide, in spans of up to 30 m, as sheds are laid out.', why: `${F.plan.why} ${F.span.why} ${F.bay.why}`, src: [...new Set([...F.plan.src, ...F.span.src, ...F.bay.src])] },
    { what: 'Height to the eaves', brief: `${f2(s.eave)} m`, shown: `${f2(s.eave)} m, the roof rising ${(F.slope.value * 100).toFixed(0)}% to the ridge`, reason: ctx.input.heightM !== undefined ? 'As you gave it.' : 'Room for racks and a forklift under the frame.', why: `${F.eave.why} ${F.slope.why}`, src: [...new Set([...F.eave.src, ...F.slope.src])] },
    { what: 'Steel frame', brief: `${F.steel.kgSqm} kg a sq m`, shown: `${F.steel.kgSqm} kg of steel a sq m of floor, pre-engineered`, reason: 'A light shed with no crane, as builders quote.', why: F.steel.why, src: F.steel.src },
    { what: 'Walls', brief: `Brick to ${F.dado.m} m`, shown: `Brick ${F.dado.thick * 1000} mm thick to ${F.dado.m} m, sheets above to the eaves`, reason: 'Brick takes the knocks at the foot; sheets are light above.', why: F.dado.why, src: F.dado.src },
    { what: 'Shutters', brief: `${s.shutters}, ${f2(s.shutterW)} × ${f2(s.shutterH)} m`, shown: `${n(s.shutters, 'rolling shutter')}, each ${f2(s.shutterW)} m wide and ${f2(s.shutterH)} m high`, reason: 'One for each 1,000 sq m of floor, at least two for a way in and out.', why: F.shutter.why, src: F.shutter.src },
    ...(toilets ? [{ what: 'Toilets', brief: `${n(s.latrines, 'latrine')}, ${n(s.urinals, 'urinal')}`, shown: `${n(s.latrinesMen, 'latrine')} for ${n(s.men, 'man', 'men')} and ${n(s.latrinesWomen, 'latrine')} for ${n(s.women, 'woman', 'women')}, ${n(s.urinals, 'urinal')} for the men; one worker in ${Math.round(1 / F.women.share)} taken as a woman`, reason: 'As the Factories Act\'s model rules ask, for men and women apart.', why: `${F.latrines.why} ${F.urinals.why} ${F.women.why}`, src: [...new Set([...F.latrines.src, ...F.urinals.src, ...F.women.src])] },
      { what: 'Office', brief: `${f2(s.officeSqm)} sq m`, shown: `${f2(s.officeSqm)} sq m across the front, with the toilets`, reason: 'A small office and the toilets in one block.', why: `${F.office.why} ${F.toilet.why}`, src: [...new Set([...F.office.src, ...F.toilet.src])] }] : []),
    ...(water ? [{ what: 'Water', brief: `${inr(s.sump)} L below, ${inr(s.tank)} L above`, shown: `A sump of ${inr(s.sump)} litres and an overhead tank of ${inr(s.tank)} litres`, reason: `${F.water.lpcd} litres a worker a day, a day's store below.`, why: F.water.why, src: F.water.src }] : []),
    ...(site ? [{ what: 'Plot', brief: `${f2(s.plot.l)} × ${f2(s.plot.b)} m`, shown: `${f2(s.plot.l)} × ${f2(s.plot.b)} m: ${F.plot.front} m in front, ${F.plot.side} m at each side, ${F.plot.rear} m behind`, reason: 'Room for a truck to turn in front and a way round the shed.', why: F.plot.why, src: F.plot.src }] : []),
    sectionsRow(nOn, can.length - nOn, on, 'factory', null),
    cityRow(cityName, factor),
    ratesRow(),
  ];
}

/** A factory shed's notes (EST9): what is not in, the rooms the Factories Act asks for by the workers, the city, the items with no rate. */
function shedFlags(ctx: Ctx, s: Shed, lines: Line[], unpriced: Unpriced[], factor: number | null): Flag[] {
  const F = R.factory, total = r2(lines.reduce((t, l) => t + l.amount, 0)), out: Flag[] = [];
  const check = (text: string, n: number) => out.push({ text, decides: true, n }), note = (text: string, n: number) => out.push({ text, decides: false, n });
  if (ctx.on('amenities') && s.workers > F.canteen.workers) check(`With more than ${F.canteen.workers} workers the Factories Act asks for a canteen (s. 46) and a lunch room (s. 47): not priced here.`, total);
  else if (ctx.on('amenities') && s.workers > F.lunch.workers) check(`With more than ${F.lunch.workers} workers the Factories Act asks for a lunch room (s. 47): not priced here.`, total);
  if (factor === null) check('No city figure for your city: the rates are used as they are.', total);
  for (const u of unpriced) check(`${u.name}: ${u.entryName} has no rate yet, so it is left out of the total.`, 0);
  // The frame's listings price it by the kg and do not say whether putting it up is in (industrial.json `peb-frame`): said, never assumed (EST9b).
  const frame = lines.filter((l) => l.family === 'peb-steel').reduce((t, l) => t + l.amount, 0);
  if (frame > 0) check('Putting up the steel frame on site may not be in its price: the makers price the frame by the kg and do not say. Ask whether erection is included.', frame);
  // The concreting labour is by the cu m and bar bending by the kg; shuttering (by the sq ft of its face) and digging the footings are not measured (EST9d).
  const footwork = lines.filter((l) => l.family === 'labour-footings').reduce((t, l) => t + l.amount, 0);
  if (footwork > 0) check('Digging the footings, the bed of plain concrete under them, filling back round them and the shuttering of the footings and the plinth beam are not in the estimate. Ask the contractor for them.', footwork);
  note('The machinery and its foundations, the power connection, the electrical panel, the wiring and the drains are not in the estimate.', total);
  note('An engineer designs the frame and the footings from the soil and the loads; these quantities are the usual ones for a light shed.', total);
  return out.sort((a, b) => Number(b.decides) - Number(a.decides) || b.n - a.n);
}

/** What a commercial building assumes (EST10): its floors and frame, the storey, basements and parking, lifts and stairs, fire
 * safety, toilets, water, façade, common areas and plot, each with its reason; the professional's own marked as theirs. */
function blockAssumed(ctx: Ctx, b: Block, cityName: string, factor: number | null): Assumption[] {
  const C = R.commercial, m = ctx.input.areaUnit === 'sqm', n = (x: number, one: string, many = `${one}s`) => `${inr(x)} ${x === 1 ? one : many}`;
  const area = (x: number) => (m ? `${f2(x)} sq m` : `${inr(Math.round(x * SQFT_PER_SQM))} sq ft`), pct = (x: number) => `${Math.round(x * 100)}%`;
  const can = R.sections.filter((x) => sectionFor(x.id, 'commercial', null, null, b.lifts > 0, b.basements)), on = can.filter((x) => ctx.on(x.id));
  const own = (typed: boolean, mine: string, rule: string) => (typed ? mine : rule), F = b.fire;
  const uses = b.holds === 'both' ? 'shops and offices' : b.holds;
  const fire = [
    'extinguishers on every floor',
    'a hose reel at each stair on every floor',
    ...(F.riser ? [`a ${F.riser === 'wet' ? 'wet riser' : 'down comer'} with a landing valve on every floor`] : []),
    ...(F.sprinkler === 'all' ? ['sprinklers throughout'] : b.basements && b.plate > C.fire.basementSqm + 1e-9 ? ['sprinklers in the basements'] : []),
    ...(F.detect ? ['smoke detectors and an alarm panel'] : F.alarm ? ['a manual alarm and its panel'] : []),
    ...(F.pumps ? ['a pump set'] : []),
    ...(F.ugL ? [`an underground tank of ${inr(F.ugL)} litres`] : []),
    ...(F.terraceL ? [`a terrace tank of ${inr(F.terraceL)} litres`] : []),
  ];
  const rows: Assumption[] = [
    { what: 'Building', brief: `${n(b.floors, 'floor')} of ${area(b.plate)}`, reason: 'Your area shared over your floors, each a rectangle with columns on a regular grid.',
      shown: `${n(b.floors, 'floor')} of ${area(b.plate)}, each ${f2(b.l)} × ${f2(b.w)} m; ${b.holds === 'both' ? (b.floors === 1 ? 'shops on half the floor, offices on the other half' : 'shops on the ground floor, offices above') : `${uses} on every floor`}`,
      why: C.plan.why, src: C.plan.src },
    { what: 'Floor to floor', brief: `${f2(b.storey)} m`, reason: own(ctx.input.heightM !== undefined, 'As you gave it.', 'Slab to slab: the clear height the bye-laws ask, with room for the beams and the ducts.'),
      shown: `${f2(b.storey)} m slab to slab, ${f2(b.height)} m to the terrace${b.tall ? `: a high-rise building, ${C.high.m} m and more` : ''}`, why: `${C.storey.why} ${C.high.why}`, src: [...new Set([...C.storey.src, ...C.high.src])] },
    { what: 'Parking', brief: `${n(b.cars, 'car space')}`, reason: own(b.ownCars, 'As you gave it.', `As the model bye-laws ask for ${uses}.`),
      shown: `${b.cars ? `${n(b.cars, 'car space')}: ` : 'No car space'}${b.carsBelow ? `${inr(b.carsBelow)} in the basement${b.basements > 1 ? 's' : ''}${b.carsOpen ? ', ' : ''}` : ''}${b.carsOpen ? `${inr(b.carsOpen)} in the open round the building` : ''}`, why: C.parking.why, src: C.parking.src },
    { what: 'Basements', brief: b.basements ? `${b.basements}, ${f2(b.deep)} m deep each` : 'None', reason: own(b.ownBasements, 'As you gave it.', b.basements ? 'As many as the cars need, the rest parked in the open.' : `Up to ${C.parking.openUpTo} cars park in the open.`),
      shown: b.basements ? `${n(b.basements, 'basement')} of ${area(b.plate)}, ${f2(b.deep)} m slab to slab, dug in soil, walls holding back the earth, tanked against water${on.some((x) => x.id === 'basement') ? '' : '; the Basement section is switched off'}` : 'No basement: the cars park in the open', why: C.basement.why, src: C.basement.src },
    { what: 'Frame', brief: `Columns ${f2(b.bay)} m apart, ${b.raft ? 'a raft' : 'footings'}`, reason: own(b.ownBay, 'Columns as far apart as you gave; the rest sized from the usual rules.', 'Sized from the usual rules; an engineer designs the real one.'),
      shown: `Columns ${f2(b.bay)} m apart, ${b.bx} × ${b.by} bays, ${b.columns} columns; slabs ${C.slab.m * 1000} mm, beams ${C.beam.b * 1000} × ${C.beam.d * 1000} mm on every column line, columns growing with the floors they carry, ${b.raft ? `a raft ${Math.round(b.footingT * 1000)} mm thick` : `footings ${Math.round(b.footingT * 1000)} mm thick`}${b.walls ? ', basement walls' : ''}: ${f2(b.concrete)} cu m of concrete`,
      why: `${C.bay.why} ${C.column.why} ${C.load.why} ${C.footing.why} ${C.steel.why}`, src: [...new Set([...C.bay.src, ...C.column.src, ...C.load.src, ...C.footing.src, ...C.steel.src])] },
    { what: 'Lifts', brief: b.lifts ? n(b.lifts, 'lift') : 'None', reason: own(b.ownLift !== null, 'As you said.', b.tall ? `The Code asks for lifts from ${C.high.m} m high.` : `Under ${C.high.m} m high, the Code asks for none.`),
      shown: b.lifts ? `${n(b.lifts, 'passenger lift')}, one for each ${inr(C.lifts.sqmPerLift)} sq m above the ground floor${b.tall ? ', one of them a fire lift' : ''}${on.some((x) => x.id === 'lift') ? '' : '; the Lift section is switched off'}` : 'No lift: stairs only', why: C.lifts.why, src: C.lifts.src },
    { what: 'Stairs', brief: n(b.stairs, 'stair'), reason: b.ownStairs ? 'As you gave it.' : b.stairs > 1 ? `Two ways out, as the Code asks of ${b.tall ? `a building ${C.high.m} m high or more` : b.plate > C.stairs.plateSqm ? `a floor over ${C.stairs.plateSqm} sq m` : 'two basements or more'}.` : 'One stair is enough for a low building with a small floor.',
      shown: `${n(b.stairs, 'stair')}, each ${C.stairs.width} m wide, from the lowest floor to the terrace`, why: C.stairs.why, src: C.stairs.src },
    { what: 'Fire safety', brief: `By the Code's table at ${f2(b.height)} m`, reason: 'As the National Building Code asks of the building\u2019s height and use.',
      shown: fire.join(', ').replace(/^./, (c) => c.toUpperCase()), why: C.fire.why, src: C.fire.src },
    { what: 'Toilets', brief: `${n(b.wcs, 'WC')}, ${n(b.urinals, 'urinal')}`, reason: 'As the Code asks for the people each floor holds.',
      shown: `${n(b.wcs, 'WC')} and ${n(b.urinals, 'urinal')} for ${n(b.persons, 'person', 'people')}, ${b.toilets.map((x) => `${x.floors > 1 ? `${x.floors} floors of ` : 'a floor of '}${x.use} at one for each ${x.per} sq m`).join('; ')}`,
      why: `${C.occupants.why} ${C.toilets.why}`, src: [...new Set([...C.occupants.src, ...C.toilets.src])] },
    { what: 'Water', brief: `${inr(b.sump)} L below, ${inr(b.tank)} L above`, reason: 'A day\u2019s water by the Code, stored below and above.',
      shown: `${inr(Math.round(b.dayLitres))} litres a day: a sump of ${inr(b.sump)} litres and an overhead tank of ${inr(b.tank)} litres, a rainwater recharge pit`, why: `${C.water.why} ${C.rwh.why}`, src: [...new Set([...C.water.src, ...C.rwh.src])] },
    { what: 'Façade', brief: `${pct(b.glazed)} glass`, reason: own(b.ownGlass, 'As you gave it.', 'A common face for offices and shops: glass for light, brick for the rest.'),
      shown: `${f2(b.facade)} sq m of outer wall: ${f2(b.glass)} sq m of glass, ${f2(b.solid)} sq m of brick, clad`, why: C.walls.why, src: C.walls.src },
    { what: 'Common areas', brief: `${pct(b.commonsShare)} of the area`, reason: own(b.ownCommons, 'As you gave it; the walls and shafts keep their share, the tenants\u2019 floors take the rest.', 'The lobbies, corridors and toilets everyone shares.'),
      shown: `${area(b.commons)} of lobbies, corridors and toilets, finished; the tenants' floors ${area(b.carpet)}, ${pct(b.carpetShare)} of the area`, why: `${C.commons.why} ${C.carpet.why}`, src: [...new Set([...C.commons.src, ...C.carpet.src])] },
    ...(ctx.on('outside') ? [{ what: 'Plot', brief: `${f2(b.plot.l)} × ${f2(b.plot.b)} m`, reason: own(b.plot.own, 'As you gave it.', 'Open space round the building as the bye-laws ask, and room for the cars in the open.'),
      shown: `${f2(b.plot.l)} × ${f2(b.plot.b)} m: ${b.plot.own ? `${f2(b.plot.open)} m open on its narrowest side` : `${b.plot.margin} m on every side${b.carsOpen ? `, and room for ${inr(b.carsOpen)} cars` : ''}`}; a compound wall and a gate, the rest paved`, why: `${C.margin.why} ${C.gate.why}`, src: [...new Set([...C.margin.src, ...C.gate.src])] }] : []),
    sectionsRow(on.length, can.length - on.length, on.map((x) => x.name).join(', '), 'commercial', null),
    cityRow(cityName, factor),
    ratesRow(),
  ];
  return rows;
}

/** A commercial building's notes (EST10): what the Code or the bye-laws decide, what is not in, the city, the items with no rate. */
function blockFlags(ctx: Ctx, b: Block, lines: Line[], unpriced: Unpriced[], factor: number | null): Flag[] {
  const C = R.commercial, total = r2(lines.reduce((t, l) => t + l.amount, 0)), out: Flag[] = [];
  const section = (id: string) => r2(lines.filter((l) => l.section === id).reduce((t, l) => t + l.amount, 0));
  const check = (text: string, n: number, field?: Flag['field']) => out.push({ text, decides: true, n, ...(field ? { field } : {}) });
  const note = (text: string, n: number) => out.push({ text, decides: false, n });
  const n0 = (x: number, one: string) => `${inr(x)} ${x === 1 ? one : `${one}s`}`;
  if (b.tall && b.ownLift === false) check(`A building ${f2(b.height)} m high is a high-rise: the Code asks for lifts, one of them a fire lift. You said no lift, so none is priced.`, total, 'lift');
  if (b.tall && b.lifts && !ctx.on('lift')) check('The Lift section is switched off: the Code asks for lifts in a high-rise building.', total, 'lift');
  if (b.ownCars && b.cars < b.ruleCars) check(`The model bye-laws ask for ${n0(b.ruleCars, 'car space')} for this building; you gave ${n0(b.cars, 'car space')}. Your city\u2019s bye-laws decide.`, section('outside') || total);
  if (b.ownStairs && b.stairs < b.ruleStairs) check(`The Code asks for two ways out of ${b.tall ? `a building ${C.high.m} m high or more` : b.plate > C.stairs.plateSqm ? `a floor over ${C.stairs.plateSqm} sq m` : 'two basements or more'}: ${b.ruleStairs} stairs. You gave ${n0(b.stairs, 'stair')}.`, total);
  if (b.plot.own && b.plot.open < b.plot.margin - 1e-9) check(`Your plot leaves ${f2(b.plot.open)} m open on its narrowest side: the bye-laws ask ${b.plot.margin} m round a building like this.`, section('outside') || total);
  const ground = b.plot.sqm - b.plate, room = Math.floor(ground / C.parking.open + 1e-9);
  if (b.plot.own && b.carsOpen > room) check(`Your plot\u2019s open ground, ${f2(ground)} sq m, has room for ${n0(room, 'car')} at ${C.parking.open} sq m each, of the ${inr(b.carsOpen)} left in the open.`, section('outside') || total);
  if (b.storey < C.storey.m - 1e-9) note(`At ${f2(b.storey)} m slab to slab, check the clear height under the beams and ducts against your city's bye-laws.`, total);
  if (factor === null) check('No city figure for your city: the rates are used as they are.', total);
  for (const u of unpriced) check(`${u.name}: ${u.entryName} has no rate yet, so it is left out of the total.`, 0);
  if (b.lifts && ctx.on('lift')) note(`The lifts are priced from listings of a whole lift for 10 to 13 persons, one of them naming 12 stops: a lift serving ${b.floors + b.basements} stops may cost more. Ask lift makers to quote; the yearly maintenance and the licence are not in.`, section('lift'));
  if (!b.plot.own && b.carsOpen > C.parking.openUpTo) note(`${inr(b.carsOpen)} cars are left to park in the open, which makes the plot ${f2(b.plot.l)} × ${f2(b.plot.b)} m: basements wider than the building, or a parking floor, would hold them instead, and are not priced here.`, section('outside'));
  if (b.fire.yard) note('The Code asks for yard hydrants round a building this high: not priced here.', section('fire'));
  note('A structural engineer designs the frame and the foundations from a soil test and the loads; these quantities are the usual ones, not a design.', section('structure'));
  note('A building like this needs the fire service\u2019s no-objection certificate, and your city\u2019s bye-laws decide the parking, the open space round it and how high it may go.', total);
  note('Not in the estimate: the transformer and power connection, a generator, a sewage treatment plant, the tenants\u2019 partitions, and the plan\u2019s approval fees.', total);
  return out.sort((a, b) => Number(b.decides) - Number(a.decides) || b.n - a.n);
}

function flags(ctx: Ctx, bhk: Bhk, carpetSqft: number, lines: Line[], unpriced: Unpriced[], factor: number | null, perSqft: number, roomsSqm: number, plannedSqm: number, below: Record<string, number>): Flag[] {
  const out: Flag[] = [];
  const sqft = (x: number) => inr(Math.round(x * SQFT_PER_SQM)), picked = worded(ctx.rooms);
  // What each flag is about, in rupees, to put the largest first: the whole estimate, a section, the rooms' items or a room's.
  const sum = (f: (l: Line) => boolean) => r2(lines.filter(f).reduce((t, l) => t + l.amount, 0));
  const total = sum(() => true), section = (id: string) => sum((l) => l.section === id), inRooms = sum((l) => l.room !== null);
  const check = (text: string, n: number, field?: Flag['field']) => out.push({ text, decides: true, n, ...(field ? { field } : {}) });
  const note = (text: string, n: number) => out.push({ text, decides: false, n });
  // FLOW1: the kitchen or the bathrooms on their own are checked in their own rooms only; painting reaches every room.
  const mine = !!(ctx.part && R.parts[ctx.part].rooms);
  for (const r of mine ? ctx.scope : ctx.rooms) {
    const want = below[r.id];
    if (want) check(r.typed
      ? `${r.name} is ${f2(r.sqm)} sq m as you sized it, below the Code's ${want} sq m.`
      : picked
        ? `${r.name} works out at ${f2(r.sqm)} sq m with the sizes picked, below the Code's ${want} sq m: make it larger, or another room smaller.`
        : `${r.name} works out at ${f2(r.sqm)} sq m, below the Code's ${want} sq m: is the carpet area right for ${BHKS.find((b) => b.id === bhk)?.label}?`, sum((l) => l.room === r.id));
  }
  if (!mine && ctx.rooms.some((r) => r.typed) && sqft(roomsSqm) !== sqft(plannedSqm)) check(`With your sizes the rooms and the passage come to ${sqft(roomsSqm)} sq ft, against the ${sqft(plannedSqm)} sq ft the carpet area leaves for them after the inside walls: check the sizes, or the carpet area.`, inRooms);
  if (ctx.on('furniture')) note(`The furniture is ${ctx.rooms.some((r) => r.kind === 'living') ? 'a sofa and a dining set for the living room, and ' : ''}a bed and a mattress for each bedroom; side tables, ${ctx.rooms.some((r) => r.kind === 'study') ? 'a chair for the study\'s desk' : 'a study desk'}, rugs and bed linen are not in yet.`, section('furniture'));
  if (ctx.on('furnishings')) note(`The soft furnishings are curtains for each window of ${ctx.rooms.some((r) => r.kind === 'living') ? 'the living room and ' : ''}the bedrooms${ctx.rooms.some((r) => r.kind === 'study') ? ' and the study' : ''}; blinds and cushions are not in yet.`, section('furnishings'));
  if (ctx.home === 'house' && !ctx.house && !ctx.part) note('A house: its rooms inside are worked out as a flat\'s of the same carpet area and bedrooms. The terrace, the outside walls, the compound and the water tank are not in this estimate yet.', total);
  if (ctx.house) {
    const h = ctx.house, riser = h.floorToFloor / (2 * (R.house.stair.treads + 1)), unit = ctx.input.areaUnit === 'sqm' ? 'm' : 'ft';
    const side = (x: number) => (unit === 'm' ? f2(x) : f2(x * FT_PER_M));
    note('The structure\'s materials and labour are rules of thumb for each sq ft of built-up area (as reported). A structural engineer\'s design and quantities replace them; more floors, poor soil or seismic zone IV or V usually need more steel. IS 456\'s lowest grade of reinforced concrete is M25 in the ground and the rain, and M30 in coastal air, as in Mumbai and Chennai (as reported).', section('structure'));
    const n = h.floors, perFloor = Math.round(carpetSqft / n), floorName = (f: number) => (f === 0 ? (h.added ? 'first new floor' : 'ground floor') : `${FLOOR_WORDS[f] ?? `floor ${f}`} floor`);
    note(n > 1
      ? `The rooms are planned floor by floor: each of the ${n} floors has ${perFloor} sq ft of carpet area (the built-up area less the outer walls${h.lift ? ', the stair and the lift' : ' and the stair'}), its rooms and its passage sharing it; the shared rooms on the ${floorName(0)}, the main bedroom on the floor above.`
      : `The rooms are planned as one home of ${Math.round(carpetSqft)} sq ft of carpet area, the built-up area less the outer walls and the stair.`, inRooms);
    for (const r of ctx.rooms.filter((x) => x.id.startsWith('terrace-'))) check(`No room is on the ${floorName(r.floor)}: its ${Math.round(r.sqm * SQFT_PER_SQM)} sq ft is priced as an open terrace (waterproofing, anti-skid tiles, a drain and a light), with a door from its passage. Add a room, or build fewer floors.`, sum((l) => l.room === r.id));
    if (!h.added && ctx.rooms.some((r) => r.id === 'balcony')) note('A ground floor has no balcony: the balcony is the sit-out at the front door, open on its other sides.', sum((l) => l.room === 'balcony'));
    if (riser > R.house.stair.riserMax + 1e-9) check(`The stairs' risers come to ${Math.round(riser * 1000)} mm, above the Code's 190 mm for a house: a floor this tall needs more steps than the rule's ${2 * (R.house.stair.treads + 1)}.`, section('exterior'), 'height');
    if (h.added) {
      // An extension (E5b): what a lender asks besides the estimate, and what stays the house's own. The cities' range is a
      // new house's, so it is not a check on the floors added.
      check('A new floor needs a structural engineer\'s certificate that the house\'s foundation, columns and beams can carry it, and the approved plan for the extension; lenders ask for both. Strengthening the house, if the engineer calls for it, is not priced.', total);
      note('Not in this estimate: the old stair cabin taken down and the old overhead tank moved; checking that the house\'s sump, septic tank or sewer, and its electricity and water connections, can serve the added home; the plan\'s approval fees, the stability certificate and the labour cess.', total);
    } else {
      if (h.lift) {
        check(`A house of ${n} floors is a high-rise by the Model Building Bye-Laws 2016 (above four storeys, or 15 m and more): your city's bye-laws decide whether it may be built on your plot, its lift and its fire safety, and a structural engineer must design its frame. This estimate counts one lift and more steel; it prices no fire safety works.`, total);
        if (ctx.on('lift')) note('The lift is priced from a cost guide\'s range for 6 to 8 passengers, not from a maker\'s quotation: ask lift makers to quote for your well, your floors and your power supply. Its yearly maintenance contract and its licence are not in this estimate.', section('lift'));
        else check('The lift is switched off: its well is still kept on every floor, and the model bye-laws ask for lifts in a building of 15 m and more.', total, 'lift');
      }
      if (!h.plot.fits) check(`Your plot, ${side(h.plot.l)} × ${side(h.plot.b)} ${unit}, is smaller than the house's outline, ${side(h.l)} × ${side(h.b)} ${unit}: check the plot's size, or the built-up area and the floors.`, section('outside'), 'plot');
      note('The compound wall runs round all four sides of the plot and the paving covers all the open ground round the house: take off a side that a neighbour\'s wall already closes, or a garden left unpaved.', section('outside'));
      note('Rainwater harvesting is one recharge pit with a filter: many cities require it on a new house and some size it by the roof, so check your city\'s rule.', section('water'));
      note('Not in this estimate yet: a borewell; the plan\'s approval fees, the labour cess and the electricity and water connections.', total);
      // The cities' range is read as a standard finish's (V1): outside it at Basic or Standard, or below it at any level,
      // the estimate is out of line and the flag goes with the answer; above it at Premium and up is to be expected.
      const c = R.cities.list.find((x) => x.id === ctx.input.city), range = R.cities.range, level = ctx.input.level as Level;
      if (c && (perSqft < c.cost[0] || perSqft > c.cost[1])) {
        const reported = `houses in ${c.name} ${range.for} are reported at ₹${inr(c.cost[0])}–${inr(c.cost[1])} a sq ft (as reported)`;
        if (perSqft < c.cost[0] || level <= range.upTo) check(`This estimate comes to ₹${inr(perSqft)} a sq ft of built-up area; ${reported}.`, total);
        else note(`At ${LEVEL_NAMES[level - 1]} this estimate comes to ₹${inr(perSqft)} a sq ft of built-up area; ${reported}, and dearer finishes cost more.`, total);
      }
    }
  }
  // A flat's usual carpet area for its bedrooms: off it, the area typed may be the wrong one (V1). A new house's rooms are
  // what its floors leave, so the range is only a note there. Within the slack, a few sq ft off, it says nothing (UX9,
  // review finding 14).
  const typical = R.programmes[bhk].typical, slack = R.checks.areaSlack / 100;
  if (typical && (carpetSqft < typical[0] * (1 - slack) || carpetSqft > typical[1] * (1 + slack))) (ctx.house ? note : check)(`A ${BHKS.find((b) => b.id === bhk)?.label} is usually ${typical[0]}–${typical[1]} sq ft of carpet area; yours is ${Math.round(carpetSqft)}.`, total);
  // The paint against the carpet area checks the sizes typed; with the rooms as planned (and a house's stair walls) it is a note.
  // Its range is a whole home's renovation: a part on its own (D-UX-276) paints some rooms, or keeps the bathrooms' tiles, so it is not checked.
  const paint = lines.filter((l) => l.family === 'paint').reduce((s, l) => s + l.qty, 0);
  const ratio = paint / carpetSqft, [lo, hi] = R.checks.paintRatio;
  if (!ctx.part && paint > 0 && (ratio < lo || ratio > hi)) (ctx.rooms.some((r) => r.typed) ? check : note)(`The walls and ceilings to paint come to ${ratio.toFixed(2)} times the carpet area, outside the usual ${lo}–${hi}: check the room sizes.`, sum((l) => l.family === 'paint'));
  if (factor === null) check('No city figure for your city: the rates are used as they are.', total);
  // An item with no rate is not in any amount: it comes after the flags with one.
  for (const u of unpriced) check(`${u.roomName}, ${u.name.toLowerCase()}: ${u.entryName} has no rate yet, so it is left out of the total.`, 0);
  // Sorted by what each is about, largest first; Array.prototype.sort is stable, so equal ones keep the order above.
  return out.sort((a, b) => b.n - a.n);
}

const money = (a: number, b: number, tol: number) => Math.abs(a - b) <= tol;
function disagreement(e: ArchitectEstimate, c: ArchitectCheck): string {
  for (const r of e.rooms) {
    const x = c.rooms.get(r.id);
    if (!x || Math.abs(x.sqm - r.sqm) > 1e-6 || Math.abs(x.len - r.l) > 1e-6 || Math.abs(x.wide - r.b) > 1e-6) return `the size of ${r.name}`;
  }
  if (c.rooms.size !== e.rooms.length) return 'the rooms';
  if (Math.abs(c.roomsSqm - e.roomsSqm) > 1e-6 || Math.abs(c.plannedSqm - e.plannedSqm) > 1e-6) return 'the area of the rooms';
  if (c.shares.size !== e.shares.length) return 'the shares of the carpet area';
  for (const x of e.shares) if (Math.abs((c.shares.get(x.id) ?? NaN) - x.share) > 1e-9) return `the share of ${x.name}`;
  if (c.lines.size !== e.lines.length) return 'the number of items';
  for (const l of e.lines) {
    const x = c.lines.get(l.key);
    if (!x) return `${l.roomName}, ${l.name}`;
    if (Math.abs(x.qty - l.qty) > 0.011) return `the quantity of ${l.roomName}, ${l.name}`;
    if (!money(x.rate, l.rate, 0.011)) return `the rate of ${l.roomName}, ${l.name}`;
    if (!money(x.amount, l.amount, 0.02 + l.rate * 0.011)) return `the amount of ${l.roomName}, ${l.name}`;
  }
  for (const s of e.sections) if (!money(s.amount, c.sections.get(s.id) ?? 0, 0.01 * (s.lines + 1) + 1e-6 * s.amount)) return `the section ${s.name}`;
  if (!money(e.total, c.total, 0.01 * (e.lines.length + 1) + 1e-6 * e.total)) return 'the total';
  for (const k of ['fixed', 'movable', 'appliance'] as ItemKind[]) {
    const n = e.lines.filter((l) => l.kind === k).length;
    if (!money(e.split[k], c.split[k], 0.01 * (n + 1) + 1e-6 * e.split[k])) return `the ${k === 'fixed' ? 'fixed works' : k === 'movable' ? 'movable items' : 'appliances'}`;
  }
  const stages = e.stages ?? [];
  if (stages.length !== c.stages.size) return 'the stages';
  for (const st of stages) if (!money(st.amount, c.stages.get(st.id) ?? NaN, 0.01 * (e.lines.length + 1) + 1e-6 * Math.abs(st.amount))) return `the stage ${st.name}`;
  if (e.range) {
    const r = c.range, tol = 0.01 * (e.range.of + 1) + 1e-6 * e.range.high;
    if (!r || r.lines !== e.range.lines || r.of !== e.range.of) return 'the items that offer a choice';
    if (!money(e.range.low, r.low, tol) || !money(e.range.high, r.high, tol)) return 'the range by the choices at the level';
  }
  return '';
}


/**
 * Each section's amount less the same section in the package (every slider, room level and own item set aside), for "₹X more
 * than the package". Worked twice: from the two estimates, and from the second computation's sections of the same two
 * inputs; blocked when they disagree.
 */
export function overPackage(input: ArchitectInput, check: typeof architectCheck = architectCheck): Record<string, number> | Needs | Blocked {
  const now = architect(input, check);
  if (!('total' in now)) return now;
  const pkgInput: ArchitectInput = { ...input, sliders: {}, items: {}, roomLevels: {} };
  const pkg = architect(pkgInput, check);
  if (!('total' in pkg)) return pkg;
  const c1 = check(input), c0 = check(pkgInput);
  const out: Record<string, number> = {};
  for (const s of now.sections) {
    const was = pkg.sections.find((x) => x.id === s.id) as SectionTotal;
    const over = r2(s.amount - was.amount), again = (c1.sections.get(s.id) ?? 0) - (c0.sections.get(s.id) ?? 0);
    if (!money(over, again, 0.01 * (s.lines + was.lines + 2) + 1e-6 * (s.amount + was.amount))) return { blocked: `The two computations disagree on the change in ${s.name}, so no figures are shown. Please report this.` };
    out[s.id] = over;
  }
  return out;
}

/** A line whose item changed, came or went: the item before and after (null when there was none, or is none). */
export interface Swap { roomName: string; name: string; from: string | null; to: string | null }
/**
 * What a change did (A8, "What changed"): the new total less the old, and the lines whose item changed, came or went;
 * and when a size word moved one room's share (R1), how much the other planned rooms changed: -0.074 for 7.4% smaller;
 * and the lines it brought in that have no rate yet, by name, left out of `by` (a city without its own sewer charge).
 */
export interface Change { by: number; swaps: Swap[]; others?: number; unpriced?: string[] }

/**
 * What a change did, from the estimate before it to the estimate after: the change in the total, worked twice (from the
 * two estimates, and from the second computation's totals of the same two inputs), and the lines whose item changed,
 * came or went. Blocked when the two computations disagree.
 */
export function changeOf(before: ArchitectInput, after: ArchitectInput, check: typeof architectCheck = architectCheck): Change | Needs | Blocked {
  const was = architect(before, check);
  if (!('total' in was)) return was;
  const now = architect(after, check);
  if (!('total' in now)) return now;
  const c0 = check(before), c1 = check(after);
  const by = r2(now.total - was.total), again = c1.total - c0.total;
  if (!money(by, again, 0.01 * (was.lines.length + now.lines.length + 2) + 1e-6 * (was.total + now.total))) return { blocked: 'The two computations disagree on what the change did, so no figures are shown. Please report this.' };
  const old = new Map(was.lines.map((l) => [l.key, l])), keys = new Set(now.lines.map((l) => l.key));
  const swaps: Swap[] = [];
  for (const l of now.lines) {
    const o = old.get(l.key);
    if (!o || o.entry !== l.entry) swaps.push({ roomName: l.roomName, name: l.name, from: o ? o.entryName : null, to: l.entryName });
  }
  for (const o of was.lines) if (!keys.has(o.key)) swaps.push({ roomName: o.roomName, name: o.name, from: o.entryName, to: null });
  // The knock-on of a size word, worked again from the second computation's rooms before and after.
  const others = knockOn(was, now);
  if (others !== undefined && othersOf(was, now).some((id) => !(Math.abs((c1.rooms.get(id)?.sqm ?? NaN) / (c0.rooms.get(id)?.sqm ?? NaN) - 1 - others) <= 1e-9)))
    return { blocked: 'The two computations disagree on how the other rooms changed, so no figures are shown. Please report this.' };
  const out = new Set(was.unpriced.map((u) => u.key)), unpriced = [...new Set(now.unpriced.filter((u) => !out.has(u.key)).map((u) => u.name))];
  return { by, swaps, ...(others !== undefined ? { others } : {}), ...(unpriced.length ? { unpriced } : {}) };
}

/** The planned rooms a change left alone: in both estimates, of the same size word, and not of the user's own size in either. */
function othersOf(was: ArchitectEstimate, now: ArchitectEstimate): string[] {
  if (was.bhk !== now.bhk || Math.abs(was.carpetSqm - now.carpetSqm) > 1e-9) return [];
  const old = new Map(was.rooms.map((r) => [r.id, r]));
  return now.rooms.filter((r) => { const o = old.get(r.id); return !!o && r.word !== null && o.word === r.word && !r.typed && !o.typed; }).map((r) => r.id);
}
/**
 * The knock-on of a size word (R1): the other planned rooms' change in size, alike for each of them since they share what is
 * left; undefined when the carpet area, the bedrooms or no other room changed, or when they did not all change alike.
 */
function knockOn(was: ArchitectEstimate, now: ArchitectEstimate): number | undefined {
  const ids = othersOf(was, now);
  if (!ids.length) return undefined;
  const size = (e: ArchitectEstimate, id: string) => (e.rooms.find((r) => r.id === id) as Room).sqm;
  const ratios = ids.map((id) => size(now, id) / size(was, id));
  if (ratios.some((x) => Math.abs(x - ratios[0]) > 1e-9) || Math.abs(ratios[0] - 1) <= 1e-12) return undefined;
  return ratios[0] - 1;
}

/** An item the drawer offers: its specification, brands and unit, and its rate for the city (null: no rate yet). */
export interface Choice { id: string; name: string; spec: string; brands: string[]; unit: Unit; level: number | null; rate: number | null; how: string[] }
/**
 * What a line can be (L1): the family's item at each of the five levels (null where it has none); the choices at each level,
 * the level's item first and then the family's other items usually at that level; and the family's items at no level that
 * no level names.
 */
export interface Choices { key: string; family: string; fixed: boolean; ladder: (Choice | null)[]; levels: Choice[][]; others: Choice[] }

/**
 * The item drawer for a line of the estimate: the family's five-level ladder, the choices at each level and every other
 * item of the family, each priced by a unit the line's quantity can take, with its rate for the city. Each rate is worked
 * twice (library.ts and architect-check.ts); a rate the two disagree on is left out as if it had none. Null for a key not
 * in the estimate.
 */
export function choicesFor(input: ArchitectInput, key: string, rate2: typeof checkRate = checkRate): Choices | null {
  const parts = key.split(':'), rule = parts.slice(2).join(':'), fam = FAMILIES.get(parts[1]);
  if (!fam || parts.length < 3) return null;
  const units = UNIT_OF[dimensionOf(rule)], city = cityFactor(input.city ?? '') ?? 1;
  const choice = (id: string): Choice | null => {
    const e = ENTRIES.get(id);
    if (!e || !units.includes(e.unit)) return null;
    const p = price(id, city, R.gst.pct, undefined, input.city), again = rate2(id, input.city);
    const ok = !!p && again !== null && Math.abs(p.rate - again) <= 0.011;
    return { id, name: e.name, spec: e.spec, brands: e.brands ?? [], unit: e.unit, level: e.level ?? null, rate: ok ? (p as { rate: number }).rate : null, how: ok ? (p as { how: string[] }).how : [] };
  };
  const ladderIds = fam.fixed ? [fam.fixed] : [1, 2, 3, 4, 5].map((lv) => ladder(fam, lv));
  const levels = ([1, 2, 3, 4, 5] as Level[]).map((lv) => bandOf(fam, lv, units).map(choice).filter((c): c is Choice => !!c));
  const banded = new Set(levels.flat().map((c) => c.id));
  const others = choices(fam.id).filter((e) => !banded.has(e.id)).map((e) => choice(e.id)).filter((c): c is Choice => !!c);
  return { key, family: fam.id, fixed: !!fam.fixed, ladder: ladderIds.map((id) => (id ? choice(id) : null)), levels, others };
}

/**
 * A line of the bill of quantities for contractors to quote (E4a, D-UX-36): one item, its rooms and its quantity summed
 * over them. `brand` when the user chose one: rooms with another brand, or none, are a line of their own. The items with no rate yet are in it too, since a
 * contractor prices them all. No rate and no amount: the bill carries no figure of ours but the quantities.
 */
export interface BillLine { entry: string; item: string; spec: string; brands: string[]; brand?: string; rooms: string[]; qty: number; unit: Unit; keys: string[] }
export interface BillSection { id: string; name: string; lines: BillLine[] }

/** The bill of quantities: the estimate's sections in order, each item once in the order first met, the priced before those with no rate yet. */
export function billOf(e: ArchitectEstimate, brands: Record<string, string> = {}): BillSection[] {
  type Part = { key: string; roomName: string; section: string; entry: string; entryName: string; spec: string; brands: string[]; qty: number; unit: Unit };
  const parts: Part[] = [...e.lines, ...e.unpriced];
  return e.sections.filter((t) => t.on).map((t) => {
    const by = new Map<string, BillLine>();
    for (const p of parts.filter((x) => x.section === t.id)) {
      const brand = brands[p.key] && p.brands.includes(brands[p.key]) ? brands[p.key] : '';
      const id = `${p.entry}|${p.unit}|${brand}`;
      const b = by.get(id) ?? { entry: p.entry, item: p.entryName, spec: p.spec, brands: p.brands, ...(brand ? { brand } : {}), rooms: [], qty: 0, unit: p.unit, keys: [] };
      if (!b.rooms.includes(p.roomName)) b.rooms.push(p.roomName);
      b.qty = r2(b.qty + p.qty);
      b.keys.push(p.key);
      by.set(id, b);
    }
    return { id: t.id, name: t.name, lines: [...by.values()] };
  }).filter((x) => x.lines.length);
}

/**
 * A line of the detailed estimate's paper (REP4, say it once): one item at one rate, its quantity and its amount summed
 * over the rooms it goes in, so the paper names each item once and never a room on every row (the rooms are the bill's).
 * The amount is the sum of the room lines' amounts, as the section's total is, so the items add to the section; it differs
 * from quantity × rate by paise of rounding only. `level` when every room takes it at the same level.
 */
export interface AbstractLine { entry: string; item: string; brand?: string; level: Level | null; qty: number; unit: Unit; rate: number; amount: number; rooms: string[]; keys: string[] }
export interface AbstractSection { id: string; name: string; amount: number; lines: AbstractLine[] }

/** The detailed estimate by item: the sections that are on, in order, each item once in the order first met. */
export function abstractOf(e: ArchitectEstimate, brands: Record<string, string> = {}): AbstractSection[] {
  return e.sections.filter((t) => t.on).map((t) => {
    const by = new Map<string, AbstractLine>();
    for (const l of e.lines.filter((x) => x.section === t.id)) {
      const brand = brands[l.key] && l.brands.includes(brands[l.key]) ? brands[l.key] : '';
      const id = `${l.entry}|${l.unit}|${brand}|${l.rate}`;
      const a = by.get(id) ?? { entry: l.entry, item: l.entryName, ...(brand ? { brand } : {}), level: l.level, qty: 0, unit: l.unit, rate: l.rate, amount: 0, rooms: [], keys: [] };
      if (a.level !== l.level) a.level = null;
      if (!a.rooms.includes(l.roomName)) a.rooms.push(l.roomName);
      a.qty = r2(a.qty + l.qty);
      a.amount = r2(a.amount + l.amount);
      a.keys.push(l.key);
      by.set(id, a);
    }
    return { id: t.id, name: t.name, amount: t.amount, lines: [...by.values()] };
  }).filter((x) => x.lines.length);
}
