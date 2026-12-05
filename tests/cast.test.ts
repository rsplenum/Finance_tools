/**
 * Row CAST (docs/rows/SIM.md): the report as printed, its parts adding to their printed totals (`engine/cast.ts`).
 *
 * The rule worked by hand, apart from the engine: three flows of ₹0.40 each, each rounded alone, print 0, 0 and 0 against
 * a total of ₹1.20 that prints 1; as the running total rounded less the last (0.40 → 0, 0.80 → 1, 1.20 → 1) they print
 * 0, 1 and 0, adding to 1. The Moradabad case's interest before the first sale is worked by hand in
 * tests/interest-split.test.ts (9,55,720 and 3,14,703 as printed, 13,80,484 in all).
 *
 * Then the proof the row asks: the Moradabad paper (invented, D-BIZ-43) cast by a lender's pencil (`engine/prove/footing.ts`)
 * misses nowhere, where each figure rounded alone missed in 69 places; and over the proving ground's businesses, the cast
 * holds in every one (never the fallback, save where figures pass ₹10¹³ and a float no longer holds a rupee), every
 * printed figure a whole rupee within `within` of the engine's.
 */
import { describe, expect, it } from 'vitest';
import { castReport, runCast, rupee, within } from '../engine/cast';
import { projectReport, type Report, type ReportYear } from '../engine/report';
import { footings } from '../engine/prove/footing';
import { ask } from '../engine/prove/questions';
import { ENDS_COUNT, inputsOf, worldAt } from '../engine/prove/world';
import { inputOf, viewOf } from '../site/src/report/model';
import { MORADABAD_FACTS, moradabadState, sitePaper } from './prove/site-paper';

describe('the rule: a flow is the running total rounded, less the last', () => {
  it('prints parts that add to the rounded whole, as worked by hand', () => {
    expect(runCast([0.4, 0.4, 0.4])).toEqual([0, 1, 0]);
    expect([0.4, 0.4, 0.4].map(rupee)).toEqual([0, 0, 0]);
    expect(runCast([1.5, 1.5, 1.5])).toEqual([2, 1, 2]); // 1.5 → 2, 3 → 3, 4.5 → 5
    expect(runCast([-0.6, 0.2])).toEqual([-1, 1]); // -0.6 → -1, -0.4 → 0
    expect(rupee(0.494)).toBe(0);
    expect(rupee(2.4999999999)).toBe(3); // 2.50 in paise, float noise settled first
    expect(rupee(2.675)).toBe(3);
    expect(Object.is(rupee(-0.4), 0)).toBe(true);
  });
});

describe('the Moradabad paper, cast', () => {
  it('a lender casting every table finds no miss, and the examiner does not ask question 13', () => {
    const p = sitePaper(moradabadState(), 'Moradabad', MORADABAD_FACTS);
    if ('refused' in p) throw new Error(p.refused);
    expect(footings(p.text)).toEqual([]);
    expect(ask(p).filter((q) => q.n === 13)).toEqual([]);
  });

  it('each figure rounded alone misses: the same tables from the engine\'s exact figures fail the pencil', () => {
    const r = projectReport(inputOf(moradabadState()) as never) as Report, c = castReport(r);
    expect(c).not.toBe(r);
    // The profit before tax of 2029-30, each figure rounded alone: the paper before CAST printed 6,14,446 against parts
    // making 6,14,447 (a lender's pencil on that paper, 69 misses in all) ...
    const y = (rep: Report, fy: string) => rep.years.find((v) => v.fy === fy) as ReportYear;
    const alone = (f: (v: ReportYear) => number) => rupee(f(y(r, '2029-30')));
    const parts = alone((v) => v.pbdit) - alone((v) => v.depreciation) - alone((v) => v.preliminary) - alone((v) => v.tlInterest) - alone((v) => v.wcInterest) - alone((v) => v.guaranteeFee);
    expect(parts).not.toBe(alone((v) => v.pbt));
    // ... and cast, it ties.
    const k = y(c, '2029-30');
    expect(k.pbdit - k.depreciation - k.preliminary - k.tlInterest - k.wcInterest - k.guaranteeFee).toBe(k.pbt);
  });
});

describe('the interest before sales, under the schedule', () => {
  // Each row under a year carries the printed figure, on the paper and in the Excel copy (its `n`): a year all before
  // sales prints the year's own cast interest, and a split year's two parts add to it (Moradabad: 9,55,720 + 3,14,703 =
  // 12,70,423, worked by hand in tests/interest-split.test.ts). World 2674 has two years all before sales, 7,86,297.58
  // each: cast, 7,86,298 and 7,86,297, adding to the 15,72,595 the cost prints.
  const rows = (r: Report) => (viewOf(castReport(r), undefined, r).tables.find((t) => t.id === 'schedule') as { rows: { label: string; values: string[]; n?: (number | undefined)[] }[] }).rows;
  it('each part is the printed figure, adding to its year', () => {
    for (const r of [projectReport(inputOf(moradabadState()) as never) as Report, projectReport(inputsOf(worldAt(2674)).report) as Report]) {
      let year: number | undefined, parts = 0;
      const close = () => { if (year !== undefined && parts) expect(parts).toBe(year); };
      for (const w of rows(r)) {
        if (/^\d{4}-\d{2}$/.test(w.label)) { close(); year = w.n?.[0]; parts = 0; continue; }
        expect(Number.isInteger(w.n?.[0])).toBe(true);
        expect(w.values[0].replace(/[^\d]/g, '')).toBe(String(w.n?.[0]));
        parts += w.n?.[0] as number;
      }
      close();
    }
    const m = rows(projectReport(inputOf(moradabadState()) as never) as Report).filter((w) => w.label.startsWith('Of which')).map((w) => w.n?.[0]);
    expect(m).toEqual([955720, 314703]);
  });
});

describe('over the proving ground\'s businesses', () => {
  const worlds = [...Array.from({ length: Math.ceil(ENDS_COUNT / 7) }, (_, i) => worldAt(i * 7)), ...Array.from({ length: 120 }, (_, i) => worldAt(ENDS_COUNT + i))];
  const MONEY: (keyof ReportYear)[] = ['sales', 'pbdit', 'depreciation', 'tlInterest', 'pbt', 'tax', 'pat', 'netWorth', 'termLoan', 'liabilities', 'assets', 'cash', 'available', 'service'];

  it('the cast holds in every one: whole rupees, within the bound, the balance sheet balanced and the cash flow carried', () => {
    let made = 0, huge = 0;
    const fell: number[] = [];
    worlds.forEach((w, n) => {
      const r = projectReport(inputsOf(w).report);
      if ('needs' in r || 'blocked' in r) return;
      made++;
      const c = castReport(r);
      // Past about ₹10¹³ a float no longer holds a rupee (2⁵³ paise): the cast falls back, as it must.
      if (r.years.some((y) => Math.abs(y.assets) > 1e13 || Math.abs(y.sales) > 1e13)) { huge++; expect(c).toBe(r); return; }
      if (c === r) { fell.push(n); return; }
      c.years.forEach((y, k) => {
        const x = r.years[k];
        for (const m of MONEY) {
          expect(Number.isInteger(y[m]), `${n} ${y.fy} ${m}`).toBe(true);
          expect(Math.abs((y[m] as number) - (x[m] as number)), `${n} ${y.fy} ${m}`).toBeLessThanOrEqual(within);
        }
        expect(y.assets).toBe(y.liabilities);
        expect(y.pbt).toBe(y.pbdit - y.depreciation - y.preliminary - y.tlInterest - y.wcInterest - y.guaranteeFee);
        expect(y.pat).toBe(y.pbt - y.tax);
        expect(y.flow.closing).toBe(y.flow.opening + y.flow.sources - y.flow.uses);
        if (k) expect(y.flow.opening).toBe(c.years[k - 1].flow.closing);
        expect(y.cash).toBe(y.flow.closing);
      });
      expect(c.projectCost).toBe(c.cost.reduce((t, l) => t + l.amount, 0));
      const t = c.plan.statement.total;
      if (t) expect(t.available).toBe(c.years.filter((y) => y.counted).reduce((s, y) => s + y.available, 0));
    });
    expect(made - huge).toBeGreaterThan(100);
    expect(fell).toEqual([]);
  });

  it('casts the exact report without touching it: the engine\'s own figures stay for every check', () => {
    const r = projectReport(inputsOf(worldAt(ENDS_COUNT)).report) as Report, before = JSON.stringify(r);
    castReport(r);
    expect(JSON.stringify(r)).toBe(before);
  });
});
