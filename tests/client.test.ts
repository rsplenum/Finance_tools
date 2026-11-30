import { describe, expect, it } from 'vitest';
import { bookBars, pastLinesOf, profitOf, type YearHeads } from '../engine/client';

/*
 * Fictional case K (tests/cma.test.ts, C1), the steel furniture company, its three audited years in lakh. Profit before
 * tax by hand, line by line (sales + other income − materials − other direct − employees − SGA − depreciation − both
 * interests), and checked against the case's own rule that its tax is a quarter of that profit:
 *   2023-24: 302 − (195 + 30 + 20 + 15 + 6 + 5 + 3 = 274) = 28 L; tax 7 L = 28 ÷ 4.
 *   2024-25: 347 − (224 + 34 + 22 + 17 + 6 + 6 + 3 = 312) = 35 L; tax 8.8 L ≈ 35 ÷ 4 = 8.75.
 *   2025-26: 393 − (253 + 39 + 25 + 19 + 7 + 7 + 2.5 = 352.5) = 40.5 L; tax 10.1 L ≈ 40.5 ÷ 4 = 10.125.
 */
const L = 100000;
const K: Record<number, Record<string, number>> = {
  2023: { sales: 300, otherIncome: 2, materials: 195, otherDirect: 30, employees: 20, sga: 15, depreciation: 6, wcInterest: 5, tlInterest: 3, tax: 7, drawings: 12 },
  2024: { sales: 345, otherIncome: 2, materials: 224, otherDirect: 34, employees: 22, sga: 17, depreciation: 6, wcInterest: 6, tlInterest: 3, tax: 8.8, drawings: 15 },
  2025: { sales: 390, otherIncome: 3, materials: 253, otherDirect: 39, employees: 25, sga: 19, depreciation: 7, wcInterest: 7, tlInterest: 2.5, tax: 10.1, drawings: 18 },
};
const year = (y: number): YearHeads => Object.fromEntries(Object.entries(K[y]).map(([h, v]) => [h, Math.round(v * L)])) as YearHeads;

/** A second computation apart from the engine: in whole paise, as BigInt, from the same lines. */
const byPaise = (f: Record<string, number>) => {
  const p = (h: string) => BigInt(Math.round(f[h] * L * 100));
  return Number(p('sales') + p('otherIncome') - p('materials') - p('otherDirect') - p('employees') - p('sga') - p('depreciation') - p('wcInterest') - p('tlInterest')) / 100;
};

describe('a client’s books: profit before tax, worked twice', () => {
  it('case K’s three audited years: 28 L, 35 L and 40.5 L, as worked by hand', () => {
    const hand = { 2023: 28 * L, 2024: 35 * L, 2025: 40.5 * L };
    for (const y of [2023, 2024, 2025] as const) {
      const p = profitOf(year(y));
      expect(p).toEqual({ pbt: hand[y] });
      expect(byPaise(K[y])).toBe(hand[y]);
    }
  });

  it('a loss year stays a loss: costs above sales give a profit below nil', () => {
    const f = { ...year(2023), materials: 290 * L };
    // 302 − (290 + 30 + 20 + 15 + 6 + 5 + 3 = 369) = −67 L.
    expect(profitOf(f)).toEqual({ pbt: -67 * L });
    expect(byPaise({ ...K[2023], materials: 290 })).toBe(-67 * L);
  });

  it('crores beside thousands: 125 crore of sales and 4,500 of other income, to the rupee', () => {
    const f: YearHeads = { sales: 1_25_00_00_000, otherIncome: 4500, materials: 1_00_00_00_000, otherDirect: 5_00_00_000, employees: 3_00_00_000, sga: 2_00_00_000,
      depreciation: 1_50_00_000, wcInterest: 1_20_00_000, tlInterest: 80_00_000, tax: 2_50_00_000 };
    // 125,00,04,500 − (100 + 5 + 3 + 2 + 1.5 + 1.2 + 0.8 = 113.5 crore) = 11,50,04,500.
    expect(profitOf(f)).toEqual({ pbt: 11_50_04_500 });
    expect(byPaise(Object.fromEntries(Object.entries(f).map(([h, v]) => [h, (v as number) / L])))).toBe(11_50_04_500);
  });

  it('a line not typed is never 0: the profit waits and names what it needs', () => {
    const { tlInterest: _, ...f } = year(2025);
    expect(profitOf(f)).toEqual({ needs: ['tlInterest'] });
    const { tax: __, ...g } = year(2025);
    expect(profitOf(g)).toEqual({ needs: ['tax'] });
  });

  it('the DSCR’s lines: the profit worked, tax, depreciation and the two interests as typed; no principal', () => {
    expect(pastLinesOf(year(2025))).toEqual({ pbt: 40.5 * L, tax: 10.1 * L, depreciation: 7 * L, interestTL: 2.5 * L, interestOther: 7 * L });
    expect(pastLinesOf({ sales: 10 * L })).toEqual({});
  });

  it('a bar a year, oldest first; a year without its lines has its sales alone', () => {
    const bars = bookBars({ 2025: year(2025), 2023: year(2023), 2024: { sales: 345 * L } });
    expect(bars).toEqual([{ year: 2023, sales: 300 * L, pbt: 28 * L }, { year: 2024, sales: 345 * L }, { year: 2025, sales: 390 * L, pbt: 40.5 * L }]);
  });
});
