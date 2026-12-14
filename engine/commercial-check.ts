/**
 * The commercial building's second computation (EST10), written apart from engine/commercial.ts and architect.ts on purpose:
 * the building walked floor by floor from the top down, each floor's use, people, toilets, extinguishers and water found on
 * its own; the car spaces counted one at a time into the basements; the columns storey by storey by the slabs they carry; the
 * stairs step by step; the fire band read row by row for each use; cement as bags a cubic metre first; the tanks filled a
 * step at a time; and the library priced by architect-check.ts's own walk. architect.ts shows no figure unless both agree.
 */
import RULES from './data/architect.json';
import { round2 } from './util';
import { ENTRIES, FAMILIES, type Entry, type ItemKind, type Unit } from './library';
import type { ArchitectInput, Rules } from './architect';
import type { ArchitectCheck, CheckLine } from './architect-check';

const Q = RULES as unknown as Rules, K = Q.commercial;
const FOOT = 0.3048;
/** The fewest whole steps of `each` that reach `x`, counted. */
const steps = (x: number, each: number) => { let k = 0; while (k * each < x - 1e-9) k++; return k; };
const bigger = (a: number, b: number) => (a > b ? a : b);

type Use = 'shops' | 'offices';
/** One floor's share of one use: its area, the sq m a person and its hazard for the extinguishers. */
interface Part { use: Use; sqm: number; per: number }

/** The building's quantities, by rule, in sq m, m, counts, the material's unit or litres. */
export function blockQuantities(input: ArchitectInput): Map<string, number> {
  const sqm = input.areaUnit === 'sqm' ? (input.area as number) : (input.area as number) * FOOT * FOOT;
  const n = input.floors as number, holds = input.holds as 'shops' | 'offices' | 'both', storey = input.heightM ?? K.storey.m, deep = K.basement.m;
  const plate = sqm / n, O = K.occupants;

  // Floor by floor from the top: what each holds. Shops and offices: shops on the street floor, offices above; on one
  // floor alone, half each.
  const floors: Part[][] = [];
  for (let f = n - 1; f >= 0; f--) {
    if (holds === 'offices') floors.push([{ use: 'offices', sqm: plate, per: O.offices }]);
    else if (holds === 'shops') floors.push([{ use: 'shops', sqm: plate, per: f === 0 ? O.shopsGround : O.shopsUpper }]);
    else if (n === 1) floors.push([{ use: 'shops', sqm: plate / 2, per: O.shopsGround }, { use: 'offices', sqm: plate / 2, per: O.offices }]);
    else floors.push([f === 0 ? { use: 'shops', sqm: plate, per: O.shopsGround } : { use: 'offices', sqm: plate, per: O.offices }]);
  }
  let height = 0;
  for (let f = 0; f < n; f++) height += storey;
  const tall = height + 1e-9 >= K.high.m;
  let shopSqm = 0, officeSqm = 0;
  for (const fl of floors) for (const p of fl) { if (p.use === 'shops') shopSqm += p.sqm; else officeSqm += p.sqm; }

  // The car spaces, the basements to hold them one at a time, and those left in the open.
  const P = K.parking;
  let need = 0;
  for (const fl of floors) for (const p of fl) need += (p.sqm * (p.use === 'shops' ? P.shops : P.offices)) / 100;
  // The professional's own car spaces over the bye-laws' (EST10b).
  const cars = input.cars ?? steps(need, 1);
  let basements = input.basements ?? 0;
  if (input.basements === undefined && cars > P.openUpTo) while (basements < K.basement.max && basements * plate < (cars - P.openUpTo) * P.basement - 1e-9) basements++;
  let carsBelow = 0;
  while (carsBelow < cars && (carsBelow + 1) * P.basement <= basements * plate + 1e-9) carsBelow++;
  const carsOpen = cars - carsBelow, S = n + basements;

  // The lifts (the professional's in or out, else from the height) and the stairs.
  const lift = input.lift ?? tall;
  let lifts = 0;
  if (lift) { let above = 0; for (let f = 1; f < n; f++) above += plate; lifts = bigger(1, steps(above, K.lifts.sqmPerLift)); }
  let stairs = input.stairs ?? 0;
  if (input.stairs === undefined) stairs = tall || plate > K.stairs.plateSqm || basements >= 2 ? 2 : 1;

  // The floor's sides, longest first, and the column grid.
  const len = Math.sqrt(plate * K.plan.ratio), wide = plate / len;
  const bay = input.bayM ?? K.bay.m, bx = steps(len, bay), by = steps(wide, bay), columns = (bx + 1) * (by + 1), around = len + wide + len + wide;
  const lines = (by + 1) * len + (bx + 1) * wide;

  // The frame, storey by storey: a slab and its beams over each; columns sized by the slabs above them.
  const Cn = K.column;
  let slabs = 0, beams = 0, columnCum = 0;
  for (let k = 1; k <= S; k++) {
    slabs += plate * K.slab.m;
    beams += lines * K.beam.b * K.beam.d;
    columnCum += columns * (k <= n ? storey : deep) * bigger(Cn.min, Cn.perFloor * k);
  }
  const bearing = (plate * S * K.load.kN) / K.load.bearing, raft = basements > 0 || bearing > K.footing.raftShare * plate;
  const thick = raft ? bigger(K.raft.min, K.raft.base + K.raft.perFloor * S) : K.footing.m;
  const footing = (raft ? plate : bearing) * thick;
  let walls = 0;
  const wallT = K.retaining.base + K.retaining.step * (basements - 1);
  for (let k = 0; k < basements; k++) walls += around * deep * wallT;
  const grade = basements ? 0 : plate * K.grade.m, plinth = basements ? 0 : lines * K.plinth.b * K.plinth.d;
  const concrete = slabs + beams + columnCum + footing + walls + grade + plinth;

  // The outer wall floor by floor, its glass and its brick; the core's walls; plaster on both faces.
  const Wl = K.walls;
  let facade = 0;
  for (let f = 0; f < n; f++) facade += around * storey;
  const glazedShare = input.glassShare === undefined ? Wl.glazed : input.glassShare;
  const solid = facade * (1 - glazedShare), glass = facade - solid;
  const coreFace = Wl.coreRun * sqm * storey, brickwork = solid * Wl.outer + coreFace * Wl.core, plaster = solid + solid + coreFace + coreFace;

  // Cement, sand and aggregate a cubic metre first, then by the volumes.
  const C = K.concrete, M = K.mortar, Pl = K.plaster;
  const sum = (x: number[]) => x.reduce((a, b) => a + b, 0), cP = sum(C.mix), mP = sum(M.mix), pP = sum(Pl.mix);
  const bag = C.cementKgCum / C.bagKg;
  const perCum = { c: (C.dry * C.mix[0] * bag) / cP, m: (M.dry * M.mix[0] * bag) / mP, p: (Pl.dry * Pl.mix[0] * bag) / pP };
  const plasterCum = plaster * Pl.m;
  const St = K.steel;

  // Each floor's people, toilets, extinguishers and water, floor by floor.
  const T = K.toilets, E = K.fire.extinguisher, W = K.water;
  let persons = 0, wcs = 0, urinals = 0, litres = 0, extinguishers = 0;
  const officeUrinals = (men: number) => {
    const tiers = T.offices.urinals, last = tiers[tiers.length - 1];
    for (const [upTo, u] of tiers) if (men <= upTo) return u;
    let extra = 0;
    for (let k = last[0] + 1; k <= men; k++) extra += k <= 200 ? T.offices.over100 : T.offices.over200;
    return last[1] + steps(extra, 1);
  };
  const onFloor = (a: number, h: 'light' | 'moderate') => bigger(E[h].min, E[h].each * steps(a, E[h].sqm));
  for (const fl of floors) {
    for (const p of fl) {
      const people = steps(p.sqm, p.per), men = steps(people * K.holds.men, 1), women = people - men;
      persons += people;
      litres += people * (p.use === 'offices' ? W.offices : W.shops);
      if (p.use === 'offices') { wcs += steps(men, T.offices.wcMen) + steps(women, T.offices.wcWomen); urinals += officeUrinals(men); }
      else { wcs += bigger(T.shops.min, steps(men, T.shops.wc)) + bigger(T.shops.min, steps(women, T.shops.wc)); urinals += steps(men, T.shops.urinal); }
    }
    extinguishers += onFloor(plate, fl.some((p) => p.use === 'shops') ? 'moderate' : 'light');
  }
  for (let k = 0; k < basements; k++) extinguishers += onFloor(plate, 'moderate');
  const fill = (x: number) => { let t = 0; while (t < x - 1e-9) t += W.step; return t; };

  // The fire band, row by row for each use; the stronger of the two met.
  const fire = { riser: 0, yard: false, all: false, alarm: false, detect: false, ug: 0, top: 0, below: 0, pumps: false };
  for (const use of holds === 'both' ? ['shops', 'offices'] : [holds]) {
    const rows = K.fire.bands[use === 'offices' ? 'business' : 'mercantile'];
    let band = rows[rows.length - 1];
    for (const r of rows) {
      const high = r.upTo === null || (r.upTo <= K.high.m ? height + 1e-9 < r.upTo : height <= r.upTo + 1e-9);
      if (high && (r.floors === undefined || n <= r.floors) && (r.plate === undefined || plate <= r.plate + 1e-9)) { band = r; break; }
    }
    fire.riser = bigger(fire.riser, band.riser === 'wet' ? 2 : band.riser === 'down' ? 1 : 0);
    fire.yard ||= band.yard; fire.all ||= band.sprinkler === 'all'; fire.alarm ||= band.alarm; fire.detect ||= band.detect; fire.pumps ||= band.pumps;
    fire.ug = bigger(fire.ug, band.ugL); fire.top = bigger(fire.top, band.terraceL); fire.below = bigger(fire.below, band.basementL);
  }

  // The stairs step by step: each riser's face and tread, two landings a storey; the railing up both flights and across.
  const S2 = K.stairs;
  const flight = (h: number) => {
    const risers = steps(h, S2.riser), rise = h / risers;
    let finish = 2 * S2.width * S2.width;
    for (let k = 0; k < risers; k++) finish += S2.width * rise + (k < risers - 2 ? S2.width * S2.tread : 0);
    return { finish, railing: 2 * Math.hypot(((risers - 2) / 2) * S2.tread, h / 2) + S2.width };
  };
  const up1 = flight(storey), down1 = flight(deep);

  // The plot: the margins round the floor, lengthened for the cars in the open.
  // The professional's own plot, its longer side taken along the floor's length (EST10b).
  const margin = tall || plate > S2.plateSqm ? K.margin.high : K.margin.m;
  let plotB = wide + margin + margin, plotL = len + margin + margin + (carsOpen * P.open) / plotB;
  if (input.plot) { const a = input.plot.l, c = input.plot.b; plotL = a > c ? a : c; plotB = a > c ? c : a; }
  // The common areas: the professional's share or the rule's; the walls and shafts keep the share the rules leave them, the tenants' floors the rest.
  const shafts = 1 - K.carpet.share - K.commons.share, commonShare = input.commonsShare ?? K.commons.share, carpetShare = 1 - shafts - commonShare;
  const tons = steps((shopSqm * carpetShare) / K.hvac.shops + (officeSqm * carpetShare) / K.hvac.offices, 1);
  const commons = sqm * commonShare, carpet = sqm * carpetShare, below = basements * plate;

  return new Map<string, number>([
    ['plate', plate], ['slabs', plate * S], ['built', sqm],
    ['cement', concrete * perCum.c + brickwork * perCum.m + plasterCum * perCum.p],
    ['sand', (concrete * C.dry * C.mix[1]) / cP + (brickwork * M.dry * M.mix[1]) / mP + (plasterCum * Pl.dry * Pl.mix[1]) / pP],
    ['aggregate', (concrete * C.dry * C.mix[2]) / cP],
    ['rebar', slabs * St.slab + beams * St.beam + plinth * St.beam + columnCum * St.column + footing * St.footing + walls * St.wall + grade * St.grade],
    ['bricks', brickwork * K.brick.perCum],
    ['dig', basements ? (len + K.basement.work * 2) * (wide + K.basement.work * 2) * (deep * basements + thick) : 0],
    ['tanking', basements ? plate + around * deep * basements : 0], ['parking', below], ['fans', basements ? steps(below, K.jetFan.sqm) : 0],
    ['glass', glass], ['solid', solid], ['roof', plate], ['lifts', lifts],
    ['extinguishers', extinguishers], ['reels', stairs * S], ['valves', fire.riser ? stairs * S : 0],
    ['sprinklers', fire.all ? plate * S : plate > K.fire.basementSqm + 1e-9 ? below : 0],
    ['detectors', fire.detect ? steps(sqm, K.fire.detectorSqm) : 0], ['panel', fire.alarm || fire.detect ? 1 : 0], ['pumps', fire.pumps ? 1 : 0],
    ['fire-ug', fire.ug], ['fire-top', fire.top + (basements ? fire.below : 0)],
    ['sump', fill(litres * W.sumpDays)], ['tank', fill(litres * W.tankDays)], ['rwh', bigger(1, steps(plate, K.rwh.sqm))],
    ['tr', tons], ['cassettes', steps(tons, K.hvac.cassette)],
    ['commons', commons], ['stair', stairs * (up1.finish * n + down1.finish * basements)], ['railing', stairs * (up1.railing * n + down1.railing * basements)],
    ['wcs', wcs], ['urinals', urinals], ['tiles', wcs * K.tile.sqmPerWc], ['core-paint', coreFace + coreFace],
    ['common-lights', steps(commons, K.fitout.panelSqm)], ['common-points', steps(commons, K.fitout.pointSqm)],
    ['carpet', carpet], ['panels', steps(carpet, K.fitout.panelSqm)], ['points', steps(carpet, K.fitout.pointSqm)], ['shell-paint', solid],
    ['compound', bigger(0, plotL + plotB + plotL + plotB - K.gate.w)], ['gate', K.gate.h * K.gate.w], ['paving', bigger(0, plotL * plotB - plate)],
    // For the tests: what the first computation also reports.
    ['persons', persons], ['cars', cars], ['basements', basements], ['stairs', stairs], ['height', height],
  ]);
}

/** The building's lines, sections, total, split, stages and range by the choices, priced by `rate` (architect-check.ts's walk). */
export function blockCheck(input: ArchitectInput, banded: boolean, rate: (id: string, city: string | undefined) => number | null): ArchitectCheck {
  const level = input.level as number, q = blockQuantities(input);
  const lifts = q.get('lifts') as number, basements = q.get('basements') as number;
  const shown = (sec: string) => {
    const s = Q.sections.find((x) => x.id === sec);
    return !!s?.kinds?.includes('commercial') && (!s.floors || lifts > 0) && (!s.below || basements > 0);
  };
  const switched = (sec: string) => { const by = Q.sections.find((x) => x.id === sec)?.follows; return input.sections?.[sec] ?? (by ? input.sections?.[by] : undefined); };
  const on = (sec: string) => shown(sec) && (switched(sec) ?? Q.kinds.commercial.on.includes(sec));
  const levelAt = (sec: string) => (Q.sections.find((x) => x.id === sec)?.slider ? input.sliders?.[sec] ?? level : level);
  const kindOf = (u: Unit) => (u === 'sqft' || u === 'sqm' ? 'area' : u === 'rft' || u === 'm' ? 'length' : u);
  const inUnit = (base: number, u: Unit) => (u === 'sqft' ? base / (FOOT * FOOT) : u === 'rft' ? base / FOOT : base);
  const lines = new Map<string, CheckLine>(), sections = new Map<string, number>(), split: Record<ItemKind, number> = { fixed: 0, movable: 0, appliance: 0 };
  let total = 0, low = 0, high = 0, offering = 0;
  for (const slot of Q.templates.flat) {
    if (!slot.qty.startsWith('com:') || !on(slot.section) || (slot.needs && !on(slot.needs))) continue;
    const fam = FAMILIES.get(slot.family);
    if (!fam) continue;
    const lv = Math.min(levelAt(slot.section), slot.maxLevel ?? 5), key = `flat:${slot.family}:${slot.qty}`;
    const mine = input.items?.[key], own = !!mine && ENTRIES.has(mine);
    const id = own ? (mine as string) : fam.fixed ?? fam.levels?.[lv - 1] ?? null;
    if (!id) continue;
    const base = q.get(slot.qty.slice(4)) ?? 0;
    if (!(base > 0)) continue;
    const e = ENTRIES.get(id) as Entry, r = rate(id, input.city);
    if (r === null) continue;
    const qty = round2(inUnit(base, e.unit)), amount = round2(qty * r);
    lines.set(key, { qty, rate: r, amount });
    sections.set(slot.section, (sections.get(slot.section) ?? 0) + amount);
    split[fam.kind ?? 'fixed'] += amount;
    total += amount;
    if (!banded) continue;
    const named = new Set([fam.fixed, ...(fam.levels ?? [])]);
    const amounts = own ? [amount] : [...ENTRIES.values()]
      .filter((x) => (x.family === slot.family || named.has(x.id)) && (x.id === id || x.level === lv) && kindOf(x.unit) === kindOf(e.unit))
      .map((x) => { const rx = rate(x.id, input.city); return rx === null ? null : round2(round2(inUnit(base, x.unit)) * rx); })
      .filter((x): x is number => x !== null);
    low += Math.min(...amounts); high += Math.max(...amounts); if (amounts.length > 1) offering++;
  }
  const stages = new Map<string, number>();
  for (const st of K.stages) {
    const x = st.sections.reduce((t, sec) => t + (sections.get(sec) ?? 0), 0);
    if (Math.abs(x) >= 0.005) stages.set(st.id, x);
  }
  return {
    lines, sections, total, split, rooms: new Map(), roomsSqm: 0, plannedSqm: 0, stages, shares: new Map(),
    ...(banded ? { range: { low, high, lines: offering, of: lines.size } } : {}),
  };
}
