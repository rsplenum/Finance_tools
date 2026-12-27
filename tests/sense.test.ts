import { describe, expect, it } from 'vitest';
import { parseAmount } from '../engine/parse';
import { senseOf } from '../engine/sense';
import { houseOf, leastBuiltSqm, R } from '../engine/architect';
import { senseAt, kindOf } from '../site/src/sense';
import { areaSense, plotSense, EMPTY_PLAN } from '../site/src/estimate/plan-state';

// EDGE2 (ledger UX-49.2, UX-49.3): a box reads what people type, and says at once what alone makes the case absurd.
// Each expected figure below is worked by hand in its comment, apart from the parser.

describe('every box reads lakh and crore words, commas and pasted text', () => {
  it.each([
    ['1 crore 20 lakh', 12_000_000], // 1 × 1,00,00,000 + 20 × 1,00,000
    ['2 lakh 50 thousand and 300', 250_300], // 2,00,000 + 50,000 + 300
    ['1,50,000/-', 150_000], // the cheque's /- dropped
    ['25 lakhs only', 2_500_000], // 25 × 1,00,000
    ['Rs. 25,00,000/-', 2_500_000],
    ['INR 5,000 only', 5_000],
    ['Rupees 5000 only', 5_000],
    ['₹25L', 2_500_000],
    ['12 L', 1_200_000], // a no-break space pasted from a sheet
    ['25 crs', 250_000_000], // 25 × 1,00,00,000
    ['1 cr 20 l.', 12_000_000],
    ['12,34,56,789', 123_456_789],
    ['−5', -5], // a minus sign pasted from a document
    ['50 thousand', 50_000],
  ])('%s reads as %d', (typed, v) => expect(parseAmount(typed, true)).toBe(v));

  it('never guesses at words out of order or not a figure', () => {
    expect(parseAmount('20 lakh 1 crore', true)).toBeUndefined();
    expect(parseAmount('abc', true)).toBeUndefined();
  });
});

describe('a bare figure after a unit is never guessed (EDGE2 review)', () => {
  it('"2 lakh 50" and "1 cr 5" ask, rather than read as ₹2,00,050 or ₹1,00,00,005', () => {
    expect(parseAmount('2 lakh 50')).toBeUndefined();
    expect(parseAmount('1 cr 5')).toBeUndefined();
    expect(parseAmount('2 lakh 50 thousand')).toBe(250000); // 2 × 1,00,000 + 50 × 1,000
    expect(parseAmount('1 crore 20 lakh')).toBe(12000000); // 1 × 1,00,00,000 + 20 × 1,00,000
  });
});

describe('a figure that alone makes the case absurd is said with its likely slip', () => {
  it('a rate of 300% names 3%', () => {
    // 300 / 10 = 30 is not under 30; 300 / 100 = 3 is the first within [1, 30)
    const s = senseOf('rate', '300');
    expect(s?.level).toBe('check');
    expect(s?.text).toContain('type 3.');
  });
  it('a rate of 0.12 names 12% and 1.5 names the year’s 18%', () => {
    expect(senseOf('rate', '0.12')?.text).toContain('type 12.'); // 0.12 × 100
    expect(senseOf('rate', '1.5')?.text).toContain('type 18.'); // 1.5 × 12
    expect(senseOf('rate', '10.5')).toBeUndefined();
  });
  it('a bank loan under the repo rate is asked about once, softly; at it or over it says nothing', () => {
    expect(senseOf('loanRate', '5')).toEqual({ level: 'check', text: 'Interest rate 5% < RBI’s repo rate 6.00%. Banks price a loan above the rate RBI lends to them at. Is 5% right?' });
    expect(senseOf('loanRate', '1.5')?.text).toContain('type 18.'); // the month's rate still speaks first
    expect(senseOf('loanRate', '6')).toBeUndefined();
    expect(senseOf('rate', '5')).toBeUndefined();
  });
  it('a tenure of 0 years is wrong; 99 years names 8.25 as months', () => {
    expect(senseOf('years', '0')?.level).toBe('wrong');
    expect(senseOf('years', '99')?.text).toContain('type 8.25'); // 99 / 12 = 8.25
    expect(senseOf('years', '7')).toBeUndefined();
  });
  it('a tenure in months: nil is wrong, 7 names 84, half a month is wrong', () => {
    expect(senseOf('months', '0')?.level).toBe('wrong');
    expect(senseOf('months', '7')?.text).toContain('type 84'); // 7 × 12
    expect(senseOf('months', '84.5')?.level).toBe('wrong');
    expect(senseOf('months', '420')?.text).toContain('35 years'); // 420 / 12
  });
  it('sales of ₹1 asks for lakh or crore; ₹10¹³ asks for the zeros', () => {
    expect(senseOf('big', '1')?.text).toContain('type 1 L');
    expect(senseOf('big', '1,00,00,00,00,00,000')?.text).toContain('check the zeros'); // 10¹⁴
    expect(senseOf('big', '25 L')).toBeUndefined();
    expect(senseOf('amount', '-5 L')).toBeUndefined(); // a loss can be
    expect(senseOf('big', '-5')?.level).toBe('wrong');
    expect(senseOf('positive', '0')?.level).toBe('wrong');
  });
  it('a count takes whole numbers only, never rounded silently', () => {
    expect(senseOf('count', '2.5')?.text).toContain('type 2 or 3');
    expect(senseOf('count', '3')).toBeUndefined();
  });
  it('a home of 80 sq ft names sq m: 80 sq m is 861 sq ft', () => {
    // 80 × 10.7639 = 861.1
    expect(senseOf('sqft', '80')?.text).toContain('861 sq ft');
  });
  it('a part cannot pass the whole', () => {
    expect(senseOf('share', '120')?.level).toBe('wrong');
  });
});

describe('the boxes find their kind by id', () => {
  it.each([
    ['fld-tl-rate', 'rate'], ['fld-fd-rate', 'loanRate'], ['loan-0-rate', 'loanRate'], ['fld-proj-wcRate', 'loanRate'], ['cell-rate-0', 'rate'], ['fld-tenure', 'months'], ['years-in', 'years'], ['fld-floors', 'count'],
    ['fld-cma-0-sales', 'big'], ['fld-amount', 'positive'], ['fld-tl-moratorium', 'holiday'], ['fld-salesGrowth', 'growth'],
  ])('%s is a %s box', (id, kind) => expect(kindOf(id)).toBe(kind));
  it('a box with its own check says that, and `false` says nothing', () => {
    expect(senseAt('fld-tl-rate', '300')?.level).toBe('check');
    expect(senseAt('fld-tl-rate', '300', false)).toBeUndefined();
  });
});

describe('a house too small for its floors is said at the area box', () => {
  it('the least area holds the engine’s test at its edge, checked by a walk in steps', () => {
    for (const f of [1, 2, 3]) {
      const a = leastBuiltSqm(f, R.height.m)!;
      expect(houseOf(a + 1e-6, f, R.height.m).carpetSqm).toBeGreaterThanOrEqual((a + 1e-6) / 2);
      expect(houseOf(a - 0.01, f, R.height.m).carpetSqm).toBeLessThan((a - 0.01) / 2);
    }
    // One floor by hand: footprint 32.657, l = √(32.657 × 1.25) = 6.389, b = 5.111, walls 2 × 0.23 × 11.5 − 4 × 0.23² = 5.078,
    // stair well 2.5 × 4.5 = 11.25: carpet 32.657 − 16.328 = 16.329, half of 32.657.
    expect(leastBuiltSqm(1, R.height.m)!).toBeCloseTo(32.657, 2);
  });
  it('500 sq ft for G+1 names the 703 sq ft it needs', () => {
    // 65.315 sq m × 10.7639 = 703.04, rounded up
    const s = areaSense({ ...EMPTY_PLAN, kind: 'build', floors: 2, unit: 'sqft' } as never)('500');
    expect(s?.level).toBe('wrong');
    expect(s?.text).toContain('704 sq ft');
    expect(areaSense({ ...EMPTY_PLAN, kind: 'build', floors: 2, unit: 'sqft' } as never)('1200')).toBeUndefined();
  });
  it('a plot side narrower than a stair says the least', () => {
    expect(plotSense('sqft')('6')?.text).toContain('at least 10 ft'); // 3 m / 0.3048 = 9.84, up to 10
    expect(plotSense('sqm')('2')?.level).toBe('wrong');
    expect(plotSense('sqft')('30')).toBeUndefined();
  });
});
