import { describe, expect, it } from 'vitest';
import { analyse, cma, type Cma, type CmaInput, type Figures, type Tandon } from '../engine/cma';
import { projectAhead, type Ahead } from '../engine/cma-ahead';
import { CASE_K } from './cma.test';

/*
 * CMA4: the limit by the working-capital gap, the Tandon Committee's first and second methods (engine/data/cma.json
 * `tandon`). Each figure below was worked by hand and again by a separate Python script with exact fractions (scratch,
 * not kept), apart from the engine.
 *
 * 1. The public worked case: Mercury Company Limited (vskills.in, "Maximum Permissible Bank Finance (MPBF)", read
 *    28-11-2026): current assets Rs. 50 million, current liabilities other than bank borrowing Rs. 15 million;
 *    "Method 1: 075(CA-CL) = 075(50-15) = Rs.26.25 million", "Method 2: 0.75(CA)-CL = 0.75(50)-15 = Rs.22.5 million".
 *    The page gives only those two totals; the balance sheet around them is ours, fictional, and balanced: current assets
 *    stock 20 + debtors 18 + cash 7 + other 5 = 50 M; the 15 M as creditors 10, term-loan instalments due within 12
 *    months 2 and other current liabilities 3 (our reading: the instalments count among the other current liabilities,
 *    as in Form IV); bank borrowing 30 M; net block 40 M; capital 20, reserves 12, term loans 15 M: both sides 90 M.
 *    By hand: gap 50 − 15 = 35 M; net working capital 50 − (30 + 15) = 5 M, and by the long-term route 32 + 13 − 40 = 5 M.
 *    First method: margin 25% of 35 = 8.75 M; 35 − 8.75 = 26.25 M; 35 − 5 = 30 M; the lower, 26.25 M (the page's);
 *    short of the margin by 8.75 − 5 = 3.75 M. Second method: margin 25% of 50 = 12.5 M; 35 − 12.5 = 22.5 M (the page's);
 *    short by 12.5 − 5 = 7.5 M.
 * 2. The same sheet with 10 M more of reserves and 10 M less of bank borrowing: net working capital 15 M, more than either
 *    margin, so each limit is the gap less it, 35 − 15 = 20 M, and nothing is short (our reading of the lower of the two,
 *    as the turnover method's Form V; to be confirmed, docs/rows/CMA4.md, For Rahul).
 * 3. Case K (tests/cma.test.ts), in lakh. 2027-28, the projection: current assets 60 + 58 + 52.8 + 10 = 180.8; other
 *    current liabilities 42 + 8 + 12 = 62; gap 118.8; net working capital 23.8. First: margin 29.7, limit 118.8 − 29.7 =
 *    89.1 (118.8 − 23.8 = 95 is higher), short 5.9. Second: margin 45.2, limit 73.6, short 21.4. 2026-27, the estimate:
 *    current assets 52 + 50 + 29.8 + 9 = 140.8; other current liabilities 36 + 6 + 11 = 53; gap 87.8; net working capital
 *    17.8. First: margin 21.95, limit 65.85, short 4.15. Second: margin 35.2, limit 52.6, short 17.4. The turnover method
 *    gives 104 and 89 (tests/cma.test.ts): both Tandon limits are lower, the second lowest.
 * 4. Case N (tests/cma-ahead.test.ts), in crore: a need of ₹140 crore, above the ₹5 crore line, so a lender works the
 *    limit by the second method. 2027-28: current assets 400.62777; other current liabilities 84 + 10 + 25 = 119; gap
 *    281.62777; net working capital 400.62777 − 219 = 181.62777. Second: margin 25% of 400.62777 = 100.15694; the gap
 *    less it 181.47083; the gap less the net working capital 100 (the bank borrowing the year holds); the limit, the
 *    lower, ₹100 crore, nothing short. First: margin 70.40694, 211.22083 against 100: ₹100 crore too. The turnover
 *    method left no bank limit (its own working capital covers the need); the gap method lends the ₹100 crore.
 */
const M = 1000000, L = 100000;
const pl = { sales: 200 * M, otherIncome: 0, materials: 120 * M, otherDirect: 20 * M, employees: 15 * M, sga: 10 * M, depreciation: 5 * M, wcInterest: 3 * M, tlInterest: 1.5 * M, tax: 6 * M, drawings: 0 };
const mercury: Figures = {
  ...pl, capital: 20 * M, reserves: 12 * M, promoterLoans: 0, termLoans: 15 * M, tlDue12: 2 * M, bankWc: 30 * M, creditors: 10 * M, otherCl: 3 * M,
  netBlock: 40 * M, nonCurrent: 0, stock: 20 * M, debtors: 18 * M, cash: 7 * M, otherCa: 5 * M,
};
const read = (f: Figures): Tandon => {
  const a = analyse([{ id: 'proj', fy: '2027-28', kind: 'projection', f }], false, 0);
  if ('blocked' in a) throw new Error(a.blocked);
  return a.tandon[0];
};
const near = (a: number, b: number) => expect(a).toBeCloseTo(b, 2);

describe('Tandon, the public worked case (Mercury Company Limited)', () => {
  const t = read(mercury);
  it('takes the gap as current assets less the current liabilities other than bank borrowing', () => {
    near(t.currentAssets, 50 * M); near(t.otherCl, 15 * M); near(t.gap, 35 * M); near(t.nwc, 5 * M);
  });
  it('lends 26.25 M by the first method and 22.5 M by the second, as the page works them', () => {
    near(t.first.margin, 8.75 * M); near(t.first.limit, 26.25 * M); near(t.first.short, 3.75 * M);
    near(t.second.margin, 12.5 * M); near(t.second.limit, 22.5 * M); near(t.second.short, 7.5 * M);
  });
  it('lends only the rest when the borrower brings more than the margin', () => {
    const u = read({ ...mercury, reserves: 22 * M, bankWc: 20 * M });
    near(u.nwc, 15 * M);
    for (const m of [u.first, u.second]) { near(m.limit, 20 * M); expect(m.short).toBe(0); }
  });
  it('lends nothing when the current liabilities other than the bank are more than the current assets', () => {
    // Current assets 10 M (stock 4, debtors 3, cash 2, other 1) against other current liabilities 15 M: gap −5 M.
    // The sheet balances with a net block of 80 M: liabilities 20 + 12 + 15 + 30 + 10 + 3 = 90 M = 80 + 10.
    const u = read({ ...mercury, stock: 4 * M, debtors: 3 * M, cash: 2 * M, otherCa: 1 * M, netBlock: 80 * M });
    near(u.gap, -5 * M); expect(u.first.margin).toBe(0); near(u.second.margin, 2.5 * M);
    expect([u.first.limit, u.second.limit]).toEqual([0, 0]);
  });
});

describe('Tandon, case K', () => {
  const r = cma(CASE_K) as Cma;
  it('works the estimate and the projection, the years the turnover method works', () => {
    expect(r.tandon.map((t) => t.fy)).toEqual(r.turnover.map((t) => t.fy));
  });
  it('matches the hand-worked figures', () => {
    const [est, proj] = r.tandon;
    near(proj.gap, 118.8 * L); near(proj.nwc, 23.8 * L);
    near(proj.first.margin, 29.7 * L); near(proj.first.limit, 89.1 * L); near(proj.first.short, 5.9 * L);
    near(proj.second.margin, 45.2 * L); near(proj.second.limit, 73.6 * L); near(proj.second.short, 21.4 * L);
    near(est.gap, 87.8 * L); near(est.nwc, 17.8 * L);
    near(est.first.margin, 21.95 * L); near(est.first.limit, 65.85 * L); near(est.first.short, 4.15 * L);
    near(est.second.margin, 35.2 * L); near(est.second.limit, 52.6 * L); near(est.second.short, 17.4 * L);
  });
  it('leaves the turnover method as it was', () => {
    expect(r.limit).toBe(104 * L);
  });
});

describe('Tandon, case N: above the ₹5 crore line, the second method is the answer', () => {
  const CR = 100 * L, M: Record<string, number> = {
    sales: 100, otherIncome: 1, materials: 60, otherDirect: 10, employees: 8, sga: 6, depreciation: 2, wcInterest: 2, tlInterest: 1,
    tax: 3, drawings: 3, capital: 20, reserves: 10, promoterLoans: 5, termLoans: 10, tlDue12: 2, bankWc: 20, creditors: 15, otherCl: 5,
    netBlock: 18, nonCurrent: 2, stock: 24, debtors: 20, cash: 17, otherCa: 4,
  };
  const N: CmaInput = { startYear: 2026, existingLimit: 0, figures: { a3: Object.fromEntries(Object.entries(M).map(([k, v]) => [k, Math.round(v * 500 * L)])) as Figures } };
  const a = projectAhead(N, 560 * CR) as Ahead, r = cma({ ...N, figures: { ...N.figures, ...a.figures } }) as Cma, t = r.tandon.at(-1)!;
  it('works the gap by hand, whole rupees on each figure', () => {
    expect(Math.abs(t.gap - 281.62777 * CR)).toBeLessThan(1000);
    expect(Math.abs(t.second.margin - 100.15694 * CR)).toBeLessThan(1000);
    expect(Math.abs(t.first.margin - 70.40694 * CR)).toBeLessThan(1000);
    near(t.second.limit, 100 * CR); near(t.first.limit, 100 * CR); expect(t.second.short).toBe(0);
  });
  it('answers by the second method, and keeps the turnover method’s nil beside it', () => {
    expect([r.aboveLine, r.method, r.limit]).toEqual([true, 'second', 0]);
    near(r.assessed, 100 * CR);
  });
  it('answers by the turnover method below the line', () => {
    const k = cma(CASE_K) as Cma;
    expect([k.method, k.assessed]).toEqual(['turnover', 104 * L]);
  });
});
