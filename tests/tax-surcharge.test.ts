/**
 * CONV4 (docs/CONVENTIONS.md row 53): the DSCR's stated rate, 31.2% (engine/data/defaults.json `tax`), is a firm's, and a
 * firm pays a 12% surcharge above ₹1,00,00,000 of profit, with marginal relief just above it (engine/data/tax.json, firm;
 * Finance Act 2026, First Schedule Part III, Paragraphs C and F). Fictional case S (D-BIZ-02: invented figures), worked
 * by hand below: model-worked, not yet golden.
 */
import { describe, it, expect } from 'vitest';
import { planStatement, type Definition, type Plan, type ProjectionYear } from '../engine/dscr';
import { breakPoints } from '../engine/lender';
import { taxOn, assumedFirm, borrowerOf, type Borrower } from '../engine/tax';
import { ASSUMED, taxAssumedIn, withBorrower } from '../site/src/dscr/model';
import type { LoanTerms } from '../engine/loan';

// Case A's loan (tests/dscr.test.ts) at 25 times the amount: 3 crore at 12%, six months' holiday, 12 quarterly instalments
// of equal principal. Interest 35,25,000 · 25,50,000 · 13,50,000 · 2,25,000; principal 50 lakh, 1 crore, 1 crore, 50 lakh.
const LOAN: LoanTerms = { amount: 30000000, ratePct: 12, disbursed: '2026-04', moratoriumMonths: 6, instalments: 12, frequency: 'quarterly', style: 'equal-principal' };
const COMMON: Definition = { interest: 'term-loans', leases: 'no', years: 'repayment', average: 'totals' };
const year = (fy: string, pbdit: number, depreciation: number, more: Partial<ProjectionYear> = {}): ProjectionYear =>
  ({ fy, pbdit, assetIncome: 0, depreciation, nonCash: 0, interestOther: 500000, otherLoansInterest: 0, otherLoansPrincipal: 0, existingEmis: 0, taxPct: 31.2, ...more });
const CASE_S = (more: Partial<ProjectionYear> = {}) => [year('2026-27', 18000000, 1500000, more), year('2027-28', 24000000, 1300000, more), year('2028-29', 13150000, 1100000, more), year('2029-30', 10000000, 1000000, more)];
const run = (proj: ProjectionYear[]) => planStatement(proj, LOAN, COMMON) as Plan;

describe('the stated rate takes a firm\'s surcharge above ₹1 crore', () => {
  // The firm's relief binds while 30% × 1.12 × X exceeds 30,00,000 + (X − 1,00,00,000): X below 7,00,00,000 ÷ 0.664,
  // 1,05,42,168.67. Above it the tax is 30% × 1.12 × 1.04 = 34.944% of the profit.
  // 2026-27: 1,80,00,000 − 15,00,000 − 35,25,000 − 5,00,000 = 1,24,75,000 (clear of the relief); tax 34.944% = 43,59,264;
  //   cash 1,80,00,000 − 5,00,000 − 43,59,264 = 1,31,40,736; service 85,25,000; DSCR 1.5414.
  // 2027-28: 2,40,00,000 − 13,00,000 − 25,50,000 − 5,00,000 = 1,96,50,000; tax 68,66,496; cash 1,66,33,504 ÷ 1,25,50,000 = 1.3254.
  // 2028-29: 1,31,50,000 − 11,00,000 − 13,50,000 − 5,00,000 = 1,02,00,000, inside the relief: 34,27,200 before cess is
  //   capped at 30,00,000 + 2,00,000 = 32,00,000, tax 33,28,000 (31.2% flat would be 31,82,400); cash 93,22,000 ÷
  //   1,13,50,000 = 0.8213.
  // 2029-30: 1,00,00,000 − 10,00,000 − 2,25,000 − 5,00,000 = 82,75,000, below the line: 31.2%, 25,81,800; cash 69,18,200 ÷
  //   52,25,000 = 1.3241.
  it('works case S year by year, the relief year too, and the check agrees', () => {
    const p = run(CASE_S({ taxAssumed: true }));
    expect(p.profit.map((y) => [y.fy, y.pbt.toFixed(2), y.tax.toFixed(2)])).toEqual([
      ['2026-27', '12475000.00', '4359264.00'], ['2027-28', '19650000.00', '6866496.00'], ['2028-29', '10200000.00', '3328000.00'], ['2029-30', '8275000.00', '2581800.00'],
    ]);
    expect(p.statement.rows.map((r) => [r.fy, r.available.toFixed(2), r.service.toFixed(2), r.dscr?.toFixed(4)])).toEqual([
      ['2026-27', '13140736.00', '8525000.00', '1.5414'], ['2027-28', '16633504.00', '12550000.00', '1.3254'],
      ['2028-29', '9322000.00', '11350000.00', '0.8213'], ['2029-30', '6918200.00', '5225000.00', '1.3241'],
    ]);
  });
  // A rate the borrower types is their own effective rate, taken flat: 2026-27 31.2% × 1,24,75,000 = 38,92,200.
  it('a typed rate stays flat', () => {
    const p = run(CASE_S());
    expect(p.profit.map((y) => y.tax.toFixed(2))).toEqual(['3892200.00', '6130800.00', '3182400.00', '2581800.00']);
  });
  it('the stated rate is exactly a firm\'s', () => {
    const firm = borrowerOf('firm') as Borrower;
    for (const x of [500000, 10000000, 10200000, 10542168, 12475000, 50000000]) expect(taxOn(x, assumedFirm(31.2))).toBeCloseTo(taxOn(x, firm), 6);
  });
  // The review's case: 3 crore at 12% by 60 monthly EMIs, PBDIT 1,55,00,000 flat, depreciation 10 lakh, the stated rate:
  // with the surcharge the lowest year fails 1.35, so the rate the plan can take must sit below 31.2%, never above it
  // (flat it would read 33.49%, against a verdict that fails). Put back with the surcharge, it meets 1.35.
  it('the tax-rate break point keeps the surcharge, so it agrees with the verdict', () => {
    const loan: LoanTerms = { amount: 30000000, ratePct: 12, disbursed: '2026-04', moratoriumMonths: 0, instalments: 60, frequency: 'monthly', style: 'emi' };
    const proj = ['2026-27', '2027-28', '2028-29', '2029-30', '2030-31'].map((fy) => year(fy, 15500000, 1000000, { interestOther: 0, taxAssumed: true }));
    expect((planStatement(proj, loan, COMMON) as Plan).statement.minimum!.dscr).toBeLessThan(1.35);
    const pct = (breakPoints(proj, loan, COMMON, 1.35) as { tax?: { pct: number } }).tax!.pct;
    expect(pct).toBeLessThan(31.2);
    expect((planStatement(proj.map((y) => ({ ...y, taxPct: pct })), loan, COMMON) as Plan).statement.minimum!.dscr).toBeCloseTo(1.35, 3);
  });
  it('the page marks the years only while the stated rate stands', () => {
    expect(taxAssumedIn(ASSUMED)).toBe(true);
    expect(taxAssumedIn({ ...ASSUMED, cells: { ...ASSUMED.cells, taxPct: ['30'] } })).toBe(false);
    expect(taxAssumedIn(withBorrower(ASSUMED, 'firm'))).toBe(false);
  });
});
