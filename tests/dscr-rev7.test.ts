/**
 * REV7 (22-11-2026): the audited year is the base, its finance cost asked in two parts, and the years ahead grow at the rate
 * this year's estimate implies. Fictional case R, model-worked by hand and again by a separate route (not from any real
 * borrower):
 * - FY 2025-26: profit before tax 10,00,000, tax 2,50,000 (after tax 7,50,000), depreciation 3,00,000, term-loan interest
 *   1,50,000, working-capital interest 50,000, term-loan principal repaid 4,00,000.
 * - Base: profit before interest, depreciation and tax 10,00,000 + 3,00,000 + 1,50,000 + 50,000 = 15,00,000. Again from
 *   the bottom: 7,50,000 + 2,50,000 tax + 50,000 + 1,50,000 + 3,00,000 = 15,00,000.
 * - Common method (only term-loan interest added back and in debt service): cash 7,50,000 + 3,00,000 + 1,50,000 =
 *   12,00,000; service 4,00,000 + 1,50,000 = 5,50,000; DSCR 2.181818. Again: (15,00,000 − 50,000 − 2,50,000) ÷ 5,50,000
 *   = 12,00,000 ÷ 5,50,000.
 * - This year's estimate 16,50,000 over the base 15,00,000: 10% a year (16,50,000 ÷ 15,00,000 = 1.10; and 1,50,000 ÷
 *   15,00,000 = 0.10).
 */
import { describe, it, expect } from 'vitest';
import { pastBase, pastStatement, type Definition, type Past, type PastYear } from '../engine/dscr';
import { impliedGrowth } from '../engine/project';

const COMMON: Definition = { interest: 'term-loans', leases: 'no', years: 'repayment', average: 'totals' };
const R: PastYear = { fy: '2025-26', pbt: 1000000, tax: 250000, depreciation: 300000, interestTL: 150000, interestOther: 50000, principalTL: 400000 };

describe('the audited year as the base (REV7, case R)', () => {
  it('derives the base year from its six lines, the finance cost in two parts', () => {
    expect(pastBase(R)).toEqual({ pbdit: 1500000, depreciation: 300000, interestOther: 50000 });
  });

  it('adds back and counts only the term loans\' interest', () => {
    const r = (pastStatement([R], COMMON, '2026-27') as Past).statement.rows[0];
    expect(r).toMatchObject({ available: 1200000, service: 550000, counted: true });
    expect(r.dscr).toBeCloseTo(12 / 5.5, 9);
    expect(r.dscr).toBeCloseTo((1500000 - 50000 - 250000) / (400000 + 150000), 9);
  });

  it('asks both parts when no finance cost is given, and checks them against one that is', () => {
    expect(pastBase({ ...R, interestOther: undefined })).toEqual({ needs: ['Interest on working capital for 2025-26'] });
    expect('needs' in pastBase({ ...R, financeCost: 300000 })).toBe(true);
    expect(pastBase({ ...R, financeCost: 200000 })).toEqual({ pbdit: 1500000, depreciation: 300000, interestOther: 50000 });
  });

  it('finds the growth this year\'s estimate implies', () => {
    const g = impliedGrowth(1500000, 1650000, 'Profit') as { pct: number };
    expect(g.pct).toBeCloseTo(10, 9);
    expect(g.pct).toBeCloseTo(((1650000 - 1500000) / 1500000) * 100, 9);
    expect(impliedGrowth(-100000, 1650000, 'Profit')).toHaveProperty('needs');
    expect(impliedGrowth(1500000, undefined, 'Profit')).toHaveProperty('needs');
  });
});
