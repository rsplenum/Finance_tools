/**
 * The check that makes it work on the DSCR (MEND1b): the count, the bars, the cause of the weakest year, the plans least
 * strain first and the locks, on Rahul's fictional case S (tests/dscr-linked.test.ts: ₹4,50,000 a year before interest,
 * depreciation and tax, flat; a firm; ₹12,00,000 at 12% over 60 EMIs from October 2026; the benchmarks 1.50 on average
 * and 1.25 in the lowest year, as the page has them). Model-worked, never from Rahul's office.
 *
 * Second route, by hand: the EMI by its closed form, 12,00,000 × 0.01 ÷ (1 − 1.01^−60) = 26,693.34, so 3,20,320.13 a
 * full year. 2026-27 holds 6 EMIs (October to March), so 2030-31 holds EMIs 43 to 54; their interest is 12 EMIs less
 * the principal repaid, B42 − B54, with Bk = P·1.01^k − EMI·(1.01^k − 1) ÷ 0.01. A firm is taxed at 30% and 4% cess
 * (31.2%) on profit less that interest (no depreciation), so the year's cash for the loan is 4,50,000 less the tax.
 */
import { describe, expect, it } from 'vitest';
import { fyRange, type Plan, type ProjectionYear } from '../engine/dscr';
import { dscrOptions, linkedAt } from '../engine/dscr-linked';
import type { DscrCase } from '../engine/dscr-plan';
import { byStrain, dscrBarsOf, dscrCauseOf, dscrPartYears, dscrStrain, openOptions } from '../engine/mend';

const proj = (p: number): ProjectionYear[] => fyRange('2026-27', 16).map((fy) => ({
  fy, pbdit: p, assetIncome: 0, depreciation: 0, nonCash: 0, interestOther: 0, otherLoansInterest: 0, otherLoansPrincipal: 0, existingEmis: 0, taxBy: 'firm',
}));
const S: DscrCase = {
  proj: proj(450000), shown: 6, target: { average: 1.5, minimum: 1.25 },
  def: { interest: 'term-loans', leases: 'no', years: 'repayment', average: 'totals' },
  loan: { amount: 1200000, ratePct: 12, disbursed: '2026-10', moratoriumMonths: 0, instalments: 60, frequency: 'monthly', style: 'emi' },
};
const asked = linkedAt(S, { amount: 1200000, instalments: 60, ratePct: 12 }) as Plan;
const parts = new Set(['2026-27', '2031-32']);

// The second route, apart from the engine.
const P = 1200000, r = 0.01, EMI = (P * r) / (1 - (1 + r) ** -60);
const B = (k: number) => P * (1 + r) ** k - (EMI * ((1 + r) ** k - 1)) / r;
const interest3031 = 12 * EMI - (B(42) - B(54));
const cash3031 = 450000 - 0.312 * (450000 - interest3031), service = 12 * EMI;

describe('the DSCR’s weakest year and why', () => {
  it('reads 2030-31 as the lowest, its cash and service worked again by hand', () => {
    const c = dscrCauseOf(asked, 1.25, parts)!;
    expect(c.fy).toBe('2030-31');
    expect(Math.abs(c.service - service)).toBeLessThan(1); // 3,20,320
    expect(Math.abs(c.available - cash3031)).toBeLessThan(1); // 3,21,236
    expect(Math.abs(c.short - (1.25 * service - cash3031))).toBeLessThan(1); // 79,164
    expect(Math.round(c.short)).toBe(79164);
  });
  it('calls it thin: no running loan, a level EMI, the cash down less than a tenth from its best earlier year', () => {
    const c = dscrCauseOf(asked, 1.25, parts)!;
    expect(c.kind).toBe('thin');
    expect(c.running).toBe(0);
    expect(Math.abs(c.serviceAverage - service)).toBeLessThan(1); // the part years left out, every full year one EMI × 12
  });
  it('says nothing when the lowest year meets', () => {
    expect(dscrCauseOf(asked, 0.9, parts)).toBeUndefined();
  });
  it('finds the part years: 6 EMIs from October 2026, 6 to September 2031', () => {
    expect([...dscrPartYears(S.loan)]).toEqual([...parts]);
    expect([...dscrPartYears({ ...S.loan, instalments: 96 })]).toEqual(['2026-27', '2034-35']);
  });
  it('draws a bar a counted year, the part years starred, a gap only where a year misses', () => {
    const bars = dscrBarsOf(asked.statement, 1.25, parts);
    expect(bars.map((b) => b.fy)).toEqual(['2026-27', '2027-28', '2028-29', '2029-30', '2030-31', '2031-32']);
    expect(bars.filter((b) => b.months < 12).map((b) => b.fy)).toEqual(['2026-27', '2031-32']);
    for (const b of bars) expect(b.short > 0).toBe(b.dscr < 1.25);
    expect(Math.round(bars[4].short)).toBe(79164);
  });
});

describe('the plans, least strain first, and the locks', () => {
  const os = dscrOptions(S, { most: 1200000, step: 10000 });
  // By hand: the room for a longer repayment is 180 − 60 = 120 EMIs. own 2,90,000 ÷ 12,00,000 = 0.2417; longer 36 ÷ 120
  // = 0.3; the mix 1,40,000 ÷ 12,00,000 + 24 ÷ 120 = 0.3167.
  it('works each strain as its share of the range', () => {
    const at = Object.fromEntries(os.map((o) => [o.id, [o.own, o.terms.instalments, dscrStrain(S, o)]]));
    expect(at.own.slice(0, 2)).toEqual([290000, 60]);
    expect(at.longer.slice(0, 2)).toEqual([0, 96]);
    expect(at.mix.slice(0, 2)).toEqual([140000, 84]);
    expect(at.own[2]).toBeCloseTo(290000 / 1200000, 9);
    expect(at.longer[2]).toBeCloseTo(36 / 120, 9);
    expect(at.mix[2]).toBeCloseTo(140000 / 1200000 + 24 / 120, 9);
  });
  it('orders them own money, longer, the mix', () => {
    expect(byStrain(S, os).map((o) => o.id)).toEqual(['own', 'longer', 'mix']);
  });
  it('holds the money: only the longer repayment; holds the terms: only the own money; both: none', () => {
    expect(openOptions(os, ['money']).map((o) => o.id)).toEqual(['longer']);
    expect(openOptions(os, ['terms']).map((o) => o.id)).toEqual(['own']);
    expect(openOptions(os, ['money', 'terms'])).toEqual([]);
  });
});
