/**
 * ISCR (Rahul, 14-12-2026; docs/SEO-PLAN.md tradeoff 4): the interest service cover beside the DSCR, worked twice
 * (`iscr` in engine/lender.ts from the plan's profit, `iscrCheck` in engine/lender-check.ts from planCheck's closed forms).
 *
 * Every expected figure is copied from scripts/dscr8-hand.ts (node scripts/dscr8-hand.ts, its `iscrHand` part), a
 * separate script that knows only each case's loan terms and the law and never reads the engine (rule 15). The cases are
 * DSCR8a2's fictional ones (D-BIZ-02).
 *
 * Tripadi Enterprises (₹4,22,30,000 at 9%, drawn December 2026, a 12-month holiday with its interest added, 108 EMIs; PBDIT
 * ₹1 crore growing 10%, depreciation ₹10 lakh, working-capital interest ₹10 lakh growing 10%, tax 25.168%):
 *   11 years, 2026-27 (the holiday's, its interest all added) to 2036-37; lowest 2027-28 1.822076 (cash 93,89,818.60,
 *   interest 51,53,361.42); average 3.476332; 2026-27 cash 79,86,560.00, interest 22,81,224.02, ISCR 3.500998.
 *   By hand for 2026-27: the added interest is not deducted for tax that year, so tax = 25.168% × (1,00,00,000 − 10,00,000
 *   depreciation − 10,00,000 working-capital interest) = 20,13,440 and cash = 1,00,00,000 − 20,13,440 = 79,86,560.
 * The small case (₹10 lakh at 12%, drawn January 2026, 3 months' holiday added, 24 EMIs; PBDIT ₹9 lakh, tax 25%):
 *   3 years; lowest 2026-27 7.245988 (cash 7,06,966.92, interest 97,566.66); average 12.597840; 2025-26 cash 6,75,000.00,
 *   interest 30,301.00 (1% a month compounded three months: 10,000 + 10,100 + 10,201).
 */
import { describe, expect, it } from 'vitest';
import { fyRange, type Definition, type LoanInput, type ProjectionYear } from '../engine/dscr';
import { iscr, LENDER, type Iscr } from '../engine/lender';
import { iscrCheck } from '../engine/lender-check';
import type { LoanTerms } from '../engine/loan';

const COMMON: Definition = { interest: 'term-loans', leases: 'no', years: 'repayment', average: 'totals' };
const TRIPADI_LOAN: LoanInput = { amount: 42230000, ratePct: 9, disbursed: '2026-12', moratoriumMonths: 12, instalments: 108, frequency: 'monthly', style: 'emi', holidayInterest: 'added' };
const tripadiYears = (): ProjectionYear[] => fyRange('2026-27', 11).map((fy, k) => ({
  fy, pbdit: 1e7 * 1.1 ** k, assetIncome: 0, depreciation: 1e6, nonCash: 0, interestOther: 1e6 * 1.1 ** k, otherLoansInterest: 0, otherLoansPrincipal: 0, existingEmis: 0, taxPct: 25.168,
}));
const SMALL_LOAN: LoanInput = { amount: 1000000, ratePct: 12, disbursed: '2026-01', moratoriumMonths: 3, instalments: 24, frequency: 'monthly', style: 'emi', holidayInterest: 'added' };
const smallYears = (): ProjectionYear[] => fyRange('2025-26', 3).map((fy) => ({
  fy, pbdit: 900000, assetIncome: 0, depreciation: 0, nonCash: 0, interestOther: 0, otherLoansInterest: 0, otherLoansPrincipal: 0, existingEmis: 0, taxPct: 25,
}));
const ok = (r: ReturnType<typeof iscr>): Iscr => {
  expect(r && ('needs' in r || 'blocked' in r) ? r : undefined).toBeUndefined();
  expect(r).toBeDefined();
  return r as Iscr;
};

describe('ISCR: the interest service cover, worked twice', () => {
  it('Tripadi: 11 years from the moratorium\'s; lowest 2027-28 1.822076, average 3.476332', () => {
    const r = ok(iscr(tripadiYears(), TRIPADI_LOAN, COMMON));
    expect(r.years.map((y) => y.fy)).toEqual(fyRange('2026-27', 11));
    expect(r.minimum).toEqual({ fy: '2027-28', iscr: expect.closeTo(1.822076, 6) });
    expect(r.average).toBeCloseTo(3.476332, 6);
    const [first, second] = r.years;
    expect(first.cash).toBeCloseTo(7986560, 2);
    expect(first.interest).toBeCloseTo(2281224.02, 2);
    expect(first.iscr).toBeCloseTo(3.500998, 6);
    expect(second.cash).toBeCloseTo(9389818.6, 2);
    expect(second.interest).toBeCloseTo(5153361.42, 2);
    expect(r.whole).toBe(false);
  });
  it('the small case: 3 years; lowest 2026-27 7.245988, average 12.597840', () => {
    const r = ok(iscr(smallYears(), SMALL_LOAN, COMMON));
    expect(r.years.map((y) => y.fy)).toEqual(['2025-26', '2026-27', '2027-28']);
    expect(r.minimum).toEqual({ fy: '2026-27', iscr: expect.closeTo(7.245988, 6) });
    expect(r.average).toBeCloseTo(12.59784, 6);
    expect(r.years[0].cash).toBeCloseTo(675000, 2);
    expect(r.years[0].interest).toBeCloseTo(30301, 2);
    expect(r.years[1].cash).toBeCloseTo(706966.92, 2);
    expect(r.years[1].interest).toBeCloseTo(97566.66, 2);
  });
  it('the mean of the years when the method averages the years, the lowest unchanged', () => {
    const r = ok(iscr(smallYears(), SMALL_LOAN, { ...COMMON, average: 'mean' }));
    // (22.276493 + 7.245988 + 18.933245) ÷ 3, from the hand script's yearly figures.
    expect(r.average).toBeCloseTo((22.276493 + 7.245988 + 18.933245) / 3, 5);
    expect(r.minimum.iscr).toBeCloseTo(7.245988, 6);
  });
  it('does not follow the DSCR\'s choice of interest: the same cover under every method', () => {
    const a = ok(iscr(tripadiYears(), TRIPADI_LOAN, COMMON)), b = ok(iscr(tripadiYears(), TRIPADI_LOAN, { ...COMMON, interest: 'all-borrowings' }));
    expect(b.average).toBeCloseTo(a.average, 9);
    expect(b.minimum).toEqual(a.minimum);
  });
  it('an EMI typed as one sum counts whole as interest (is conservative), and is said', () => {
    const ys = smallYears().map((p) => ({ ...p, existingEmis: 120000 }));
    const r = ok(iscr(ys, SMALL_LOAN, COMMON));
    // The EMI's interest is not in the profit, so the cash is as before and the interest 1,20,000 more.
    expect(r.years[0].cash).toBeCloseTo(675000, 2);
    expect(r.years[0].interest).toBeCloseTo(150301, 2);
    expect(r.whole).toBe(true);
  });
  it('a proprietor\'s drawings come off the cash, as off the DSCR\'s', () => {
    const r = ok(iscr(smallYears().map((p) => ({ ...p, drawings: 240000 })), SMALL_LOAN, COMMON));
    expect(r.years[0].cash).toBeCloseTo(675000 - 240000, 2);
  });
  it('the second way, from planCheck\'s closed forms, gives the same figures on its own', () => {
    const c = iscrCheck(tripadiYears(), TRIPADI_LOAN as LoanTerms, COMMON);
    expect(c.minimum).toEqual({ fy: '2027-28', iscr: expect.closeTo(1.822076, 6) });
    expect(c.average).toBeCloseTo(3.476332, 6);
  });
  it('asks what the DSCR asks, and says where it comes from', () => {
    const r = iscr(smallYears(), { ...SMALL_LOAN, ratePct: undefined }, COMMON);
    expect(r && 'needs' in r).toBe(true);
    expect(LENDER.iscr.sure).toBe('illustrative');
    expect(LENDER.iscr.date).toBe('2026-12-14');
  });
});
