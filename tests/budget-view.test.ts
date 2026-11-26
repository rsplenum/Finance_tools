// NEW4: each way the budget sheet offers, taken on the page, must give the engine's own figure for that option (rule 12).
import { describe, expect, it } from 'vitest';
import { budgetView } from '../site/src/estimate/budget-view';
import { fitBudget } from '../engine/budget';
import { architect } from '../engine/architect';
import { EMPTY_PLAN, inputOf, type PlanState } from '../site/src/estimate/plan-state';

const flat: PlanState = { ...EMPTY_PLAN, kind: 'interiors', home: 'flat', city: 'pune', area: '1000', bhk: '2', level: 3 } as PlanState;
const reno: PlanState = { ...flat, kind: 'renovate' } as PlanState;
const totalOf = (s: PlanState) => { const r = architect(inputOf(s)); if (!('total' in r)) throw new Error('no total'); return r.total; };

describe('budget view: a way taken gives its option’s figure', () => {
  for (const [name, s, share] of [['interiors over', flat, 0.85], ['interiors well over', flat, 0.6], ['interiors within', flat, 1.3], ['renovate over', reno, 0.85]] as const) {
    it(name, () => {
      const total = totalOf(s), budget = Math.round(total * share);
      const v = budgetView(s, String(budget))!;
      const f = fitBudget(inputOf(s), budget);
      if (!('options' in f)) throw new Error('no options');
      expect(v.ways.length).toBe(f.options.length);
      v.ways.forEach((w, i) => expect(totalOf(w.apply(s))).toBeCloseTo(f.options[i].becomes, 2));
    });
  }
});
