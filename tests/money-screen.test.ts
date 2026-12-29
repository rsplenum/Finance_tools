/**
 * Money on screen (POL3, UX-32 §5): one formatter (site/src/money.ts), whole rupees, the headline's unit and places on
 * every card under it, and a ruled total under each table of amounts that its printed rows add to.
 *
 * Worked by hand, apart from the engine:
 * - 77,77,000 in lakh to one place is 77.8 (77,77,000 ÷ 1,00,000 = 77.77); in crore to two, 1,23,45,678 is 1.23.
 * - ₹50,00,000 at 11% over 60 instalments after a 6-month holiday whose interest is added to the loan: the holiday adds
 *   50,00,000 × ((1 + 0.11 ÷ 12)^6 − 1) = ₹2,81,379.64, so the years repay ₹52,81,379.64 in all, printed ₹52,81,380.
 */
import { describe, expect, it } from 'vitest';
import { amortization, type Amortization } from '../engine/dscr';
import { castWithTotal } from '../engine/cast';
import { figureIn, inScale, rupees, scaleOf, unitHead, whole } from '../site/src/money';
import { scheduleView } from '../site/src/worked/schedule';
import { ESTIMATE_EXAMPLES } from '../site/src/estimate/examples';
import { planPreview } from '../site/src/estimate/plan-model';

const amount = (t: string) => Number(t.replace(/[₹,\s]/g, ''));

describe('the one formatter', () => {
  it('writes whole rupees, never paise, and a dash for a missing figure', () => {
    expect([rupees(1234567.49), rupees(1234567.5), rupees(-26693.34), rupees(-0.4), rupees(undefined)]).toEqual(['₹12,34,567', '₹12,34,568', '-₹26,693', '₹0', '—']);
    expect([whole(4435912.25), whole(-0.2)]).toEqual(['44,35,912', '0']);
  });
  it('takes the headline’s unit and places, crore always to two as lakhCrore writes it', () => {
    expect(scaleOf(7777000, 1)).toEqual({ unit: 'lakh', places: 1 });
    expect(scaleOf(12345678, 1)).toEqual({ unit: 'crore', places: 2 });
    expect(scaleOf(99999, 1)).toEqual({ unit: 'rupee', places: 0 });
    expect(figureIn(7777000, scaleOf(7777000, 1))).toBe('77.8');
    expect(figureIn(8000000, scaleOf(7777000, 1))).toBe('80.0'); // trailing zero kept, so a column lines up
    expect(inScale(12345678, scaleOf(12345678))).toBe('₹1.23 crore');
    expect([unitHead(scaleOf(7777000)), unitHead(scaleOf(50000))]).toEqual(['₹ lakh', '₹']);
  });
});

describe('the schedule’s year table ends in a ruled total its years add to', () => {
  const a = amortization({ amount: 5000000, ratePct: 11, instalments: 60, moratoriumMonths: 6, holidayInterest: 'added', style: 'emi', frequency: 'monthly', disbursed: '2026-07' } as never) as Amortization;
  const v = scheduleView(a, 'emi', 0, 6);
  it('repaid: the loan and the moratorium’s added interest, ₹52,81,380', () => {
    expect(v.total.principal).toBe('52,81,380');
    expect(v.years.reduce((s, y) => s + amount(y.principal), 0)).toBe(amount(v.total.principal));
  });
  it('interest: the years add to the total, which is the engine’s to the rupee', () => {
    expect(v.years.reduce((s, y) => s + amount(y.interest), 0)).toBe(amount(v.total.interest));
    expect(Math.abs(amount(v.total.interest) - a.totalInterest)).toBeLessThanOrEqual(0.5);
  });
  it('says the EMI to the rupee, never paise', () => {
    expect(v.level).toMatch(/^EMI ₹[\d,]+ per month, interest included, to the nearest rupee/);
  });
});

describe('the cast', () => {
  it('rounds the parts so they add to the rounded sum', () => {
    const c = castWithTotal([0.4, 0.4, 0.4]);
    expect(c).toEqual({ parts: [0, 1, 0], total: 1 });
  });
});

describe('the estimate: the cards follow the headline, and By section ends in its total', () => {
  for (const x of ESTIMATE_EXAMPLES) {
    const v = planPreview(x.make()).view;
    it(`${x.case.id}: the level card under the headline reads as it does, and each section is its own figure rounded half up`, () => {
      expect(v).toBeDefined();
      const mine = v!.strip.find((z) => z.current)!;
      // "₹77.8 lakh" over "77.8": the headline's own figure, and the unit in the head.
      expect(v!.headline.replace(/^₹/, '').replace(/ (lakh|crore)$/, '')).toBe(mine.total.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, ''));
      expect(v!.unit).toBe(v!.headline.includes('crore') ? '₹ crore' : v!.headline.includes('lakh') ? '₹ lakh' : '₹');
      expect(v!.sectionsTotal).toBe(v!.total);
      // Each amount rounded alone, half up (Rahul, 16-12-2026): the same figure on the page and every paper; the column
      // may then differ from the engine's total by half a rupee a section at most.
      const on = v!.sections.filter((s) => s.on);
      for (const z of on) expect(amount(z.amount)).toBe(Math.floor(z.n + 0.5));
      expect(Math.abs(on.reduce((s, z) => s + amount(z.amount), 0) - v!.n.total)).toBeLessThanOrEqual(on.length / 2);
    });
  }
});
