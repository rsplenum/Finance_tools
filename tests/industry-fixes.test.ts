/**
 * What fixes a farm that misses a lender check (UX-71.3) and how a sunk check reads (UX-71.4). The second computation is the
 * engine itself asked again by hand: at each fix's value the case must be sound (every check met, cash never short), and one
 * step short of it must not be, read straight from the project report and the lender's checks, apart from engine/levers.ts.
 */
import { describe, expect, it } from 'vitest';
import { poultryCase, poultryStart, type PoultryInputs } from '../engine/poultry';
import { dairyCase, DAIRY_START, type DairyInputs } from '../engine/businesses';
import { projectReport } from '../engine/report';
import { diagnose } from '../engine/ratios';
import { inputOf } from '../site/src/report/model';
import { businessState } from '../site/src/report/business';
import { caseView, fixesOf, type CaseView } from '../site/src/report/industry-view';
import { POULTRY_SLIDERS, changesOf } from '../site/src/report/poultry-page';
import { DAIRY_SLIDERS, changesOf as dairyChanges } from '../site/src/report/dairy-page';
import type { BusinessModel } from '../engine/businesses';

const today = new Date('2026-12-21');
/** Sound by hand: no check misses and no year's closing cash is below nil. */
function soundByHand(m: BusinessModel) {
  const x = inputOf(businessState(m, today)), r = projectReport(x);
  if ('needs' in r || 'blocked' in r) throw new Error('not worked');
  return diagnose(r, x, 'fresh').checks.every((k) => k.meets !== false) && r.years.every((y) => y.cash >= -0.005);
}
const hen = (u: PoultryInputs) => poultryCase(changesOf(u));
const view = (v: PoultryInputs) => caseView(hen(v), today) as CaseView;

describe('what fixes it, each value the engine asked again', () => {
  const cases: [string, PoultryInputs][] = [
    ['layers at a 15% margin', { ...poultryStart('layer'), marginPct: 15 }],
    ['layers at ₹5.00 an egg', { ...poultryStart('layer'), eggPrice: 5 }],
    ['1,000 broilers', { ...poultryStart('broiler'), birds: 1000 }],
    ['layers on 138 g of feed and ₹68 chicks', { ...poultryStart('layer'), feedGrams: 138, chickPrice: 68 }],
  ];
  for (const [name, v] of cases) it(name, () => {
    const f = fixesOf(v, hen, POULTRY_SLIDERS[v.kind], today, 'The farm');
    expect(f.rows.length).toBeGreaterThan(0);
    for (const row of f.rows.filter((x) => x.clears)) {
      const s = POULTRY_SLIDERS[v.kind].find((x) => x.key === row.key)!;
      expect(soundByHand(hen({ ...v, [row.key]: row.value })), `${row.key} at ${row.value}`).toBe(true);
      const short = Number((row.value - s.fix! * s.step).toFixed(4));
      if (short !== v[row.key as keyof PoultryInputs]) expect(soundByHand(hen({ ...v, [row.key]: short })), `${row.key} at ${short}`).toBe(false);
      expect(row.effect).toBe('Meets all 8 bank benchmarks');
    }
  });
  it('the margin comes before the price when both clear, and a sound case offers nothing', () => {
    // Repaid in 4 years at a ₹5.30 egg (UX-72.1: since the first flock is on cash credit, a price miss alone no longer
    // offers the margin, which moves the term loan only).
    const f = fixesOf({ ...poultryStart('layer'), years: 4, eggPrice: 5.3 }, hen, POULTRY_SLIDERS.layer, today);
    expect(f.rows.map((r) => r.key)).toEqual(['marginPct', 'eggPrice']);
    expect(f.rows[0]).toMatchObject({ from: '25%', to: '40%' });
    expect(fixesOf(poultryStart('layer'), hen, POULTRY_SLIDERS.layer, today).rows).toEqual([]);
  });
  it('a dairy at ₹50 a litre: the margin and the milk price', () => {
    const v: DairyInputs = { ...DAIRY_START, milkPrice: 50 }, build = (u: DairyInputs) => dairyCase(dairyChanges(u));
    const f = fixesOf(v, build, DAIRY_SLIDERS, today, 'The dairy');
    expect(f.rows.map((r) => r.key)).toEqual(['marginPct', 'milkPrice']);
    for (const row of f.rows) expect(soundByHand(build({ ...v, [row.key]: row.value }))).toBe(true);
  });
  it('a farm that loses money before any instalment is told so, and offered only its prices and costs', () => {
    const v = { ...poultryStart('layer'), eggPrice: 3, feedGrams: 140, feedPrice: 45 };
    const f = fixesOf(v, hen, POULTRY_SLIDERS.layer, today, 'The farm');
    expect(f.loss).toMatch(/^The farm loses money in \d{4}-\d{2} even before the loan is repaid: a higher egg price or lower costs must come first$/);
    expect(f.rows.every((r) => r.key === 'eggPrice' || r.key === 'feedPrice')).toBe(true);
  });
});

describe('why it misses, and a sunk check said in words', () => {
  it('one line a check, its figure against the level', () => {
    expect(view({ ...poultryStart('layer'), marginPct: 15 }).why).toEqual(['Fixed-asset cover is 1.19, below the 1.20 lenders ask for']);
    expect(view({ ...poultryStart('layer'), years: 3 }).why).toEqual(['Lowest DSCR is 1.16, below the 1.25 lenders ask for', 'Average DSCR is 1.21, below the 1.50 lenders ask for']);
    expect(view(poultryStart('layer')).why).toEqual([]);
  });
  it('net worth below nil and cash below nil read as such, falling short, never None or a negative ratio', () => {
    const c = view({ ...poultryStart('layer'), feedGrams: 138, chickPrice: 68 });
    const row = (id: string) => c.checks.find((k) => k.id === id)!;
    expect(row('tolTnw')).toMatchObject({ value: 'Negative net worth', meets: false });
    expect(row('debtEquity')).toMatchObject({ value: 'Negative net worth', meets: false });
    expect(row('currentRatio')).toMatchObject({ value: 'Cash deficit', meets: false });
    expect(c.checks.some((k) => k.value === 'None')).toBe(false);
    expect(c.why.filter((w) => w.startsWith('Net worth falls below nil'))).toHaveLength(1);
    expect(c.why.some((w) => /so TOL\/TNW and debt-equity have no figure to read$/.test(w))).toBe(true);
    expect(c.why.at(-1)).toMatch(/^Cash falls short by up to ₹[\d,]+, first in \d{4}-\d{2}$/);
  });
});
