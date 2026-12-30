/**
 * The guides' calculators' sentences (SAY-ALL, engine/say-guides.ts). Every need, sum and gap below is worked by hand in
 * the comment beside it, apart from the function that writes the sentence.
 */
import { describe, expect, it } from 'vitest';
import { leanMonths, lowestYear, monthLeft, monthsOf, yearLeft } from '../engine/say-guides';
import { inr } from '../engine/util';

const show = (n: number) => `₹${inr(Math.round(n))}`;

describe('the lowest year of a loan', () => {
  const base = { year: 2, due: 4_00_000, level: 1.25, show };
  it('says the need, the cash and what is to spare', () => {
    // 4,00,000 × 1.25 = 5,00,000; 6,00,000 − 5,00,000 = 1,00,000.
    expect(lowestYear({ ...base, cash: 6_00_000 })).toBe('Year 2 has the lowest DSCR. A DSCR of 1.25 needs ₹5,00,000 of cash, and the year has ₹6,00,000, so ₹1,00,000 is to spare.');
  });
  it('says both ways to close a shortfall', () => {
    // 5,00,000 − 4,00,000 = 1,00,000 short; cash of 4,00,000 bears 4,00,000 ÷ 1.25 = 3,20,000, 20% under 4,00,000.
    expect(lowestYear({ ...base, cash: 4_00_000 })).toBe('Year 2 has ₹4,00,000 of cash, but a DSCR of 1.25 needs ₹5,00,000, so it is ₹1,00,000 short. Increase the year’s cash by that much, or reduce its debt service of ₹4,00,000 by 20.0%.');
  });
  it('offers no cut in the debt service to a year with no cash, and no ₹0 at the level itself', () => {
    expect(lowestYear({ ...base, cash: 0 })).toBe('Year 2 has no cash, but a DSCR of 1.25 needs ₹5,00,000, so it is ₹5,00,000 short. Increase the year’s cash by that much.');
    expect(lowestYear({ ...base, cash: 5_00_000 })).toContain('it has exactly enough.');
  });
});

describe('a month’s surplus', () => {
  it('sets the EMI, the fee and the drawings against it', () => {
    // 11,000 + 500 + 15,000 = 26,500; 30,000 − 26,500 = 3,500; 26,500 − 20,000 = 6,500.
    const m = { emi: 11_000, fee: 500, drawings: 15_000, show };
    expect(monthLeft({ ...m, surplus: 30_000 })).toBe('The EMI, the fee and the drawings take ₹26,500 per month out of the surplus of ₹30,000, so ₹3,500 is left.');
    expect(monthLeft({ ...m, surplus: 20_000 })).toBe('The EMI, the fee and the drawings take ₹26,500 per month, but the surplus is ₹20,000, so the business is short by ₹6,500 every month. Borrow less, or take a longer tenure to lower the EMI.');
    expect(monthLeft({ ...m, surplus: 0 })).toContain('the surplus is nil, so the business is short by the full ₹26,500 every month. It must earn more before it can pay an EMI.');
  });
  it('names no drawings where there are none', () => {
    expect(monthLeft({ emi: 11_000, fee: 500, drawings: 0, surplus: 11_500, show })).toBe('The EMI and the fee take ₹11,500 per month out of the surplus of ₹11,500, so nothing is left.');
  });
});

describe('a year’s sales', () => {
  const y = { contribution: 18_00_000, show };
  it('says each amount it takes away', () => {
    // 18,00,000 − 10,00,000 = 8,00,000; less 5,00,000 leaves 3,00,000; less 9,50,000 is 1,50,000 short.
    expect(yearLeft({ ...y, fixed: 10_00_000, instalments: 5_00_000 })).toBe('Today’s sales leave ₹8,00,000 per year after the fixed cash costs. The loan instalments take ₹5,00,000, so ₹3,00,000 is left. Tax and drawings are not counted.');
    expect(yearLeft({ ...y, fixed: 10_00_000, instalments: 9_50_000 })).toContain('the loan instalments are ₹9,50,000, so the business is short by ₹1,50,000.');
  });
  it('says when the fixed costs alone are not covered', () => {
    // 20,00,000 − 18,00,000 = 2,00,000.
    expect(yearLeft({ ...y, fixed: 20_00_000, instalments: 5_00_000 })).toBe('Today’s sales leave ₹18,00,000 per year after the variable costs, but the fixed cash costs are ₹20,00,000, so the business is ₹2,00,000 short, and the loan instalments of ₹5,00,000 are still to be paid. Tax and drawings are not counted.');
  });
  it('says when there is no loan', () => expect(yearLeft({ ...y, fixed: 10_00_000, instalments: 0 })).toContain('There are no loan instalments.'));
});

describe('months', () => {
  it('names one month, two months and a run', () => {
    const l = { need: 16_000, year: 2_00_000, show, first: 'July', last: 'August' };
    expect(leanMonths({ ...l, short: 1, last: 'July' })).toContain('July falls below the break-even line. It leaves ₹16,000');
    expect(leanMonths({ ...l, short: 2 })).toContain('2 months fall below the break-even line, July and August. Together they leave');
    expect(leanMonths({ ...l, short: 3, first: 'June' })).toContain(', June to August.');
    expect(leanMonths({ ...l, short: 3 })).toContain('must set aside that much cash from its busy months');
    // A year that ends 90,000 short has no busy months to save from, however few its lean months are.
    expect(leanMonths({ ...l, short: 3, year: -90_000 })).toBe('3 months fall below the break-even line, July to August. Over the whole year the costs and the EMI are ₹90,000 more than the sales, so the other months do not earn enough to cover them. The owner must bring in that much, fill more rooms or raise the tariff.');
    expect(leanMonths({ ...l, short: 12, year: -90_000 })).toContain('Every month falls below the break-even line. Over the whole year the costs and the EMI are ₹90,000 more');
    expect([monthsOf({ from: 24, to: 24 }), monthsOf({ from: 1, to: 10 })]).toEqual(['month 24', 'months 1 to 10']);
  });
});
