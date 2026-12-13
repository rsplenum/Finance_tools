// The construction estimate for a factory shed (EST9, ledger UX-20.1). Every figure here is worked twice: by the engine
// (engine/factory.ts through engine/architect.ts) and by its own route (engine/factory-check.ts), which the engine must
// agree with before it shows any figure; and the hand-worked lines below are worked a third time in the comments.
// Model-worked fictional cases, never anyone's real shed (CLAUDE.md 15).
import { describe, expect, it } from 'vitest';
import { architect, levelName, levelRuns, type ArchitectInput } from '../engine/architect';
import { shedQuantities } from '../engine/factory-check';
import { measureFactory, shedOf } from '../engine/factory';
import { EMPTY_PLAN, inputOf, planNeeds, shedSaid, type PlanState } from '../site/src/estimate/plan-state';

const shed = (area: number, workers: number, more: Partial<ArchitectInput> = {}): ArchitectInput =>
  ({ kind: 'factory', city: 'bengaluru', area, areaUnit: 'sqft', workers, level: 3, ...more }) as ArchitectInput;
const est = (i: ArchitectInput) => architect(i) as Exclude<ReturnType<typeof architect>, { needs: unknown } | { blocked: string }>;
const line = (e: ReturnType<typeof est>, name: RegExp) => e.lines.find((l) => name.test(l.name));

describe('A factory shed of 20,000 sq ft for 60 workers in Bengaluru, level 3', () => {
  const e = est(shed(20000, 60));
  it('is shown: the two computations agree on every line', () => {
    expect('blocked' in e || 'needs' in e).toBe(false);
    // 27 lines and ₹1,75,83,990.64 before brickwork labour was priced (EST9b); its line, worked by hand:
    // (2 × (30.48 + 60.96) − 2 shutters × 4 m) × 3 m × 0.23 m = 120.67 cu m × ₹1,269.61 = ₹1,53,203.84; together ₹1,77,37,194.48.
    // EST9c, worked line by line against main: the yard in 80 mm pavers, (39 + 60) ÷ 2 + (10 + 16) ÷ 2 × 0.976625 (the city, as the
    // office's 1,562.60 ÷ 1,600) = ₹62.20 a sq ft × 12,023.81 = ₹7,47,880.98 (was sandstone, ₹29,64,532.77); a plain WC and basin,
    // 11,500 + 2 × 480 × 0.976625 = ₹12,437.56 × 3 = ₹37,312.68 (was ₹77,479.68); 1 urinal for 48 men (was 2 for 60 workers,
    // − ₹1,043.78), so the office 1 sq m less (1,291.49 sq ft, − ₹16,829.21) and the compound wall 753.78 m (− ₹290.06):
    // ₹1,77,37,194.48 − ₹22,74,981.84 = ₹1,54,62,212.64.
    // EST9d, two labour lines priced (civilsir, 02-01-2024): concreting the footings and plinth beam, (1,250 + 1,400) ÷ 2 × 0.976625
    // = ₹1,294.03 a cu m × 60.93 cu m = ₹78,845.25; bar bending, (7 + 12) ÷ 2 × 0.976625 = ₹9.28 a kg × 12,213.59 kg = ₹1,13,342.12;
    // ₹1,54,62,212.64 + ₹78,845.25 + ₹1,13,342.12 = ₹1,56,54,400.01, in 30 lines.
    expect(e.lines.length).toBe(30);
    expect(e.total).toBeCloseTo(15654400.01, 2);
    expect(line(e, /footings and plinth beam/)?.amount).toBeCloseTo(78845.25, 2);
    expect(line(e, /bar bending/)?.amount).toBeCloseTo(113342.12, 2);
  });
  it('lays the floor out twice as long as wide, under the rule (D-UX-435: assumed, said)', () => {
    // 20,000 sq ft × 0.09290304 = 1,858.0608 sq m; width = √(1,858.0608 ÷ 2) = 30.48 m; length 60.96 m.
    expect(e.shed?.w).toBeCloseTo(30.48, 2);
    expect(e.assumptions.some((a) => /60\.96/.test(a.brief) && /30\.48/.test(a.brief))).toBe(true);
  });
  it('prices the steel frame at 25 kg a sq m of floor', () => {
    // 1,858.0608 sq m × 25 kg = 46,451.52 kg.
    expect(line(e, /frame|PEB/i)?.qty).toBeCloseTo(46451.52, 2);
  });
  it('counts the rebar from the footings and the floor slab', () => {
    // Footings and plinth (42 + 18.93) cum × 80 kg = 4,874.2; slab 1,858.06 sq m, an 8 mm bar (0.395 kg a m) at 200 mm both ways: 2 ÷ 0.2 × 0.395 = 3.95 kg a sq m = 7,339.3; together 12,213.6 kg.
    expect(shedQuantities(shed(20000, 60)).get('rebar')).toBeCloseTo(12213.59, 1);
  });
  it('splits the cost into stages that add to the whole', () => {
    expect((e.stages ?? []).reduce((t, s) => t + s.amount, 0)).toBeCloseTo(e.total, 1);
  });
  it('names the labour it cannot yet price instead of taking it as nil (CLAUDE.md 14)', () => {
    expect(e.flags.some((f) => f.decides)).toBe(true);
  });
});

describe('The extreme case: 2,00,000 sq ft for 1,000 workers', () => {
  it('agrees and is shown, every level', () => {
    const i = shed(200000, 1000), e = est(i);
    expect('blocked' in e || 'needs' in e).toBe(false);
    expect(e.total).toBeGreaterThan(est(shed(20000, 60)).total * 5);
    const runs = levelRuns(i);
    expect('blocked' in runs || 'needs' in runs).toBe(false);
  });
  it('a narrow shed typed in Professional agrees too', () => {
    const e = est(shed(20000, 60, { widthM: 12, heightM: 10 }));
    expect('blocked' in e || 'needs' in e).toBe(false);
  });
});

describe('The shed\'s last points (EST9c)', () => {
  it('counts latrines for women and men apart, and urinals for the men (Model Rules 44 and 48)', () => {
    // 1,000 workers, one in five a woman: 200 women at one a 25 = 8; 800 men, 100 ÷ 25 = 4 and 700 ÷ 50 = 14, so 18; 26 latrines.
    // Urinals for the 800 men: 500 ÷ 50 = 10 and 300 ÷ 100 = 3, so 13. 60 workers: 12 women 1, 48 men 2, 3 latrines; 1 urinal.
    const big = shedQuantities(shed(200000, 1000)), small = shedQuantities(shed(20000, 60));
    expect([big.get('latrines'), big.get('urinals'), small.get('latrines'), small.get('urinals')]).toEqual([26, 13, 3, 1]);
    const e = est(shed(200000, 1000));
    expect(line(e, /Latrines/)?.qty).toBe(26);
    expect(e.assumptions.find((a) => a.what === 'Toilets')?.shown).toMatch(/18 latrines for 800 men and 8 latrines for 200 women, 13 urinals for the men/);
  });
  it('a shed takes plain WCs and paving for trucks at every level, never a home\'s smart WC or sandstone', () => {
    for (const level of [1, 3, 5] as const) {
      const e = est(shed(20000, 60, { level }));
      expect(line(e, /Latrines/)?.entry).toBe('san-economy');
      expect(line(e, /Paving/)?.entry).toBe('pv-heavy-80');
    }
  });
  it('prices labour for the footings and plinth beam alone, the slab laid on its own line, and reads it as labour only', () => {
    // 30.48 m is two spans of 15.24 m, 10 frames: 30 columns × 1.4 = 42 cu m, and plinth beam 182.88 m × 0.23 × 0.45 = 18.93: 60.93 cu m.
    expect(shedQuantities(shed(20000, 60)).get('footwork')).toBeCloseTo(60.93, 2);
    const e = est(shed(20000, 60));
    expect(line(e, /brick walls to dado/i)?.rateHow.join(" ")).toMatch(/labour only/);
    expect(line(e, /brick walls to dado/i)?.rateHow.join(" ")).not.toMatch(/supplied and fixed/);
    expect(line(e, /Fixing the sheets/)?.rateHow.join(" ")).toMatch(/labour only/);
  });
  it('names a shed\'s levels as a shed\'s, and takes the ridge from the engine', () => {
    expect([1, 2, 3, 4, 5].map((n) => levelName(n, 'factory'))).toEqual(['Basic', 'Standard', 'Premium', 'Insulated', 'Heavy duty']);
    expect(levelName(5)).toBe('Bespoke');
    // Two spans of 15.24 m: 7 m + 7.62 m × 0.1 = 7.762 m at the ridge.
    expect(est(shed(20000, 60)).shed?.ridge).toBeCloseTo(7.762, 3);
  });
  it('lets the engine say the largest shed: the page asks again only past ten times its bound', () => {
    // 1,00,000 sq m = 10,76,391 sq ft: 11,00,000 sq ft reaches the engine and its words.
    expect(shedSaid({ ...EMPTY_PLAN, kind: 'factory', area: '1100000', unit: 'sqft', workers: '60' } as PlanState).area).toMatch(/at most 1,00,000 sq m/);
  });
});

describe('What a factory shed still needs, said where it is typed', () => {
  const needs = (i: ArchitectInput) => (architect(i) as { needs?: string[] }).needs ?? [];
  it('asks the workers and never a bedroom', () => {
    const n = needs({ kind: 'factory', city: 'bengaluru', area: 20000, areaUnit: 'sqft', level: 3 } as ArchitectInput);
    expect(n.join(' ')).toMatch(/How many workers/);
    expect(n.join(' ')).not.toMatch(/bedroom/i);
  });
  it('names a floor too small and a count of workers out of range', () => {
    expect(needs(shed(500, 60)).join(' ')).toMatch(/A shed floor of at least 776 sq ft/);
    expect(needs(shed(20000, 0)).join(' ')).toMatch(/Workers from 1 to 10,000, a whole number/);
  });
  it('the page asks five things for a shed: work, city, floor, workers, level', () => {
    const s: PlanState = { ...EMPTY_PLAN, kind: 'factory' };
    expect(planNeeds(s).join(' ')).not.toMatch(/flat or a house|bedroom/i);
    const full: PlanState = { ...s, city: 'bengaluru', area: '20000', unit: 'sqft', workers: '60', level: 3 } as PlanState;
    expect(inputOf(full)).not.toHaveProperty('bhk');
    expect(inputOf(full)).toMatchObject({ kind: 'factory', workers: 60 });
  });
  it('a wrong figure says what to type, and the rule stands until then', () => {
    const s = { ...EMPTY_PLAN, kind: 'factory', area: '20000', unit: 'sqft', workers: '0', height: '30', width: '500' } as PlanState;
    const said = shedSaid(s);
    expect(said.workers).toMatch(/from 1 to 10,000, like 60/);
    expect(said.height).toMatch(/from 4 to 15 metres.*uses 7 m/);
    expect(said.width).toMatch(/from 6 to 309\.67 metres/);
    expect(inputOf(s)).not.toHaveProperty('widthM');
  });
});

describe('The page shows a shed with no rooms to lay out', () => {
  it('previews the whole estimate without asking for a room', async () => {
    const { planPreview } = await import('../site/src/estimate/plan-model');
    const s = { ...EMPTY_PLAN, kind: 'factory', city: 'bengaluru', area: '20000', unit: 'sqft', workers: '60', level: 3 } as PlanState;
    const p = planPreview(s) as { view?: { rooms: unknown[]; summary: string; add: { bedroom: boolean } } };
    expect(p.view?.rooms).toEqual([]);
    expect(p.view?.add.bedroom).toBe(false);
    expect(p.view?.summary).toMatch(/60 workers/);
    expect(p.view?.summary).not.toMatch(/Flat|BHK/);
  });
  it('the estimate and the bill name the shed and its workers, never a blank level', async () => {
    const { planPreview } = await import('../site/src/estimate/plan-model');
    const { planDoc, billDoc } = await import('../site/src/estimate/plan-document');
    const { docText } = await import('../site/src/doc/doc');
    const s = { ...EMPTY_PLAN, kind: 'factory', city: 'bengaluru', area: '20000', unit: 'sqft', workers: '60', level: 3 } as PlanState;
    const p = planPreview(s);
    for (const doc of [planDoc(s, p, '2026-12-13'), billDoc(s, p, '2026-12-13')]) {
      const text = docText(doc!);
      expect(text).toMatch(/60 workers/);
      expect(text).not.toMatch(/undefined|NaN|BHK/);
    }
  });
  it('in Professional: the width box compares with the rule\'s width, so a width typed over it reads "Yours" (EST10)', async () => {
    const { planPreview } = await import('../site/src/estimate/plan-model');
    const s = { ...EMPTY_PLAN, kind: 'factory', city: 'bengaluru', area: '20000', unit: 'sqft', workers: '60', level: 3 } as PlanState;
    const rule = planPreview(s).view?.shed?.w;
    expect(rule).toBeTruthy();
    expect(planPreview({ ...s, width: '20' }).view?.shed?.w).toBe(rule);
    // The shed's usual work is its own tier, so the box opens on "Assumed" with the tier it starts on.
    const v = planPreview(s).view;
    expect(v?.extent.find((x) => x.usual)?.id).toBe(v?.extent.find((x) => x.current)?.id);
  });
});

describe('The shed drawn: a plan and a cut from the engine\'s Shed (EST9b)', () => {
  const base = { ...EMPTY_PLAN, kind: 'factory', city: 'bengaluru', area: '20000', unit: 'sqft', workers: '60', level: 3 } as PlanState;
  const drawnOf = async (s: PlanState) => (await import('../site/src/estimate/plan-model')).planPreview(s).view?.shedDrawn;
  const texts = (d: { marks: { t: string; text?: string }[] }) => d.marks.filter((m) => m.t === 'text').map((m) => m.text).join(' | ');
  const clean = (d: { w: number; h: number; marks: unknown[]; label: string }) => {
    expect(d.marks.length).toBeGreaterThan(10);
    expect(Number.isFinite(d.w) && Number.isFinite(d.h)).toBe(true);
    expect(JSON.stringify(d.marks) + d.label).not.toMatch(/NaN|undefined|Infinity/);
  };
  it('draws 2 spans of 15.24 m, 10 frames and 30 columns, the office in front, the plot walled with its gate', async () => {
    const d = (await drawnOf(base))!;
    for (const x of [d.plan, d.planWide, d.cut, d.cutWide]) clean(x);
    expect(d.facts.plan).toMatch(/2 spans of 50 ft/);
    expect(d.facts.plan).toMatch(/10 frames, 30 columns/);
    expect(d.facts.plan).toMatch(/3 latrines, 1 urinal/);
    expect(texts(d.plan)).toMatch(/Office and toilets/);
    expect(texts(d.plan)).toMatch(/Entrance, gate/);
    expect(texts(d.cut)).toMatch(/1 of 2 spans/);
    // Columns: (2 spans + 1) a frame × 10 frames.
    expect(d.plan.marks.filter((m) => m.t === 'rect' && m.c === 'dot').length).toBe(30);
  });
  it('no word runs past the drawing, even on a shed 6 m or 12 m wide (EST9b review)', async () => {
    for (const width of ['6', '12', '']) {
      const d = (await drawnOf({ ...base, width } as PlanState))!;
      for (const x of [d.plan, d.planWide, d.cut, d.cutWide]) for (const m of x.marks as { t: string; x: number; s: number; text: string; a?: string; b?: boolean }[]) {
        if (m.t !== 'text') continue;
        const span = m.text.length * m.s * (m.b ? 0.6 : 0.55), left = m.a === 'middle' ? m.x - span / 2 : m.x;
        expect(left, m.text).toBeGreaterThanOrEqual(0);
        expect(left + span, m.text).toBeLessThanOrEqual(x.w);
      }
    }
  });
  it('the extreme case and a narrow typed width draw too, without the office or the site when they are off', async () => {
    const { withExtent } = await import('../site/src/estimate/plan-state');
    for (const s of [{ ...base, area: '200000', workers: '1000' }, { ...base, width: '12', height: '10' }, withExtent(base, 'floored'), { ...base, unit: 'sqm', area: '2000' }] as PlanState[]) {
      const d = (await drawnOf(s))!;
      for (const x of [d.plan, d.planWide, d.cut, d.cutWide]) clean(x);
    }
    const off = (await drawnOf(withExtent(base, 'floored')))!;
    expect(texts(off.plan)).not.toMatch(/Office|gate/);
    expect(off.facts.plan).not.toMatch(/latrine/);
  });
});

describe('A shed\'s own limits and words (EST9b)', () => {
  it('paves the office\'s strip when the office and toilets are off, the plot unchanged', () => {
    const on = est(shed(20000, 60)), off = est(shed(20000, 60, { sections: { amenities: false } } as Partial<ArchitectInput>));
    const pave = (e: ReturnType<typeof est>) => line(e, /Paving/)?.qty ?? NaN;
    // Hand-worked: the office is 119.98 sq m (6% of 1,858.06 = 111.48, 3 latrines × 2.5 and 1 urinal × 1); its strip is paved instead.
    const sqm = (e: ReturnType<typeof est>) => (/sq ?ft/.test(line(e, /Paving/)!.unit) ? pave(e) / 10.763910416709722 : pave(e));
    expect(sqm(off) - sqm(on)).toBeCloseTo(119.98, 1);
    expect(shedQuantities(shed(20000, 60), false).get('paving')! - shedQuantities(shed(20000, 60)).get('paving')!).toBeCloseTo(119.98, 1);
  });
  it('asks again past 1,00,000 sq m (10,76,391 sq ft), in the unit typed', () => {
    const needs = (i: ArchitectInput) => (architect(i) as { needs?: string[] }).needs ?? [];
    expect(needs(shed(1076392, 60)).join(' ')).toMatch(/at most 10,76,391 sq ft/);
    expect(needs(shed(100001, 60, { areaUnit: 'sqm' })).join(' ')).toMatch(/at most 1,00,000 sq m/);
    expect(needs(shed(1076391, 60))).toEqual([]);
  });
  it('the levels and the budget read for a shed, never a flat or a home', async () => {
    const { levelChoices, areaBig } = await import('../site/src/estimate/plan-state');
    const hints = levelChoices('factory').map((l) => l.hint).join(' ');
    expect(hints).not.toMatch(/flat|home|marble|joinery/i);
    expect(hints).toMatch(/sheds/);
    expect(areaBig('factory')).toMatch(/shed/);
  });
  it('names the frame\'s erection and the footings\' shuttering as left out to ask, every line priced (EST9d)', () => {
    const e = est(shed(20000, 60));
    expect(e.flags.some((f) => f.decides && /erection/.test(f.text))).toBe(true);
    expect(e.flags.some((f) => /has no rate yet/.test(f.text))).toBe(false);
    expect(e.flags.some((f) => f.decides && /Digging the footings.*shuttering/.test(f.text))).toBe(true);
  });
});

// The outside worked case (EST9d). engine/factory-check.ts shares the engine's formulas for concrete, mortar, bricks and bars, so
// these run the engine at exactly the inputs of public worked examples and match their published steps, each quoted with its page:
// - 1 cu m of M20, 1 : 1.5 : 3: "Dry volume of concrete is equal to 1× 1.54 = 1.54 m3", "1/5.5 × 1.54 m3 × 1440 Kg/m3/50 = 8.064
//   = 8 bags cement", sand 0.42 m3, aggregate "3/5.5 × 1.54 = 0.84 m3" (civilsir.com/how-much-cement-sand-aggregate-required-for-m20-concrete/,
//   updated 17-11-2023; read 13-12-2026).
// - 1 cu m of brickwork in 1 : 6: "1m3 ÷ 0.002m3 = 500 nos bricks", "dry volume of mortar = 0.2305 × 1.33 = 0.3m3", "Cement quantity
//   = 1/7 × 0.3m3 × 1440kg /m3 = 62kg", "9 cft or 0.26m3 of sand" (civilsir.com/how-to-calculate-no-of-bricks-cement-and-sand-for-1m3-brickwork/,
//   updated 03-01-2024). dailycivil.com takes 1.54 for the mortar's dry volume (0.355 cu m); architect.json holds 0.3, civilsir's 0.2305 × 1.33.
// - An 8 mm bar: "8 mm ø bar = 8² x 1/162 = 0.395 kg/m" (dailycivil.com/calculate-unit-weight-steel-bars-1/, updated 05-08-2023).
describe('The shed against public worked examples (EST9d)', () => {
  const s = shedOf(1858.0608, 60, 7);
  const at = (rule: string, concrete: number, brickwork: number, sqm = s.sqm) => measureFactory(rule, { ...s, concrete, brickwork, sqm })!.base;
  it('1 cu m of M20 takes 8.064 bags of cement, 0.42 cu m of sand and 0.84 cu m of aggregate', () => {
    expect(at('fac:cement', 1, 0)).toBeCloseTo(8.064, 3);
    expect(at('fac:sand', 1, 0)).toBeCloseTo(0.42, 2);
    expect(at('fac:aggregate', 1, 0)).toBeCloseTo(0.84, 2);
  });
  it('1 cu m of brickwork in 1 : 6 takes 500 bricks, 62 kg of cement and 0.26 cu m of sand', () => {
    expect(at('fac:bricks', 0, 1)).toBe(500);
    expect(at('fac:cement', 0, 1) * 50).toBeCloseTo(62, 0);
    expect(at('fac:sand', 0, 1)).toBeCloseTo(0.26, 2);
  });
  it('the floor slab\'s 8 mm mesh at 200 mm both ways weighs 2 ÷ 0.2 × 0.395 = 3.95 kg a sq m', () => {
    // A slab of 1 sq m with no footings nor plinth beam: only the mesh is left.
    const mesh = measureFactory('fac:rebar', { ...s, sqm: 1, footings: 0, plinth: 0 })!.base;
    expect(mesh).toBeCloseTo((2 / 0.2) * (8 ** 2 / 162), 2);
  });
  it('the anchor shed\'s cement, worked from the pages\' figures a cu m, agrees with the engine and its check', () => {
    // Concrete 42 + 18.93 + 1,858.06 × 0.15 = 339.64 cu m × 8.064 bags; brickwork 120.67 cu m × (1/7 × 0.3 × 1,440 ÷ 50 = 1.234 bags a cu m).
    const q = shedQuantities(shed(20000, 60)), byPages = s.concrete * 8.064 + s.brickwork * ((1 / 7) * 0.3 * 1440) / 50;
    expect(s.concrete).toBeCloseTo(339.64, 2);
    expect(q.get('cement')).toBeCloseTo(byPages, 6);
    expect(measureFactory('fac:cement', s)!.base).toBeCloseTo(byPages, 6);
  });
});
