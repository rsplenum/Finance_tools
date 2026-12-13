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
  loan: { amount: 2400000, ratePct: 10, disbursed: '2026-10', moratoriumMonths: 6, instalments: 48, frequency: 'monthly', style: 'equal-principal' },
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
 * - Interest cover = (PBT + interest) ÷ interest. The DSCR (the common method) = (PAT + depreciation + 10,000 + the
 *   loan's interest) ÷ (principal + the loan's interest); the average by totals over the four years of instalments.
 * `use` by year (the last typed holds), `v` the variable cost %, `loan` the sanctioned loan. */
const handP = ({ units = 50000, price = 150, use = [60, 70, 80], v = 70, loan = 2400000 } = {}) => {
  const run = (k: number) => (units * use[Math.min(k, use.length - 1)] * price) / 100;
  const L = loan - 0.25 * (2650000 + Math.max((run(0) * 30) / 365, 300000)), p = L / 48, f = 1 + (0.025 * L) / 2600000;
  const books = [90000, 347250, 298087.5, 256006.875, 219975.09375].map((d) => d * f);
  const taxDep = [180000, 334500, 287175, 246663.75, 211972.6875].map((d) => d * (f - 0.25));
  const tl = [0.025 * L, ...[66, 210, 354, 498].map((s) => ((12 * L - s * p) * 0.1) / 12)];
  let carried = 0, available = 0, service = 0;
  const dscr: number[] = [], ic: number[] = [];
  for (let k = 0; k < 5; k++) {
    // CONV3 (D-POL-72): the limit moves with the use, as the gap it funds does, against the first year's; its interest with it.
    const sales = k ? run(k) : (run(0) * 3) / 12, fixed = k ? 1200000 * 1.05 ** k : 300000, wc = k ? (33000 * use[Math.min(k, use.length - 1)]) / use[0] : 8250;
    const pbt = sales * (1 - v / 100) - fixed - books[k] - 10000 - tl[k] - wc, profit = pbt + books[k] - taxDep[k];
    const set = Math.min(carried, Math.max(0, profit));
    carried += Math.max(0, -profit) - set;
    const a = pbt - 0.312 * Math.max(0, profit - set) + books[k] + 10000 + tl[k], s = (k ? 12 * p : 0) + tl[k];
    ic.push((pbt + tl[k] + wc) / (tl[k] + wc));
    dscr.push(a / s);
    if (k) { available += a; service += s; }
  }
  return { L, dscr, ic, average: available / service };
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
    // 1,07,249, so the lowest is now 2026-27's, by hand: the promoters' 8,75,342.47, the loan 25,00,000 and the limit
    // 5,00,000, the loss −72,083.33 with 4,40,000 of depreciation and preliminary back, less 33,00,000 of assets and
    // preliminary, 5,75,342.47 of debtors (stock and creditors cancel) and 5,00,000 of principal: −1,32,083.33.
    expect([w.cash?.fy, Math.round(w.cash?.need as number)]).toEqual(['2026-27', 132083]);
  });

  it('keeps the loan with more sales: ₹82,11,000 in 2026-27, a plant selling ₹1,41,43,206 at full use', () => {
    const s = way(w.keep, 'sales');
    expect([s.change.sales, s.ask]).toEqual([8211000, { id: 'plantSales', need: 14143206 }]);
    // D-UX-250 by hand: 12,11,000 × 35% more profit, PBT 3,51,766.67, tax 1,09,751.20: 9,09,098.80 ÷ 7,27,083.33.
    expect(dscrR(8211000, 65)).toBeCloseTo(909098.8 / 727083.33, 6);
    expect(check(withChange(R, s.change), 'dscrLowest')).toBeCloseTo(dscrR(8211000, 65), 6);
    expect(dscrR(8204000, 65)).toBeLessThan(1.25); // +17.2%, one tenth less
    expect((8211000 * 1.1 ** 4) / 0.85).toBeCloseTo(14143206, 0); // the busiest year, 2030-31, at 85%
  });

  it('or some more sales with a longer repayment: ₹76,37,000 and 84 instalments', () => {
    const s = way(w.keep, 'salesLonger'), x = withChange(R, s.change);
    expect([s.change.sales, s.change.instalments, s.ask]).toEqual([7637000, 84, { id: 'plantSales', need: 15916955 }]);
    // By hand: 25,00,000 ÷ 84 a month; interest (12 × 25,00,000 − 29,761.90 × 66) × 10% ÷ 12 = 2,33,630.95, with the
    // limit's 2,88,630.95; EBIT 35% × 76,37,000 − 18,00,000 − 4,40,000 = 4,32,950 (76,30,000: 4,30,500).
    expect(check(x, 'interestCover')).toBeCloseTo(432950 / 288630.95, 6);
    expect((432950 / 288630.95).toFixed(5)).toBe('1.50001');
    expect((430500 / 288630.95).toFixed(4)).toBe('1.4915');
    // DSCR: PBT 1,44,319.05, PAT 99,291.51; (99,291.51 + 4,40,000 + 2,33,630.95) ÷ (3,57,142.86 + 2,33,630.95).
    expect(check(x, 'dscrLowest')).toBeCloseTo((144319.05 * 0.688 + 440000 + 233630.95) / (357142.86 + 233630.95), 5);
    expect((7637000 * 1.1 ** 6) / 0.85).toBeCloseTo(15916955, 0); // seven years now, the busiest 2032-33
  });

  it('or variable costs of 58.9%: by hand 1.2533, and 1.2467 at 59.0%', () => {
    const v = way(w.keep, 'variable');
    expect(v.change).toEqual({ variablePct: 58.9 });
    expect(dscrR(7000000, 58.9).toFixed(4)).toBe('1.2533');
    expect(dscrR(7000000, 59).toFixed(4)).toBe('1.2467');
    expect(check(withChange(R, v.change), 'dscrLowest')).toBeCloseTo(dscrR(7000000, 58.9), 6);
  });

  it('changes the loan by fix.ts: ₹9,35,000 over the typed 5 years, or ₹10,03,000 over 3', () => {
    expect(w.change.map((c) => [c.id, c.change.amount, c.change.instalments])).toEqual([['fix', 935000, undefined], ['fix', 1003000, 36]]);
    expect(w.change.map((c) => c.promotersMore)).toEqual([1565000, 1497000]);
  });

  it('sets aside, each with what stays short, the ways that do not reach', () => {
    expect(w.not.map((n) => n.id)).toEqual(['growth', 'cash', 'moratorium', 'instalments', 'wc']);
    expect(way(w.not, 'cash').still).toEqual(['dscrAverage', 'dscrLowest', 'interestCover']);
    expect(way(w.not, 'moratorium').still).toEqual(['interestCover', 'facr']);
  });

  it('every way it keeps or changes meets every level missed, and loses none met', () => {
    for (const v of [...w.keep, ...w.change]) expect(misses(withChange(R, v.change))).toEqual([]);
  });
});

describe('Make it work on case P at ₹150 a unit (D-UX-249: the price and the plant, by hand)', () => {
  const w = work(P);
  it('says more use cannot reach, then a price of ₹179.86 at 85% use', () => {
    // D-POL-47: at 85% in every year interest cover now meets, 1.6542 in 2027-28 by hand (its part year shown, 1.5850),
    // the interest before the first sale in the assets; only the DSCRs stay short, the average 0.93795 and 2030-31 0.82693 (0.98877 and 0.86598 before CONV1).
    // It was ['dscrAverage', 'dscrLowest', 'interestCover'] while the part year was judged.
    expect(w.useCannot?.still).toEqual(['dscrAverage', 'dscrLowest']);
    const most = handP({ use: [85, 85, 85] });
    expect([most.ic[1].toFixed(4), most.ic[0].toFixed(4), most.average.toFixed(5), most.dscr[4].toFixed(5)]).toEqual(['1.6542', '1.5850', '0.93795', '0.82693']);
    expect(check({ ...P, utilisationPct: [85, 85, 85] }, 'interestCover')).toBeCloseTo(most.ic[1], 9);
    expect(check({ ...P, utilisationPct: [85, 85, 85] }, 'dscrAverage')).toBeCloseTo(most.average, 9);
    expect(check({ ...P, utilisationPct: [85, 85, 85] }, 'dscrLowest')).toBeCloseTo(most.dscr[4], 9);
    // FIX1: the use it would need passes 100% of the plant, so none is named; nor does any way's change.
    expect(w.useCannot?.needed).toBeUndefined();
    for (const k of [...w.keep, ...w.change, ...w.not]) for (const u of k.change.utilisationPct ?? []) expect(u).toBeLessThanOrEqual(100);
    // The price is now held by the average DSCR, no longer by the part year's interest cover (₹178.70 before D-POL-47; ₹177.56 before CONV1).
    const p = way(w.keep, 'price'), at = (price: number) => handP({ use: [85, 85, 85], price }).average;
    expect(p.change).toEqual({ utilisationPct: [85, 85, 85], price: 179.86 });
    expect([at(179.86).toFixed(5), at(179.85).toFixed(5)]).toEqual(['1.50009', '1.49990']);
    expect(check(withChange(P, p.change), 'dscrAverage')).toBeCloseTo(at(179.86), 9);
    expect(check({ ...P, utilisationPct: [85, 85, 85], price: 179.85 }, 'dscrAverage')).toBeCloseTo(at(179.85), 9);
  });

  it('or a plant of 59,952 units a year at 85% use, its cost asked', () => {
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
    // loan way's ₹14,08,356, −0.46114 (−0.26724, and −0.48341 at ₹14,21,353, with the limit held as asked).
    expect(1575000 - 1260000 - 347250 - 10000).toBe(-42250);
    const typed = handP(), less = handP({ loan: 1408356 });
    expect([typed.ic[1].toFixed(5), less.ic[1].toFixed(5)]).toEqual(['-0.25925', '-0.46114']);
    expect(check(P, 'interestCover')).toBeCloseTo(typed.ic[1], 9);
    expect(way(w.not, 'loan').change).toEqual({ amount: 1408356 });
    expect(check(withChange(P, way(w.not, 'loan').change), 'interestCover')).toBeCloseTo(less.ic[1], 9);
    expect(partFirst(P)).toEqual({ fy: '2026-27', months: 3, value: expect.closeTo(typed.ic[0], 9) });
    expect(typed.ic[0].toFixed(5)).toBe('-1.29463');
    // Lower variable costs keep the loan: 59.7% (59.9% before CONV3's growing limit, 49.1% before D-POL-47, 60.5% before
    // CONV1), held by the average DSCR, 1.50528 by hand and 1.49738 at 59.8%. 2026-27's loss is set off in 2027-28. The way
    // meets every level though the part year's cover, shown, reads 1.05216.
    const v = way(w.keep, 'variable'), at = (pct: number) => handP({ v: pct });
    expect(v.change).toEqual({ variablePct: 59.7 });
    expect([at(59.7).average.toFixed(5), at(59.8).average.toFixed(5)]).toEqual(['1.50528', '1.49738']);
    expect(check(withChange(P, v.change), 'dscrAverage')).toBeCloseTo(at(59.7).average, 9);
    expect(check({ ...P, variablePct: 59.8 }, 'dscrAverage')).toBeCloseTo(at(59.8).average, 9);
    expect(misses(withChange(P, v.change))).toEqual([]);
    expect(partFirst(withChange(P, v.change))).toEqual({ fy: '2026-27', months: 3, value: expect.closeTo(at(59.7).ic[0], 9) });
    expect(at(59.7).ic[0].toFixed(5)).toBe('1.05216');
  });
});

describe('Make it work on the fill case (D-UX-251: what the line must do)', () => {
  const w = work(FILL);
  it('offers the first year\'s use, the price, the plant, variable costs, then the loan', () => {
    expect(w.keep.map((k) => [k.id, k.change])).toEqual([
      ['use1', { utilisationPct: [65.7, 70, 85] }], ['price', { price: 29.86 }], ['capacity', { capacity: 597090 }], ['variable', { variablePct: 58.2 }],
    ]);
    expect(w.change.map((c) => [c.change.amount, c.change.instalments])).toEqual([[614000, undefined], [724000, 24]]);
  });

  it('each is the least on its grid: one step less misses again', () => {
    for (const v of [...w.keep, ...w.change]) expect(misses(withChange(FILL, v.change))).toEqual([]);
    for (const c of [{ utilisationPct: [65.6, 70, 85] }, { price: 29.85 }, { capacity: 597089 }, { variablePct: 58.3 }]) expect(misses(withChange(FILL, c)).length).toBeGreaterThan(0);
  });
});

describe('the promoters\' money kept in the business, and an expansion\'s loans today (OR11d)', () => {
  it('cash at the start adds to the capital, the cash and the net worth in every year, never to the project or its DSCR', () => {
    const a = projectReport(R) as Report, b = projectReport({ ...R, cashAtStart: 176000 }) as Report;
    expect([b.projectCost, b.finance.total, b.finance.kept]).toEqual([a.projectCost, a.finance.total, 176000]);
    b.years.forEach((y, i) => {
      expect(y.cash - a.years[i].cash).toBeCloseTo(176000, 6);
      expect(y.netWorth - a.years[i].netWorth).toBeCloseTo(176000, 6);
      expect(y.liabilities).toBeCloseTo(y.assets, 6);
      expect(y.dscr).toBe(a.years[i].dscr);
    });
    expect(misses({ ...R, cashAtStart: 176000 })).not.toContain('currentRatio');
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
    expect((projectReport({ ...line, running: [{ ...RUNNING, ratePct: undefined }] }) as { needs: string[] }).needs).toEqual(['Loan already running 1: interest rate (% a year)']);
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
// saves. Case R at 70 L (60 instalments, no holiday): the fewest that meet what a longer repayment can are 127 (10 years
// 7 months); 128 to 131 are not whole years, 132 is 11 and misses no more. Equal principal, the interest over the loan is
// 25 L × 10% ÷ 12 × (n + 1) ÷ 2, so 132 against 127 costs 25 L × 10% ÷ 12 × 5 ÷ 2 = 52,083.33; the loop above says the same.
describe('the longer repayment by whole years, the fewest beside it (D-POL-24)', () => {
  const all = (w: Work) => [...w.keep, ...w.change, ...w.not];
  it('case R at 70 L: 132 instalments, 11 years; 127 beside, ₹52,083 less interest', () => {
    const v = way(all(work(R)), 'instalments');
    expect([v.change, v.least?.change]).toEqual([{ instalments: 132 }, { instalments: 127 }]);
    expect(v.least?.interestLess).toBeCloseTo(52083.33, 1);
    expect(v.least?.interestLess).toBeCloseTo(interestOver(2500000, 10, 0, 132) - interestOver(2500000, 10, 0, 127), 4);
    const at = (n: number) => misses(withChange(R, { instalments: n }));
    expect(at(132).every((id) => at(127).includes(id))).toBe(true);
  });
  // The holiday's first year loses 91,528, all depreciation, carried into 2027-28 (TAX1), which then meets its level from
  // 82 instalments (87 before TAX1): 81 still misses the lowest year.
  it('with a holiday of 6 months: 90 instalments, 96 months in all, 8 years; 82 beside, ₹83,333 less', () => {
    const x: ReportInput = { ...R, loan: { ...R.loan, moratoriumMonths: 6 } }, v = way(all(work(x)), 'instalments');
    expect([v.change, v.least?.change]).toEqual([{ instalments: 90 }, { instalments: 82 }]);
    expect(misses(withChange(x, { instalments: 81 }))).toContain('dscrLowest');
    // 25 L × 10% ÷ 12 × 8 ÷ 2 = 83,333.33; the holiday's interest is the same for both.
    expect(v.least?.interestLess).toBeCloseTo(83333.33, 1);
    expect(v.least?.interestLess).toBeCloseTo(interestOver(2500000, 10, 6, 90) - interestOver(2500000, 10, 6, 82), 4);
  });
  // TWIN2's walk: at 77 L a longer repayment works alone (84, or 76 beside), and the pair of some more sales with a longer
  // repayment said "₹77,00,000 (now ₹77,00,000), and 84 instalments": the repayment alone again. The pair now stops at a
  // repayment that needs no more sales. By hand at 72 instalments: 25 L ÷ 72 = 34,722.22 a month; the first year's interest
  // (12 × 25 L − 34,722.22 × 66) × 10% ÷ 12 = 2,30,902.78, with the limit's 55,000; EBIT 35% × 77,92,400 − 18 L − 4.4 L =
  // 4,87,340, PAT (4,87,340 − 2,85,902.78) × 68.8% = 1,38,588.81; DSCR (1,38,588.81 + 4.4 L + 2,30,902.78) ÷
  // (4,16,666.67 + 2,30,902.78) = 1.25005. One tenth less, 77,84,700: EBIT 4,84,645, PAT 1,36,734.65, DSCR 1.24718.
  it('some more sales with a longer repayment never repeats the repayment alone: 77,92,400 and 72 at 77 L, none at 78 L', () => {
    const x = { ...R, sales: 7700000 }, w77 = work(x), p = way(w77.keep, 'salesLonger');
    expect(p.change).toEqual({ sales: 7792400, instalments: 72 });
    expect(way(w77.change, 'instalments').change).toEqual({ instalments: 84 });
    const d = (pat: number) => (pat + 440000 + 230902.78) / (416666.67 + 230902.78);
    expect(d((487340 - 285902.78) * 0.688).toFixed(5)).toBe('1.25005');
    expect(d((484645 - 285902.78) * 0.688).toFixed(5)).toBe('1.24718');
    expect(check(withChange(x, p.change), 'dscrLowest')).toBeCloseTo(d((487340 - 285902.78) * 0.688), 5);
    expect(check(withChange(x, { sales: 7784700, instalments: 72 }), 'dscrLowest')).toBeCloseTo(d((484645 - 285902.78) * 0.688), 5);
    const w78 = work({ ...R, sales: 7800000 });
    expect([way(w78.keep, 'salesLonger'), way(w78.change, 'instalments').change]).toEqual([undefined, { instalments: 72 }]);
  });
  it('a fewest that is already whole years has none beside it: 84 instalments at 65 L', () => {
    const v = way(all(work({ ...R, sales: 6500000 })), 'instalments');
    expect([v.change, v.least]).toEqual([{ instalments: 84 }, undefined]);
  });
});
