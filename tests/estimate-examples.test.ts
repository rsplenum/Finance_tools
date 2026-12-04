/**
 * The estimate's library of worked examples (site/src/estimate/examples.ts, UX-8.5). Each case is a fictional home with
 * every question and the paper's two facts answered, so its planning estimate is whole. Its total and its five levels'
 * totals are pinned from the engine; the engine's own second computation (engine/architect-check.ts) must agree; and
 * each is worked again by hand from the dated data (engine/data/architect.json, engine/data/library/), not the engine:
 *
 * - The area: sq ft × 0.3048² = sq m (1,150 → 106.838496; 1,650 → 153.290016; 3,000 → 278.70912; 3,600 → 334.450944;
 *   3,500 → 325.16064).
 * - A city's factor: the middle of its cost a sq ft over the average of the six cities' middles, 11,765 / 6 = 1,960.8333
 *   (Bengaluru 1,915 → 0.976626; Mumbai 2,500 → 1.274968; Hyderabad 1,735 → 0.884828; Chennai 1,830 → 0.933277;
 *   Delhi 1,990 → 1.014875).
 * - A false ceiling's rate: the middle of its installed range × the city's factor (no GST: the rate is installed).
 *   Bengaluru gypsum 92.5 × 0.976626 = 90.34, the living room's 342.98 sq ft = ₹30,984.81;
 *   Mumbai designer gypsum (gypsum 92.5 + multi-level 82.5) 175 × 1.274968 = 223.12, 419.91 sq ft = ₹93,690.32;
 *   Hyderabad gypsum 92.5 × 0.884828 = 81.85, 679.76 sq ft = ₹55,638.36; Chennai POP 80 × 0.933277 = 74.66, 140.51 sq ft = ₹10,490.48;
 *   Delhi gypsum 92.5 × 1.014875 = 93.88, 304.73 sq ft = ₹28,608.05.
 * - A new house's outline: each floor the built-up area over the floors; 1.25 times as long as wide, so wide =
 *   √(floor ÷ 1.25) and long = floor ÷ wide; the plot 4.5 m longer (3 m front, 1.5 m behind) and 2 m wider.
 *   Hyderabad G+1: 139.35456 sq m a floor, 13.1982 × 10.5586 m, the plot 17.6982 × 12.5586 m;
 *   Chennai G+3: 83.612736 sq m a floor, 10.2233 × 8.1786 m, the plot 14.7233 × 10.1786 m;
 *   Delhi G+4: 65.032128 sq m a floor, 9.0161 × 7.2129 m, the plot 13.5161 × 9.2129 m.
 * - The compound wall: round the plot less the 3 m gate, in running feet, at the brick wall's ₹1,200–1,500 middle × the
 *   city's factor. Hyderabad 2 × (17.6982 + 12.5586) − 3 = 57.5136 m = 188.69 rft × 1,194.52 = ₹2,25,393.98;
 *   Chennai 2 × (14.7233 + 10.1786) − 3 = 46.8039 m = 153.56 rft × 1,259.92 = ₹1,93,473.32;
 *   Delhi 2 × (13.5161 + 9.2129) − 3 = 42.4580 m = 139.30 rft × 1,370.08 = ₹1,90,852.14.
 * - The tallest house, G+4 (EST-G4): one lift at the middle of the cost guide's premium range, Rs. 25–40 lakh, with GST
 *   at 18% added, a national price the city does not scale: 32,50,000 × 1.18 = ₹38,35,000. Its steel at 5.25 kg a sq ft
 *   of the built-up area and the stair and lift cabin (11.25 + 1.9 × 1.7 = 14.48 sq m): 325.16064 + 14.48 = 339.64064
 *   sq m = 3,655.86 sq ft × 5.25 = 19,193.27 kg. Five floors are a high-rise by the model bye-laws, so that one flag decides.
 */
import { describe, expect, it } from 'vitest';
import { architect, type ArchitectEstimate } from '../engine/architect';
import { architectCheck } from '../engine/architect-check';
import RULES from '../engine/data/architect.json';
import CEILING from '../engine/data/library/ceiling.json';
import OUTSIDE from '../engine/data/library/outside.json';
import { ESTIMATE_EXAMPLES } from '../site/src/estimate/examples';
import { planPreview } from '../site/src/estimate/plan-model';
import { planDocNeeds } from '../site/src/estimate/plan-document';
import { inputOf, LEVEL_NAMES } from '../site/src/estimate/plan-state';

const FOOT = 0.3048, SQ = FOOT * FOOT;
const r2 = (x: number) => Math.round(x * 100) / 100;
const mid = (b: number[]) => b[0] + (b[1] - b[0]) / 2;
const cities = RULES.cities.list;
const avg = cities.reduce((a, c) => a + mid(c.cost), 0) / cities.length;
const factor = (id: string) => mid((cities.find((c) => c.id === id) as { cost: number[] }).cost) / avg;
const entry = (lib: { entries: { id: string; rate?: number[]; parts?: { id: string; n: number }[] }[] }, id: string) => lib.entries.find((e) => e.id === id)!;
/** An installed entry's middle, or a set's parts' middles added up. */
const middleOf = (lib: typeof CEILING, id: string): number => {
  const e = entry(lib as never, id);
  return e.parts ? e.parts.reduce((a, p) => a + p.n * middleOf(lib, p.id), 0) : mid(e.rate!);
};
const line = (e: ArchitectEstimate, key: string) => e.lines.find((l) => l.key === key)!;

/** Pinned from the engine's run, each worked again above. */
const PINNED: Record<string, { total: number; levels: number[]; sqm: number; ceiling: { entry: string; rate: number; amount: number } }> = {
  'flat-3bhk': { total: 2095798.33, levels: [769391.02, 1249702.61, 2095798.33, 3322635.59, 5797874.07], sqm: 106.838496, ceiling: { entry: 'fc-gypsum', rate: 90.34, amount: 30984.81 } },
  'flat-luxury': { total: 5508149.7, levels: [1657302.14, 2399153.82, 3575730.47, 5508149.7, 10209927.4], sqm: 153.290016, ceiling: { entry: 'fc-gypsum-designer', rate: 223.12, amount: 93690.32 } },
  'house-4bhk': { total: 7777023.77, levels: [5377954.5, 6302552.44, 7777023.77, 10608108.82, 16255615.24], sqm: 278.70912, ceiling: { entry: 'fc-gypsum', rate: 81.85, amount: 55638.36 } },
  'house-g3': { total: 7363392.03, levels: [6190083.3, 7363392.03, 9201082.99, 12626921.98, 19500685.03], sqm: 334.450944, ceiling: { entry: 'fc-pop', rate: 74.66, amount: 10490.48 } },
  'house-g4': { total: 13008486.54, levels: [8064495.59, 9191097.79, 13008486.54, 16217773.71, 22303610.82], sqm: 325.16064, ceiling: { entry: 'fc-gypsum', rate: 93.88, amount: 28608.05 } },
};
const WALL: Record<string, { rft: number; rate: number; amount: number }> = {
  'house-4bhk': { rft: 188.69, rate: 1194.52, amount: 225393.98 },
  'house-g3': { rft: 153.56, rate: 1259.92, amount: 193473.32 },
  'house-g4': { rft: 139.3, rate: 1370.08, amount: 190852.14 },
};
/** A house of five floors is a high-rise by the model bye-laws: the one flag that decides, on the G+4 example alone. */
const HIGH_RISE = /^A house of 5 floors is a high-rise by the Model Building Bye-Laws 2016/;

describe('the estimate\'s example library', () => {
  it('starts with the Pune flat, then the new cases in plain-word groups, ids unique', () => {
    expect(ESTIMATE_EXAMPLES.map((x) => [x.case.id, x.case.group])).toEqual([
      ['pune-flat', 'Flats'], ['flat-3bhk', 'Flats'], ['flat-luxury', 'Flats'], ['house-4bhk', 'Houses built new'], ['house-g3', 'Houses built new'], ['house-g4', 'Houses built new'],
    ]);
  });

  for (const x of ESTIMATE_EXAMPLES.filter((y) => y.case.id !== 'pune-flat')) {
    const id = x.case.id as string, s = x.make(), input = inputOf(s), e = architect(input) as ArchitectEstimate, p = PINNED[id];
    describe(`${id}: ${x.case.line}`, () => {
      it(`is whole: every question answered, nothing blocks it, the paper's facts in, ${id === 'house-g4' ? 'only the high-rise flag decides' : 'no flag that decides'}`, () => {
        const v = planPreview(s);
        expect([v.needs, v.blocked, planDocNeeds(s.doc)]).toEqual([[], undefined, []]);
        const decides = e.flags.filter((f) => f.decides).map((f) => f.text);
        if (id === 'house-g4') expect(decides).toEqual([expect.stringMatching(HIGH_RISE)]);
        else expect(decides).toEqual([]);
      });

      it('pins its total and its five levels\' totals; each level priced afresh agrees', () => {
        expect(e.total).toBe(p.total);
        expect(planPreview(s).view?.n.total).toBe(p.total);
        expect(planPreview(s).view?.strip.map((z) => z.n)).toEqual(p.levels);
        expect(p.levels[(s.level as number) - 1]).toBe(p.total);
        for (const lv of [1, 2, 3, 4, 5] as const) expect((architect({ ...input, level: lv }) as ArchitectEstimate).total, `level ${lv}`).toBe(p.levels[lv - 1]);
      });

      it('agrees with the engine\'s own second computation', () => {
        expect(Math.abs(architectCheck(input).total - e.total)).toBeLessThan(0.01);
      });

      it('works the area by hand: sq ft × 0.3048²', () => {
        const sqft = Number(s.area.replace(/,/g, ''));
        expect(sqft * SQ).toBeCloseTo(p.sqm, 6);
        if (e.house) expect(e.house.builtSqm).toBeCloseTo(sqft * SQ, 6);
        else expect(e.carpetSqm).toBeCloseTo(sqft * SQ, 6);
      });

      it('prices the living room\'s false ceiling by hand: the range\'s middle × the city\'s factor, times its area', () => {
        const l = line(e, 'living:false-ceiling:false-ceiling'), rate = r2(middleOf(CEILING, p.ceiling.entry) * factor(s.city as string));
        expect([l.entry, rate, r2(l.qty * rate)]).toEqual([p.ceiling.entry, p.ceiling.rate, p.ceiling.amount]);
        expect([l.rate, l.amount]).toEqual([p.ceiling.rate, p.ceiling.amount]);
      });

      if (s.kind === 'build') it('works the house\'s outline, plot and compound wall by hand', () => {
        const h = e.house!, floors = s.floors as number, foot = p.sqm / floors, b = Math.sqrt(foot / RULES.house.shape.aspect), l = foot / b;
        expect(h.floors).toBe(floors);
        expect(h.footprint).toBeCloseTo(foot, 6);
        expect([h.l, h.b]).toEqual([expect.closeTo(l, 6), expect.closeTo(b, 6)]);
        expect([h.plot.l, h.plot.b]).toEqual([expect.closeTo(l + 4.5, 6), expect.closeTo(b + 2, 6)]);
        const run = 2 * (l + 4.5 + b + 2) - RULES.house.outside.gate.w, rft = r2(run / FOOT), rate = r2(mid(entry(OUTSIDE as never, 'cw-brick-230').rate!) * factor(s.city as string));
        expect([rft, rate, r2(rft * rate)]).toEqual([WALL[id].rft, WALL[id].rate, WALL[id].amount]);
        expect(line(e, 'flat:compound-wall:compound-wall')).toMatchObject({ qty: WALL[id].rft, rate: WALL[id].rate, amount: WALL[id].amount, entry: 'cw-brick-230' });
      });

      if (id === 'house-g4') it('counts one lift and the tall house\'s steel by hand; a lower house has neither', () => {
        const lift = entry(OUTSIDE as never, 'lift-premium'), cabin = RULES.house.stair.w * RULES.house.stair.l + RULES.house.lift.w * RULES.house.lift.d;
        expect(mid(lift.rate!) * 1.18).toBe(3835000);
        expect(line(e, 'flat:lift:one')).toMatchObject({ entry: 'lift-premium', qty: 1, rate: 3835000, amount: 3835000 });
        expect(e.sections.find((z) => z.id === 'lift')).toMatchObject({ on: true, amount: 3835000, lines: 1 });
        expect(cabin).toBeCloseTo(14.48, 9);
        const kg = r2((p.sqm + cabin) / SQ * RULES.house.tall.steel);
        expect([RULES.house.tall.steel, kg]).toEqual([5.25, 19193.27]);
        expect(line(e, 'flat:steel:struct:steel').qty).toBe(kg);
        const four = architect({ ...input, floors: 4 }) as ArchitectEstimate;
        expect(four.lines.some((l) => l.section === 'lift')).toBe(false);
        expect(four.house!.lift).toBe(0);
        expect(line(four, 'flat:steel:struct:steel').qty).toBe(r2((p.sqm + RULES.house.stair.w * RULES.house.stair.l) / SQ * RULES.house.thumb.steel));
      });

      it('gives a hint for each question, naming its answer, and never says "architect"', () => {
        const walk = ['work', s.kind === 'build' ? 'floors' : 'home', 'city', 'area', 'bhk', 'level'];
        expect(Object.keys(x.case.hints).sort()).toEqual([...walk].sort());
        const city = (cities.find((c) => c.id === s.city) as { name: string }).name;
        expect(x.case.hints.city).toContain(city);
        expect(x.case.hints.area).toContain(s.area);
        expect(x.case.hints.bhk).toContain(`${s.bhk} BHK`);
        expect(x.case.hints.level).toContain(LEVEL_NAMES[(s.level as number) - 1]);
        if (s.kind === 'build') expect(x.case.hints.floors).toContain(`G+${(s.floors as number) - 1}`);
        expect(x.case.line).toContain(city);
        expect(JSON.stringify(x.case)).not.toMatch(/architect/i);
      });
    });
  }
});
