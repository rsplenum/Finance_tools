import { describe, expect, it } from 'vitest';
import { architect, extentAt, extentRuns, extentSections, extentsOf, type ArchitectEstimate, type ArchitectInput } from '../engine/architect';

// How much work, beside how good (ledger UX-26.2, MODE4b): each tier of a kind switches sections on, and the engine prices
// the estimate with them. Second route: a new house's sections add up on their own (no section's amount depends on another
// being on), so each tier's total is the sum of its sections' amounts in the run with every section on.
const house: ArchitectInput = { kind: 'build', floors: 2, city: 'pune', area: 2000, bhk: '3', level: 2 };
const flat: ArchitectInput = { kind: 'renovate', property: 'flat', city: 'pune', area: 850, bhk: '2', level: 2 };
const interiors: ArchitectInput = { kind: 'interiors', property: 'flat', city: 'pune', area: 1000, bhk: '2', level: 3 };
const est = (i: ArchitectInput) => architect(i) as ArchitectEstimate;

describe('the tiers of how much work', () => {
  it('a new house: each tier is the sum of its sections, worked with every section on', () => {
    const e = est(house), allOn = est({ ...house, sections: Object.fromEntries(e.sections.map((s) => [s.id, true])) });
    const r = extentRuns(house);
    if (!('tiers' in r)) throw new Error('no tiers');
    for (const [t, rule] of r.tiers.map((t, i) => [t, extentsOf('build')[i]] as const)) {
      const sum = allOn.sections.filter((s) => rule.on.includes(s.id)).reduce((a, s) => a + s.amount, 0);
      expect(t.total).toBeCloseTo(sum, 2);
    }
    expect(r.tiers.map((t) => t.id)).toEqual(['shell', 'services', 'finished', 'fitted']);
  });
  it('the third tier is the kind’s own list, so an estimate opens on it, at its own total', () => {
    for (const i of [house, flat, interiors]) {
      const r = extentRuns(i);
      if (!('tiers' in r)) throw new Error('no tiers');
      expect(r.at).toBe(r.tiers[2].id);
      expect(r.tiers[2].total).toBe(est(i).total);
      // Each tier takes in the one before it, so the totals rise.
      for (let k = 1; k < r.tiers.length; k++) expect(r.tiers[k].total).toBeGreaterThan(r.tiers[k - 1].total);
    }
  });
  it('a tier taken is read back as that tier; a section switched by hand matches none', () => {
    const shell = extentsOf('build')[0];
    expect(extentAt({ ...house, sections: extentSections('build', shell, 2) })).toBe('shell');
    expect(extentAt({ ...house, sections: { kitchen: false } })).toBeNull();
  });
  it('an extension takes a new house’s tiers, without the lift and the works round the plot', () => {
    const s = extentSections('extend', extentsOf('extend')[3], 1);
    expect(Object.keys(s)).not.toContain('outside');
    expect(Object.keys(s)).not.toContain('lift');
    expect(extentAt({ kind: 'extend', floors: 1, city: 'pune', area: 1000, bhk: '2', level: 2 })).toBe('finished');
  });
  it('one part of a renovation is its own extent: no tiers', () => {
    expect(extentsOf('renovate', 'kitchen')).toEqual([]);
    const r = extentRuns({ ...flat, part: 'kitchen' });
    expect('tiers' in r && r.tiers).toEqual([]);
  });
});
