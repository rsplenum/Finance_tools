/**
 * The DSCR's steps fixed from the first screen (UXR1b, D20 of docs/rows/UXR1.md): before the audited year is answered the
 * bar shows the audited accounts' steps, so naming a year changes nothing in it; only "A new business" swaps them for the
 * plan and its growth. The walk itself (its figures, the examples) stays the plan's until the year is named.
 */
import { describe, expect, it } from 'vitest';
import { blankCase, walkOf, PLAN_WALK, writeFact } from '../site/src/dscr/worked';
import { BY_YEAR, stepLeft, stepOf, stepsOf, yearOpen } from '../site/src/dscr/steps';

const ids = (s: Parameters<typeof stepsOf>[0]) => stepsOf(s).map((x) => x.id);
const c = blankCase('2026-11');

describe('the DSCR bar before and after the year (D20)', () => {
  it('names the same steps before a year is answered as after an audited year', () => {
    expect(yearOpen(c.s)).toBe(true);
    expect(ids(c.s)).toEqual(['who', 'fy', 'sizing', 'pl', 'lb', 'ahead', 'running', 'loan', 'repay']);
    expect(ids({ ...c.s, latestFy: '2025-26', newBusiness: false })).toEqual(ids(c.s));
  });
  it('swaps to the plan and its growth only for a new business', () => {
    expect(ids({ ...c.s, newBusiness: true })).toEqual(['who', 'fy', 'plan', 'growth', 'running', 'loan', 'repay']);
  });
  it('keeps the walk the plan’s until the year is named, as the examples use it', () => {
    expect(walkOf(c.s)).toEqual(PLAN_WALK);
    expect(stepOf(c.s, 'profit')).toBe('fy');
  });
  it('never ticks a step of the accounts before their year', () => {
    for (const st of stepsOf(c.s).filter((x) => BY_YEAR.includes(x.id))) expect(stepLeft(c, st)).toBeGreaterThan(0);
    const named = { ...c, s: writeFact(c.s, 'fy', '2025-26') };
    expect(yearOpen(named.s)).toBe(false);
    expect(ids(named.s)).toEqual(ids(c.s));
  });
});
