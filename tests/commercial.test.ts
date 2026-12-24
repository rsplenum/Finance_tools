// The construction estimate for a commercial building (EST10). Every figure here is worked twice: by the engine
// (engine/commercial.ts through engine/architect.ts) and by its own route (engine/commercial-check.ts), which the engine
// must agree with before it shows any figure; and the hand-worked figures below are worked a third time in the comments,
// from the rules in engine/data/architect.json's `commercial` block. Model-worked fictional cases, never anyone's real
// building (CLAUDE.md 15).
import { describe, expect, it } from 'vitest';
import { architect, levelRuns, type ArchitectInput } from '../engine/architect';
import { blockQuantities } from '../engine/commercial-check';
import { EMPTY_PLAN, basementsHint, blockSaid, boxRules, inputOf, planNeeds, withBlockOwn, withKind, type PlanState } from '../site/src/estimate/plan-state';
import { planPreview } from '../site/src/estimate/plan-model';
import { planDoc } from '../site/src/estimate/plan-document';
import { measure } from '../site/src/doc/layout';
import { pdfOf } from '../site/src/doc/pdf';
import { pdfPages } from '../scripts/read-doc.mjs';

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
  it('a floor-to-floor height typed in Expert moves the height and agrees', () => {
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
    expect(n.some((x) => /use of the building/i.test(x))).toBe(true);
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
    expect(planNeeds({ ...s, basements: undefined })).toEqual(['Number of basements']);
    expect(planNeeds({ ...s, basements: '5' })).toEqual(['Basements from 0 to 3, a whole number']);
    expect(planNeeds({ ...s, basements: undefined, level: undefined })).toEqual(['Number of basements', 'Level of finish']);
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
    expect(boxRules(s).block).toMatchObject({ basements: 2, cars: 18, lift: false, ruleCars: 18, stairs: 2 });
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

describe("Expert's own values over the rules (EST10b), on the 10,000 sq ft building of four floors", () => {
  // The floor as above: 232.2576 sq m, 18.6651 × 12.4434 m, 62.2170 m round; the outer wall 62.2170 × 3.6 m × 4 floors = 895.9254 sq m.
  const both = (more: Partial<ArchitectInput>) => { const i = block(10000, 4, 'both', more); return { i, e: est(i), q: blockQuantities(i) }; };
  const text = (e: ReturnType<typeof est>) => e.flags.map((f) => f.text).join(' | ');
  const row = (e: ReturnType<typeof est>, what: string) => e.assumptions.find((a) => a.what === what);
  it('ten cars of your own: no basement, all ten in the open, one stair, a longer plot, and the bye-laws named', () => {
    // 10 cars ≤ the 10 that park in the open: no basement. One stair: under 15 m, a floor under 500 sq m, no basement.
    // The plot: 12.4434 + 2 × 3 = 18.4434 m wide; 18.6651 + 6 + 10 × 23 ÷ 18.4434 = 37.1357 m long; the wall 2 × (37.1357 + 18.4434) − 6 = 105.1582 m.
    const { i, e, q } = both({ cars: 10 });
    expect(shown(i)).toBe(true);
    expect([e.block?.cars, e.block?.ruleCars, e.block?.basements, e.block?.carsOpen, e.block?.stairs]).toEqual([10, 18, 0, 10, 1]);
    expect([q.get('cars'), q.get('basements'), q.get('stairs')]).toEqual([10, 0, 1]);
    expect(e.block?.plot.l).toBeCloseTo(37.1357, 3);
    expect(q.get('compound')).toBeCloseTo(105.1582, 3);
    expect(row(e, 'Parking')?.reason).toBe('As you gave it.');
    expect(text(e)).toContain('The model bye-laws ask for 18 car spaces for this building; you gave 10 car spaces.');
  });
  it('columns 6 m apart: 4 × 3 bays, 20 columns', () => {
    // ⌈18.6651 ÷ 6⌉ = 4 and ⌈12.4434 ÷ 6⌉ = 3 bays: 5 × 4 = 20 columns, against 4 × 3 = 12 at the rule's 7.5 m.
    const { i, e } = both({ bayM: 6 });
    expect(shown(i)).toBe(true);
    expect([e.block?.bx, e.block?.by, e.block?.columns]).toEqual([4, 3, 20]);
    expect(est(block(10000, 4, 'both')).block?.columns).toBe(12);
    expect(row(e, 'Frame')?.brief).toBe('Columns 6.00 m apart, a raft');
  });
  it('one stair where two basements ask two: priced as given, and the Code named', () => {
    // A hose reel at each stair on each of 6 floors (4 and 2 basements): 1 × 6 = 6, against 12 by the rule.
    const { i, e, q } = both({ stairs: 1 });
    expect(shown(i)).toBe(true);
    expect([e.block?.stairs, e.block?.ruleStairs, q.get('reels')]).toEqual([1, 2, 6]);
    expect(text(e)).toContain('The Code asks for two ways out of two basements or more: 2 stairs. You gave 1 stair.');
  });
  it('a quarter of the outer wall glass: 223.98 sq m of glass, 671.94 of brick', () => {
    // 895.9254 × 0.25 = 223.9813 sq m of glass; the rest 671.9440 sq m solid.
    const { i, e, q } = both({ glassShare: 0.25 });
    expect(shown(i)).toBe(true);
    expect(e.block?.glass).toBeCloseTo(223.9813, 3);
    expect(q.get('solid')).toBeCloseTo(671.9440, 3);
    expect(row(e, 'Façade')?.brief).toBe('25% glass');
  });
  it('common areas a fifth: the walls and shafts keep their tenth, the tenants’ floors 70%', () => {
    // 929.0304 × 0.2 = 185.8061 sq m common; the tenants' 1 − 0.10 − 0.20 = 0.70: 650.3213 sq m. Cooling: shops 232.2576 × 0.7 ÷ 14
    // = 11.613 and offices 696.7728 × 0.7 ÷ 18.6 = 26.222, 37.835: 38 tons, 19 cassettes; 31 lights for the commons, 109 panels for the tenants.
    const { i, e, q } = both({ commonsShare: 0.2 });
    expect(shown(i)).toBe(true);
    expect(e.block?.commons).toBeCloseTo(185.8061, 3);
    expect(e.block?.carpet).toBeCloseTo(650.3213, 3);
    expect([q.get('tr'), q.get('cassettes'), q.get('common-lights'), q.get('panels')]).toEqual([38, 19, 31, 109]);
    expect(row(e, 'Common areas')?.brief).toBe('20% of the area');
  });
  it('a plot of your own, typed either way round: its longer side along the building', () => {
    // 25 × 40 m taken as 40 × 25: open (40 − 18.6651) ÷ 2 = 10.67 and (25 − 12.4434) ÷ 2 = 6.28 m, the least 6.28; the wall
    // 2 × 65 − 6 = 124 m; paved 1,000 − 232.2576 = 767.7424 sq m. Room for ⌊767.74 ÷ 23⌋ = 33 cars, more than the 4 in the open.
    const { i, e, q } = both({ plot: { l: 25, b: 40 } });
    expect(shown(i)).toBe(true);
    expect([e.block?.plot.l, e.block?.plot.b, e.block?.plot.own]).toEqual([40, 25, true]);
    expect(e.block?.plot.open).toBeCloseTo(6.2783, 3);
    expect(q.get('compound')).toBeCloseTo(124, 6);
    expect(q.get('paving')).toBeCloseTo(767.7424, 4);
    expect(text(e)).not.toContain('Your plot');
  });
  it('a tight plot is priced and named twice: the margin and the room for the open cars', () => {
    // 20 × 15 m: open (20 − 18.6651) ÷ 2 = 0.67 m, under the 3 m asked; the open ground 300 − 232.2576 = 67.74 sq m, room for 2 of the 4 cars.
    const { i, e } = both({ plot: { l: 20, b: 15 } });
    expect(shown(i)).toBe(true);
    expect(text(e)).toContain('Your plot leaves 0.67 m open on its narrowest side: the bye-laws ask 3 m round a building like this.');
    expect(text(e)).toContain('has room for 2 cars at 23 sq m each, of the 4 left in the open.');
  });
  it('a plot too small to hold a floor, and each own value out of its bounds, is asked again, never priced', () => {
    const needs = (more: Partial<ArchitectInput>) => { const r = architect(block(10000, 4, 'both', more)); return 'needs' in r ? r.needs.join(' | ') : ''; };
    expect(needs({ plot: { l: 18, b: 15 } })).toContain('A plot of at least 18.67 × 12.44 m, to hold a floor of the building');
    expect(needs({ cars: 2.5 })).toContain('Car spaces from 0');
    expect(needs({ bayM: 2 })).toContain('Columns from 3 to 15 m apart');
    expect(needs({ stairs: 0 })).toContain('Stairs from 1 to 8');
    expect(needs({ glassShare: 1.2 })).toContain('Glass from 0% to 100%');
    expect(needs({ commonsShare: 0.5 })).toContain('Common areas from 5% to 40%');
  });
});

describe("Expert's own values on the page (EST10b): typed, read, withheld when wrong, and put back", () => {
  const s: PlanState = { ...EMPTY_PLAN, kind: 'commercial', city: 'pune', area: '10000', storeys: '4', holds: 'both', level: 3 };
  it('each box shows the rule as assumed, from the answers alone', () => {
    // The bye-laws' 18 cars; two basements ask two stairs; the grid 7.5 m, the glass 40% and the common areas 15% from architect.json.
    expect(boxRules(s).block).toMatchObject({ ruleCars: 18, stairs: 2, bay: '7.5', glass: '40', commons: '15' });
    expect(boxRules(s).block?.plot.own).toBe(false);
  });
  it('a figure typed reaches the engine, the percents as shares, and What changed names it', () => {
    let t = withBlockOwn(s, 'cars', '10');
    expect(t.own).toEqual({ cars: '10' });
    expect(t.change?.what).toBe('The car spaces to 10');
    t = withBlockOwn(withBlockOwn(withBlockOwn(withBlockOwn(t, 'bay', '6'), 'stairs', '1'), 'glass', '25%'), 'commons', '20');
    expect(inputOf(t)).toMatchObject({ cars: 10, bayM: 6, stairs: 1, glassShare: 0.25, commonsShare: 0.2 });
    expect(blockSaid(t)).toEqual({});
    // Emptied, the rule's comes back.
    const back = withBlockOwn(t, 'cars', '');
    expect(back.own?.cars).toBeUndefined();
    expect(back.change?.what).toBe('The car spaces back to the rule');
    expect(inputOf(back).cars).toBeUndefined();
  });
  it('a figure that will not do is said where it is typed, with what the estimate uses until then, and never sent on', () => {
    const t: PlanState = { ...s, own: { cars: '2.5', bay: '20', stairs: '9', glass: '120', commons: '3' } };
    const said = blockSaid(t), i = inputOf(t);
    expect(said.cars).toBe('Type a whole number of car spaces up to 10,000, like 18. Until then the estimate uses the bye-laws’ 18.');
    expect(said.bay).toBe('Type a spacing from 3 to 15 metres, like 7.5. Until then the estimate uses 7.5 m.');
    expect(said.stairs).toBe('Type a whole number from 1 to 8, like 2. Until then the estimate uses 2.');
    expect(said.glass).toBe('Type a share from 0 to 100%, like 40. Until then the estimate uses 40%.');
    expect(said.commons).toBe('Type a share from 5 to 40%, like 15. Until then the estimate uses 15%.');
    expect([i.cars, i.bayM, i.stairs, i.glassShare, i.commonsShare]).toEqual([undefined, undefined, undefined, undefined, undefined]);
    expect('blocked' in architect(i) || 'needs' in architect(i)).toBe(false);
  });
  it('a plot typed in feet is read in metres; one too small to hold a floor is said, and the planned plot used', () => {
    // 200 × 120 ft = 60.96 × 36.576 m (× 0.3048).
    const big = { ...s, plot: { l: '200', b: '120' } }, i = inputOf(big);
    expect(i.plot?.l).toBeCloseTo(60.96, 9);
    expect(i.plot?.b).toBeCloseTo(36.576, 9);
    expect(boxRules(big).block?.plot.own).toBe(true);
    // A floor is 18.6651 × 12.4434 m (the first describe): 61.2372 × 40.8248 ft (÷ 0.3048), rounded up to 61.24 × 40.83 ft.
    const small = { ...s, plot: { l: '60', b: '50' } };
    expect(blockSaid(small).plot).toBe('A floor of the building is 61.24 × 40.83 ft: type a plot at least that big. Until then the planned plot is used.');
    expect(inputOf(small).plot).toBeUndefined();
    expect(blockSaid({ ...s, plot: { l: '200', b: '' } }).plot).toMatch(/^One side is missing/);
  });
});

describe("The building drawn: a plan of the ground floor and a cut through the basements from the engine's Block (EST10b)", () => {
  const s: PlanState = { ...EMPTY_PLAN, kind: 'commercial', city: 'pune', area: '10000', storeys: '4', holds: 'both', basements: '2', level: 3 };
  const drawnOf = (x: PlanState) => planPreview(x).view?.blockDrawn;
  type T = { t: string; x: number; s: number; text: string; a?: string; b?: boolean; c?: string };
  const texts = (d: { marks: { t: string; text?: string }[] }) => d.marks.filter((m) => m.t === 'text').map((m) => m.text).join(' | ');
  const clean = (d: { w: number; h: number; marks: unknown[]; label: string }) => {
    expect(d.marks.length).toBeGreaterThan(10);
    expect(Number.isFinite(d.w) && Number.isFinite(d.h) && d.w > 0 && d.h > 0).toBe(true);
    expect(JSON.stringify(d.marks) + d.label).not.toMatch(/NaN|undefined|Infinity/);
  };
  const inside = (d: { w: number; marks: unknown[] }) => {
    for (const m of d.marks as T[]) {
      if (m.t !== 'text') continue;
      const span = m.text.length * m.s * (m.b ? 0.6 : 0.55), left = m.a === 'middle' ? m.x - span / 2 : m.x;
      expect(left, m.text).toBeGreaterThanOrEqual(0);
      expect(left + span, m.text).toBeLessThanOrEqual(d.w);
    }
  };
  it('draws the 10,000 sq ft building: 12 columns, 2 stairs, 2 basements on a raft, the plot walled with its gate', () => {
    const d = drawnOf(s)!;
    for (const x of [d.plan, d.planWide, d.cut, d.cutWide]) clean(x);
    // The floor 18.6651 m long and 12.4434 m wide (worked above), columns at most 7.5 m apart: ⌈18.6651 ÷ 7.5⌉ = 3 bays down,
    // ⌈12.4434 ÷ 7.5⌉ = 2 across, so (3 + 1) × (2 + 1) = 12 columns; 7.5 m = 24.6 ft. The 4 cars left in the open (worked above).
    expect(d.facts.plan).toBe('Columns 24.6 ft apart, 12 in all · 2 stairs · 4 cars in the open');
    // 4 floors × 3.6 m = 14.4 m = 47.2 ft; a floor 11.8 ft; the raft 0.3 + 4 × 0.05 = 0.5 m, at least 0.6 m = 2 ft.
    expect(d.facts.cut).toBe('4 floors of 11.8 ft · 47.2 ft to the terrace · 2 basements, 14 cars below · a raft 2 ft');
    expect(d.plan.marks.filter((m) => m.t === 'rect' && m.c === 'dot').length).toBe(12);
    expect(d.plan.marks.filter((m) => m.t === 'rect' && m.c === 'room-stair').length).toBe(2);
    expect(texts(d.plan)).toMatch(/Shops \|.*Entrance, gate 19\.7 ft/);
    expect(texts(d.plan)).toMatch(/4 cars in the open/);
    expect(texts(d.plan)).toMatch(/Plot 97\.3 ft × 60\.5 ft/);
    expect(texts(d.cut)).toMatch(/Ground floor.*Floor 3.*Basement 1.*Basement 2/);
    expect(d.cut.label).toMatch(/2 basements of 10\.8 ft below the ground on a raft 2 ft thick/);
  });
  it('follows Professional\'s own values: columns 5 m apart, four stairs, and no site when the site is off', async () => {
    const { withExtent } = await import('../site/src/estimate/plan-state');
    // ⌈18.6651 ÷ 5⌉ = 4 bays down, ⌈12.4434 ÷ 5⌉ = 3 across: 5 × 4 = 20 columns.
    const own = drawnOf(withBlockOwn(withBlockOwn(s, 'bay', '5'), 'stairs', '4'))!;
    expect(own.plan.marks.filter((m) => m.t === 'rect' && m.c === 'dot').length).toBe(20);
    expect(own.plan.marks.filter((m) => m.t === 'rect' && m.c === 'room-stair').length).toBe(4);
    expect(own.facts.plan).toMatch(/^Columns 16\.4 ft apart, 20 in all · 4 stairs/);
    const bare = drawnOf(withExtent(s, 'shell'))!;
    expect(texts(bare.plan)).not.toMatch(/gate|Plot|in the open/);
    expect(bare.facts.plan).not.toMatch(/in the open/);
  });
  it('one floor of shops with no basement stands on footings; a tall one with lifts draws them in their wells', () => {
    // 500 sq m on one floor: √(500 ÷ 1.5) = 18.2574 m wide, 27.3861 m long; ⌈3.65⌉ = 4 bays by ⌈2.43⌉ = 3: 5 × 4 = 20 columns.
    const one = drawnOf({ ...s, area: '500', unit: 'sqm', storeys: '1', holds: 'shops', basements: '0' })!;
    expect(one.facts.plan).toMatch(/^Columns 7\.50 m apart, 20 in all · 1 stair/);
    expect(one.facts.cut).toMatch(/^1 floor of 3\.60 m · 3\.60 m to the terrace · footings/);
    expect(texts(one.cut)).not.toMatch(/Basement/);
    const tall = drawnOf({ ...s, area: '200000', storeys: '20', holds: 'offices', basements: '3', level: 5 })!;
    const lifts = Number(/(\d+) lifts/.exec(tall.facts.plan)?.[1]);
    expect(lifts).toBeGreaterThan(0);
    expect(tall.plan.marks.filter((m) => m.t === 'rect' && m.c === 'shaft').length).toBe(lifts + 1);
  });
  it('no word runs past the drawing, from one small floor to the extreme case, with the site on and off', async () => {
    const { withExtent } = await import('../site/src/estimate/plan-state');
    for (const x of [s, withExtent(s, 'shell'), { ...s, area: '1000', storeys: '1', holds: 'offices', basements: '0' }, { ...s, area: '8000', storeys: '8', basements: '0' },
      { ...s, area: '200000', storeys: '20', holds: 'offices', basements: '3', level: 5 }, { ...s, area: '500', unit: 'sqm', storeys: '1', holds: 'shops', basements: '1' },
      withBlockOwn(s, 'bay', '3')] as PlanState[]) {
      const d = drawnOf(x)!;
      for (const y of [d.plan, d.planWide, d.cut, d.cutWide]) { clean(y); inside(y); }
    }
  });
});

describe('the paper (a commercial building of 500 sq m, 2 floors, shops and offices, premium, in Delhi NCR)', () => {
  const s: PlanState = { ...EMPTY_PLAN, kind: 'commercial', city: 'delhi', area: '500', unit: 'sqm', storeys: '2', holds: 'both', basements: '1', level: 4, doc: { ...EMPTY_PLAN.doc, owner: 'Asha Verma' } };
  const p = planPreview(s), v = p.view!, doc = planDoc(s, p, '2026-12-16')!;
  const whole = (x: string) => Number(x.replace(/,/g, ''));
  it('Annex 1 is one table across the page, so each item prints once (it split in two and printed every item twice)', async () => {
    const detail = doc.parts.find((x) => x.name === 'Detailed estimate')!.blocks.find((b) => b.kind === 'table');
    expect(detail?.kind === 'table' && measure(detail.table).groups).toHaveLength(1);
    const text = (await pdfPages(pdfOf(doc, new Date('2026-12-16T10:00:00Z')))).join('\n');
    const items = v.abstract.flatMap((x) => x.lines.map((l) => `${l.no} ${l.item.split(' ')[0]}`));
    expect(items.length).toBeGreaterThan(30);
    for (const i of items) expect(text.split(i).length - 1, i).toBe(1);
  });
  it('every amount rounded alone, half up, so a section reads the same on page 1, in Annex 1 and in Annex 2 (Rahul, 16-12-2026)', () => {
    // Fire safety is 6,24,589.50 exactly: 0.5 and over goes up, to 6,24,590, everywhere (it read 6,24,589 on page 1).
    const fire = v.sections.find((y) => y.name === 'Fire safety')!;
    expect(fire.n).toBeCloseTo(624589.5, 2);
    expect(fire.amount).toBe('6,24,590');
    // Façade and roof is 38,97,024.68 exactly: up, to 38,97,025, on page 1 and in the stages alike.
    const facade = v.sections.find((y) => y.name === 'Façade and roof')!;
    expect(facade.amount).toBe('38,97,025');
    expect(v.stages?.find((y) => y.name === 'Façade')?.amount).toBe('38,97,025');
    for (const x of v.abstract) {
      expect(x.amount).toBe(v.sections.find((y) => y.no === x.no)?.amount);
      expect(whole(x.amount)).toBe(Math.floor(x.n + 0.5));
      for (const l of x.lines) expect(whole(l.amount)).toBe(Math.floor(l.n.amount + 0.5));
    }
  });
  it('quantities print in whole units, half up: 2,690.98 sq ft as 2,691, 182.65 cum as 183', async () => {
    const text = (await pdfPages(pdfOf(doc, new Date('2026-12-16T10:00:00Z')))).join('\n');
    expect(text).toContain('2,691');
    expect(text).not.toContain('2,690.98');
    expect(text).not.toContain('182.65');
  });
});
