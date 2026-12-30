/**
 * The project report engine (engine/report.ts) on fictional case R, worked by hand below (D-BIZ-02: invented figures).
 * A firm: building 10 lakh, plant 20 lakh, furniture 2 lakh, preliminary expenses 1 lakh; a term loan of 25 lakh at 10%
 * drawn in April 2026, 60 monthly instalments of equal principal from the end of April; sales of 1.2 crore growing 10%;
 * variable costs 65% of sales; fixed costs 18 lakh growing 5%; 30 days of stock, debtors and creditors; a cash credit of
 * 5 lakh at 11%.
 */
import { describe, it, expect } from 'vitest';
import { PMEGP, projectReport, reportNeeds, workedLimit, type Report, type ReportInput } from '../engine/report';
import type { Needs } from '../engine/dscr';

export const CASE_R: ReportInput = {
  taxBy: 'firm', cost: { building: 1000000, machinery: 2000000, furniture: 200000, preliminary: 100000 },
  loan: { amount: 2500000, ratePct: 10, disbursed: '2026-04', moratoriumMonths: 0, tenureMonths: 60, frequency: 'monthly', style: 'equal-principal' },
  salesBy: 'typed', sales: 12000000, salesGrowthPct: 10, monthsToStart: 0, variablePct: 65, fixedCosts: 1800000, fixedGrowthPct: 5,
  days: { stock: 30, debtors: 30, creditors: 30 }, wcLimit: 500000, wcRatePct: 11,
};
const r = projectReport(CASE_R) as Report, y1 = r.years[0];
const rs = (x: number) => Math.round(x);

describe('fictional case R, year 1 (2026-27) by hand', () => {
  it('runs over the loan\'s years, 2026-27 to 2030-31', () => {
    expect(r.years.map((y) => y.fy)).toEqual(['2026-27', '2027-28', '2028-29', '2029-30', '2030-31']);
  });
  // Sales 1,20,00,000; variable 78,00,000; fixed 18,00,000; PBDIT 24,00,000. Depreciation 1,00,000 + 3,00,000 + 20,000 =
  // 4,20,000; preliminary written off 20,000. Term-loan interest: 10% ÷ 12 on the balances 25,00,000, 24,58,333.33, …:
  // (12 × 25,00,000 − 41,666.67 × 66) × 10/1200 = 2,27,083.33. Working-capital interest 5,00,000 × 11% = 55,000.
  // Profit before tax 16,77,916.67; tax at 31.2% 5,23,510; profit after tax 11,54,406.67.
  it('the profit and loss', () => {
    expect([y1.sales, y1.variable, y1.fixed, y1.pbdit, y1.depreciation, y1.preliminary, y1.wcInterest].map(rs)).toEqual([12000000, 7800000, 1800000, 2400000, 420000, 20000, 55000]);
    expect([y1.tlInterest, y1.pbt, y1.tax, y1.pat].map((x) => x.toFixed(2))).toEqual(['227083.33', '1677916.67', '523510.00', '1154406.67']);
  });
  // Stock and creditors 78,00,000 × 30/365 = 6,41,095.89; debtors 1,20,00,000 × 30/365 = 9,86,301.37. The margin for
  // working capital 9,86,301.37 − 5,00,000 = 4,86,301.37; the project 32,00,000 + 1,00,000 + 4,86,301.37 = 37,86,301.37;
  // the promoters 37,86,301.37 − 25,00,000 = 12,86,301.37, 33.97%.
  it('the cost of the project and how it is financed', () => {
    expect([r.fixedAssets, r.marginMoney, r.projectCost].map((x) => x.toFixed(2))).toEqual(['3200000.00', '486301.37', '3786301.37']);
    expect([r.finance.promoter.toFixed(2), r.finance.promoterPct.toFixed(2), r.finance.total.toFixed(2)]).toEqual(['1286301.37', '33.97', '3786301.37']);
    expect(r.cost.map((c) => c.label)).toEqual(['Building and civil works', 'Plant and machinery', 'Furniture and fixtures', 'Preliminary and pre-operative expenses', 'Margin for working capital']);
  });
  // Sources 12,86,301.37 + 25,00,000 + 11,54,406.67 + 4,20,000 + 20,000 + 5,00,000 + 6,41,095.89 = 65,21,803.93; uses
  // 32,00,000 + 1,00,000 + 6,41,095.89 + 9,86,301.37 + 5,00,000 = 54,27,397.26; cash 10,94,406.67.
  it('the cash flow', () => {
    expect([y1.flow.sources, y1.flow.uses, y1.cash].map((x) => x.toFixed(2))).toEqual(['6521803.93', '5427397.26', '1094406.67']);
  });
  // Net worth 12,86,301.37 + 11,54,406.67 = 24,40,708.04; with the term loan's 20,00,000, the limit's 5,00,000 and the
  // creditors, 55,81,803.93. Assets: 27,80,000 + 80,000 + 6,41,095.89 + 9,86,301.37 + 10,94,406.67 = 55,81,803.93.
  it('the balance sheet balances', () => {
    expect([y1.netWorth, y1.termLoan, y1.netBlock, y1.preliminaryLeft, y1.liabilities, y1.assets].map((x) => x.toFixed(2)))
      .toEqual(['2440708.04', '2000000.00', '2780000.00', '80000.00', '5581803.93', '5581803.93']);
    for (const y of r.years) expect(Math.abs(y.assets - y.liabilities)).toBeLessThan(0.01);
  });
  // DSCR: (11,54,406.67 + 4,20,000 + 20,000 + 2,27,083.33) ÷ (5,00,000 + 2,27,083.33) = 18,21,490 ÷ 7,27,083.33 = 2.5052.
  // Break-even: (18,00,000 + 4,20,000 + 20,000 + 2,27,083.33 + 55,000) ÷ 42,00,000 = 60.05%; cash 20,82,083.33 ÷ 42,00,000
  // = 49.57%. Current ratio, the next year's 12 instalments of 41,666.67 due within 12 months (CONV2, D-POL-74):
  // (16,27,397.26 + 10,94,406.67) ÷ (5,00,000 + 6,41,095.89 + 5,00,000) = 27,21,803.93 ÷ 16,41,095.89 = 1.66 (2.39
  // without them). Debt-equity: (20,00,000 − 5,00,000) ÷ (24,40,708.04 − 80,000) = 15,00,000 ÷ 23,60,708.04 = 0.6354.
  // MPBF, rounded once from the
  // exact figures (D-POL-86): 0.75 × (16,27,397.260274 − 6,41,095.890411) = 0.75 × 9,86,301.369863 = 7,39,726.0274; by turnover 25% and 20% of sales, 30,00,000
  // and 24,00,000.
  it('the DSCR, break-even, ratios and the working-capital assessment', () => {
    expect([y1.available.toFixed(2), y1.service.toFixed(2), y1.dscr?.toFixed(4)]).toEqual(['1821490.00', '727083.33', '2.5052']);
    expect([y1.bepPct?.toFixed(2), y1.cashBepPct?.toFixed(2), y1.currentRatio?.toFixed(2)]).toEqual(['60.05', '49.57', '1.66']);
    expect([y1.due12.toFixed(2), y1.debtEquity?.toFixed(4)]).toEqual(['500000.00', '0.6354']);
    expect([y1.mpbf.toFixed(2), y1.turnoverNeed, y1.turnoverBank]).toEqual(['739726.03', 3000000, 2400000]);
  });
});

// CONV1 (docs/CONVENTIONS.md row 20; Income-tax Act 2025 s. 39(1)(d), 1961 Act s. 43(1) Explanation 10): case R with a
// capital subsidy of 4,00,000, tied to no one asset, so shared by cost (s. 39(3)) over the assets that wear out, 32,00,000
// (land none; preliminary expenses are no asset): 12.5% of each, building 1,25,000, plant 2,50,000, furniture 25,000.
// The tax's first year: 10% × 8,75,000 + 15% × 17,50,000 + 10% × 1,75,000 = 87,500 + 2,62,500 + 17,500 = 3,67,500
// (52,500 less); tax 31.2% × (16,77,916.67 + 52,500) = 5,39,890 (16,380 more); profit after tax 11,38,026.67, the books'
// depreciation still 4,20,000 (AS 12: the subsidy is capital). DSCR (11,38,026.67 + 4,20,000 + 20,000 + 2,27,083.33) ÷
// 7,27,083.33 = 18,05,110 ÷ 7,27,083.33 = 2.4827. Each head keeps 87.5% of its tax written-down value, so every year's
// tax depreciation is 87.5% of case R's, and its tax 31.2% of the difference more (every year pays tax).
describe('case R with a capital subsidy: the tax depreciates the assets less it (CONV1)', () => {
  const s = projectReport({ ...CASE_R, subsidy: 400000 }) as Report, s1 = s.years[0];
  it('takes 12.5% off each asset for the tax, never the books', () => {
    expect(s.subsidyTax).toEqual({ off: 400000, over: 3200000, by: 'assets' });
    expect([s1.depreciation, s1.taxDepreciation, s1.tax, s1.pat].map((x) => x.toFixed(2))).toEqual(['420000.00', '367500.00', '539890.00', '1138026.67']);
    expect([s1.available.toFixed(2), s1.dscr?.toFixed(4)]).toEqual(['1805110.00', '2.4827']);
    expect(r.subsidyTax).toBeUndefined();
  });
  it('every year: 87.5% of case R\'s tax depreciation, the books\' the same, 31.2% of the difference in tax', () => {
    s.years.forEach((y, k) => {
      const c = r.years[k];
      expect(y.depreciation).toBeCloseTo(c.depreciation, 6);
      expect(y.taxDepreciation).toBeCloseTo(c.taxDepreciation * 0.875, 6);
      expect(y.tax - c.tax).toBeCloseTo((c.taxDepreciation - y.taxDepreciation) * 0.312, 4);
    });
    for (const y of s.years) expect(Math.abs(y.assets - y.liabilities)).toBeLessThan(0.01);
  });
});

describe('the later years hold together', () => {
  it('sales grow 10%, the loan is repaid by 2030-31, and the preliminary expenses are written off in five years', () => {
    expect(r.years.map((y) => rs(y.sales))).toEqual([12000000, 13200000, 14520000, 15972000, 17569200]);
    expect(r.years.at(-1)?.termLoan).toBeCloseTo(0, 6);
    expect(r.years.at(-1)?.preliminaryLeft).toBeCloseTo(0, 6);
    expect(r.average).toBeGreaterThan(r.lowest?.dscr as number);
  });
});

describe('each ratio keeps its two sides, so a paper can show the working (SPEC4)', () => {
  it('the sides are the balance sheet and profit lines named in ratios.json, and top ÷ bottom is the ratio', () => {
    r.years.forEach((y, k) => {
      const p = y.ratioParts, interest = y.tlInterest + y.wcInterest + y.guaranteeFee;
      // Due within 12 months: the principal the next year repays, read off its cash flow (none after the last year).
      const due = r.years[k + 1]?.flow.repaid ?? 0;
      // Rebuilt here from the year's own lines, independently of the engine's working.
      expect(p.currentRatio.top).toBeCloseTo(y.stock + y.debtors + y.cash, 6);
      expect(p.currentRatio.bottom).toBeCloseTo(y.wcLoan + y.creditors + due, 6);
      expect(p.debtEquity.top).toBeCloseTo(y.termLoan - due + y.unsecured, 6);
      expect(p.tolTnw.top).toBeCloseTo(y.unsecured + y.termLoan + y.wcLoan + y.creditors, 6);
      expect(p.interestCover.top).toBeCloseTo(y.pbt + interest, 6);
      expect([p.netMarginPct.top, p.netMarginPct.bottom, p.dscr.top, p.dscr.bottom]).toEqual([y.pat, y.sales, y.available, y.service]);
      expect(p.currentRatio.top / p.currentRatio.bottom).toBeCloseTo(y.currentRatio as number, 9);
      expect(p.tolTnw.top / p.tolTnw.bottom).toBeCloseTo(y.tolTnw as number, 9);
      expect(p.interestCover.top / p.interestCover.bottom).toBeCloseTo(y.interestCover as number, 9);
      if (y.dscr !== undefined) expect(p.dscr.top / p.dscr.bottom).toBeCloseTo(y.dscr, 9);
    });
    // Year 1 by hand: 1.66 above, so (stock + debtors + cash) is 1.66 times (limit + creditors + the term loan due).
    expect((y1.ratioParts.currentRatio.top / y1.ratioParts.currentRatio.bottom).toFixed(2)).toBe('1.66');
  });
});

describe('a missing fact is never assumed', () => {
  it('names what is needed', () => {
    expect(reportNeeds({ cost: {}, loan: {} })).toEqual([
      'Type of borrower: sets the tax rate', 'Cost of the project: at least one fixed asset other than land', 'The term loan: its amount',
      'The term loan: its interest rate', 'The term loan: the month it is first drawn', 'The term loan: the moratorium in months (0 if none)',
      'The term loan: its total tenure in months, the moratorium included', 'The term loan: how it is repaid', 'Capacity: the units the business can make or serve in a year',
      'Price a unit', 'Capacity utilisation by year (%), each 0 to 100', 'The price: growth per year (%)', 'Months from first disbursement to the start of sales (0 if sales start at once)',
      'Materials and other variable costs, as a share of sales (%), 0 or more', 'Fixed costs in a full first year', 'Fixed costs growth per year (%)',
      'Days of stock, 0 to 365', 'Days of debtors, 0 to 365', 'Days of creditors, 0 to 365', 'Working-capital limit applied for (0 if none)',
    ]);
  });
  it('says so when the loans come to more than the project', () => {
    expect((projectReport({ ...CASE_R, loan: { ...CASE_R.loan, amount: 4000000 } }) as Needs).needs).toEqual(['The term loan, subsidy and unsecured loans come to more than the cost of the project']);
  });
  // SIM0's walk, 03-12-2026: "3,000 years" typed on the Simple path reached the schedule, which refused it with an error
  // on the page and a "See the report" that did nothing. Terms past the schedule's bounds are asked again instead.
  it('asks again for terms past what the schedule works, never throws', () => {
    const ask = (loan: Partial<ReportInput['loan']>) => (projectReport({ ...CASE_R, loan: { ...CASE_R.loan, ...loan } }) as Needs).needs;
    expect(ask({ tenureMonths: 36000 })).toEqual(['The term loan: its total tenure, 50 years at most, the moratorium included']);
    expect(ask({ ratePct: 100 })).toEqual(['The term loan: its interest rate, 60% per year at most']);
    // The edge: 600 months in all, the holiday inside, is worked; one more month is asked again.
    expect('years' in projectReport({ ...CASE_R, loan: { ...CASE_R.loan, moratoriumMonths: 12, tenureMonths: 600 } })).toBe(true);
    expect(ask({ moratoriumMonths: 13, tenureMonths: 601 })).toEqual(['The term loan: its total tenure, 50 years at most, the moratorium included']);
  });
});

/**
 * Fictional cases P and Q (D-UX-49: sales from the drivers, the months to the first sales, PMEGP), worked apart from the
 * engine by a short script from first principles (the scheme's rules as engine/data/report.json reads them; worked again
 * on 10-11-2026 for the fair part year, D-UX-350: interest before the first sales goes to the project's cost month by
 * month; and again on 03-12-2026 for SIM1p, D-POL-47: that interest goes to the cost of the assets that wear out, shared
 * by their cost, land none, and comes back as their depreciation; the books depreciate the first year for its months of
 * sales, the tax takes half a year's under 180 days, each on its own written-down value):
 * P, a firm making 50,000 units a year at ₹200, used 60%, 70%, then 80%; land 2 lakh, building 6 lakh, plant 20 lakh,
 * preliminary 50,000; a loan of 24 lakh sanctioned at 10%, drawn October 2026, 6 months' moratorium, 48 monthly
 * instalments of equal principal; sales from January 2027 (3 months on); variable costs 70%; fixed costs 12 lakh a full
 * year, growing 5%; a cash credit of 3 lakh at 11%; PMEGP, general category, a village, manufacturing.
 */
const CASE_P: ReportInput = {
  taxBy: 'firm', cost: { land: 200000, building: 600000, machinery: 2000000, preliminary: 50000 },
  loan: { amount: 2400000, ratePct: 10, disbursed: '2026-10', moratoriumMonths: 6, tenureMonths: 54, frequency: 'monthly', style: 'equal-principal' },
  capacity: 50000, price: 200, utilisationPct: [60, 70, 80], priceGrowthPct: 0, monthsToStart: 3, variablePct: 70, fixedCosts: 1200000, fixedGrowthPct: 5,
  days: { stock: 30, debtors: 30, creditors: 30 }, wcLimit: 300000, wcRatePct: 11, scheme: { id: 'pmegp', category: 'general', area: 'rural', activity: 'manufacturing', confirmed: true },
};
const two = (xs: (number | undefined)[]) => xs.map((x) => x?.toFixed(2));

describe('fictional case P: drivers, three months of sales in the first year, PMEGP', () => {
  const p = projectReport(CASE_P) as Report, sc = p.scheme;
  // A full year at 60%: 60,00,000; variable 42,00,000; stock and creditors 3,45,205.48, debtors 4,93,150.68; the margin
  // 4,93,150.68 − 3,00,000 = 1,93,150.68. PMEGP's cost: 26,00,000 + 50,000 + 1,93,150.68 + 3,00,000 = 31,43,150.68; the
  // margin money 25% of it, 7,85,787.67; the loan repaid 24,00,000 − 7,85,787.67 = 16,14,212.33. Its interest before
  // January 2027 (October to December) is 16,14,212.33 × 10/1200 × 3 = 40,355.31. The project holds the working-capital
  // loan too (PR-01): 28,00,000 + 50,000 + 40,355.31 + 1,93,150.68 + 3,00,000 = 33,83,505.99; the promoters 33,83,505.99
  // − 24,00,000 − 3,00,000 = 6,83,505.99, their own share (less the land and that interest) 14.10%;
  // working capital 15.69% of PMEGP's cost.
  it('the margin money and the loan it is set off against', () => {
    expect(p.years.map((y) => y.fy)).toEqual(['2026-27', '2027-28', '2028-29', '2029-30', '2030-31']);
    expect(two([p.marginMoney, sc?.cost, sc?.subsidy, p.finance.termLoan, p.projectCost, p.finance.promoter, sc?.ownPct, sc?.workingCapitalPct]))
      .toEqual(['193150.68', '3143150.68', '785787.67', '1614212.33', '3383505.99', '683505.99', '14.10', '15.69']);
    expect([sc?.ratePct, sc?.flags, p.interestBeforeStart.toFixed(2), p.cashShort]).toEqual([25, [PMEGP.notice], '40355.31', undefined]);
  });
  // The interest before January 2027, 40,355.31, goes to the building and plant by their cost, 6 and 20 of 26 lakh, land
  // none (SIM1p): 9,312.76 and 31,042.54, so they stand at 6,09,312.76 and 20,31,042.54, the gross block 28,40,355.31; the
  // write-off is the preliminary expenses alone, 50,000 ÷ 5 = 10,000. A full year's depreciation on them is 60,931.28 +
  // 3,04,656.38 = 3,65,587.66.
  // The tax's cost is less PMEGP's margin money (CONV1, s.39(1)(d)): 7,85,787.67 is 25% of the project cost it was worked
  // on, so each asset loses 25% of its own cost (A × B/C, s.39(3)): the building 1,50,000, the plant 5,00,000; the tax
  // depreciates 4,59,312.76 and 15,31,042.54, a full year's 45,931.28 + 2,29,656.38 = 2,75,587.66.
  // 2026-27, three months (90 days of sales): sales 15,00,000, fixed 3,00,000, PBDIT 15,00,000 × 30% − 3,00,000 =
  // 1,50,000; the books' depreciation for the three months, 3,65,587.66 × 3/12 = 91,396.91; the tax's, half a year's
  // under 180 days, 1,37,793.83; term loan interest January to March 16,14,212.33 × 10/1200 × 3 = 40,355.31; cash credit
  // 33,000 × 3/12 = 8,250; profit before tax 1,50,000 − 91,396.91 − 10,000 − 40,355.31 − 8,250 = −2.22, no tax. The tax
  // sees −2.22 + 91,396.91 − 1,37,793.83 = −46,399.14, less than its depreciation, so all of it is unabsorbed depreciation,
  // carried forward (TAX1). Cash 1,50,000 − 40,355.31 − 8,250 = 1,01,394.69 (the margin and the limit fund the stock and
  // debtors less the creditors); DSCR (−2.22 + 91,396.91 + 10,000 + 40,355.31) ÷ 40,355.31 = 1,41,750 ÷ 40,355.31 = 3.5125.
  // CONV3 (13-12-2026, D-POL-72): the limit moves with the gap it funds, here the debtors alone (stock and creditors are
  // both 30 days of the variable costs), so with a full year's sales: 3,00,000 at 60,00,000; 3,00,000 × 70/60 = 3,50,000
  // in 2027-28; 4,00,000 from 2028-29. Its interest at 11%: 38,500, then 44,000, the rise of 50,000 and 50,000 borrowed.
  // 2027-28: sales 70,00,000, fixed 12,60,000, PBDIT 8,40,000; the books' depreciation on what the three months left,
  // 5,94,079.94 × 10% + 19,54,878.45 × 15% = 59,407.99 + 2,93,231.77 = 3,52,639.76; the tax's on what its half year left,
  // 4,36,347.12 × 10% + 14,16,214.35 × 15% = 43,634.71 + 2,12,432.15 = 2,56,066.86 (2,56,066.87 unrounded); interest 1,42,925.05; profit before tax
  // 8,40,000 − 3,52,639.76 − 10,000 − 1,42,925.05 − 38,500 = 2,95,935.19; the tax sees 2,95,935.19 + 3,52,639.76 −
  // 2,56,066.87 = 3,92,508.08, less the 46,399.14 carried, 3,46,108.94 at 31.2%: tax 1,07,985.99, profit after tax
  // 1,87,949.20. Cash 1,01,394.69 + (8,40,000 − 1,42,925.05 − 38,500 − 1,07,985.99 − 4,03,553.08) + the limit's rise
  // 50,000 − the debtors' rise 10,00,000 × 30/365 (stock and creditors move alike) = 1,01,394.69 + 1,47,035.88 + 50,000 −
  // 82,191.78 = 2,16,238.79; DSCR (1,87,949.20 + 3,52,639.76 + 10,000 + 1,42,925.05) ÷ (4,03,553.08 + 1,42,925.05) =
  // 6,93,514.01 ÷ 5,46,478.13 = 1.2691 (before CONV3, at 33,000 of interest: 6,97,298.01, 1.2760).
  // 2028-29 to 2030-31: as before CONV1 (8,44,383.04 ÷ 5,06,122.82; 7,73,445.30 ÷ 4,65,767.52; 7,02,076.07 ÷ 4,25,412.21),
  // less 31.2% of the depreciation the subsidy takes from the tax, 1,50,000 × 95% × 10% × 0.9^(k−1) + 5,00,000 × 92.5% ×
  // 15% × 0.85^(k−1): 71,793.75, 61,665.94, 52,993.17, so tax 22,399.65, 19,239.77, 16,533.87 more: 8,21,983.39,
  // 7,54,205.53, 6,85,542.20; then CONV3's 11,000 more interest a year, less its tax at 31.2%, 7,568 less each:
  // 8,14,415.39 ÷ 5,06,122.82 = 1.6091; 7,46,637.53 ÷ 4,65,767.52 = 1.6030; 6,77,974.20 ÷ 4,25,412.21 = 1.5937.
  it('the years, by the months of sales', () => {
    expect(p.years.map((y) => y.months)).toEqual([3, 12, 12, 12, 12]);
    expect(p.years.map((y) => y.utilisationPct)).toEqual([60, 70, 80, 80, 80]);
    expect(p.partFirst).toEqual({ fy: '2026-27', months: 3 });
    expect(two([p.idc.assets, p.years[0].grossBlock])).toEqual(['40355.31', '2840355.31']);
    const [a, b] = p.years;
    expect(two([a.sales, a.fixed, a.depreciation, a.taxDepreciation, a.preliminary, a.tlInterest, a.wcInterest, a.pbt, a.taxProfit, a.tax, a.cash]))
      .toEqual(['1500000.00', '300000.00', '91396.91', '137793.83', '10000.00', '40355.31', '8250.00', '-2.22', '-46399.14', '0.00', '101394.69']);
    expect(two(p.years.map((y) => y.wcLoan))).toEqual(['300000.00', '350000.00', '400000.00', '400000.00', '400000.00']);
    expect(two(p.years.map((y) => y.wcInterest))).toEqual(['8250.00', '38500.00', '44000.00', '44000.00', '44000.00']);
    expect(two([b.sales, b.fixed, b.depreciation, b.taxDepreciation, b.tlInterest, b.pbt, b.taxProfit, b.tax, b.pat, b.cash]))
      .toEqual(['7000000.00', '1260000.00', '352639.76', '256066.87', '142925.05', '295935.19', '392508.08', '107985.99', '187949.20', '216238.79']);
    expect(p.years.map((y) => y.dscr?.toFixed(4))).toEqual(['3.5125', '1.2691', '1.6091', '1.6030', '1.5937']);
    for (const y of p.years) expect(Math.abs(y.assets - y.liabilities)).toBeLessThan(0.01);
  });
});

/**
 * Case P by products (D-UX-109), worked apart from the engine by a short script from first principles: as P, but two
 * lines instead of the capacity: roasted chana, 2,500 packs a month at full running at ₹200, and roasted peanuts, 1,500
 * at ₹200; 96,00,000 a year at full running. At 60%: 57,60,000, variable 40,32,000; stock and creditors 3,31,397.26,
 * debtors 4,73,424.66; the margin 1,73,424.66. PMEGP's cost 31,23,424.66, the margin money 7,80,856.16, the loan repaid
 * 16,19,143.84, its interest before the first sales 40,478.60; the project, its working-capital loan of 3,00,000 in it, 33,63,903.25, the promoters 6,63,903.25, their
 * own share 13.56%. 2026-27 (three months): chana 4,500 packs, 9,00,000; peanuts 2,700 packs, 5,40,000; sales 14,40,000,
 * PBDIT 14,40,000 × 30% − 3,00,000 = 1,32,000; term loan interest 40,478.60. The interest before the first sales goes to
 * the building and plant (SIM1p): 9,341.21 and 31,137.38, so 6,09,341.21 and 20,31,137.38, whose full year's depreciation
 * 60,934.12 + 3,04,670.61 = 3,65,604.73 the books take for three months, 91,401.18; the write-off 50,000 ÷ 5 = 10,000; so a
 * loss of 1,32,000 − 91,401.18 − 10,000 − 40,478.60 − 8,250 = 18,129.78; cash 1,32,000 − 40,478.60 − 8,250 = 83,271.40.
 * 2027-28 at 70%: chana 21,000 packs, 42,00,000; peanuts 12,600, 25,20,000.
 */
const CASE_P_LINES: ReportInput = { ...CASE_P, capacity: undefined, price: undefined,
  products: [{ name: 'Roasted chana', unitsMonth: 2500, price: 200 }, { name: 'Roasted peanuts', unitsMonth: 1500, price: 200 }] };
describe('fictional case P by products: the lines add up to sales', () => {
  const p = projectReport(CASE_P_LINES) as Report, sc = p.scheme, [a, b] = p.years;
  it('works the margin money, the year and each line', () => {
    expect(two([p.marginMoney, sc?.cost, sc?.subsidy, p.finance.termLoan, p.projectCost, p.finance.promoter, sc?.ownPct]))
      .toEqual(['173424.66', '3123424.66', '780856.16', '1619143.84', '3363903.25', '663903.25', '13.56']);
    expect(a.products?.map((l) => [l.name, l.units.toFixed(2), l.price.toFixed(2), l.sales.toFixed(2)]))
      .toEqual([['Roasted chana', '4500.00', '200.00', '900000.00'], ['Roasted peanuts', '2700.00', '200.00', '540000.00']]);
    expect(two([a.sales, a.tlInterest, a.depreciation, a.preliminary, a.pbt, a.cash])).toEqual(['1440000.00', '40478.60', '91401.18', '10000.00', '-18129.78', '83271.40']);
    expect(b.products?.map((l) => [l.units.toFixed(2), l.sales.toFixed(2)])).toEqual([['21000.00', '4200000.00'], ['12600.00', '2520000.00']]);
  });
  it('asks each line\'s three facts, by its number', () => {
    expect(reportNeeds({ ...CASE_P_LINES, products: [CASE_P_LINES.products![0], { name: ' ' }] }).filter((n) => n.startsWith('Product')))
      .toEqual(['Product 2: name of the product or service', 'Product 2: monthly capacity', 'Product 2: price a unit']);
    expect(reportNeeds({ ...CASE_P_LINES, products: [] })).toContain('Sales: at least one product or service');
  });
});

// Q: a service, special category, a town; building 10 lakh, plant 20 lakh, preliminary 1 lakh, no cash credit; 40,000
// units at ₹150; variable 55%; fixed 9 lakh; 26 lakh sanctioned at 10%, drawn October 2026, 9 months' moratorium, 48
// monthly instalments; sales from May 2027 (7 months on). PMEGP's cost 33,95,890.41 is above the ₹20 lakh ceiling, so
// the margin money is 25% of 20 lakh, 5,00,000, and the loan repaid 21,00,000; its interest before May 2027 (October to
// April) is 21,00,000 × 10/1200 × 7 = 1,22,500, in the project of 35,18,390.41; it goes to the building and plant by
// their cost, 1 to 2 (SIM1p): 40,833.33 and 81,666.67, so 10,40,833.33 and 20,81,666.67, a full year's depreciation
// 1,04,083.33 + 3,12,250 = 4,16,333.33. 2027-28 has 11 months of sales (336 days): the books' depreciation for them,
// 4,16,333.33 × 11/12 = 3,81,638.89, the tax's a full year's on the cost less PMEGP's margin money, shared as each
// asset's cost to the 33,95,890.41 it was worked on (CONV1, s.39(3)): the building 10,40,833.33 − 1,47,236.71 = 8,93,596.62,
// the plant 20,81,666.67 − 2,94,473.41 = 17,87,193.26, so 89,359.66 + 2,68,078.99 = 3,57,438.65 (3,57,438.62 unrounded); sales 33,00,000, PBDIT 33,00,000 × 45% −
// 9,00,000 × 11/12 = 6,60,000, interest from May 1,79,375, write-off 1,00,000 ÷ 5 = 20,000; profit before tax 6,60,000 −
// 3,81,638.89 − 20,000 − 1,79,375 = 78,986.11; the tax sees 78,986.11 + 3,81,638.89 − 3,57,438.62 = 1,03,186.38, tax at 31.2%
// 32,194.15; after tax 46,791.96; cash 6,60,000 − 1,79,375 − 32,194.15 − 9 instalments of 43,750 = 54,680.85 (no limit;
// the promoters' margin funds the debtors, stock and creditors alike); DSCR (6,60,000 − 32,194.15) ÷ (3,93,750 +
// 1,79,375) = 6,27,805.85 ÷ 5,73,125 = 1.0954.
const CASE_Q: ReportInput = {
  taxBy: 'firm', cost: { building: 1000000, machinery: 2000000, preliminary: 100000 },
  loan: { amount: 2600000, ratePct: 10, disbursed: '2026-10', moratoriumMonths: 9, tenureMonths: 57, frequency: 'monthly', style: 'equal-principal' },
  capacity: 40000, price: 150, utilisationPct: [60, 70, 80], priceGrowthPct: 0, monthsToStart: 7, variablePct: 55, fixedCosts: 900000, fixedGrowthPct: 5,
  days: { stock: 30, debtors: 30, creditors: 30 }, wcLimit: 0, scheme: { id: 'pmegp', category: 'special', area: 'urban', activity: 'service', confirmed: true },
};
describe('fictional case Q: sales start in the next year, above the ceiling, cash below nil', () => {
  const q = projectReport(CASE_Q) as Report;
  it('leaves out the year before sales and pays its interest from the project', () => {
    expect(q.years.map((y) => y.fy)).toEqual(['2027-28', '2028-29', '2029-30', '2030-31', '2031-32']);
    expect(two([q.interestBeforeStart, q.scheme?.cost, q.scheme?.subsidy, q.finance.termLoan, q.projectCost, q.finance.promoter, q.scheme?.ownPct]))
      .toEqual(['122500.00', '3395890.41', '500000.00', '2100000.00', '3518390.41', '918390.41', '23.44']);
    expect(q.cost.find((c) => c.id === 'idc')?.amount).toBeCloseTo(122500, 6);
    expect(q.scheme?.flags).toEqual([PMEGP.notice, 'The project cost about ₹33.96 lakh is more than ₹20 lakh, PMEGP\'s most for a service. The margin money is worked on ₹20 lakh, and the bank may lend the rest without it.']);
    const a = q.years[0];
    expect([a.months, ...two([a.sales, a.pat, a.cash, a.dscr])]).toEqual([11, '3300000.00', '46791.96', '54680.85', '1.10']);
    expect([a.dscr?.toFixed(4), ...two([a.depreciation, a.taxDepreciation, a.preliminary, a.pbt, a.taxProfit, a.tax, q.idc.assets])])
      .toEqual(['1.0954', '381638.89', '357438.62', '20000.00', '78986.11', '103186.38', '32194.15', '122500.00']);
    // An 11-month first year is still a part year (D-POL-47).
    expect(q.partFirst).toEqual({ fy: '2027-28', months: 11 });
    expect(q.cashShort).toBeUndefined();
  });
  // With fixed costs of 15 lakh, cash goes lowest in 2030-31, at −11,74,130.14. The losses the tax sees in 2027-28
  // (5,05,708.33: its depreciation 4,16,333.33 and a business loss of 6,60,000 − 5,50,000 − 20,000 − 1,79,375 = −89,375) and
  // 2028-29 (2,10,650: 3,15,000 − 20,000 − 1,46,562.50 less its depreciation 3,59,087.50, all depreciation) are carried
  // forward (TAX1), so what it sees in 2029-30 (82,279.38) and 2030-31 (94,362.72) pays no tax: the business loss first,
  // then the depreciation. It runs out first in 2027-28 (OR11a2, D-UX-247), by hand: 11 months of fixed costs rise by
  // 6,00,000 × 11/12 = 5,50,000; case Q's cash of 73,056 (after its tax of 13,819) turns, with a loss and no tax, to
  // 73,056 − 5,50,000 + 13,819 = −4,63,125. Then, no tax paid and 12 instalments of 43,750 a year: 2028-29 adds 3,15,000 −
  // 1,46,562.50 − 5,25,000 = −3,56,562.50; 2029-30, 5,06,250 − 94,062.50 − 5,25,000 = −1,12,812.50; 2030-31, 4,23,562.50 −
  // 41,562.50 − 5,25,000 = −1,43,000; and the debtors rise from 36,00,000 to 48,00,000 of sales × 30/365, 98,630.14 (stock
  // and creditors move alike): −4,63,125 − 3,56,562.50 − 1,12,812.50 − 1,43,000 − 98,630.14 = −11,74,130.14.
  it('names the promoters\' money more that keeps cash at nil or above, and the first year under nil', () => {
    const s = projectReport({ ...CASE_Q, fixedCosts: 1500000 }) as Report;
    expect([s.cashShort?.fy, ...two([s.cashShort?.lowest, s.cashShort?.need])]).toEqual(['2030-31', '-1174130.14', '1174130.14']);
    expect([s.cashShort?.first, two([s.years[0].cash])[0]]).toEqual(['2027-28', '-463125.00']);
  });
  it('asks the scheme\'s facts, and a loan above the margin money', () => {
    expect(reportNeeds({ ...CASE_Q, scheme: { id: 'pmegp' } })).toEqual(['PMEGP: the borrower\'s category', 'PMEGP: a town or a village', 'PMEGP: manufacturing or a service']);
    expect((projectReport({ ...CASE_Q, loan: { ...CASE_Q.loan, amount: 500000 } }) as Needs).needs).toEqual(['The term loan: more than PMEGP\'s margin money of ₹5 lakh, which is set off against it']);
  });
});

// Case R with its costs typed by head (D-UX-112): materials 55%, power and fuel 6% and other variable costs 4% of sales
// (65%); wages 80,000, rent 25,000, repairs 10,000, insurance 5,000 and admin 30,000 a month (1,50,000, so 18,00,000 a
// year). Year 1: materials 1,20,00,000 × 55% = 66,00,000, power 7,20,000, other 4,80,000; wages 80,000 × 12 = 9,60,000,
// rent 3,00,000, repairs 1,20,000, insurance 60,000, admin 3,60,000. Year 2, sales 1,32,00,000 and fixed costs up 5%:
// materials 72,60,000, wages 10,08,000. Everything else is case R's.
const CASE_R_HEADS: ReportInput = { ...CASE_R, variablePct: undefined, fixedCosts: undefined, costHeads: {
  variable: { materials: 55, power: 6, otherVariable: 4 }, fixed: { wages: 80000, rent: 25000, repairs: 10000, insurance: 5000, admin: 30000 } } };
describe('fictional case R by cost heads', () => {
  const h = projectReport(CASE_R_HEADS) as Report;
  it('adds the heads up to case R\'s costs and profit', () => {
    expect([h.years[0].variable, h.years[0].fixed, h.years[0].pat].map((x) => x.toFixed(2))).toEqual(['7800000.00', '1800000.00', '1154406.67']);
  });
  it('names each head in the profit and loss, year by year', () => {
    const at = (k: number) => [...(h.years[k].heads?.variable ?? []), ...(h.years[k].heads?.fixed ?? [])].map((x) => [x.label, rs(x.amount)]);
    expect(at(0)).toEqual([['Materials', 6600000], ['Power and fuel', 720000], ['Other variable costs', 480000], ['Wages and salaries', 960000],
      ['Rent', 300000], ['Repairs and maintenance', 120000], ['Insurance', 60000], ['Admin and other overheads', 360000]]);
    expect([at(1)[0], at(1)[3]]).toEqual([['Materials', 7260000], ['Wages and salaries', 1008000]]);
    expect(r.years[0].heads).toBeUndefined();
  });
  it('asks a head typed below 0', () => {
    const bad = projectReport({ ...CASE_R_HEADS, costHeads: { ...CASE_R_HEADS.costHeads, fixed: { rent: -1 } } }) as Needs;
    expect(bad.needs).toContain('Costs by head: rent, a figure of 0 or more');
  });
});

// The limit worked out on case R: stock and creditors 78,00,000 × 30/365 = 6,41,095.89, debtors 9,86,301.37; the need
// 75% × (16,27,397.26 − 6,41,095.89) = 7,39,726.03 (D-POL-86; again: 22.5 × 1,20,00,000 ÷ 365 = 27,00,00,000 ÷ 365);
// the turnover method's 20% of 1,20,00,000 = 24,00,000; the limit the lower, 7,39,726.03. With 90 days of stock
// and debtors and no creditors the need is 75% × (19,23,287.67 + 29,58,904.11) = 36,61,643.84, so the turnover method's
// 24,00,000 holds.
describe('the working-capital limit worked out', () => {
  it('takes the lower of the need and the turnover method', () => {
    const w = workedLimit(CASE_R) as { need: number; turnover: number; limit: number };
    expect([w.need, w.turnover, w.limit].map((x) => x.toFixed(2))).toEqual(['739726.03', '2400000.00', '739726.03']);
    const t = workedLimit({ ...CASE_R, days: { stock: 90, debtors: 90, creditors: 0 } }) as { need: number; limit: number };
    expect([t.need, t.limit].map((x) => x.toFixed(2))).toEqual(['3661643.84', '2400000.00']);
  });
  it('works from the heads, and waits for a missing fact', () => {
    expect(workedLimit(CASE_R_HEADS)?.limit.toFixed(2)).toBe('739726.03');
    expect(workedLimit({ ...CASE_R, days: undefined })).toBeUndefined();
    expect(workedLimit({ ...CASE_R, sales: undefined })).toBeUndefined();
  });
});

// The ratios a lender reads (RATIOS, engine/ratio-set.ts), year 1 by hand from the figures above. Gross margin 42,00,000
// ÷ 1,20,00,000 = 35.00%; operating (EBITDA) 24,00,000 ÷ 1,20,00,000 = 20.00%; net 11,54,406.67 ÷ 1,20,00,000 = 9.62%.
// All interest 2,27,083.33 + 55,000 = 2,82,083.33; with profit before tax, 19,60,000. Capital employed (CONV2, the
// CMA's): net worth 24,40,708.04 + the term loan beyond 12 months 20,00,000 − 5,00,000 = 39,40,708.04, and again from the
// other side, assets 55,81,803.93 less the current liabilities, the limit 5,00,000, creditors 6,41,095.89 and the term
// loan due 5,00,000 = 39,40,708.04: ROCE 49.74%. ROE 11,54,406.67 ÷ 24,40,708.04 = 47.30%. Asset turnover
// 1,20,00,000 ÷ 55,81,803.93 = 2.1498. Stock, debtors and creditors were set at 30 days each: 30, 30 and 30.
describe('fictional case R, year 1: the profitability and efficiency ratios by hand', () => {
  it('margins, returns, turnover and days', () => {
    expect([y1.grossMarginPct, y1.ebitdaMarginPct, y1.netMarginPct, y1.roce, y1.roe].map((x) => x?.toFixed(2))).toEqual(['35.00', '20.00', '9.62', '49.74', '47.30']);
    expect([y1.assetTurnover?.toFixed(4), y1.stockDays?.toFixed(6), y1.debtorDays?.toFixed(6), y1.creditorDays?.toFixed(6)]).toEqual(['2.1498', '30.000000', '30.000000', '30.000000']);
    expect(y1.ratioParts.roce.bottom.toFixed(2)).toBe('3940708.04');
    expect(y1.ratioParts.roce.top.toFixed(2)).toBe('1960000.00');
  });
  it('every later year by the second route: capital employed from the assets, days as set, gross margin from the variable share', () => {
    for (const y of r.years) {
      expect(y.ratioParts.roce.bottom).toBeCloseTo(y.assets - y.wcLoan - y.creditors - (r.years[r.years.indexOf(y) + 1]?.flow.repaid ?? 0), 4);
      expect(y.grossMarginPct as number).toBeCloseTo(100 - 65, 9);
      expect([y.stockDays, y.debtorDays, y.creditorDays].map((d) => (d as number).toFixed(6))).toEqual(['30.000000', '30.000000', '30.000000']);
      expect(y.roe as number).toBeCloseTo((y.pat / y.netWorth) * 100, 9);
      expect(y.assetTurnover as number).toBeCloseTo(y.sales / y.liabilities, 9);
    }
  });
});
