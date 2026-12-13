/**
 * A commercial building of shops, offices or both (EST10, Rahul 13-12-2026): its floors, frame, basements, parking, lifts,
 * stairs, fire safety, toilets and water, and the quantities of each `com:` rule, taken off as a quantity surveyor takes them
 * from a framed building's drawings. Every figure comes from the `commercial` block of engine/data/architect.json, each with
 * its source and reason (the National Building Code 2016, the Model Building Bye-Laws 2016, IS 2190, or our own); the
 * built-up area, the floors and what the building holds are the user's. Pure, no DOM; architect.ts prices the quantities and
 * engine/commercial-check.ts works them out a second way.
 */
import RULES from './data/architect.json';
import type { Holds, Rules } from './architect';
import { blockBasics, type BlockOwn } from './architect-rules';
import { inr } from './util';

const B = (RULES as unknown as Rules).commercial;
const f2 = (x: number) => x.toFixed(2);
const up = (x: number) => Math.ceil(x - 1e-9);
const pct = (x: number) => `${(x * 100).toFixed(0)}%`;

export type { Holds };
type Use = 'shops' | 'offices';
type Band = CommercialRules['fire']['bands']['business'][number];

/** The fire safety the building's height asks, as Table 7 of the National Building Code: offices' and shops' both met. */
export interface Fire { riser: 'wet' | 'down' | null; yard: boolean; sprinkler: 'all' | 'basement'; alarm: boolean; detect: boolean; ugL: number; terraceL: number; basementL: number; pumps: boolean; uses: Use[] }
/** A storey's toilets: its people by the Code's occupant load, the men and women, and the fittings each use asks. */
export interface Toilets { use: Use; sqm: number; per: number; persons: number; men: number; women: number; wcs: number; urinals: number; floors: number }

/** A commercial building: lengths in metres, areas in sq m, volumes in cu m; each figure as the rules give it from the user's area, floors and use. */
export interface Block {
  sqm: number; floors: number; holds: Holds; basements: number; ownBasements: boolean; storey: number; deep: number;
  /** Its height to the terrace, and whether the Code takes it as high-rise (15 m and up). */
  height: number; tall: boolean;
  /** A floor: its area, its sides (the longer its length), the columns' spacing (the user's or the rule's), the bays each way and the columns. */
  plate: number; w: number; l: number; bay: number; ownBay: boolean; bx: number; by: number; columns: number; around: number;
  /** The floor area above the ground holding shops and offices, the tenants' carpet area and the common areas, and their shares of
   * the area: the common areas' the user's or the rule's, the walls and shafts keeping theirs, the tenants' the rest (EST10b). */
  shopSqm: number; officeSqm: number; carpet: number; commons: number; carpetShare: number; commonsShare: number; ownCommons: boolean;
  /** The toilets by storey kind, alike floors counted once with how many; the people they serve, a day's water and the tanks. */
  toilets: Toilets[]; persons: number; wcs: number; urinals: number; dayLitres: number; sump: number; tank: number;
  /** The car spaces (the user's, or the bye-laws' `ruleCars`), those in the basements and those left in the open. */
  cars: number; ruleCars: number; ownCars: boolean; carsBelow: number; carsOpen: number;
  /** The lifts (one a fire lift when the building is high-rise), the user's on or off, and the stairs. */
  lifts: number; ownLift: boolean | null; stairs: number; ruleStairs: number; ownStairs: boolean;
  /** The suspended slabs and the beams under them, the columns, the raft or footings, the walls below and the slab on the ground. */
  slabs: number; beams: number; beamRun: number; columnCum: number; raft: boolean; footArea: number; footing: number; footingT: number;
  walls: number; grade: number; plinth: number; concrete: number;
  /** Brickwork outside and in the core, and its plaster; the outer walls' glass and solid faces. */
  outer: number; core: number; brickwork: number; plasterSqm: number; facade: number; glazed: number; ownGlass: boolean; glass: number; solid: number;
  /** The plot (the user's, its longer side along the building, or the planned one round it), the margin the bye-laws ask, the
   * least open space it leaves on a side, and the planned plot. */
  fire: Fire; plot: { l: number; b: number; sqm: number; margin: number; open: number; own: boolean; planned: { l: number; b: number } };
}

/** The rules of a commercial building (EST10) in engine/data/architect.json's `commercial` block. */
export interface CommercialRules {
  date: string;
  floors: V<{ min: number; max: number }>; least: V<{ plate: number }>;
  storey: V<{ m: number; min: number; max: number }>; basement: V<{ m: number; max: number; work: number }>; plan: V<{ ratio: number }>; bay: V<{ m: number }>;
  slab: V<{ m: number }>; beam: V<{ b: number; d: number }>; column: V<{ perFloor: number; min: number }>; load: V<{ kN: number; bearing: number }>;
  footing: V<{ m: number; raftShare: number }>; raft: V<{ base: number; perFloor: number; min: number }>; grade: V<{ m: number }>; plinth: V<{ b: number; d: number }>;
  retaining: V<{ base: number; step: number }>; steel: V<{ slab: number; beam: number; column: number; footing: number; wall: number; grade: number }>;
  concrete: V<{ mix: number[]; dry: number; cementKgCum: number; bagKg: number }>; walls: V<{ glazed: number; outer: number; coreRun: number; core: number }>;
  brick: V<{ perCum: number }>; mortar: V<{ mix: number[]; dry: number }>; plaster: V<{ m: number; mix: number[]; dry: number }>;
  carpet: V<{ share: number }>; commons: V<{ share: number }>; occupants: V<{ offices: number; shopsGround: number; shopsUpper: number }>; holds: V<{ men: number }>;
  toilets: V<{ offices: { wcMen: number; wcWomen: number; basin: number; urinals: [number, number][]; over100: number; over200: number }; shops: { wc: number; min: number; urinal: number } }>;
  tile: V<{ sqmPerWc: number }>; water: V<{ offices: number; shops: number; sumpDays: number; tankDays: number; step: number }>;
  parking: V<{ offices: number; shops: number; open: number; basement: number; openUpTo: number }>; high: V<{ m: number }>; lifts: V<{ sqmPerLift: number }>;
  stairs: V<{ width: number; plateSqm: number; riser: number; tread: number }>; margin: V<{ m: number; high: number }>;
  fire: V<{
    extinguisher: Record<'light' | 'moderate', { sqm: number; each: number; min: number }>; detectorSqm: number; basementSqm: number;
    bands: Record<'business' | 'mercantile', { upTo: number | null; riser: 'wet' | 'down' | null; yard: boolean; sprinkler: 'all' | 'basement'; alarm: boolean; detect: boolean; ugL: number; terraceL: number; basementL: number; pumps: boolean; floors?: number; plate?: number }[]>;
  }>;
  jetFan: V<{ sqm: number }>; hvac: V<{ offices: number; shops: number; cassette: number }>; fitout: V<{ panelSqm: number; pointSqm: number }>;
  rwh: V<{ sqm: number }>; gate: V<{ w: number; h: number }>;
  stages: { id: string; name: string; what: string; sections: string[] }[];
}
type V<T> = T & { why: string; src: string[] };

/** The band of Table 7 a height falls in: under 15 m a band's height is a bound not reached, from 15 m one not passed. */
const within = (h: number, upTo: number | null) => upTo === null || (upTo <= B.high.m ? h < upTo - 1e-9 : h <= upTo + 1e-9);
/** The band for one use: the first whose height, floors and floor area the building keeps within; the last past them all. */
export function bandOf(use: Use, height: number, floors: number, plate: number): Band {
  const list = B.fire.bands[use === 'offices' ? 'business' : 'mercantile'];
  return list.find((b) => within(height, b.upTo) && (b.floors === undefined || floors <= b.floors) && (b.plate === undefined || plate <= b.plate + 1e-9)) ?? list[list.length - 1];
}
/** The uses a building holds. */
export const usesOf = (holds: Holds): Use[] => (holds === 'both' ? ['shops', 'offices'] : [holds]);

/** The urinals the Code asks for `men` in offices: by its table to 100, then a share of each person over. */
export function officeUrinals(men: number): number {
  const t = B.toilets.offices, tiers = t.urinals;
  const last = tiers[tiers.length - 1];
  if (men <= last[0]) return (tiers.find(([upTo]) => men <= upTo) as [number, number])[1];
  return last[1] + up((Math.min(men, 200) - last[0]) * t.over100 + Math.max(0, men - 200) * t.over200);
}

/** One storey's toilets for `sqm` of one use at `per` sq m a person, as the Code's tables ask. */
function toiletsOf(use: Use, sqm: number, per: number, floors: number): Toilets {
  const persons = up(sqm / per), men = up(persons * B.holds.men), women = persons - men, t = B.toilets;
  const wcs = use === 'offices' ? up(men / t.offices.wcMen) + up(women / t.offices.wcWomen) : Math.max(t.shops.min, up(men / t.shops.wc)) + Math.max(t.shops.min, up(women / t.shops.wc));
  const urinals = use === 'offices' ? officeUrinals(men) : up(men / t.shops.urinal);
  return { use, sqm, per, persons, men, women, wcs, urinals, floors };
}

/** The sum of the columns' sections, sq m, over storeys carrying `from` to `to` slabs: each at least the minimum. */
function sections(from: number, to: number): number {
  if (to < from) return 0;
  const C = B.column, atMin = Math.min(to, Math.max(from - 1, up(C.min / C.perFloor) - 1)), low = Math.max(0, atMin - from + 1);
  const a = Math.max(from, atMin + 1);
  return low * C.min + (to >= a ? C.perFloor * ((to * (to + 1) - (a - 1) * a) / 2) : 0);
}

/** A building of `sqm` sq m built up above the ground over `floors` floors holding `holds`; the professional's storey height, basements and lift. */
export function blockOf(sqm: number, floors: number, holds: Holds, own: BlockOwn = {}): Block {
  // The floor by use, the car spaces, the basements, the lift, the stairs, the floor's sides and the planned plot: read once, by the rules' file (architect-rules.ts).
  const { plate, storey: H, height, tall, shopSqm, officeSqm, ruleCars, cars, basements, carsBelow, carsOpen, lift, ruleStairs, stairs, w, l, margin, planned } = blockBasics(sqm, floors, holds, own);
  const n = floors, deep = B.basement.m, bay = own.bay ?? B.bay.m;
  const bx = up(l / bay), by = up(w / bay), columns = (bx + 1) * (by + 1), around = 2 * (l + w);
  // The storeys alike, each kind once with its count: the street floor, and the floors above it.
  const O = B.occupants, toilets: Toilets[] = [];
  if (holds === 'offices') toilets.push(toiletsOf('offices', plate, O.offices, n));
  else if (holds === 'shops') { toilets.push(toiletsOf('shops', plate, O.shopsGround, 1)); if (n > 1) toilets.push(toiletsOf('shops', plate, O.shopsUpper, n - 1)); }
  else if (n === 1) toilets.push(toiletsOf('shops', plate / 2, O.shopsGround, 1), toiletsOf('offices', plate / 2, O.offices, 1));
  else toilets.push(toiletsOf('shops', plate, O.shopsGround, 1), toiletsOf('offices', plate, O.offices, n - 1));
  const persons = toilets.reduce((t, x) => t + x.persons * x.floors, 0), wcs = toilets.reduce((t, x) => t + x.wcs * x.floors, 0), urinals = toilets.reduce((t, x) => t + x.urinals * x.floors, 0);
  const W = B.water, dayLitres = toilets.reduce((t, x) => t + x.persons * x.floors * (x.use === 'offices' ? W.offices : W.shops), 0);
  const ownBasements = own.basements !== undefined;
  const ownLift = own.lift ?? null, lifts = lift ? Math.max(1, up((sqm - plate) / B.lifts.sqmPerLift)) : 0;
  // The frame: a slab over every storey, beams on every column line under it, columns growing with the slabs they carry.
  const S = n + basements, slabs = S * plate * B.slab.m, beamRun = (by + 1) * l + (bx + 1) * w, beams = S * beamRun * B.beam.b * B.beam.d;
  const columnCum = columns * (H * sections(1, n) + deep * sections(n + 1, S));
  const footArea = (plate * S * B.load.kN) / B.load.bearing, raft = basements > 0 || footArea > B.footing.raftShare * plate;
  const footingT = raft ? Math.max(B.raft.min, B.raft.base + B.raft.perFloor * S) : B.footing.m, footing = raft ? plate * footingT : footArea * footingT;
  const walls = basements * around * deep * (B.retaining.base + B.retaining.step * (basements - 1));
  const grade = basements ? 0 : plate * B.grade.m, plinth = basements ? 0 : beamRun * B.plinth.b * B.plinth.d;
  const Wl = B.walls, glazed = own.glass ?? Wl.glazed, facade = around * H * n, glass = facade * glazed, solid = facade - glass;
  const outer = solid * Wl.outer, core = Wl.coreRun * sqm * H * Wl.core;
  const plasterSqm = 2 * solid + 2 * Wl.coreRun * sqm * H;
  // The plot: the user's, its longer side along the building's length, or the planned one; the least open space it leaves on a side.
  const pl = own.plot ? Math.max(own.plot.l, own.plot.b) : planned.l, pb = own.plot ? Math.min(own.plot.l, own.plot.b) : planned.b;
  // The common areas: the user's share or the rule's; the walls and shafts keep theirs, the tenants' floors take the rest.
  const commonsShare = own.commons ?? B.commons.share, carpetShare = B.carpet.share + B.commons.share - commonsShare;
  const fire = fireOf(holds, height, n, plate);
  return {
    sqm, floors: n, holds, basements, ownBasements, storey: H, deep, height, tall, plate, w, l, bay, ownBay: own.bay !== undefined, bx, by, columns, around,
    shopSqm, officeSqm, carpet: sqm * carpetShare, commons: sqm * commonsShare, carpetShare, commonsShare, ownCommons: own.commons !== undefined,
    toilets, persons, wcs, urinals, dayLitres, sump: up((dayLitres * W.sumpDays) / W.step) * W.step, tank: up((dayLitres * W.tankDays) / W.step) * W.step,
    cars, ruleCars, ownCars: own.cars !== undefined, carsBelow, carsOpen, lifts, ownLift, stairs, ruleStairs, ownStairs: own.stairs !== undefined,
    slabs, beams, beamRun, columnCum, raft, footArea, footing, footingT, walls, grade, plinth,
    concrete: slabs + beams + columnCum + footing + walls + grade + plinth,
    outer, core, brickwork: outer + core, plasterSqm, facade, glazed, ownGlass: own.glass !== undefined, glass, solid,
    fire, plot: { l: pl, b: pb, sqm: pl * pb, margin, open: Math.min((pl - l) / 2, (pb - w) / 2), own: !!own.plot, planned },
  };
}

/** Both uses' bands met: the stronger riser, every fitting either asks, the larger tanks. */
export function fireOf(holds: Holds, height: number, floors: number, plate: number): Fire {
  const bands = usesOf(holds).map((u) => bandOf(u, height, floors, plate));
  const rank = { wet: 2, down: 1 } as const;
  const riser = bands.reduce<Fire['riser']>((r, b) => ((b.riser ? rank[b.riser] : 0) > (r ? rank[r] : 0) ? b.riser : r), null);
  return {
    riser, yard: bands.some((b) => b.yard), sprinkler: bands.some((b) => b.sprinkler === 'all') ? 'all' : 'basement', alarm: bands.some((b) => b.alarm),
    detect: bands.some((b) => b.detect), ugL: Math.max(...bands.map((b) => b.ugL)), terraceL: Math.max(...bands.map((b) => b.terraceL)),
    basementL: Math.max(...bands.map((b) => b.basementL)), pumps: bands.some((b) => b.pumps), uses: usesOf(holds),
  };
}

/** A storey of stairs `h` m high: its risers, the treads of its two flights, the finish on them and its landing, and its railing. */
export function flightOf(h: number) {
  const S = B.stairs, risers = up(h / S.riser), rise = h / risers, treads = risers - 2, wd = S.width;
  const finish = treads * wd * S.tread + risers * wd * rise + 2 * wd * wd;
  const flight = Math.hypot((treads / 2) * S.tread, h / 2), railing = 2 * flight + wd;
  return { risers, rise, treads, finish, railing };
}

/** The extinguishers on one floor of `sqm` at a hazard: so many for each 200 sq m, at least the minimum. */
export const extinguishersOn = (sqm: number, hazard: 'light' | 'moderate') => {
  const e = B.fire.extinguisher[hazard];
  return Math.max(e.min, e.each * up(sqm / e.sqm));
};

/** The quantity a `com:` rule gives for the building, in its base unit (sq m, m, a count, the material's unit, litres), and how. */
export function measureCommercial(rule: string, b: Block): { base: number; how: string } | null {
  if (!rule.startsWith('com:')) return null;
  const C = B.concrete, M = B.mortar, Pl = B.plaster, parts = C.mix.reduce((a, x) => a + x, 0), mParts = M.mix.reduce((a, x) => a + x, 0), pParts = Pl.mix.reduce((a, x) => a + x, 0);
  const dryC = b.concrete * C.dry, dryM = b.brickwork * M.dry, dryP = b.plasterSqm * Pl.m * Pl.dry, bags = (dry: number, share: number) => (dry * share * C.cementKgCum) / C.bagKg;
  const S = b.floors + b.basements, above = flightOf(b.storey), below = flightOf(b.deep);
  const words = `${b.floors} floor${b.floors > 1 ? 's' : ''} of ${f2(b.plate)} sq m${b.basements ? ` and ${b.basements} basement${b.basements > 1 ? 's' : ''}` : ''}`;
  const concreteWords = `slabs ${f2(b.slabs)}, beams ${f2(b.beams)}, columns ${f2(b.columnCum)}, ${b.raft ? 'raft' : 'footings'} ${f2(b.footing)}${b.walls ? `, basement walls ${f2(b.walls)}` : ''}${b.grade ? `, ground slab ${f2(b.grade)}, plinth beams ${f2(b.plinth)}` : ''}: ${f2(b.concrete)} cu m`;
  const below0 = b.basements * b.plate, F = b.fire, fl = S;
  const hazard = (use: Use) => (use === 'shops' ? 'moderate' : 'light');
  switch (rule.slice(4)) {
    case 'plate': return { base: b.plate, how: `A floor of the building: ${f2(b.l)} × ${f2(b.w)} m = ${f2(b.plate)} sq m` };
    case 'slabs': return { base: b.sqm + below0, how: `Every floor built, ${words}: ${f2(b.sqm + below0)} sq m` };
    case 'built': return { base: b.sqm, how: `The floors above the ground, ${b.floors} × ${f2(b.plate)} sq m: ${f2(b.sqm)} sq m` };
    case 'cement': {
      const c = bags(dryC, C.mix[0] / parts), m = bags(dryM, M.mix[0] / mParts), p = bags(dryP, Pl.mix[0] / pParts);
      return { base: c + m + p, how: `Concrete ${C.mix.join(':')}, ${concreteWords} × ${C.dry} dry = ${f2(dryC)} cu m, a ${C.mix[0]}/${parts} share at ${inr(C.cementKgCum)} kg a cu m = ${f2(c)} bags; mortar ${M.mix.join(':')} for ${f2(b.brickwork)} cu m of brickwork, ${f2(dryM)} cu m dry = ${f2(m)} bags; plaster ${Pl.mix.join(':')} on ${f2(b.plasterSqm)} sq m × ${Pl.m} m × ${Pl.dry} dry = ${f2(dryP)} cu m = ${f2(p)} bags: ${f2(c + m + p)} bags of ${C.bagKg} kg` };
    }
    case 'sand': {
      const c = dryC * (C.mix[1] / parts), m = dryM * (M.mix[1] / mParts), p = dryP * (Pl.mix[1] / pParts);
      return { base: c + m + p, how: `Concrete ${f2(dryC)} cu m dry × ${C.mix[1]}/${parts} = ${f2(c)}; mortar ${f2(dryM)} × ${M.mix[1]}/${mParts} = ${f2(m)}; plaster ${f2(dryP)} × ${Pl.mix[1]}/${pParts} = ${f2(p)}: ${f2(c + m + p)} cu m` };
    }
    case 'aggregate': { const c = dryC * (C.mix[2] / parts); return { base: c, how: `Concrete ${f2(dryC)} cu m dry × ${C.mix[2]}/${parts}: ${f2(c)} cu m` }; }
    case 'rebar': {
      const St = B.steel, kg = b.slabs * St.slab + (b.beams + b.plinth) * St.beam + b.columnCum * St.column + b.footing * St.footing + b.walls * St.wall + b.grade * St.grade;
      return { base: kg, how: `Slabs ${f2(b.slabs)} cu m × ${St.slab} kg, beams ${f2(b.beams + b.plinth)} × ${St.beam}, columns ${f2(b.columnCum)} × ${St.column}, ${b.raft ? 'raft' : 'footings'} ${f2(b.footing)} × ${St.footing}${b.walls ? `, basement walls ${f2(b.walls)} × ${St.wall}` : ''}${b.grade ? `, ground slab ${f2(b.grade)} × ${St.grade}` : ''}: ${inr(Math.round(kg))} kg` };
    }
    case 'bricks': return { base: b.brickwork * B.brick.perCum, how: `Outer walls ${f2(b.outer)} cu m and the core's ${f2(b.core)} cu m, ${f2(b.brickwork)} cu m × ${B.brick.perCum} bricks: ${inr(Math.round(b.brickwork * B.brick.perCum))} bricks` };
    case 'dig': {
      if (!b.basements) return { base: 0, how: 'No basement' };
      const d = b.basements * b.deep + b.footingT, x = 2 * B.basement.work, v = (b.l + x) * (b.w + x) * d;
      return { base: v, how: `${f2(b.l + x)} × ${f2(b.w + x)} m (${B.basement.work} m of working room each side) × ${f2(d)} m deep (${b.basements} × ${b.deep} m and the ${f2(b.footingT)} m raft): ${f2(v)} cu m` };
    }
    case 'tanking': {
      const wall = b.basements * b.deep * b.around, a = b.basements ? b.plate + wall : 0;
      return { base: a, how: b.basements ? `Under the raft ${f2(b.plate)} sq m and round the basement walls ${f2(b.around)} m × ${f2(b.basements * b.deep)} m = ${f2(wall)} sq m: ${f2(a)} sq m` : 'No basement' };
    }
    case 'parking': return { base: below0, how: b.basements ? `${b.basements} basement floor${b.basements > 1 ? 's' : ''} of ${f2(b.plate)} sq m: ${f2(below0)} sq m` : 'No basement' };
    case 'fans': { const n = b.basements ? up(below0 / B.jetFan.sqm) : 0; return { base: n, how: `One for each ${B.jetFan.sqm} sq m of the ${f2(below0)} sq m car park: ${n}` }; }
    case 'glass': return { base: b.glass, how: `Round the building ${f2(b.around)} m × ${f2(b.storey)} m × ${b.floors} floors = ${f2(b.facade)} sq m of outer wall, ${pct(b.glazed)} of it glass: ${f2(b.glass)} sq m` };
    case 'solid': return { base: b.solid, how: `${f2(b.facade)} sq m of outer wall less ${f2(b.glass)} sq m of glass: ${f2(b.solid)} sq m` };
    case 'roof': return { base: b.plate, how: `The terrace over the top floor: ${f2(b.plate)} sq m` };
    case 'lifts': {
      if (!b.lifts) return { base: 0, how: b.ownLift === false ? 'No lift, as you said' : `Under ${B.high.m} m high: no lift asked` };
      return { base: b.lifts, how: `One for each ${inr(B.lifts.sqmPerLift)} sq m of the ${f2(b.sqm - b.plate)} sq m above the ground floor, at least one${b.tall ? ', one of them a fire lift' : ''}: ${b.lifts}` };
    }
    case 'extinguishers': {
      const mixed = b.holds === 'both' && b.floors === 1, E = B.fire.extinguisher;
      const perFloor = mixed ? `1 × ${extinguishersOn(b.plate, 'moderate')}` : b.toilets.map((t) => `${t.floors} × ${extinguishersOn(b.plate, hazard(t.use))}`).join(' + ');
      const n = extinguishersAbove(b) + b.basements * extinguishersOn(b.plate, 'moderate');
      return { base: n, how: `On each floor by IS 2190 (offices ${E.light.each} for each ${E.light.sqm} sq m, at least ${E.light.min}; shops and car parks ${E.moderate.each}, at least ${E.moderate.min}): ${perFloor}${b.basements ? ` + ${b.basements} × ${extinguishersOn(b.plate, 'moderate')} below` : ''}: ${n}` };
    }
    case 'reels': { const n = b.stairs * fl; return { base: n, how: `A hose reel at each of ${b.stairs} stair${b.stairs > 1 ? 's' : ''} on each of ${fl} floors: ${n}` }; }
    case 'valves': { const n = F.riser ? b.stairs * fl : 0; return { base: n, how: F.riser ? `A ${F.riser === 'wet' ? 'wet riser' : 'down comer'} at each of ${b.stairs} stair${b.stairs > 1 ? 's' : ''}, a landing valve on each of ${fl} floors: ${n}` : 'No riser at this height' }; }
    case 'sprinklers': {
      const all = F.sprinkler === 'all', a = all ? (b.floors + b.basements) * b.plate : b.plate > B.fire.basementSqm + 1e-9 ? below0 : 0;
      return { base: a, how: all ? `Every floor, ${b.floors + b.basements} × ${f2(b.plate)} sq m: ${f2(a)} sq m` : a ? `The basements, over ${B.fire.basementSqm} sq m each: ${f2(a)} sq m` : 'None asked at this height' };
    }
    case 'detectors': { const n = F.detect ? up(b.sqm / B.fire.detectorSqm) : 0; return { base: n, how: F.detect ? `One for each ${B.fire.detectorSqm} sq m of the ${f2(b.sqm)} sq m above the ground, none in the car park: ${n}` : 'None asked at this height' }; }
    case 'panel': { const n = F.alarm || F.detect ? 1 : 0; return { base: n, how: n ? 'One fire alarm panel for the building' : 'None asked at this height' }; }
    case 'pumps': { const n = F.pumps ? 1 : 0; return { base: n, how: n ? 'One set: the main pump, a diesel standby and a jockey pump' : 'None asked at this height' }; }
    case 'fire-ug': return { base: F.ugL, how: F.ugL ? `The fire tank underground, as the Code's table asks at ${f2(b.height)} m: ${inr(F.ugL)} litres` : 'None asked at this height' };
    case 'fire-top': {
      const x = F.terraceL + (b.basements ? F.basementL : 0);
      return { base: x, how: `The fire tank on the terrace: ${inr(F.terraceL)} litres${b.basements && F.basementL ? `, and ${inr(F.basementL)} more for the basements` : ''}: ${inr(x)} litres` };
    }
    case 'sump': return { base: b.sump, how: `${waterWords(b)} = ${inr(b.dayLitres)} litres a day${B.water.sumpDays !== 1 ? ` × ${B.water.sumpDays} days` : ''}, rounded up to ${inr(b.sump)} litres` };
    case 'tank': return { base: b.tank, how: `${inr(b.dayLitres)} litres a day × ${B.water.tankDays} of a day = ${inr(b.dayLitres * B.water.tankDays)} litres, rounded up to ${inr(b.tank)} litres` };
    case 'rwh': { const n = Math.max(1, up(b.plate / B.rwh.sqm)); return { base: n, how: `One recharge pit for each ${inr(B.rwh.sqm)} sq m of roof, ${f2(b.plate)} sq m, at least one: ${n}` }; }
    case 'tr': { const t = tonsOf(b); return { base: t, how: `${tonsWords(b)}: ${t} tons` }; }
    case 'cassettes': { const t = tonsOf(b), n = up(t / B.hvac.cassette); return { base: n, how: `${tonsWords(b)}: ${t} tons, in ${B.hvac.cassette}-ton units: ${n}` }; }
    case 'commons': return { base: b.commons, how: `${pct(b.commonsShare)} of the ${f2(b.sqm)} sq m above the ground: ${f2(b.commons)} sq m` };
    case 'stair': {
      const a = b.stairs * (b.floors * above.finish + b.basements * below.finish);
      return { base: a, how: `${b.stairs} stair${b.stairs > 1 ? 's' : ''} ${B.stairs.width} m wide; each floor's ${above.treads} treads, ${above.risers} risers and the landing ${f2(above.finish)} sq m × ${b.floors}${b.basements ? `, each basement's ${f2(below.finish)} sq m × ${b.basements}` : ''}: ${f2(a)} sq m` };
    }
    case 'railing': {
      const m = b.stairs * (b.floors * above.railing + b.basements * below.railing);
      return { base: m, how: `${b.stairs} stair${b.stairs > 1 ? 's' : ''}: two flights and the turn on each floor, ${f2(above.railing)} m × ${b.floors}${b.basements ? ` and ${f2(below.railing)} m × ${b.basements} below` : ''}: ${f2(m)} m` };
    }
    case 'wcs': return { base: b.wcs, how: `${toiletWords(b, 'wcs')}: ${b.wcs}` };
    case 'urinals': return { base: b.urinals, how: `${toiletWords(b, 'urinals')}: ${b.urinals}` };
    case 'tiles': return { base: b.wcs * B.tile.sqmPerWc, how: `${b.wcs} WCs × ${B.tile.sqmPerWc} sq m: ${f2(b.wcs * B.tile.sqmPerWc)} sq m` };
    case 'core-paint': { const a = 2 * B.walls.coreRun * b.sqm * b.storey; return { base: a, how: `The core's walls, ${B.walls.coreRun} m for each of ${f2(b.sqm)} sq m × ${f2(b.storey)} m high, both faces: ${f2(a)} sq m` }; }
    case 'common-lights': { const n = up(b.commons / B.fitout.panelSqm); return { base: n, how: `One for each ${B.fitout.panelSqm} sq m of the ${f2(b.commons)} sq m common areas: ${n}` }; }
    case 'common-points': { const n = up(b.commons / B.fitout.pointSqm); return { base: n, how: `One for each ${B.fitout.pointSqm} sq m of the ${f2(b.commons)} sq m common areas: ${n}` }; }
    case 'carpet': return { base: b.carpet, how: `The tenants' floors, ${pct(b.carpetShare)} of the ${f2(b.sqm)} sq m above the ground: ${f2(b.carpet)} sq m` };
    case 'panels': { const n = up(b.carpet / B.fitout.panelSqm); return { base: n, how: `One for each ${B.fitout.panelSqm} sq m of the ${f2(b.carpet)} sq m tenants' floors: ${n}` }; }
    case 'points': { const n = up(b.carpet / B.fitout.pointSqm); return { base: n, how: `One for each ${B.fitout.pointSqm} sq m of the ${f2(b.carpet)} sq m tenants' floors: ${n}` }; }
    case 'shell-paint': return { base: b.solid, how: `The inside face of the outer walls' ${f2(b.solid)} sq m: ${f2(b.solid)} sq m` };
    case 'compound': {
      const P = 2 * (b.plot.l + b.plot.b), m = Math.max(0, P - B.gate.w);
      return { base: m, how: `Round the plot, ${f2(b.plot.l)} × ${f2(b.plot.b)} m (${b.plot.own ? 'your plot' : `${b.plot.margin} m open round the building${b.carsOpen ? `, and ${b.carsOpen} cars × ${B.parking.open} sq m in the open` : ''}`}), 2 × (${f2(b.plot.l)} + ${f2(b.plot.b)}) = ${f2(P)} m, less the ${f2(B.gate.w)} m gate: ${f2(m)} m` };
    }
    case 'gate': return { base: B.gate.w * B.gate.h, how: `A gate ${f2(B.gate.w)} m wide and ${f2(B.gate.h)} m high: ${f2(B.gate.w * B.gate.h)} sq m` };
    case 'paving': {
      const open = Math.max(0, b.plot.sqm - b.plate);
      return { base: open, how: `The plot's ${f2(b.plot.sqm)} sq m less the building's ${f2(b.plate)} sq m: ${f2(open)} sq m` };
    }
  }
  return null;
}

/** The extinguishers on the floors above the ground: a floor holding shops at the shops' rate. */
export function extinguishersAbove(b: Block): number {
  if (b.holds === 'both' && b.floors === 1) return extinguishersOn(b.plate, 'moderate');
  return b.toilets.reduce((t, x) => t + x.floors * extinguishersOn(b.plate, x.use === 'shops' ? 'moderate' : 'light'), 0);
}
/** The tons of cooling for the tenants' floors: their carpet area of each use at its square metres a ton, rounded up. */
export function tonsOf(b: Block): number {
  const s = b.carpetShare;
  return up((b.shopSqm * s) / B.hvac.shops + (b.officeSqm * s) / B.hvac.offices);
}
const tonsWords = (b: Block) => [b.shopSqm ? `shops ${f2(b.shopSqm * b.carpetShare)} sq m ÷ ${B.hvac.shops}` : '', b.officeSqm ? `offices ${f2(b.officeSqm * b.carpetShare)} sq m ÷ ${B.hvac.offices}` : ''].filter(Boolean).join(' + ');
const waterWords = (b: Block) => b.toilets.map((t) => `${t.floors > 1 ? `${t.floors} × ` : ''}${t.persons} ${t.use === 'offices' ? `in offices × ${B.water.offices}` : `in shops × ${B.water.shops}`}`).join(' + ');
const toiletWords = (b: Block, what: 'wcs' | 'urinals') => b.toilets.map((t) => `${t.floors > 1 ? `${t.floors} floors` : t.use === 'shops' && t.per === B.occupants.shopsGround ? 'the street floor' : 'one floor'} of ${t.use} (${t.persons} people, ${t.men} men and ${t.women} women): ${t[what]}${t.floors > 1 ? ' each' : ''}`).join('; ');

/** Each `com:` rule's kind of quantity, for the library's units: the rest are counts. */
export const COM_DIM: Record<string, 'area' | 'length' | 'material' | 'volume'> = {
  'com:plate': 'area', 'com:slabs': 'area', 'com:built': 'area', 'com:tanking': 'area', 'com:parking': 'area', 'com:glass': 'area', 'com:solid': 'area', 'com:roof': 'area',
  'com:sprinklers': 'area', 'com:commons': 'area', 'com:stair': 'area', 'com:tiles': 'area', 'com:core-paint': 'area', 'com:carpet': 'area', 'com:shell-paint': 'area', 'com:gate': 'area', 'com:paving': 'area',
  'com:railing': 'length', 'com:compound': 'length',
  'com:cement': 'material', 'com:sand': 'material', 'com:aggregate': 'material', 'com:rebar': 'material', 'com:bricks': 'material', 'com:dig': 'material',
  'com:sump': 'volume', 'com:tank': 'volume', 'com:fire-ug': 'volume', 'com:fire-top': 'volume',
};
