/**
 * The factory shed's second computation (EST9), written apart from engine/factory.ts and architect.ts on purpose: the shed's
 * length found first from its floor and its shape, the spans and bays counted one at a time, the roof added up slope by slope,
 * the walls side by side, the gables triangle by triangle, the toilets tier by tier, cement as bags a cubic metre first, the
 * tanks filled a step at a time, and the library priced by architect-check.ts's own walk. architect.ts shows no figure
 * unless both agree.
 */
import RULES from './data/architect.json';
import { round2 } from './util';
import { ENTRIES, FAMILIES, type Entry, type ItemKind, type Unit } from './library';
import type { ArchitectInput, Rules } from './architect';
import type { ArchitectCheck, CheckLine } from './architect-check';

const Q = RULES as unknown as Rules, F = Q.factory;
const FOOT = 0.3048;
/** The fewest whole steps of `each` that reach `x`, counted. */
const steps = (x: number, each: number) => { let k = 0; while (k * each < x - 1e-9) k++; return k; };

/** The shed's quantities, by rule, in sq m, m, counts, the material's unit or litres. */
/** `officeOn`: the office and toilets built; without them their strip is paved with the rest of the plot. */
export function shedQuantities(input: ArchitectInput, officeOn = true): Map<string, number> {
  const area = input.areaUnit === 'sqm' ? (input.area as number) : (input.area as number) * FOOT * FOOT;
  const workers = input.workers as number, eave = input.heightM ?? F.eave.m;
  const len = input.widthM === undefined ? Math.sqrt(area * F.plan.ratio) : area / input.widthM, wide = area / len;
  let spans = 1;
  while (wide / spans > F.span.m + 1e-9) spans++;
  const spanW = wide / spans, frames = steps(len, F.bay.m) + 1, columns = (spans + 1) * frames;
  const slopeRun = (spanW / 2) * Math.hypot(1, F.slope.value);
  let roof = 0;
  for (let i = 0; i < spans; i++) roof += 2 * slopeRun * len;
  const skylight = F.skylight.share * roof;
  const shutters = Math.max(F.shutter.min, steps(area, F.shutter.perSqm)), shutH = eave - 0.5 < F.shutter.h ? eave - 0.5 : F.shutter.h;
  const sides = [len, wide, len, wide], run = sides.reduce((a, b) => a + b, 0), doors = shutters * F.shutter.w, solid = run - doors;
  let gables = 0;
  for (let i = 0; i < 2 * spans; i++) gables += (spanW * ((spanW / 2) * F.slope.value)) / 2;
  const wall = solid * (eave - F.dado.m) + doors * (eave - shutH) + gables;
  const footings = F.footing.cum * columns, plinth = F.plinth.b * F.plinth.d * run, slab = F.slab.m * area, concrete = footings + plinth + slab;
  const brickwork = solid * F.dado.thick * F.dado.m;
  const C = F.concrete, M = F.mortar, cParts = C.mix.reduce((a, b) => a + b, 0), mParts = M.mix.reduce((a, b) => a + b, 0);
  const bagsPerCum = (C.dry * C.mix[0] * C.cementKgCum) / (cParts * C.bagKg), mortarBagsPerCum = (M.dry * M.mix[0] * C.cementKgCum) / (mParts * C.bagKg);
  const L = F.latrines, U = F.urinals;
  // Men and women apart (rule 44): the women at one a 25 throughout, the men tier by tier; urinals for the men alone (rule 48).
  const women = Math.floor(workers * F.women.share + 0.5), men = workers - women;
  const latrines = steps(women, L.womenPer) + steps(Math.min(men, L.first), L.per) + steps(Math.max(0, men - L.first), L.then);
  const urinals = steps(Math.min(men, U.first), U.per) + steps(Math.max(0, men - U.first), U.then);
  const office = (area * F.office.share > F.office.min ? area * F.office.share : F.office.min) + F.toilet.latrineSqm * latrines + F.toilet.urinalSqm * urinals;
  const plotL = F.plot.rear + len + office / wide + F.plot.front, plotB = wide + F.plot.side + F.plot.side;
  const fill = (litres: number) => { let t = 0; while (t < litres - 1e-9) t += F.water.step; return t; };
  const q = new Map<string, number>([
    ['floor', area], ['concrete', concrete], ['footwork', footings + plinth], ['brickwork', brickwork],
    ['cement', concrete * bagsPerCum + brickwork * mortarBagsPerCum],
    ['sand', (concrete * C.dry * C.mix[1]) / cParts + (brickwork * M.dry * M.mix[1]) / mParts],
    ['aggregate', (concrete * C.dry * C.mix[2]) / cParts],
    ['rebar', C.steelKgCum * footings + C.steelKgCum * plinth + F.slab.barKgM * (area / F.slab.spacing) * 2],
    ['bricks', F.brick.perCum * brickwork], ['steel', F.steel.kgSqm * area],
    ['roof', (1 + F.laps.value) * (roof - skylight)], ['wall', (1 + F.laps.value) * wall], ['skylight', skylight], ['fixing', wall + roof],
    ['vents', steps(area, F.vent.sqm)], ['gutter', len * (spans + 1)], ['shutters', shutters * F.shutter.w * shutH],
    ['lights', steps(area, F.lights.sqm)], ['extinguishers', Math.max(F.extinguisher.min, steps(area, F.extinguisher.sqm))],
    ['office', office], ['latrines', latrines], ['urinals', urinals],
    ['sump', fill(workers * F.water.lpcd * F.water.sumpDays)], ['tank', fill(workers * F.water.lpcd * F.water.tankDays)],
    ['rwh', Math.max(1, steps(len * wide, F.rwh.sqm))],
    ['compound', Math.max(0, plotL + plotB + plotL + plotB - F.gate.w)], ['gate', F.gate.h * F.gate.w],
    ['paving', Math.max(0, plotL * plotB - area - (officeOn ? office : 0))],
  ]);
  return q;
}

/** The shed's lines, sections, total, split, stages and range by the choices, priced by `rate` (architect-check.ts's walk). */
export function shedCheck(input: ArchitectInput, banded: boolean, rate: (id: string, city: string | undefined) => number | null): ArchitectCheck {
  const level = input.level as number;
  const shown = (sec: string) => !!Q.sections.find((x) => x.id === sec)?.kinds?.includes('factory');
  const switched = (sec: string) => { const by = Q.sections.find((x) => x.id === sec)?.follows; return input.sections?.[sec] ?? (by ? input.sections?.[by] : undefined); };
  const on = (sec: string) => shown(sec) && (switched(sec) ?? Q.kinds.factory.on.includes(sec));
  const q = shedQuantities(input, on('amenities'));
  const levelAt = (sec: string) => (Q.sections.find((x) => x.id === sec)?.slider ? input.sliders?.[sec] ?? level : level);
  const kindOf = (u: Unit) => (u === 'sqft' || u === 'sqm' ? 'area' : u === 'rft' || u === 'm' ? 'length' : u);
  const inUnit = (base: number, u: Unit) => (u === 'sqft' ? base / (FOOT * FOOT) : u === 'rft' ? base / FOOT : base);
  const lines = new Map<string, CheckLine>(), sections = new Map<string, number>(), split: Record<ItemKind, number> = { fixed: 0, movable: 0, appliance: 0 };
  let total = 0, low = 0, high = 0, offering = 0;
  for (const slot of Q.templates.flat) {
    if (!slot.kinds?.includes('factory') || !on(slot.section) || (slot.needs && !on(slot.needs))) continue;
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
  for (const st of F.stages) {
    const x = st.sections.reduce((t, sec) => t + (sections.get(sec) ?? 0), 0);
    if (Math.abs(x) >= 0.005) stages.set(st.id, x);
  }
  return {
    lines, sections, total, split, rooms: new Map(), roomsSqm: 0, plannedSqm: 0, stages, shares: new Map(),
    ...(banded ? { range: { low, high, lines: offering, of: lines.size } } : {}),
  };
}
