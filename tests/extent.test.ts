import { describe, expect, it } from 'vitest';
import { architect, extentAt, extentRuns, extentSections, extentsOf, type ArchitectEstimate, type ArchitectInput } from '../engine/architect';
import type { WorkKind } from '../engine/architect';

// How much work, beside how good (ledger UX-26.2 and UX-27): each tier of a kind switches sections on, and the engine prices
// the estimate with them; after the four tiers, the parts people ask for alone (`just`). Second route: a new house's and an
// extension's sections add up on their own (no section's amount depends on another being on), so each tier's total is the
// sum of its sections' amounts in the run with every section on. In a flat some do: the demolition goes with the floors and
// the bathrooms being redone, and a bathroom's walls are painted above the old tiles unless they are retiled. There the
// second route is the parts: the building work and the furnishing and fittings, run apart, add up to the fourth tier.
const house: ArchitectInput = { kind: 'build', floors: 2, city: 'pune', area: 2000, bhk: '3', level: 2 };
const added: ArchitectInput = { kind: 'extend', floors: 1, city: 'pune', area: 1000, bhk: '2', level: 2 };
const flat: ArchitectInput = { kind: 'renovate', property: 'flat', city: 'pune', area: 850, bhk: '2', level: 2 };
const interiors: ArchitectInput = { kind: 'interiors', property: 'flat', city: 'pune', area: 1000, bhk: '2', level: 3 };
const est = (i: ArchitectInput) => architect(i) as ArchitectEstimate;
const allOn = (i: ArchitectInput) => est({ ...i, sections: Object.fromEntries(est(i).sections.map((s) => [s.id, true])) });
const runs = (i: ArchitectInput) => {
  const r = extentRuns(i);
  if (!('tiers' in r)) throw new Error('no tiers');
  return r;
};

describe('the tiers of how much work', () => {
  it('four tiers a kind, then the parts alone: fittings and the building work for all, five more inside a flat', () => {
    expect(runs(house).tiers.map((t) => t.id)).toEqual(['shell', 'services', 'finished', 'fitted', 'fittings', 'building']);
    expect(runs(added).tiers.map((t) => t.id)).toEqual(['shell', 'services', 'finished', 'fitted', 'fittings', 'building']);
    expect(runs(flat).tiers.map((t) => t.id)).toEqual(['refresh', 'wet', 'full', 'fitted', 'fittings', 'building', 'decoration', 'storage', 'appliances', 'kitchen', 'movein']);
    expect(runs(interiors).tiers.map((t) => t.id)).toEqual(['essentials', 'fitted', 'furnished', 'whole', 'fittings', 'building', 'decoration', 'storage', 'appliances', 'kitchen', 'movein']);
    for (const i of [house, added, flat, interiors]) expect(runs(i).tiers.map((t) => t.just)).toEqual(runs(i).tiers.map((_, k) => k >= 4));
  });
  it('a new house and an extension: each tier and part is the sum of its sections, worked with every section on', () => {
    for (const i of [house, added]) {
      const all = allOn(i), r = runs(i), rules = extentsOf(i.kind as WorkKind);
      r.tiers.forEach((t, k) => {
        const sum = all.sections.filter((s) => rules[k].on.includes(s.id)).reduce((a, s) => a + s.amount, 0);
        expect(t.total).toBeCloseTo(sum, 2);
      });
    }
  });
  it('the building work and the furnishing and fittings, run apart, add up to the fourth tier, for every kind', () => {
    for (const i of [house, added, flat, interiors]) {
      const t = Object.fromEntries(runs(i).tiers.map((x) => [x.id, x.total])), top = runs(i).tiers[3].total;
      expect(t.fittings + t.building).toBeCloseTo(top, 2);
    }
  });
  it('the third tier is the kind’s own list, so an estimate opens on it, at its own total; the four totals rise', () => {
    for (const i of [house, added, flat, interiors]) {
      const r = runs(i);
      expect(r.at).toBe(r.tiers[2].id);
      expect(r.tiers[2].total).toBe(est(i).total);
      // Each of the four takes in the one before it, so their totals rise; the parts alone stand apart.
      for (let k = 1; k < 4; k++) expect(r.tiers[k].total).toBeGreaterThan(r.tiers[k - 1].total);
      for (const t of r.tiers.slice(4)) expect(t.total).toBeLessThan(r.tiers[3].total);
    }
  });
  it('no two tiers or parts of a kind switch the same sections, so each reads back as itself', () => {
    for (const [i, floors] of [[house, 1], [house, 2], [house, 4], [added, 1], [flat, null], [interiors, null]] as const) {
      const kind = i.kind as WorkKind, sets = extentsOf(kind).map((t) => Object.entries(extentSections(kind, t, floors)).filter(([, v]) => v).map(([k]) => k).join(','));
      expect(new Set(sets).size).toBe(sets.length);
      for (const t of extentsOf(kind)) expect(extentAt({ ...i, ...(floors ? { floors } : {}), sections: extentSections(kind, t, floors) })).toBe(t.id);
    }
    expect(extentAt({ ...house, sections: { kitchen: false } })).toBeNull();
  });
  it('an extension takes a new house’s tiers, without the lift and the works round the plot', () => {
    const s = extentSections('extend', extentsOf('extend')[3], 1);
    expect(Object.keys(s)).not.toContain('outside');
    expect(Object.keys(s)).not.toContain('lift');
    expect(s.supply).toBe(true);
    expect(extentAt(added)).toBe('finished');
  });
  it('one part of a renovation is its own extent: no tiers', () => {
    expect(extentsOf('renovate', 'kitchen')).toEqual([]);
    expect(runs({ ...flat, part: 'kitchen' }).tiers).toEqual([]);
  });
});

describe('the items the tiers brought in (ledger UX-27.2)', () => {
  // Worked by hand from the library's ranges, at their middles, Pune's factor 0.915427114322142 on what is fixed in place
  // (a shop's price is the same in every city): the bore well's set is 400 ft at 97.5 + 40 ft at 475 + 5,500 = 63,500,
  // × the factor = 58,129.62; the pump's is 17,950 and 4,000 as sold, and 5,750 + 122 m at 87.5 + 400 ft at 170 + 13,000
  // = 97,425 × the factor = 89,185.49, so 1,11,135.49; the solar plant 1,93,500 × the factor = 1,77,135.15; piped gas
  // 6,500 × the factor = 5,950.28; a 43-inch TV 32,494.50, a single-door fridge 18,540 and a laptop 65,740 as sold.
  const want: Record<string, [string, number]> = {
    borewell: ['bw-400', 58129.62], pump: ['pump-set', 111135.49], solar: ['solar-3kw', 177135.15], 'piped-gas': ['png-connection', 5950.28],
    tv: ['tv-43', 32494.5], fridge: ['fr-single', 18540], computer: ['pc-laptop', 65740],
  };
  it('a fully fitted new house prices the TV, fridge and computer, piped gas, the bore well and its pump, and solar', () => {
    const e = allOn({ ...house, level: 1 });
    for (const [family, [entry, amount]] of Object.entries(want)) {
      const l = e.lines.filter((x) => x.family === family);
      expect(l.map((x) => x.entry)).toEqual([entry]);
      expect(l[0].amount).toBeCloseTo(amount, 2);
    }
    expect(e.unpriced).toEqual([]);
  });
  it('at every level each new item has a rate, and the TV and fridge rise with the level', () => {
    for (const level of [1, 2, 3, 4, 5] as const) {
      const e = allOn({ ...house, level });
      for (const family of Object.keys(want)) expect(e.lines.filter((x) => x.family === family && x.amount > 0)).toHaveLength(1);
      expect(e.unpriced).toEqual([]);
    }
    const tv = (level: 1 | 3 | 5) => allOn({ ...house, level }).lines.find((x) => x.family === 'tv')?.entry;
    expect([tv(1), tv(3), tv(5)]).toEqual(['tv-43', 'tv-55', 'tv-55-premium']);
  });
  it('a flat has no bore well or solar: those are a house’s', () => {
    for (const i of [flat, interiors]) expect(allOn(i).lines.filter((x) => ['borewell', 'pump', 'solar'].includes(x.family))).toEqual([]);
  });
});

describe('the bore well and solar, said as assumed (rule 14)', () => {
  it('a house with them on says the bore’s depth, the pump’s pipe and cable and the plant’s size, as the library prices them', () => {
    const a = allOn(house).assumptions.find((x) => x.what === 'Bore well and solar');
    expect(a?.brief).toBe('A 400 ft bore; 3 kW of solar');
    expect(a?.shown).toContain('400 ft of pipe and 122 m of cable down the bore');
    expect(a?.shown).toContain('priced before the central subsidy');
    expect(a?.src).toEqual(expect.arrayContaining(['studiomatrx-borewell', 'jkcement-borewell', 'avaada-solar-3kw', 'delhi-solar-subsidy']));
    expect(est(house).assumptions.find((x) => x.what === 'Bore well and solar')).toBeUndefined();
  });
  it('an extension keeps the house’s own bore, so it says only the solar', () => {
    const e = allOn(added);
    expect(e.assumptions.find((x) => x.what === 'Solar')?.brief).toBe('3 kW on the new terrace');
    expect(e.lines.filter((x) => ['borewell', 'pump'].includes(x.family))).toEqual([]);
  });
});

describe('an estimate saved before the new sections keeps its total (the review of EXT1)', () => {
  // Second route: the engine as it stood before this row (commit 9b5cc82), run on each tier's switches as a draft saved them
  // then: every section of the time on or off, no switch for Lights and decoration, Piped gas, the TV, fridge and computer or
  // the bore well and solar. The light fittings were Electrical's then, so a missing Lights and decoration follows Electrical.
  const before: [ArchitectInput, string | null, number, string | null][] = [
    [flat, 'refresh', 87520.05, 'refresh'], [flat, 'wet', 763670.13, null], [flat, 'full', 1166899.06, 'full'], [flat, 'fitted', 1766512.9, null],
    [house, 'shell', 2785024.31, 'shell'], [house, 'services', 3639018.01, null], [house, 'finished', 4705221.6, 'finished'], [house, 'fitted', 5480092.54, null],
    [interiors, 'whole', 2716620.5, null], [flat, null, 1068546.66, null], [house, null, 4581553.37, null], [interiors, null, 1678275.66, null],
  ];
  const saved = (i: ArchitectInput, tier: string | null): Record<string, boolean> => {
    if (!tier) return { electrical: false };
    const kind = i.kind as WorkKind, s = extentSections(kind, extentsOf(kind).find((t) => t.id === tier)!, i.floors ?? null);
    for (const x of ['decor', 'gas', 'electronics', 'supply']) delete s[x];
    return s;
  };
  it('each keeps its total to the paisa; a tier whose words changed marks none, so none claims a total it no longer means', () => {
    for (const [i, tier, total, at] of before) {
      const sections = saved(i, tier);
      expect(est({ ...i, sections }).total).toBeCloseTo(total, 2);
      expect(extentAt({ ...i, sections })).toBe(at);
    }
  });
});
