/**
 * The report's one Make it work (engine/work.ts, OR11d, D-UX-249 to D-UX-252): the causes, the ways that keep the loan,
 * the ways that change it and those that do not reach, each a run of the whole report. Fictional cases only (D-BIZ-02):
 * case R at ₹70,00,000 of sales (tests/report.test.ts, the mock-up's worked example), case P (the mock-up's PMEGP
 * unit at ₹150 a unit) and the mock-up's fill case (5,00,000 boxes a year at ₹25, filling 55%, 70%, 85%).
 *
 * Case R by hand, 2026-27 (a full year: drawn in April, no holiday, 60 equal-principal instalments): principal 5,00,000;
 * interest (12 × 25,00,000 − 41,666.67 × 66) × 10% ÷ 12 = 2,27,083.33; service 7,27,083.33. Depreciation 4,20,000,
 * preliminary 20,000, the limit's interest 5,00,000 × 11% = 55,000, fixed 18,00,000; tax 31.2% (a firm). Cash for the
 * loan = PAT + depreciation + preliminary + the loan's interest.
 */
import { describe, it, expect } from 'vitest';
import { RUNNING_NEED, projectReport, type Report, type ReportInput } from '../engine/report';
import { diagnose } from '../engine/ratios';
import { makeWork, withChange, type Way, type Work } from '../engine/work';
import { CASE_R } from './report.test';

const R: ReportInput = { ...CASE_R, sales: 7000000 };
const P: ReportInput = {
  taxBy: 'firm', cost: { land: 200000, building: 600000, machinery: 2000000, preliminary: 50000 },
  loan: { amount: 2400000, ratePct: 10, disbursed: '2026-10', moratoriumMonths: 6, tenureMonths: 54, frequency: 'monthly', style: 'equal-principal' },
  capacity: 50000, price: 150, utilisationPct: [60, 70, 80], priceGrowthPct: 0, monthsToStart: 3, variablePct: 70, fixedCosts: 1200000, fixedGrowthPct: 5,
  days: { stock: 30, debtors: 30, creditors: 30 }, wcLimit: 300000, wcRatePct: 11, scheme: { id: 'pmegp', category: 'general', area: 'rural', activity: 'manufacturing' },
};
const FILL: ReportInput = { ...R, salesBy: undefined, sales: undefined, salesGrowthPct: undefined, capacity: 500000, price: 25, utilisationPct: [55, 70, 85], priceGrowthPct: 5 };

const work = (x: ReportInput) => makeWork(x) as Work;
const way = (w: Way[], id: string, k = 0) => w.filter((v) => v.id === id)[k];
const misses = (x: ReportInput) => diagnose(projectReport(x) as Report, x).misses.filter((id) => id !== 'securityCover');
const check = (x: ReportInput, id: string) => diagnose(projectReport(x) as Report, x).checks.find((c) => c.id === id)!.worst as number;
/** Case R's 2026-27 by hand: the DSCR with sales `s` and variable costs `v`% (tax on a profit only). */
const dscrR = (s: number, v: number) => {
  const pbt = s * (1 - v / 100) - 1800000 - 420000 - 20000 - 227083.33 - 55000;
  return (pbt - (pbt > 0 ? pbt * 0.312 : 0) + 420000 + 20000 + 227083.33) / 727083.33;
};
/** Case R's 2026-27 current ratio by hand (CONV2), sales `s`, `n` equal-principal instalments after a holiday of `m`
 * months (interest paid), variable costs `v`%: stock and creditors 30 days of the variable costs, debtors 30 days of
 * sales; cash 4,40,000 (depreciation and preliminary added back) + what the working-capital margin leaves free (D-POL-86:
 * the requirement W is the debtors alone, stock and creditors cancelling; the promoters bring 25% of it, or what the
 * 5,00,000 limit leaves when that is more, so 5,00,000 − 75% × W is free while W is under 6,66,667) + the profit after
 * tax − the year's principal; current liabilities the limit's
 * 5,00,000, the creditors and the next year's principal, 12 instalments. The year's interest is charged on each month's
 * opening balance: (12 × 25,00,000 − the instalment × (0 + 1 + … + (11 − m))) × 10% ÷ 12. */
const crR = (s: number, n = 60, v = 65, m = 0, fixed = 1800000) => {
  const k = 30 / 365, p = 2500000 / n, i = ((12 * 2500000 - (p * (11 - m) * (12 - m)) / 2) * 0.1) / 12, pbt = s * (1 - v / 100) - fixed - 495000 - i;
  const spare = Math.max(0, 500000 - 0.75 * k * s);
  const cash = 440000 + spare + (pbt > 0 ? pbt * 0.688 : pbt) - (12 - m) * p;
  return ((v / 100) * k * s + k * s + cash) / (500000 + (v / 100) * k * s + 12 * p);
};
/** Case P by hand over its five years, 2026-27 to 2030-31 (D-POL-47), never through the engine:
 * - PMEGP's margin money, 25% of its cost: 26,00,000 of building and machinery, 50,000 of preliminary expenses and one
 *   cycle of working capital, the debtors at 30 days of the first year's running sales or the 3,00,000 limit if more
 *   (stock and creditors, 30 days of the variable cost each, cancel). It is set off against the loan: L is left.
 * - Interest before the first sale, October to December 2026 on L at 10%: 2.5% of L, into the cost of the building and
 *   machinery by their cost, so each head's cost is f = 1 + 2.5% L ÷ 26,00,000 times what was typed.
 * - Books depreciation, 10% on the building, 15% on the machinery, on the written-down value: 2026-27 three months of
 *   (60,000 + 3,00,000) = 90,000; then 5,85,000 × 10% + 19,25,000 × 15% = 3,47,250; 52,650 + 2,45,437.50 = 2,98,087.50;
 *   47,385 + 2,08,621.875 = 2,56,006.875; 42,646.50 + 1,77,328.59375 = 2,19,975.09375; each × f.
 * - Tax depreciation: half a year's in 2026-27, used under 180 days, 1,80,000; then 5,70,000 × 10% + 18,50,000 × 15% =
 *   3,34,500; 51,300 + 2,35,875 = 2,87,175; 46,170 + 2,00,493.75 = 2,46,663.75; 41,553 + 1,70,419.6875 = 2,11,972.6875; each
 *   × (f − 25%): the margin money is 25% of the cost it was worked on, so it takes 25% of each head's typed cost off the
 *   tax's cost (CONV1, s.39(1)(d) and (3)); the books keep the whole.
 * - The loan's interest: January to March 2027 on L, 2.5% of L; then 48 equal instalments of L ÷ 48 from April 2027, a
 *   year's interest (12 L − (66, 210, 354, 498) × L ÷ 48) × 10% ÷ 12. The limit's: 8,250 for three months, then 33,000 a
 *   year times the year's use over the first year's, the limit moving with the gap it funds (CONV3, D-POL-72).
 * - Fixed costs 3,00,000 for three months, then 12,60,000 growing 5%; preliminary 50,000 ÷ 5 = 10,000 a year.
 * - Tax 31.2% (a firm) on the profit before tax + books − tax depreciation, a loss carried and set off the next year.
 * - The current ratio (CONV2), judged from 2027-28 (D-POL-49): current assets less current liabilities is the long-term
 *   money less the fixed assets, so it is the net worth (the promoters' cost of the project less the loan sanctioned, the
 *   margin money, the profits after tax) + the loan left − the next year's principal (12 instalments) − the net block
 *   (land and f × the building and machinery, less the books' depreciation) − the preliminary expenses left; current
 *   liabilities are the limit (grown with the use), the creditors (30 days of the variable cost) and that principal.
 *   The cost is 28,50,000 + the interest before the first sale + the debtors' cycle above the 3,00,000 limit.
 * - Interest cover = (PBT + interest) ÷ interest. The DSCR (the common method) = (PAT + depreciation + 10,000 + the
 *   loan's interest) ÷ (principal + the loan's interest); the average by totals over the four years of instalments.
 * `use` by year (the last typed holds), `v` the variable cost %, `loan` the sanctioned loan. */
const handP = ({ units = 50000, price = 150, use = [60, 70, 80], v = 70, loan = 2400000, fixed: F = 1200000 } = {}) => {
  const run = (k: number) => (units * use[Math.min(k, use.length - 1)] * price) / 100;
  const D0 = Math.max((run(0) * 30) / 365, 300000), L = loan - 0.25 * (2650000 + D0), p = L / 48, f = 1 + (0.025 * L) / 2600000;
  const books = [90000, 347250, 298087.5, 256006.875, 219975.09375].map((d) => d * f);
  const taxDep = [180000, 334500, 287175, 246663.75, 211972.6875].map((d) => d * (f - 0.25));
  const tl = [0.025 * L, ...[66, 210, 354, 498].map((s) => ((12 * L - s * p) * 0.1) / 12)];
  let carried = 0, available = 0, service = 0;
  const dscr: number[] = [], ic: number[] = [], pat: number[] = [];
  for (let k = 0; k < 5; k++) {
    // CONV3 (D-POL-72): the limit moves with the use, as the gap it funds does, against the first year's; its interest with it.
    const sales = k ? run(k) : (run(0) * 3) / 12, fixed = k ? F * 1.05 ** k : F / 4, wc = k ? (33000 * use[Math.min(k, use.length - 1)]) / use[0] : 8250;
    const pbt = sales * (1 - v / 100) - fixed - books[k] - 10000 - tl[k] - wc, profit = pbt + books[k] - taxDep[k];
    const set = Math.min(carried, Math.max(0, profit));
    carried += Math.max(0, -profit) - set;
    const a = pbt - 0.312 * Math.max(0, profit - set) + books[k] + 10000 + tl[k], s = (k ? 12 * p : 0) + tl[k];
    ic.push((pbt + tl[k] + wc) / (tl[k] + wc));
    pat.push(pbt - 0.312 * Math.max(0, profit - set));
    dscr.push(a / s);
    if (k) { available += a; service += s; }
  }
  const cr = [NaN];
  for (let k = 1; k < 5; k++) {
    const worth = 2850000 + 0.025 * L + D0 - 300000 - loan + (loan - L) + pat.slice(0, k + 1).reduce((a, b) => a + b, 0);
    const due = k <= 3 ? 12 * p : 0, block = 200000 + 2600000 * f - books.slice(0, k + 1).reduce((a, b) => a + b, 0);
    const cl = (300000 * use[Math.min(k, use.length - 1)]) / use[0] + ((v / 100) * run(k) * 30) / 365 + due;
    cr.push((cl + worth + L - 12 * p * k - due - block - (50000 - 10000 * (k + 1))) / cl);
  }
  return { L, dscr, ic, cr, average: available / service };
};
const partFirst = (x: ReportInput) => diagnose(projectReport(x) as Report, x).checks.find((c) => c.id === 'interestCover')!.partFirst;

describe('Make it work on case R at ₹70,00,000 (D-UX-249, D-UX-250)', () => {
  const w = work(R);
  it('names what holds it back, year by year, and when the cash runs out', () => {
    expect(w.missed).toEqual(['currentRatio', 'dscrAverage', 'dscrLowest', 'interestCover']);
    expect(w.held.map((h) => h.cause)).toEqual(['earns', 'cushion']);
    // 2026-27's loss of 72,083.33, all depreciation, is set off in 2027-28 (TAX1): tax 36,764 for 59,254, so 2027-28 reads
    // 1.05 (1.02 before) and its cash is short by 1,75,955 − 22,490 = 1,53,465.
    // CONV3: the limit grows with sales 10% a year, so the later years read lower (tests/home-story.test.ts works them).
    expect(w.years.map((y) => (y.dscr as number).toFixed(2))).toEqual(['0.82', '1.05', '1.23', '1.52', '1.89']);
    expect(dscrR(7000000, 65).toFixed(4)).toBe((w.years[0].dscr as number).toFixed(4));
    // The rise, 50,000 in 2027-28, is borrowed (CONV3): that year's cash is short by 1,53,465 − 50,000 + 5,500 − 1,716 =
    // 1,07,249, so the lowest is now 2026-27's, by hand: the promoters' 9,43,835.62 (8,00,000
    // of the project and 25% of the 5,75,342.47 the debtors need, D-POL-86; 8,75,342.47 before), the loan 25,00,000 and the limit
    // 5,00,000, the loss −72,083.33 with 4,40,000 of depreciation and preliminary back, less 33,00,000 of assets and
    // preliminary, 5,75,342.47 of debtors (stock and creditors cancel) and 5,00,000 of principal: −63,590.18.
    expect((943835.62 + 2500000 + 500000 - 72083.33 + 440000 - 3300000 - 575342.47 - 500000).toFixed(2)).toBe('-63590.18');
    expect([w.cash?.fy, Math.round(w.cash?.need as number)]).toEqual(['2026-27', 63590]);
  });

  it('needs 30.3% more sales, ₹91,21,000, to keep the loan by sales alone: past the 25% a bank believes, so set aside', () => {
    // PR-22 (D-POL-88): the most tried is +25%, 87,50,000, and it still misses the current ratio, 1.02111 by hand.
    const s = way(w.not, 'sales');
    expect([way(w.keep, 'sales'), s.change.sales, s.ask, s.still]).toEqual([undefined, 8750000, { id: 'plantSales', need: 15071618 }, ['currentRatio']]);
    expect(crR(8750000).toFixed(5)).toBe('1.02111');
    expect(check(withChange(R, s.change), 'currentRatio')).toBeCloseTo(crR(8750000), 9);
    expect(Math.ceil((8750000 * 1.1 ** 4) / 0.85)).toBe(15071618); // the busiest year, 2030-31, at 85%
    // CONV2: the current ratio holds it now, the next year's principal in current liabilities (the lowest DSCR
    // before CONV2): 0.317649 S ≥ 28,95,193.33, S = 91,14,432.79 (tests/viable.test.ts's header); on the 0.1% steps
    // +30.3%, 91,21,000, reads 1.10140 by hand; +30.2%, 91,14,000, 1.09991.
    expect([crR(9121000).toFixed(5), crR(9114000).toFixed(5)]).toEqual(['1.10140', '1.09991']);
    expect(check({ ...R, sales: 9121000 }, 'currentRatio')).toBeCloseTo(crR(9121000), 9);
    expect(check({ ...R, sales: 9114000 }, 'currentRatio')).toBeCloseTo(crR(9114000), 9);
    expect(check({ ...R, sales: 9121000 }, 'dscrLowest')).toBeCloseTo(dscrR(9121000, 65), 6);
    expect(dscrR(9121000, 65)).toBeGreaterThan(1.25);
  });

  it('puts first what the year can do together: ₹83,65,000 of sales with fixed costs of ₹1,20,700 per month', () => {
    // PR-22: a share of each cap, the least on 1% steps: 78% of +25% is +19.5%, 83,65,000 on 1,000s; 78% of the 25%
    // off fixed costs is 14,48,400 a year on 100s a month. By hand the current ratio reads 1.10266; a step less,
    // 83,48,000 and 14,53,200, 1.09664.
    const c = way(w.keep, 'combo');
    expect(w.keep.map((k) => k.id)).toEqual(['combo', 'salesLonger']);
    expect([c.change, c.ask]).toEqual([{ sales: 8365000, fixedCosts: 1448400 }, { id: 'plantSales', need: 14408467 }]);
    expect([crR(8365000, 60, 65, 0, 1448400).toFixed(5), crR(8348000, 60, 65, 0, 1453200).toFixed(5)]).toEqual(['1.10266', '1.09664']);
    expect(check(withChange(R, c.change), 'currentRatio')).toBeCloseTo(crR(8365000, 60, 65, 0, 1448400), 9);
    expect(misses(withChange(R, { sales: 8348000, fixedCosts: 1453200 }))).toEqual(['currentRatio']);
    expect(Math.ceil((8365000 * 1.1 ** 4) / 0.85)).toBe(14408467);
  });

  it('or some more sales with a longer repayment: ₹76,58,000 and 108 instalments', () => {
    const s = way(w.keep, 'salesLonger'), x = withChange(R, s.change);
    expect([s.change.sales, s.change.instalments, s.ask]).toEqual([7658000, 108, { id: 'plantSales', need: 19312475 }]);
    // At 96 instalments 76,58,000 misses the current ratio, 1.06164 by hand (the next year's principal is in current
    // liabilities, CONV2). At 108 it reads 1.12103 and the interest cover holds it, by hand: 25,00,000 ÷ 108 a month;
    // interest (12 × 25,00,000 − 23,148.15 × 66) × 10% ÷ 12 = 2,37,268.52, with the limit's 2,92,268.52; EBIT 35% ×
    // 76,58,000 − 18,00,000 − 4,40,000 = 4,40,300 (76,51,000, a tenth less: 4,37,850). Before D-POL-86 it was 76,65,000
    // over 120: the free part of the limit is what lets a year less do.
    expect(check(x, 'interestCover')).toBeCloseTo(440300 / 292268.52, 6);
    expect([(440300 / 292268.52).toFixed(5), (437850 / 292268.52).toFixed(5)]).toEqual(['1.50649', '1.49811']);
    expect(check({ ...R, sales: 7651000, loan: { ...R.loan, tenureMonths: 108 } }, 'interestCover')).toBeCloseTo(437850 / 292268.52, 6);
    expect(check(x, 'currentRatio')).toBeCloseTo(crR(7658000, 108), 9);
    expect([crR(7658000, 96).toFixed(5), misses({ ...R, sales: 7658000, loan: { ...R.loan, tenureMonths: 96 } })]).toEqual(['1.06164', ['currentRatio']]);
    expect(Math.ceil((7658000 * 1.1 ** 8) / 0.85)).toBe(19312475); // nine years, the busiest 2034-35
  });

  it('needs variable costs of 52.6%, 12.4 points lower: past the 5 points a bank believes, so not offered', () => {
    expect(way(w.keep, 'variable')).toBeUndefined();
    expect(way(w.not, 'variable').still).toEqual(['currentRatio', 'dscrLowest']);
    expect(way(w.not, 'variable').change.variablePct).toBeGreaterThanOrEqual(60);
    expect([crR(7000000, 60, 52.6).toFixed(4), crR(7000000, 60, 52.7).toFixed(4)]).toEqual(['1.1009', '1.0972']);
    expect(check({ ...R, variablePct: 52.6 }, 'currentRatio')).toBeCloseTo(crR(7000000, 60, 52.6), 9);
    expect(check({ ...R, variablePct: 52.7 }, 'currentRatio')).toBeCloseTo(crR(7000000, 60, 52.7), 9);
    expect(check({ ...R, variablePct: 52.6 }, 'dscrLowest')).toBeCloseTo(dscrR(7000000, 52.6), 6);
  });

  it('offers no smaller loan: the largest that works, ₹9,60,000 over 4 years, gives up more than half of what is asked', () => {
    // PR-22: a loan under half of the ₹25,00,000 asked is another project (solve.json `loanCutMostPct`), so both of
    // fix.ts's loans are set aside, though each meets every level.
    expect(w.change).toEqual([]);
    const fixes = w.not.filter((v) => v.id === 'fix');
    expect(fixes.map((c) => [c.change.amount, c.change.instalments, c.promotersMore, c.still])).toEqual([[935000, undefined, 1565000, []], [960000, 48, 1540000, []]]);
    // Over 36 a third of the loan L falls due within a year. By hand the profit before tax is 1,55,000 − 0.0847222 L,
    // cash 4,40,000 + 68,493.15 of the limit left free + its 68.8% − L ÷ 3, so the current ratio needs 9,49,315.07 +
    // 5,08,493.15 + 0.688 (1,55,000 − 0.0847222 L) − L ÷ 3 ≥ 1.10 × (8,73,972.60 + L ÷ 3): L ≤ 6,03,078.36 ÷ 0.758289 =
    // 7,95,314.63.
    expect(((949315.07 + 508493.15 + 0.688 * 155000 - 1.1 * 873972.6) / (0.688 * 0.0847222 + 1 / 3 + 1.1 / 3)).toFixed(0)).toBe('795315');
    expect([misses(withChange(R, { amount: 795000, instalments: 36 })), misses(withChange(R, { amount: 796000, instalments: 36 }))]).toEqual([[], ['currentRatio']]);
  });

  it('sets aside, each with what stays short, the ways that do not reach', () => {
    expect(w.not.map((n) => n.id)).toEqual(['sales', 'growth', 'cash', 'variable', 'fix', 'fix', 'moratorium', 'instalments', 'wc']);
    // The growth typed, 10%, is tried to 15% a year at most (PR-22), never the 96.5% of Rahul's case.
    expect(way(w.not, 'growth').change.salesGrowthPct as number).toBeLessThanOrEqual(15);
    expect(way(w.not, 'cash').still).toEqual(['dscrAverage', 'dscrLowest', 'interestCover']);
    expect(way(w.not, 'moratorium').still).toEqual(['interestCover', 'facr']);
  });

  it('every way it keeps or changes meets every level missed, and loses none met', () => {
    for (const v of [...w.keep, ...w.change]) expect(misses(withChange(R, v.change))).toEqual([]);
  });
});

describe('Make it work on case P at ₹150 a unit (D-UX-249: the price and the plant, by hand)', () => {
  const w = work(P);
  it('says more use cannot reach; a price of ₹179.86 at 85% use would, 19.9% more, past the 10% a buyer pays', () => {
    // D-POL-47: at 85% in every year interest cover now meets, 1.6542 in 2027-28 by hand (its part year shown, 1.5850),
    // the interest before the first sale in the assets; only the DSCRs stay short, the average 0.93795 and 2030-31 0.82693 (0.98877 and 0.86598 before CONV1).
    // It was ['dscrAverage', 'dscrLowest', 'interestCover'] while the part year was judged. CONV2: the next year's
    // principal in current liabilities, the current ratio misses too, lowest in 2029-30 at 0.91137 by hand (0.96951,
    // 0.95334, 0.91137 and 1.35043 from 2027-28).
    expect(w.useCannot?.still).toEqual(['currentRatio', 'dscrAverage', 'dscrLowest']);
    const most = handP({ use: [85, 85, 85] });
    expect(most.cr.slice(1).map((c) => c.toFixed(5))).toEqual(['0.96951', '0.95334', '0.91137', '1.35043']);
    expect(check({ ...P, utilisationPct: [85, 85, 85] }, 'currentRatio')).toBeCloseTo(most.cr[3], 9);
    expect([most.ic[1].toFixed(4), most.ic[0].toFixed(4), most.average.toFixed(5), most.dscr[4].toFixed(5)]).toEqual(['1.6542', '1.5850', '0.93795', '0.82693']);
    expect(check({ ...P, utilisationPct: [85, 85, 85] }, 'interestCover')).toBeCloseTo(most.ic[1], 9);
    expect(check({ ...P, utilisationPct: [85, 85, 85] }, 'dscrAverage')).toBeCloseTo(most.average, 9);
    expect(check({ ...P, utilisationPct: [85, 85, 85] }, 'dscrLowest')).toBeCloseTo(most.dscr[4], 9);
    // FIX1: the use it would need passes 100% of the plant, so none is named; nor does any way's change.
    expect(w.useCannot?.needed).toBeUndefined();
    for (const k of [...w.keep, ...w.change, ...w.not]) for (const u of k.change.utilisationPct ?? []) expect(u).toBeLessThanOrEqual(100);
    // The price is now held by the average DSCR, no longer by the part year's interest cover (₹178.70 before D-POL-47; ₹177.56 before CONV1).
    // PR-22: the most tried is +10%, ₹165; the DSCRs stay short there, so the price alone is set aside.
    const p = way(w.not, 'price'), at = (price: number) => handP({ use: [85, 85, 85], price }).average;
    expect([way(w.keep, 'price'), p.still]).toEqual([undefined, ['dscrAverage', 'dscrLowest']]);
    expect(p.change.price as number).toBeLessThanOrEqual(165);
    expect(at(165)).toBeLessThan(1.5);
    expect([at(179.86).toFixed(5), at(179.85).toFixed(5)]).toEqual(['1.50009', '1.49990']);
    expect(check({ ...P, utilisationPct: [85, 85, 85], price: 179.86 }, 'dscrAverage')).toBeCloseTo(at(179.86), 9);
    expect(check({ ...P, utilisationPct: [85, 85, 85], price: 179.85 }, 'dscrAverage')).toBeCloseTo(at(179.85), 9);
  });

  it('puts first what the year can do together: half of each cap, every level met', () => {
    // PR-22: 50% of each cap. The use +12.5 points at most 85, the price +5%, fixed costs −12.5%, variable costs −2.5
    // points. By hand (handP) the average DSCR 1.50776, the lowest 1.45145 in 2027-28 and the current ratio 1.14723.
    const c = w.keep[0], h = handP({ use: [72.5, 82.5, 85], price: 157.5, fixed: 1050000, v: 67.5 });
    expect([c.id, c.change]).toEqual(['combo', { utilisationPct: [72.5, 82.5, 85], price: 157.5, fixedCosts: 1050000, variablePct: 67.5 }]);
    expect([h.average.toFixed(5), h.dscr[1].toFixed(5), h.cr[1].toFixed(5)]).toEqual(['1.50776', '1.45145', '1.14723']);
    const y = withChange(P, c.change);
    expect([check(y, 'dscrAverage'), check(y, 'dscrLowest'), check(y, 'currentRatio')]).toEqual([expect.closeTo(h.average, 9), expect.closeTo(h.dscr[1], 9), expect.closeTo(h.cr[1], 9)]);
    expect(misses(y)).toEqual([]);
  });

  it('or a plant of 59,952 units per year at 85% use, its cost asked', () => {
    // Held by the average DSCR too (59,565 units before D-POL-47, by the part year's interest cover; 59,185 before CONV1).
    const c = way(w.keep, 'capacity'), at = (units: number) => handP({ units, use: [85, 85, 85] }).average;
    expect([c.change, c.ask]).toEqual([{ utilisationPct: [85, 85, 85], capacity: 59952 }, { id: 'plantCost' }]);
    expect([at(59952).toFixed(5), at(59951).toFixed(5)]).toEqual(['1.50001', '1.49995']);
    expect(check(withChange(P, c.change), 'dscrAverage')).toBeCloseTo(at(59952), 9);
    expect(check({ ...P, utilisationPct: [85, 85, 85], capacity: 59951 }, 'dscrAverage')).toBeCloseTo(at(59951), 9);
  });

  it('has no change of the loan that meets alone: 2027-28, the first full year, earns less than its costs at 70% use, whatever the loan', () => {
    expect(w.change).toEqual([]);
    expect(way(w.not, 'loan').still).toEqual(['interestCover']);
    // D-POL-47: the part year is shown, no longer judged; 2027-28 is. By hand at 70%: 52,50,000 of sales × 30% = 15,75,000
    // against 12,60,000 fixed, 3,47,250 × f of depreciation and 10,000 of preliminary: −42,250 before interest even with
    // no interest in the assets (f = 1), so the cover is below nil whatever the loan. As typed, L = 16,45,034.25 and
    // f = 1.0158176: −47,742.67 ÷ (1,45,654.07 + 38,500, the limit grown to 70/60 of 3,00,000, CONV3) = −0.25925; with the
    // loan way's ₹12,41,085, −0.53804. CONV2: the loan way is held by 2027-28's current ratio now, 1.1000002 by hand and
    // 1.0999994 at a rupee more (₹14,08,356 before CONV2, by the lowest DSCR, and −0.46114).
    expect(1575000 - 1260000 - 347250 - 10000).toBe(-42250);
    const typed = handP(), less = handP({ loan: 1241085 });
    expect([typed.ic[1].toFixed(5), less.ic[1].toFixed(5)]).toEqual(['-0.25925', '-0.53804']);
    expect(check(P, 'interestCover')).toBeCloseTo(typed.ic[1], 9);
    expect(way(w.not, 'loan').change).toEqual({ amount: 1241085 });
    expect([less.cr[1].toFixed(7), handP({ loan: 1241086 }).cr[1].toFixed(7)]).toEqual(['1.1000002', '1.0999994']);
    expect(check(withChange(P, way(w.not, 'loan').change), 'currentRatio')).toBeCloseTo(less.cr[1], 9);
    expect(check({ ...P, loan: { ...P.loan, amount: 1241086 } }, 'currentRatio')).toBeCloseTo(handP({ loan: 1241086 }).cr[1], 9);
    expect(check(withChange(P, way(w.not, 'loan').change), 'interestCover')).toBeCloseTo(less.ic[1], 9);
    expect(partFirst(P)).toEqual({ fy: '2026-27', months: 3, value: expect.closeTo(typed.ic[0], 9) });
    expect(typed.ic[0].toFixed(5)).toBe('-1.29463');
    // Lower variable costs would keep the loan, 14.7 points lower: past the 5 a lender believes (PR-22), so not offered. 55.3% (59.7% before CONV2, by the average DSCR; 59.9% before CONV3's growing
    // limit, 49.1% before D-POL-47, 60.5% before CONV1), held now by 2027-28's current ratio, 1.10312 by hand and 1.09869
    // at 55.4%; the average DSCR reads 1.85368. The way meets every level; the part year's cover, shown, reads 2.05468.
    const v = { change: { variablePct: 55.3 } }, at = (pct: number) => handP({ v: pct });
    expect([...w.keep, ...w.change].some((k) => k.id === 'variable')).toBe(false);
    expect([at(55.3).cr[1].toFixed(5), at(55.4).cr[1].toFixed(5), at(55.3).average.toFixed(5)]).toEqual(['1.10312', '1.09869', '1.85368']);
    expect(check(withChange(P, v.change), 'currentRatio')).toBeCloseTo(at(55.3).cr[1], 9);
    expect(check({ ...P, variablePct: 55.4 }, 'currentRatio')).toBeCloseTo(at(55.4).cr[1], 9);
    expect(check(withChange(P, v.change), 'dscrAverage')).toBeCloseTo(at(55.3).average, 9);
    expect(misses(withChange(P, v.change))).toEqual([]);
    expect(misses({ ...P, variablePct: 55.4 })).toEqual(['currentRatio']);
    expect(partFirst(withChange(P, v.change))).toEqual({ fy: '2026-27', months: 3, value: expect.closeTo(at(55.3).ic[0], 9) });
    expect(at(55.3).ic[0].toFixed(5)).toBe('2.05468');
  });
});

describe('Make it work on the fill case (D-UX-251: what the line must do)', () => {
  const w = work(FILL);
  it('offers the first year\'s use, then the plant; a price 32.6% higher, costs 15 points lower and a loan under half are set aside', () => {
    // CONV2: the current ratio holds each but the typed repayment's loan, the next year's principal in current liabilities
    // ([65.7, 70, 85], ₹29.86, 5,97,090, 58.2% and ₹7,24,000 over 24 before CONV2).
    expect(w.keep.map((k) => [k.id, k.change])).toEqual([
      ['use1', { utilisationPct: [73, 73, 85] }], ['capacity', { capacity: 662868 }],
    ]);
    // PR-22: the price at most +10%, ₹27.50, still short; the loans that work are 25% and 26% of the ₹25,00,000 asked
    // (over 36 instalments ₹6,59,000 now, ₹6,52,000 before the promoters' 25% margin left some of the limit as cash).
    expect(w.change).toEqual([]);
    expect(way(w.not, 'price').change.price as number).toBeLessThanOrEqual(27.5);
    expect(way(w.not, 'price').still.length).toBeGreaterThan(0);
    expect(way(w.not, 'variable').change.variablePct as number).toBeGreaterThanOrEqual(60);
    expect(way(w.not, 'variable').still.length).toBeGreaterThan(0);
    expect(w.not.filter((c) => c.id === 'fix').map((c) => [c.change.amount, c.change.instalments, c.still])).toEqual([[614000, undefined, []], [659000, 36, []]]);
  });

  it('each is the least on its grid: one step less misses again', () => {
    for (const v of [...w.keep, ...w.not.filter((n) => n.id === 'fix')]) expect(misses(withChange(FILL, v.change))).toEqual([]);
    for (const c of [{ utilisationPct: [72.9, 72.9, 85] }, { price: 33.14 }, { capacity: 662867 }]) expect(misses(withChange(FILL, c))).toEqual(['currentRatio']);
    for (const c of [{ amount: 615000 }, { amount: 660000, instalments: 36 }]) expect(misses(withChange(FILL, c))).toEqual(['interestCover']);
  });
});

describe('the promoters\' money kept in the business, and an expansion\'s loans today (OR11d)', () => {
  it('cash at the start adds to the capital, the cash and the net worth in every year, never to the project or its DSCR', () => {
    // The cash way's 6,26,000: by hand 2026-27's current ratio needs 1.10 × 13,73,972.60 − 8,85,724.89 = 6,25,644.97 more
    // cash (tests/viable.test.ts; current assets 8,17,231.74 before D-POL-86, the 68,493.15 of the limit left free added).
    expect(way(work(R).not, 'cash').change).toEqual({ cashAtStart: 626000 });
    expect((1.1 * 1373972.6 - 817231.74 - 68493.15).toFixed(2)).toBe('625644.97');
    const a = projectReport(R) as Report, b = projectReport({ ...R, cashAtStart: 626000 }) as Report;
    expect([b.projectCost, b.finance.total, b.finance.kept]).toEqual([a.projectCost, a.finance.total, 626000]);
    b.years.forEach((y, i) => {
      expect(y.cash - a.years[i].cash).toBeCloseTo(626000, 6);
      expect(y.netWorth - a.years[i].netWorth).toBeCloseTo(626000, 6);
      expect(y.liabilities).toBeCloseTo(y.assets, 6);
      expect(y.dscr).toBe(a.years[i].dscr);
    });
    expect(misses({ ...R, cashAtStart: 626000 })).not.toContain('currentRatio');
    expect(misses({ ...R, cashAtStart: 625000 })).toContain('currentRatio');
  });

  // O3: an expansion's loan already running, by its terms, is case R's of tests/dscr-running.test.ts, worked there by hand
  // and by a Python loop: ₹6,00,000 at 12% from 2025-04, 36 equal instalments of principal, interest 37,000 in 2026-27 and
  // 13,000 in 2027-28, principal 2,00,000 in each, nothing after March 2028. Its interest is a cost before tax: the firm's
  // 31.2% (tests/report.test.ts) saves 37,000 × 31.2% = 11,544 and 13,000 × 31.2% = 4,056 of tax, so the cash available
  // rises by that saving alone (the interest is charged, then added back), and the debt service by interest and principal.
  it('an expansion\'s loans already running count by their terms: interest in the profit apart and set against tax, service until they end', () => {
    const line: ReportInput = { ...CASE_R, salesBy: 'expansion', sales: 7000000, salesGrowthPct: 10, capacity: 500000, price: 25, utilisationPct: [55, 70, 85], priceGrowthPct: 5, monthsToStart: 6 };
    const RUNNING = { amount: 600000, ratePct: 12, start: '2025-04', tenureMonths: 36, holidayMonths: 0, frequency: 'monthly', style: 'equal-principal' } as const;
    const none = projectReport({ ...line, running: [] }) as Report, e = projectReport({ ...line, running: [RUNNING] }) as Report;
    expect(e.years.map((y) => y.tlInterestRunning)).toEqual([expect.closeTo(37000, 2), expect.closeTo(13000, 2), 0, 0, 0]);
    expect(e.years.map((y) => y.principalRunning)).toEqual([expect.closeTo(200000, 2), expect.closeTo(200000, 2), 0, 0, 0]);
    e.years.forEach((y, i) => {
      const n = none.years[i], interest = [37000, 13000][i] ?? 0, principal = i < 2 ? 200000 : 0;
      expect(y.tlInterestNew).toBeCloseTo(n.tlInterest, 6);
      expect(y.tlInterestNew + y.tlInterestRunning).toBeCloseTo(y.tlInterest, 6);
      expect(y.tax).toBeCloseTo(n.tax - interest * 0.312, 2);
      expect(y.available).toBeCloseTo(n.available + interest * 0.312, 2);
      expect(y.service).toBeCloseTo(n.service + interest + principal, 2);
      expect(y.servicePrincipal).toBeCloseTo(n.servicePrincipal + principal, 2);
      // The new loan's own repayment and balance stay as they were: the running loans are outside the balance sheet.
      expect([y.principal, y.termLoan]).toEqual([n.principal, n.termLoan]);
      expect(y.liabilities).toBeCloseTo(y.assets, 6);
    });
    // The same loan through the DSCR's own plan gives the same interest and principal a year (tests/dscr-running.test.ts).
    expect(e.plan.split.slice(0, 2).map((s) => [s.interestRunning, s.principalRunning])).toEqual([[expect.closeTo(37000, 2), expect.closeTo(200000, 2)], [expect.closeTo(13000, 2), expect.closeTo(200000, 2)]]);
    // Never for a new unit; and blank is never read as none in an expansion (CLAUDE.md 14).
    expect((projectReport({ ...R, running: [RUNNING] }) as Report).years[0].dscr).toBe((projectReport(R) as Report).years[0].dscr);
    expect((projectReport(line) as { needs: string[] }).needs).toEqual([RUNNING_NEED]);
    expect((projectReport({ ...line, running: [{ ...RUNNING, ratePct: undefined }] }) as { needs: string[] }).needs).toEqual(['Existing loan 1: interest rate (% per year)']);
  });
});

/** The interest over a loan of equal principal, month by month, the holiday's interest paid as it falls: apart from the
 * engine, for the interest the fewest instalments save beside the whole years. */
function interestOver(p: number, ratePct: number, holiday: number, n: number): number {
  let b = p, i = 0;
  for (let m = 0; m < holiday; m++) i += (b * ratePct) / 1200;
  for (let k = 0; k < n; k++) { i += (b * ratePct) / 1200; b -= p / n; }
  return i;
}

// TWIN2 (D-POL-24): a longer repayment goes by whole years, the holiday inside, the fewest beside it with the interest it
// saves. Case R at 70 L (60 instalments, no holiday): the fewest that meet what a longer repayment can are 154 (12 years
// 10 months), the current ratio 1.1012 by hand and 1.0987 at 153 (D-POL-86 brought it within a longer repayment's reach);
// 155 is not whole years, 156 is 13 and misses no more. Equal principal, the interest over the loan is
// 25 L × 10% ÷ 12 × (n + 1) ÷ 2, so 156 against 154 costs 25 L × 10% ÷ 12 × 2 ÷ 2 = 20,833.33; the loop above says the same.
describe('the longer repayment by whole years, the fewest beside it (D-POL-24)', () => {
  const all = (w: Work) => [...w.keep, ...w.change, ...w.not];
  it('case R at 70 L: 156 instalments, 13 years; 154 beside, ₹20,833 less interest', () => {
    const v = way(all(work(R)), 'instalments');
    expect([v.change, v.least?.change]).toEqual([{ instalments: 156 }, { instalments: 154 }]);
    expect([crR(7000000, 154).toFixed(4), crR(7000000, 153).toFixed(4)]).toEqual(['1.1012', '1.0987']);
    expect(v.least?.interestLess).toBeCloseTo(20833.33, 1);
    expect(v.least?.interestLess).toBeCloseTo(interestOver(2500000, 10, 0, 156) - interestOver(2500000, 10, 0, 154), 4);
    const at = (n: number) => misses(withChange(R, { instalments: n }));
    expect(at(156).every((id) => at(154).includes(id))).toBe(true);
  });
  // CONV2: 2026-27's current ratio holds it now (90 and 82 before CONV2, by the lowest DSCR): six instalments repaid in
  // the year, twelve due in the next. By hand at 119: 25 L ÷ 119 = 21,008.40 a month; interest (12 × 25 L − 21,008.40 ×
  // 15) × 10% ÷ 12 = 2,47,373.95, a loss of 92,373.95 (all depreciation, carried, TAX1); cash 4,40,000 + 68,493.15 −
  // 92,373.95 − 1,26,050.42 = 2,90,068.78; (9,49,315.07 + 2,90,068.78) ÷ (8,73,972.60 + 2,52,100.84) = 1.10062. At 118, 1.09761.
  it('with a moratorium of 6 months: 126 instalments, 132 months in all, 11 years; 119 beside, ₹72,917 less', () => {
    const x: ReportInput = { ...R, loan: { ...R.loan, moratoriumMonths: 6, tenureMonths: 66 } }, v = way(all(work(x)), 'instalments');
    expect([v.change, v.least?.change]).toEqual([{ instalments: 126 }, { instalments: 119 }]);
    expect([crR(7000000, 119, 65, 6).toFixed(5), crR(7000000, 118, 65, 6).toFixed(5)]).toEqual(['1.10062', '1.09761']);
    expect(check(withChange(x, { instalments: 119 }), 'currentRatio')).toBeCloseTo(crR(7000000, 119, 65, 6), 9);
    expect(check(withChange(x, { instalments: 118 }), 'currentRatio')).toBeCloseTo(crR(7000000, 118, 65, 6), 9);
    expect(misses(withChange(x, { instalments: 118 }))).toContain('currentRatio');
    // 25 L × 10% ÷ 12 × 7 ÷ 2 = 72,916.67; the holiday's interest is the same for both.
    expect(v.least?.interestLess).toBeCloseTo(72916.67, 1);
    expect(v.least?.interestLess).toBeCloseTo(interestOver(2500000, 10, 6, 126) - interestOver(2500000, 10, 6, 119), 4);
  });
  // TWIN2's walk: at 77 L a longer repayment works alone (84, or 76 beside), and the pair of some more sales with a longer
  // repayment said "₹77,00,000 (now ₹77,00,000), and 84 instalments": the repayment alone again. The pair now stops at a
  // repayment that needs no more sales. CONV2: 2026-27's current ratio holds the pair now (77,92,400 and 72 before CONV2,
  // by the lowest DSCR; the repayment alone 84, and no pair at 78 L): at 77 L 108 instalments work alone, so the pair stops
  // at 96. By hand at 96: 25 L ÷ 96 = 26,041.67 a month; interest (12 × 25 L − 26,041.67 × 66) × 10% ÷ 12 = 2,35,677.08;
  // PBT 35% × 78,46,300 − 22,95,000 − 2,35,677.08 = 2,15,527.92, PAT 1,48,283.21; debtors 6,44,901.37, stock 4,19,185.89;
  // the limit left free 5,00,000 − 75% × 6,44,901.37 = 16,323.97; cash 4,40,000 + 16,323.97 + 1,48,283.21 − 3,12,500 =
  // 2,92,107.18; 13,56,194.44 ÷ (5,00,000 + 4,19,185.89 + 3,12,500) = 1.10109. One tenth less, 78,38,600: 1.09949. From 86 L, 72 instalments work alone and there is no pair.
  it('some more sales with a longer repayment never repeats the repayment alone: 78,46,300 and 96 at 77 L, none at 86 L', () => {
    const x = { ...R, sales: 7700000 }, w77 = work(x), p = way(w77.keep, 'salesLonger');
    expect(p.change).toEqual({ sales: 7846300, instalments: 96 });
    expect(way(w77.change, 'instalments').change).toEqual({ instalments: 108 });
    expect([crR(7846300, 96).toFixed(5), crR(7838600, 96).toFixed(5)]).toEqual(['1.10109', '1.09949']);
    expect(check(withChange(x, p.change), 'currentRatio')).toBeCloseTo(crR(7846300, 96), 9);
    expect(check(withChange(x, { sales: 7838600, instalments: 96 }), 'currentRatio')).toBeCloseTo(crR(7838600, 96), 9);
    expect(misses(withChange(x, { sales: 7838600, instalments: 96 }))).toEqual(['currentRatio']);
    const w86 = work({ ...R, sales: 8600000 });
    expect([way(w86.keep, 'salesLonger'), way(w86.change, 'instalments').change]).toEqual([undefined, { instalments: 72 }]);
    expect(check({ ...R, sales: 8600000, loan: { ...R.loan, tenureMonths: 72 } }, 'currentRatio')).toBeCloseTo(crR(8600000, 72), 9);
  });
  it('a fewest that is already whole years has none beside it: 84 instalments at 65 L', () => {
    const v = way(all(work({ ...R, sales: 6500000 })), 'instalments');
    expect([v.change, v.least]).toEqual([{ instalments: 84 }, undefined]);
  });
});
