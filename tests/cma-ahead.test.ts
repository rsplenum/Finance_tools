import { describe, expect, it } from 'vitest';
import { cma, type Cma, type CmaInput, type Figures } from '../engine/cma';
import { AHEAD, firstLimit, projectAhead, type Ahead, type FirstLimit } from '../engine/cma-ahead';

const L = 100000;

describe('the first limit from one fact (NEW3)', () => {
  /*
   * The turnover method's public worked example (the Nayak Committee's norms, as RBI's MSE guidance and the banks' MSME
   * policies cited in engine/data/cma.json state them): a projected turnover of ₹100 lakh needs ₹25 lakh of working
   * capital; the borrower brings 5%, ₹5 lakh; the bank finances ₹20 lakh. By hand: 25 − 5 = 20.
   */
  it('works the public example: ₹100 lakh of sales gives a ₹20 lakh limit', () => {
    const r = firstLimit(100 * L) as FirstLimit;
    expect(r.need).toBe(25 * L);
    expect(r.margin).toBe(5 * L);
    expect(r.limit).toBe(20 * L);
    expect(r.check).toBe(20 * L);
    expect(r.aboveLine).toBe(false);
  });
  it('says above ₹5 crore the method changes (₹30 crore of sales: need ₹7.5 crore, limit ₹6 crore)', () => {
    const r = firstLimit(3000 * L) as FirstLimit;
    expect(r.limit).toBe(600 * L);
    expect(r.aboveLine).toBe(true);
  });
  /*
   * CMA3: the line is tested on the need, not the limit. By hand, ₹22 crore of sales: need 22 × 25% = ₹5.5 crore, above
   * the line; margin 22 × 5% = ₹1.1 crore; limit 5.5 − 1.1 = ₹4.4 crore, under it (the second route: 22 × 20% = 4.4).
   * Before CMA3 the warning tested the limit and stayed silent here.
   */
  it('warns when the need is above ₹5 crore though the limit is under it (₹22 crore of sales)', () => {
    const r = firstLimit(2200 * L) as FirstLimit;
    expect([r.need, r.margin, r.limit, r.check]).toEqual([550 * L, 110 * L, 440 * L, 440 * L]);
    expect(r.aboveLine).toBe(true);
  });
  // At the line: ₹20 crore of sales needs exactly ₹5 crore (20 × 25%), not above it, so no warning; one rupee of need
  // more, from ₹20,00,00,004 of sales (2,00,00,00,004 × 25% = 5,00,00,001), and it shows.
  it('is strict at the line: ₹20 crore of sales no, ₹20,00,00,004 yes', () => {
    const at = firstLimit(2000 * L) as FirstLimit, over = firstLimit(2000 * L + 4) as FirstLimit;
    expect([at.need, at.limit, at.aboveLine]).toEqual([500 * L, 400 * L, false]);
    expect([over.need, over.aboveLine]).toEqual([500 * L + 1, true]);
  });
  it('never takes a missing or odd figure as one', () => {
    for (const v of [0, -5, Number.NaN]) expect('needs' in firstLimit(v)).toBe(true);
  });
});

/*
 * Fictional case M (NEW3, 26-11-2026, model-worked by hand, not Rahul's), in lakh: one audited year, 2025-26, of a trader.
 *   Sales 100, other income 1, materials 60, other direct 10, salaries 8, SGA 6, depreciation 2, WC interest 2, TL interest 1:
 *   PBT 101 − 72 − 8 − 6 − 2 − 1 = 12; tax 3 (25%); net profit 9; drawings 3 (a third).
 *   Liabilities: capital 20, reserves 10, promoters 5, term loans 10 (2 due in 12 months), bank 20, creditors 15, other 5 = 85.
 *   Assets: block 18, non-current 2, stock 24, debtors 20, other 4, cash 17 = 85.
 *   Shape: depreciation 2 ÷ (18 + 2) = 10% of the opening block; stock 24 ÷ 72 cost of sales = a third; debtors 20% of sales;
 *   creditors 15 ÷ 60 = 25% of materials; TL interest 10%, WC interest 10%, of the opening figures.
 * Sales expected next year 121: two even steps of 10% from 100.
 *   2026-27 (estimate), sales 110: materials 66, other direct 11, salaries 8.8, SGA 6.6, other income 1.1; depreciation 1.8,
 *   block 16.2; TL interest 10 × 10% = 1, WC interest 20 × 10% = 2. PBT 111.1 − 78.8 − 8.8 − 6.6 − 2 − 1 = 13.9; tax 3.475;
 *   net profit 10.425; drawings 3.475; reserves 10 + 10.425 − 3.475 = 16.95. Term loans 8 (2 due). Stock 78.8 ÷ 3 = 26.26667
 *   (₹26,26,667 to the rupee), debtors 22, creditors 16.5, bank 20. Liabilities 20 + 16.95 + 5 + 8 + 20 + 16.5 + 5 = 91.45;
 *   assets but cash 16.2 + 2 + 26.26667 + 22 + 4 = 70.46667: cash ₹20,98,333.
 *   By the funds flow, a second way: 17 + 10.425 + 1.8 − 3.475 − (26.26667 − 24) − 2 + 1.5 − 2 = 20.98333. Same.
 *   2027-28 (projection), sales 121: materials 72.6, other direct 12.1, salaries 9.68, SGA 7.26, other income 1.21;
 *   depreciation 1.62, block 14.58; TL interest 0.8, WC interest 2. PBT 122.21 − 86.32 − 9.68 − 7.26 − 2 − 0.8 = 16.15;
 *   tax 4.0375; net profit 12.1125; drawings 4.0375; reserves 25.025. Term loans 6. Stock 86.32 ÷ 3 = ₹28,77,333;
 *   debtors 24.2, creditors 18.15. Liabilities 99.175; assets but cash 73.55333: cash ₹25,62,167.
 *   Current assets 28.77333 + 24.2 + 25.62167 + 4 = 82.595; current liabilities 20 + 18.15 + 2 + 5 = 45.15; NWC 37.445,
 *   above the 5% margin of 6.05. The method takes the lower of 30.25 − 6.05 = 24.2 and 30.25 − 37.445 = −7.195: the
 *   business's own working capital covers the whole need, so no limit (nil). The first limit from 121 L alone said 24.2 L,
 *   and said it left this out: the books can only lower it.
 */
const M: Figures = {
  sales: 100, otherIncome: 1, materials: 60, otherDirect: 10, employees: 8, sga: 6, depreciation: 2, wcInterest: 2, tlInterest: 1,
  tax: 3, drawings: 3, capital: 20, reserves: 10, promoterLoans: 5, termLoans: 10, tlDue12: 2, bankWc: 20, creditors: 15, otherCl: 5,
  netBlock: 18, nonCurrent: 2, stock: 24, debtors: 20, cash: 17, otherCa: 4,
} as Figures;
const inRupees = (f: Figures) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, Math.round(v * L)])) as Figures;
const CASE_M: CmaInput = { startYear: 2026, existingLimit: 20 * L, figures: { a3: inRupees(M) } };

describe('the years ahead in pencil (NEW3)', () => {
  const a = projectAhead(CASE_M, 121 * L) as Ahead;
  it('follows case M by hand', () => {
    expect(a.from).toBe('a3');
    expect(a.growthPct).toBeCloseTo(10, 9);
    const e = a.figures.est as Figures, p = a.figures.proj as Figures;
    expect([e.sales, e.materials, e.depreciation, e.netBlock, e.tlInterest, e.wcInterest]).toEqual([110 * L, 66 * L, 1.8 * L, 16.2 * L, 1 * L, 2 * L]);
    expect([e.tax, e.drawings, e.reserves, e.termLoans, e.stock, e.creditors, e.cash]).toEqual([347500, 347500, 1695000, 8 * L, 2626667, 1650000, 2098333]);
    expect([p.sales, p.depreciation, p.tlInterest, p.tax, p.reserves, p.termLoans, p.stock, p.cash]).toEqual([121 * L, 162000, 80000, 403750, 2502500, 6 * L, 2877333, 2562167]);
    expect(a.raised).toEqual({ est: 0, proj: 0 });
  });
  it('gives the CMA whole, the books lowering the first figure', () => {
    const r = cma({ ...CASE_M, figures: { ...CASE_M.figures, ...a.figures } }) as Cma;
    expect('needs' in r || 'blocked' in r).toBe(false);
    expect(r.turnover.at(-1)?.nwc).toBeCloseTo(37.445 * L, 0);
    expect(r.turnover.at(-1)?.onMargin).toBeCloseTo(24.2 * L, 6);
    expect(r.turnover.at(-1)?.onNwc).toBeCloseTo(-7.195 * L, 0);
    expect(r.limit).toBe(0);
    expect((firstLimit(121 * L) as FirstLimit).limit).toBeGreaterThan(r.limit);
  });
  it('carries the audited growth on when no sales are given, and asks when one year gives none', () => {
    const two: CmaInput = { ...CASE_M, figures: { a2: inRupees({ ...M, sales: 80, materials: 48 } as Figures), a3: inRupees(M) } };
    // a2 need not balance for growth; the latest year carries the shape. 80 → 100 is 25% a year.
    const g = projectAhead(two) as Ahead;
    expect(g.growthPct).toBeCloseTo(25, 9);
    expect((g.figures.proj as Figures).sales).toBe(Math.round(100 * L * 1.25 * 1.25));
    expect('needs' in projectAhead(CASE_M)).toBe(true);
  });
  it('raises the bank borrowing, never shows cash below nil', () => {
    // Debtors at 60% of sales (₹60 L, the bank ₹60 L, balanced at 125): growth to ₹200 L needs more than the cash.
    const t = projectAhead({ ...CASE_M, figures: { a3: inRupees({ ...M, debtors: 60, bankWc: 60 } as Figures) } }, 200 * L) as Ahead;
    for (const id of ['est', 'proj'] as const) expect((t.figures[id] as Figures).cash).toBeGreaterThanOrEqual(0);
    expect((t.raised.proj ?? 0) > 0).toBe(true);
  });
  /*
   * Case M after a year of loss (NEW3 review, 27-11-2026, model-worked by hand, second computation in Python, not Rahul's):
   * SGA 18.5 instead of 6, no tax, drawings 3. PBT 18 − 18.5 = −0.5: no share of profit to tax, and no net profit to draw a
   * share of. The years ahead keep SGA at 18.5% of sales. 2026-27: PBT 111.1 − 78.8 − 8.8 − 20.35 − 2 − 1 = 0.15 (₹15,000),
   * no tax put ahead, drawings held at ₹3,00,000, reserves 10 + 0.15 − 3 = 7.15. 2027-28: PBT 122.21 − 86.32 − 9.68 − 22.385
   * − 2 − 0.8 = 1.025 (₹1,02,500), no tax, drawings ₹3,00,000, reserves 7.15 + 1.025 − 3 = 5.175. The data file says so.
   */
  it('puts no tax ahead and holds the drawings in rupees after a year of loss, as the stated assumption says', () => {
    const loss = projectAhead({ ...CASE_M, figures: { a3: inRupees({ ...M, sga: 18.5, tax: 0 } as Figures) } }, 121 * L) as Ahead;
    const e = loss.figures.est as Figures, p = loss.figures.proj as Figures;
    expect([e.sga, e.tax, e.drawings, e.reserves]).toEqual([2035000, 0, 3 * L, 715000]);
    expect([p.sga, p.tax, p.drawings, p.reserves]).toEqual([2238500, 0, 3 * L, 517500]);
    const tax = AHEAD.rules.find((r) => r.id === 'tax')?.shown ?? '';
    expect(tax).toMatch(/no profit before tax, no tax is put ahead/);
    expect(tax).toMatch(/no net profit, held at its rupees/);
  });
  it('asks for a whole, balanced audited year first', () => {
    expect('needs' in projectAhead({ ...CASE_M, figures: {} }, 121 * L)).toBe(true);
    expect('needs' in projectAhead({ ...CASE_M, figures: { a3: inRupees({ ...M, cash: 10 } as Figures) } }, 121 * L)).toBe(true);
  });
});

/*
 * CMA3, fictional case N (model-worked, not Rahul's): case M's audited year × 500, so ₹500 crore of sales as CMA2's walk,
 * and ₹560 crore expected next year. In crore, by hand on the stated rules (as case M above; a separate working in Python,
 * not the engine, at growth √(560 ÷ 500) = 1.0583005 a year):
 *   2027-28: sales 560; stock (336 + 56 + 8.1) ÷ 3 = 133.36667, debtors 112, cash 135.26111, other 20: current assets 400.62777;
 *   current liabilities bank 100 + creditors 84 + term loan due 10 + other 25 = 219; net working capital 181.62777.
 *   Need 560 × 25% = 140; margin 560 × 5% = 28. The limit is the lower of 140 − 28 = 112 and 140 − 181.62777 = −41.62777,
 *   not below nil: ₹0. The firm's own working capital covers the need, so the turnover method leaves no bank limit; but
 *   the need, ₹140 crore, is far above ₹5 crore, where lenders work the limit out by the gap: the warning shows.
 */
describe('a big business with a nil limit (CMA3)', () => {
  const CR = 100 * L, N: CmaInput = { startYear: 2026, existingLimit: 0, figures: { a3: inRupees(Object.fromEntries(Object.entries(M).map(([k, v]) => [k, v * 500])) as Figures) } };
  const a = projectAhead(N, 560 * CR) as Ahead, r = cma({ ...N, figures: { ...N.figures, ...a.figures } }) as Cma, t = r.turnover.at(-1)!;
  it('works case N by hand: need ₹140 crore, no bank limit, and the warning', () => {
    expect([t.turnover, t.need, t.margin]).toEqual([560 * CR, 140 * CR, 28 * CR]);
    expect(Math.abs(t.nwc - 181.62777 * CR)).toBeLessThan(1000); // whole rupees on each figure, against the hand route
    expect(r.limit).toBe(0);
    expect(r.aboveLine).toBe(true);
    expect(r.flags.find((f) => f.id === 'ceiling')?.text).toBe('This business needs ₹1,40,00,00,000 of working capital, more than ₹5 crore, so lenders work its limit out by the working-capital gap (the second method), not the turnover method');
  });
  it('keeps the small business silent: case M at ₹121 lakh, need ₹30.25 lakh', () => {
    const m = projectAhead(CASE_M, 121 * L) as Ahead, rm = cma({ ...CASE_M, figures: { ...CASE_M.figures, ...m.figures } }) as Cma;
    expect([rm.limit, rm.aboveLine, rm.flags.some((f) => f.id === 'ceiling')]).toEqual([0, false, false]);
  });
});
