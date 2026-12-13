// The construction estimate for a factory shed (EST9, ledger UX-20.1). Every figure here is worked twice: by the engine
// (engine/factory.ts through engine/architect.ts) and by its own route (engine/factory-check.ts), which the engine must
// agree with before it shows any figure; and the hand-worked lines below are worked a third time in the comments.
// Model-worked fictional cases, never anyone's real shed (CLAUDE.md 15).
import { describe, expect, it } from 'vitest';
import { architect, levelRuns, type ArchitectInput } from '../engine/architect';
import { shedQuantities } from '../engine/factory-check';
import { EMPTY_PLAN, inputOf, planNeeds, shedSaid, type PlanState } from '../site/src/estimate/plan-state';

const shed = (area: number, workers: number, more: Partial<ArchitectInput> = {}): ArchitectInput =>
  ({ kind: 'factory', city: 'bengaluru', area, areaUnit: 'sqft', workers, level: 3, ...more }) as ArchitectInput;
const est = (i: ArchitectInput) => architect(i) as Exclude<ReturnType<typeof architect>, { needs: unknown } | { blocked: string }>;
const line = (e: ReturnType<typeof est>, name: RegExp) => e.lines.find((l) => name.test(l.name));

describe('A factory shed of 20,000 sq ft for 60 workers in Bengaluru, level 3', () => {
  const e = est(shed(20000, 60));
  it('is shown: the two computations agree on every line', () => {
    expect('blocked' in e || 'needs' in e).toBe(false);
    expect(e.lines.length).toBe(27);
    expect(e.total).toBeCloseTo(17583990.64, 2);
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
    // Footings and plinth (42 + 18.93) cum × 80 kg = 4,874.4; slab 1,858.06 sq m × 10 cm thick × 0.395 kg a 10 mm bar … = 7,339.3; together 12,213.6 kg.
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
