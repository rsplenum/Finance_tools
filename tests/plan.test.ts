/**
 * The combined plan (engine/plan.ts, D-UX-52, MV3) on fictional case R at 70 lakh (tests/viable.test.ts, worked by hand
 * there) and case P (drivers, PMEGP). Hand working, year 1 (2026-27) of case R, the first year binding throughout:
 * - Term loan T over n monthly instalments: interest T × (12 − 66/n) × 10/1200, principal 12T/n.
 * - Profit before tax 0.35 S − 22,40,000 − the loan's interest − 0.11 W (W the limit); tax 31.2% when above nil.
 * - The promoters bring 33,00,000 + the margin − T, the margin the larger of 25% of the requirement k S and k S − W
 *   (D-POL-86), k = 30/365 (stock and creditors are both 30 days of materials, so they cancel).
 * - Cash: the profit after tax + the depreciation 4,40,000 − the year's principal + the margin over k S − W. The term
 *   loan due within a year, the next year's principal, is a current liability (CONV2): current ratio (1.65 k S + cash) ÷
 *   (W + 0.65 k S + the next year's principal).
 * With the promoters' most at 12,00,000:
 * - No smaller limit meets the current ratio (0.998 at nil, viable.test.ts), so the limit stays at 5,00,000.
 * - Sales are proposed at most 25% higher (PR-22, D-POL-88), and with this loan that leaves the current ratio short: so
 *   sales take the least that meets the other levels, 13.7%, and a moratorium of 8 months the current ratio. S = 79,59,000,
 *   T = 23,17,453, k S = 6,54,164.38, the margin 25% of it, 1,63,541.10; the promoters 11,46,088.10. Principal of
 *   T/60 = 38,624.22 a month, four in the year, 1,54,496.87, twelve the next, 4,63,490.60; interest (12 T − 6 T/60) ×
 *   10/1200 = 2,29,814.09; profit before tax 27,85,650 − 22,40,000 − 2,29,814.09 − 55,000 = 2,60,835.91, after tax
 *   1,79,455.11; cash 1,79,455.11 + 4,40,000 − 1,54,496.87 + 9,376.71 = 4,74,334.95; current ratio (10,79,371.23 +
 *   4,74,334.95) ÷ (5,00,000 + 4,25,206.85 + 4,63,490.60) = 1.118823.
 */
import { describe, it, expect } from 'vitest';
import { projectReport, type Report, type ReportInput } from '../engine/report';
import { diagnose } from '../engine/ratios';
import { AS_TYPED, makePlan, salesByPrice, salesLimit, withLevers, type Levers, type Plan } from '../engine/plan';
import { CASE_R } from './report.test';
import { P } from './viable.test';

const weak: ReportInput = { ...CASE_R, sales: 7000000 };
const report = (x: ReportInput, l: Partial<Levers>) => { const y = withLevers(x, { ...AS_TYPED, ...l }); return { y, r: projectReport(y) as Report }; };
const misses = (x: ReportInput, l: Partial<Levers>) => { const { y, r } = report(x, l); return diagnose(r, y).misses; };

describe('case R at 70 lakh, the promoters able to bring 12 lakh in all', () => {
  const p = makePlan(weak, { promotersMost: 1200000 }) as Plan;
  it('the limit, then the term loan, then sales, then the moratorium, as worked by hand', () => {
    expect(p.levers).toEqual({ ...AS_TYPED, promoters: 182547, sales: 137, moratorium: 8 });
    const { y, r } = report(weak, p.levers);
    expect([y.wcLimit, y.loan.amount, y.sales]).toEqual([500000, 2317453, 7959000]);
    expect(r.years[0].currentRatio).toBeCloseTo(1.118823, 6);
    expect(r.finance.promoter).toBeCloseTo(1146088.10, 2);
  });
  it('works, the promoters within their most', () => {
    expect([p.works, p.still, p.atLimit]).toEqual([true, [], []]);
    expect(p.promoters.plan).toBeCloseTo(1146088.10, 2);
    expect(p.promoters.now).toBeCloseTo(943835.62, 2);
  });
  it('each the least: a month less misses the current ratio, 0.1% less sales a level that sales meet alone', () => {
    expect(misses(weak, { ...p.levers, moratorium: 7 })).toEqual(['currentRatio']);
    expect(misses(weak, { ...p.levers, moratorium: 0 })).toEqual(['currentRatio']);
    expect(misses(weak, { ...p.levers, moratorium: 0, sales: 136 }).length).toBeGreaterThan(1);
    // At the most sales may rise, 25%, the current ratio is still short with this loan: hence the moratorium.
    expect(misses(weak, { ...p.levers, moratorium: 0, sales: 250 })).toEqual(['currentRatio']);
  });
});

describe('case R at 70 lakh, no figure for the promoters', () => {
  const p = makePlan(weak) as Plan;
  // Sales alone would need 30.3% more (viable.test.ts), past the 25% proposed at most: 17.3% more, and 84 instalments. By
  // hand, S = 1.173 × 70,00,000: k S = 6,74,876.71, the margin k S − 5,00,000 = 1,74,876.71 (25% is less, 1,68,719.18), the
  // promoters 9,74,876.71; principal 25,00,000 ÷ 84 × 12 = 3,57,142.86; interest (12 T − 66 T/84) × 10/1200 = 2,33,630.95;
  // profit before tax 3,45,219.05, after tax 2,37,510.70; cash 3,20,367.85; current ratio (11,13,546.58 + 3,20,367.85) ÷
  // (5,00,000 + 4,38,669.86 + 3,57,142.86) = 1.106575.
  it('none of their money is assumed: sales 17.3% higher and 24 more instalments', () => {
    expect(p.levers).toEqual({ ...AS_TYPED, sales: 173, instalments: 24 });
    expect(p.works).toBe(true);
    expect(p.report.years[0].currentRatio).toBeCloseTo(1.106575, 5);
    expect(misses(weak, { ...p.levers, instalments: 23 })).toEqual(['currentRatio']);
    expect(p.promoters.plan).toBeCloseTo(974876.71, 2);
  });
});

describe('the lender\'s steps never trade a level met', () => {
  // Sales and the moratorium held as typed. Year 1's cash with n instalments, below nil profit so no tax:
  // 3,45,000 − 2,86,25,000/n; the current ratio (12,94,315.07 − 2,86,25,000/n) ÷ (8,73,972.60 + the next year's principal
  // 3,00,00,000/n, CONV2) reaches 1.10 only at n ≥ 6,16,25,000 ÷ 3,32,945.21 = 185.09, past the 180 months. The average
  // DSCR meets at 72 instalments: the years' cash 5,95,000 + 7,14,435 + 7,78,688 + 8,83,623 + 10,06,908 + 11,43,867 =
  // 51,22,521 over service 6,47,569 + 6,05,903 + 5,64,236 + 5,22,569 + 4,80,903 + 4,39,236 = 32,60,416, 1.5711. At 71 the
  // last year, 2031-32, is a part year; without it 39,76,404 ÷ 28,43,309 = 1.3985 misses (D-POL-25). The lowest DSCR
  // 5,95,000 ÷ (2,50,000 + 2,86,25,000/n) needs n ≥ 126.66, but by then the fixed-asset cover misses in a later year (the
  // report). Interest cover only rises with sales or less debt: no change of term meets it.
  const p = makePlan(weak, { held: { sales: 0, moratorium: 0 } }) as Plan;
  it('12 more instalments, the average DSCR met, the rest named', () => {
    expect(p.levers).toEqual({ ...AS_TYPED, instalments: 12 });
    expect(misses(weak, { instalments: 11 })).toContain('dscrAverage');
    expect([p.works, p.still]).toEqual([false, ['currentRatio', 'dscrLowest', 'interestCover']]);
    const at127 = report(weak, { instalments: 67 }), d = diagnose(at127.r, at127.y);
    expect(at127.r.lowest?.dscr).toBeGreaterThanOrEqual(1.25);
    expect(d.misses).toContain('facr');
  });
});

describe('collateral, last', () => {
  it('case R with a 20 lakh limit and 3 lakh typed: only the cover misses, ₹4,36,226 in all (viable.test.ts)', () => {
    const x = { ...CASE_R, wcLimit: 2000000, collateral: 300000 };
    const p = makePlan(x) as Plan;
    expect(p.levers).toEqual({ ...AS_TYPED, collateral: 136226 });
    expect(p.works).toBe(true);
    expect(p.diagnosis.checks.find((c) => c.id === 'securityCover')?.meets).toBe(true);
  });
});

describe('by the drivers: the use of the capacity, no year above 85%', () => {
  it('case P at 60, 70, 80%: the limit lifts 60 to 85, 417 tenths (85/60 = 1.41667)', () => {
    expect(salesLimit(P)).toBe(417);
    expect(withLevers(P, { ...AS_TYPED, sales: 417 }).utilisationPct).toEqual([85, 85, 85]);
    expect(withLevers(P, { ...AS_TYPED, sales: 100 }).utilisationPct).toEqual([66, 77, 85]);
    expect(withLevers(P, { ...AS_TYPED, sales: 33 }).utilisationPct).toEqual([61.98, 72.31, 82.64]);
  });
  it('a weak case leaves sales as typed when the most meets no level more (OR2), then says what still misses', () => {
    const x = { ...P, price: 100 }, p = makePlan(x) as Plan, y = withLevers(x, { ...AS_TYPED, sales: 417 });
    expect(diagnose(projectReport(y) as Report, y).misses).toEqual(p.still);
    expect(p.levers.sales).toBe(0);
    expect(p.atLimit).not.toContain('sales');
    expect(p.works).toBe(false);
    expect(p.still.length).toBeGreaterThan(0);
  });
});

describe('by the drivers with no room left in the capacity: sales rise by the price (UX-97.3)', () => {
  const full: ReportInput = { ...P, utilisationPct: [85, 90, 90] };
  it('leaves the use alone and raises the price by the slider’s own per cent, to the paisa', () => {
    expect([salesLimit(full), salesByPrice(full), salesByPrice(P)]).toEqual([0, true, false]);
    const y = withLevers(full, { ...AS_TYPED, sales: 100 });
    expect(y.utilisationPct).toEqual([85, 90, 90]);
    expect(y.price).toBeCloseTo((P.price as number) * 1.1, 2);
    // Three products by hand: ₹220 × 1.1 = ₹242; ₹90 × 1.1 = ₹99; ₹12.35 × 1.1 = ₹13.585, up to ₹13.59.
    const many = withLevers({ ...full, products: [220, 90, 12.35].map((price, i) => ({ name: `P${i}`, units: 10, price })) as ReportInput['products'] }, { ...AS_TYPED, sales: 100 });
    expect(many.products?.map((p) => p.price)).toEqual([242, 99, 13.59]);
  });
  it('is the borrower’s to raise: a plan worked by itself still leaves sales as entered', () => { expect((makePlan({ ...full, price: 100 }) as Plan).levers.sales).toBe(0); });
});

describe('the figures a plan writes', () => {
  it('sales rounded up to the rupee, fixed costs down; as typed when nothing moves', () => {
    expect(withLevers(weak, { ...AS_TYPED, sales: 1 }).sales).toBe(7007000);
    expect(withLevers({ ...weak, sales: 7000001 }, { ...AS_TYPED, sales: 1 }).sales).toBe(7007002);
    expect(withLevers(weak, { ...AS_TYPED, fixed: 33 }).fixedCosts).toBe(1740600);
    expect(withLevers(weak, AS_TYPED)).toEqual(weak);
  });
  it('a held lever stays as the borrower set it', () => {
    const p = makePlan(weak, { promotersMost: 1200000, held: { fixed: 50 } }) as Plan;
    expect(p.levers.fixed).toBe(50);
    expect(p.works).toBe(true);
    expect(p.levers.sales).toBeLessThan(265);
  });
});
