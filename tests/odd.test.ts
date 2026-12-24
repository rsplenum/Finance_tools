/**
 * Odd answers (PROVE1, SIM21 point 5; rule 16): a figure past any end is worked as typed and said once on the answer, never
 * refused; and a holiday that ends before the first sales is asked again in plain words with its two cures (SIM21 point 1).
 * The world is the proving ground's made-up usual business (`engine/prove/world.ts`), never a real one.
 */
import { describe, expect, it } from 'vitest';
import { oddHoliday, oddLimit } from '../engine/odd';
import { HOLIDAY_BEFORE_SALES, projectReport } from '../engine/report';
import { planStatement, type Plan } from '../engine/dscr';
import { inputsOf, usualWorld } from '../engine/prove/world';
import RATIOS from '../engine/data/ratios.json';

describe('the edges', () => {
  it('a moratorium is odd only past the longest whole loan', () => {
    expect(RATIOS.term.longestMonths).toBe(180);
    expect(oddHoliday(180)).toBeUndefined();
    expect(oddHoliday(181)?.text).toBe('Moratorium of 181 months is more than 180 months, the longest tenure lenders commonly allow for a whole loan, moratorium included. The figures are calculated as entered: is 181 months right?');
    expect(oddHoliday(480, 'New term loan 2')?.text).toMatch(/^New term loan 2: moratorium of 480 months is more than 180 months/);
    expect(oddHoliday(undefined)).toBeUndefined();
  });

  it('a limit is odd only above a full year of sales', () => {
    expect(oddLimit(1000000, 1000000, '2027-28')).toBeUndefined();
    expect(oddLimit(1000001, 1000000, '2027-28')?.text).toMatch(/^Working-capital limit of ₹10\.00001 lakh is more than ₹10 lakh, a full first year’s sales \(2027-28\)\./);
    expect(oddLimit(5, undefined, '2027-28')).toBeUndefined();
  });
});

const world = (f: Partial<ReturnType<typeof usualWorld>['facts']>) => { const w = usualWorld(0); Object.assign(w.facts, f); return inputsOf(w); };

describe('on the answer, never refused', () => {
  it('a 40-year moratorium: the report and the DSCR answer and say it', () => {
    const x = world({ holiday: 480 });
    const rep = projectReport(x.report);
    expect('years' in rep).toBe(true);
    expect((rep as { odd?: { id: string }[] }).odd?.map((o) => o.id)).toEqual(['holiday']);
    const p = planStatement(x.dscr.proj, x.dscr.loan, x.dscr.def) as Plan;
    expect(p.odd?.map((o) => o.id)).toEqual(['holiday']);
    expect(p.statement.notes?.some((n) => n.startsWith('Moratorium of 480 months is more than 180 months'))).toBe(true);
  });

  it('a limit twice the sales: the report answers and says it', () => {
    const rep = projectReport(world({ wcPct: 200 }).report);
    expect((rep as { odd?: { id: string }[] }).odd?.map((o) => o.id)).toEqual(['limit']);
  });

  it('the usual business has nothing odd', () => {
    expect((projectReport(world({}).report) as { odd?: unknown }).odd).toBeUndefined();
  });
});

describe('a moratorium that ends before the first sales', () => {
  it('is asked again in plain words, with both cures', () => {
    // Drawn July 2026, a 6-month holiday: the first instalment in January 2027 (2026-27); 11 months to the first sale puts it
    // in June 2027 (2027-28), so an instalment falls in a year with no sales.
    const rep = projectReport(world({ monthsToStart: 11 }).report);
    expect('needs' in rep).toBe(true);
    const n = (rep as { needs: string[] }).needs.find((s) => s.startsWith(HOLIDAY_BEFORE_SALES));
    expect(n).toBe(`${HOLIDAY_BEFORE_SALES}, so an instalment falls due in a year with no sales to set it against. Fix it with a moratorium of 11 months, to the first sales in June 2027, or start selling by January 2027, the month of the first instalment.`);
  });
});
