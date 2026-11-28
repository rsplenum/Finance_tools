/**
 * Where a balance sheet's gap most likely is (CMA4, engine/cma-gap.ts). Case G is fictional, worked by hand, balanced:
 *   Liabilities: capital 18,75,000 + reserves 14,62,000 + promoters' loans 4,85,000 + term loans 21,36,000 (of which
 *   3,84,000 due within 12 months) + bank borrowing 26,48,000 + creditors 13,27,000 + other 2,91,000 = 1,02,24,000.
 *   Assets: fixed 31,56,000 + non-current 2,17,000 + stock 29,83,000 + debtors 27,64,000 + cash 3,49,000 + other 7,55,000
 *   = 1,02,24,000.
 *   Its year: sales 1,94,60,000 + other income 38,000 less costs 1,77,45,000 (1,21,47,000 + 19,26,000 + 15,84,000 +
 *   11,93,000 + 4,12,000 + 2,87,000 + 1,96,000) less tax 3,48,000 = net profit 14,05,000; less drawings 1,20,000, kept
 *   12,85,000.
 * Each case below is case G with one slip, its sides and its slips worked by hand and again by a separate exact-fraction
 * script that searches every slip on its own (the CMA4 session's scratch check, gap.py): both agree on every list.
 */
import { describe, expect, it } from 'vitest';
import { gapOf } from '../engine/cma-gap';
import type { HeadId } from '../engine/cma';

const G: Record<HeadId, number> = {
  capital: 1875000, reserves: 1462000, promoterLoans: 485000, termLoans: 2136000, tlDue12: 384000, bankWc: 2648000, creditors: 1327000, otherCl: 291000,
  netBlock: 3156000, nonCurrent: 217000, stock: 2983000, debtors: 2764000, cash: 349000, otherCa: 755000,
  sales: 19460000, otherIncome: 38000, materials: 12147000, otherDirect: 1926000, employees: 1584000, sga: 1193000, depreciation: 412000,
  wcInterest: 287000, tlInterest: 196000, tax: 348000, drawings: 120000,
};
const slip = (change: Partial<Record<HeadId, number>>) => gapOf({ ...G, ...change });
const kinds = (change: Partial<Record<HeadId, number>>) => slip(change)?.slips.map((s) => [s.kind, s.head ?? s.amount]);

describe('the gap finder (CMA4)', () => {
  it('finds nothing in a sheet that balances, or before every head is in', () => {
    expect(gapOf(G)).toBeUndefined();
    const { cash: _, ...short } = G;
    expect(gapOf(short)).toBeUndefined();
  });

  it('the instalments due within 12 months typed again in the other current liabilities', () => {
    // Other 2,91,000 + 3,84,000 = 6,75,000: liabilities 1,06,08,000, the assets 3,84,000 less.
    const g = slip({ otherCl: 675000 });
    expect([g?.assets, g?.liabilities, g?.diff]).toEqual([10224000, 10608000, -384000]);
    expect(kinds({ otherCl: 675000 })).toEqual([['dueTwice', 'otherCl']]);
    expect(g?.slips[0].amount).toBe(384000);
  });

  it('the term loans typed without the part due within 12 months', () => {
    // 21,36,000 − 3,84,000 = 17,52,000: liabilities 98,40,000, the assets 3,84,000 more.
    expect(slip({ termLoans: 1752000 })?.diff).toBe(384000);
    expect(kinds({ termLoans: 1752000 })).toEqual([['dueLeftOut', 'termLoans']]);
  });

  it('the reserves typed before the year’s profit kept went in', () => {
    // 14,62,000 − 12,85,000 = 1,77,000: liabilities 89,39,000, the assets 12,85,000 more, the profit kept.
    const g = slip({ reserves: 177000 });
    expect(g?.diff).toBe(1285000);
    expect(kinds({ reserves: 177000 })).toEqual([['profitLeftOut', 'reserves']]);
    expect(g?.slips[0].amount).toBe(1285000);
    // The same profit counted twice: 14,62,000 + 12,85,000 = 27,47,000.
    expect(kinds({ reserves: 2747000 })).toEqual([['profitTwice', 'reserves']]);
  });

  it('an overdraft typed as cash: a figure on the wrong side, the gap twice it', () => {
    // The bank account overdrawn by 3,49,000, typed as cash, the borrowing 26,48,000 typed without it (22,99,000); the
    // true sheet has no cash and other current assets of 11,04,000. Assets 1,05,73,000, liabilities 98,75,000: 6,98,000.
    const change = { otherCa: 1104000, bankWc: 2299000 };
    expect([slip(change)?.assets, slip(change)?.liabilities, slip(change)?.diff]).toEqual([10573000, 9875000, 698000]);
    expect(kinds(change)).toEqual([['side', 'cash']]);
  });

  it('a figure counted twice: the cash inside other current assets as well', () => {
    // Other 7,55,000 + 3,49,000 = 11,04,000: assets 1,05,73,000, the gap 3,49,000, the cash.
    expect(kinds({ otherCa: 1104000 })).toEqual([['twice', 'cash']]);
  });

  it('a figure in the wrong unit: the stock in lakh, the creditors a zero short', () => {
    const lakh = slip({ stock: 29.83 });
    // Assets 1,02,24,000 − 29,83,000 + 29.83 = 72,41,029.83.
    expect(lakh?.assets).toBeCloseTo(7241029.83, 6);
    expect(lakh?.slips.map((s) => [s.kind, s.head, s.power])).toEqual([['unit', 'stock', 5]]);
    expect(lakh?.slips[0].would).toBeCloseTo(2983000, 6);
    // 13,27,000 typed 1,32,700: the gap 11,94,300, which divides by 9 (a zero left off moves a figure by 9 times itself).
    const zero = slip({ creditors: 132700 });
    expect([zero?.diff, zero?.nine]).toEqual([1194300, true]);
    expect(zero?.slips.map((s) => [s.kind, s.head, s.would, s.power])).toEqual([['unit', 'creditors', 1327000, 1]]);
  });

  it('two digits swapped: every figure a swap would close it in, in the order of the forms', () => {
    // Debtors 27,64,000 typed 26,74,000: assets 1,01,34,000, 90,000 less, a multiple of 9. A swap in four figures closes
    // it: capital 18,75,000 for 17,85,000, creditors 13,27,000 for 12,37,000 (each 90,000 less on the liabilities),
    // debtors 26,74,000 for 27,64,000 and cash 3,49,000 for 4,39,000 (each 90,000 more on the assets).
    const g = slip({ debtors: 2674000 });
    expect([g?.diff, g?.nine]).toEqual([-90000, true]);
    expect(g?.slips.map((s) => [s.kind, s.head, s.typed, s.would])).toEqual([
      ['swap', 'capital', 1875000, 1785000], ['swap', 'creditors', 1327000, 1237000],
      ['swap', 'debtors', 2674000, 2764000], ['swap', 'cash', 349000, 439000]]);
  });

  it('rounding: figures to the nearest thousand, 13 of them, can differ by up to 6,500', () => {
    expect(kinds({ otherCl: 294000 })).toEqual([['rounding', 1000]]);
    // 7,000 is more than rounding could leave: no slip, the whole and the half to look for.
    const g = slip({ otherCl: 298000 });
    expect(g?.slips).toEqual([]);
    expect([g?.whole, g?.half, g?.nine]).toEqual([7000, 3500, false]);
  });

  it('rounding comes after a slip that closes the gap exactly', () => {
    // Case M (tests/cma-ahead.test.ts), its figures in round lakh, with other current liabilities 7 lakh for 5: the 2 lakh
    // due within 12 months counted twice, and 13 figures to the nearest lakh could also leave up to 6.5 lakh.
    const M = { sales: 100, otherIncome: 1, materials: 60, otherDirect: 10, employees: 8, sga: 6, depreciation: 2, wcInterest: 2, tlInterest: 1, tax: 3,
      drawings: 3, capital: 20, reserves: 10, promoterLoans: 5, termLoans: 10, tlDue12: 2, bankWc: 20, creditors: 15, otherCl: 7, netBlock: 18,
      nonCurrent: 2, stock: 24, debtors: 20, cash: 17, otherCa: 4 };
    const g = gapOf(Object.fromEntries(Object.entries(M).map(([k, v]) => [k, v * 100000])));
    expect([g?.diff, g?.slips.map((s) => [s.kind, s.head ?? s.amount])]).toEqual([-200000, [['dueTwice', 'otherCl'], ['rounding', 100000]]]);
  });

  it('when no one figure explains it, the whole gap and half of it to look for', () => {
    // Other current assets 11,65,000: the assets 4,10,000 more; nothing in the sheet is 4,10,000 or 2,05,000.
    const g = slip({ otherCa: 1165000 });
    expect([g?.diff, g?.slips, g?.whole, g?.half, g?.nine]).toEqual([410000, [], 410000, 205000, false]);
  });

  it('never changes a figure: the year stays as typed', () => {
    const typed = { ...G, otherCl: 675000 };
    gapOf(typed);
    expect(typed.otherCl).toBe(675000);
  });
});
