/**
 * DSCR8 A10, D-POL-30: the average and the lowest year over the new loan's tenure only (Rahul, 29-11-2026: "The average
 * dscr is CFADS divided by debt service but during only the tenure of the loan"). A year a running loan or existing EMIs
 * still pay in after the new loan's last instalment is not counted, nor, under the common method, a year of the new
 * loan's holiday (interest paid, no principal). The RBI and Schedule III methods count every year of debt service, so
 * the holiday's year, its interest paid, stays in their average.
 *
 * Fictional case P (tests/dscr.test.ts), taxed as a firm at 31.2% so each line can be worked by hand: profit before
 * interest, depreciation and tax 15,00,000 growing 10% a year, the new asset's 1,80,000 then 3,60,000 a year,
 * depreciation 2,00,000, working-capital interest 1,00,000, existing EMIs 4,80,000, 4,35,000, 3,00,000, 3,00,000.
 * Cash available = profit before interest, depreciation and tax + the asset's income − working-capital interest − tax.
 *
 * Case 1, ₹12,00,000 at 12% (1% a month), drawn April 2026, 6 months' holiday, 8 quarterly instalments of 1,50,000
 * (December 2026 to September 2028): interest 72,000 + 36,000 + 31,500 = 1,39,500; then 27,000 + 22,500 + 18,000 +
 * 13,500 = 81,000; then 9,000 + 4,500 = 13,500.
 *   2026-27: before tax 16,80,000 − 2,00,000 − 1,39,500 − 1,00,000 = 12,40,500, tax 3,87,036; cash 11,92,964 against
 *     3,00,000 + 1,39,500 + 4,80,000 = 9,19,500.
 *   2027-28: before tax 16,29,000, tax 5,08,248; cash 14,01,752 against 6,00,000 + 81,000 + 4,35,000 = 11,16,000.
 *   2028-29: before tax 18,61,500, tax 5,80,788; cash 14,94,212 against 3,00,000 + 13,500 + 3,00,000 = 6,13,500.
 *   2029-30: the EMIs alone, 3,00,000, after the new loan's last instalment: not counted.
 *   Average 40,88,928 / 26,49,000 = 1.5436; lowest 2027-28, 14,01,752 / 11,16,000 = 1.2561.
 *   Before A10 2029-30 counted too: cash 23,56,500 − 1,00,000 − 6,41,628 = 16,14,872 against 3,00,000, average
 *   57,03,800 / 29,49,000 = 1.9341.
 * Case 2, the same loan with 12 months' holiday (interest 1,44,000 paid in 2026-27) and 8 quarterly instalments from June
 * 2027 to March 2029: interest 36,000 + 31,500 + 27,000 + 22,500 = 1,17,000; then 18,000 + 13,500 + 9,000 + 4,500 = 45,000.
 *   2026-27: before tax 16,80,000 − 2,00,000 − 1,44,000 − 1,00,000 = 12,36,000, tax 3,85,632; cash 11,94,368 against
 *     1,44,000 + 4,80,000 = 6,24,000: the holiday's year.
 *   2027-28: before tax 15,93,000, tax 4,97,016; cash 14,12,984 against 6,00,000 + 1,17,000 + 4,35,000 = 11,52,000.
 *   2028-29: before tax 18,30,000, tax 5,70,960; cash 15,04,040 against 6,00,000 + 45,000 + 3,00,000 = 9,45,000.
 *   Common method: 29,17,024 / 20,97,000 = 1.3910. Years with any debt service: 41,11,392 / 27,21,000 = 1.5110.
 */
import { describe, expect, it } from 'vitest';
import { planStatement, type Definition, type Plan, type ProjectionYear } from '../engine/dscr';
import type { LoanTerms } from '../engine/loan';

const LOAN: LoanTerms = { amount: 1200000, ratePct: 12, disbursed: '2026-04', moratoriumMonths: 6, instalments: 8, frequency: 'quarterly', style: 'equal-principal' };
const COMMON: Definition = { interest: 'term-loans', leases: 'no', years: 'repayment', average: 'totals' };
const P: ProjectionYear[] = ['2026-27', '2027-28', '2028-29', '2029-30'].map((fy, i) => ({
  fy, pbdit: [1500000, 1650000, 1815000, 1996500][i], assetIncome: [180000, 360000, 360000, 360000][i], depreciation: 200000, nonCash: 0,
  interestOther: 100000, otherLoansInterest: 0, otherLoansPrincipal: 0, existingEmis: [480000, 435000, 300000, 300000][i], taxBy: 'firm',
}));
const plan = (loan: LoanTerms, def: Definition) => planStatement(P, loan, def) as Plan;
const counted = (p: Plan) => p.statement.rows.filter((r) => r.counted).map((r) => [r.fy, Math.round(r.available), Math.round(r.service)]);

describe('the average over the new loan\'s tenure only (A10, D-POL-30)', () => {
  it('leaves out a year only the existing EMIs pay in, after the new loan\'s last instalment', () => {
    const p = plan(LOAN, COMMON);
    expect(counted(p)).toEqual([['2026-27', 1192964, 919500], ['2027-28', 1401752, 1116000], ['2028-29', 1494212, 613500]]);
    expect(p.statement.rows[3]).toMatchObject({ fy: '2029-30', counted: false });
    expect(p.statement.average?.toFixed(4)).toBe('1.5436');
    expect([p.statement.minimum?.fy, p.statement.minimum?.dscr.toFixed(4)]).toEqual(['2027-28', '1.2561']);
    // The last year has existing EMIs in it, so it is no part year to leave out (D-POL-25).
    expect(p.statement.without).toBeUndefined();
  });
  it('leaves out the moratorium\'s year under the common method, though interest and EMIs are paid in it', () => {
    const p = plan({ ...LOAN, moratoriumMonths: 12 }, COMMON);
    expect(counted(p)).toEqual([['2027-28', 1412984, 1152000], ['2028-29', 1504040, 945000]]);
    expect(p.statement.average?.toFixed(4)).toBe('1.3910');
  });
  it('keeps the moratorium\'s year where the method counts every year of debt service (RBI, Schedule III), never a year after the tenure', () => {
    const p = plan({ ...LOAN, moratoriumMonths: 12 }, { ...COMMON, years: 'debt-service' });
    expect(counted(p)).toEqual([['2026-27', 1194368, 624000], ['2027-28', 1412984, 1152000], ['2028-29', 1504040, 945000]]);
    expect(p.statement.average?.toFixed(4)).toBe('1.5110');
  });
});
