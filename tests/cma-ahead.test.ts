import { describe, expect, it } from 'vitest';
import { cma, type Cma, type CmaInput, type Figures } from '../engine/cma';
import { AHEAD, aheadRules, firstLimit, projectAhead, type Ahead, type FirstLimit } from '../engine/cma-ahead';
import { CMA_AS_TYPED, withCmaLevers } from '../engine/cma-plan';
import { TOP_RATE } from '../engine/tax';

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

describe('the years ahead as estimates (NEW3)', () => {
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
  /*
   * Sales on a half-rupee tie, rounded exactly (Rahul, 29-11-2026, D-POL-35). Worked a second way here, apart from the
   * engine's `salesRound`. Next year's sales given: this year's is √(a3 × next), and 4·a3·next lies between (2n)² and
   * (2n + 1)², so the true figure is n.4999… and rounds to n. Growth (a3 ₹38,41,37,452, next ₹1,39,38,92,495):
   * n = 73,17,41,970, as before. Fall (a3 ₹38,02,10,384, next ₹15,53,07,937): n = 24,30,01,420; the yearly loop gave
   * ₹24,30,01,421, its binary product a hair over the half (ENGINE1 review), and now gives n.
   */
  it.each([
    [38_41_37_452, 1_39_38_92_495, 73_17_41_970n],
    [38_02_10_384, 15_53_07_937, 24_30_01_420n],
  ])('rounds a sale on a half-rupee tie exactly: %i to %i', (a3, next, exact) => {
    const A = BigInt(a3), N = BigInt(next);
    expect(4n * A * N > 4n * exact * exact && 4n * A * N < (2n * exact + 1n) ** 2n).toBe(true);
    const x: CmaInput = { ...CASE_M, figures: { a3: { ...inRupees(M), sales: a3 } } };
    expect(((projectAhead(x, next) as Ahead).figures.est as Figures).sales).toBe(Number(exact));
  });
  /*
   * The audited years' growth on a tie: a2 to a3 is one year, so next year's sales are a3³ / a2², worked here as a whole-number
   * division, a half rounded up: (2·a3³ + a2²) ÷ (2·a2²). ₹5,57,83,353 to ₹60,27,92,331 gives ₹70,38,72,38,192.4999…, which
   * the loop put a rupee up (…193); ₹1,34,82,823 to ₹78,35,89,445 gives ₹26,46,69,60,28,655.50017…, which it put a rupee down (…655).
   */
  it.each([
    [5_57_83_353, 60_27_92_331, 70_38_72_38_192],
    [1_34_82_823, 78_35_89_445, 26_46_69_60_28_656],
  ])('rounds the audited growth on a tie exactly: %i to %i', (a2, a3, exact) => {
    const two = 2n * BigInt(a2) ** 2n;
    expect((2n * BigInt(a3) ** 3n + BigInt(a2) ** 2n) / two).toBe(BigInt(exact));
    const x: CmaInput = { ...CASE_M, figures: { a2: { ...inRupees(M), sales: a2 }, a3: { ...inRupees(M), sales: a3 } } };
    expect(((projectAhead(x) as Ahead).figures.proj as Figures).sales).toBe(exact);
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
  it('never carries a figure the engine refuses: drawings typed below nil leave the year not whole (Orchestrator 24)', () => {
    // −6,00,000 of drawings was carried into the projection in pencil; reserves below nil (a loss carried) still carry.
    expect('needs' in projectAhead({ ...CASE_M, figures: { a3: { ...inRupees(M), drawings: -6 * L } } }, 121 * L)).toBe(true);
    expect('needs' in projectAhead({ ...CASE_M, figures: { a3: { ...inRupees(M), drawings: NaN } } }, 121 * L)).toBe(true);
    expect((projectAhead({ ...CASE_M, figures: { a3: { ...inRupees(M), reserves: -2 * L, cash: 17 * L - 12 * L } } }, 121 * L) as Ahead).from).toBe('a3');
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

/*
 * TAX1 (D-POL-28), fictional case M-down (model-worked by hand, 27-11-2026, not Rahul's): case M's audited year with a large
 * term loan, ₹100 L at 10% (interest 10), ₹80 L of it due within 12 months, and its cash ₹107 L to repay it; PBT 101 − 60
 * − 10 − 8 − 6 − 2 − 2 − 10 = 3, tax 0.75 (25%), net profit 2.25, drawings 0.75 (a third). Liabilities 20 + 10 + 5 + 100 + 20 + 15 + 5 = 175 = assets 18 + 2 + 24 + 20 + 4 + 107. Sales fall to ₹49 L
 * next year: 30% a year (0.7 × 0.7 = 0.49).
 *   2026-27 (estimate), sales 70: contribution 70.7 − 42 − 7 − 5.6 − 4.2 = 11.9; depreciation 18 × 10% = 1.8; WC interest
 *   20 × 10% = 2; TL interest 100 × 10% = 10. PBT 11.9 − 1.8 − 2 − 10 = −1.9: no tax. The loss is unabsorbed depreciation
 *   up to the year's depreciation, 1.8, and a business loss of 0.1 beyond it (s. 112 and s. 33(11), Income-tax Act, 2025).
 *   2027-28 (projection), sales 49: contribution 0.17 × 49 = 8.33; depreciation 16.2 × 10% = 1.62; WC interest 2; TL
 *   interest (100 − 80) × 10% = 2. PBT 8.33 − 1.62 − 2 − 2 = 2.71. Set off the business loss 0.1 first, then the
 *   depreciation 1.8: taxed 2.71 − 1.9 = 0.81, tax 25% = ₹20,250 (₹67,750 before TAX1, on the whole 2.71).
 *   Net profit 2.71 − 0.2025 = 2.5075; drawings a third, ₹83,583 to the rupee.
 */
describe('a loss in the estimate carried into the projection (TAX1)', () => {
  const D: CmaInput = { ...CASE_M, figures: { a3: inRupees({ ...M, tlInterest: 10, termLoans: 100, tlDue12: 80, cash: 107, tax: 0.75, drawings: 0.75 } as Figures) } };
  const a = projectAhead(D, 49 * L) as Ahead, e = a.figures.est as Figures, p = a.figures.proj as Figures;
  it('sets the estimate’s loss off before the projection is taxed', () => {
    expect([e.sales, e.depreciation, e.tlInterest, e.tax, e.drawings]).toEqual([70 * L, 180000, 10 * L, 0, 0]);
    expect([p.sales, p.depreciation, p.tlInterest, p.wcInterest, p.tax, p.drawings]).toEqual([49 * L, 162000, 2 * L, 2 * L, 20250, 83583]);
    const [y1, y2] = a.losses ?? [];
    expect([y1.lossDepreciation, y1.lossBusiness, y1.carried]).toEqual([180000, 10000, 190000]);
    expect([y2.brought, y2.setOffBusiness, y2.setOffDepreciation, y2.taxable, y2.carried]).toEqual([190000, 10000, 180000, 81000, 0]);
    expect('needs' in cma({ ...D, figures: { ...D.figures, ...a.figures } })).toBe(false);
  });
  /*
   * The plan's sales 10% higher in the projection (engine/cma-plan.ts), by hand: sales 49 → 53.9, materials 29.4 → 32.34,
   * other direct 4.9 → 5.39, so PBT 2.71 + 4.9 − 2.94 − 0.49 = 4.18. The same loss of 1.9 is set off: taxed 2.28, tax at the
   * projection's own rate (20,250 ÷ 81,000 = 25%) ₹57,000. Scaling the tax with the whole PBT, as before TAX1, gave
   * 20,250 × 4.18 ÷ 2.71 = ₹31,235: kinder by ₹25,765.
   * Then the projection with ₹1 L more of SGA, so its PBT 1.71 is all set off and its tax nil, typed so (reserves and cash
   * ₹79,750 lower): no rate of its own, so the books' 25%. Sales 10% higher: PBT 3.18, taxed 3.18 − 1.9 = 1.28, ₹32,000.
   * CONV3b (D-POL-73): the bank lends for the more stock and debtors, at the year's 10% (2 L on 20 L both ends), on its
   * average. To fund: stock 1,14,334, debtors 98,000, less creditors 73,500 = 1,38,834; profit before interest 1,47,000 more.
   * The first: the bank lends D more, D = 1,38,834 − 3/4 × (1,47,000 − D/20), so D = 28,584 ÷ 0.9625 = 29,697.7 and the
   * interest D/20 = 1,484.9 more (2,01,485): taxed 81,000 + 1,47,000 − 1,485 = 2,26,515, tax ₹56,629. The second: the tax is
   * 1/4 × (1,28,000 − D/20), the profit kept 1,15,000 − 3/4 × D/20, so D = 23,834 ÷ 0.9625 = 24,762.6, interest 1,238.1 more,
   * up to 1,239 with each step rounded up: taxed 1,26,761, ₹31,691.
   */
  it('lets more sales take the same loss, never a larger share of it, in the plan', () => {
    const typed: CmaInput = { ...D, figures: { ...D.figures, ...a.figures } };
    expect((withCmaLevers(typed, { ...CMA_AS_TYPED, sales: 100 }).figures.proj as Figures).tax).toBe(56629);
    const nil: CmaInput = { ...typed, figures: { ...typed.figures, proj: { ...p, sga: p.sga + L, tax: 0, reserves: p.reserves - 79750, cash: p.cash - 79750 } } };
    expect('needs' in cma(nil) || 'blocked' in cma(nil)).toBe(false);
    expect((withCmaLevers(nil, { ...CMA_AS_TYPED, sales: 100 }).figures.proj as Figures).tax).toBe(31691);
  });
  /*
   * The projection's tax typed on the whole profit, ₹67,750 (as before TAX1; reserves and cash ₹47,500 lower), reads as a
   * rate of 67,750 ÷ 81,000 = 83.6% on the profit left: sales 10% higher would take 67,750 × 2,28,000 ÷ 81,000 = ₹1,90,704.
   * No rate in the law is that high, so the plan takes the highest: under the old regime an individual above ₹5 crore pays
   * 30% with a 37% surcharge and 4% cess, 30 × 1.37 × 1.04 = 42.744% (the new regime's top, 39%, held only for it; TAX1b):
   * 2,28,000 × 0.3 = 68,400, × 1.37 = 93,708, × 1.04 = 97,456.32, up to the rupee ₹97,457 (the law at the books' 25% gives
   * ₹57,000; the old scaling ₹1,04,500). CONV3b: the more profit is 2,28,000 less the more interest on what the bank lends;
   * the tax 0.42744 × (2,28,000 − D/20) and the profit kept 1,17,293.7 − 0.57256 × D/20, so D = 21,540.3 ÷ 0.971372 =
   * 22,175.1 and the interest 1,108.8 more, 1,109 to the rupee: 0.42744 × 2,26,891 = 96,982.3, up to ₹96,983.
   */
  it('never takes more tax than the law’s highest rate on the profit left', () => {
    const typed: CmaInput = { ...D, figures: { ...D.figures, ...a.figures, proj: { ...p, tax: 67750, reserves: p.reserves - 47500, cash: p.cash - 47500 } } };
    expect('needs' in cma(typed) || 'blocked' in cma(typed)).toBe(false);
    expect(TOP_RATE).toBeCloseTo(0.42744, 12);
    expect((withCmaLevers(typed, { ...CMA_AS_TYPED, sales: 100 }).figures.proj as Figures).tax).toBe(96983);
  });
  /*
   * TAX1b, case M-other (fictional, model-worked by hand 28-11-2026, not Rahul's): case M-down with other income of 10 and
   * SGA of 12 in the audited year, its term loan at 13% (interest 13): PBT 110 − 60 − 10 − 8 − 12 − 2 − 2 − 13 = 3, tax 0.75.
   * The year's shape: other income 10% of sales, SGA 12%, so 1 + 0.10 − 0.6 − 0.1 − 0.08 − 0.12 = 20% of sales before
   * depreciation and interest.
   *   2026-27 (estimate), sales 70: 14 − depreciation 1.8 − WC interest 2 − TL interest 100 × 13% = 13: PBT −2.8. The loss
   *   is depreciation 1.8 unabsorbed and a business loss of 1.0.
   *   2027-28 (projection), sales 49: 9.8 − 1.62 − 2 − 20 × 13% = 2.6: PBT 3.58, of which other income 4.9, so the business
   *   itself loses 1.32 and the year's profit is all other income. The business loss of 1.0 takes nothing (s. 72(1),
   *   s. 112(1)) and is carried on; the depreciation of 1.8 takes any income: taxed 3.58 − 1.8 = 1.78, tax 25% = ₹44,500.
   *   Before TAX1b the business loss took the other income too: taxed 0.78, ₹19,500. Drawings a third of 3,58,000 − 44,500.
   * The plan's sales 10% higher: PBT 3.58 + 4.9 − 2.94 − 0.49 = 5.05, the business's own 5.05 − 4.9 = 0.15: the business
   * loss takes 15,000, the depreciation 1,80,000, taxed 3,10,000 at the projection's own 44,500 ÷ 1,78,000 = 25%, ₹77,500
   * (₹56,250 before, the whole 2,80,000 set off: kinder by ₹21,250). CONV3b: the more interest on what the bank lends for the
   * sales comes off the business's own profit, which the business loss then takes less of, so the taxed 3,10,000 holds.
   */
  it('never sets a business loss against other income (case M-other)', () => {
    const O: CmaInput = { ...CASE_M, figures: { a3: inRupees({ ...M, otherIncome: 10, sga: 12, tlInterest: 13, termLoans: 100, tlDue12: 80, cash: 107, tax: 0.75, drawings: 0.75 } as Figures) } };
    const o = projectAhead(O, 49 * L) as Ahead, oe = o.figures.est as Figures, op = o.figures.proj as Figures;
    expect([oe.otherIncome, oe.tlInterest, oe.wcInterest, oe.tax]).toEqual([7 * L, 13 * L, 2 * L, 0]);
    expect([op.otherIncome, op.depreciation, op.tlInterest, op.wcInterest, op.tax, op.drawings]).toEqual([490000, 162000, 260000, 200000, 44500, 104500]);
    const [y1, y2] = o.losses ?? [];
    expect([y1.lossDepreciation, y1.lossBusiness]).toEqual([180000, 100000]);
    expect([y2.setOffBusiness, y2.setOffDepreciation, y2.taxable, y2.carriedBusiness, y2.carried]).toEqual([0, 180000, 178000, 100000, 100000]);
    const typed: CmaInput = { ...O, figures: { ...O.figures, ...o.figures } };
    expect('needs' in cma(typed) || 'blocked' in cma(typed)).toBe(false);
    expect((withCmaLevers(typed, { ...CMA_AS_TYPED, sales: 100 }).figures.proj as Figures).tax).toBe(77500);

    // The choice is a stated assumption, shown with the others (review of #298, rule 14).
    expect(AHEAD.rules.find((r) => r.id === 'otherIncome')?.shown).toMatch(/never set off against it$/);
  });
  it('shows no losses when no year ahead makes one', () => {
    expect((projectAhead(CASE_M, 121 * L) as Ahead).losses).toBeUndefined();
  });
});

/*
 * TAX1's leftover, case M-in (fictional, model-worked by hand 13-12-2026, not Rahul's): case M with the losses its latest
 * return carries into 2026-27: a business loss of 15 L from 2018-19 and 10 L from 2020-21, and 3 L of unabsorbed
 * depreciation. The books' 25% taxes; other income is never the business's (the `otherIncome` rule).
 *   2026-27 (estimate): PBT 13.9 L, other income 1.1 L, so the business's own 12.8 L. Oldest first: 12.8 L of 2018-19's
 *   15 L is set off, and its 2.2 L left lapses at the end of the year, its eighth. The depreciation takes the 1.1 L left
 *   (other income): taxed nil, tax nil. Carried: 10 L of business loss, 1.9 L of depreciation, 11.9 L.
 *   Net profit 13.9 L, drawings a third of it, ₹4,63,333; reserves 10 L + 13,90,000 − 4,63,333 = ₹19,26,667; cash case M's
 *   20,98,333 + its tax 3,47,500 − the more drawings 1,15,833 = ₹23,30,000.
 *   2027-28 (projection): PBT 16.15 L, other income 1.21 L, business 14.94 L. The 10 L is set off (within its eight years);
 *   16.15 − 10 = 6.15 L left, the depreciation 1.9 L: taxed 4.25 L, tax ₹1,06,250. Net profit 15,08,750, drawings ₹5,02,917,
 *   reserves 19,26,667 + 10,05,833 = ₹29,32,500.
 *   Cash a second way, by the funds flow from the estimate: 23,30,000 + 15,08,750 + 1,62,000 − 5,02,917 − stock 2,50,666
 *   − debtors 2,20,000 + creditors 1,65,000 − term loan 2,00,000 = ₹29,92,167.
 *   The tax saved, a third way: 25% of what the losses took, 13.9 + 16.15 − 4.25 = 25.8 L, is ₹6,45,000 = 3,47,500
 *   + 4,03,750 − 1,06,250.
 */
describe('the return’s losses carried into the years ahead (TAX1’s leftover)', () => {
  const before = { business: [{ fy: '2018-19', amount: 15 * L }, { fy: '2020-21', amount: 10 * L }], depreciation: 3 * L };
  const IN: CmaInput = { ...CASE_M, lossesBefore: before };
  it('sets them off oldest first, business losses against the business’s own profit (case M-in)', () => {
    const a = projectAhead(IN, 121 * L) as Ahead, e = a.figures.est as Figures, p = a.figures.proj as Figures;
    expect([e.tax, e.drawings, e.reserves, e.cash]).toEqual([0, 463333, 1926667, 2330000]);
    expect([p.tax, p.drawings, p.reserves, p.cash]).toEqual([106250, 502917, 2932500, 2992167]);
    const [y1, y2] = a.losses ?? [];
    expect([y1.broughtBusiness, y1.broughtDepreciation, y1.setOffBusiness, y1.setOffDepreciation, y1.lapsed, y1.taxable, y1.carriedBusiness, y1.carriedDepreciation])
      .toEqual([2500000, 300000, 1280000, 110000, 220000, 0, 1000000, 190000]);
    expect([y2.setOffBusiness, y2.setOffDepreciation, y2.taxable, y2.carried]).toEqual([1000000, 190000, 425000, 0]);
    const base = projectAhead(CASE_M, 121 * L) as Ahead;
    expect((base.figures.est as Figures).tax + (base.figures.proj as Figures).tax - p.tax).toBe(645000);
    // The years filled pass the CMA's own checks when typed back.
    expect('needs' in cma({ ...IN, figures: { ...IN.figures, ...a.figures } })).toBe(false);
  });
  it('asks the year each business loss arose, before the estimate’s year', () => {
    expect(projectAhead({ ...CASE_M, lossesBefore: { business: [{ fy: '', amount: 10 * L }] } }, 121 * L)).toEqual({ needs: ['The year the business loss of 1000000 arose, before 2026-27'] });
    expect(projectAhead({ ...CASE_M, lossesBefore: { business: [{ fy: '2026-27', amount: 10 * L }] } }, 121 * L)).toEqual({ needs: ['The year the business loss of 1000000 arose, before 2026-27'] });
    expect(projectAhead({ ...CASE_M, lossesBefore: { depreciation: NaN } }, 121 * L)).toEqual({ needs: ['The unabsorbed depreciation brought forward, as zero or more'] });
  });
  /*
   * The plan's sales 10% higher in the projection: its profit rises at both figures, and the 11.9 L brought is set off in
   * full at both, so the plan's more tax is the same 25% with the losses as without them (CONV3b's more borrowing too, as
   * it turns on that more tax alone). So, by a route apart from the ledger: the projection's tax with them is case M's
   * plan less 25% of 11.9 L, ₹2,97,500.
   */
  it('lets the plan take the same losses, so more sales take no larger share of them', () => {
    const a = projectAhead(IN, 121 * L) as Ahead, b = projectAhead(CASE_M, 121 * L) as Ahead;
    const tax = (x: CmaInput, y: Ahead) => (withCmaLevers({ ...x, figures: { ...x.figures, ...y.figures } }, { ...CMA_AS_TYPED, sales: 100 }).figures.proj as Figures).tax;
    expect(tax(IN, a)).toBeGreaterThan(106250);
    expect(tax(CASE_M, b) - tax(IN, a)).toBe(297500);
  });
  it('brings in no loss past its eight years, and none the user does not count', () => {
    const old = projectAhead({ ...CASE_M, lossesBefore: { business: [{ fy: '2017-18', amount: 15 * L }] } }, 121 * L) as Ahead;
    expect([(old.figures.est as Figures).tax, old.losses]).toEqual([347500, undefined]);
    const off = projectAhead({ ...CASE_M, lossesBefore: { ...before, notCounted: true } }, 121 * L) as Ahead;
    expect((off.figures.est as Figures).tax).toBe(347500);
  });
});

// X3 (LAW1): who runs the business set under More options taxes the years ahead by the law, as every other tool does.
// Case M's estimate makes ₹13,90,000 before tax and its projection ₹16,15,000 (the books' 25% gave 3,47,500 and 4,03,750
// above). By hand, a proprietor's slabs (tax.json, section 202): 13,90,000 is 4 to 8 L at 5% = 20,000, 8 to 12 L at 10% =
// 40,000, 1,90,000 at 15% = 28,500: 88,500, above the rebate's 12 L and under its relief's cap of 1,90,000, no surcharge,
// with 4% cess 92,040. 16,15,000: 20,000 + 40,000 + 60,000 + 15,000 at 20% = 1,23,000, with cess 1,27,920. A company at 22%
// with 10% surcharge and 4% cess: 13,90,000 × 0.22 × 1.1 × 1.04 = 3,49,835.2, to the rupee 3,49,835.
describe('the years ahead taxed by who runs the business (X3, LAW1)', () => {
  const by = (taxBy: string) => projectAhead({ ...CASE_M, taxBy }, 121 * L) as Ahead;
  it('a proprietor\'s slabs, by hand', () => {
    const a = by('proprietor');
    expect([(a.figures.est as Figures).tax, (a.figures.proj as Figures).tax]).toEqual([92040, 127920]);
    expect(a.taxBy).toBe('proprietor');
    expect(aheadRules(a).find((r) => r.id === 'tax')?.shown).toMatch(/^Tax as the law sets it for proprietor: /);
  });
  it('a company\'s rate, by hand', () => expect((by('company').figures.est as Figures).tax).toBe(349835));
  it('not said, the books\' share stays, and says how to change it', () => {
    const a = projectAhead(CASE_M, 121 * L) as Ahead;
    expect(a.taxBy).toBeUndefined();
    expect((a.figures.est as Figures).tax).toBe(347500);
    expect(aheadRules(a).find((r) => r.id === "tax")?.shown).toMatch(/Say who runs the business in Professional/);
  });
  // The plan's sales lever (+10%): the projection's profit 16,15,000 + 12,10,000 of sales − 7,26,000 materials − 1,21,000
  // other direct costs = 19,78,000. By hand: 1,20,000 to 16 L, 3,78,000 at 20% = 75,600: 1,95,600, with cess 2,03,424.
  // CONV3b: the bank lends for stock 2,82,334, debtors 2,42,000, less creditors 1,81,500 = 3,42,834, at the year's 10% on its
  // average; the profit kept 0.792 × (3,63,000 − D/20), so D = 55,338 ÷ 0.9604 = 57,619.7 and the interest 2,881 more: the
  // profit 19,75,119, so 1,20,000 + 3,75,119 at 20% = 1,95,023.8, with cess 2,02,824.75, up to 2,02,825.
  it('the plan taxes the more profit by the same slabs', () => {
    const a = by('proprietor'), x: CmaInput = { ...CASE_M, taxBy: 'proprietor', figures: { ...CASE_M.figures, ...a.figures } };
    expect((withCmaLevers(x, { ...CMA_AS_TYPED, sales: 100 }).figures.proj as Figures).tax).toBe(202825);
  });
});
