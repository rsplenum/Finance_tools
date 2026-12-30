/** Base arithmetic, checked against textbook figures (not figures this code produced). */
import { describe, it, expect } from 'vitest';
import { between, emi, inr, leastWhole, words } from '../engine/util';
import { parseAmount, parseDate, parseMonth, parseSum } from '../engine/parse';

describe('loan maths', () => {
  it('EMI of Rs.10,00,000 at 12% for 12 months is Rs.88,848.79, rounded up to Rs.88,849', () => {
    expect(emi(1000000, 12, 12)).toBe(88849);
  });
});
describe('Indian formats', () => {
  it('lakh / crore grouping and words', () => {
    expect(inr(12345678)).toBe('1,23,45,678');
    expect(words(150000)).toMatch(/One Lakh Fifty Thousand/i);
  });
  it('70 L, 1.2 Cr, 7,00,000 and dd-mm-yyyy', () => {
    expect(parseAmount('70 L')).toBe(7000000);
    expect(parseAmount('1.2 Cr')).toBe(12000000);
    expect(parseAmount('7,00,000')).toBe(700000);
    expect(parseDate('13-11-1975')).toBe('1975-11-13');
    expect(parseDate('31-02-2026')).toBeUndefined();
  });
});
describe('months', () => {
  it('as a month field gives them, and as people type them', () => {
    expect(['2026-04', '04-2026', '4/2026', 'Apr 2026', 'april 2026', 'Sept. 2026'].map(parseMonth))
      .toEqual(['2026-04', '2026-04', '2026-04', '2026-04', '2026-04', '2026-09']);
    expect(['13-2026', 'Ap 2026', 'April', '2026'].map(parseMonth)).toEqual([undefined, undefined, undefined, undefined]);
  });
});
describe('the least whole step', () => {
  // The least n with n² ≥ 2,000 is 45 (44² = 1,936, 45² = 2,025), and next-door ends have nothing between them.
  it('finds it by halves', () => {
    expect(leastWhole(0, 1000, (n) => n * n >= 2000)).toBe(45);
    expect([between(4, 5), between(4, 6), between(4, 9)]).toEqual([undefined, 5, 6]);
  });
  it('ends past 2^53, where whole numbers stand 16 apart', () => {
    let tried = 0;
    const got = leastWhole(1e17, 3e17, (n) => { if (++tried > 200) throw new Error('it never ends'); return n >= 2e17; });
    expect(got).toBe(2e17);
    expect(tried).toBeLessThan(60);
  });
});

/** Several EMIs or salaries typed in one box (HLE1). 12,000 + 8,500 + 10,196: 20,500, then 30,696, added by hand. */
describe('a sum typed with plus signs', () => {
  it.each([
    ['12000+8500+10196', 30696], ['130000+75000', 205000], ['12,000 + 8,500 + ₹10,196', 30696], ['₹1,30,000 + ₹75,000', 205000],
    ['12000+8500+', 20500], ['+12000', 12000], ['12000++8500', 20500], ['12000', 12000], ['0+0', 0], ['1.3 L + 75000', 205000], ['0.1+0.2', 0.3],
  ])('%s is %d', (typed, sum) => expect(parseSum(typed)).toBe(sum));
  it.each(['', '   ', '+', '+ +', 'abc', '12000+abc', '12000+-500', '-12000', '12000-500', '12000*2', '1e9999', `12000+${'9'.repeat(400)}`, 'alert(1)+1', 'Infinity+1', 'NaN'])(
    'takes no figure from "%s"', (typed) => expect(parseSum(typed)).toBeUndefined());
});
