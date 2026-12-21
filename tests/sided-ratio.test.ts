/**
 * A ratio printed beside its benchmark keeps its side (Rahul, 21-12-2026, PR #682): a DSCR of 1.249 against 1.25 misses,
 * so it must never print a red "1.25". Worked by hand: 1.249 × 100 = 124.9, floored 124, so 1.24; 1.25 meets and prints
 * 1.25; 1.256 meets and rounds as usual to 1.26. For "at most" ratios the mirror: 3.004 against 3.00 is 300.4, ceiled 301.
 */
import { describe, expect, it } from 'vitest';
import { sidedRatio } from '../site/src/report/industry-view';

describe('sidedRatio', () => {
  it('prints a failing 1.249 as 1.24, never 1.25, against a 1.25 benchmark', () => {
    expect(sidedRatio(1.249, 1.25)).toBe('1.24');
    expect(sidedRatio(1.2451, 1.25)).toBe('1.24');
    expect(sidedRatio(1.2499999, 1.25)).toBe('1.24');
  });
  it('prints 1.25 when it meets 1.25, and rounds a meeting figure as usual', () => {
    expect(sidedRatio(1.25, 1.25)).toBe('1.25');
    expect(sidedRatio(1.256, 1.25)).toBe('1.26');
    expect(sidedRatio(1.244, 1.25)).toBe('1.24');
  });
  it('rounds as usual with no benchmark', () => {
    expect(sidedRatio(1.249)).toBe('1.25');
  });
  it('keeps an "at most" ratio above its cap: 3.004 against 3.00 prints 3.01', () => {
    expect(sidedRatio(3.004, 3, 'most')).toBe('3.01');
    expect(sidedRatio(3, 3, 'most')).toBe('3.00');
    expect(sidedRatio(2.996, 3, 'most')).toBe('3.00');
  });
});
