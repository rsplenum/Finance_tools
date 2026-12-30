/**
 * The architect's rules that the six questions need (UXR7): the rules file's lists, what the estimate still needs, a new
 * house's outline, the programme's bedrooms and bathrooms, the size words' and levels' names. Only engine/data/architect.json,
 * never the library, so the estimate's page can ask its questions before the library loads. Pure, no DOM; architect.ts
 * re-exports all of it, so nothing that imports the engine changes.
 */
import RULES from './data/architect.json';
import { SQFT_PER_SQM } from './units';
import { least } from './util';
import type { ArchitectInput, Bhk, ExtraKind, Holds, House, Part, Rules, SizeWord, WorkKind } from './architect';

export const R = RULES as unknown as Rules;
export const LEVELS = R.levels;
export const SECTIONS = R.sections;
export const WORK_KINDS = R.kinds;
/** The parts of a home renovated on their own (D-UX-276), in the question's order. */
export const PARTS = (Object.keys(R.parts) as Part[]).map((id) => ({ id, ...R.parts[id] }));
/** The part an estimate is of: only with repair or renovate, and only a known one. */
export const partOf = (input: Pick<ArchitectInput, 'kind' | 'part'>): Part | null => (input.kind === 'renovate' && input.part && input.part in R.parts ? input.part : null);
export const CITIES = R.cities.list;
/** The four size words, in order (R1). */
export const SIZE_WORDS = R.sizes.words;
export const WORD_AT = new Map(R.sizes.words.map((w) => [w.id, w.at]));
export const BHKS: { id: Bhk; label: string }[] = [
  { id: '1RK', label: '1 RK' }, { id: '1', label: '1 BHK' }, { id: '2', label: '2 BHK' }, { id: '3', label: '3 BHK' }, { id: '4', label: '4 BHK' }, { id: '5', label: '5 BHK' },
];
/** A new house's floors (A3): the ground floor only, or up to four more; five floors are counted with a lift (EST-G4). */
export const FLOORS: { n: number; label: string }[] = [{ n: 1, label: 'Ground only' }, { n: 2, label: 'G+1' }, { n: 3, label: 'G+2' }, { n: 4, label: 'G+3' }, { n: 5, label: 'G+4' }];
/** Whether a new house of so many floors is counted with a lift: the rule's floors and up, never an extension's floors on top. */
export const lifted = (floors: number, added = false): boolean => !added && floors >= R.house.lift.from;
/** Whether a new house has a lift: the professional's own answer (UX-39.2), else the rule's floors and up; never an extension. */
export const liftOn = (input: Partial<ArchitectInput>): boolean =>
  input.kind === 'commercial' ? blockShows(input)?.lift ?? false : input.kind === 'build' && (input.lift ?? (isNum(input.floors) && lifted(input.floors)));
/** A commercial building's basements (EST10): the professional's, else as its parking asks, once its facts are in; else none. */
export const basementsOf = (input: Partial<ArchitectInput>): number | undefined => (input.kind === 'commercial' ? blockShows(input)?.basements ?? 0 : undefined);
/** The kinds of work sized by their own walk (EST9, EST10): a section with no kinds of its own is a home's, never theirs. */
export const OWN_WALK: WorkKind[] = ['factory', 'commercial'];
/** The uses a commercial building can hold (EST10). */
export const HOLDS: { id: Holds; label: string }[] = [{ id: 'shops', label: 'Shops' }, { id: 'offices', label: 'Offices' }, { id: 'both', label: 'Shops and offices' }];

/** A building's own values over the rules, Expert's (EST10, EST10b): any left out is the rule's. */
export interface BlockOwn { storey?: number; basements?: number; lift?: boolean; cars?: number; bay?: number; stairs?: number; glass?: number; commons?: number; plot?: { l: number; b: number } }
/** What a building's own values may be: wide, to catch a slip, never a rule (EST10b); the glass and the common areas as shares. */
export const BLOCK_OWN = { cars: { min: 0, max: 10000 }, bay: { min: 3, max: 15 }, stairs: { min: 1, max: 8 }, glass: { min: 0, max: 1 }, commons: { min: 0.05, max: 0.4 } };
/**
 * A commercial building's floor by use, its car spaces, basements and lifts (EST10), its stairs, floor's sides and planned plot (EST10b), as the rules give
 * them: here, so the sections it shows are known before the library loads; engine/commercial.ts sizes the rest from them.
 * The ground floor holds the shops of a building of both; on one floor, half of it.
 */
export function blockBasics(sqm: number, floors: number, holds: Holds, own: BlockOwn = {}) {
  const C = R.commercial, plate = sqm / floors, storey = own.storey ?? C.storey.m, height = floors * storey, tall = height >= C.high.m - 1e-9;
  const shopSqm = holds === 'shops' ? sqm : holds === 'both' ? (floors === 1 ? plate / 2 : plate) : 0, officeSqm = sqm - shopSqm;
  const P = C.parking, ruleCars = Math.ceil((shopSqm * P.shops + officeSqm * P.offices) / 100 - 1e-9), cars = own.cars ?? ruleCars;
  const basements = own.basements ?? (cars <= P.openUpTo ? 0 : Math.min(C.basement.max, Math.ceil(((cars - P.openUpTo) * P.basement) / plate - 1e-9)));
  const carsBelow = Math.min(cars, Math.floor((basements * plate) / P.basement + 1e-9)), carsOpen = cars - carsBelow;
  const ruleStairs = tall || plate > C.stairs.plateSqm || basements >= 2 ? 2 : 1, stairs = own.stairs ?? ruleStairs;
  // The floor a rectangle of the plan's ratio, its length the longer side; the plot round it with the margin, lengthened for the open cars.
  const w = Math.sqrt(plate / C.plan.ratio), l = plate / w, margin = tall || plate > C.stairs.plateSqm ? C.margin.high : C.margin.m;
  const pb = w + 2 * margin, planned = { l: l + 2 * margin + (carsOpen * P.open) / pb, b: pb };
  return { plate, storey, height, tall, shopSqm, officeSqm, ruleCars, cars, basements, carsBelow, carsOpen, lift: own.lift ?? tall, ruleStairs, stairs, w, l, margin, planned };
}
/** A commercial building's basics from an input, or null while its area, floors or use is missing or out of bounds. */
export function blockShows(input: Partial<ArchitectInput>): ReturnType<typeof blockBasics> | null {
  if (input.kind !== 'commercial' || blockNeeds({ ...input, city: 'x', level: 1 } as ArchitectInput).length) return null;
  const sqm = input.areaUnit === 'sqm' ? (input.area as number) : (input.area as number) / SQFT_PER_SQM;
  return blockBasics(sqm, input.floors as number, input.holds as Holds, blockOwn(input));
}
/** A building's own values from an input (EST10b): the floor to floor, the basements, the lift, the cars, the grid, the stairs, the glass, the common areas and the plot. */
export function blockOwn(input: Partial<ArchitectInput>): BlockOwn {
  return { storey: input.heightM, basements: input.basements, lift: input.lift, cars: input.cars, bay: input.bayM, stairs: input.stairs, glass: input.glassShare, commons: input.commonsShare, plot: input.plot };
}
/** The kg of steel for each sq ft of a house of so many floors: the tall house's rule from its floors up, else the rule of thumb. */
export const steelFor = (floors: number, added = false): number => (!added && floors >= R.house.tall.from ? R.house.tall.steel : R.house.thumb.steel);
/** The steel a sq ft that fits a house of so many floors: the band the rules give (`house.tall.bands`). */
export function steelBand(floors: number): { low: number; high: number } {
  const band = R.house.tall.bands.find((b) => b.upTo === undefined || floors <= b.upTo) ?? R.house.tall.bands[R.house.tall.bands.length - 1];
  return { low: band.low, high: band.high };
}
/** An extension's floors being added on top (E5b): one or two. */
export const FLOORS_ADDED: { n: number; label: string }[] = R.house.extension.floors.map((n) => ({ n, label: n === 1 ? 'One floor' : 'Two floors' }));
/** Whether a kind of work builds a house's floors: a new house, or an extension's floors on top. */
export const builds = (kind?: WorkKind) => kind === 'build' || kind === 'extend';

/** The sides a room's own size can take, in metres. */
export const ROOM_SIDE = { min: 0.3, max: 30 };
/** The rooms a home may add (R2b), in the order they are planned and offered. */
export const EXTRAS: ExtraKind[] = R.extras.map((x) => x.kind);
/** How many bathrooms a home can take (R2). */
export const BATHS = { min: 1, max: 8 };
/** The sides a plot can take, in metres. */
export const PLOT_SIDE = { min: 3, max: 300 };
/** The steel a sq ft a box takes, in kg: wide, to catch a slip, never a rule; what fits the floors is `R.house.tall.bands` (UX-39.3). */
export const STEEL = { min: 1, max: 10 };

export const LEVEL_NAMES = R.levels.map((l) => l.name);

export const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** The city's factor: the middle of its construction cost against the average of the listed cities' middles. Null for a place not listed. */
export function cityFactor(id: string): number | null {
  const c = R.cities.list.find((x) => x.id === id);
  if (!c) return null;
  const mids = R.cities.list.map((x) => (x.cost[0] + x.cost[1]) / 2);
  return (c.cost[0] + c.cost[1]) / 2 / (mids.reduce((t, m) => t + m, 0) / mids.length);
}

/** A size word, or Medium for none or one not known. */
export const wordOf = (w: string | undefined): SizeWord => (w !== undefined && WORD_AT.has(w as SizeWord) ? (w as SizeWord) : 'medium');
/** A room's size on its reported range at a size word, in sq ft: the bottom plus the word's share of the range's width (R1). */
export const sizeAt = (range: [number, number], w: SizeWord) => range[0] + (WORD_AT.get(w) as number) * (range[1] - range[0]);

/** The ids of a BHK's bedrooms, the main one first: bedroom-1, bedroom-2… */
export const bedroomsOf = (bhk: Bhk): string[] => R.programmes[bhk].rooms.filter((r) => r.kind === 'bedroom').map((_, i) => `bedroom-${i + 1}`);
/** The programme's bathrooms (R2): each the id of the bedroom it is attached to (the main bedroom's for one marked attached), or null. */
export function bathsOf(bhk: Bhk): (string | null)[] {
  const p = R.programmes[bhk], main = p.rooms.filter((r) => r.kind === 'bedroom').findIndex((r) => r.master);
  return p.rooms.filter((r) => r.kind === 'bath').map((r) => (r.attached ? `bedroom-${main + 1}` : null));
}

/**
 * A new house's outline from its built-up area (sq m) and floors: each floor a rectangle of the rule's proportions, its
 * outer walls one brick thick, and a stair well on each floor, the top one rising to a cabin on the terrace; a house of
 * five floors has a lift's well on each floor too, under the same cabin (EST-G4). The carpet area left for the rooms is
 * the built-up area less the outer walls', the stairs' and the lift's footprints (A5, A13). The plot is
 * the user's, or the outline with the rule's margins round it (E5).
 */
export function houseOf(builtSqm: number, floors: number, H: number, own?: { l: number; b: number }, added = false, mine: { lift?: boolean; steel?: number } = {}): House {
  const s = R.house, t = R.openings.walls.external / 1000, m = s.plot;
  const footprint = builtSqm / floors, l = Math.sqrt(footprint * s.shape.aspect), b = footprint / l;
  const wall = 2 * t * (l + b) - 4 * t * t, stair = s.stair.w * s.stair.l, lift = !added && (mine.lift ?? lifted(floors, added)) ? s.lift.w * s.lift.d : 0;
  const pl = own ? Math.max(own.l, own.b) : l + m.front + m.rear, pb = own ? Math.min(own.l, own.b) : b + 2 * m.side;
  const plot = { l: pl, b: pb, sqm: pl * pb, own: !!own, fits: l <= pl + 1e-9 && b <= pb + 1e-9 };
  return { floors, added, steel: mine.steel ?? steelFor(floors, added), builtSqm, footprint, l, b, wall, stair, lift, carpetSqm: builtSqm - floors * (wall + stair + lift), floorToFloor: H + s.slab.m, cabin: stair + lift, plot };
}

/**
 * The least built-up area (sq m) a house of these floors can have: below it the outer walls, stairs and lift take more
 * than half, the test architectNeeds makes. The carpet's share grows with the area (the walls with its root, the stairs
 * fixed), so the search finds the one edge (EDGE2: said at the box as it is typed, with the least that fits).
 */
export function leastBuiltSqm(floors: number, H: number, added = false, mine: { lift?: boolean; steel?: number } = {}): number | undefined {
  return least(1, 1e6, (sqm) => houseOf(sqm, floors, H, undefined, added, mine).carpetSqm >= sqm / 2);
}

/** The largest number of workers the factory shed's rules are read for (EST9). */
export const WORKERS = { min: 1, max: 10000 };
/** The least floor a shed can have: its narrowest width, twice as long (EST9). */
export const SHED_LEAST_SQM = R.factory.plan.ratio * R.factory.plan.minW ** 2;
/** The largest floor read as one shed (EST9b): a bound, so a slip of the keys is asked again. */
export const SHED_MOST_SQM = R.factory.plan.maxSqm;
const indian = (n: number) => String(n).replace(/(\d)(?=(\d\d)+\d$)/g, '$1,');
/** What a factory shed still needs (EST9): the city, its floor area, its workers and the level; its height and width only when given. */
function shedNeeds(input: ArchitectInput): string[] {
  const needs: string[] = [], F = R.factory, sqm = isNum(input.area) ? (input.areaUnit === 'sqm' ? input.area : input.area / SQFT_PER_SQM) : NaN;
  if (!input.city) needs.push('City');
  if (!(sqm > 0)) needs.push('The shed\'s floor area');
  else if (sqm < SHED_LEAST_SQM - 1e-9) needs.push(input.areaUnit === 'sqm' ? `A shed floor of at least ${SHED_LEAST_SQM} sq m` : `A shed floor of at least ${Math.ceil(SHED_LEAST_SQM * SQFT_PER_SQM)} sq ft`);
  else if (sqm > SHED_MOST_SQM + 1e-9) needs.push(input.areaUnit === 'sqm' ? `A shed floor of at most ${indian(SHED_MOST_SQM)} sq m` : `A shed floor of at most ${indian(Math.floor(SHED_MOST_SQM * SQFT_PER_SQM))} sq ft`);
  const w = input.workers;
  if (w === undefined) needs.push('Number of workers');
  else if (!(isNum(w) && Number.isInteger(w) && w >= WORKERS.min && w <= WORKERS.max)) needs.push(`Workers from ${WORKERS.min} to ${String(WORKERS.max).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}, a whole number`);
  if (!input.level || !(input.level >= 1 && input.level <= 5)) needs.push('Level of finish');
  if (input.heightM !== undefined && !(isNum(input.heightM) && input.heightM >= F.eave.min && input.heightM <= F.eave.max)) needs.push(`A height to the eaves from ${F.eave.min} to ${F.eave.max} m`);
  if (input.widthM !== undefined && sqm > 0) {
    const most = sqm / F.plan.minW;
    if (!(isNum(input.widthM) && input.widthM >= F.plan.minW && input.widthM <= most + 1e-9)) needs.push(`A width from ${F.plan.minW} to ${Math.floor(most * 100) / 100} m`);
  }
  return needs;
}
/** What a commercial building still needs (EST10): the city, its built-up area above the ground, its floors, what it holds and the
 * level; its storey height, basements and lift only when given. */
function blockNeeds(input: ArchitectInput): string[] {
  const needs: string[] = [], C = R.commercial, sqm = isNum(input.area) ? (input.areaUnit === 'sqm' ? input.area : input.area / SQFT_PER_SQM) : NaN;
  const n = input.floors, nOk = isNum(n) && Number.isInteger(n) && n >= C.floors.min && n <= C.floors.max;
  if (!input.city) needs.push('City');
  if (!(sqm > 0)) needs.push('The built-up area of all floors above the ground');
  if (!nOk) needs.push(n === undefined ? 'Number of floors' : `Floors from ${C.floors.min} to ${C.floors.max}, a whole number`);
  if (sqm > 0 && nOk && sqm / (n as number) < C.least.plate - 1e-9) {
    const least = C.least.plate * (n as number);
    needs.push(input.areaUnit === 'sqm' ? `A built-up area of at least ${least} sq m for ${n} floors` : `A built-up area of at least ${Math.ceil(least * SQFT_PER_SQM).toLocaleString('en-IN')} sq ft for ${n} floors`);
  }
  if (!input.holds || !HOLDS.some((h) => h.id === input.holds)) needs.push('Use of the building: shops, offices or both');
  if (!input.level || !(input.level >= 1 && input.level <= 5)) needs.push('Level of finish');
  if (input.heightM !== undefined && !(isNum(input.heightM) && input.heightM >= C.storey.min && input.heightM <= C.storey.max)) needs.push(`A floor-to-floor height from ${C.storey.min} to ${C.storey.max} m`);
  if (input.basements !== undefined && !(isNum(input.basements) && Number.isInteger(input.basements) && input.basements >= 0 && input.basements <= C.basement.max)) needs.push(`Basements from 0 to ${C.basement.max}, a whole number`);
  if (input.lift !== undefined && typeof input.lift !== 'boolean') needs.push('The lift: in or out');
  // Expert's own values (EST10b), each within its slip-catching bounds; the plot must hold a floor of the building.
  const O = BLOCK_OWN, within = (x: unknown, b: { min: number; max: number }, whole = false) => isNum(x) && x >= b.min - 1e-9 && x <= b.max + 1e-9 && (!whole || Number.isInteger(x));
  if (input.cars !== undefined && !within(input.cars, O.cars, true)) needs.push(`Car spaces from ${O.cars.min} to ${O.cars.max.toLocaleString('en-IN')}, a whole number`);
  if (input.bayM !== undefined && !within(input.bayM, O.bay)) needs.push(`Columns from ${O.bay.min} to ${O.bay.max} m apart`);
  if (input.stairs !== undefined && !within(input.stairs, O.stairs, true)) needs.push(`Stairs from ${O.stairs.min} to ${O.stairs.max}, a whole number`);
  if (input.glassShare !== undefined && !within(input.glassShare, O.glass)) needs.push(`Glass from ${Math.round(O.glass.min * 100)}% to ${Math.round(O.glass.max * 100)}% of the outer walls`);
  if (input.commonsShare !== undefined && !within(input.commonsShare, O.commons)) needs.push(`Common areas from ${Math.round(O.commons.min * 100)}% to ${Math.round(O.commons.max * 100)}% of the area`);
  if (input.plot) {
    const side = (x: unknown) => within(x, PLOT_SIDE), w = sqm > 0 && nOk ? Math.sqrt(sqm / (n as number) / C.plan.ratio) : 0, l = w ? sqm / (n as number) / w : 0;
    if (!side(input.plot.l) || !side(input.plot.b)) needs.push(`Each side of the plot from ${PLOT_SIDE.min} to ${PLOT_SIDE.max} m`);
    else if (w && (Math.max(input.plot.l, input.plot.b) < l - 1e-9 || Math.min(input.plot.l, input.plot.b) < w - 1e-9)) needs.push(`A plot of at least ${l.toFixed(2)} × ${w.toFixed(2)} m, to hold a floor of the building`);
  }
  return needs;
}
export function architectNeeds(input: ArchitectInput): string[] {
  if (input.kind === 'factory') return shedNeeds(input);
  if (input.kind === 'commercial') return blockNeeds(input);
  const needs: string[] = [];
  const build = builds(input.kind), extend = input.kind === 'extend', most = extend ? Math.max(...R.house.extension.floors) : FLOORS.length;
  const floorsOk = isNum(input.floors) && Number.isInteger(input.floors) && input.floors >= 1 && input.floors <= most;
  if (!input.kind || !(input.kind in R.kinds)) needs.push('Type of work: build a new house, add a floor or rooms, repair or renovate, interiors, a factory shed or a commercial building');
  if (input.part !== undefined && !partOf(input)) needs.push(`One part with repair or renovate: ${PARTS.map((x) => x.label.toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' or $1')}`);
  if (build && !floorsOk) needs.push(extend ? 'Number of floors being added' : 'Number of floors');
  if (!input.city) needs.push('City');
  const areaOk = isNum(input.area) && input.area > 0;
  if (!areaOk) needs.push(extend ? 'The built-up area being added' : build ? 'The built-up area of all floors' : 'The carpet area');
  if (!input.bhk || !(input.bhk in R.programmes)) needs.push('Number of bedrooms');
  if (!input.level || !(input.level >= 1 && input.level <= 5)) needs.push('Level of finish');
  const heightOk = input.heightM === undefined || (input.heightM >= 2 && input.heightM <= 6);
  if (!heightOk) needs.push('A ceiling height from 2 to 6 m');
  const side = (x: unknown) => isNum(x) && x >= ROOM_SIDE.min && x <= ROOM_SIDE.max;
  if (Object.values(input.rooms ?? {}).some((x) => !side(x?.l) || !side(x?.b))) needs.push(`Each side of a room from ${ROOM_SIDE.min} to ${ROOM_SIDE.max} m`);
  if (Object.values(input.roomLevels ?? {}).some((x) => ![1, 2, 3, 4, 5].includes(x))) needs.push('A room\'s level from 1 to 5');
  if (Object.values(input.roomWords ?? {}).some((x) => !WORD_AT.has(x))) needs.push(`A room\'s size: ${R.sizes.words.map((w) => w.name).join(', ').replace(/, ([^,]*)$/, ' or $1')}`);
  if (input.baths !== undefined && input.bhk && input.bhk in R.programmes) {
    const beds = new Set(bedroomsOf(input.bhk)), of = Array.isArray(input.baths) ? input.baths.filter((x) => x !== null) : [];
    const ok = Array.isArray(input.baths) && input.baths.length >= BATHS.min && input.baths.length <= BATHS.max
      && of.every((x) => typeof x === 'string' && beds.has(x)) && new Set(of).size === of.length;
    if (!ok) needs.push(`Bathrooms from ${BATHS.min} to ${BATHS.max}, each common or attached to one of the home\'s bedrooms, one to a bedroom`);
  }
  if (input.balcony !== undefined && typeof input.balcony !== 'boolean') needs.push('The balcony: in or out');
  if (input.extras !== undefined && !(Array.isArray(input.extras) && input.extras.every((x) => EXTRAS.includes(x)) && new Set(input.extras).size === input.extras.length))
    needs.push(`The added rooms: ${R.extras.map((x) => x.name.toLowerCase()).join(', ')}, each at most once`);
  const plotSide = (x: unknown) => isNum(x) && x >= PLOT_SIDE.min && x <= PLOT_SIDE.max;
  if (input.lift !== undefined && typeof input.lift !== 'boolean') needs.push('The lift: in or out');
  if (input.steel !== undefined && !(isNum(input.steel) && input.steel >= STEEL.min && input.steel <= STEEL.max)) needs.push(`Steel from ${STEEL.min} to ${STEEL.max} kg a sq ft`);
  if (input.plot && (!plotSide(input.plot.l) || !plotSide(input.plot.b))) needs.push(`Each side of the plot from ${PLOT_SIDE.min} to ${PLOT_SIDE.max} m`);
  if (build && floorsOk && areaOk && heightOk) {
    const sqm = input.areaUnit === 'sqm' ? (input.area as number) : (input.area as number) / SQFT_PER_SQM;
    const h = houseOf(sqm, input.floors as number, input.heightM ?? R.height.m, undefined, extend, { lift: input.lift, steel: input.steel });
    if (h.carpetSqm < sqm / 2) needs.push(`A larger built-up area${h.floors > 1 ? ' or fewer floors' : ''}: the outer walls and stairs of ${h.floors} floor${h.floors > 1 ? 's' : ''} take more than half of the area, so too little is left for the rooms`);
  }
  return needs;
}

/** A size word's name: "Above medium". */
export const wordName = (w: SizeWord) => R.sizes.words.find((x) => x.id === w)?.name ?? '';

/** A level's name; a factory shed's own where it has one (EST9c: a shed is not Luxury or Bespoke). */
export const levelName = (n: number, kind?: string) => (kind === 'factory' ? R.levels[n - 1]?.shedName : undefined) ?? LEVEL_NAMES[n - 1] ?? '';

/** Whether a section shows for a kind of work, before any part (the lift only for a house of its floors, or a commercial
 * building with lifts; the basement works only for one with basements, EST10). */
const shownFor = (id: string, kind: WorkKind, floors?: number | null, lift?: boolean, basements?: number) => {
  const s = R.sections.find((x) => x.id === id);
  return !!s && (!s.kinds ? !OWN_WALK.includes(kind) : s.kinds.includes(kind)) && (!s.floors || (lift ?? (floors ?? 0) >= s.floors)) && (!s.below || (basements ?? 0) > 0);
};
/** A tier of how much work (ledger UX-26.2): its id, name, what it takes in, and the sections it switches on; `just` marks
 * a part of the work people ask for alone (UX-27), never one of the four that each take in the one before. */
export interface ExtentRule { id: string; name: string; means: string; on: string[]; just?: boolean }
/** The tiers of how much work for a kind, its four first, then the parts alone; none for one part of a renovation, which is
 * its own extent. */
export function extentsOf(kind?: WorkKind, part?: Part | null): ExtentRule[] {
  if (!kind || part) return [];
  const just = R.extents.just.filter((t) => t.kinds.includes(kind)).map((t) => ({ id: t.id, name: t.name, means: t.meansBy?.[kind] ?? t.means, on: t.on, just: true }));
  return [...R.extents[kind === 'extend' ? 'build' : kind], ...just];
}
/** A tier as the sections record the estimate reads: every section shown for the kind, on or off; a commercial building's
 * lift and basement works as its input has them (EST10). */
export function extentSections(kind: WorkKind, tier: ExtentRule, floors?: number | null, input?: Partial<ArchitectInput>): Record<string, boolean> {
  const block = kind === 'commercial' && input ? { lift: liftOn(input), below: basementsOf(input) } : null;
  return Object.fromEntries(SECTIONS.filter((s) => shownFor(s.id, kind, floors, block?.lift, block?.below)).map((s) => [s.id, tier.on.includes(s.id)]));
}
