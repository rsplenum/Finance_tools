/**
 * Fit my budget (engine/budget.ts, NEW4). A fictional flat (rule 15: no real case), its interiors at Premium. Each
 * option is checked by a second, independent path: the one package against `strip` (the five levels worked on their
 * own), the finishes and the things left for later by running every alternative and finding none better, and every
 * figure against `architect` run on the option's own input.
 */
import { describe, expect, it } from 'vitest';
import { architect, strip, type ArchitectEstimate, type ArchitectInput } from '../engine/architect';
import { fitBudget, type BudgetFit } from '../engine/budget';
import { R } from '../engine/architect-rules';

const FLAT: ArchitectInput = { kind: 'interiors', property: 'flat', city: 'pune', area: 1000, areaUnit: 'sqft', bhk: '2', level: 3 };
const est = (i: ArchitectInput) => architect(i) as ArchitectEstimate;
const fit = (i: ArchitectInput, b: number) => fitBudget(i, b) as BudgetFit;

describe('fit my budget', () => {
  const total = est(FLAT).total, levels = strip(FLAT) as number[];

  it('needs a budget, and says when the estimate is within it', () => {
    expect(fitBudget(FLAT, 0)).toEqual({ needs: ['budget'] });
    expect(fitBudget(FLAT, Number.NaN)).toEqual({ needs: ['budget'] });
    const f = fit(FLAT, total);
    expect(f.fits).toBe(true);
    expect(f.left).toBe(0);
    expect(f.over).toBe(0);
  });

  it('within the budget: the highest level above it that also fits, checked against the five levels', () => {
    const budget = levels[3] + 1; // Luxury just reached, Bespoke not
    const f = fit(FLAT, budget);
    expect(f.fits).toBe(true);
    expect(f.left).toBe(budget - total);
    expect(f.options.map((o) => [o.way, o.level, o.becomes])).toEqual([['up', 4, levels[3]]]);
  });

  it('over the budget: each option fits, is the estimate run on its own input, and none could keep more', () => {
    // Between Standard and Premium: so the one package is Standard.
    const budget = Math.round((levels[1] + total) / 2);
    const f = fit(FLAT, budget);
    expect(f.fits).toBe(false);
    expect(f.over).toBe(total - budget);
    expect(f.options.length).toBeGreaterThan(0);
    for (const o of f.options) {
      expect(o.becomes, o.way).toBeLessThanOrEqual(budget);
      expect(est(o.input).total, o.way).toBe(o.becomes);
      expect(o.was).toBe(total);
      expect(o.left).toBe(budget - o.becomes);
    }
    // The one package: the highest level whose package is within the budget, by the strip worked on its own.
    const pkg = f.options.find((o) => o.way === 'level');
    const want = [1, 2].filter((l) => levels[l - 1] <= budget).pop();
    expect(pkg?.level).toBe(want);
    expect(pkg?.becomes).toBe(levels[(want as number) - 1]);
    // The finishes: one level higher would not fit.
    const fin = f.options.find((o) => o.way === 'finishes');
    if (fin) {
      const up = { ...fin.input, sliders: Object.fromEntries(Object.keys(fin.input.sliders ?? {}).map((k) => [k, (fin.level as number) + 1])) } as ArchitectInput;
      expect(est(up).total).toBeGreaterThan(budget);
    }
    // The ones left for later: every smaller set run through the engine does not fit, and no set of the same count leaves out less.
    const later = f.options.find((o) => o.way === 'later');
    const on = est(FLAT).sections.filter((s) => s.on && s.amount > 0 && R.later.ids.includes(s.id)).map((s) => s.id);
    const subsets = [...Array(1 << on.length).keys()].map((m) => on.filter((_, k) => m & (1 << k)));
    const runs = subsets.map((set) => ({ set, total: est({ ...FLAT, sections: Object.fromEntries(set.map((id) => [id, false])) }).total }));
    const fitting = runs.filter((r) => r.total <= budget);
    if (!fitting.length) expect(later).toBeUndefined();
    else {
      const n = Math.min(...fitting.map((r) => r.set.length));
      const bestTotal = Math.max(...fitting.filter((r) => r.set.length === n).map((r) => r.total));
      expect(later?.out?.length).toBe(n);
      expect(later?.becomes).toBe(bestTotal);
    }
  });

  it('a budget nothing reaches gives no option, never a figure over it', () => {
    const f = fit(FLAT, 1000);
    expect(f.fits).toBe(false);
    expect(f.options).toEqual([]);
  });

  it('passes on what the estimate needs', () => {
    expect(fitBudget({ ...FLAT, area: undefined }, 500000)).toHaveProperty('needs');
  });
});
