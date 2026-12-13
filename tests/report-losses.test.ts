/**
 * TAX1's leftover (D-POL-28): an expansion's losses carried in from its last return, asked on the project report under
 * Professional and set off by the DSCR's plan as it sets off the years' own. Fictional case E (tests/expansion.test.ts,
 * D-BIZ-02), a firm taxed at 31.2%: 2026-27's profit for tax 12,62,610.68, PBDIT 18,53,125, the limit's interest 27,500,
 * debt service 1,07,291.67 + 5,00,000 = 6,07,291.67 (each worked by hand there).
 *
 * Worked by hand, and again by a short script apart from the engine (the set-off in order, then the tax and the cash):
 * - Case E-loss: a business loss of 5,00,000 from 2023-24 and unabsorbed depreciation of 2,00,000. The business loss
 *   first, then the depreciation (s. 112(3) of the 2025 Act): taxed 12,62,610.68 − 5,00,000 − 2,00,000 = 5,62,610.68; tax
 *   × 31.2% = 1,75,534.53 (3,93,934.53 without); cash 18,53,125 − 27,500 − 1,75,534.53 = 16,50,090.47; DSCR ÷ 6,07,291.67
 *   = 2.7171 (2.3575 without). Nothing is left to carry, so 2027-28 is as without.
 * - Case E-lapse: a business loss of 15,00,000 from 2018-19. Its eighth year after is 2026-27: it takes the whole
 *   12,62,610.68, taxed nil; the 2,37,389.32 left lapses at the year's end. Cash 18,25,625.00; DSCR 3.0062. 2027-28 as without.
 */
import { describe, it, expect } from 'vitest';
import { projectReport, type Report, type ReportInput } from '../engine/report';
import { lossesCheck } from '../engine/dscr-check';
import { CASE_R } from './report.test';

const LINE: ReportInput = { ...CASE_R, salesBy: 'expansion', sales: 7000000, salesGrowthPct: 10, capacity: 500000, price: 25, utilisationPct: [55, 70, 85], priceGrowthPct: 5, monthsToStart: 6, running: [] };
const base = projectReport(LINE) as Report;
const rs = (x: number) => Math.round(x * 100) / 100;

describe('an expansion\'s losses carried in (TAX1)', () => {
  it('case E-loss: the business loss first, then the depreciation, then the tax', () => {
    const e = projectReport({ ...LINE, lossesBefore: { business: [{ fy: '2023-24', amount: 500000 }], depreciation: 200000 } }) as Report, y1 = e.years[0];
    const l = e.plan.losses?.[0];
    expect([l?.broughtBusiness, l?.broughtDepreciation, l?.setOffBusiness, l?.setOffDepreciation, l?.carried].map((x) => rs(x ?? NaN))).toEqual([500000, 200000, 500000, 200000, 0]);
    expect([rs(l?.taxable as number), rs(y1.tax), y1.available.toFixed(2), y1.dscr?.toFixed(4)]).toEqual([562610.68, 175534.53, '1650090.47', '2.7171']);
    // The second route: the ledger from running totals (dscr-check.ts) on the same years.
    const again = lossesCheck(e.years.map((y) => ({ fy: y.fy, pbt: y.taxProfit, depreciation: y.taxDepreciation })), { business: [{ fy: '2023-24', amount: 500000 }], depreciation: 200000 });
    expect(rs(again[0].taxable)).toBe(562610.68);
    expect(rs(e.years[1].tax)).toBe(rs(base.years[1].tax));
  });
  it('case E-lapse: a loss in its eighth year takes what it can and lapses the rest', () => {
    const e = projectReport({ ...LINE, lossesBefore: { business: [{ fy: '2018-19', amount: 1500000 }] } }) as Report, l = e.plan.losses?.[0];
    expect([l?.setOffBusiness, l?.lapsed, l?.carried, l?.taxable].map((x) => rs(x ?? NaN))).toEqual([1262610.68, 237389.32, 0, 0]);
    expect([rs(e.years[0].tax), e.years[0].available.toFixed(2), e.years[0].dscr?.toFixed(4)]).toEqual([0, '1825625.00', '3.0062']);
    expect(rs(e.years[1].tax)).toBe(rs(base.years[1].tax));
  });
  it('a loss from longer ago than the law allows is not brought in', () => {
    const e = projectReport({ ...LINE, lossesBefore: { business: [{ fy: '2017-18', amount: 500000 }] } }) as Report;
    expect(rs(e.years[0].tax)).toBe(393934.53);
  });
  it('asks the year a business loss arose in, never taking it as any year', () => {
    const n = projectReport({ ...LINE, lossesBefore: { business: [{ fy: '', amount: 500000 }] } });
    expect('needs' in n && n.needs).toEqual(['The year the business loss of 500000 arose, before 2026-27']);
  });
  it('a new unit has no loss from before it: any typed is not taken', () => {
    const r = projectReport(CASE_R) as Report, again = projectReport({ ...CASE_R, lossesBefore: { business: [{ fy: '2023-24', amount: 500000 }] } }) as Report;
    expect(rs(again.years[0].tax)).toBe(rs(r.years[0].tax));
  });
});
