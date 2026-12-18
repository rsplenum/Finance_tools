/**
 * The home loan sliders (SLIDE1): every figure worked again apart from the engine (CLAUDE.md 15).
 *
 * The public worked example: ₹10,00,000 at 10% a year over 20 years has an EMI of ₹9,650.22 (the textbook annuity,
 * P·r·(1+r)^n / ((1+r)^n − 1), r = 10/1200, n = 240; quoted by banks' EMI pages), so ₹9,651 to the rupee above, and
 * interest of 9,650.2163 × 240 − 10,00,000 = ₹13,16,052 (to the rupee; the month-by-month run below agrees).
 * RBI's bands (eligibility.json rbiLtv): a ₹40 lakh home lends 80%, ₹32 lakh (90% would pass the ₹30 lakh band's top).
 * The least home for ₹39,19,000: above ₹30 lakh, so 80%: 39,19,000 ÷ 0.8 = 48,98,750, to the thousand above 48,99,000,
 * whose 80% is 39,19,200, floored to 39,19,000; 48,98,000 lends only 39,18,000.
 * Tenure to 75: born June 1980, on 18-12-2026 there are 28 years 6 months to June 2055: 28 years.
 */
import { describe, expect, it } from 'vitest';
import { ageOn, downAfterValue, homeSliderAnswer, leastHome, maxYearsFor, presetFrom } from '../engine/home-sliders';

/** The interest month by month at a level payment, apart from the engine. */
const interestRun = (P: number, ratePct: number, n: number, pay: number) => { let b = P, s = 0; for (let k = 0; k < n; k++) { const i = (b * ratePct) / 1200; s += i; b += i - pay; } return s; };
const rich = { monthly: 200000, years: 20, ratePct: 10, foirPct: 50, otherEmi: 0 };

describe('homeSliderAnswer', () => {
  it('meets the public worked example when the down payment sets the loan', () => {
    const a = homeSliderAnswer({ ...rich, value: 1250000, down: 250000 })!;
    expect([a.loan, a.sets, a.emi, a.months, a.downNeeded]).toEqual([1000000, 'down', 9651, 240, 250000]);
    expect(a.interest).toBe(1316052);
    expect(Math.abs(a.interest - interestRun(1000000, 10, 240, 9650.216))).toBeLessThan(2);
  });
  it('takes RBI’s ceiling when it is the least, and asks the rest as down payment', () => {
    const a = homeSliderAnswer({ ...rich, value: 4000000, down: 0 })!;
    expect([a.loan, a.sets, a.byRbi, a.rbiPct, a.downNeeded]).toEqual([3200000, 'rbi', 3200000, 80, 800000]);
  });
  it('takes the salary’s loan when it is the least', () => {
    const a = homeSliderAnswer({ monthly: 50000, years: 30, ratePct: 8.45, foirPct: 60, otherEmi: 0, value: 10000000, down: 1000000 })!;
    expect([a.loan, a.sets, a.downNeeded]).toEqual([3919000, 'salary', 6081000]);
  });
  it('gives no loan when the down payment covers the home', () => {
    const a = homeSliderAnswer({ ...rich, value: 2000000, down: 2000000 })!;
    expect([a.loan, a.emi, a.interest, a.sets]).toEqual([0, 0, 0, 'none']);
  });
});

describe('the tenure to 75 and the home', () => {
  it('counts the years to the month of the 75th birthday, within 30', () => {
    expect(maxYearsFor('1980-06-15', '2026-12-18')).toBe(28);
    expect(maxYearsFor('1995-01-01', '2026-12-18')).toBe(30);
    expect(maxYearsFor('1952-01-01', '2026-12-18')).toBeUndefined();
    expect(ageOn('1980-06-15', '2026-12-18')).toBe(46);
  });
  it('finds the least home that lends the whole loan', () => expect(leastHome(3919000)).toBe(4899000));
});

describe('presetFrom', () => {
  const b = { years: 30, ratePct: 8.45, foirPct: 60, otherEmi: 0 };
  it('starts a ₹50,000 salary at its loan on the least home', () => expect(presetFrom({ salary: 50000 }, b)).toEqual({ ...b, monthly: 50000, value: 4899000, down: 980000 }));
  // ₹50 lakh: 80% band, 50,00,000 ÷ 0.8 = 62,50,000; the salary the ₹50 lakh page quotes at FOIR 60% (tests/answer-sliders.test.ts).
  it('starts a ₹50 lakh loan at the salary it needs', () => expect(presetFrom({ loan: 5000000 }, b)).toEqual({ ...b, monthly: 63782, value: 6250000, down: 1250000 }));
  it('starts a ₹1 crore home at RBI’s 75%', () => expect(presetFrom({ home: 10000000 }, b)?.down).toBe(2500000));
});

describe('downAfterValue', () => {
  // ₹9,80,000 down on ₹48,99,000 is 20.004%; on ₹5,00,000 that is 1,00,020.4, to the thousand below ₹1,00,000.
  it('keeps the share when the value drops under the down payment', () => expect(downAfterValue(980000, 4899000, 500000)).toBe(100000));
  it('leaves the down payment alone while it stays below the value', () => expect(downAfterValue(980000, 4899000, 2000000)).toBe(980000));
  it('keeps a whole-price down payment whole', () => expect(downAfterValue(4899000, 4899000, 500000)).toBe(500000));
});
