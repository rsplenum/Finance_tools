/**
 * The project report preview's sliders (PAPER1): their reach and the few sums around the engine's answer, against
 * figures worked by hand in the comments. Nothing here is a figure of the report: the engine answers each value.
 */
import { describe, expect, it } from 'vitest';
import { aboveMost, fillOf, markAt, metOf, reaches, upTo, useAt, withstands, yearsIn } from '../engine/tune-report';

const RULES = { rate: [7, 16] as [number, number], holidayMost: 24, yearsLongest: 10, useMost: 90 };
const FROM = { amount: 1800000, largest: 2450000, years: 5, limit: 377556, limitTyped: 0, sales: 6000000, fixed: 84000, cash: 100000, collateral: 0 };

describe('the report sliders’ reach', () => {
  it('raises to the next whole step', () => {
    expect(upTo(1440000, 100000)).toBe(1500000);
    expect(upTo(1500000, 100000)).toBe(1500000);
    expect(upTo(0, 1000)).toBe(0);
  });

  it('reaches past the largest loan, to the next lakh', () => {
    // max(18,00,000, min(24,50,000, 36,00,000)) = 24,50,000; x 1.2 = 29,40,000; the next lakh is 30,00,000.
    expect(reaches(FROM, RULES).amount).toEqual([100000, 3000000, 10000]);
  });

  it('counts the largest loan only up to twice the loan asked', () => {
    // min(90,00,000, 36,00,000) = 36,00,000; x 1.2 = 43,20,000; the next lakh is 44,00,000.
    expect(reaches({ ...FROM, largest: 9000000 }, RULES).amount[1]).toBe(4400000);
  });

  it('keeps the rules’ own limits for the rate, the moratorium, the years and the use of capacity', () => {
    const r = reaches(FROM, RULES);
    expect(r.rate).toEqual([7, 16, 0.05]);
    expect(r.holiday).toEqual([0, 24, 1]);
    expect(r.years).toEqual([1, 10, 1]);
    expect(r.use).toEqual([20, 90, 1]);
    // A loan already longer than the rule's longest keeps its own years in reach.
    expect(reaches({ ...FROM, years: 12 }, RULES).years[1]).toBe(12);
  });

  it('reaches half and 1.6 times the sales, half and 1.5 times the fixed costs', () => {
    const r = reaches(FROM, RULES);
    expect(r.sales).toEqual([3000000, 9600000, 10000]); // 60,00,000 x 0.5 and x 1.6
    expect(r.fixed).toEqual([42000, 126000, 1000]); // 84,000 x 0.5 and x 1.5
    // 3,77,556 x 1.5 = 5,66,334; the next lakh is 6,00,000.
    expect(r.wclimit).toEqual([0, 600000, 5000]);
    expect(r.cash).toEqual([0, 500000, 5000]);
    // 18,00,000 x 0.5 = 9,00,000; and 18,00,000 x 1.5 = 27,00,000.
    expect(r.unsecured[1]).toBe(900000);
    expect(r.collateral[1]).toBe(2700000);
  });

  it('gives a blank case a reach to start from', () => {
    const r = reaches({ amount: 0, largest: 0, years: 0, limit: 0, limitTyped: 0, sales: 0, fixed: 0, cash: 0, collateral: 0 }, RULES);
    expect(r.amount).toEqual([100000, 200000, 10000]); // 1,00,000 x 1.2 = 1,20,000; the next lakh is 2,00,000
    expect(r.sales).toEqual([0, 100000, 10000]);
    expect(r.fixed).toEqual([0, 10000, 1000]);
  });
});

describe('the sums around the answer', () => {
  it('moves a plan’s use of capacity by its first year, held at the most', () => {
    // 75/60 = 1.25: 60 -> 75, 70 -> 87.5, 80 -> 100, held at 90.
    expect(useAt([60, 70, 80], 75, 90)).toEqual([75, 87.5, 90]);
    // A plan that already runs past the most keeps its own top: 95 x (30/60) = 47.5.
    expect(useAt([60, 95], 30, 90)).toEqual([30, 47.5]);
    expect(useAt([], 55, 90)).toEqual([55]);
  });

  it('counts the benchmarks met', () => {
    expect(metOf(8, 0)).toBe(8);
    expect(metOf(8, 4)).toBe(4);
  });

  it('says what the promoters bring beyond their most, nil within a rupee', () => {
    expect(aboveMost(1133403, 1000000)).toBe(133403);
    expect(aboveMost(1000000.6, 1000000)).toBe(0);
    expect(aboveMost(1133403, undefined)).toBe(0);
  });

  it('shares a bad-year case by how far the plan holds', () => {
    expect(withstands(12, 20)).toBe(0.6);
    expect(withstands(30, 20)).toBe(1);
    expect(withstands(undefined, 20)).toBe(0);
    expect(withstands(5, 0)).toBe(0);
  });

  it('places a mark from the left, a maximum from the right', () => {
    expect(markAt(70, 'least')).toBe(70);
    expect(markAt(70, 'most')).toBe(30);
  });

  it('fills a slider within its reach', () => {
    expect(fillOf(1800000, 100000, 3000000)).toBeCloseTo(17 / 29, 12);
    expect(fillOf(5, 5, 5)).toBe(0);
    expect(fillOf(9, 1, 5)).toBe(1);
  });

  it('reads months as whole years', () => {
    expect(yearsIn(120)).toBe(10);
    expect(yearsIn(84)).toBe(7);
  });
});
