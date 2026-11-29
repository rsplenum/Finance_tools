/**
 * DSCR8a, A1 (D-POL-29; D-11 point 1, D-12 point 13): interest added to a loan in its holiday stays a cost in the books in
 * the year it is added, on its own line, and tax deducts it only as the instalments repay it, earliest first; over the
 * loan it is deducted once, in full (Income-tax Act 2025 s.37(1), s.37(4); 1961 s.43B Explanation 3D).
 *
 * Every expected figure is copied from scripts/dscr8-hand.ts (node scripts/dscr8-hand.ts), a separate script that
 * knows only each case's loan terms and the law and never reads the engine (rule 15). Fictional cases only (D-BIZ-02).
 *
 * Tripadi Enterprises (fictional, docs/rows/DSCR8.md): ₹4,22,30,000 at 9%, drawn December 2026, a 12-month holiday with
 * its interest added, then 108 EMIs; profit before interest, depreciation and tax ₹1,00,00,000 growing 10% a year,
 * depreciation ₹10,00,000, working-capital interest ₹10,00,000 growing 10%, tax 25.168%. Added: 12,81,224.02 in 2026-27
 * and 26,80,241.27 in 2027-28, 39,61,465.29 in all; the instalments repay it, earliest first, 11,29,147.03 in 2027-28
 * (all that year's principal) and 28,32,318.26 in 2028-29. Taxes 20,13,440; 16,10,181.40; 7,92,302.39. DSCR 2027-28
 * 3.3129 (3.4689 when the added interest was deducted in its year, D-POL-16), 2028-29 1.3451 (1.2502); the years after
 * unchanged; average 1.879221 (1.8744). Total tax over the loan 3,28,31,477.23 either way.
 *
 * The small case: ₹10,00,000 at 12%, drawn January 2026, a 3-month holiday added (30,301.00), then 24 EMIs from April
 * 2026; PBDIT ₹9,00,000 a year, nothing else, tax 25%. 2025-26: tax 2,25,000 (nothing deducted for the added interest);
 * 2026-27: all 30,301 released, tax 1,93,033.08, DSCR 1.2147 (1.2017 before); 2027-28: 1.1753 (unchanged). Total tax
 * 6,34,000.93 either way.
 */
import { describe, expect, it } from 'vitest';
import { fyRange, planStatement, type Definition, type LoanInput, type Plan, type ProjectionYear } from '../engine/dscr';
import { addedInterest, months, schedule, type LoanTerms } from '../engine/loan';
import { projectReport, type Report, type ReportInput } from '../engine/report';
import { CASE_R } from './report.test';

const COMMON: Definition = { interest: 'term-loans', leases: 'no', years: 'repayment', average: 'totals' };

const TRIPADI_LOAN: LoanInput = { amount: 42230000, ratePct: 9, disbursed: '2026-12', moratoriumMonths: 12, instalments: 108, frequency: 'monthly', style: 'emi', holidayInterest: 'added' };
const tripadiYears = (): ProjectionYear[] => fyRange('2026-27', 11).map((fy, k) => ({
  fy, pbdit: 1e7 * 1.1 ** k, assetIncome: 0, depreciation: 1e6, nonCash: 0, interestOther: 1e6 * 1.1 ** k, otherLoansInterest: 0, otherLoansPrincipal: 0, existingEmis: 0, taxPct: 25.168,
}));
const SMALL_LOAN: LoanInput = { amount: 1000000, ratePct: 12, disbursed: '2026-01', moratoriumMonths: 3, instalments: 24, frequency: 'monthly', style: 'emi', holidayInterest: 'added' };
const smallYears = (): ProjectionYear[] => fyRange('2025-26', 3).map((fy) => ({
  fy, pbdit: 900000, assetIncome: 0, depreciation: 0, nonCash: 0, interestOther: 0, otherLoansInterest: 0, otherLoansPrincipal: 0, existingEmis: 0, taxPct: 25,
}));
const run = (p: ProjectionYear[], l: LoanInput) => planStatement(p, l, COMMON) as Plan;
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

describe('Tripadi Enterprises: the added interest deducted as the instalments repay it, earliest first', () => {
  const r = run(tripadiYears(), TRIPADI_LOAN);
  const at = (fy: string) => r.statement.rows.find((x) => x.fy === fy)!, profit = (fy: string) => r.profit.find((x) => x.fy === fy)!;
  it('works, and the two computations agree', () => expect('statement' in r).toBe(true));
  it('adds 12,81,224.02 in 2026-27 and 26,80,241.27 in 2027-28: a cost in the profit, on its own line', () => {
    expect(profit('2026-27').interestAdded).toBeCloseTo(1281224.0217, 2);
    expect(profit('2027-28').interestAdded).toBeCloseTo(2680241.2669, 2);
    // Book profit keeps it: all the interest charged is a cost of its year.
    expect(profit('2026-27').interestTL).toBeCloseTo(1281224.0217, 2);
    // Never a non-cash charge: its own line in the cash available.
    expect(r.years[0].nonCash).toBe(0);
    expect(r.years[0].interestAdded).toBeCloseTo(1281224.0217, 2);
  });
  it('releases 11,29,147.03 in 2027-28 and 28,32,318.26 in 2028-29, and nothing after', () => {
    expect(profit('2026-27').released).toBe(0);
    expect(profit('2027-28').released).toBeCloseTo(1129147.0296, 2);
    expect(profit('2028-29').released).toBeCloseTo(2832318.259, 2);
    for (const y of r.profit.filter((x) => x.fy > '2028-29')) expect(y.released).toBe(0);
  });
  it('taxes 20,13,440 in 2026-27, 16,10,181.40 in 2027-28 and 7,92,302.39 in 2028-29', () => {
    expect(profit('2026-27').tax).toBeCloseTo(2013440, 2);
    expect(profit('2027-28').tax).toBeCloseTo(1610181.3962, 2);
    expect(profit('2028-29').tax).toBeCloseTo(792302.3901, 2);
    expect(profit('2036-37').tax).toBeCloseTo(5581989.6126, 2);
  });
  it('gives DSCRs of 3.3129 in 2027-28 and 1.3451 in 2028-29, the later years as before, and an average of 1.879221', () => {
    expect(at('2027-28').dscr).toBeCloseTo(3.3129, 4);
    expect(at('2028-29').dscr).toBeCloseTo(1.3451, 4);
    expect(at('2029-30').dscr).toBeCloseTo(1.3474, 4);
    expect(at('2036-37').dscr).toBeCloseTo(3.5491, 4);
    expect(r.statement.average).toBeCloseTo(1.879221, 5);
    expect(r.statement.minimum).toEqual({ dscr: expect.closeTo(1.3451, 4), fy: '2028-29' });
  });
  it('deducts it once, in full: released over the loan = added, 39,61,465.29; total tax 3,28,31,477.23', () => {
    expect(sum(r.profit.map((x) => x.released))).toBeCloseTo(3961465.29, 2);
    expect(sum(r.profit.map((x) => x.interestAdded))).toBeCloseTo(3961465.29, 2);
    expect(sum(r.profit.map((x) => x.tax))).toBeCloseTo(32831477.23, 1);
  });
  it('the profit the tax sees is profit before tax + added − released, every year', () => {
    for (const y of r.profit) expect(y.taxProfit).toBeCloseTo(y.pbt + y.interestAdded - y.released, 6);
  });
});

describe('the small case: the whole holiday released in the first year of instalments', () => {
  const r = run(smallYears(), SMALL_LOAN), profit = (fy: string) => r.profit.find((x) => x.fy === fy)!;
  it('taxes 2,25,000 in 2025-26: nothing deducted for the 30,301 added', () => {
    expect(profit('2025-26').interestAdded).toBeCloseTo(30301, 2);
    expect(profit('2025-26').tax).toBeCloseTo(225000, 2);
  });
  it('releases all 30,301 in 2026-27, taxes 1,93,033.08, and the DSCR is 1.2147; 2027-28 stays 1.1753', () => {
    expect(profit('2026-27').released).toBeCloseTo(30301, 2);
    expect(profit('2026-27').tax).toBeCloseTo(193033.0838, 2);
    expect(r.statement.rows[1].dscr).toBeCloseTo(1.2147, 4);
    expect(r.statement.rows[2].dscr).toBeCloseTo(1.1753, 4);
    expect(sum(r.profit.map((x) => x.tax))).toBeCloseTo(634000.93, 1);
  });
});

describe('the release month by month (engine/loan.ts), earliest first', () => {
  const t = TRIPADI_LOAN as LoanTerms, ms = months(t);
  it('each month releases at most its principal and at most what is still unpaid', () => {
    let unpaid = 0;
    for (const m of ms) {
      unpaid += m.added ?? 0;
      expect(m.released ?? 0).toBeLessThanOrEqual(m.principal + 1e-9);
      expect(m.released ?? 0).toBeLessThanOrEqual(unpaid + 1e-9);
      unpaid -= m.released ?? 0;
    }
    expect(unpaid).toBeCloseTo(0, 6);
  });
  it('the year totals carry it: 11,29,147.03 and 28,32,318.26', () => {
    const s = schedule(t);
    expect(s.find((y) => y.fy === '2027-28')?.released).toBeCloseTo(1129147.0296, 2);
    expect(s.find((y) => y.fy === '2028-29')?.released).toBeCloseTo(2832318.259, 2);
  });
  it('interest paid leaves nothing to release', () => {
    expect(months({ ...t, holidayInterest: 'paid' }).some((m) => m.released)).toBe(false);
  });
});

describe("the holiday's ledger by year (addedInterest, shown on the paper): what was added, repaid and still owed", () => {
  const t = TRIPADI_LOAN as LoanTerms, years = schedule(t), rows = addedInterest(years);
  // Hand figures, scripts/dscr8-hand.ts (exact decimals, no engine): added 12,81,224 and 26,80,241; released 11,29,147
  // and 28,32,318; owed 12,81,224, then 28,32,318, then nil.
  it('runs from the first holiday year to the year the last of it is repaid', () => {
    expect(rows.map((r) => r.fy)).toEqual(['2026-27', '2027-28', '2028-29']);
    expect(rows.map((r) => Math.round(r.added))).toEqual([1281224, 2680241, 0]);
    expect(rows.map((r) => Math.round(r.released))).toEqual([0, 1129147, 2832318]);
    expect(rows.map((r) => Math.round(r.owed))).toEqual([1281224, 2832318, 0]);
  });
  it('owed a second way: the balance at year end less the drawn principal still unpaid', () => {
    let principal = 0, released = 0;
    for (const y of years) {
      principal += y.principal; released += y.released ?? 0;
      const r = rows.find((x) => x.fy === y.fy);
      if (r) expect(r.owed).toBeCloseTo(Math.max(0, y.closing - (t.amount - (principal - released))), 4);
    }
  });
  it("is empty when the holiday's interest is paid, or there is no holiday", () => {
    expect(addedInterest(schedule({ ...t, holidayInterest: 'paid' }))).toEqual([]);
    expect(addedInterest(schedule({ ...t, moratoriumMonths: 0 }))).toEqual([]);
  });
});

describe('the project report: added interest before the first sale is never deducted again as interest', () => {
  // Fictional case R as a new unit, sales from July 2026 (three months to start), a six-month holiday added. By hand, 10%
  // ÷ 12 a month on the growing balance: April to June adds 20,833.33 + 21,006.94 + 21,181.99 = 63,022.28, which goes into
  // the project's cost and is written off with the preliminary expenses; July to September adds 64,611.00 (`later`), a
  // cost of 2026-27. The balance 26,27,633.28 is repaid in 60 equal instalments of 43,793.89 from October; earliest first,
  // they repay the 63,022.28 first and the 64,611.00 by December (3 × 43,793.89 − 63,022.28 = 68,359.38 ≥ 64,611.00), so
  // all of it is deducted in 2026-27, the year it was charged, and none again later.
  const x: ReportInput = { ...CASE_R, monthsToStart: 3, loan: { ...CASE_R.loan, moratoriumMonths: 6, holidayInterest: 'added' } };
  const r = projectReport(x) as Report;
  it('works', () => expect('years' in r).toBe(true));
  it('adds 64,611.00 after the first sale and deducts exactly that, all in 2026-27', () => {
    expect(r.idc.later).toBeCloseTo(64611.0032, 3);
    expect(r.years[0].interestAdded).toBeCloseTo(64611.0032, 3);
    expect(r.years[0].released).toBeCloseTo(64611.0032, 3);
    expect(sum(r.years.map((y) => y.interestAdded))).toBeCloseTo(r.idc.later, 2);
    expect(sum(r.years.map((y) => y.released))).toBeCloseTo(r.idc.later, 2);
  });
  it('the profit the tax sees is book profit + added − released, every year', () => {
    for (const y of r.years) expect(y.taxProfit).toBeCloseTo(y.pbt + y.interestAdded - y.released, 6);
  });
  it('the debt service counts only the interest paid', () => {
    for (const y of r.years) expect(y.serviceInterest).toBeCloseTo(y.tlInterest - y.interestAdded, 6);
  });
});

describe('the same inputs give the same tax in the DSCR and in the project report', () => {
  // The report's years as the DSCR's projection: its profit before interest, depreciation and tax, its depreciation, its
  // preliminary expenses written off (a non-cash charge), its working-capital interest and guarantee fee, the same loan
  // and the same borrower. A sales start in the first month leaves nothing in the project's cost.
  const cases: [string, ReportInput][] = [
    ['a six-month holiday added, all released in the first year', { ...CASE_R, loan: { ...CASE_R.loan, moratoriumMonths: 6, holidayInterest: 'added' } }],
    ['a twelve-month holiday added, released over the next years', { ...CASE_R, loan: { ...CASE_R.loan, moratoriumMonths: 12, instalments: 48, holidayInterest: 'added' } }],
    ['a twelve-month holiday paid', { ...CASE_R, loan: { ...CASE_R.loan, moratoriumMonths: 12, instalments: 48, holidayInterest: 'paid' } }],
    ['an EMI loan, a nine-month holiday added', { ...CASE_R, loan: { ...CASE_R.loan, style: 'emi', moratoriumMonths: 9, instalments: 51, holidayInterest: 'added' } }],
  ];
  for (const [name, x] of cases) it(name, () => {
    const r = projectReport(x) as Report;
    expect('years' in r).toBe(true);
    const proj: ProjectionYear[] = r.years.map((y) => ({
      fy: y.fy, pbdit: y.pbdit, assetIncome: 0, depreciation: y.depreciation, nonCash: y.preliminary, interestOther: y.wcInterest + y.guaranteeFee,
      otherLoansInterest: 0, otherLoansPrincipal: 0, existingEmis: 0, taxBy: x.taxBy,
    }));
    const d = planStatement(proj, x.loan as LoanInput, COMMON) as Plan;
    expect('profit' in d).toBe(true);
    r.years.forEach((y, k) => {
      expect(d.profit[k].tax).toBeCloseTo(y.tax, 6);
      expect(d.profit[k].released).toBeCloseTo(y.released, 6);
    });
    // Deducted once, in full, over the loan.
    expect(sum(r.years.map((y) => y.released))).toBeCloseTo(sum(r.years.map((y) => y.interestAdded)), 4);
  });
});
