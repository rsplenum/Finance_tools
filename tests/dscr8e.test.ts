/**
 * DSCR8e (D-12 points 15, 16, 18, 22, 23, 40, 44): the depreciation's break point, and what the paper says it rests on.
 *
 * Every expected figure is copied from scripts/dscr8-hand.ts (node scripts/dscr8-hand.ts, its `depBreak` part), a
 * separate script that knows only the case's loan terms and the law and never reads the engine (rule 15). The case is
 * fictional (D-BIZ-02). 1.25 and 1.33 are test inputs, never a lender's norm in the engine.
 *
 * Tripadi Enterprises (as tests/dscr8a2.test.ts): ₹4,22,30,000 at 9%, drawn December 2026, a 12-month holiday with its
 * interest added, 108 EMIs; PBDIT ₹1 crore growing 10%, depreciation ₹10 lakh, working-capital interest ₹10 lakh growing
 * 10%, tax 25.168%. Each year's profit for tax stays above nil, so every rupee less of depreciation is 25.168 paise more
 * tax: ₹2,51,680 a year with none at all.
 *   None at all: lowest 2028-29 1.311613 (the whole model worked again agrees), so against 1.25 it may fall to nil.
 *   Against 1.33: it may fall ₹4,51,571.6878 a year (45.157169%) before 2028-29 reaches it.
 *
 * Depreciation that differs by year (review of #335): ₹60 lakh a year to 2028-29, then ₹10 lakh, against 1.38. The cut
 * in the first three years shrinks the loss 2028-29 sets off in 2029-30, so 2029-30 binds at 12.576337% of each year's:
 * ₹1,25,763.37 of its own ₹10 lakh, but ₹7,54,580.22 of each ₹60 lakh before it. The share is put back through
 * dscr-check.ts's planCheck, the second computation, and the tile shows the share and the year, never one year's rupees
 * as every year's.
 */
import { describe, expect, it } from 'vitest';
import { fyRange, type Definition, type LoanInput, type ProjectionYear } from '../engine/dscr';
import { breakPoints, type BreakPoints } from '../engine/lender';
import { planCheck } from '../engine/dscr-check';
import { breaksView, reachItems } from '../site/src/dscr/model';
import type { LoanTerms } from '../engine/loan';

const COMMON: Definition = { interest: 'term-loans', leases: 'no', years: 'repayment', average: 'totals' };
const TRIPADI_LOAN: LoanInput = { amount: 42230000, ratePct: 9, disbursed: '2026-12', moratoriumMonths: 12, instalments: 108, frequency: 'monthly', style: 'emi', holidayInterest: 'added' };
const tripadiYears = (dep = 1e6): ProjectionYear[] => fyRange('2026-27', 11).map((fy, k) => ({
  fy, pbdit: 1e7 * 1.1 ** k, assetIncome: 0, depreciation: dep, nonCash: 0, interestOther: 1e6 * 1.1 ** k, otherLoansInterest: 0, otherLoansPrincipal: 0, existingEmis: 0, taxPct: 25.168,
}));
const ok = <T extends object>(r: T | { needs: string[] } | { blocked: string } | undefined): T => {
  expect(r).toBeDefined();
  expect(r && ('needs' in r || 'blocked' in r) ? r : undefined).toBeUndefined();
  return r as T;
};

describe('point 18: how far the depreciation may fall', () => {
  it('Tripadi against 1.25: none at all still leaves 2028-29 at 1.311613', () => {
    const b = ok<BreakPoints>(breakPoints(tripadiYears(), TRIPADI_LOAN, COMMON, 1.25, undefined, { depreciation: true }));
    expect(b.depreciation).toEqual({ nil: expect.closeTo(1.311613, 6), fy: '2028-29' });
  });
  it('Tripadi against 1.33: it may fall ₹4,51,571.69 per year (45.157169%) before 2028-29 reaches it', () => {
    const b = ok<BreakPoints>(breakPoints(tripadiYears(), TRIPADI_LOAN, COMMON, 1.33, undefined, { depreciation: true }));
    const d = b.depreciation as { pct: number; by: number; fy: string; varies: boolean };
    expect(d).toMatchObject({ fy: '2028-29', varies: false });
    expect(d.by).toBeCloseTo(451571.6878, 3);
    expect(d.pct).toBeCloseTo(45.157169, 5);
    // Put back by hand through the second computation: the depreciation less by that much gives the benchmark.
    expect(planCheck(tripadiYears(1e6 - d.by), TRIPADI_LOAN as LoanTerms, COMMON).minimum?.dscr).toBeCloseTo(1.33, 8);
    // The same rupees every year, so the tile gives them.
    expect(reachItems(breaksView(b, 1.33)).find((x) => x.id === 'depreciation')).toMatchObject({ value: 'about ₹4.52 lakh', note: '45.2% of it, every year' });
  });
  it('depreciation that differs by year: the share of each year’s and the year that binds, never one year’s rupees as every year’s', () => {
    const years = (cut = 0) => tripadiYears().map((p, k) => ({ ...p, depreciation: (k < 3 ? 6e6 : 1e6) * (1 - cut) }));
    const b = ok<BreakPoints>(breakPoints(years(), TRIPADI_LOAN, COMMON, 1.38, undefined, { depreciation: true }));
    const d = b.depreciation as { pct: number; by: number; fy: string; varies: boolean };
    expect(d).toMatchObject({ fy: '2029-30', varies: true });
    expect(d.pct).toBeCloseTo(12.576337, 5);
    expect(d.by).toBeCloseTo(125763.3694, 3);
    // The second computation: every year less by that share meets 1.38 in its lowest year, and that year is 2029-30.
    const back = planCheck(years(d.pct / 100), TRIPADI_LOAN as LoanTerms, COMMON).minimum;
    expect(back?.dscr).toBeCloseTo(1.38, 8);
    expect(back?.fy).toBe('2029-30');
    // 2026-27 to 2028-29 lose ₹7,54,580.22 each, six times 2029-30's rupees: the tile gives the share and the year.
    expect((d.pct / 100) * 6e6).toBeCloseTo(754580.2162, 3);
    const tile = reachItems(breaksView(b, 1.38)).find((x) => x.id === 'depreciation');
    expect(tile).toMatchObject({ label: 'Depreciation can fall by', value: '12.6%', note: 'of each year’s; 2029-30 reaches 1.38 first' });
    expect(tile?.value).not.toMatch(/₹/);
  });
  it('only when asked, only while the lowest year meets the benchmark, and only with some depreciation', () => {
    expect(ok<BreakPoints>(breakPoints(tripadiYears(), TRIPADI_LOAN, COMMON, 1.25)).depreciation).toBeUndefined();
    expect(ok<BreakPoints>(breakPoints(tripadiYears(), TRIPADI_LOAN, COMMON, 1.4, undefined, { depreciation: true })).depreciation).toBeUndefined();
    expect(ok<BreakPoints>(breakPoints(tripadiYears(0), TRIPADI_LOAN, COMMON, 1.25, undefined, { depreciation: true })).depreciation).toBeUndefined();
  });
});
