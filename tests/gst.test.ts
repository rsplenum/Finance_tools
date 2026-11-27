import { describe, expect, it } from 'vitest';
import { withoutGst, type WithoutGst } from '../engine/gst';

describe('sales without GST from a total that includes it (CMA2, C-1 point 1)', () => {
  /*
   * Worked by hand, outside the model: an invoice of ₹1,00,000 at 18% GST carries ₹18,000 of tax, ₹1,18,000 in all
   * (CGST Act, 2017, s. 15: tax on the transaction value). So ₹1,18,00,000 of sales with GST at 18% are ₹1,00,00,000
   * without it and ₹18,00,000 of GST. Second route: 1,18,00,000 × 18 ÷ 118 = 18,00,000; 1,18,00,000 − 18,00,000 = 1,00,00,000.
   */
  it('takes 18% out of ₹1,18,00,000: ₹1,00,00,000 of sales, ₹18,00,000 of GST', () => {
    const r = withoutGst(11800000, 18) as WithoutGst;
    expect(r.sales).toBe(10000000);
    expect(r.gst).toBe(1800000);
  });
  /* 5%: ₹52,50,000 ÷ 1.05 = ₹50,00,000 (by hand: 50,00,000 × 1.05 = 52,50,000). */
  it('takes 5% out of ₹52,50,000: ₹50,00,000', () => {
    expect((withoutGst(5250000, 5) as WithoutGst).sales).toBe(5000000);
  });
  /* A total that does not divide evenly rounds to the rupee: ₹10,00,000 ÷ 1.12 = 8,92,857.14…, so ₹8,92,857. */
  it('rounds to the rupee: ₹10,00,000 at 12% is ₹8,92,857', () => {
    const r = withoutGst(1000000, 12) as WithoutGst;
    expect(r.sales).toBe(892857);
    expect(r.sales + r.gst).toBe(1000000);
  });
  it('at 0% (exempt sales) the figure is the same', () => {
    expect((withoutGst(4000000, 0) as WithoutGst).sales).toBe(4000000);
  });
  it('never takes a missing or odd figure as one', () => {
    for (const [t, r] of [[0, 18], [-5, 18], [Number.NaN, 18], [100, -1], [100, 101], [100, Number.NaN]] as const)
      expect('needs' in withoutGst(t, r)).toBe(true);
  });
});
