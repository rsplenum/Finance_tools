/**
 * Make it viable (engine/viable.ts, D-UX-50, D-UX-52) on fictional case R (tests/report.test.ts, worked by hand there),
 * with its sales cut to 70 lakh so it misses, and on case P (drivers, PMEGP) with its price cut to ₹150. The levels are
 * a fresh loan's (engine/data/ratios.json, D-UX-51).
 *
 * Case R at 70 lakh, year 1 (2026-27), by hand. Profit before tax 0.35 × 70,00,000 − 18,00,000 − 4,20,000 − 20,000 −
 * 2,27,083.33 − 55,000 = −72,083.33, no tax. Cash available −72,083.33 + 4,40,000 + 2,27,083.33 = 5,95,000; service
 * 7,27,083.33; DSCR 0.8183. Interest cover (−72,083.33 + 2,82,083.33) ÷ 2,82,083.33 = 0.7445. Stock and creditors
 * 3,73,972.60, debtors 5,75,342.47, the margin 75,342.47, the promoters 8,75,342.47; cash 46,17,231.74 − 47,49,315.07 =
 * −1,32,083.33; current ratio 8,17,231.74 ÷ (8,73,972.60 + the 5,00,000 of the term loan due within a year, CONV2) =
 * 8,17,231.74 ÷ 13,73,972.60 = 0.5948.
 *
 * Sales: a lowest-year DSCR of 1.25 needs 9,08,854.17 available, profit after tax 2,41,770.83, before tax (31.2%)
 * 3,51,411.09, so 0.35 S = 28,73,494.43: S = 82,09,984.08 (interest cover's 1.50 needs only 76,08,928.57). The current
 * ratio needs more (CONV2): with k = 30/365, stock and creditors 0.65 k S, debtors k S, and cash −60,000 + the profit
 * after tax (the promoters' margin moves with the stock and debtors, so cash moves only with the profit), 1.65 k S − 60,000
 * + 0.688 (0.35 S − 25,22,083.33) ≥ 1.10 × (10,00,000 + 0.65 k S): 0.317649 S ≥ 28,95,193.33, S = 91,14,432.79. On the
 * 0.1% steps: 70,00,000 × 1.303 = 91,21,000 (1.302 gives 91,14,000, short); from 1.2 crore, × 0.760 = 91,20,000 (0.759
 * gives 91,08,000, short).
 * A smaller term loan L: year 1's interest (12 L − L/60 × 66) × 10/1200 = 0.0908333 L; interest cover 2,10,000 ÷ (55,000 +
 * 0.0908333 L) ≥ 1.50 when L ≤ 9,35,779.82.
 * A smaller limit W: the margin 5,75,342.47 − W; cash −77,083.33 − 0.11 W; current ratio (8,72,231.74 − 0.11 W) ÷ (W +
 * 8,73,972.60) is 0.998 at W = 0, so no limit meets 1.10 (it met at W ≤ 3,80,877.59 before the term loan due within a
 * year counted, CONV2).
 */
import { describe, it, expect } from 'vitest';
import { projectReport, type Report, type ReportInput } from '../engine/report';
import { collateralNeeded, diagnose, judgedYears } from '../engine/ratios';
import { readFileSync } from 'node:fs';
import { inputsOf } from '../engine/prove/world';
import type { Kept } from '../engine/prove/report';
import { makeWork, type Work } from '../engine/work';
import { makeViable, type Viability } from '../engine/viable';
import { makePlan, type Plan } from '../engine/plan';
import { CASE_R } from './report.test';

export const P: ReportInput = {
  taxBy: 'firm', cost: { land: 200000, building: 600000, machinery: 2000000, preliminary: 50000 },
  loan: { amount: 2400000, ratePct: 10, disbursed: '2026-10', moratoriumMonths: 6, tenureMonths: 54, frequency: 'monthly', style: 'equal-principal' },
  capacity: 50000, price: 150, utilisationPct: [60, 70, 80], priceGrowthPct: 0, monthsToStart: 3, variablePct: 70, fixedCosts: 1200000, fixedGrowthPct: 5,
  days: { stock: 30, debtors: 30, creditors: 30 }, wcLimit: 300000, wcRatePct: 11, scheme: { id: 'pmegp', category: 'general', area: 'rural', activity: 'manufacturing' },
};
const misses = (x: ReportInput) => diagnose(projectReport(x) as Report, x).misses;
const weak = { ...CASE_R, sales: 7000000 };

describe('case R at 70 lakh: the diagnosis', () => {
  const v = makeViable(weak) as Viability, d = v.diagnosis;
  it('each ratio in its worst year, against a fresh loan\'s level', () => {
    expect(d.checks.map((c) => [c.id, c.worst?.toFixed(4), c.fy, c.meets])).toEqual([
      ['currentRatio', '0.6446', '2026-27', false], ['tolTnw', expect.any(String), '2026-27', true], ['debtEquity', expect.any(String), '2026-27', true],
      ['dscrAverage', expect.any(String), undefined, false], ['dscrLowest', '0.8183', '2026-27', false], ['interestCover', '0.7445', '2026-27', false],
      ['facr', '1.3900', '2026-27', true], ['securityCover', '1.4917', '2026-27', true],
    ]);
    // By hand, no collateral typed: net block 27,80,000 (1.39 × the 20,00,000 left), stock 45,50,000 × 30/365 = 3,73,972.60 and
    // debtors 70,00,000 × 30/365 = 5,75,342.47 secure 20,00,000 + 5,00,000: 37,29,315.07 ÷ 25,00,000 = 1.4917, on the own assets.
    expect([d.checks.find((c) => c.id === 'securityCover')?.own, collateralNeeded(projectReport(weak) as Report, weak)]).toEqual([true, 0]);
    expect([v.meets, d.misses, d.term]).toEqual([false, ['currentRatio', 'dscrAverage', 'dscrLowest', 'interestCover'], { months: 60, longest: 180 }]);
  });
});

// The shortfall in rupees in each missed ratio's worst year (MV2b), by hand from the year-1 figures above: the lowest DSCR
// needs 1.25 × 7,27,083.33 = 9,08,854.17 available, 3,13,854.17 more; interest cover 1.50 × 2,82,083.33 = 4,23,125 of
// profit before interest and tax against 2,10,000, 2,13,125 more; the current ratio 1.10 × 13,73,972.60 = 15,11,369.86 of
// current assets. The promoters' margin is 25% of the requirement, 5,75,342.47 (D-POL-86): 1,43,835.62, 68,493.15 more
// than the 75,342.47 the limit leaves, and it stands as cash: 8,17,231.74 + 68,493.15 = 8,85,724.88, 6,25,644.98 short.
// With a 20 lakh limit and collateral of 3 lakh: the same margin, the promoters 9,43,835.62; working-capital interest 2,20,000,
// profit before tax 24,50,000 − 18,00,000 − 4,20,000 − 20,000 − 2,27,083.33 − 2,20,000 = −2,37,083.33, net worth
// 7,06,752.28, tangible 6,26,752.28 (80,000 of the preliminary not yet written off). TOL 20,00,000 + 20,00,000 +
// 3,73,972.60 = 43,73,972.60, so TOL/TNW 6.9788; at 5 it needs a tangible net worth of 8,74,794.52, 2,48,042.24 more. Security 27,80,000 + 3,73,972.60 + 5,75,342.47 + 2,70,000 (90% of 3 lakh) = 39,99,315.07
// against 1.20 × 40,00,000 = 48,00,000: 8,00,684.93 more.
describe('case R at 70 lakh: the shortfall in rupees in the worst year', () => {
  const short = (x: ReportInput) => Object.fromEntries(diagnose(projectReport(x) as Report, x).checks.filter((c) => c.meets === false).map((c) => [c.id, [c.short?.amount.toFixed(2), c.short?.of]]));
  it('the cash for the loan, the profit and the current assets', () => {
    expect(short(weak)).toEqual({
      currentRatio: ['625644.98', 'currentAssets'], dscrAverage: [expect.any(String), 'cash'], dscrLowest: ['313854.17', 'cash'], interestCover: ['213125.00', 'profit'],
    });
  });
  it('the average DSCR\'s over the loan: with that much more cash in total it reads 1.50 exactly', () => {
    const r = projectReport(weak) as Report, t = r.plan.statement.total as NonNullable<Report['plan']['statement']['total']>;
    const k = diagnose(r, weak).checks.find((c) => c.id === 'dscrAverage');
    expect(((t.available + (k?.short?.amount as number)) / t.service).toFixed(10)).toBe('1.5000000000');
  });
  it('the net worth and the security, with a 20 lakh limit and collateral of 3 lakh', () => {
    const s = short({ ...weak, wcLimit: 2000000, collateral: 300000 });
    expect([s.tolTnw, s.securityCover]).toEqual([['248042.24', 'netWorth'], ['800684.93', 'security']]);
  });
});

describe('case R at 70 lakh: each change alone, against every ratio', () => {
  const v = makeViable(weak) as Viability;
  it('sales 30.3% higher: 91,21,000, the hand threshold of 91,14,432.79 (the current ratio) rounded up to the 0.1% step', () => {
    expect([v.sales?.tenths, v.sales?.needed.toFixed(2), v.sales?.still]).toEqual([303, '9121000.00', []]);
    expect([misses({ ...weak, sales: 9114433 }), misses({ ...weak, sales: 9114432 })]).toEqual([[], ['currentRatio']]);
  });
  it('the same threshold from above: as typed, sales can fall 24.0%', () => {
    const s = makeViable(CASE_R) as Viability;
    expect([s.meets, s.sales?.tenths, s.sales?.needed.toFixed(2), s.loan, s.instalments]).toEqual([true, -240, '9120000.00', undefined, undefined]);
  });
  it('a term loan of at most 9,35,779, interest cover the last to meet', () => {
    expect([v.loan?.largest, v.loan?.more, v.loan?.still]).toEqual([935779, 2500000 - 935779, []]);
    expect(misses({ ...weak, loan: { ...weak.loan, amount: 935780 } })).toEqual(['interestCover']);
  });
  it('no smaller limit meets the current ratio: at nil it reads 0.998 (the header)', () => {
    expect([v.wc, v.wcNone]).toEqual([undefined, 'A smaller working-capital limit alone does not meet any missed benchmark.']);
    expect(misses({ ...weak, wcLimit: 0 })).toContain('currentRatio');
  });
  it('the lender\'s: the fewest months of moratorium or instalments, within 180 months; what they break is named', () => {
    const m = v.moratorium as NonNullable<Viability['moratorium']>, n = v.instalments as NonNullable<Viability['instalments']>;
    const at = (mo: number, ins: number) => misses({ ...weak, loan: { ...weak.loan, moratoriumMonths: mo, tenureMonths: mo + ins } });
    expect([m.fixes, m.still]).toEqual([['currentRatio', 'dscrAverage', 'dscrLowest'], ['interestCover', 'facr']]);
    expect(at(m.needed, 60)).toEqual(m.still);
    expect(at(m.needed - 1, 60).length).toBeGreaterThan(m.still.length);
    expect(at(0, n.needed)).toEqual(n.still);
    expect(at(0, n.needed - 1).length).toBeGreaterThan(n.still.length);
    expect([m.needed + 60, n.needed]).toEqual([expect.any(Number), expect.any(Number)]);
    expect(m.needed + 60 <= 180 && n.needed <= 180).toBe(true);
  });
  it('no longer loan past 180 months', () => {
    const w = makeViable({ ...weak, loan: { ...weak.loan, moratoriumMonths: 12, tenureMonths: 180 } }) as Viability;
    expect([w.moratoriumNone, w.instalmentsNone]).toEqual(['The loan already runs 180 months: none longer within 180.', 'The loan already runs 180 months: none longer within 180.']);
  });
});

// Case R with a limit of 20 lakh: no margin money; year 1 secures 20,00,000 + 20,00,000 with net fixed assets 27,80,000,
// stock 6,41,095.89 and debtors 9,86,301.37, 44,07,397.26. A cover of 1.20 needs 48,00,000: a realisable sale value of
// 3,92,602.74, a market value of 4,36,225.27 (÷ 0.90), 4,36,226 to the rupee; year 2 secures 35,00,000 with 42,07,136.99,
// already 1.20.
describe('the room as typed: how far the costs can rise and the interest rate climb (Rahul\'s review of NEW2, point 4)', () => {
  // Case R, year 1 by hand (the header): with the costs × f, profit before tax 1,20,00,000 − f (78,00,000 + 18,00,000) −
  // 7,22,083.33 must reach the 3,51,411.09 a DSCR of 1.25 needs: f ≤ 1,09,26,505.58 ÷ 96,00,000 = 1.138177. The current
  // ratio binds first (CONV2): with x = f − 1 the stock and creditors rise 6,41,095.89 x and cash falls by the profit after
  // tax, 0.688 × 96,00,000 x: 27,21,803.93 + 6,41,095.89 x − 66,04,800 x ≥ 1.10 × (16,41,095.89 + 6,41,095.89 x), x ≤
  // 9,16,598.45 ÷ 66,68,909.59 = 0.137445, so 13.7%.
  it('case R: costs can rise 13.7% together, 13.8% misses the current ratio', () => {
    const c = (makeViable(CASE_R) as Viability).costs;
    expect([c?.tenths, c?.capped, c?.variable.most.toFixed(2), c?.fixed.most.toFixed(2)]).toEqual([137, false, '73.91', '2046600.00']);
    const at = (t: number) => ({ ...CASE_R, variablePct: 65 * (1 + t / 1000), fixedCosts: 1800000 * (1 + t / 1000) });
    expect([misses(at(137)), misses(at(138))]).toEqual([[], ['currentRatio']]);
  });
  // Case R at 1 crore (90 lakh now misses the current ratio, short of 91,14,432.79), year 1, the rates up Δ points:
  // term-loan interest 22,708.33 (10 + Δ), the limit's 5,000 (11 + Δ); profit before tax 9,77,916.67 − 27,708.33 Δ. The
  // lowest DSCR: cash available 13,39,890 + 3,645 Δ against 1.25 × service 9,08,854.17 + 28,385.42 Δ, Δ ≤ 17.42; interest
  // cover 12,60,000 ≥ 1.50 × (2,82,083.33 + 27,708.33 Δ), Δ ≤ 20.13; the current ratio binds first: current assets
  // 5,34,246.58 + 8,21,917.81 + cash 6,12,806.67 = 19,68,971.06 − 0.688 × 27,708.33 Δ ≥ 1.10 × 15,34,246.58, Δ ≤ 2,81,299.82 ÷
  // 19,063.33 = 14.756, so 14.7 points. Its costs × f: the DSCR allows f ≤ 89,26,505.58 ÷ 83,00,000 = 1.0755; the current
  // ratio 19,68,971.06 + 5,34,246.58 x − 57,10,400 x ≥ 1.10 × (15,34,246.58 + 5,34,246.58 x), x ≤ 0.048804, so 4.8%.
  it('case R at 1 crore: the rate can climb 14.7 points, 14.8 misses the current ratio; at 1.2 crore, 30 points or more', () => {
    const x = { ...CASE_R, sales: 10000000 }, r = (makeViable(x) as Viability).rate;
    expect([r?.tenths, r?.capped, r?.term.most.toFixed(1), r?.wc?.most.toFixed(1)]).toEqual([147, false, '24.7', '25.7']);
    const at = (t: number) => ({ ...x, loan: { ...x.loan, ratePct: 10 + t / 10 }, wcRatePct: 11 + t / 10 });
    expect([misses(at(147)), misses(at(148))]).toEqual([[], ['currentRatio']]);
    expect((makeViable(x) as Viability).costs?.tenths).toBe(48);
    expect([(makeViable(CASE_R) as Viability).rate?.tenths, (makeViable(CASE_R) as Viability).rate?.capped]).toEqual([300, true]);
  });
  it('a case that misses gets no room, only the changes', () => {
    const v = makeViable(weak) as Viability;
    expect([v.costs, v.rate]).toEqual([undefined, undefined]);
  });
});

describe('the collateral and the security cover', () => {
  const big = { ...CASE_R, wcLimit: 2000000 };
  it('until typed: no security cover, and the market value it needs', () => {
    const v = makeViable(big) as Viability;
    expect([v.diagnosis.checks.find((c) => c.id === 'securityCover')?.meets, v.collateral]).toEqual([undefined, { needed: 436226 }]);
  });
  it('typed: its realisable and distress sale values, and the cover read in its worst year', () => {
    const r = projectReport({ ...big, collateral: 436226 }) as Report;
    expect([r.collateral?.rsv.toFixed(2), r.collateral?.dsv.toFixed(2), r.years[0].securityCover?.toFixed(6)]).toEqual(['392603.40', '348980.80', '1.200000']);
    expect(misses({ ...big, collateral: 436226 })).toEqual([]);
    expect(misses({ ...big, collateral: 436225 })).toEqual(['securityCover']);
    const v = makeViable({ ...big, collateral: 300000 }) as Viability;
    expect([v.meets, v.collateral]).toEqual([false, { now: 300000, needed: 436226 }]);
  });
});

describe('case P at ₹150 a unit: the drivers and PMEGP', () => {
  const v = makeViable(P) as Viability, s = v.sales as NonNullable<Viability['sales']>;
  it('the price that meets, and the use of the capacity beyond full', () => {
    expect(v.meets).toBe(false);
    expect([misses({ ...P, price: s.price?.needed }), misses({ ...P, price: 150 * (1 + (s.tenths - 1) / 1000) }).length > 0]).toEqual([[], true]);
    expect((s.use?.needed ?? []).map((x, k) => x / (s.use?.now[k] as number))).toEqual((s.use?.now ?? []).map(() => expect.closeTo(1 + s.tenths / 1000, 12)));
    expect([s.use?.overFull, s.use?.overMost]).toEqual([true, true]);
  });
  it('a smaller loan stays above the margin money set off against it', () => {
    const l = v.loan as NonNullable<Viability['loan']>, r = projectReport(P) as Report;
    expect(l.largest).toBeGreaterThan(r.scheme?.subsidy as number);
    expect(misses({ ...P, loan: { ...P.loan, amount: l.largest } })).toEqual(l.still);
    expect(misses({ ...P, loan: { ...P.loan, amount: l.largest + 1 } }).length).toBeGreaterThan(l.still.length);
  });
});

it('needs pass through: nothing is guessed', () => {
  expect(makeViable({ ...CASE_R, variablePct: undefined })).toEqual({ needs: ['Materials and other variable costs, as a share of sales (%), 0 or more'] });
  expect(makeViable({ ...CASE_R, collateral: -1 })).toEqual({ needs: ['The collateral\'s market value: a figure of 0 or more'] });
});

// Changed benchmarks (BEN1, D-UX-101), case R at 70 lakh, by hand from the workings above. The lowest DSCR 0.8183
// (5,95,000 ÷ 7,27,083.33) meets a benchmark of 0.80; at 0.85 it misses by 0.85 × 7,27,083.33 − 5,95,000 = 23,020.83.
// The current ratio 0.5948 meets 0.55. With the 20 lakh limit, year 1's cover 44,07,397.26 ÷ 40,00,000 = 1.1018 meets 1.10
// on the project's own assets, and every later year is above 1.20 already; at 1.15 year 1 needs 46,00,000 − 44,07,397.26 =
// 1,92,602.74 of realisable value, a market value of 2,14,003.04, 2,14,004 to the rupee (year 2: 40,25,000 < 42,07,136.99).
describe('changed benchmarks on the project report (BEN1)', () => {
  const at = (x: ReportInput, lv: Parameters<typeof diagnose>[3]) => diagnose(projectReport(x) as Report, x, 'fresh', lv);
  it('a looser lowest DSCR and current ratio flip their misses, each saying its default', () => {
    const d = at(weak, { dscrLowest: 0.8, currentRatio: 0.55 }), k = (id: string) => d.checks.find((c) => c.id === id);
    expect([k('dscrLowest')?.meets, k('dscrLowest')?.level, k('dscrLowest')?.byDefault, k('currentRatio')?.meets, k('currentRatio')?.byDefault]).toEqual([true, 0.8, 1.25, true, 1.1]);
    expect(d.misses).toEqual(misses(weak).filter((id) => id !== 'dscrLowest' && id !== 'currentRatio'));
    expect(k('interestCover')?.byDefault).toBeUndefined();
  });
  it('a stricter one is short by its own figure', () => {
    expect(at(weak, { dscrLowest: 0.85 }).checks.find((c) => c.id === 'dscrLowest')?.short?.amount.toFixed(2)).toBe('23020.83');
  });
  it('a blank, nil or wrong figure leaves the default', () => {
    expect(at(weak, { dscrLowest: 0, currentRatio: NaN }).misses).toEqual(misses(weak));
  });
  it('the security cover at 1.10 meets on the project\'s own assets; at 1.15 it needs ₹2,14,004, in the plan too', () => {
    const big = { ...CASE_R, wcLimit: 2000000 }, r = projectReport(big) as Report;
    const sc = at(big, { securityCover: 1.1 }).checks.find((c) => c.id === 'securityCover');
    expect([sc?.meets, sc?.own, sc?.worst?.toFixed(4), collateralNeeded(r, big, 'fresh', { securityCover: 1.1 })]).toEqual([true, true, '1.1018', 0]);
    expect(collateralNeeded(r, big, 'fresh', { securityCover: 1.15 })).toBe(214004);
    expect((makeViable(big, { securityCover: 1.15 }) as Viability).collateral).toEqual({ needed: 214004 });
    const q = makePlan({ ...big, collateral: 300000 }, { levels: { securityCover: 1.15 } }) as Plan;
    expect([q.works, q.levers.collateral]).toEqual([true, 0]);
    const p = makePlan({ ...big, collateral: 100000 }, { levels: { securityCover: 1.15 } }) as Plan;
    expect([p.works, p.levers.collateral]).toEqual([true, 114004]);
  });
});

/**
 * More of the promoters' own money kept as cash from the start (PROVE6, `own`): the proving ground's business that missed
 * a level and was offered no change (tests/prove/kept/report-creditors-348.json), the usual made-up business on 348 days
 * of suppliers' credit, sales 15.71 times the cost and 6.42% left of each rupee after the costs that move with sales. Its
 * creditors swamp the current ratio and TOL/TNW; neither a smaller loan nor sales nor a longer term mends them, money kept
 * in the business does, rupee for rupee. The least is worked by the report run again; here it is worked a second way from
 * each year's balance sheet: the outside liabilities as the total less the net worth, the tangible net worth as the assets
 * a buyer would pay for less them, so TOL/TNW at 5 needs outside ÷ 5 − tangible more; the current ratio at 1.10 needs
 * 1.10 × owed − (stock + debtors + cash). The largest over the years judged is in 2029-30, not 2027-28 where the ratio
 * is worst (38.18): creditors grow with sales, the net worth only by a thin profit.
 */
describe('more of your own money (PROVE6)', () => {
  const kept = JSON.parse(readFileSync('tests/prove/kept/report-creditors-348.json', 'utf8')) as Kept;
  const x = inputsOf(kept.world).report;
  it('is offered, to the rupee, and agrees with the balance sheet and Make it work', () => {
    const v = makeViable(x) as Viability, base = projectReport(x) as Report;
    expect([v.meets, v.diagnosis.misses, v.sales, v.loan, v.wc, v.moratorium, v.instalments]).toEqual([false, ['currentRatio', 'tolTnw'], undefined, undefined, undefined, undefined, undefined]);
    expect(v.own).toMatchObject({ now: 0, needed: 14870956, fixes: ['currentRatio', 'tolTnw'], still: [], setBy: [{ id: 'tolTnw', fy: '2029-30' }] });
    const need = Math.max(...judgedYears(base).flatMap((y) => {
      const outside = y.liabilities - y.netWorth, tangible = y.assets - y.preliminaryLeft - outside;
      return [outside / 5 - tangible, 1.1 * (y.wcLoan + y.creditors + y.due12) - (y.currentAssets + y.cash)];
    }));
    expect(Math.ceil(need)).toBe(14870956);
    expect([misses({ ...x, cashAtStart: 14870956 }), misses({ ...x, cashAtStart: 14870955 })]).toEqual([[], ['tolTnw']]);
    // Make it work never proposes it: 1,48,71,000 kept as cash beside a term loan of 35 lakh is no plan a lender would
    // read (PR-22, D-POL-88: at most the loan's own amount), so it stands among what does not do it alone.
    const w = makeWork(x) as Work;
    expect([w.keep.find((k) => k.id === 'cash'), w.not.some((k) => k.id === 'cash')]).toEqual([undefined, true]);
  });
  it('is said to mend only what money can: case R at 70 lakh keeps its DSCR and interest cover short', () => {
    const v = makeViable(weak) as Viability;
    expect(v.own?.fixes).toEqual(['currentRatio']);
    expect(v.own?.still).toEqual(expect.arrayContaining(['dscrLowest', 'interestCover']));
    // Year 1 by hand (above): 1.10 × 13,73,972.60 − 8,85,724.88 = 6,25,644.98, to the rupee above 6,25,645; the later
    // years need less, so year 1 sets it.
    expect([v.own?.needed, v.own?.setBy]).toEqual([625645, [{ id: 'currentRatio', fy: '2026-27' }]]);
  });
});
