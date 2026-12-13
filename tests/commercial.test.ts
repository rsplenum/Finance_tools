// The construction estimate for a commercial building (EST10). Every figure here is worked twice: by the engine
// (engine/commercial.ts through engine/architect.ts) and by its own route (engine/commercial-check.ts), which the engine
// must agree with before it shows any figure; and the hand-worked figures below are worked a third time in the comments,
// from the rules in engine/data/architect.json's `commercial` block. Model-worked fictional cases, never anyone's real
// building (CLAUDE.md 15).
import { describe, expect, it } from 'vitest';
import { architect, levelRuns, type ArchitectInput } from '../engine/architect';
import { blockQuantities } from '../engine/commercial-check';
import { EMPTY_PLAN, basementsHint, blockSaid, boxRules, inputOf, planNeeds, withKind, type PlanState } from '../site/src/estimate/plan-state';
import { planPreview } from '../site/src/estimate/plan-model';

const block = (area: number, floors: number, holds: 'shops' | 'offices' | 'both', more: Partial<ArchitectInput> = {}): ArchitectInput =>
  ({ kind: 'commercial', city: 'pune', area, areaUnit: 'sqft', floors, holds, level: 3, ...more }) as ArchitectInput;
const est = (i: ArchitectInput) => architect(i) as Exclude<ReturnType<typeof architect>, { needs: unknown } | { blocked: string }>;
const shown = (i: ArchitectInput) => { const e = architect(i); return !('blocked' in e) && !('needs' in e); };

describe('Shops and offices of 10,000 sq ft on 4 floors in Pune, level 3', () => {
  const i = block(10000, 4, 'both'), e = est(i), q = blockQuantities(i);
  it('is shown: the two computations agree on every line', () => {
    expect(shown(i)).toBe(true);
    expect(e.block).not.toBeNull();
    expect(e.total).toBeGreaterThan(0);
  });
  it('lays each floor out half as long again as wide', () => {
    // 10,000 sq ft × 0.09290304 = 929.0304 sq m over 4 floors: 232.2576 sq m a floor. Width √(232.2576 ÷ 1.5) = 12.4434 m,
    // length 232.2576 ÷ 12.4434 = 18.6651 m.
    expect(e.block?.plate).toBeCloseTo(232.2576, 4);
    expect(e.block?.w).toBeCloseTo(12.4434, 3);
    expect(e.block?.l).toBeCloseTo(18.6651, 3);
  });
  it('counts the cars the bye-laws ask and digs two basements for those that do not fit in the open', () => {
    // Shops on the ground floor, 232.2576 sq m at 2 cars a 100 sq m = 4.645; offices on three, 696.7728 sq m at 1.8 = 12.542;
    // together 17.187, so 18 cars. Ten park in the open; 8 more need 8 × 32 = 256 sq m, more than one floor of 232.26 sq m: 2 basements.
    // The two basements hold ⌊2 × 232.2576 ÷ 32⌋ = 14 cars, so 4 are left in the open.
    expect(e.block?.cars).toBe(18);
    expect(q.get('cars')).toBe(18);
    expect(e.block?.basements).toBe(2);
    expect(q.get('basements')).toBe(2);
    expect(e.block?.carsBelow).toBe(14);
    expect(e.block?.carsOpen).toBe(4);
  });
  it('needs no lift under 15 m, and two stairs for two basements', () => {
    // 4 floors × 3.6 m = 14.4 m, under the Code's 15 m for a high-rise: no lift by the rule. Two basements: two stairs.
    expect(e.block?.height).toBeCloseTo(14.4, 6);
    expect(e.block?.lifts).toBe(0);
    expect(e.block?.stairs).toBe(2);
    expect(e.sections.find((s) => s.id === 'lift')?.on ?? false).toBe(false);
  });
  it('sizes the toilets and the water from the people each floor holds', () => {
    // Ground floor shops at 3 sq m a person: ⌈232.2576 ÷ 3⌉ = 78 people, 39 men and 39 women: 2 + 2 WCs (the least each), 1 urinal.
    // Each office floor at 10 sq m: ⌈23.23⌉ = 24 people, 12 and 12: ⌈12 ÷ 25⌉ + ⌈12 ÷ 15⌉ = 2 WCs and 1 urinal; three such floors.
    // People 78 + 72 = 150; WCs 4 + 6 = 10; urinals 1 + 3 = 4.
    // Water: 78 × 15 + 72 × 45 = 4,410 litres a day; the sump a day's, rounded up to 4,500; the tank half a day's, 2,205 up to 2,500.
    expect(e.block?.persons).toBe(150);
    expect(q.get('persons')).toBe(150);
    expect(e.block?.wcs).toBe(10);
    expect(e.block?.urinals).toBe(4);
    expect(e.block?.dayLitres).toBe(4410);
    expect(e.block?.sump).toBe(4500);
    expect(e.block?.tank).toBe(2500);
  });
  it('splits the cost into stages that add to the whole', () => {
    expect((e.stages ?? []).reduce((t, s) => t + s.amount, 0)).toBeCloseTo(e.total, 1);
  });
  it('states each assumption with its reason (CLAUDE.md 14)', () => {
    for (const what of ['Floor to floor', 'Parking', 'Basements', 'Lifts', 'Fire safety', 'Toilets', 'Water']) {
      const a = e.assumptions.find((x) => x.what === what);
      expect(a, what).toBeTruthy();
      expect(a?.reason.length, what).toBeGreaterThan(10);
    }
  });
  it('never calls the estimate or a page an architect (CLAUDE.md 21)', () => {
    const words = [...e.assumptions.flatMap((a) => [a.brief, a.shown, a.reason, a.why ?? '']), ...e.flags.map((f) => f.text)].join(' ');
    expect(words).not.toMatch(/architect/i);
  });
});

describe('The extreme case: 2,00,000 sq ft of offices on 20 floors with 3 basements, level 5', () => {
  const i = block(200000, 20, 'offices', { basements: 3, level: 5 }), e = est(i);
  it('agrees and is shown, at every level', () => {
    expect(shown(i)).toBe(true);
    const runs = levelRuns(i);
    expect('blocked' in runs || 'needs' in runs).toBe(false);
  });
  it('is high-rise, with nine lifts and the basements as typed', () => {
    // 18,580.608 sq m over 20 floors: 929.0304 a floor; 72 m tall. Lifts serve the floors above the ground: (18,580.608 − 929.0304)
    // ÷ 2,000 sq m a lift = 8.83, so 9. Cars: 18,580.608 × 1.8 ÷ 100 = 334.45, so 335.
    expect(e.block?.tall).toBe(true);
    expect(e.block?.lifts).toBe(9);
    expect(blockQuantities(i).get('lifts')).toBe(9);
    expect(e.block?.cars).toBe(335);
    expect(e.block?.basements).toBe(3);
    expect(e.assumptions.find((a) => a.what === 'Basements')?.reason).toBe('As you gave it.');
  });
  it('says the cars left in the open and how they could be held instead', () => {
    expect(e.block?.carsOpen).toBeGreaterThan(0);
    expect(e.flags.some((f) => /cars are left to park in the open/.test(f.text))).toBe(true);
  });
});

describe('The other ends: one floor in square metres, and a tall building with its lift taken out', () => {
  it('one floor of 600 sq m in Mumbai, level 1, is shown', () => {
    expect(shown(block(600, 1, 'both', { areaUnit: 'sqm', city: 'mumbai', level: 1 }))).toBe(true);
  });
  it('six floors of shops with no lift is shown, and the check names the lift', () => {
    const e = est(block(30000, 6, 'shops', { lift: false, city: 'delhi', level: 2 }));
    expect(e.block?.lifts).toBe(0);
    expect(e.flags.some((f) => f.field === 'lift')).toBe(true);
  });
  it('a floor-to-floor height typed in Professional moves the height and agrees', () => {
    const i = block(10000, 4, 'both', { heightM: 4.2 }), e = est(i);
    expect(shown(i)).toBe(true);
    // 4 × 4.2 = 16.8 m: now high-rise, so a lift by the rule.
    expect(e.block?.tall).toBe(true);
    expect(e.block?.lifts).toBeGreaterThan(0);
  });
});

describe('What a commercial building still needs, said where it is typed', () => {
  const needs = (i: ArchitectInput) => (architect(i) as { needs?: string[] }).needs ?? [];
  it('asks its floors and what it holds, never a bedroom', () => {
    const n = needs({ kind: 'commercial', city: 'pune', area: 10000, areaUnit: 'sqft', level: 3 } as ArchitectInput);
    expect(n.some((x) => /floors/i.test(x))).toBe(true);
    expect(n.some((x) => /holds/i.test(x))).toBe(true);
    expect(n.some((x) => /bedroom/i.test(x))).toBe(false);
  });
  it('names a floor too small instead of pricing it', () => {
    // 1,000 sq ft over 4 floors is 23.2 sq m a floor, under the 50 sq m the rule takes: it asks for 200 sq m, 2,153 sq ft.
    expect(needs(block(1000, 4, 'both')).some((x) => /at least 2,153 sq ft for 4 floors/.test(x))).toBe(true);
  });
  it('on the page: seven questions, the floors and basements typed and checked where typed (UX-48.2)', () => {
    const s: PlanState = { ...EMPTY_PLAN, kind: 'commercial', city: 'pune', area: '10000', storeys: '4', holds: 'both', basements: '2', level: 3 };
    expect(planNeeds(s)).toEqual([]);
    // Basements are asked like the floors, never taken from the parking unasked; a count it cannot take is named.
    expect(planNeeds({ ...s, basements: undefined })).toEqual(['How many basements']);
    expect(planNeeds({ ...s, basements: '5' })).toEqual(['Basements from 0 to 3, a whole number']);
    expect(planNeeds({ ...s, basements: undefined, level: undefined })).toEqual(['How many basements', 'Which level']);
    expect(inputOf(s)).toMatchObject({ kind: 'commercial', floors: 4, holds: 'both' });
    expect(inputOf(s)).not.toHaveProperty('bhk');
    expect(blockSaid({ ...s, storeys: '25' }).floors).toMatch(/1 to 20/);
    expect(blockSaid({ ...s, basements: '5' }).basements).toMatch(/0 to 3/);
    expect(blockSaid({ ...s, height: '8' }).height).toMatch(/3 to 6 metres/);
    // Zero basements typed is a figure, not a blank.
    expect(inputOf({ ...s, basements: '0' })).toMatchObject({ basements: 0 });
  });

  it('the parking is said by the basements question, and the lifts box shows from the first pass (UX-48.1)', () => {
    // No level yet, so no estimate: the rules behind the boxes are known from the area, floors and use alone.
    const s: PlanState = { ...EMPTY_PLAN, kind: 'commercial', city: 'pune', area: '10000', storeys: '4', holds: 'both' };
    // The cars' need: 18 cars, the first 10 in the open, the other 8 in two basements.
    expect(planPreview(s).view).toBeUndefined();
    expect(boxRules(s).block).toEqual({ basements: 2, cars: 18, lift: false });
    expect(basementsHint(s)).toMatch(/^Its 18 cars need 2 basements, 10 parked in the open\. Each one is a whole floor below the ground/);
    // A count typed is the reader's; the rule it is compared with stays the cars' need.
    expect(boxRules({ ...s, basements: '3' }).block?.basements).toBe(2);
    expect(basementsHint({ ...s, storeys: '' })).toMatch(/^Each one is a whole floor/);
    const rule = planPreview({ ...s, basements: '2', level: 3 }).view;
    // The usual work for a building is the whole of it, the air conditioning in, as the tier the page takes back to.
    expect(rule?.extent.find((x) => x.usual)?.id).toBe('complete');
    expect(rule?.extent.find((x) => x.current)?.id).toBe('complete');
  });

  it("a house's ceiling and lift never carry into the building: they mean another thing there (review, EST10)", () => {
    const s: PlanState = { ...EMPTY_PLAN, kind: 'build', city: 'pune', area: '30000', storeys: '6', holds: 'offices', level: 3, height: '3', lift: false };
    const b = withKind(s, 'commercial');
    expect([b.height, b.lift, 'heightM' in inputOf(b), 'lift' in inputOf(b)]).toEqual(['', undefined, false, false]);
    expect(withKind({ ...b, height: '4.2', lift: true }, 'commercial')).toMatchObject({ height: '4.2', lift: true });
  });
});
