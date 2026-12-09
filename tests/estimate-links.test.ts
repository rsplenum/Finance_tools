import { describe, expect, it } from 'vitest';
import { architect, type ArchitectEstimate, type ArchitectInput } from '../engine/architect';
import { followed, LINKS, maxCeiling, misfits, steelBand } from '../engine/estimate-links';
import { steelFor } from '../engine/architect-rules';

// Linked assumptions (UX-39.3). Every expected figure below is worked by hand from engine/data/architect.json
// (stair: 8 treads a flight, riserMax 0.19 m; slab 0.15 m; lift atM 15 m; steel bands 3–4 kg up to 2 floors, 3.5–6 from 3;
// rule steel 3.5 kg, 5.25 kg from 5 floors; shape aspect 1.25), never read back from the module under test.
const house = (x: Partial<ArchitectInput> = {}) => architect({ kind: 'build', floors: 2, city: 'pune', area: 2000, bhk: '3', level: 1, ...x }) as ArchitectEstimate;
const of = (x: Partial<ArchitectInput>) => { const input = { kind: 'build', floors: 2, city: 'pune', area: 2000, bhk: '3', level: 1, ...x } as ArchitectInput; return misfits(input, house(x)); };

describe('the links', () => {
  it('names what follows each answer', () => {
    expect(LINKS.floors).toEqual(['lift', 'steel', 'plot']);
    expect(LINKS.heightM).toEqual(['height', 'lift']);
  });

  it('gives the steel that fits so many floors, the rule inside it', () => {
    expect(steelBand(1)).toEqual({ low: 3, high: 4 });
    expect(steelBand(2)).toEqual({ low: 3, high: 4 });
    expect(steelBand(3)).toEqual({ low: 3.5, high: 6 });
    expect(steelBand(5)).toEqual({ low: 3.5, high: 6 });
    // The rule's own figure must sit in its band, or every default case would be flagged.
    for (const n of [1, 2, 3, 4, 5]) { const b = steelBand(n), r = steelFor(n); expect(r >= b.low && r <= b.high).toBe(true); }
  });

  it('keeps the risers within 190 mm up to a 3.27 m ceiling', () => {
    // 0.19 × 2 × (8 + 1) = 3.42 m floor to floor, less the 0.15 m slab.
    expect(maxCeiling()).toBe(3.27);
    // The engine's own check stays quiet at that ceiling and speaks just above it.
    const risers = (e: ArchitectEstimate) => e.flags.some((f) => f.text.includes('risers'));
    expect(risers(house({ heightM: 3.27 }))).toBe(false);
    expect(risers(house({ heightM: 3.3 }))).toBe(true);
  });
});

describe('misfits', () => {
  it('flags nothing where the assumptions are left to follow', () => {
    for (const floors of [1, 3, 5]) expect(of({ floors, area: 5000 })).toEqual([]);
  });

  it('flags typed steel that one floor fitted and three do not (Rahul\'s example)', () => {
    expect(of({ floors: 1, steel: 3.2 })).toEqual([]);
    const [s] = of({ floors: 3, steel: 3.2, area: 3000 });
    expect(s.field).toBe('steel');
    expect(s.fits).toEqual({ low: 3.5, high: 6, unit: 'kg a sq ft' });
    // The rule for 3 floors (3.5) fits the band, so it is the fix.
    expect(s.take).toEqual({ steel: 3.5 });
    expect(s.takeText).toBe('Take 3.5 kg');
  });

  it('takes the rule for five floors when typed steel is too high', () => {
    const [s] = of({ floors: 5, area: 5000, steel: 7 });
    expect(s.take).toEqual({ steel: 5.25 });
  });

  it('flags a lift turned off on a house as tall as the bye-laws ask one for', () => {
    // 5 × (2.9 + 0.15) = 15.25 m ≥ 15 m.
    const [l] = of({ floors: 5, area: 5000, lift: false });
    expect(l.field).toBe('lift');
    expect(l.why).toContain('15.25 m');
    expect(l.take).toEqual({ lift: true });
    // 4 × 3.05 = 12.2 m: no lift asked for.
    expect(of({ floors: 4, area: 4000, lift: false })).toEqual([]);
    // A taller ceiling raises it: 4 × (3.6 + 0.15) = 15 m, and the risers 3.75 / 18 = 208 mm.
    const f = of({ floors: 4, area: 4000, lift: false, heightM: 3.6 });
    expect(f.map((m) => m.field)).toEqual(['height', 'lift']);
    expect(f[0].why).toContain('208 mm');
    expect(f[0].take).toEqual({ heightM: 3.27 });
  });

  it('flags a ceiling below the Code\'s minimum', () => {
    const [h] = of({ heightM: 2.6 });
    expect(h.take).toEqual({ heightM: 2.75 });
    expect(h.fits).toEqual({ low: 2.75, high: 3.27, unit: 'm' });
  });

  it('flags an own plot the outline outgrew, with the floors that fit it', () => {
    // 200 sq m on 2 floors: 100 sq m a floor, 11.18 × 8.94 m (√(100 × 1.25), 100 ÷ 11.18), over a 10 × 10 m plot.
    // On 3 floors: 66.67 sq m, 9.13 × 7.30 m, which fits.
    const [p] = of({ area: 200, areaUnit: 'sqm', plot: { l: 10, b: 10 } });
    expect(p.field).toBe('plot');
    expect(p.why).toBe('Each floor is 11.18 × 8.94 m, more than the plot\'s 10 × 10 m; on 3 floors it fits.');
    expect(p.take).toEqual({ floors: 3 });
    expect(of({ area: 200, areaUnit: 'sqm', floors: 3, plot: { l: 10, b: 10 } })).toEqual([]);
  });

  it('offers the usual plot when no number of floors fits', () => {
    const [p] = of({ area: 600, areaUnit: 'sqm', floors: 5, plot: { l: 8, b: 8 } });
    expect(p.take).toEqual({ plot: undefined });
    expect(p.takeText).toBe('Take the usual plot');
  });
});

describe('followed', () => {
  it('says which assumptions moved when one floor became five', () => {
    const moved = followed(house({ floors: 1, area: 5000 }).assumptions, house({ floors: 5, area: 5000 }).assumptions);
    const names = moved.map((m) => m.what);
    expect(names).toContain('Lift');
    expect(names).toContain('Structure');
    expect(moved.find((m) => m.what === 'Lift')?.from).toBeUndefined();
  });
});
