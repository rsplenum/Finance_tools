/**
 * DSCR8b B1: the interest a holiday adds to the loan, the principal to repay after it and the rate in effect, as the paper
 * says them. Expected figures are worked by hand in docs/rows/DSCR8.md (Tests, worked by hand), never from the engine:
 *   the small case, ₹10,00,000 at 12% (1% a month), 3 months added: 10,000 + 10,100 + 10,201 = 30,301, so 10,30,301;
 *   Tripadi, ₹4,22,30,000 at 9%, 12 months added: 12,81,224 + 26,80,241 = 39,61,465, so 4,61,91,465;
 *   the rate in effect, interest added each month: 1.0075^12 − 1 = 9.3807% at 9%, 1.01^12 − 1 = 12.6825% at 12%.
 */
import { describe, expect, it } from 'vitest';
import { amortization, type Amortization, type LoanInput } from '../engine/dscr';

const ok = (a: ReturnType<typeof amortization>) => {
  if (!('months' in a)) throw new Error(JSON.stringify(a));
  return a as Amortization;
};
const SMALL: LoanInput = { amount: 1000000, ratePct: 12, disbursed: '2026-01', moratoriumMonths: 3, instalments: 24, frequency: 'monthly', style: 'emi', holidayInterest: 'added' };
const TRIPADI: LoanInput = { amount: 42230000, ratePct: 9, disbursed: '2026-12', moratoriumMonths: 12, instalments: 108, frequency: 'monthly', style: 'emi', holidayInterest: 'added' };

describe('the moratorium\'s added interest (DSCR8 B1)', () => {
  it('the small case', () => {
    const h = ok(amortization(SMALL)).holiday!;
    expect(h.added).toBeCloseTo(30301, 6);
    expect(h.repay).toBeCloseTo(1030301, 6);
    expect(h.effectivePct).toBeCloseTo(12.682503, 5);
  });
  it('Tripadi', () => {
    const h = ok(amortization(TRIPADI)).holiday!;
    expect(Math.round(h.added)).toBe(3961465);
    expect(Math.round(h.repay)).toBe(46191465);
    expect(h.effectivePct).toBeCloseTo(9.380690, 5);
  });
  it('none when the moratorium\'s interest is paid, or there is no moratorium', () => {
    expect(ok(amortization({ ...SMALL, holidayInterest: 'paid' })).holiday).toBeUndefined();
    expect(ok(amortization({ ...SMALL, moratoriumMonths: 0 })).holiday).toBeUndefined();
  });
});
