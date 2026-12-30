/**
 * The architect (engine/architect.ts) on fictional flats. The rooms, openings and measurements of a 2BHK of 1,000 sq ft
 * are worked by hand below; every estimate is also worked a second way (architect-check.ts) and shows nothing when the
 * two disagree. Rates come from the library (tests/library.test.ts); no figure here comes from the owner's office or
 * employer (D-BIZ-02). The owner's own fictional flat, worked at home, is still to come (docs/OWNER.md).
 */
import { describe, it, expect } from 'vitest';
import { abstractOf, architect, architectNeeds, billOf, changeOf, choicesFor, cityFactor, levelRuns, overPackage, planOpenings, planRooms, strip, type ArchitectEstimate, type ArchitectInput, type Bhk, type Change, type Choices, type Level, type LevelRuns, type Stage } from '../engine/architect';
import { architectCheck, checkRate } from '../engine/architect-check';
import { price } from '../engine/library';
import { unpriced } from './unpriced';
import { inr } from '../engine/util';
import type { Blocked, Needs } from '../engine/dscr';

const SQ = 0.3048 * 0.3048;
const flat = (x: Partial<ArchitectInput> = {}): ArchitectInput => ({ kind: 'renovate', property: 'flat', city: 'pune', area: 1000, bhk: '2', level: 2, ...x });
const run = (x: Partial<ArchitectInput> = {}) => architect(flat(x)) as ArchitectEstimate;
const line = (e: ArchitectEstimate, key: string) => e.lines.find((l) => l.key === key);

describe('the rooms of a 2BHK of 1,000 sq ft, by hand', () => {
  // The rooms share 85% (850 sq ft) in proportion to 200 : 145 : 120 : 70 : 32.5 : 32.5 (600): living 283.33, main
  // bedroom 205.42, bedroom 170.00, kitchen 99.17, each bathroom 46.04; the passage 10% = 100; the balcony its own 50.
  const rooms = planRooms('2', 1000 * SQ);
  it('the areas', () => {
    expect(rooms.map((r) => [r.id, +(r.sqm / SQ).toFixed(2)])).toEqual([
      ['living', 283.33], ['bedroom-1', 205.42], ['bedroom-2', 170], ['kitchen', 99.17], ['bath-1', 46.04], ['bath-2', 46.04], ['passage', 100], ['balcony', 50],
    ]);
  });
  it('the living room is 1.3 times as long as it is wide: 26.3225 sq m is 5.8497 × 4.4998 m', () => {
    const r = rooms[0];
    expect([r.l.toFixed(4), r.b.toFixed(4)]).toEqual(['5.8497', '4.4998']);
  });
  it('the openings: one main door, two bedroom doors, two bathroom doors (the first to the main bedroom), the kitchen, the balcony; windows of 1.219 × 1.219 = 1.486 sq m, enough for a tenth of the floor: two in the living room (2.63 sq m needed), two in each bedroom (1.91 and 1.58 sq m), one in the kitchen; a ventilator in each bathroom', () => {
    const o = planOpenings(rooms);
    const count = (type: string) => o.filter((x) => x.type === type).length;
    expect([count('main'), count('bedroom'), count('bath'), count('kitchen'), count('balcony'), count('window'), count('kitchenWindow'), count('ventilator')]).toEqual([1, 2, 2, 1, 1, 6, 1, 2]);
    expect(o.find((x) => x.id === 'bath-1:bath')?.other).toBe('bedroom-1');
    expect(o.find((x) => x.id === 'bath-2:bath')?.other).toBe('passage');
  });
});

describe('measuring by IS 1200, by hand (the living room above, ceiling 2.9 m)', () => {
  const e = run();
  it('paint: walls 20.6990 m × 2.9 = 60.0272 sq m, less two windows of 1.486 sq m and the 3.15 sq m balcony door, plus that door\'s reveals (2 × 2.1 + 1.5) × 0.23 = 1.311; the kitchen opening, 1.89 sq m on its other side, is not deducted: 55.2163 sq m; with the 26.3225 sq m ceiling, 81.5388 sq m = 877.68 sq ft', () => {
    expect(line(e, 'living:paint:paint')?.qty).toBe(877.68);
  });
  it('the floor with skirting: 26.3225 sq m, and 100 mm of skirting along 20.6990 m less the 0.9 m kitchen opening and the 1.5 m balcony door = 1.8299 sq m: 28.1524 sq m = 303.03 sq ft', () => {
    expect(line(e, 'living:floor:floor-skirting')?.qty).toBe(303.03);
  });
  it('a bathroom\'s wall tiles at Standard, 8 ft (2.4384 m) high, less the 0.75 × 2.1 m door; the ventilator, under 0.5 sq m, is not deducted', () => {
    const b = planRooms('2', 1000 * SQ).find((r) => r.id === 'bath-1');
    const hand = 2 * ((b?.l ?? 0) + (b?.b ?? 0)) * 2.4384 - 0.75 * 2.1;
    expect(line(e, 'bath-1:wall-tile:bath-tiles')?.qty).toBe(+(hand / SQ).toFixed(2));
  });
  it('the kitchen counter: an L, the kitchen\'s length plus breadth less 0.6 m', () => {
    const k = planRooms('2', 1000 * SQ).find((r) => r.id === 'kitchen');
    expect(line(e, 'kitchen:cabinets:counter-run')?.qty).toBe(+((((k?.l ?? 0) + (k?.b ?? 0) - 0.6) / 0.3048).toFixed(2)));
  });
  it('points by the room: a 2BHK has 10 + 7 + 6 + 7 + 3 + 3 + 2 + 2 = 40', () => {
    expect(e.lines.filter((l) => l.family === 'wiring').reduce((s, l) => s + l.qty, 0)).toBe(40);
  });
});

describe('the bill of quantities for quotes (E4a), on the 2BHK of 1,000 sq ft above', () => {
  const e = run(), bill = billOf(e), all = bill.flatMap((x) => x.lines);
  const of = (item: string) => all.filter((l) => l.item === item);
  it('the points: one line for the eight places that have them, 10 + 7 + 6 + 7 + 3 + 3 + 2 + 2 = 40 nos', () => {
    const [w, ...more] = of('Concealed wiring, branded wire and plates');
    expect(more).toEqual([]);
    expect([w.qty, w.unit, w.rooms.length]).toEqual([40, 'nos', 8]);
    expect(w.rooms).toEqual(['Living and dining', 'Main bedroom', 'Bedroom 2', 'Kitchen', 'Bathroom 1 (attached)', 'Bathroom 2', 'Passage and foyer', 'Balcony']);
  });
  it('the floor tiles of the five rooms, one line: the living room\'s 303.03 sq ft (by hand above) and the other four\'s, added again here line by line', () => {
    const [t] = of('Glazed vitrified tiles, 800 × 800 mm');
    expect(t.rooms).toEqual(['Living and dining', 'Main bedroom', 'Bedroom 2', 'Kitchen', 'Passage and foyer']);
    expect(line(e, 'living:floor:floor-skirting')?.qty).toBe(303.03);
    let sum = 0;
    for (const l of e.lines) if (l.entry === t.entry && l.section === 'flooring') sum += Math.round(l.qty * 100);
    expect(t.qty).toBe(sum / 100);
    expect(t.qty).toBe(934.45);
  });
  it('every line of the estimate is in the bill once, in its own section; 96 lines make 37', () => {
    expect(all.flatMap((l) => l.keys).sort()).toEqual(e.lines.map((l) => l.key).sort());
    expect([e.lines.length, all.length]).toEqual([96, 37]);
    for (const x of bill) for (const l of x.lines) for (const k of l.keys) expect(e.lines.find((m) => m.key === k)?.section).toBe(x.id);
  });
  it('a brand chosen in one room makes that room a line of its own; an item with no rate yet is in the bill', () => {
    const b = unpriced('fl-encaustic', () => billOf(run({ items: { 'living:floor:floor-skirting': 'fl-encaustic' } }), { 'bedroom-1:wiring:points': 'Havells' })).flatMap((x) => x.lines);
    const w = b.filter((l) => l.item === 'Concealed wiring, branded wire and plates');
    expect(w.map((l) => [l.brand ?? '', l.rooms.length, l.qty])).toEqual([['', 7, 33], ['Havells', 1, 7]]);
    expect(b.find((l) => l.item === 'Encaustic cement tiles')?.rooms).toEqual(['Living and dining']);
  });
});

describe('the detailed estimate by item (REP4), on the 2BHK of 1,000 sq ft above', () => {
  const e = run(), abs = abstractOf(e), all = abs.flatMap((x) => x.lines);
  it('each item once in its section, its quantity and amount the rooms\' lines added again here; the sections\' amounts kept', () => {
    expect(all.flatMap((l) => l.keys).sort()).toEqual(e.lines.map((l) => l.key).sort());
    for (const x of abs) {
      expect(x.amount).toBe(e.sections.find((t) => t.id === x.id)?.amount);
      expect(Math.round(x.lines.reduce((t, l) => t + Math.round(l.amount * 100), 0)) / 100).toBeCloseTo(x.amount, 2);
      for (const l of x.lines) {
        const mine = e.lines.filter((m) => l.keys.includes(m.key));
        expect(mine.every((m) => m.entry === l.entry && m.unit === l.unit && m.rate === l.rate && m.section === x.id)).toBe(true);
        expect(l.qty).toBe(mine.reduce((t, m) => t + Math.round(m.qty * 100), 0) / 100);
        // Each room's amount is its quantity × the rate, so the item's is within a paisa a room of its added quantity × the rate.
        expect(Math.abs(l.qty * l.rate - l.amount)).toBeLessThanOrEqual(0.01 * mine.length);
      }
    }
  });
  it('the floor tiles: the five rooms\' 934.45 sq ft (the bill\'s line above) in one item', () => {
    const t = all.filter((l) => l.item === 'Glazed vitrified tiles, 800 × 800 mm');
    expect(t.map((l) => [l.qty, l.rooms.length])).toEqual([[934.45, 5]]);
  });
  it('a brand chosen in one room makes that room an item of its own', () => {
    const b = abstractOf(e, { 'bedroom-1:wiring:points': 'Havells' }).flatMap((x) => x.lines).filter((l) => l.item === 'Concealed wiring, branded wire and plates');
    expect(b.map((l) => [l.brand ?? '', l.rooms.length, l.qty])).toEqual([['', 7, 33], ['Havells', 1, 7]]);
  });
});

describe('a new house: G+1, 2,000 sq ft built up, 3 BHK, in Pune at Basic, by hand (D-UX-23)', () => {
  const house = (x: Partial<ArchitectInput> = {}) => architect({ kind: 'build', floors: 2, city: 'pune', area: 2000, bhk: '3', level: 1, ...x }) as ArchitectEstimate;
  const e = house();
  it('the outline: 1,000 sq ft (92.9030 sq m) a floor, 1.25 times as long as wide, is 10.7763 × 8.6210 m; its 230 mm outer walls take 2 × 0.23 × 19.3973 − 4 × 0.23² = 8.7112 sq m and the stair 2.5 × 4.5 = 11.25 sq m a floor, so 185.8061 − 2 × 19.9612 = 145.8837 sq m (1,570.28 sq ft) is left for the rooms', () => {
    expect([e.house?.l.toFixed(4), e.house?.b.toFixed(4), e.house?.wall.toFixed(4)]).toEqual(['10.7763', '8.6210', '8.7112']);
    expect(e.carpetSqft.toFixed(2)).toBe('1570.28');
    // A house of the ground floor only has its stair to the terrace too: 92.9030 − 8.7112 − 11.25 = 72.9419 sq m (785.14 sq ft).
    expect(house({ floors: 1, area: 1000 }).house?.stair).toBe(11.25);
    expect(house({ floors: 1, area: 1000 }).carpetSqft.toFixed(2)).toBe('785.14');
  });
  it('the structure, against Brick&Bolt\'s worked 1,000 sq ft house (350–450 bags of cement, 3–4 t of steel, 1,200–1,600 cft of sand, 1,500–2,000 cft of aggregate, 8,000–10,000 bricks): the middle of each a sq ft, on the 1,000 sq ft and the stair cabin\'s 11.25 sq m = 121.0940 sq ft, so 1,121.0940 sq ft: 448.44 bags, 3,923.83 kg, 1,569.53 cft = 44.44 cu m, 1,961.91 cft = 55.56 cu m and 10,089.85 bricks', () => {
    const g = house({ floors: 1, area: 1000 });
    const qty = ['cement:struct:cement', 'steel:struct:steel', 'sand:struct:sand', 'coarse-aggregate:struct:aggregate', 'brick:struct:bricks'].map((k) => line(g, `flat:${k}`)?.qty);
    expect(qty).toEqual([448.44, 3923.83, 44.44, 55.56, 10089.85]);
    // A sq ft, each is still Brick&Bolt's middle.
    expect([qty[0] as number / 1121.094, qty[1] as number / 1121.094, qty[4] as number / 1121.094].map((x) => x.toFixed(3))).toEqual(['0.400', '3.500', '9.000']);
  });
  it('the rates: cement ₹360 + 3.5% wastage = 372.60 a bag; steel 50 + 4% = 52.00 a kg; a brick 9 + 6.5% = 9.585, half up 9.59; RCC labour 180 × Pune\'s 0.915427 = 164.78 a sq ft; on 2,000 + 121.0940 = 2,121.0940 sq ft', () => {
    expect(line(e, 'flat:cement:struct:cement')).toMatchObject({ qty: 848.44, rate: 372.6, amount: 316128.74 });
    expect(line(e, 'flat:steel:struct:steel')).toMatchObject({ qty: 7423.83, rate: 52, amount: 386039.16 });
    expect(line(e, 'flat:brick:struct:bricks')).toMatchObject({ qty: 19089.85, rate: 9.59, amount: 183071.66 });
    expect(line(e, 'flat:labour-rcc:built-up')).toMatchObject({ qty: 2121.09, rate: 164.78, amount: 349513.21 });
    expect(checkRate('mu-brick', 'pune')).toBe(9.59);
  });
  it('the terrace: inside the parapet 10.3163 × 8.1610 = 84.19 sq m, and 36.9547 m × 0.3 m up it = 11.09 sq m: 95.28 sq m = 1,025.57 sq ft, an APP membrane at every level', () => {
    expect(line(e, 'flat:roof-waterproofing:terrace')).toMatchObject({ qty: 1025.57, entry: 'wp-app', level: null });
    expect(line(house({ level: 5 }), 'flat:roof-waterproofing:terrace')?.entry).toBe('wp-app');
  });
  it('the outside walls: 38.7947 m × (2 × 3.05 + 1.0 m of parapet) = 275.44 sq m, the parapet\'s inside 36.9547 × 1.0 = 36.95 sq m, and the stair cabin\'s outside 14 m × 2.7 m = 37.80 sq m: 350.20 sq m = 3,769.49 sq ft of economy emulsion at Basic', () => {
    expect(line(e, 'flat:exterior-paint:exterior-walls')).toMatchObject({ qty: 3769.49, entry: 'ex-ace' });
  });
  it('the stair railing: a stair on each floor, the top one to the terrace, each two flights of √(2.2² + 1.525²) = 2.6769 m and 0.3 m at the landing: 2 × 5.6538 = 11.3075 m = 37.10 rft; a house of one floor has one, 18.55 rft', () => {
    expect(line(e, 'flat:railing:stair-railing')).toMatchObject({ qty: 37.1, entry: 'rl-ms' });
    expect(line(house({ floors: 1, area: 1000 }), 'flat:railing:stair-railing')?.qty).toBe(18.55);
  });
  it('the sections: the structure, waterproofing, the terrace and outside, and every finish and service inside; no civil repairs; new wiring and a board', () => {
    expect(e.sections.map((x) => x.id)).toEqual(['structure', 'waterproofing', 'exterior', 'flooring', 'walls', 'ceiling', 'bathrooms', 'kitchen', 'gas', 'wardrobes', 'doors', 'electrical', 'decor', 'plumbing', 'outside', 'water', 'supply', 'appliances', 'electronics', 'smart', 'furniture', 'furnishings']);
    expect(e.sections.filter((x) => x.on).length).toBe(14);
    expect(e.lines.filter((l) => l.family === 'wiring').length).toBeGreaterThan(0);
    expect(line(e, 'flat:db:one')).toBeDefined();
    expect(run().sections.map((x) => x.id)).not.toContain('structure');
  });
  it('the structure is the same at every level; the strip moves only what is above it', () => {
    const lv = (n: Level) => house({ level: n }).sections.find((x) => x.id === 'structure')?.amount;
    expect(new Set([1, 2, 3, 4, 5].map((n) => lv(n as Level))).size).toBe(1);
    const s = strip({ kind: 'build', floors: 2, city: 'pune', area: 2000, bhk: '3', level: 1 }) as number[];
    expect(s[0]).toBe(e.total);
    expect(s.every((x, i) => i === 0 || x > s[i - 1])).toBe(true);
  });
  it('the cost a sq ft is of the built-up area; the flags say the structure is by rules of thumb, how the rooms are planned, what is not in yet and the city\'s reported range', () => {
    expect(e.per).toBe('built-up');
    expect(e.perSqft).toBeCloseTo(e.total / 2000, 2);
    for (const start of ['The structure\'s materials and labour are rules of thumb', 'The rooms are planned floor by floor: each of the 2 floors has 785 sq ft of carpet area', 'Not in this estimate yet: a borewell', 'The compound wall runs round all four sides'])
      expect(e.flags.some((f) => f.text.startsWith(start)), start).toBe(true);
    // With the outside works and the water in (E5), Basic comes inside Pune's ₹1,550–2,040 a sq ft (checked in E2), so no range flag; Bespoke goes above it.
    expect(e.perSqft > 1550 && e.perSqft < 2040).toBe(true);
    expect(e.flags.some((f) => f.text.startsWith('This estimate comes to'))).toBe(false);
    // V1: the range is read as a standard finish's, so above it at Bespoke is a note, not a flag with the answer.
    const top = house({ level: 5 }), range = top.flags.find((f) => f.text.includes('houses in Pune'));
    expect(range).toEqual({ text: `At Bespoke this estimate comes to ₹${Math.round(top.perSqft).toLocaleString('en-IN')} a sq ft of built-up area; houses in Pune built to a standard finish cost ₹1,550–2,040 a sq ft at prevailing prices, and dearer finishes cost more.`, decides: false, n: top.total });
    expect(e.flags.some((f) => f.text.startsWith('A house: its rooms inside'))).toBe(false);
  });
  it('the second computation draws the house its own way and agrees line by line', () => {
    const c = architectCheck({ kind: 'build', floors: 2, city: 'pune', area: 2000, bhk: '3', level: 1 });
    for (const l of e.lines) expect(c.lines.get(l.key)?.qty, l.key).toBeCloseTo(l.qty, 2);
  });
  it('a built-up area too small for its floors is asked for again', () => {
    expect(architect({ kind: 'build', floors: 4, city: 'pune', area: 600, bhk: '2', level: 1 })).toEqual({ needs: ['A larger built-up area or fewer floors: the outer walls and stairs of 4 floors take more than half of the area, so too little is left for the rooms'] });
  });
});

describe('E5: a new house\'s plot, outside works, water, stairs and stages, by hand (G+1, 2,000 sq ft, 3 BHK, Pune, Basic)', () => {
  const input: ArchitectInput = { kind: 'build', floors: 2, city: 'pune', area: 2000, bhk: '3', level: 1 };
  const house = (x: Partial<ArchitectInput> = {}) => architect({ ...input, ...x }) as ArchitectEstimate;
  const e = house();
  it('the plot: the outline 10.7763 × 8.6210 m with 3 m in front, 1.5 m behind and 1 m each side, 15.2763 × 10.6210 m = 162.2504 sq m (50.12 × 34.85 ft, 1,746 sq ft)', () => {
    expect([e.house?.plot.l.toFixed(4), e.house?.plot.b.toFixed(4), e.house?.plot.sqm.toFixed(4), e.house?.plot.own, e.house?.plot.fits]).toEqual(['15.2763', '10.6210', '162.2504', false, true]);
    expect(e.assumptions.find((a) => a.what === 'The plot')?.shown).toBe('50.12 × 34.85 ft, 1,746 sq ft: the house\'s outline with 3 m in front, 1.5 m behind and 1 m on each side');
  });
  it('the compound wall: round the plot 2 × (15.2763 + 10.6210) = 51.7947 m less the 3 m gate, 48.7947 m = 160.09 rft at ₹1,350 × 0.915427 = 1,235.83: ₹1,97,844.02; its paint on both faces 2 × 48.7947 × 1.5 = 146.3841 sq m = 1,575.67 sq ft', () => {
    expect(line(e, 'flat:compound-wall:compound-wall')).toMatchObject({ qty: 160.09, rate: 1235.83, amount: 197844.02, section: 'outside' });
    expect(line(e, 'flat:exterior-paint:compound-paint')).toMatchObject({ qty: 1575.67, entry: 'ex-ace', section: 'outside' });
  });
  it('the gate 3 × 1.5 m = 48.44 sq ft of MS at ₹300 × 0.915427 = 274.63: ₹13,303.08; the paving 162.2504 − 92.9030 = 69.3473 sq m = 746.45 sq ft of 60 mm pavers at ₹60 + 13 × 0.915427 = 71.90: ₹53,669.76', () => {
    expect(line(e, 'flat:gate:gate')).toMatchObject({ qty: 48.44, rate: 274.63, amount: 13303.08, entry: 'gt-ms' });
    expect(line(e, 'flat:paving:paving')).toMatchObject({ qty: 746.45, rate: 71.9, amount: 53669.76, entry: 'pv-concrete-60' });
    expect(line(house({ level: 3 }), 'flat:gate:gate')?.entry).toBe('gt-ss');
  });
  it('the water for 5 people at 135 litres a day: a sump of 3 days, 2,025 litres up to 3,000 at ₹22.50 × 0.915427 = 20.60 a litre (₹61,800); a tank of a day, 675 litres, the next size 750 at ₹9.50 (₹7,125); a 3BHK\'s septic tank of 7,250 litres at ₹92,500 ÷ 7,250 × 0.915427 = 11.68 (₹84,680); a recharge pit 11,500 × 0.915427 + 3,500 + 6,000 + 11,500 × 0.915427 = ₹30,554.82', () => {
    expect(line(e, 'flat:sump:sump')).toMatchObject({ qty: 3000, unit: 'litre', rate: 20.6, amount: 61800 });
    expect(line(e, 'flat:overhead-tank:tank')).toMatchObject({ qty: 750, rate: 9.5, amount: 7125 });
    expect(line(e, 'flat:septic:septic')).toMatchObject({ qty: 7250, rate: 11.68, amount: 84680 });
    expect(line(e, 'flat:rwh:rwh')).toMatchObject({ qty: 1, rate: 30554.82, amount: 30554.82 });
    expect(line(e, 'flat:sewer:sewer')).toBeUndefined();
    expect(e.sections.find((x) => x.id === 'water')?.amount).toBe(184159.82);
  });
  it('a 1BHK takes 3 people: a sump of 1,215 litres up to 2,000, a tank of 405 up to 500 and a 4,500-litre septic tank', () => {
    const one = house({ bhk: '1' });
    expect([line(one, 'flat:sump:sump')?.qty, line(one, 'flat:overhead-tank:tank')?.qty, line(one, 'flat:septic:septic')?.qty]).toEqual([2000, 500, 4500]);
  });
  it('where the sewer reaches the plot, a sewer connection takes the septic tank\'s place: Pune\'s own charge is still to be found, so the connection is left out and the tank\'s 84,680 goes', () => {
    const w = house({ sewer: true });
    expect(line(w, 'flat:septic:septic')).toBeUndefined();
    expect(line(w, 'flat:sewer:sewer')).toBeUndefined();
    expect(w.unpriced.map((u) => u.key)).toContain('flat:sewer:sewer');
    expect(w.total).toBeCloseTo(e.total - 84680, 2);
    expect(w.assumptions.find((a) => a.what === 'Water')?.shown).toContain('the city\'s sewer in place of a septic tank');
  });
  it('in Chennai, the city\'s own charge as it is: ₹25,500, the middle of 24,500–26,500, with no factor for the city', () => {
    const w = house({ sewer: true, city: 'chennai' });
    expect(line(w, 'flat:sewer:sewer')).toMatchObject({ qty: 1, rate: 25500, amount: 25500, entry: 'sewer-connection', section: 'water' });
    expect(w.unpriced.map((u) => u.key)).not.toContain('flat:sewer:sewer');
  });
  it('the stairs: two, each treads 2 × 1.1 × 2.2 = 4.84, risers 1.1 × 3.05 = 3.355, the landing 1.2 × 2.5 = 3 and the floor\'s landing 1.1 × 2.5 = 2.75 sq m: 13.945; 27.89 sq m = 300.21 sq ft of Kota stone at ₹125 × 0.915427 = 114.43: ₹34,353.03; the well\'s walls 14 m × (2 × 3.05 + 2.7) = 123.2 sq m = 1,326.11 sq ft; a WPC door to the terrace', () => {
    expect(line(e, 'flat:stair-finish:stair-finish')).toMatchObject({ qty: 300.21, rate: 114.43, amount: 34353.03, entry: 'stf-kota', section: 'exterior' });
    expect(line(e, 'flat:paint:stair-walls')).toMatchObject({ qty: 1326.11, section: 'exterior' });
    expect(line(e, 'flat:bath-door:terrace-door')).toMatchObject({ qty: 1, entry: 'bd-wpc' });
    expect(line(house({ level: 2 }), 'flat:stair-finish:stair-finish')?.entry).toBe('stf-granite');
  });
  it('the stages add up to the total: the structure split 12.5 : 22.5 : 17.5 (Brick&Bolt\'s middles), each floor\'s slab alike, the walls taking what is left; the finishes, the outside works and the water from the lines', () => {
    const st = e.stages as Stage[], S = e.sections.find((x) => x.id === 'structure')?.amount as number;
    expect(st.map((x) => x.id)).toEqual(['foundation', 'slab-1', 'slab-2', 'walls', 'finishing', 'outside']);
    expect(st.map((x) => x.name)).toEqual(['Foundation and plinth', 'Ground floor roof slab', 'First floor roof slab', 'Walls and plaster', 'Finishing', 'Outside works and water']);
    const f = Math.round((S * 12.5 / 52.5) * 100) / 100, slab = Math.round((S * 22.5 / 52.5 / 2) * 100) / 100;
    expect(st[0].amount).toBe(f);
    expect(st[1].amount).toBe(slab);
    expect(st[2].amount).toBe(slab);
    expect(st[3].amount).toBeCloseTo(S - f - 2 * slab, 2);
    const outside = e.sections.filter((x) => x.id === 'outside' || x.id === 'water').reduce((t, x) => t + x.amount, 0);
    expect(st[5].amount).toBeCloseTo(outside, 2);
    expect(st.reduce((t, x) => t + x.amount, 0)).toBeCloseTo(e.total, 2);
    expect(st.reduce((t, x) => t + x.share, 0)).toBeCloseTo(1, 9);
    const top = house({ level: 5 }).stages as Stage[];
    expect(top.slice(0, 4).map((x) => x.amount)).toEqual(st.slice(0, 4).map((x) => x.amount));
    expect(top[4].amount).toBeGreaterThan(st[4].amount);
  });
  it('a house of one floor has one roof slab; movable items switched on are a stage of their own', () => {
    expect((house({ floors: 1, area: 1000 }).stages as Stage[]).map((x) => x.name)).toEqual(['Foundation and plinth', 'Roof slab', 'Walls and plaster', 'Finishing', 'Outside works and water']);
    const m = house({ sections: { furniture: true } });
    expect((m.stages as Stage[]).at(-1)).toMatchObject({ id: 'movable', amount: m.split.movable });
  });
  it('your own plot, 30 × 40 ft (9.144 × 12.192 m): the compound wall 2 × 21.336 − 3 = 39.672 m = 130.16 rft, the paving 111.4836 − 92.9030 = 18.5806 sq m = 200 sq ft; a plot smaller than the outline is flagged, and a side out of range asked again', () => {
    const own = house({ plot: { l: 12.192, b: 9.144 } });
    expect(line(own, 'flat:compound-wall:compound-wall')?.qty).toBe(130.16);
    expect(line(own, 'flat:paving:paving')?.qty).toBe(200);
    expect(own.house?.plot).toMatchObject({ own: true, fits: true });
    const small = house({ plot: { l: 10, b: 8 } });
    expect(small.house?.plot.fits).toBe(false);
    expect(small.flags.some((f) => f.text.startsWith('Your plot, 32.81 × 26.25 ft, is smaller than the house\'s outline, 35.36 × 28.28 ft'))).toBe(true);
    expect(line(small, 'flat:paving:paving')).toBeUndefined();
    expect(architectNeeds({ ...input, plot: { l: 2, b: 9 } })).toEqual(['Each side of the plot from 3 to 300 m']);
  });
  it('the second computation agrees on every new line and every stage, and a stage that differs blocks the estimate', () => {
    const c = architectCheck(input);
    for (const k of ['flat:compound-wall:compound-wall', 'flat:paving:paving', 'flat:sump:sump', 'flat:overhead-tank:tank', 'flat:septic:septic', 'flat:stair-finish:stair-finish', 'flat:paint:stair-walls', 'flat:exterior-paint:compound-paint'])
      expect(c.lines.get(k)?.qty, k).toBeCloseTo(line(e, k)?.qty as number, 2);
    for (const st of e.stages as Stage[]) expect(c.stages.get(st.id), st.id).toBeCloseTo(st.amount, 1);
    const wrong = (i: ArchitectInput) => { const x = architectCheck(i); x.stages.set('walls', (x.stages.get('walls') ?? 0) + 5); return x; };
    expect(architect(input, wrong)).toEqual({ blocked: 'The two independent calculations do not agree on the stage Walls and plaster, so no figures are shown.' });
  });
  it('the flags: the compound wall and the water are no longer among what is left out; the rainwater pit and the margins to check; risers above 190 mm', () => {
    expect(e.flags.some((f) => f.text.startsWith('Not in this estimate yet: a borewell; the plan\'s approval fees'))).toBe(true);
    expect(e.flags.some((f) => f.text.includes('the compound wall, gate and paving;'))).toBe(false);
    expect(e.flags.some((f) => f.text.startsWith('Rainwater harvesting is one recharge pit'))).toBe(true);
    expect(e.flags.some((f) => f.text.startsWith('The stairs\' risers'))).toBe(false);
    expect(house({ heightM: 3.5 }).flags.some((f) => f.text.startsWith('The stairs\' risers come to 203 mm'))).toBe(true);
  });
});

describe('E5b: a floor added on a house, 1,000 sq ft, 2 BHK, Pune, Basic, by hand (model-worked)', () => {
  const input: ArchitectInput = { kind: 'extend', floors: 1, city: 'pune', area: 1000, bhk: '2', level: 1 };
  const ext = (x: Partial<ArchitectInput> = {}) => architect({ ...input, ...x }) as ArchitectEstimate;
  const e = ext();
  it('asks how many floors are added, one or two, and the built-up area being added; no plot and no flat or house', () => {
    expect(architectNeeds({ kind: 'extend' } as ArchitectInput)).toEqual(['Number of floors being added', 'City', 'The built-up area being added', 'Number of bedrooms', 'Level of finish']);
    expect(architectNeeds({ ...input, floors: 3 })).toEqual(['Number of floors being added']);
    expect(architectNeeds({ ...input, floors: 2 })).toEqual([]);
  });
  it('the structure: 1,000 sq ft and the cabin 2.5 × 4.5 m = 11.25 sq m = 121.0940 sq ft, 1,121.0940 sq ft at a whole house\'s rules of thumb × (1 − 23.8095%) = × 0.761905: cement 0.4 × 0.761905 × 1,121.0940 = 341.67 bags, steel 3.5 × 0.761905 × 1,121.0940 = 2,989.58 kg, bricks 9 × 0.761905 × 1,121.0940 = 7,687.50; the labour on the whole 1,121.09 sq ft, less the foundation\'s line', () => {
    expect(line(e, 'flat:cement:struct:cement')).toMatchObject({ qty: 341.67, rate: 372.6, amount: 127306.24 });
    expect(line(e, 'flat:steel:struct:steel')).toMatchObject({ qty: 2989.58, amount: 155458.16 });
    expect(line(e, 'flat:brick:struct:bricks')?.qty).toBe(7687.5);
    expect([line(e, 'flat:sand:struct:sand')?.qty, line(e, 'flat:coarse-aggregate:struct:aggregate')?.qty]).toEqual([33.86, 42.33]);
    expect(line(e, 'flat:labour-rcc:built-up')).toMatchObject({ qty: 1121.09, amount: 184733.21 });
  });
  it('the old terrace taken up, inside the 230 mm outer walls, (10.7763 − 0.46) × (8.6210 − 0.46) = 84.19 sq m = 906.23 sq ft at ₹17.50 × 0.915427 = 16.02: ₹14,517.80; its debris in ceil(906.23 ÷ 500) = 2 lots at ₹8,000 × 0.915427 = 7,323.42: ₹14,646.84', () => {
    expect(line(e, 'flat:demolish-floor:old-terrace')).toMatchObject({ qty: 906.23, unit: 'sqft', rate: 16.02, amount: 14517.8, section: 'structure' });
    expect(line(e, 'flat:debris:debris')).toMatchObject({ qty: 2, rate: 7323.42, amount: 14646.84 });
  });
  it('no foundation, anti-termite, plot, compound, sump, septic tank or rainwater pit: the house has them; the new home\'s overhead tank of 750 litres at ₹9.50 (₹7,125) is the water', () => {
    for (const k of ['flat:labour-foundation:built-up', 'flat:anti-termite:plinth', 'flat:compound-wall:compound-wall', 'flat:paving:paving', 'flat:sump:sump', 'flat:septic:septic', 'flat:rwh:rwh'])
      expect(e.lines.some((l) => l.key.startsWith(k.split(':').slice(0, 2).join(':'))), k).toBe(false);
    expect(e.sections.some((s) => s.id === 'outside')).toBe(false);
    expect(line(e, 'flat:overhead-tank:tank')).toMatchObject({ qty: 750, amount: 7125 });
    expect(e.sections.find((s) => s.id === 'water')?.amount).toBe(7125);
    expect([e.house?.added, e.total, e.sections.find((s) => s.id === 'structure')?.amount]).toEqual([true, 1844247.37, 884957.28]);
  });
  it('the stages: the old terrace taken up 14,517.80 + 14,646.84 = 29,164.64; the rest of the structure 884,957.28 − 29,164.64 = 855,792.64 split 42.86 : 33.33 = 56.25% : 43.75%, 481,383.36 to the slab and 374,409.28 to the walls; the finishes 18,44,247.37 − 884,957.28 − 7,125 = 952,165.09; the tank 7,125', () => {
    const st = e.stages as Stage[];
    expect(st.map((s) => [s.id, s.name, s.amount])).toEqual([['terrace', 'Old terrace taken up', 29164.64], ['slab-1', 'The new floor\'s roof slab', 481383.36], ['walls', 'Walls and plaster', 374409.28], ['finishing', 'Finishing', 952165.09], ['water', 'Overhead tank', 7125]]);
    expect(st.reduce((a, s) => a + s.amount, 0)).toBeCloseTo(e.total, 2);
  });
  it('two floors of 2,000 sq ft: the same old terrace, two slabs alike, and both computations agree on every line and stage', () => {
    const two = ext({ floors: 2, area: 2000 });
    expect((two.stages as Stage[]).map((s) => [s.id, s.name, s.amount])).toEqual([['terrace', 'Old terrace taken up', 29164.64], ['slab-1', 'First new floor\'s roof slab', 455384.45], ['slab-2', 'Second new floor\'s roof slab', 455384.45], ['walls', 'Walls and plaster', 708375.82], ['finishing', 'Finishing', 1273031.17], ['water', 'Overhead tank', 7125]]);
    expect(two.total).toBe(2928465.53);
    for (const i of [input, { ...input, floors: 2, area: 2000 }, { ...input, level: 4 as Level, bhk: '3' as Bhk, area: 1400 }]) {
      const x = architect(i) as ArchitectEstimate, c = architectCheck(i);
      for (const l of x.lines) expect(c.lines.get(l.key)?.qty, l.key).toBeCloseTo(l.qty, 2);
      for (const s of x.stages as Stage[]) expect(c.stages.get(s.id), s.id).toBeCloseTo(s.amount, 1);
    }
  });
  it('the flags: the engineer\'s certificate and the extension\'s plan, banks ask for both; the stair cabin, the old tank and the connections left out; no plot, compound or rainwater flag', () => {
    const cert = e.flags.find((f) => f.text.startsWith('A new floor needs a structural engineer\'s certificate'));
    expect(cert?.decides).toBe(true);
    expect(e.flags.some((f) => f.text.startsWith('Not in this estimate: the old stair cabin taken down'))).toBe(true);
    expect(e.flags.some((f) => /plot|compound|Rainwater/.test(f.text))).toBe(false);
  });
});

describe('the estimate', () => {
  it('asks for what it needs, in order', () => {
    expect(architectNeeds({})).toEqual(['Type of work: build a new house, add a floor or rooms, repair or renovate, interiors, a factory shed or a commercial building', 'City', 'The carpet area', 'Number of bedrooms', 'Level of finish']);
    expect(architectNeeds({ kind: 'build' })).toEqual(['Number of floors', 'City', 'The built-up area of all floors', 'Number of bedrooms', 'Level of finish']);
  });
  it('a house: its rooms inside, worked out as a flat\'s and flagged, with the lines for the whole of it named so', () => {
    const h = run({ property: 'house' }), f = run();
    expect(h.total).toBe(f.total);
    expect(h.property).toBe('house');
    expect(h.flags.some((x) => x.text.startsWith('A house: its rooms inside are worked out as a flat\'s'))).toBe(true);
    expect(f.flags.some((x) => x.text.startsWith('A house'))).toBe(false);
    expect(h.lines.filter((l) => l.room === null).map((l) => l.roomName)).toEqual(f.lines.filter((l) => l.room === null).map(() => 'Whole house'));
  });
  it('adds up: each line is its quantity × its rate, the sections are the lines, the total is the sections, the cost per sq ft is the total ÷ the carpet area', () => {
    const e = run();
    for (const l of e.lines) expect(Math.abs(l.amount - l.qty * l.rate)).toBeLessThanOrEqual(0.005 + 1e-9);
    for (const s of e.sections) expect(s.amount).toBeCloseTo(e.lines.filter((l) => l.section === s.id).reduce((t, l) => t + l.amount, 0), 2);
    expect(e.total).toBeCloseTo(e.sections.reduce((t, s) => t + s.amount, 0), 2);
    expect(e.perSqft).toBeCloseTo(e.total / 1000, 2);
    expect(e.split.fixed + e.split.movable + e.split.appliance).toBeCloseTo(e.total, 1);
  });
  it('shows nothing when the second computation disagrees', () => {
    const wrong = (input: ArchitectInput) => { const c = architectCheck(input); c.total += 100; return c; };
    expect((architect(flat(), wrong) as Blocked).blocked).toMatch(/do not agree on the total/);
    const wrongLine = (input: ArchitectInput) => { const c = architectCheck(input); const k = 'living:paint:paint'; const x = c.lines.get(k); if (x) c.lines.set(k, { ...x, qty: x.qty + 1 }); return c; };
    expect((architect(flat(), wrongLine) as Blocked).blocked).toMatch(/quantity of Living and dining/);
  });
  it('the sections follow the kind: a renovation strips and rebuilds; interiors fit out', () => {
    const r = run(), i = run({ kind: 'interiors' });
    const on = (e: ArchitectEstimate) => e.sections.filter((s) => s.on).map((s) => s.id);
    expect(on(r)).toEqual(['civil', 'waterproofing', 'flooring', 'walls', 'ceiling', 'bathrooms', 'kitchen', 'doors', 'electrical', 'decor', 'plumbing']);
    expect(on(i)).toEqual(['civil', 'walls', 'ceiling', 'kitchen', 'wardrobes', 'electrical', 'decor', 'appliances', 'smart', 'furniture', 'furnishings']);
    expect(i.lines.some((l) => l.family === 'demolish-floor' || l.family === 'wiring')).toBe(false);
  });
  it('a slider moves one section and nothing else; an item of the user\'s own replaces the level\'s', () => {
    const base = run(), up = run({ sliders: { bathrooms: 4 } });
    for (const s of base.sections) if (s.id !== 'bathrooms' && s.id !== 'walls') expect(up.sections.find((x) => x.id === s.id)?.amount, s.id).toBe(s.amount);
    expect(up.sections.find((s) => s.id === 'bathrooms')?.amount).toBeGreaterThan(base.sections.find((s) => s.id === 'bathrooms')?.amount as number);
    const kota = run({ items: { 'living:floor:floor-skirting': 'fl-kota' } });
    expect(line(kota, 'living:floor:floor-skirting')?.entry).toBe('fl-kota');
    expect(line(kota, 'living:floor:floor-skirting')?.chosen).toBe(true);
  });
  it('a section switched off leaves the estimate', () => {
    const e = run({ sections: { kitchen: false } });
    expect(e.lines.some((l) => l.section === 'kitchen')).toBe(false);
  });
  it('a chosen item with no rate yet is left out and named', () => {
    const e = unpriced('fl-encaustic', () => run({ items: { 'living:floor:floor-skirting': 'fl-encaustic' } }));
    expect(line(e, 'living:floor:floor-skirting')).toBeUndefined();
    expect(e.unpriced.map((u) => u.entryName)).toEqual(['Encaustic cement tiles']);
    expect(e.flags.some((f) => f.text.includes('Encaustic cement tiles has no rate yet'))).toBe(true);
  });
  it('flags a room below the Code\'s minimum, and a place with no city figure', () => {
    const tiny = run({ area: 450, bhk: '3' });
    expect(tiny.flags.some((f) => f.text.includes('below the Code'))).toBe(true);
    const other = run({ city: 'other' });
    expect(other.cityFactor).toBe(1);
    expect(other.flags.map((f) => f.text)).toContain('No city figure for your city: the rates are used as they are.');
  });
  it('the city factor: Mumbai\'s middle 2,500 against the average 1,960.83 is 1.2750; Pune\'s 1,795 is 0.9154', () => {
    expect(cityFactor('mumbai')?.toFixed(4)).toBe('1.2750');
    expect(cityFactor('pune')?.toFixed(4)).toBe('0.9154');
    expect(cityFactor('nowhere')).toBeNull();
  });
});

describe('every flat, kind, level and city works out, and both computations agree', () => {
  const bhks: Bhk[] = ['1RK', '1', '2', '3', '4', '5'];
  const areas: Record<Bhk, number> = { '1RK': 350, '1': 520, '2': 850, '3': 1150, '4': 1600, '5': 2200 };
  it('the five-level strip rises from Basic to Bespoke', () => {
    for (const bhk of bhks) for (const kind of ['renovate', 'interiors'] as const) for (const city of ['mumbai', 'pune', 'other']) {
      const s = strip(flat({ bhk, kind, city, area: areas[bhk] })) as number[];
      expect(Array.isArray(s), `${bhk} ${kind} ${city}: ${JSON.stringify(s)}`).toBe(true);
      for (let i = 1; i < 5; i++) expect(s[i], `${bhk} ${kind} ${city} level ${i + 1}`).toBeGreaterThan(s[i - 1]);
    }
  });
  it('sliders set at random never block', () => {
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const sections = ['flooring', 'walls', 'ceiling', 'bathrooms', 'kitchen', 'wardrobes', 'doors', 'electrical', 'appliances', 'smart', 'furniture', 'furnishings'];
    for (let n = 0; n < 60; n++) {
      const sliders = Object.fromEntries(sections.map((s) => [s, (1 + Math.floor(rnd() * 5)) as Level]));
      const onOff = Object.fromEntries(sections.map((s) => [s, rnd() > 0.2]));
      const e = architect(flat({ bhk: bhks[n % 6], area: areas[bhks[n % 6]] * (0.8 + rnd() * 0.5), level: (1 + (n % 5)) as Level, sliders, sections: onOff, kind: n % 2 ? 'renovate' : 'interiors', heightM: 2.75 + rnd() * 0.5 }));
      expect('total' in e, JSON.stringify(e).slice(0, 200)).toBe(true);
    }
  });
});

describe('what the page shows beside the estimate', () => {
  it('the change from the package: nil with no slider; with Flooring at Luxury, Flooring\'s amount less its amount at Standard, and nothing else', () => {
    const none = overPackage(flat()) as Record<string, number>;
    expect(Object.values(none).every((x) => x === 0)).toBe(true);
    const base = run(), up = run({ sliders: { flooring: 4 } });
    const over = overPackage(flat({ sliders: { flooring: 4 } })) as Record<string, number>;
    const at = (e: ArchitectEstimate, id: string) => e.sections.find((s) => s.id === id)?.amount as number;
    expect(over.flooring).toBeCloseTo(at(up, 'flooring') - at(base, 'flooring'), 2);
    expect(over.flooring).toBeGreaterThan(0);
    for (const [id, x] of Object.entries(over)) if (id !== 'flooring') expect(x, id).toBe(0);
    // An item of the user's own counts as a change from the package too.
    const kota = overPackage(flat({ items: { 'living:floor:floor-skirting': 'fl-kota' } })) as Record<string, number>;
    expect(kota.flooring).toBeCloseTo(at(run({ items: { 'living:floor:floor-skirting': 'fl-kota' } }), 'flooring') - at(base, 'flooring'), 2);
  });
  it('the change from the package shows nothing when the second computation disagrees', () => {
    const wrong = (input: ArchitectInput) => { const c = architectCheck(input); if (input.sliders?.flooring) c.sections.set('flooring', (c.sections.get('flooring') ?? 0) + 100); return c; };
    expect('blocked' in (overPackage(flat({ sliders: { flooring: 4 } }), wrong) as Blocked)).toBe(true);
    expect((overPackage({}) as Needs).needs.length).toBe(5);
  });
  it('the item drawer: the family\'s five levels, the choices at each level led by its item, the line\'s own item among them at its rate, and the other items priced by a unit the line can take', () => {
    const e = run(), key = 'living:floor:floor-skirting', l = line(e, key);
    const c = choicesFor(flat(), key);
    expect(c?.ladder.length).toBe(5);
    expect(c?.ladder[1]?.id).toBe(l?.entry);
    expect(c?.ladder[1]?.rate).toBe(l?.rate);
    expect(c?.levels.map((xs, i) => xs[0]?.id === c.ladder[i]?.id)).toEqual([true, true, true, true, true]);
    expect(c?.levels.map((xs) => xs.length)).toEqual([5, 8, 8, 6, 4]);
    for (const x of [...(c?.ladder ?? []), ...(c?.levels.flat() ?? []), ...(c?.others ?? [])]) {
      if (!x) continue;
      expect(['sqft', 'sqm'], x.id).toContain(x.unit);
      if (x.rate !== null) expect(x.rate, x.id).toBe(price(x.id, cityFactor('pune') as number, 18)?.rate);
      if (x.rate !== null) expect(x.rate, x.id).toBe(checkRate(x.id, 'pune'));
    }
    expect(c?.levels[0].some((x) => x.id === 'fl-kota')).toBe(true);
    expect(unpriced('fl-encaustic', () => choicesFor(flat(), key))?.levels[2].find((x) => x.id === 'fl-encaustic')?.rate).toBeNull();
    const ids = c?.levels.flat().map((x) => x.id) ?? [];
    expect(ids.length).toBe(new Set(ids).size);
    expect(c?.others).toEqual([]);
    expect(choicesFor(flat(), 'living:nothing:floor')).toBeNull();
  });
  it('the item drawer leaves out a rate the two computations disagree on', () => {
    const c = choicesFor(flat(), 'living:floor:floor-skirting', (id, city) => (checkRate(id, city) ?? 0) + 1);
    expect(c?.ladder.every((x) => x === null || x.rate === null)).toBe(true);
    expect(c?.levels.flat().every((x) => x.rate === null)).toBe(true);
  });
});

describe('E3: a room of your own size and level, the furniture and soft furnishings, Compare and What changed', () => {
  const FT = 0.3048;
  it('a room\'s own size: the living room as 16 × 20 ft is 6.096 × 4.8768 m (the longer side its length), 320 sq ft; its floor with skirting along 21.9456 m less the 0.9 m kitchen opening and the 1.5 m balcony door, 1.95456 sq m: 31.6835 sq m = 341.04 sq ft; a tenth of its 29.73 sq m is more than two windows\' 2.9719 sq m, so three; the other rooms keep their sizes', () => {
    const e = run({ rooms: { living: { l: 16 * FT, b: 20 * FT } } });
    const living = e.rooms.find((r) => r.id === 'living');
    expect([living?.l.toFixed(4), living?.b.toFixed(4), living?.typed]).toEqual(['6.0960', '4.8768', true]);
    expect(line(e, 'living:floor:floor-skirting')?.qty).toBe(341.04);
    expect(e.openings.filter((o) => o.room === 'living' && o.type === 'window').length).toBe(3);
    expect(+((e.rooms.find((r) => r.id === 'bedroom-1')?.sqm ?? 0) / SQ).toFixed(2)).toBe(205.42);
    expect(e.flags.map((f) => f.text)).toContain('With your sizes the rooms and the passage come to 987 sq ft, against the 950 sq ft the carpet area leaves for them after the inside walls: check the sizes, or the carpet area.');
    expect(e.assumptions.find((a) => a.what === 'Rooms')?.shown).toMatch(/^In sq ft: Living and dining 320 \(20 × 16 ft, your size\); Main bedroom 205;/);
  });
  it('a room\'s own level stands above the section\'s slider and below an item\'s own choice (A4): the first bathroom at Luxury tiles to the ceiling, 2.9 m less the door, while the second keeps 8 ft; the waterproofing does not move', () => {
    const e = run({ roomLevels: { 'bath-1': 4 } }), base = run();
    const b = planRooms('2', 1000 * SQ).find((r) => r.id === 'bath-1');
    const hand = 2 * ((b?.l ?? 0) + (b?.b ?? 0)) * 2.9 - 0.75 * 2.1;
    expect(line(e, 'bath-1:wall-tile:bath-tiles')).toMatchObject({ level: 4, qty: +(hand / SQ).toFixed(2) });
    expect(line(e, 'bath-2:wall-tile:bath-tiles')).toEqual(line(base, 'bath-2:wall-tile:bath-tiles'));
    expect(line(e, 'bath-1:waterproofing:wp-bath')).toEqual(line(base, 'bath-1:waterproofing:wp-bath'));
    expect(line(e, 'bath-1:sanitary:one')?.level).toBe(4);
    const slid = run({ sliders: { bathrooms: 1 }, roomLevels: { 'bath-1': 4 } });
    expect([line(slid, 'bath-1:sanitary:one')?.level, line(slid, 'bath-2:sanitary:one')?.level]).toEqual([4, 1]);
    const own = run({ roomLevels: { 'bath-1': 4 }, items: { 'bath-1:sanitary:one': line(base, 'bath-1:sanitary:one')?.entry as string } });
    expect(line(own, 'bath-1:sanitary:one')).toMatchObject({ entry: line(base, 'bath-1:sanitary:one')?.entry, chosen: true });
  });
  it('a bedroom of its own level: the second bedroom at Luxury gets its own AC with Appliances on, the first stays at the package', () => {
    const e = run({ kind: 'interiors', roomLevels: { 'bedroom-2': 4 } });
    expect(line(e, 'bedroom-2:ac:ac')).toMatchObject({ qty: 1, level: 4 });
    expect(line(run({ kind: 'interiors' }), 'bedroom-2:ac:ac')).toBeUndefined();
    expect(e.assumptions.find((a) => a.what === 'Rooms')?.shown).toMatch(/; Bedroom 2 170, at Luxury;/);
  });
  it('the furniture and soft furnishings for interiors at Standard, by hand: a sofa 70,000, a dining set 43,994, a bed 19,990 and a mattress 17,500 in each bedroom, 1,88,974; curtains for 6 windows at 5,000 + 1.5 m of rod at 850 + fitting 325 × Pune\'s 0.915427 = 6,572.51 each, 39,435.06; all movable', () => {
    const e = run({ kind: 'interiors' });
    const at = (id: string) => e.sections.find((s) => s.id === id)?.amount;
    expect(line(e, 'living:sofa:one')).toMatchObject({ entry: 'sf-mid', qty: 1, rate: 70000, kind: 'movable' });
    expect(line(e, 'bedroom-1:bed:one')?.rate).toBe(19990);
    expect(line(e, 'living:curtains:window-count')).toMatchObject({ entry: 'crt-set-mid', qty: 2, rate: 6572.51, amount: 13145.02 });
    expect([at('furniture'), at('furnishings')]).toEqual([188974, 39435.06]);
    expect(e.split.movable).toBe(228409.06);
    expect(run().sections.find((s) => s.id === 'furniture')).toMatchObject({ on: false, amount: 0 });
  });
  it('the split is worked twice: a second computation that disagrees on it shows nothing', () => {
    const wrong = (input: ArchitectInput) => { const c = architectCheck(input); c.split.movable += 100; return c; };
    expect((architect(flat({ kind: 'interiors' }), wrong) as Blocked).blocked).toMatch(/do not agree on the movable items/);
    const wrongRoom = (input: ArchitectInput) => { const c = architectCheck(input); const r = c.rooms.get('living'); if (r) c.rooms.set('living', { ...r, sqm: r.sqm + 0.01 }); return c; };
    expect((architect(flat(), wrongRoom) as Blocked).blocked).toMatch(/size of Living and dining/);
  });
  it('a room\'s size and level must be ones the engine takes', () => {
    expect(architectNeeds(flat({ rooms: { living: { l: 0.1, b: 5 } } }))).toEqual(['Each side of a room from 0.3 to 30 m']);
    expect(architectNeeds(flat({ roomLevels: { living: 7 as Level } }))).toEqual(['A room\'s level from 1 to 5']);
  });
  it('Compare and the level\'s range: each section and the total at each of the five levels as a package, the sizes kept and the sliders, room levels and own items set aside', () => {
    const runs = levelRuns(flat()) as LevelRuns, l4 = run({ level: 4 });
    expect(runs.totals).toEqual(strip(flat()));
    expect(runs.sections.flooring[3]).toBe(l4.sections.find((s) => s.id === 'flooring')?.amount);
    expect(levelRuns(flat({ sliders: { flooring: 5 }, roomLevels: { 'bath-1': 5 }, items: { 'living:floor:floor-skirting': 'fl-kota' } }))).toEqual(runs);
    expect((levelRuns(flat({ rooms: { living: { l: 6, b: 5 } } })) as LevelRuns).totals[1]).toBe(run({ rooms: { living: { l: 6, b: 5 } } }).total);
  });
  it('What changed: the new total less the old, worked twice, and the items that changed, came or went', () => {
    const base = run(), up = run({ sliders: { bathrooms: 4 } });
    const c = changeOf(flat(), flat({ sliders: { bathrooms: 4 } })) as Change;
    expect(c.by).toBe(Math.round((up.total - base.total) * 100) / 100);
    expect(c.swaps.length).toBeGreaterThan(0);
    expect(c.swaps.every((x) => x.roomName.startsWith('Bathroom'))).toBe(true);
    const on = changeOf(flat(), flat({ sections: { furniture: true } })) as Change;
    expect(on.swaps.find((x) => x.name === 'Sofa')).toEqual({ roomName: 'Living and dining', name: 'Sofa', from: null, to: '3-seater sofa, mid-range' });
    expect(on.by).toBe(188974);
    const sized = changeOf(flat(), flat({ rooms: { living: { l: 16 * FT, b: 20 * FT } } })) as Change;
    expect(sized.swaps).toEqual([]);
    const wrong = (input: ArchitectInput) => { const k = architectCheck(input); if (input.sliders?.bathrooms) k.total += 100; return k; };
    expect('blocked' in (changeOf(flat(), flat({ sliders: { bathrooms: 4 } }), wrong) as Blocked)).toBe(true);
  });
});

describe('R1: a room\'s size by a word, along its reported range; the rooms share the area', () => {
  const FT = 0.3048;
  // A 1BHK of 600 sq ft, as in docs/ROOM-PICKER-PLAN.md: the living room Spacious (the top of 120–180, so 180) and the
  // bedroom Above medium (100 + three quarters of 40, so 130); the kitchen (65) and the bathroom (40) Medium, the middle
  // of 50–80 and 30–50. The rooms share 85% of 600 = 510 sq ft in proportion to 180 : 130 : 65 : 40 (415): living
  // 91,800 / 415 = 221.2048, bedroom 66,300 / 415 = 159.7590, kitchen 33,150 / 415 = 79.8795, bathroom 20,400 / 415 =
  // 49.1566 sq ft; the passage 10% = 60, the balcony its own 40. Shares of the carpet area: 153 / 415 = 36.87%, 110.5 /
  // 415 = 26.63%, 55.25 / 415 = 13.31%, 34 / 415 = 8.19%, the passage 10% and the inside walls 5%: 100% in all.
  const one = (x: Partial<ArchitectInput> = {}): ArchitectInput => flat({ kind: 'interiors', bhk: '1', area: 600, ...x });
  const picked = { living: 'spacious', 'bedroom-1': 'above' } as const;
  it('the plan\'s example, by hand: each room\'s size and its share of the carpet area', () => {
    const e = architect(one({ roomWords: picked })) as ArchitectEstimate;
    expect(e.rooms.map((r) => [r.id, r.word, (r.sqm / SQ).toFixed(4)])).toEqual([
      ['living', 'spacious', '221.2048'], ['bedroom-1', 'above', '159.7590'], ['kitchen', 'medium', '79.8795'], ['bath-1', 'medium', '49.1566'],
      ['passage', null, '60.0000'], ['balcony', null, '40.0000'],
    ]);
    expect(e.shares.map((x) => [x.id, (x.share * 100).toFixed(2)])).toEqual([
      ['living', '36.87'], ['bedroom-1', '26.63'], ['kitchen', '13.31'], ['bath-1', '8.19'], ['passage', '10.00'], ['walls', '5.00'],
    ]);
    expect(e.shares.reduce((t, x) => t + x.share, 0)).toBeCloseTo(1, 12);
    expect(e.assumptions.find((a) => a.what === 'Rooms')?.shown).toBe('In sq ft: Living and dining 221, Spacious; Bedroom 160, Above medium; Kitchen 80; Bathroom 49; Passage and foyer 60; Balcony 40');
    expect(e.assumptions.find((a) => a.what === 'Rooms')?.why).toMatch(/Compact at the bottom, Medium in the middle \(the plan's own\), Above medium three quarters of the way up, Spacious at the top/);
  });
  it('the knock-on in What changed, worked twice: Spacious takes 375 to 405, so the others are 375 / 405 of their size, 7.41% smaller; Above medium on the bedroom then takes 405 to 415, 2.41% smaller', () => {
    const spacious = changeOf(one(), one({ roomWords: { living: 'spacious' } })) as Change;
    expect(spacious.others).toBeCloseTo(-2 / 27, 12);
    const then = changeOf(one({ roomWords: { living: 'spacious' } }), one({ roomWords: picked })) as Change;
    expect(then.others).toBeCloseTo(-2 / 83, 12);
    expect((changeOf(one({ roomWords: picked }), one()) as Change).others).toBeCloseTo(415 / 375 - 1, 12);
    // No knock-on where no other room moved: a slider, a size typed (E3), or a new carpet area, which moves every room.
    expect((changeOf(one(), one({ sliders: { flooring: 4 } })) as Change).others).toBeUndefined();
    expect((changeOf(one(), one({ rooms: { living: { l: 16 * FT, b: 14 * FT } } })) as Change).others).toBeUndefined();
    expect((changeOf(one(), one({ area: 700 })) as Change).others).toBeUndefined();
  });
  it('a size typed keeps E3\'s rule: it moves no other room, words or not; a word on another room moves only the rooms planned, by 600 / 620 in a 2BHK', () => {
    const word = run({ roomWords: { living: 'spacious' } }), typed = run({ roomWords: { living: 'spacious' }, rooms: { living: { l: 16 * FT, b: 20 * FT } } });
    expect(typed.rooms.filter((r) => r.id !== 'living').map((r) => r.sqm)).toEqual(word.rooms.filter((r) => r.id !== 'living').map((r) => r.sqm));
    // The kitchen typed, then the living room Spacious (220 of 180–220): 200 + 145 + 120 + 70 + 32.5 + 32.5 = 600 becomes
    // 620, so each planned room is 600 / 620 of its size (3.23% smaller) and the living room 850 × 220 / 620 = 301.6129 sq ft.
    const kitchen = { kitchen: { l: 10 * FT, b: 8 * FT } };
    const c = changeOf(flat({ rooms: kitchen }), flat({ rooms: kitchen, roomWords: { living: 'spacious' } })) as Change;
    expect(c.others).toBeCloseTo(600 / 620 - 1, 12);
    const after = run({ rooms: kitchen, roomWords: { living: 'spacious' } });
    expect([(after.rooms[0].sqm / SQ).toFixed(4), (after.rooms.find((r) => r.id === 'kitchen')!.sqm / SQ).toFixed(4)]).toEqual(['301.6129', '80.0000']);
  });
  it('a room squeezed below the Code\'s minimum is flagged, never changed: a 1BHK of 450 sq ft with the bedroom Compact and the rest Spacious gives the bedroom 382.5 × 100 / 410 = 93.29 sq ft, 8.67 sq m, under 9.5', () => {
    const e = architect(one({ area: 450, roomWords: { living: 'spacious', 'bedroom-1': 'compact', kitchen: 'spacious', 'bath-1': 'spacious' } })) as ArchitectEstimate;
    expect((e.rooms[1].sqm / SQ).toFixed(2)).toBe('93.29');
    expect(e.below).toEqual({ 'bedroom-1': 9.5 });
    expect(e.flags.map((f) => f.text)).toContain('Bedroom works out at 8.67 sq m with the sizes picked, below the Code\'s 9.5 sq m: make it larger, or another room smaller.');
    expect((architect(one({ area: 450 })) as ArchitectEstimate).below).toEqual({});
  });
  it('each kind of room\'s range is in the rules with its source, Medium its middle; a word must be one of the four', () => {
    for (const bhk of ['1RK', '1', '2', '3', '4', '5'] as Bhk[]) {
      const p = planRooms(bhk, 100);
      expect(p.filter((r) => r.word !== null).every((r) => r.word === 'medium'), bhk).toBe(true);
    }
    expect(architectNeeds(flat({ roomWords: { living: 'huge' as 'spacious' } }))).toEqual(['A room\'s size: Compact, Medium, Above medium or Spacious']);
    // A word for a room the flat does not have, or for the passage, changes nothing.
    expect(run({ roomWords: { 'bedroom-3': 'spacious', passage: 'compact' } }).total).toBe(run().total);
  });
  it('the shares are worked twice: a second computation that disagrees on one shows nothing; the words stay in Compare\'s package', () => {
    const wrong = (input: ArchitectInput) => { const c = architectCheck(input); c.shares.set('kitchen', (c.shares.get('kitchen') ?? 0) + 1e-6); return c; };
    expect((architect(flat(), wrong) as Blocked).blocked).toMatch(/share of Kitchen/);
    const words = { roomWords: { living: 'spacious', kitchen: 'compact' } } as const;
    expect((levelRuns(flat(words)) as LevelRuns).totals[1]).toBe(run(words).total);
  });
  it('words set at random never block, and the planned rooms with the passage and the walls fill the carpet area', () => {
    let seed = 11;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const words = ['compact', 'medium', 'above', 'spacious'] as const, areas: Record<Bhk, number> = { '1RK': 350, '1': 520, '2': 850, '3': 1150, '4': 1600, '5': 2200 };
    for (let n = 0; n < 24; n++) {
      const bhk = (['1RK', '1', '2', '3', '4', '5'] as Bhk[])[n % 6], ids = planRooms(bhk, 100).filter((r) => r.word !== null).map((r) => r.id);
      const roomWords = Object.fromEntries(ids.filter(() => rnd() > 0.4).map((id) => [id, words[Math.floor(rnd() * 4)]]));
      const e = architect(flat({ bhk, area: areas[bhk], roomWords, kind: n % 3 ? 'renovate' : 'interiors', level: (1 + (n % 5)) as Level }));
      expect('total' in e, JSON.stringify(e).slice(0, 200)).toBe(true);
      expect((e as ArchitectEstimate).shares.reduce((t, x) => t + x.share, 0)).toBeCloseTo(1, 12);
    }
  });
});

describe('R2: rooms by buttons; bathrooms added, taken out or attached to a bedroom, and the balcony taken out', () => {
  // The owner's example ("one living room, one master bedroom with attached bathroom, one kitchen"): a 1BHK of 600 sq ft
  // renovated at Standard in Pune, the living room Spacious and the bedroom Above medium as in R1, the bathroom attached to
  // the bedroom and the balcony taken out. The balcony is outside the area the rooms share, so the rooms keep R1's sizes:
  // living 221.2048, bedroom 159.7590, kitchen 79.8795, bathroom 49.1566 and the passage 60 sq ft. The bedroom, 14.84210 sq m
  // at 1.2 to 1, is 4.22025 × 3.51688 m, 15.47425 m round; its skirting runs round it less its own 0.9 m door and now the
  // bathroom's 0.75 m door: (15.47425 − 1.65) × 0.1 = 1.38243 sq m, with the floor 16.22453 sq m = 174.64 sq ft (175.45 with
  // the bathroom common). The passage, 60 sq ft at 3 to 1, 10.90486 m round, no longer loses the bathroom's door from its
  // skirting: 69.69 sq ft against 68.89.
  const home = (x: Partial<ArchitectInput> = {}) => flat({ bhk: '1', area: 600, roomWords: { living: 'spacious', 'bedroom-1': 'above' }, ...x });
  it('the owner\'s example by hand: the rooms keep R1\'s sizes, the bathroom opens into the bedroom, and the skirting follows its door', () => {
    const e = architect(home({ baths: ['bedroom-1'], balcony: false })) as ArchitectEstimate, common = architect(home({ balcony: false })) as ArchitectEstimate;
    expect(e.rooms.map((r) => [r.id, r.name, r.of, (r.sqm / SQ).toFixed(4)])).toEqual([
      ['living', 'Living and dining', null, '221.2048'], ['bedroom-1', 'Bedroom', null, '159.7590'], ['kitchen', 'Kitchen', null, '79.8795'],
      ['bath-1', 'Bathroom (attached)', 'bedroom-1', '49.1566'], ['passage', 'Passage and foyer', null, '60.0000'],
    ]);
    expect(e.openings.find((o) => o.id === 'bath-1:bath')?.other).toBe('bedroom-1');
    expect(e.openings.some((o) => o.type === 'balcony') || e.lines.some((l) => l.room === 'balcony')).toBe(false);
    const sk = (x: ArchitectEstimate, room: string) => line(x, `${room}:floor:floor-skirting`)?.qty;
    expect([sk(e, 'bedroom-1'), sk(common, 'bedroom-1'), sk(e, 'passage'), sk(common, 'passage')]).toEqual([174.64, 175.45, 69.69, 68.89]);
    expect(e.assumptions.find((a) => a.what === 'Rooms')?.shown).toBe('In sq ft: Living and dining 221, Spacious; Bedroom 160, Above medium; Kitchen 80; Bathroom (attached) 49; Passage and foyer 60; no balcony, taken out');
    expect([e.assumptions.find((a) => a.what === 'Bathrooms')?.shown, common.assumptions.find((a) => a.what === 'Bathrooms')?.shown]).toEqual(['1, as you chose', '1']);
  });
  it('a bathroom added takes its share from the others: a 1BHK of 600 sq ft at Medium, 150 + 120 + 65 + 40 + 40 = 415, each bathroom 510 × 40 / 415 = 49.1566 sq ft and the others 375 / 415 of their size; one taken out of a 2BHK leaves 567.5, the others 600 / 567.5', () => {
    const plain = flat({ bhk: '1', area: 600 });
    const e = architect({ ...plain, baths: [null, null] }) as ArchitectEstimate;
    expect(e.rooms.filter((r) => r.kind === 'bath').map((r) => [r.id, r.name, (r.sqm / SQ).toFixed(4)])).toEqual([['bath-1', 'Bathroom 1', '49.1566'], ['bath-2', 'Bathroom 2', '49.1566']]);
    expect((changeOf(plain, { ...plain, baths: [null, null] }) as Change).others).toBeCloseTo(375 / 415 - 1, 12);
    expect((changeOf(flat(), flat({ baths: ['bedroom-1'] })) as Change).others).toBeCloseTo(600 / 567.5 - 1, 12);
    expect(run({ baths: ['bedroom-1'] }).rooms.find((r) => r.kind === 'bath')?.name).toBe('Bathroom (attached)');
  });
  it('the programme\'s own bathrooms given as the user\'s change nothing; a bathroom attached to another bedroom is named for it and opens into it', () => {
    const own = run({ baths: ['bedroom-1', null] }), plan = run();
    expect([own.total, own.rooms.map((r) => r.name)]).toEqual([plan.total, plan.rooms.map((r) => r.name)]);
    const e = run({ baths: [null, 'bedroom-2', 'bedroom-1'] });
    expect(e.rooms.filter((r) => r.kind === 'bath').map((r) => r.name)).toEqual(['Bathroom 1', 'Bathroom 2 (attached to Bedroom 2)', 'Bathroom 3 (attached)']);
    expect(e.openings.filter((o) => o.type === 'bath').map((o) => o.other)).toEqual(['passage', 'bedroom-2', 'bedroom-1']);
  });
  it('the balcony taken out: its lines and the living room\'s door to it go, and the rooms keep their sizes, the balcony being outside the area they share', () => {
    const out = run({ balcony: false }), plan = run(), kept = plan.rooms.filter((r) => r.id !== 'balcony');
    expect([out.rooms.map((r) => r.id), out.rooms.map((r) => r.sqm)]).toEqual([kept.map((r) => r.id), kept.map((r) => r.sqm)]);
    expect([out.lines.some((l) => l.room === 'balcony'), out.openings.some((o) => o.type === 'balcony'), out.total < plan.total]).toEqual([false, false, true]);
    expect((changeOf(flat(), flat({ balcony: false })) as Change).others).toBeUndefined();
  });
  it('the bathrooms must be ones the home can take', () => {
    const need = 'Bathrooms from 1 to 8, each common or attached to one of the home\'s bedrooms, one to a bedroom';
    for (const baths of [[], ['bedroom-3'], ['bedroom-1', 'bedroom-1'], Array(9).fill(null), ['bedroom-01']] as (string | null)[][])
      expect(architectNeeds(flat({ baths })), JSON.stringify(baths)).toEqual([need]);
    expect(architectNeeds(flat({ baths: ['bedroom-2', 'bedroom-1', null, null, null, null, null, null] }))).toEqual([]);
  });
  it('bathrooms, balconies and words set at random never block, and the rooms still fill the carpet area', () => {
    let seed = 13;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const areas: Record<Bhk, number> = { '1RK': 350, '1': 520, '2': 850, '3': 1150, '4': 1600, '5': 2200 };
    for (let n = 0; n < 24; n++) {
      const bhk = (['1RK', '1', '2', '3', '4', '5'] as Bhk[])[n % 6], beds = planRooms(bhk, 100).filter((r) => r.kind === 'bedroom').map((r) => r.id);
      const free = [...beds], baths = Array.from({ length: 1 + Math.floor(rnd() * 5) }, () => (free.length && rnd() > 0.5 ? (free.splice(Math.floor(rnd() * free.length), 1)[0] as string) : null));
      const e = architect(flat({ bhk, area: areas[bhk], baths, balcony: rnd() > 0.5, roomWords: { kitchen: 'spacious', 'bath-1': 'compact' }, kind: n % 3 ? 'renovate' : 'interiors' }));
      expect('total' in e, `${bhk} ${JSON.stringify(baths)}: ${JSON.stringify(e).slice(0, 160)}`).toBe(true);
      expect((e as ArchitectEstimate).shares.reduce((t, x) => t + x.share, 0)).toBeCloseTo(1, 12);
    }
  });
});

describe('R2b: a pooja room, a study, a utility and a store room added; each takes its share of the area', () => {
  // A 1BHK of 600 sq ft renovated at Standard in Pune, every room at Medium, with all four added. The four are at the middle
  // of their reported ranges: pooja room 40, study (96.88 + 118.4) / 2 = 107.64, utility 42 and store room 32 sq ft; with the
  // programme's 150 + 120 + 65 + 40 = 375 they make 596.64, and the 510 sq ft left after the passage and the walls is shared
  // in that proportion: the living room 510 × 150 / 596.64 = 128.2180, the study 510 × 107.64 / 596.64 = 92.0093 sq ft
  // (8.5479 sq m, below the Code's 9.5). The pooja room, 34.1915 sq ft = 3.17648 sq m at 1.2 to 1, is 1.95238 × 1.62698 m;
  // its back wall in stone 1.95238 × 2.9 = 5.66190 sq m = 60.94 sq ft, at Standard Indian white marble 140 × 1.1 + 200 ×
  // 0.915427 = ₹337.09; its paint the walls 7.15873 × 2.9 less the 1.89 sq m door and the stone, and the ceiling: 176.37
  // sq ft. Its door at Standard a veneered door 12,000 + hardware 4,750 = 16,750 with GST 18% = 19,765, fitted at 1,900 ×
  // 0.915427: ₹21,504.31. The utility's tap 2,042.5 + 480 × 0.9154271 = 2,481.905: ₹2,481.91.
  const four = (x: Partial<ArchitectInput> = {}) => flat({ bhk: '1', area: 600, extras: ['pooja', 'study', 'utility', 'store'], ...x });
  it('by hand: the rooms share the area, the study is flagged below the Code\'s minimum, and the pooja room has its stone, paint and door', () => {
    const e = architect(four()) as ArchitectEstimate;
    expect(e.rooms.map((r) => [r.id, r.name, (r.sqm / SQ).toFixed(4)])).toEqual([
      ['living', 'Living and dining', '128.2180'], ['bedroom-1', 'Bedroom', '102.5744'], ['kitchen', 'Kitchen', '55.5611'], ['bath-1', 'Bathroom', '34.1915'],
      ['pooja', 'Pooja room', '34.1915'], ['study', 'Study', '92.0093'], ['utility', 'Utility', '35.9010'], ['store', 'Store room', '27.3532'],
      ['passage', 'Passage and foyer', '60.0000'], ['balcony', 'Balcony', expect.any(String)],
    ]);
    expect(e.flags.some((f) => f.text === 'Study works out at 8.55 sq m, below the Code\'s 9.5 sq m: is the carpet area right for 1 BHK?')).toBe(true);
    expect(line(e, 'pooja:cladding:cladding')).toMatchObject({ qty: 60.94, rate: 337.09, amount: 20542.26, section: 'walls' });
    expect(line(e, 'pooja:paint:paint')?.qty).toBe(176.37);
    expect(line(e, 'pooja:pooja-door:door')).toMatchObject({ qty: 1, rate: 21504.31 });
    expect(line(e, 'utility:utility-tap:one')).toMatchObject({ qty: 1, rate: 2481.91 });
    expect(e.assumptions.find((a) => a.what === 'Rooms')?.shown).toContain('Pooja room 34; Study 92; Utility 36; Store room 27');
  });
  it('the utility takes the washing machine\'s water and drain from the kitchen: kitchen 3 − 1 = 2 and 2 − 1 = 1, the utility 1 and 2', () => {
    const e = architect(four()) as ArchitectEstimate, plain = run({ bhk: '1', area: 600 });
    const pts = (x: ArchitectEstimate, room: string) => [line(x, `${room}:supply-point:supply-points`)?.qty, line(x, `${room}:drain-point:drain-points`)?.qty];
    expect([pts(e, 'kitchen'), pts(e, 'utility'), pts(plain, 'kitchen')]).toEqual([[2, 1], [1, 2], [3, 2]]);
    expect(line(e, 'kitchen:drain-point:drain-points')?.how).toBe('1 drainage point, the washing machine\'s in the utility');
  });
  it('the doors: the pooja room\'s from the living room, the study\'s and the store room\'s from the passage, the utility open to the kitchen; the study has its window', () => {
    const o = (architect(four()) as ArchitectEstimate).openings;
    expect(['pooja', 'study', 'utility', 'store'].map((k) => o.filter((x) => x.room === k && x.type === k).map((x) => [x.other, x.w]))).toEqual([[['living', 0.9]], [['passage', 0.9]], [['kitchen', 0.75]], [['passage', 0.75]]]);
    expect(o.some((x) => x.room === 'study' && x.type === 'window')).toBe(true);
  });
  it('fitted in the interiors: a study\'s desk unit 1.2192 × 0.762 m of front = 10.00 sq ft, and the store room\'s rack', () => {
    const e = architect(four({ kind: 'interiors', level: 1 })) as ArchitectEstimate;
    expect([line(e, 'study:carpentry:unit:desk')?.qty, line(e, 'store:shelves:one')?.rate]).toEqual([10, 2850]);
  });
  it('an added room takes its share from the others: the pooja room alone, 375 + 40 = 415, the others 375 / 415 of their size; the order given changes nothing', () => {
    const plain = flat({ bhk: '1', area: 600 });
    expect((changeOf(plain, { ...plain, extras: ['pooja'] }) as Change).others).toBeCloseTo(375 / 415 - 1, 12);
    const a = run({ extras: ['store', 'study'] }), b = run({ extras: ['study', 'store'] });
    expect([a.rooms.map((r) => r.id), a.total]).toEqual([b.rooms.map((r) => r.id), b.total]);
    expect(planRooms('1', 600 * SQ, {}, { extras: ['study'] }).find((r) => r.id === 'study')?.sqm).toBeCloseTo(510 * 107.64 / 482.64 * SQ, 9);
  });
  it('a size typed for an added room keeps E3\'s rule: it replaces the planned one and moves no other room', () => {
    const e = architect(four({ rooms: { study: { l: 3.5, b: 3 } } })) as ArchitectEstimate, plan = architect(four()) as ArchitectEstimate;
    expect(e.rooms.find((r) => r.id === 'study')?.sqm).toBeCloseTo(10.5, 9);
    expect(e.rooms.filter((r) => r.id !== 'study').map((r) => r.sqm)).toEqual(plan.rooms.filter((r) => r.id !== 'study').map((r) => r.sqm));
  });
  it('the second computation agrees line by line, with every room added, at each level and kind', () => {
    for (const kind of ['interiors', 'renovate', 'build', 'extend'] as const) for (const level of [1, 3, 5] as Level[]) {
      const input = four({ kind, level, ...(kind === 'build' ? { floors: 2, area: 2000, bhk: '3' as Bhk, property: 'house' as const } : kind === 'extend' ? { floors: 1, area: 1100, property: undefined } : {}) });
      const e = architect(input) as ArchitectEstimate, c = architectCheck(input);
      expect(e.lines.length, `${kind} ${level}`).toBeGreaterThan(0);
      for (const l of e.lines.filter((x) => ['pooja', 'study', 'utility', 'store', 'kitchen'].includes(x.room ?? ''))) expect(c.lines.get(l.key)?.qty, l.key).toBeCloseTo(l.qty, 2);
    }
  });
  it('each added room at most once, and only the four', () => {
    const need = ['The added rooms: pooja room, study, utility, store room, each at most once'];
    expect([architectNeeds(flat({ extras: ['pooja', 'pooja'] })), architectNeeds(flat({ extras: ['garage' as never] })), architectNeeds(flat({ extras: 'study' as never }))]).toEqual([need, need, need]);
  });
});

describe('V1: the flags that can change the decision, largest first', () => {
  const FT = 0.3048;
  const build = (x: Partial<ArchitectInput>) => architect({ kind: 'build', floors: 2, city: 'pune', area: 2000, bhk: '3', level: 1, ...x }) as ArchitectEstimate;
  const decides = (e: ArchitectEstimate) => e.flags.filter((f) => f.decides).map((f) => f.text);
  it('each flag is about some rupees of the estimate, and they come largest first', () => {
    for (const e of [run(), build({}), build({ level: 4 }), run({ kind: 'interiors' })]) {
      expect(e.flags.length).toBeGreaterThan(0);
      for (let i = 1; i < e.flags.length; i++) expect(e.flags[i - 1].n).toBeGreaterThanOrEqual(e.flags[i].n);
    }
  });
  it('a 2BHK flat of 1,000 sq ft as interiors: its area against the usual decides, the whole estimate; the furniture and soft furnishings are notes, each its section', () => {
    const e = run({ kind: 'interiors', level: 2 }), sec = (id: string) => e.sections.find((x) => x.id === id)?.amount;
    expect(e.flags.map((f) => [f.text.slice(0, 30), f.decides, f.n])).toEqual([
      ['A 2 BHK is usually 650–850 sq ', true, e.total], ['The furniture is a sofa and a ', false, sec('furniture')], ['The soft furnishings are curta', false, sec('furnishings')],
    ]);
  });
  it('the rates as reported are no longer a flag: the page says so by the total', () => {
    expect(run().flags.some((f) => f.text.startsWith('Rates are as reported'))).toBe(false);
  });
  it('a new house\'s standing notes never decide: the structure, the rooms, the compound, the rainwater pit, what is not in yet, its bedrooms\' usual area and the paint', () => {
    const e = build({});
    expect(decides(e)).toEqual([]);
    for (const start of ['The structure\'s materials', 'The rooms are planned floor by floor', 'The compound wall', 'Rainwater harvesting', 'Not in this estimate yet', 'A 3 BHK is usually', 'The walls and ceilings to paint'])
      expect(e.flags.find((f) => f.text.startsWith(start))?.decides, start).toBe(false);
  });
  it('the city\'s range decides outside it at Basic or Standard and below it at any level; above it at Premium and up it is a note', () => {
    // A G+0 of 900 sq ft, 2 BHK, comes to ₹3,160 a sq ft at Standard, above Pune's ₹1,550–2,040 (E2); a G+2 of 8,000 sq ft
    // at Basic to ₹1,482, below it; its rooms fill two floors, the third an open terrace that decides (D-UX-396).
    const small = build({ floors: 1, area: 900, bhk: '2', level: 2 }), big = build({ floors: 3, area: 8000, bhk: '4', level: 1 }), prem = build({ floors: 1, area: 900, bhk: '2', level: 3 });
    expect(decides(small)).toEqual([`This estimate comes to ₹${inr(Math.round(small.perSqft))} a sq ft of built-up area; houses in Pune built to a standard finish cost ₹1,550–2,040 a sq ft at prevailing prices.`]);
    expect(small.perSqft > 2040 && big.perSqft < 1550 && prem.perSqft > 2040).toBe(true);
    expect(decides(big)).toEqual([`This estimate comes to ₹${inr(Math.round(big.perSqft))} a sq ft of built-up area; houses in Pune built to a standard finish cost ₹1,550–2,040 a sq ft at prevailing prices.`, 'No room is on the second floor: its 2032 sq ft is priced as an open terrace (waterproofing, anti-skid tiles, a drain and a light), with a door from its passage. Add a room, or build fewer floors.']);
    expect(decides(prem)).toEqual([]);
    expect(prem.flags.find((f) => f.text.startsWith('At Premium this estimate comes to'))?.decides).toBe(false);
  });
  it('what your own figures raise decides: a plot smaller than the house, risers above the Code, sizes that do not add up, a place with no city figure, an item with no rate', () => {
    expect(build({ plot: { l: 10, b: 8 } }).flags.find((f) => f.text.startsWith('Your plot'))?.decides).toBe(true);
    expect(build({ heightM: 3.5 }).flags.find((f) => f.text.startsWith('The stairs\' risers'))?.decides).toBe(true);
    expect(run({ rooms: { living: { l: 16 * FT, b: 20 * FT } } }).flags.find((f) => f.text.startsWith('With your sizes'))?.decides).toBe(true);
    expect(run({ city: 'other' }).flags.find((f) => f.text.startsWith('No city figure'))?.decides).toBe(true);
    const none = unpriced('fl-encaustic', () => run({ items: { 'living:floor:floor-skirting': 'fl-encaustic' } })).flags.find((f) => f.text.includes('has no rate yet'));
    expect([none?.decides, none?.n]).toEqual([true, 0]);
  });
});

describe('L1: a level is a band of choices; its range runs from the cheapest priced choice at it in every line to the dearest', () => {
  const key = 'living:floor:floor-skirting', r2 = (x: number) => Math.round(x * 100 + 1e-6) / 100;
  it('the living room floor at Basic in Pune, by hand: five choices on 303.03 sq ft. Sheet vinyl, 110 × 0.915427 = ₹100.70 a sq ft, ₹30,515.12; ceramic, 60 + 10% + 45.50 × 0.915427 = 107.65; the level\'s tile, 62.50 + 12% + 41.65 = 111.65, ₹33,833.30; Kota stone, 125 × 0.915427 = 114.43; glazed vitrified 600 mm, 57.50 + 12% + 18% GST on the tile + 41.65 = 117.64, ₹35,648.45', () => {
    const basic = (choicesFor(flat({ level: 1 }), key) as Choices).levels[0];
    expect(basic[0].id).toBe('fl-vit-dc-600');
    expect(Object.fromEntries(basic.map((x) => [x.id, x.rate]))).toEqual({ 'fl-vit-dc-600': 111.65, 'fl-ceramic': 107.65, 'fl-gvt-600': 117.64, 'fl-kota': 114.43, 'fl-vinyl-sheet': 100.7 });
    expect(line(run({ level: 1 }), key)?.amount).toBe(33833.3);
    const amounts = basic.map((x) => r2(303.03 * (x.rate as number))).sort((a, b) => a - b);
    expect([amounts[0], amounts[4]]).toEqual([30515.12, 35648.45]);
  });
  it('the range is the package at the chosen level with the cheapest priced choice at each line\'s level in every line, and with the dearest, as the drawer offers them; the total between', () => {
    const cases: ArchitectInput[] = [
      flat({ level: 1 }), flat({ kind: 'interiors' }), flat({ kind: 'interiors', level: 4, sections: { furniture: true, furnishings: true } }),
      { kind: 'build', floors: 2, city: 'pune', area: 2000, bhk: '3', level: 4 },
    ];
    for (const input of cases) {
      const runs = levelRuns(input) as LevelRuns, e = architect(input) as ArchitectEstimate;
      let low = 0, high = 0, lines = 0;
      for (const l of e.lines) {
        const at = (choicesFor(input, l.key) as Choices).levels[l.at - 1].filter((x) => x.rate !== null);
        // A choice priced by the pair of the line's unit (a metre for a running foot) takes the quantity in its own unit: 1 ft = 0.3048 m.
        const inUnit = (u: string) => (u === l.unit ? l.qty : l.unit === 'rft' && u === 'm' ? l.qty * 0.3048 : l.unit === 'sqft' && u === 'sqm' ? l.qty * 0.3048 ** 2 : NaN);
        for (const x of at) expect(inUnit(x.unit), `${x.id} in ${x.unit} on a line in ${l.unit}`).not.toBeNaN();
        const amounts = at.map((x) => r2(r2(inUnit(x.unit)) * (x.rate as number)));
        low += Math.min(...amounts); high += Math.max(...amounts); lines += amounts.length > 1 ? 1 : 0;
      }
      expect([runs.range.of, runs.range.lines], input.kind).toEqual([e.lines.length, lines]);
      expect(runs.range.low).toBeCloseTo(low, 1);
      expect(runs.range.high).toBeCloseTo(high, 1);
      expect(runs.range.low <= e.total && e.total <= runs.range.high).toBe(true);
    }
  });
  it('an item of your own counts at that item, so its line no longer offers a choice; both computations alike', () => {
    const base = architect(flat(), architectCheck, true) as ArchitectEstimate, own = architect(flat({ items: { [key]: 'fl-kota' } }), architectCheck, true) as ArchitectEstimate;
    expect(own.range?.lines).toBe((base.range?.lines ?? 0) - 1);
    expect((own.range?.low ?? Infinity) <= own.total && own.total <= (own.range?.high ?? -Infinity)).toBe(true);
    expect(architect(flat()) as ArchitectEstimate).not.toHaveProperty('range');
  });
  it('shows nothing when the second computation disagrees on the range or on how many items offer a choice', () => {
    const wrong = (input: ArchitectInput, banded?: boolean) => { const c = architectCheck(input, banded); if (c.range) c.range.high += 100; return c; };
    expect((levelRuns(flat(), wrong) as Blocked).blocked).toMatch(/do not agree on the range by the choices at the level/);
    const fewer = (input: ArchitectInput, banded?: boolean) => { const c = architectCheck(input, banded); if (c.range) c.range.lines -= 1; return c; };
    expect((levelRuns(flat(), fewer) as Blocked).blocked).toMatch(/do not agree on the items that offer a choice/);
  });
  it('random flats and houses at every level and city: never blocked, and the package\'s total between the two ends', () => {
    let seed = 11;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const cities = ['mumbai', 'pune', 'delhi', 'bengaluru', 'chennai', 'hyderabad', 'other'], bhks: Bhk[] = ['1RK', '1', '2', '3', '4', '5'];
    for (let n = 0; n < 24; n++) {
      const level = (1 + (n % 5)) as Level, city = cities[n % 7];
      const input: ArchitectInput = n % 3 === 2
        ? { kind: n % 6 === 5 ? 'extend' : 'build', floors: 1 + (n % 2), city, area: 1500 + 900 * (n % 3) + rnd() * 1500, bhk: (['2', '3', '4'] as Bhk[])[n % 3], level }
        : flat({ kind: n % 2 ? 'renovate' : 'interiors', bhk: bhks[n % 6], area: [350, 520, 850, 1150, 1600, 2200][n % 6] * (0.9 + rnd() * 0.3), city, level });
      const runs = levelRuns(input) as LevelRuns;
      expect('totals' in runs, JSON.stringify(runs).slice(0, 200)).toBe(true);
      const t = runs.totals[level - 1];
      expect(runs.range.low <= t + 1e-6 && t <= runs.range.high + 1e-6, JSON.stringify(input)).toBe(true);
    }
  });
});

describe('a flat\'s area against the usual for its bedrooms, with 10% slack (UX9, review finding 14)', () => {
  // A 2 BHK is usually 650–850 sq ft of carpet area; 10% slack, by hand: 650 × 0.9 = 585 and 850 × 1.1 = 935.
  const said = (area: number) => run({ area }).flags.some((f) => f.text.startsWith('A 2 BHK is usually'));
  it('a few sq ft off says nothing; past the slack it is a flag', () => {
    expect([859, 935, 585, 590].map(said)).toEqual([false, false, false, false]);
    expect([936, 584, 1000].map(said)).toEqual([true, true, true]);
  });
});

describe('D-UX-396: a house is planned floor by floor; its balcony at the door is a sit-out; a floor with no room is an open terrace', () => {
  const build = (x: Partial<ArchitectInput> = {}) => architect({ kind: 'build', floors: 2, city: 'pune', area: 2000, bhk: '3', level: 1, ...x }) as ArchitectEstimate;
  const on = (x: ArchitectEstimate, f: number) => x.rooms.filter((r) => r.floor === f);
  const inside = (x: ArchitectEstimate, f: number) => on(x, f).filter((r) => r.kind !== 'passage' && r.kind !== 'balcony');
  const sum = (rs: { sqm: number }[]) => rs.reduce((a, r) => a + r.sqm, 0);
  const e = build();
  it('G+1, 3 BHK: the shared rooms on the ground floor, the bedrooms on the first, each named once and numbered by floor', () => {
    expect(on(e, 0).map((r) => r.name)).toEqual(['Living and dining', 'Kitchen', 'Bathroom 1', 'Passage and foyer', 'Sit-out']);
    expect(on(e, 1).map((r) => r.name)).toEqual(['Main bedroom', 'Bedroom 2', 'Bedroom 3', 'Bathroom 2 (attached)', 'Bathroom 3', 'Passage (first floor)']);
  });
  it('each floor\'s rooms share its 85% of the floor\'s carpet area by their Medium sizes: below 500 + 150 + 70 = 720 sq ft, above 215 + 175 + 175 + 70 + 70 = 705', () => {
    const c = e.carpetSqm / 2, by = (id: string) => e.rooms.find((r) => r.id === id)?.sqm as number;
    expect(sum(inside(e, 0))).toBeCloseTo(c * 0.85, 9);
    expect(sum(inside(e, 1))).toBeCloseTo(c * 0.85, 9);
    expect(by('living')).toBeCloseTo((c * 0.85 * 500) / 720, 9);
    expect(by('bedroom-1')).toBeCloseTo((c * 0.85 * 215) / 705, 9);
    expect(by('passage')).toBeCloseTo(c * 0.1, 9);
    expect(by('passage-1')).toBeCloseTo(c * 0.1, 9);
    expect(e.roomsSqm).toBeCloseTo(e.carpetSqm * 0.95, 9);
  });
  it('the balcony of a new house is the sit-out at the front door: the main door opens onto it and the living room has no balcony door; a flat\'s balcony is off its living room', () => {
    const sit = e.rooms.find((r) => r.id === 'balcony');
    expect([sit?.name, sit?.floor, Math.round((sit?.sqm as number) / SQ)]).toEqual(['Sit-out', 0, 115]);
    expect(e.openings.find((o) => o.type === 'main')).toMatchObject({ room: 'passage', other: 'balcony' });
    expect(e.openings.some((o) => o.type === 'balcony' && o.room === 'living')).toBe(false);
    expect(e.flags.some((f) => f.text.startsWith('A ground floor has no balcony: the balcony is the sit-out at the front door'))).toBe(true);
    const flat = run();
    expect(flat.rooms.find((r) => r.id === 'balcony')?.name).toBe('Balcony');
    expect(flat.rooms.every((r) => r.floor === 0)).toBe(true);
    expect(flat.openings.find((o) => o.type === 'main')?.other).toBe(null);
    expect(flat.openings.some((o) => o.type === 'balcony' && o.room === 'living')).toBe(true);
  });
  it('a floor left with no room is an open terrace inside the carpet area, with a door from its passage, and a flag that decides', () => {
    const t = build({ floors: 3, area: 1500, bhk: '1' }), c = t.carpetSqm / 3;
    expect(on(t, 2).map((r) => [r.id, r.name, r.kind])).toEqual([['passage-2', 'Passage (second floor)', 'passage'], ['terrace-2', 'Open terrace (second floor)', 'balcony']]);
    expect(t.rooms.find((r) => r.id === 'terrace-2')?.sqm).toBeCloseTo(c * 0.85, 9);
    expect(t.openings.find((o) => o.other === 'terrace-2')).toMatchObject({ type: 'balcony', room: 'passage-2' });
    expect(t.roomsSqm).toBeCloseTo(t.carpetSqm * 0.95, 9);
    const flag = t.flags.find((f) => f.text.startsWith('No room is on the second floor'));
    expect(flag?.decides).toBe(true);
    expect(flag?.text).toContain(`its ${Math.round((c * 0.85) / SQ)} sq ft is priced as an open terrace`);
  });
  it('an extension of two floors: the shared rooms on the first new floor, its balcony off the living room; both computations agree', () => {
    const x = architect({ kind: 'extend', floors: 2, city: 'pune', area: 2000, bhk: '2', level: 1 }) as ArchitectEstimate;
    expect(on(x, 0).map((r) => r.name)).toEqual(['Living and dining', 'Kitchen', 'Passage and foyer', 'Balcony']);
    expect(on(x, 1).map((r) => r.name)).toEqual(['Main bedroom', 'Bedroom 2', 'Bathroom 1 (attached)', 'Bathroom 2', 'Passage (first floor)']);
    expect(x.flags.some((f) => f.text.includes('the shared rooms on the first new floor'))).toBe(true);
  });
});

describe('EST-G4: a new house of five floors (G+4), 3,500 sq ft built up, 4 BHK, Pune, Basic, by hand (model-worked)', () => {
  const input: ArchitectInput = { kind: 'build', floors: 5, city: 'pune', area: 3500, bhk: '4', level: 1 };
  const house = (x: Partial<ArchitectInput> = {}) => architect({ ...input, ...x }) as ArchitectEstimate;
  const e = house();
  it('the outline: 325.16064 sq m, five floors of 65.032128 sq m, 9.0161 × 7.2129 m; each floor loses its outer walls 0.46 × 16.2290 − 0.2116 = 7.2537, the stair 11.25 and the lift\'s well 1.9 × 1.7 = 3.23 sq m, so the carpet is 325.16064 − 5 × 21.7337 = 216.4920 sq m; the cabin covers the stair and the lift, 14.48 sq m', () => {
    const h = e.house!;
    expect([h.builtSqm.toFixed(5), h.footprint.toFixed(6), h.l.toFixed(4), h.b.toFixed(4), h.wall.toFixed(4), h.stair, h.lift.toFixed(2), h.cabin.toFixed(2), h.carpetSqm.toFixed(4)])
      .toEqual(['325.16064', '65.032128', '9.0161', '7.2129', '7.2537', 11.25, '3.23', '14.48', '216.4920']);
    expect(e.carpetSqm).toBeCloseTo(325.16064 - 5 * (7.2537354 + 11.25 + 3.23), 5);
  });
  it('one lift, at the middle of the prevailing range with GST at 18% added, never scaled by the city: Basic and Standard ₹14,00,000 × 1.18 = ₹16,52,000; Premium and above ₹32,50,000 × 1.18 = ₹38,35,000', () => {
    expect(line(e, 'flat:lift:one')).toMatchObject({ qty: 1, rate: 1652000, amount: 1652000, entry: 'lift-basic', section: 'lift' });
    expect(e.sections.find((s) => s.id === 'lift')).toMatchObject({ on: true, amount: 1652000, lines: 1 });
    expect([1, 2, 3, 4, 5].map((level) => line(house({ level: level as Level }), 'flat:lift:one')?.amount)).toEqual([1652000, 1652000, 3835000, 3835000, 3835000]);
    expect(line(house({ city: 'mumbai' }), 'flat:lift:one')?.amount).toBe(1652000);
    expect(line(house({ sliders: { lift: 3 } }), 'flat:lift:one')).toMatchObject({ entry: 'lift-premium', amount: 3835000 });
  });
  it('the steel at 5.25 kg a sq ft of the built-up area and the cabin: 339.64064 sq m = 3,655.86 sq ft × 5.25 = 19,193.27 kg; the same area on four floors keeps 3.5 kg: 336.41064 sq m = 3,621.09 sq ft × 3.5 = 12,673.83 kg', () => {
    expect(line(e, 'flat:steel:struct:steel')?.qty).toBe(19193.27);
    expect(line(house({ floors: 4 }), 'flat:steel:struct:steel')?.qty).toBe(12673.83);
    expect(e.assumptions.find((a) => a.what === 'Structure')?.brief).toBe('Rules of thumb; 5.25 kg of steel a sq ft');
  });
  it('the outside walls: 32.4580 m round × (5 × 3.05 + a 1 m parapet) = 527.4422, the parapet\'s inside 30.6180 × 1 and the cabin\'s outside (14 + 2 × 1.7) × 2.7 = 46.98: 605.0402 sq m = 6,512.60 sq ft; the stair well\'s walls 14 × (5 × 3.05 + 2.7) = 251.3 sq m = 2,704.97 sq ft', () => {
    expect(line(e, 'flat:exterior-paint:exterior-walls')?.qty).toBe(6512.6);
    expect(line(e, 'flat:paint:stair-walls')?.qty).toBe(2704.97);
  });
  it('the lift is counted only for a new house of five floors: none at four, none for floors added on a house', () => {
    const four = house({ floors: 4 }), added = architect({ kind: 'extend', floors: 2, city: 'pune', area: 2000, bhk: '2', level: 1 }) as ArchitectEstimate;
    for (const x of [four, added]) {
      expect(x.sections.some((s) => s.id === 'lift')).toBe(false);
      expect(x.lines.some((l) => l.section === 'lift')).toBe(false);
      expect(x.house?.lift).toBe(0);
      expect(x.assumptions.some((a) => a.what === 'Lift')).toBe(false);
      expect(x.flags.some((f) => /high-rise|lift/i.test(f.text))).toBe(false);
    }
  });
  it('says what it is: a high-rise by the model bye-laws, a flag that decides; the lift\'s price a prevailing one; switched off, its well is still kept and said', () => {
    const high = e.flags.find((f) => f.text.startsWith('A house of 5 floors is a high-rise by the Model Building Bye-Laws 2016'));
    expect(high?.decides).toBe(true);
    expect(high?.text).toContain('it prices no fire safety works');
    expect(e.flags.find((f) => f.text.startsWith('The lift is priced at prevailing prices'))?.decides).toBe(false);
    expect(e.assumptions.find((a) => a.what === 'Lift')?.brief).toBe('One, for 6 persons');
    const off = house({ sections: { lift: false } });
    expect(off.lines.some((l) => l.section === 'lift')).toBe(false);
    expect(off.total).toBeCloseTo(e.total - 1652000, 2);
    expect(off.house?.lift).toBeCloseTo(3.23, 9);
    expect(off.flags.find((f) => f.text.startsWith('The lift is switched off: its well is still kept on every floor'))?.decides).toBe(true);
    expect(JSON.stringify([e.flags, e.assumptions])).not.toMatch(/architect/i);
  });
  it('six floors are not built: the floors are asked again', () => {
    expect(architectNeeds({ ...input, floors: 6 })).toEqual(['Number of floors']);
    expect(architectNeeds(input)).toEqual([]);
  });
  it('the second computation draws the tall house its own way and agrees line by line, at every level', () => {
    for (const level of [1, 3, 5] as Level[]) {
      const x = house({ level }), c = architectCheck({ ...input, level });
      expect(Math.abs(c.total - x.total), `level ${level}`).toBeLessThan(0.01);
      for (const l of x.lines) expect(c.lines.get(l.key)?.qty, l.key).toBeCloseTo(l.qty, 2);
    }
  });
});
