import { describe, expect, it } from 'vitest';
import { projectReport, type Report, type ReportInput } from '../engine/report';
import { firstYearMonthly, type FirstYear } from '../engine/report-month';
import { CASE_R } from './report.test';

// The Professional report's first year, month by month (TIERS). Every figure below is worked by hand from the inputs, not
// read from the engine; the engine works each month twice itself (engine/report-month.ts).

// Fictional case P (tests/report.test.ts): sales from January 2027 (three months to start after the loan drawn in
// October 2026), PMEGP's margin money set off, so the loan repaid is 16,14,212.33 (worked there), at 10%, a holiday of
// six months to March 2027 with its interest paid, then 48 equal instalments of principal.
const CASE_P: ReportInput = {
  taxBy: 'firm', cost: { land: 200000, building: 600000, machinery: 2000000, preliminary: 50000 },
  loan: { amount: 2400000, ratePct: 10, disbursed: '2026-10', moratoriumMonths: 6, tenureMonths: 54, frequency: 'monthly', style: 'equal-principal' },
  capacity: 50000, price: 200, utilisationPct: [60, 70, 80], priceGrowthPct: 0, monthsToStart: 3, variablePct: 70, fixedCosts: 1200000, fixedGrowthPct: 5,
  days: { stock: 30, debtors: 30, creditors: 30 }, wcLimit: 300000, wcRatePct: 11, scheme: { id: 'pmegp', category: 'general', area: 'rural', activity: 'manufacturing', confirmed: true },
};
// Fictional case E with an existing loan (tests/expansion.test.ts): today's business of 70,00,000 growing 10%,
// a new line of 5,00,000 units at 25 from October 2026, and 12,00,000 at 12% drawn April 2025, 36 equal instalments.
const LINE: ReportInput = { ...CASE_R, salesBy: 'expansion', sales: 7000000, salesGrowthPct: 10, capacity: 500000, price: 25, utilisationPct: [55, 70, 85], priceGrowthPct: 5, monthsToStart: 6,
  running: [{ amount: 1200000, ratePct: 12, start: '2025-04', tenureMonths: 36, holidayMonths: 0, frequency: 'monthly', style: 'equal-principal' }] };

const monthly = (x: ReportInput) => { const r = projectReport(x) as Report; expect('years' in r).toBe(true); const m = firstYearMonthly(x, r); expect('months' in m).toBe(true); return { r, m: m as FirstYear }; };
const row = (m: FirstYear, ym: string) => m.months.find((q) => q.month === ym)!;
const near = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThan(0.006);

describe('fictional case P, month by month', () => {
  const { m } = monthly(CASE_P);
  it('runs twelve months from the first sale', () => {
    expect(m.months.map((q) => q.month)).toEqual(['2027-01', '2027-02', '2027-03', '2027-04', '2027-05', '2027-06', '2027-07', '2027-08', '2027-09', '2027-10', '2027-11', '2027-12']);
  });
  it('January 2027, during the moratorium', () => {
    // Sales 50,000 × 200 × 60% ÷ 12 = 5,00,000; materials and the like 70% = 3,50,000; fixed 12,00,000 ÷ 12 = 1,00,000;
    // before interest 50,000; the limit's interest 3,00,000 × 11% ÷ 12 = 2,750; the loan's interest 16,14,212.33 × 10 ÷ 1200
    // = 13,451.77, no principal yet; left 50,000 − 2,750 − 13,451.77 = 33,798.23.
    const q = row(m, '2027-01');
    near(q.sales, 500000); near(q.variable, 350000); near(q.fixed, 100000); near(q.pbdit, 50000); near(q.wcInterest, 2750);
    near(q.tlInterest, 13451.77); near(q.tlPrincipal, 0); near(q.left, 33798.23);
  });
  it('April 2027, the first instalment, and May', () => {
    // Sales 1,00,00,000 × 70% ÷ 12 = 5,83,333.33; materials 4,08,333.33; fixed 12,60,000 ÷ 12 = 1,05,000; before interest
    // 70,000. CONV3: the limit moves with the business, 3,00,000 × 70/60 = 3,50,000 this year, its interest 3,50,000 × 11%
    // ÷ 12 = 3,208.33. The first instalment 16,14,212.33 ÷ 48 = 33,629.42, with the month's interest 13,451.77; left
    // 70,000 − 3,208.33 − 13,451.77 − 33,629.42 = 19,710.47 (from the unrounded loan, 16,14,212.3288). May: interest on 15,80,582.91, 13,171.52; left 19,990.72.
    const a = row(m, '2027-04'), b = row(m, '2027-05');
    near(a.sales, 583333.33); near(a.variable, 408333.33); near(a.fixed, 105000); near(a.pbdit, 70000);
    near(a.wcInterest, 3208.33);
    near(a.tlInterest, 13451.77); near(a.tlPrincipal, 33629.42); near(a.left, 19710.47);
    near(b.tlInterest, 13171.52); near(b.left, 19990.72);
  });
  it('the total since the first sale runs on, and its lowest is the first month', () => {
    // 33,798.23 × 3 = 1,01,394.69 by March; every month after adds more than nothing.
    near(row(m, '2027-03').total, 101394.69);
    expect(m.short).toEqual([]);
    expect(m.lowest.month).toBe('2027-01');
  });
  it('the least any month leaves is April 2027, the first instalment', () => {
    // January to March leave 33,798.23 each; April 19,710.47; after it the principal stays 33,629.42 and the interest falls
    // by 33,629.42 × 10 ÷ 1200 = 280.25 a month, so each month leaves more: May 19,990.72 (above); from April 2028 the
    // limit's 4,00,000 costs 458.33 a month more, while the business earns 70,000 more before interest a month at 80%.
    expect(m.least.month).toBe('2027-04'); near(m.least.left, 19710.47);
    near(row(m, '2027-04').cash, 66791.67); near(row(m, '2027-04').due, 47081.19);
  });
});

describe('fictional case E with a running loan, month by month', () => {
  const { m } = monthly(LINE);
  it('October 2026, the line\'s first month', () => {
    // Today's 70,00,000 ÷ 12 = 5,83,333.33 and the line's 1,25,00,000 × 55% ÷ 12 = 5,72,916.67: 11,56,250; materials 65%
    // 7,51,562.50; fixed 18,00,000 ÷ 12 = 1,50,000; before interest 2,54,687.50; the limit 5,00,000 × 11% ÷ 12 = 4,583.33.
    // The new loan, 25,00,000 repaid from April 2026 at 41,666.67 a month, owes 22,50,000: interest 18,750. The running
    // loan, 12,00,000 repaid from April 2025 at 33,333.33, owes 6,00,000: interest 6,000. Left 2,54,687.50 − 4,583.33 −
    // 18,750 − 41,666.67 − 6,000 − 33,333.33 = 1,50,354.17.
    const q = row(m, '2026-10');
    near(q.sales, 1156250); near(q.variable, 751562.5); near(q.fixed, 150000); near(q.pbdit, 254687.5); near(q.wcInterest, 4583.33);
    near(q.tlInterest, 18750); near(q.tlPrincipal, 41666.67); near(q.runningInterest, 6000); near(q.runningPrincipal, 33333.33); near(q.left, 150354.17);
  });
  it('November 2026', () => {
    // The new loan's interest on 22,08,333.33, 18,402.78; the running loan's on 5,66,666.67, 5,666.67; left 1,51,034.72.
    const q = row(m, '2026-11');
    near(q.tlInterest, 18402.78); near(q.runningInterest, 5666.67); near(q.left, 151034.72);
  });
});

describe('fictional case R, sales typed, month by month', () => {
  it('April 2026', () => {
    // 1,20,00,000 ÷ 12 = 10,00,000; materials 65% 6,50,000; fixed 1,50,000; the limit 4,583.33; the loan's interest
    // 25,00,000 × 10 ÷ 1200 = 20,833.33 and principal 41,666.67; left 2,00,000 − 4,583.33 − 20,833.33 − 41,666.67 = 1,32,916.67.
    const q = row(monthly(CASE_R).m, '2026-04');
    near(q.sales, 1000000); near(q.pbdit, 200000); near(q.tlInterest, 20833.33); near(q.left, 132916.67);
  });
});

describe('the months hold together', () => {
  const cases: [string, ReportInput][] = [['P', CASE_P], ['E', LINE], ['R', CASE_R],
    ['quarterly', { ...CASE_P, scheme: undefined, loan: { ...CASE_P.loan, tenureMonths: 6 + 16 * 3, frequency: 'quarterly' } }],
    ['a guarantee fee', { ...CASE_P, scheme: undefined, guarantee: { cgtmse: true } }],
    ['the moratorium\'s interest added', { ...CASE_P, scheme: undefined, monthsToStart: 6, loan: { ...CASE_P.loan, holidayInterest: 'added' } }]];
  it.each(cases)('%s: each month adds up, and the total is the running sum', (_, x) => {
    const { m } = monthly(x);
    let t = 0;
    for (const q of m.months) {
      near(q.pbdit, q.sales - q.variable - q.fixed);
      near(q.left, q.pbdit - q.wcInterest - q.guaranteeFee - q.tlInterest - q.tlPrincipal - q.runningInterest - q.runningPrincipal);
      // The table's columns and the picture's bars, each from its own lines.
      near(q.costs, q.variable + q.fixed); near(q.finance, q.wcInterest + q.guaranteeFee + q.tlInterest + q.runningInterest); near(q.repaid, q.tlPrincipal + q.runningPrincipal);
      near(q.cash, q.pbdit - q.wcInterest - q.guaranteeFee); near(q.due, q.tlInterest + q.tlPrincipal + q.runningInterest + q.runningPrincipal);
      near(q.sales - q.costs - q.finance - q.repaid, q.left); near(q.cash - q.due, q.left);
      t += q.left; near(q.total, t);
    }
    near(m.sum.left, t);
  });
  it('quarterly instalments fall every third month', () => {
    // 16,14,212.33 ÷ 16 = 1,00,888.27 a quarter, from the end of the holiday's first quarter after it: June, September, December.
    const { m } = monthly(cases[3][1]);
    const paid = m.months.filter((q) => q.tlPrincipal > 0.5).map((q) => q.month);
    expect(paid).toEqual(['2027-06', '2027-09', '2027-12']);
  });
  it('a moratorium whose interest is added pays none of it', () => {
    // Sales from April 2027, after the holiday: 24,00,000 grows at 10 ÷ 1200 a month for six months, 25,22,527.95 owed,
    // repaid at 52,552.67 a month; April's interest 21,021.07.
    const q = row(monthly(cases[5][1]).m, '2027-04');
    expect(Math.abs(q.tlPrincipal - 2400000 * Math.pow(1 + 10 / 1200, 6) / 48)).toBeLessThan(0.01);
    expect(Math.abs(q.tlInterest - 2400000 * Math.pow(1 + 10 / 1200, 6) * 10 / 1200)).toBeLessThan(0.01);
  });
  it('a figure that does not agree with its year is withheld', () => {
    const r = projectReport(CASE_P) as Report;
    const bent: Report = { ...r, years: r.years.map((y, k) => (k === 0 ? { ...y, sales: y.sales + 1000 } : y)) };
    expect('blocked' in firstYearMonthly(CASE_P, bent)).toBe(true);
  });
});
