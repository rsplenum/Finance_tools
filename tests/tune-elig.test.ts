import { describe, expect, it } from 'vitest';
import { TUNE, affordTop, emisInAll, loanTop, rateOf, spreadEmis, yearsTop } from '../engine/tune-elig';

// Worked by hand (Rahul's rule 15: figures from outside the model). Each split is checked a second way: the parts add
// to the total asked, and no loan pays more than it did.
describe('the eligibility tuning: existing EMIs moved together', () => {
  it('keeps each loan’s share: 12,000 + 8,000 + 5,000 moved to 10,000 is 4,800 + 3,200 + 2,000', () => {
    // 10,000 / 25,000 = 0.4 of each: 4,800, 3,200, 2,000.
    expect(spreadEmis([12000, 8000, 5000], 10000)).toEqual([4800, 3200, 2000]);
  });
  it('gives the last loan what rounding leaves: three of 10,000 moved to 10,000 is 3,333 + 3,333 + 3,334', () => {
    const parts = spreadEmis([10000, 10000, 10000], 10000) as number[];
    expect(parts).toEqual([3333, 3333, 3334]);
    expect(parts[0] + parts[1] + parts[2]).toBe(10000);
  });
  it('adds to the total at every step of the slider, and never raises a loan', () => {
    const was = [18250, 6400, undefined, 3999];
    for (let to = 0; to <= emisInAll(was); to += TUNE.emiStep) {
      const parts = spreadEmis(was, to);
      expect(emisInAll(parts)).toBe(to);
      parts.forEach((x, k) => { if (was[k] === undefined) expect(x).toBeUndefined(); else expect(x as number).toBeLessThanOrEqual(was[k] as number); });
    }
  });
  it('leaves a loan with no EMI alone, and a case with none unchanged', () => {
    expect(spreadEmis([undefined, 5000, 0], 2500)).toEqual([undefined, 2500, 0]);
    expect(spreadEmis([undefined, 0], 1000)).toEqual([undefined, 0]);
  });
  it('holds the total between nil and what is paid now', () => {
    expect(spreadEmis([6000, 4000], 99999)).toEqual([6000, 4000]);
    expect(spreadEmis([6000, 4000], -5)).toEqual([0, 0]);
  });
  it('adds the existing EMIs: 12,000 + 8,000 + none + 5,000 is 25,000', () => {
    expect(emisInAll([12000, 8000, undefined, 5000])).toBe(25000);
  });
});

describe('the eligibility tuning: how far each slider reaches', () => {
  it('the loan: 1.2 times the larger of the loan in mind and the maximum, up to the next lakh', () => {
    // 42,00,000 x 1.2 = 50,40,000, so 51,00,000; 30,00,000 x 1.2 = 36,00,000 exactly.
    expect(loanTop(3000000, 4200000)).toBe(5100000);
    expect(loanTop(3000000, 1000000)).toBe(3600000);
    expect(loanTop(undefined, 0)).toBe(20000);
  });
  it('the tenure: whole years of the engine’s longest, else the loan’s own, else forty', () => {
    expect(yearsTop(359, 30)).toBe(29);
    expect(yearsTop(240, undefined)).toBe(20);
    expect(yearsTop(7, 5)).toBe(5);
    expect(yearsTop(undefined, undefined)).toBe(40);
  });
  it('the affordable EMI: twice what was typed, or the surplus up to the next thousand', () => {
    expect(affordTop(20000, 31250)).toBe(40000);
    expect(affordTop(10000, 31250)).toBe(32000);
  });
  it('the rate: two places of a per cent', () => {
    expect(rateOf(8.749999)).toBe(8.75);
    expect(rateOf(9.1)).toBe(9.1);
  });
});
