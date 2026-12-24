/**
 * The page's worked example (site/src/report/example.ts, D-UX-342), model-worked until the owner confirms. Opened on
 * 15-10-2026: three months on is January, under six months of 2026-27, so sales start in April 2027; the loan is drawn
 * in October 2026 with a holiday of 6 months, then 60 EMIs. Its first year, 2027-28, by hand:
 *   Full running: (3,000 + 2,000) kg × ₹220 × 12 = 1,32,00,000; at 60% in the first year: 79,20,000.
 *   Variable costs at 68%: 53,85,600. Fixed costs 1,00,000 × 12 = 12,00,000. Before interest, depreciation and tax: 13,34,400.
 *   Interest before sales: 18,00,000 × 10% × 6 ÷ 12 = 90,000, put in the cost of the building and plant by their cost
 *   (SIM1p, D-POL-47): 90,000 × 6/26 = 20,769.23 and 90,000 × 20/26 = 69,230.77. No preliminary expenses: nothing written off.
 *   Depreciation, a full year as sales start in April: machinery 15% of 20,69,230.77 = 3,10,384.62; building 10% of
 *   6,20,769.23 = 62,076.92; 3,72,461.54 in all, the books' and the tax's alike.
 *   EMI: 18,00,000 × (0.1 ÷ 12) ÷ (1 − (1 + 0.1 ÷ 12)^−60) = 38,244.68; twelve of them 4,58,936. Their interest, month by
 *   month on the balance (the loop below), 1,66,854; so principal 2,92,083.
 *   Working capital: debtors, 30 days of sales, 6,50,958.90; stock and creditors, 30 days of variable costs, 4,42,652.05
 *   each. The limit: 75% × (6,50,958.90 + 4,42,652.05) − 4,42,652.05 = 3,77,556.16 (again: (22.5 × 79,20,000 − 7.5 ×
 *   53,85,600) ÷ 365). Its interest at the loan's 10%: 37,755.62.
 *   Profit before tax: 13,34,400 − 3,72,461.54 − 1,66,853.55 − 37,755.62 = 7,57,329.29. Tax on a firm, 30% and 4%
 *   cess (31.2%): 2,36,286.74. After tax: 5,21,042.55.
 *   Cash for repayment: 5,21,042.55 + 3,72,461.54 + 1,66,853.55 = 10,60,357.64; ÷ 4,58,936.17 = 2.31.
 * The five years the same way, in a script apart from the engine (depreciation on each year's written-down value, the
 * interest month by month, use at 60%, 70%, then 80%, fixed costs up 5% a year): cash for repayment 10,60,357.64,
 * 12,83,683.57, 15,06,318.84, 14,37,098.25 and 13,66,113.78, 66,53,572.09 in all, against twelve EMIs a year, 22,94,680.83:
 * an average DSCR of 2.8996, 2.90 (2.91 before SIM1p's interest went into the assets).
 * CONV3 (D-POL-72): the limit moves with the gap, a fixed share of sales, so 3,77,556.16 × 70/60 in the second year and
 * × 80/60 after; the rise's interest at 10% (6,292.60, then 12,585.21 a year) less tax at 31.2% comes off the cash:
 * 10,60,357.64, 12,79,354.26, 14,97,660.22, 14,28,439.63 and 13,57,455.16, 66,23,266.91 in all: 2.8864, 2.89.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { inputOf, preview } from '../site/src/report/model';
import { allNeeds, paperDoc } from '../site/src/report/document';
import { exampleSellFrom, reportExample } from '../site/src/report/example';
import { projectReport, type Report } from '../engine/report';
import { within } from '../engine/cast';

const rs = (n: number) => Math.round(n).toLocaleString('en-IN');
const cell = (p: ReturnType<typeof preview>, table: string, label: string, at = 0) => p.view!.tables.find((t) => t.id === table)!.rows.find((r) => r.label === label)!.values[at];
/** A printed figure against the hand-worked one: the paper prints it cast (row CAST, `engine/cast.ts`), its parts adding to
 * its total, so it stands within `within` rupees of the figure rounded alone; a ratio as printed. */
const castNear = (printed: string[], hand: (number | string)[]) => printed.map((c, j) => (typeof hand[j] === 'string' ? c === hand[j] : Math.abs(Number(c.replace(/,/g, '')) - (hand[j] as number)) <= within) || `${c} against ${hand[j]}`);

describe('the project report’s worked example', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('starts selling three months on, or in April when the first year would be under six months', () => {
    const on = (d: string) => exampleSellFrom(new Date(`${d}T12:00:00`));
    expect([on('2026-10-15'), on('2026-12-01'), on('2027-01-31'), on('2027-04-10'), on('2027-07-20'), on('2027-08-01')])
      .toEqual(['2027-04', '2027-04', '2027-04', '2027-07', '2027-10', '2028-04']);
  });

  it('on 15-10-2026: the first year as worked by hand, by a second route', () => {
    vi.setSystemTime(new Date('2026-10-15T12:00:00'));
    const s = reportExample(), p = preview(s);
    expect(inputOf(s).loan).toEqual({ amount: 1800000, ratePct: 10, disbursed: '2026-10', moratoriumMonths: 6, instalments: 60, frequency: 'monthly', style: 'emi' });
    // The second route, from the typed figures alone.
    const sales = (3000 + 2000) * 220 * 12 * 0.6, variable = sales * 0.68, fixed = 100000 * 12, ebitda = sales - variable - fixed;
    const r = 0.1 / 12, emi = 1800000 * r / (1 - (1 + r) ** -60);
    let balance = 1800000, interest = 0;
    for (let m = 0; m < 12; m++) { const i = balance * r; interest += i; balance -= emi - i; }
    // The interest before sales in the cost of the building and plant, by their cost; no preliminary expenses to write off.
    const beforeSales = 1800000 * 0.1 * 6 / 12, depreciation = 0.15 * (2000000 + beforeSales * 20 / 26) + 0.10 * (600000 + beforeSales * 6 / 26), writeOff = 0;
    const limit = 0.75 * (sales * 30 / 365 + variable * 30 / 365) - variable * 30 / 365, wcInterest = limit * 0.1;
    const pbt = ebitda - depreciation - writeOff - interest - wcInterest, tax = pbt * 0.312, pat = pbt - tax;
    const cash = pat + depreciation + writeOff + interest, dscr = cash / (emi * 12);
    expect([rs(sales), rs(ebitda), rs(emi * 12), rs(interest), rs(limit), rs(pbt), rs(tax), rs(cash), dscr.toFixed(2)])
      .toEqual(['79,20,000', '13,34,400', '4,58,936', '1,66,854', '3,77,556', '7,57,329', '2,36,287', '10,60,358', '2.31']);
    expect(limit).toBeCloseTo((22.5 * sales - 7.5 * variable) / 365, 6);
    // The engine's tables say the same.
    expect([cell(p, 'pl', 'Sales'), cell(p, 'pl', 'Profit before interest, depreciation and tax'), cell(p, 'dscr', 'Debt service (B)'), cell(p, 'pl', 'Less: interest on the term loan'),
      cell(p, 'wc', 'Limit applied for'), cell(p, 'pl', 'Profit before tax'), cell(p, 'pl', 'Less: tax'), cell(p, 'dscr', 'Cash available (A)'), cell(p, 'dscr', 'DSCR (A ÷ B)')].map((c, j, all) => castNear(all, [sales, ebitda, emi * 12, interest, limit, pbt, tax, cash, dscr.toFixed(2)])[j]))
      .toEqual(Array(9).fill(true));
    expect(p.view!.key.slice(0, 3).map((k) => `${k.label}: ${k.value}`)).toEqual(['Cost of the project: ₹29,63,403', 'Average DSCR: 2.89', 'Lowest DSCR: 2.31']);
    expect(p.view!.key.slice(3).map((k) => k.label)).toEqual(['The project’s return (IRR)', 'The promoters’ return (IRR)']);
  });

  it('on 15-10-2026: the first year\'s margins and days by hand (RATIOS)', () => {
    vi.setSystemTime(new Date('2026-10-15T12:00:00'));
    const r = projectReport(inputOf(reportExample())) as Report, y = r.years[0];
    // Gross margin 100 − 68 = 32%; operating 13,34,400 ÷ 79,20,000 = 16.85%; net 5,21,042.52 ÷ 79,20,000 = 6.58%. Stock,
    // debtors and creditors were set at 30 days of the year's rate: 30 each. Capital employed, again from the other side
    // of the balance sheet: all assets less the limit, the creditors and, since CONV2 (D-POL-74), the term loan due within
    // a year, now a current liability: 2028-29's twelve EMIs' principal, B(12) − B(24) on the balance month by month,
    // 3,22,667.48.
    expect([y.fy, y.grossMarginPct?.toFixed(2), y.ebitdaMarginPct?.toFixed(2), y.netMarginPct.toFixed(2)]).toEqual(['2027-28', '32.00', '16.85', '6.58']);
    // Interest before sales, 90,000, all in the assets' cost; a full first year, not a part year.
    expect([r.idc.assets, y.grossBlock, y.depreciation.toFixed(2), y.taxDepreciation.toFixed(2), r.partFirst]).toEqual([90000, 2690000, '372461.54', '372461.54', undefined]);
    expect([y.stockDays, y.debtorDays, y.creditorDays].map((d) => (d as number).toFixed(6))).toEqual(['30.000000', '30.000000', '30.000000']);
    const rate = 0.1 / 12, emi = (1800000 * rate) / (1 - (1 + rate) ** -60), bal: number[] = [1800000];
    for (let k = 1; k <= 24; k++) bal.push(bal[k - 1] * (1 + rate) - emi);
    expect((bal[12] - bal[24]).toFixed(2)).toBe('322667.48');
    expect(y.ratioParts.roce.bottom).toBeCloseTo(y.assets - y.wcLoan - y.creditors - (bal[12] - bal[24]), 4);
    expect(y.roce as number).toBeCloseTo(((7_57_329.29 + 1_66_853.55 + 37_755.62) / y.ratioParts.roce.bottom) * 100, 4);
    expect(y.roe as number).toBeCloseTo((5_21_042.55 / y.netWorth) * 100, 4);
  });

  it('its paper states every line: the limit as worked out, simple mode’s months and fixed costs, nothing "undefined"', () => {
    vi.setSystemTime(new Date('2026-10-15T12:00:00'));
    const s = reportExample(), text = JSON.stringify(paperDoc(s, preview(s), '2026-10-15'));
    expect(text).not.toMatch(/undefined|NaN/);
    // The limit is the engine's (₹3,77,556 in the hand working above), at the loan's rate as simple mode assumes.
    expect(text).toContain('["Working-capital limit sought","₹3,77,556 at 10% a year, the rate of the term loan"]');
    // April 2027 is six months from October 2026, and the paper names both months beside the count (SIM1p point 5); ₹1 L
    // a month is ₹12,00,000 a year, growing 5% (defaults.json).
    expect(text).toContain('["Implementation period (months)","6: first disbursement in October 2026, commencement of sales in April 2027"]');
    expect(text).toContain('["Fixed costs, first full year","₹12,00,000, growth of 5% a year"]');
  });
  it('passes every check and needs nothing more, whichever month it is opened in', () => {
    for (let m = 0; m < 24; m++) {
      vi.setSystemTime(new Date(2026, 10 + m, 15, 12));
      const s = reportExample(), p = preview(s);
      expect([m, p.misses, p.short, p.runsOut, p.blocked, allNeeds(s, p), p.checks?.every((c) => c.verdict === 'meets')]).toEqual([m, undefined, undefined, undefined, undefined, [], true]);
    }
  });
});
