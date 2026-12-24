/**
 * Make it viable on the DSCR front door (engine/dscr-plan.ts, MV5, D-UX-57) on fictional case S: a firm (tax 31.2%), this
 * year's profit before interest, depreciation and tax ₹4,50,000 with no growth, no depreciation and no running EMIs; a
 * loan of ₹12,00,000 at 12% by 60 monthly EMIs, drawn in October 2026 with the first EMI that month. Target: average
 * 1.50, lowest year 1.20. Worked outside the engine by a separate loop of the EMI schedule and closed forms (model-worked):
 * - Each year's cash available is P − 0.312 (P − I) for profit P and the loan's interest I in it; its service the EMIs in
 *   it (6 in 2026-27, 12 a year to 2030-31, 6 in 2031-32). EMI 26,693.3372.
 * - As typed: average 19,82,899.27 ÷ 16,01,600.23 = 1.238074; lowest 1.002861 in 2030-31 (interest 37,296.14, service
 *   3,20,320.05). 2031-32 is the last part year, 6 EMIs; the average without it 1.159671 (D-POL-25: both must meet). Short of cash: 1.2 × 3,20,320.05 − 3,21,236.40 = 63,147.66 in 2030-31; 1.5 × 16,01,600.23 −
 *   19,82,899.27 = 4,19,501.08 over the loan.
 * - The loan alone (interest and service per rupee lent): the average without 2031-32 binds, over the five years
 *   2026-27 to 2030-31, L ≤ 5 × 0.688 P ÷ (1.5 ΣS − 0.312 ΣI) = 9,11,229.50, so ₹9,11,229, a cut of 2,88,771 (the
 *   average with it allows 9,78,928.88, the lowest year 9,96,706.46).
 * - The profit alone: the average without 2031-32 binds, P ≥ (1.5 ΣS − 0.312 ΣI) ÷ (5 × 0.688) = 5,92,605.92, so
 *   1,42,606 more (the lowest year's bound is 5,41,784.39).
 * - The repayment alone: 94 EMIs meet (average 1.611110, 1.508213 without 2034-35, lowest 1.337006); 93 miss the average
 *   without 2034-35 (1.497241). Before D-POL-25, 80 met, on the weight of a last year of one or a few EMIs.
 * - With the borrower able to bring ₹1,00,000: the loan 11,00,000, then 81 EMIs (average 1.637056, 1.500113 without
 *   2033-34, lowest 1.325828); 80 miss the average without 2033-34 (1.486736).
 * - At ₹2,50,000 of profit: no repayment within 180 months meets; the nearest, min(lowest ÷ 1.20, the lesser average
 *   ÷ 1.50), is 180 EMIs (0.801691), and there the average without 2041-42 binds: P ≥ 3,22,232, so 72,232 more.
 */
import { describe, it, expect } from 'vitest';
import { fyRange, type Definition, type Plan, type ProjectionYear } from '../engine/dscr';
import { DSCR_AS_TYPED, cashShort, dscrViable, makeDscrPlan, moreRoom, runDscr, withDscrLevers, type DscrCase, type DscrPlan, type DscrViability } from '../engine/dscr-plan';

const COMMON: Definition = { interest: 'term-loans', leases: 'no', years: 'repayment', average: 'totals' };
const proj = (p: number): ProjectionYear[] => fyRange('2026-27', 16).map((fy) => ({
  fy, pbdit: p, assetIncome: 0, depreciation: 0, nonCash: 0, interestOther: 0, otherLoansInterest: 0, otherLoansPrincipal: 0, existingEmis: 0, taxBy: 'firm',
}));
export const CASE_S: DscrCase = {
  proj: proj(450000), shown: 6, def: COMMON, target: { average: 1.5, minimum: 1.2 },
  loan: { amount: 1200000, ratePct: 12, disbursed: '2026-10', moratoriumMonths: 0, instalments: 60, frequency: 'monthly', style: 'emi' },
};
const at = (c: DscrCase, l: Partial<typeof DSCR_AS_TYPED>) => (runDscr(c, { ...DSCR_AS_TYPED, ...l }) as Plan).statement;

describe('fictional case S, as entered', () => {
  const s = at(CASE_S, {});
  it('misses both levels, as worked by hand', () => {
    expect(s.average).toBeCloseTo(1.238074, 6);
    expect([s.minimum?.dscr.toFixed(6), s.minimum?.fy]).toEqual(['1.002861', '2030-31']);
    expect(s.rows.map((r) => r.fy)).toEqual(fyRange('2026-27', 6));
  });
  it('short of cash in the lowest year and over the loan', () => {
    const k = cashShort(s, CASE_S.target, COMMON);
    expect(k.lowest?.fy).toBe('2030-31');
    expect(k.lowest?.amount).toBeCloseTo(63147.66, 2);
    expect(k.average).toBeCloseTo(419501.08, 2);
  });
  it('180 months hold 120 more EMIs', () => expect(moreRoom(CASE_S.loan)).toBe(120));
});

describe('each lever alone', () => {
  const v = dscrViable(CASE_S) as DscrViability;
  it('the loan, the repayment and the profit, as worked by hand', () => {
    expect(v.meets).toBe(false);
    expect([v.cut.needed, v.more.needed, v.profit.needed]).toEqual([288771, 34, 142606]);
  });
  it('a rupee, an EMI or a rupee less misses', () => {
    const ok = (l: Partial<typeof DSCR_AS_TYPED>) => {
      const s = at(CASE_S, l); return s.average! >= 1.5 && (s.without?.average ?? 1.5) >= 1.5 && s.minimum!.dscr >= 1.2;
    };
    expect([ok({ cut: 288771 }), ok({ cut: 288770 })]).toEqual([true, false]);
    expect([ok({ more: 34 }), ok({ more: 33 })]).toEqual([true, false]);
    expect([ok({ profit: 142606 }), ok({ profit: 142605 })]).toEqual([true, false]);
    const [m34, m33] = [at(CASE_S, { more: 34 }), at(CASE_S, { more: 33 })];
    expect([m34.average, m34.without?.average, m34.minimum?.dscr, m33.without?.average].map((x) => x?.toFixed(6))).toEqual(['1.611110', '1.508213', '1.337006', '1.497241']);
    expect([m34.without?.fy, at(CASE_S, {}).without?.fy, at(CASE_S, {}).without?.average.toFixed(6)]).toEqual(['2034-35', '2031-32', '1.159671']);
  });
  it('the longer repayment brings its later years in; the profit moves every year in proportion', () => {
    expect(withDscrLevers(CASE_S, { ...DSCR_AS_TYPED, more: 34 }).proj.map((y) => y.fy).at(-1)).toBe('2034-35');
    expect(withDscrLevers(CASE_S, { ...DSCR_AS_TYPED, profit: 142606 }).proj.map((y) => y.pbdit)).toEqual(Array(6).fill(592606));
  });
});

describe('the levers together, in the owner’s order', () => {
  it('without the most the borrower can bring: the loan stays, 34 more EMIs, no profit needed', () => {
    const p = makeDscrPlan(CASE_S) as DscrPlan;
    expect([p.levers, p.works, p.atLimit]).toEqual([{ cut: 0, more: 34, profit: 0 }, true, []]);
  });
  it('with ₹1,00,000 from the borrower: all of it off the loan, then 21 more EMIs', () => {
    const p = makeDscrPlan(CASE_S, { most: 100000 }) as DscrPlan, s = p.plan.statement;
    expect([p.levers, p.works, p.atLimit]).toEqual([{ cut: 100000, more: 21, profit: 0 }, true, ['cut']]);
    expect([s.average, s.without?.average, s.minimum?.dscr].map((x) => x?.toFixed(6))).toEqual(['1.637056', '1.500113', '1.325828']);
    expect(at(CASE_S, { cut: 100000, more: 20 }).without?.average).toBeCloseTo(1.486736, 6);
  });
  it('with ₹3,00,000 from the borrower: the cut the target needs, no more', () => {
    expect((makeDscrPlan(CASE_S, { most: 300000 }) as DscrPlan).levers).toEqual({ cut: 288771, more: 0, profit: 0 });
  });
  it('at ₹2,50,000 of profit: the nearest repayment, then the profit for the rest', () => {
    const weak = { ...CASE_S, proj: proj(250000) }, v = dscrViable(weak) as DscrViability, p = makeDscrPlan(weak) as DscrPlan;
    expect(v.more.none).toBe('Even 120 more instalments, a total tenure of 180 months, miss the benchmark.');
    expect([p.levers, p.works]).toEqual([{ cut: 0, more: 120, profit: 72232 }, true]);
    expect(at(weak, { more: 120, profit: 72231 }).without?.average).toBeLessThan(1.5);
  });
  it('a lever the borrower holds stays where they set it', () => {
    const p = makeDscrPlan(CASE_S, { held: { more: 0 } }) as DscrPlan;
    expect(p.levers).toEqual({ cut: 0, more: 0, profit: 142606 });
  });
});
