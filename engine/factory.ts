/**
 * A factory shed (EST9, UX-20.1): its outline, frame and the quantities of each `fac:` rule, worked out as a builder takes
 * them off a pre-engineered shed's drawings. Every figure comes from the `factory` block of engine/data/architect.json,
 * each with its source and reason; the shed's floor area and its workers are the user's. Pure, no DOM; architect.ts prices
 * the quantities and engine/factory-check.ts works them out a second way.
 */
import RULES from './data/architect.json';
import type { Rules } from './architect';
import { inr } from './util';

const F = (RULES as unknown as Rules).factory;
const f2 = (x: number) => x.toFixed(2);
const up = (x: number) => Math.ceil(x - 1e-9);

/** A shed: lengths in metres, areas in sq m, volumes in cu m; each figure as the rules give it from the user's area and workers. */
export interface Shed {
  sqm: number; workers: number; eave: number;
  /** The width across the frames (the user's, when given), the length along them, the spans across and each span's width. */
  w: number; l: number; ownWidth: boolean; /** The rule's width, the user's or not: Professional's "Assumed" until typed over. */ ruleW: number; spans: number; spanW: number;
  /** The frames along the length, one at each end and one every bay, and their columns: one at each side of every span. */
  frames: number; columns: number;
  /** The ridge's height: the eaves and the rise over half a span at the roof's slope (EST9c: the engine's, not the page's). */
  ridge: number;
  /** The roof's sloping area, its skylights' share, the shutters and the walls' run outside the shutters. */
  roof: number; skylight: number; shutters: number; shutterW: number; shutterH: number; around: number; dadoRun: number;
  /** The wall sheets above the dado and the shutters, and the gables' triangles, before laps. */
  wallSheet: number;
  footings: number; plinth: number; slab: number; concrete: number; brickwork: number;
  /** The women and men among the workers (`factory.women`), and the latrines for each: the Model Rules count them apart. */
  women: number; men: number; latrinesWomen: number; latrinesMen: number;
  latrines: number; urinals: number; officeSqm: number; officeDepth: number;
  plot: { l: number; b: number; sqm: number }; dayLitres: number; sump: number; tank: number;
}

/** A shed of `sqm` sq m of floor for `workers` workers, `eave` metres to the eaves, `widthM` across when the user gives it. */
export function shedOf(sqm: number, workers: number, eave: number, widthM?: number): Shed {
  const ownWidth = widthM !== undefined, ruleW = Math.sqrt(sqm / F.plan.ratio), w = widthM ?? ruleW, l = sqm / w;
  const spans = up(w / F.span.m), spanW = w / spans, frames = up(l / F.bay.m) + 1, columns = frames * (spans + 1);
  const roof = l * w * Math.sqrt(1 + F.slope.value ** 2), skylight = roof * F.skylight.share;
  const shutters = Math.max(F.shutter.min, up(sqm / F.shutter.perSqm)), shutterW = F.shutter.w, shutterH = Math.min(F.shutter.h, eave - 0.5);
  const around = 2 * (l + w), dadoRun = around - shutters * shutterW;
  // Above the dado outside the shutters, above each shutter, and the gable's triangle at each end of every span (rise = half a span × slope).
  const gables = 2 * spans * 0.5 * spanW * (spanW / 2) * F.slope.value;
  const wallSheet = dadoRun * (eave - F.dado.m) + shutters * shutterW * (eave - shutterH) + gables;
  const footings = columns * F.footing.cum, plinth = around * F.plinth.b * F.plinth.d, slab = sqm * F.slab.m;
  const brickwork = dadoRun * F.dado.m * F.dado.thick;
  const L = F.latrines, U = F.urinals;
  const women = Math.round(workers * F.women.share), men = workers - women;
  const latrinesWomen = up(women / L.womenPer), latrinesMen = men <= L.first ? up(men / L.per) : up(L.first / L.per) + up((men - L.first) / L.then);
  const latrines = latrinesWomen + latrinesMen;
  const urinals = men <= U.first ? up(men / U.per) : up(U.first / U.per) + up((men - U.first) / U.then);
  const officeSqm = Math.max(F.office.min, sqm * F.office.share) + latrines * F.toilet.latrineSqm + urinals * F.toilet.urinalSqm;
  const officeDepth = officeSqm / w, p = F.plot;
  const plot = { l: p.front + officeDepth + l + p.rear, b: 2 * p.side + w, sqm: 0 };
  plot.sqm = plot.l * plot.b;
  const dayLitres = workers * F.water.lpcd, step = F.water.step;
  return {
    sqm, workers, eave, w, l, ownWidth, ruleW, spans, spanW, frames, columns, ridge: eave + (spanW / 2) * F.slope.value, roof, skylight, shutters, shutterW, shutterH, around, dadoRun, wallSheet,
    footings, plinth, slab, concrete: footings + plinth + slab, brickwork, women, men, latrinesWomen, latrinesMen, latrines, urinals, officeSqm, officeDepth, plot, dayLitres,
    sump: up((dayLitres * F.water.sumpDays) / step) * step, tank: up((dayLitres * F.water.tankDays) / step) * step,
  };
}

/** The quantity a `fac:` rule gives for the shed, in its base unit (sq m, m, a count, the material's unit, litres), and how. */
export function measureFactory(rule: string, s: Shed, office = true): { base: number; how: string } | null {
  if (!rule.startsWith('fac:')) return null;
  const what = rule.slice(4), C = F.concrete, M = F.mortar, parts = C.mix[0] + C.mix[1] + C.mix[2], mParts = M.mix[0] + M.mix[1];
  const dryC = s.concrete * C.dry, dryM = s.brickwork * M.dry, bags = (dry: number, share: number) => (dry * share * C.cementKgCum) / C.bagKg;
  const shed = `${f2(s.l)} × ${f2(s.w)} m`, laps = 1 + F.laps.value, lapWord = `${(F.laps.value * 100).toFixed(0)}% for laps`;
  const concreteWords = `${f2(s.concrete)} cu m of concrete (footings ${f2(s.footings)}, plinth beam ${f2(s.plinth)}, floor slab ${f2(s.slab)})`;
  switch (what) {
    case 'floor': return { base: s.sqm, how: `The shed's floor, ${shed}: ${f2(s.sqm)} sq m` };
    case 'concrete': return { base: s.concrete, how: `Footings ${s.columns} × ${f2(F.footing.cum)} cu m = ${f2(s.footings)}, plinth beam ${f2(s.around)} m × ${F.plinth.b} × ${F.plinth.d} m = ${f2(s.plinth)}, floor slab ${f2(s.sqm)} sq m × ${F.slab.m} m = ${f2(s.slab)}: ${f2(s.concrete)} cu m` };
    case 'footwork': return { base: s.footings + s.plinth, how: `Footings ${s.columns} × ${f2(F.footing.cum)} cu m = ${f2(s.footings)} and plinth beam ${f2(s.around)} m × ${F.plinth.b} × ${F.plinth.d} m = ${f2(s.plinth)}: ${f2(s.footings + s.plinth)} cu m; the floor slab's laying is its own line` };
    case 'brickwork': return { base: s.brickwork, how: `${f2(s.dadoRun)} m of wall outside the shutters × ${F.dado.m} m high × ${F.dado.thick} m thick: ${f2(s.brickwork)} cu m` };
    case 'cement': {
      const c = bags(dryC, C.mix[0] / parts), m = bags(dryM, M.mix[0] / mParts);
      return { base: c + m, how: `Concrete ${C.mix.join(':')}: ${concreteWords} × ${C.dry} dry = ${f2(dryC)} cu m, a ${C.mix[0]}/${parts} share at ${C.cementKgCum} kg a cu m = ${f2(c)} bags; mortar ${M.mix.join(':')} for ${f2(s.brickwork)} cu m of brickwork, ${f2(dryM)} cu m dry = ${f2(m)} bags: ${f2(c + m)} bags of ${C.bagKg} kg` };
    }
    case 'sand': {
      const c = dryC * (C.mix[1] / parts), m = dryM * (M.mix[1] / mParts);
      return { base: c + m, how: `Concrete ${f2(dryC)} cu m dry × ${C.mix[1]}/${parts} = ${f2(c)} cu m; mortar ${f2(dryM)} cu m dry × ${M.mix[1]}/${mParts} = ${f2(m)} cu m: ${f2(c + m)} cu m` };
    }
    case 'aggregate': {
      const c = dryC * (C.mix[2] / parts);
      return { base: c, how: `Concrete ${f2(dryC)} cu m dry × ${C.mix[2]}/${parts}: ${f2(c)} cu m` };
    }
    case 'rebar': {
      const tied = (s.footings + s.plinth) * C.steelKgCum, mesh = s.sqm * (2 / F.slab.spacing) * F.slab.barKgM;
      return { base: tied + mesh, how: `Footings and plinth beam ${f2(s.footings + s.plinth)} cu m × ${C.steelKgCum} kg = ${f2(tied)} kg; the floor slab's mesh both ways every ${F.slab.spacing} m, ${f2(s.sqm)} sq m × ${f2(2 / F.slab.spacing)} m × ${F.slab.barKgM} kg a m = ${f2(mesh)} kg: ${f2(tied + mesh)} kg` };
    }
    case 'bricks': return { base: s.brickwork * F.brick.perCum, how: `${f2(s.brickwork)} cu m of brickwork × ${F.brick.perCum} bricks: ${inr(Math.round(s.brickwork * F.brick.perCum))} bricks` };
    case 'steel': return { base: s.sqm * F.steel.kgSqm, how: `${f2(s.sqm)} sq m of shed × ${F.steel.kgSqm} kg a sq m: ${inr(Math.round(s.sqm * F.steel.kgSqm))} kg` };
    case 'roof': {
      const a = (s.roof - s.skylight) * laps;
      return { base: a, how: `The roof's slope ${shed} × ${f2(Math.sqrt(1 + F.slope.value ** 2))} = ${f2(s.roof)} sq m, less ${f2(s.skylight)} sq m of skylights, and ${lapWord}: ${f2(a)} sq m` };
    }
    case 'wall': return { base: s.wallSheet * laps, how: `Above the ${F.dado.m} m brick wall to the ${f2(s.eave)} m eaves round ${f2(s.dadoRun)} m, above ${s.shutters} shutters, and the gables: ${f2(s.wallSheet)} sq m, and ${lapWord}: ${f2(s.wallSheet * laps)} sq m` };
    case 'skylight': return { base: s.skylight, how: `${(F.skylight.share * 100).toFixed(0)}% of the roof's ${f2(s.roof)} sq m: ${f2(s.skylight)} sq m` };
    case 'fixing': return { base: s.roof + s.wallSheet, how: `The roof's ${f2(s.roof)} sq m and the walls' ${f2(s.wallSheet)} sq m of sheets: ${f2(s.roof + s.wallSheet)} sq m` };
    case 'vents': { const n = up(s.sqm / F.vent.sqm); return { base: n, how: `One for each ${F.vent.sqm} sq m of the ${f2(s.sqm)} sq m floor: ${n}` }; }
    case 'gutter': { const n = s.spans + 1, m = n * s.l; return { base: m, how: `${n} runs along the ${f2(s.l)} m length, ${s.spans > 1 ? `the two eaves and ${s.spans - 1} valley${s.spans > 2 ? 's' : ''}` : 'one at each eave'}: ${f2(m)} m` }; }
    case 'shutters': { const a = s.shutters * s.shutterW * s.shutterH; return { base: a, how: `${s.shutters} shutters, each ${f2(s.shutterW)} × ${f2(s.shutterH)} m: ${f2(a)} sq m` }; }
    case 'lights': { const n = up(s.sqm / F.lights.sqm); return { base: n, how: `One for each ${F.lights.sqm} sq m of the ${f2(s.sqm)} sq m floor: ${n}` }; }
    case 'extinguishers': { const n = Math.max(F.extinguisher.min, up(s.sqm / F.extinguisher.sqm)); return { base: n, how: `One for each ${F.extinguisher.sqm} sq m of floor, at least ${F.extinguisher.min}: ${n}` }; }
    case 'office': return { base: s.officeSqm, how: `An office of ${f2(Math.max(F.office.min, s.sqm * F.office.share))} sq m (${(F.office.share * 100).toFixed(0)}% of the floor, at least ${F.office.min}), ${s.latrines} latrines × ${F.toilet.latrineSqm} sq m and ${s.urinals} urinals × ${F.toilet.urinalSqm} sq m: ${f2(s.officeSqm)} sq m` };
    case 'latrines': {
      const L = F.latrines, w = `${s.women} women, one for each ${L.womenPer}: ${s.latrinesWomen}`;
      const m = s.men <= L.first ? `${s.men} men, one for each ${L.per}: ${s.latrinesMen}` : `${s.men} men, one for each ${L.per} of the first ${L.first} and one for each ${L.then} after: ${s.latrinesMen}`;
      return { base: s.latrines, how: `Of ${s.workers} workers, ${(F.women.share * 100).toFixed(0)}% taken as women: ${w}; ${m}; ${s.latrines} in all` };
    }
    case 'urinals': return { base: s.urinals, how: s.men <= F.urinals.first ? `For the ${s.men} men, one for each ${F.urinals.per}: ${s.urinals}` : `For the ${s.men} men, one for each ${F.urinals.per} of the first ${F.urinals.first} and one for each ${F.urinals.then} after: ${s.urinals}` };
    case 'sump': return { base: s.sump, how: `${s.workers} workers × ${F.water.lpcd} litres a day${F.water.sumpDays !== 1 ? ` × ${F.water.sumpDays} days` : ''} = ${inr(s.dayLitres * F.water.sumpDays)} litres, rounded up to ${inr(s.sump)} litres` };
    case 'tank': return { base: s.tank, how: `${s.workers} workers × ${F.water.lpcd} litres a day × ${F.water.tankDays} of a day = ${inr(s.dayLitres * F.water.tankDays)} litres, rounded up to ${inr(s.tank)} litres` };
    case 'rwh': { const n = Math.max(1, up((s.l * s.w) / F.rwh.sqm)); return { base: n, how: `One recharge pit for each ${inr(F.rwh.sqm)} sq m of roof, ${f2(s.l * s.w)} sq m: ${n}` }; }
    case 'compound': {
      const P = 2 * (s.plot.l + s.plot.b), m = Math.max(0, P - F.gate.w);
      return { base: m, how: `Round the plot, ${f2(s.plot.l)} × ${f2(s.plot.b)} m (${F.plot.front} m in front, ${F.plot.side} m at the sides and ${F.plot.rear} m behind), 2 × (${f2(s.plot.l)} + ${f2(s.plot.b)}) = ${f2(P)} m, less the ${f2(F.gate.w)} m gate: ${f2(m)} m` };
    }
    case 'gate': return { base: F.gate.w * F.gate.h, how: `A gate ${f2(F.gate.w)} m wide and ${f2(F.gate.h)} m high, for a truck: ${f2(F.gate.w * F.gate.h)} sq m` };
    case 'paving': {
      // Without the office and toilets, their strip in front of the shed is paved with the rest: the plot keeps room for them (EST9b).
      const open = Math.max(0, s.plot.sqm - s.sqm - (office ? s.officeSqm : 0));
      return { base: open, how: office ? `The plot's ${f2(s.plot.sqm)} sq m less the shed's ${f2(s.sqm)} and the office's ${f2(s.officeSqm)} sq m: ${f2(open)} sq m` : `The plot's ${f2(s.plot.sqm)} sq m less the shed's ${f2(s.sqm)} sq m, the office's strip paved too: ${f2(open)} sq m` };
    }
  }
  return null;
}

/** Each `fac:` rule's kind of quantity, for the library's units: the rest are counts. */
export const FAC_DIM: Record<string, 'area' | 'length' | 'material' | 'volume'> = {
  'fac:floor': 'area', 'fac:roof': 'area', 'fac:wall': 'area', 'fac:skylight': 'area', 'fac:fixing': 'area', 'fac:shutters': 'area', 'fac:office': 'area', 'fac:gate': 'area', 'fac:paving': 'area',
  'fac:gutter': 'length', 'fac:compound': 'length',
  'fac:cement': 'material', 'fac:sand': 'material', 'fac:aggregate': 'material', 'fac:rebar': 'material', 'fac:bricks': 'material', 'fac:steel': 'material', 'fac:concrete': 'material', 'fac:footwork': 'material', 'fac:brickwork': 'material',
  'fac:sump': 'volume', 'fac:tank': 'volume',
};
