/**
 * The combined plan (engine/plan.ts, D-UX-52, MV3) on fictional case R at 70 lakh (tests/viable.test.ts, worked by hand
 * there) and case P (drivers, PMEGP). Hand working, year 1 (2026-27) of case R, the first year binding throughout:
 * - Term loan T over n monthly instalments: interest T × (12 − 66/n) × 10/1200, principal 12T/n.
 * - Profit before tax 0.35 S − 22,40,000 − the loan's interest − 0.11 W (W the limit); tax 31.2% when above nil.
 * - The promoters bring 33,00,000 + the margin − T, the margin being the debtors less the limit, 30/365 of S − W (stock
 *   and creditors are both 30 days of materials, so they cancel).
 * - Cash: the profit after tax + the depreciation 4,40,000 − the year's principal T/5 (the loan and the promoters' money
 *   fund the project and the margin between them). The term loan due within a year, the next year's principal T/5, is a
 *   current liability (CONV2): current ratio (1.65 k S + cash) ÷ (W + 0.65 k S + T/5), k = 30/365.
 * With the promoters' most at 12,00,000:
 * - No smaller limit meets the current ratio (0.998 at nil, viable.test.ts), so the limit stays at 5,00,000.
 * - The term loan and sales together: the promoters' most holds while T ≥ 16,00,000 + k S; the current ratio binds before
 *   the lowest DSCR. At S = 70,00,000 × 1.265 = 88,55,000, T = 23,27,809 (16,00,000 + 7,27,808.22, rounded up): profit
 *   before tax 0.35 S − 22,40,000 − 0.0908333 T − 55,000 = 5,92,807.35, after tax 4,07,851.46, cash 3,82,289.66; current
 *   ratio (12,00,883.56 + 3,82,289.66 = 15,83,173.22) ÷ (5,00,000 + 4,73,075.34 + 4,65,561.80) = 1.100467; the lowest DSCR
 *   1.5647; the promoters 11,99,999.22. At 1.264, S = 88,48,000 with the same loan: 1.098921, short.
 */
import { describe, it, expect } from 'vitest';
import { projectReport, type Report, type ReportInput } from '../engine/report';
import { diagnose } from '../engine/ratios';
import { AS_TYPED, makePlan, salesLimit, withLevers, type Levers, type Plan } from '../engine/plan';
import { CASE_R } from './report.test';
import { P } from './viable.test';

const weak: ReportInput = { ...CASE_R, sales: 7000000 };
const report = (x: ReportInput, l: Partial<Levers>) => { const y = withLevers(x, { ...AS_TYPED, ...l }); return { y, r: projectReport(y) as Report }; };
const misses = (x: ReportInput, l: Partial<Levers>) => { const { y, r } = report(x, l); return diagnose(r, y).misses; };

describe('case R at 70 lakh, the promoters able to bring 12 lakh in all', () => {
  const p = makePlan(weak, { promotersMost: 1200000 }) as Plan;
  it('the limit, then the term loan, then sales, as worked by hand', () => {
    expect(p.levers).toEqual({ ...AS_TYPED, promoters: 172191, sales: 265 });
    const { y, r } = report(weak, p.levers);
    expect([y.wcLimit, y.loan.amount, y.sales]).toEqual([500000, 2327809, 8855000]);
    expect(r.years[0].currentRatio).toBeCloseTo(1.100467, 6);
    expect(r.lowest?.dscr).toBeCloseTo(1.5647, 4);
    expect(r.finance.promoter).toBeCloseTo(1199999.22, 2);
  });
  it('works, the promoters at their most', () => {
    expect([p.works, p.still, p.atLimit]).toEqual([true, [], ['promoters']]);
    expect(p.promoters.plan).toBeCloseTo(1199999.22, 2);
    expect(p.promoters.now).toBeCloseTo(875342.47, 2);
  });
  it('each the least: 0.1% less sales misses the current ratio', () => {
    expect(report(weak, { ...p.levers, sales: 264 }).r.years[0].currentRatio).toBeCloseTo(1.098921, 6);
    expect(misses(weak, { ...p.levers, sales: 264 })).toEqual(['currentRatio']);
    // A rupee more off the term loan and the promoters pass their most.
    expect(report(weak, { ...p.levers, promoters: 172192 }).r.finance.promoter).toBeGreaterThan(1200000);
  });
});

describe('case R at 70 lakh, no figure for the promoters', () => {
  const p = makePlan(weak) as Plan;
  it('none of their money is assumed: sales alone, 30.3% higher (viable.test.ts)', () => {
    expect(p.levers).toEqual({ ...AS_TYPED, sales: 303 });
    expect(p.works).toBe(true);
    // Their margin still grows with sales: 8,75,342.47 + 21,21,000 × 30/365 = 10,49,671.23.
    expect(p.promoters.plan).toBeCloseTo(1049671.23, 2);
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
