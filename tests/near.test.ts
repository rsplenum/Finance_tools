/**
 * How near is "near" (REV43d, Rahul 11-12-2026, D-POL-66): a ratio that misses its benchmark by less than 5% of it reads
 * "Near" in place of "Falls short", and still counts as a miss. Rahul's own example: against a DSCR benchmark of 1.25,
 * 1.19 to 1.24 is near. By hand: 5% of 1.25 = 0.0625, so the edge is 1.25 − 0.0625 = 1.1875 (again: 1.25 × 0.95 = 1.1875);
 * 1.19 ≥ 1.1875 is near, 1.18 < 1.1875 falls short. A ceiling the other way: at most 5, the edge 5 + 0.25 = 5.25 (5 × 1.05).
 * Figures are fictional (D-BIZ-02).
 */
import { describe, expect, it } from 'vitest';
import LEVELS from '../engine/data/ratios.json';
import { NEAR_PCT, isNear, ratioFigure, ratioRows, type Books } from '../engine/ratio-set';
import { nearCheck, type RatioCheck } from '../engine/ratios';
import { ratioAt, rowOf } from '../site/src/board-model';

const book = (o: Partial<Books> = {}): Books => ({
  fy: '2027-28', sales: 100, grossProfit: 30, ebitda: 20, coverProfit: 15, interest: 5, pbt: 10, pat: 7,
  currentAssets: 40, currentLiabilities: 20, outside: 50, termDebt: 30, netWorth: 25, tangibleWorth: 25, netBlock: 45, termLoans: 30, assets: 75, capitalEmployed: 55,
  stock: 10, stockBase: 70, debtors: 12, debtorBase: 100, creditors: 8, creditorBase: 70, ...o,
});

describe('the near share, dated in engine/data/ratios.json', () => {
  it('is Rahul’s 5%, with its source and date', () => {
    expect([LEVELS.near.pct, LEVELS.near.date, NEAR_PCT]).toEqual([5, '2026-12-11', 5]);
    expect(LEVELS.near.source).toMatch(/Rahul/);
  });
});

describe('isNear, against a floor and a ceiling', () => {
  it('at least 1.25: 1.19 to 1.24 near; 1.18, 1.1874 and anything that meets not', () => {
    expect([1.19, 1.1875, 1.2, 1.24, 1.2499].map((v) => isNear(v, 1.25, 'least'))).toEqual([true, true, true, true, true]);
    expect([1.18, 1.1874, 1.25, 1.3].map((v) => isNear(v, 1.25, 'least'))).toEqual([false, false, false, false]);
  });
  it('at most 5: 5.01 to 5.25 near; 5.26 and 5 not', () => {
    expect([5.01, 5.25].map((v) => isNear(v, 5, 'most'))).toEqual([true, true]);
    expect([5.26, 5, 4].map((v) => isNear(v, 5, 'most'))).toEqual([false, false, false]);
  });
});

describe('the ratios year by year (engine/ratio-set.ts)', () => {
  // Current ratio, at least 1.10 on a fresh loan: the edge 1.10 − 0.055 = 1.045. 21 ÷ 20 = 1.05 is near; 20.8 ÷ 20 = 1.04 is not.
  const cr = (years: Partial<Books>[]) => ratioRows(years.map((o, k) => book({ fy: `${2027 + k}-${28 + k}`, ...o })), 'report').find((r) => r.id === 'currentRatio')!;
  it('every miss near: the ratio reads near, its years marked, still counted short in', () => {
    const r = cr([{}, { currentAssets: 21 }]);
    expect([r.level, r.verdict, r.shortIn]).toEqual([1.1, 'near', ['2028-29']]);
    expect([r.years[1].below, r.years[1].near, r.years[0].near]).toEqual([true, true, undefined]);
  });
  it('one miss further off: the ratio falls short, though another year is near', () => {
    const r = cr([{ currentAssets: 21 }, { currentAssets: 20.8 }]);
    expect([r.verdict, r.shortIn, r.years.map((y) => !!y.near)]).toEqual(['short', ['2027-28', '2028-29'], [true, false]]);
  });
  it('TOL/TNW at most 5: 52.5 ÷ 10 = 5.25 near, 53 ÷ 10 = 5.30 falls short', () => {
    const tol = (outside: number) => ratioRows([book({ outside, tangibleWorth: 10 })], 'report').find((r) => r.id === 'tolTnw')!.verdict;
    expect([tol(52.5), tol(53), tol(50)]).toEqual(['near', 'short', 'meets']);
  });
  it('a figure prints on the side of the near edge it is on: 1.187 never as 1.19', () => {
    const row = { unit: 'times' as const, level: 1.25, at: 'least' as const };
    expect([ratioFigure(row, 1.187), ratioFigure(row, 1.19), ratioFigure(row, 1.2)]).toEqual(['1.187', '1.19', '1.20']);
  });
});

describe('a benchmark check (engine/ratios.ts) and its row on every tool (board-model)', () => {
  const head = { id: 'dscrLowest', label: 'DSCR in the lowest year', at: 'least', level: 1.25 } as const;
  const check = (o: Partial<RatioCheck>): RatioCheck => ({ ...head, fy: '2028-29', ...o }) as RatioCheck;
  it('the lowest DSCR 1.21 misses near; 1.10 misses; 1.30 meets', () => {
    expect([nearCheck(check({ worst: 1.21, meets: false })), nearCheck(check({ worst: 1.1, meets: false })), nearCheck(check({ worst: 1.3, meets: true }))]).toEqual([true, false, false]);
    expect(rowOf(check({ worst: 1.21, meets: false }))).toMatchObject({ verdict: 'misses', near: true, value: '1.21' });
    expect(rowOf(check({ worst: 1.1, meets: false })).near).toBeUndefined();
  });
  it('net worth at or below nil is never near', () => {
    expect(nearCheck({ ...check({ meets: false, why: 'tangible net worth is at or below nil in 2028-29' }), id: 'tolTnw', at: 'most', level: 5 })).toBe(false);
  });
  it('the average DSCR with a last part year is near on the lower of its two readings (D-POL-25)', () => {
    const avg = (worst: number, without: number) => nearCheck({ id: 'dscrAverage', label: 'Average DSCR', at: 'least', level: 1.5, worst, meets: false,
      without: { fy: '2032-33', average: without, meets: without >= 1.5, averageMeets: worst >= 1.5 } });
    // Edge 1.5 × 0.95 = 1.425: 1.43 is near, 1.40 is not.
    expect([avg(1.6, 1.43), avg(1.6, 1.4), avg(1.44, 1.7)]).toEqual([true, false, true]);
  });
  it('the printed figure keeps its near side: 1.187 against 1.25 prints 1.1870, never 1.19', () => {
    expect(ratioAt(1.187, check({ meets: false }))).toBe('1.1870');
    expect(ratioAt(1.21, check({ meets: false }))).toBe('1.21');
  });
});
