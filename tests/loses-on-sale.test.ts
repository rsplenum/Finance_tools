/**
 * FIND3 (F5fa2, rule 16): a business whose costs that move with sales take all of each sale or more is worked as typed,
 * the verdict saying so in plain words, never a refusal at the field. Case R (tests/report.test.ts) with materials and
 * other variable costs at 120% and 100% of sales, model-worked: by hand, each ₹100 sold costs ₹120 to make, so each loses
 * ₹120 − ₹100 = ₹20 before any fixed cost or the loan; at 100%, ₹0, nothing left over. The second computation here reads
 * each year's own figures (variable ÷ sales), never the engine's `lossPer100`.
 */
import { describe, expect, it } from 'vitest';
import { projectReport, reportNeeds, type Report } from '../engine/report';
import { reportLimits } from '../engine/report-review';
import { diagnose } from '../engine/ratios';
import { causeOf } from '../engine/mend';
import { losesWords, mendOf, preview } from '../site/src/report/model';
import { makeViable, type Viability } from '../engine/viable';
import { reportExample } from '../site/src/report/example';
import { CASE_R } from './report.test';

const run = (v: number) => projectReport({ ...CASE_R, variablePct: v }) as Report;

describe('a business that loses on every sale gets the verdict, not a refusal (FIND3)', () => {
  it('works 120% as typed: no need, no limit on the field', () => {
    const x = { ...CASE_R, variablePct: 120 };
    expect(reportNeeds(x)).toEqual([]);
    expect(reportLimits(x)).toEqual([]);
    const r = run(120);
    expect('needs' in r || 'blocked' in r).toBe(false);
    expect(r.losesOnSale).toEqual({ lossPer100: 20, variablePct: 120 });
  });

  it('each year’s own figures lose ₹20 of each ₹100 sold, and its contribution is the loss', () => {
    const r = run(120);
    for (const y of r.years.filter((q) => q.sales > 0)) {
      expect((y.variable - y.sales) / y.sales * 100, y.fy).toBeCloseTo(20, 9);
      expect(y.contribution, y.fy).toBeCloseTo(-0.2 * y.sales, 6);
    }
  });

  it('every DSCR benchmark misses, and the cause is the sale itself', () => {
    const x = { ...CASE_R, variablePct: 120 }, r = run(120), d = diagnose(r, x, 'fresh');
    expect(d.checks.find((c) => c.id === 'dscrLowest')?.meets).toBe(false);
    expect(causeOf(r, d)).toMatchObject({ kind: 'sale', lossPer100: 20, variablePct: 120 });
  });

  it('says it in plain words, at a loss and at nothing left over', () => {
    expect(losesWords(run(120).losesOnSale!)).toBe('Every sale loses money: materials and other variable costs take ₹120 of each ₹100 of sales, so each ₹100 sold loses ₹20 before any fixed cost or the loan. Selling more only loses more: the price or these costs must change.');
    const r = run(100);
    expect(r.losesOnSale).toEqual({ lossPer100: 0, variablePct: 100 });
    expect(losesWords(r.losesOnSale!)).toMatch(/^Every sale only pays its own materials/);
  });

  it('a business that keeps anything of each sale is not said to lose on it; below 0% is still refused', () => {
    expect(run(99.9).losesOnSale).toBeUndefined();
    expect(reportLimits({ ...CASE_R, variablePct: -1 }).map((l) => l.field)).toEqual(['variablePct']);
  });

  it('the page: the example at 120% shows the verdict and the words, asking nothing of the field', () => {
    // The example's materials at 120% of sales: by hand, ₹120 − ₹100 = ₹20 lost of each ₹100 sold.
    const p = preview({ ...reportExample(), variablePct: '120' });
    expect(p.needs).toEqual([]);
    expect(p.blocked).toBeUndefined();
    expect(p.loses).toBe(losesWords({ lossPer100: 20, variablePct: 120 }));
    expect(preview(reportExample()).loses).toBeUndefined();
  });

  it('never offers higher sales to a business that loses on each sale or keeps nothing of it', () => {
    // At 100% and 100.5% the balance-sheet ratios still rose with sales, carried by the margin money (+1,687.6% and
    // +3,681.1% on case R), while each sale added nothing or a loss: no sales lever then, at any share from 100%.
    for (const v of [100, 100.5, 120]) {
      const m = makeViable({ ...CASE_R, variablePct: v }) as Viability;
      expect(m.sales, String(v)).toBeUndefined();
      expect(m.salesNone, String(v)).toBe(v === 100 ? 'Higher sales leave nothing more: every sale only pays its own costs.' : 'Higher sales only lose more: every sale loses money.');
    }
  });

  it('the cause on the page: a loss at 120%, nothing left at 100%', () => {
    const at = (v: string) => mendOf({ ...reportExample(), variablePct: v })!.cause!;
    const lose = at('120'), none = at('100');
    expect(lose.why).toBe('Every sale loses money: selling more only loses more.');
    expect(lose.rows.find((r) => r.label === 'Lost on each ₹100 of sales')?.value).toBe('₹20');
    expect(none.why).toBe('Every sale only pays its own costs: selling more leaves nothing more.');
    expect(none.rows.map((r) => r.label)).not.toContain('Lost on each ₹100 of sales');
    expect(none.rows.find((r) => r.label === 'Left of each ₹100 of sales')?.value).toBe('₹0');
  });
});
