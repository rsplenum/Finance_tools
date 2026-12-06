/**
 * DSCR8a2, A3 to A6 (D-12 points 3, 4, 5, 9, 14, 27, 30, 41): the rate stress (+1, +2 points), the lowest year's break
 * points and its headroom in rupees, the average without the first part year, and the DSCR over all borrowings.
 *
 * Every expected figure is copied from scripts/dscr8-hand.ts (node scripts/dscr8-hand.ts, its `extras` part), a
 * separate script that knows only each case's loan terms and the law and never reads the engine (rule 15). The cases are
 * fictional (D-BIZ-02), as in tests/dscr8.test.ts. 1.25 is a test input here, never a lender's norm in the engine.
 *
 * Tripadi Enterprises: ₹4,22,30,000 at 9%, drawn December 2026, a 12-month holiday with its interest added, 108 EMIs;
 * PBDIT ₹1 crore growing 10%, depreciation ₹10 lakh, working-capital interest ₹10 lakh growing 10%, tax 25.168%.
 *   A3: rate +1, lowest 2029-30 1.298142, average 1.801827; +2, 1.266238 and 1.729115.
 *   A4: lowest 2028-29 1.345140: available 1,00,97,697.61, service 75,06,801.54, headroom 7,14,195.69; PBDIT may fall
 *       9,54,398.77 (7.8876%); tax rate 35.042038% (binds 2029-30); rate rise 2.366645 points.
 *   A5: first part year 2027-28 (4 instalments): without it 1.824079; without the last 1.745629; without both 1.680325.
 *   A6: all borrowings, lowest 2029-30 1.295102, average 1.698080.
 * The small case: ₹10 lakh at 12%, drawn January 2026, 3 months' holiday added, 24 EMIs; PBDIT ₹9 lakh, tax 25%.
 *   A3: +1, lowest 2027-28 1.162283, average 1.183398; +2, 1.149464 and 1.171958.
 *   A4: lowest 2027-28 1.175317, headroom −43,465.53; PBDIT must rise 57,954.03; tax rate 19.968519%; no rate rise.
 *   A5: no part year. A6: no working-capital interest, so none.
 */
import { describe, expect, it } from 'vitest';
import { fyRange, planStatement, type Definition, type LoanInput, type Plan, type ProjectionYear } from '../engine/dscr';
import { allBorrowings, breakPoints, rateRaised, rateStress, type BreakPoints, type RateLine, type Summary } from '../engine/lender';
import { planCheck } from '../engine/dscr-check';
import { amortization } from '../engine/dscr';
import { projectReport, type Report } from '../engine/report';
import { lenderReadings } from '../engine/what-if';
import type { LoanTerms } from '../engine/loan';
import { CASE_R } from './report.test';
import { cma, type Cma } from '../engine/cma';
import { CASE_K } from './cma.test';

const COMMON: Definition = { interest: 'term-loans', leases: 'no', years: 'repayment', average: 'totals' };
const TRIPADI_LOAN: LoanInput = { amount: 42230000, ratePct: 9, disbursed: '2026-12', moratoriumMonths: 12, instalments: 108, frequency: 'monthly', style: 'emi', holidayInterest: 'added' };
const tripadiYears = (): ProjectionYear[] => fyRange('2026-27', 11).map((fy, k) => ({
  fy, pbdit: 1e7 * 1.1 ** k, assetIncome: 0, depreciation: 1e6, nonCash: 0, interestOther: 1e6 * 1.1 ** k, otherLoansInterest: 0, otherLoansPrincipal: 0, existingEmis: 0, taxPct: 25.168,
}));
const SMALL_LOAN: LoanInput = { amount: 1000000, ratePct: 12, disbursed: '2026-01', moratoriumMonths: 3, instalments: 24, frequency: 'monthly', style: 'emi', holidayInterest: 'added' };
const smallYears = (pbdit = 900000): ProjectionYear[] => fyRange('2025-26', 3).map((fy) => ({
  fy, pbdit, assetIncome: 0, depreciation: 0, nonCash: 0, interestOther: 0, otherLoansInterest: 0, otherLoansPrincipal: 0, existingEmis: 0, taxPct: 25,
}));
const ok = <T extends object>(r: T | { needs: string[] } | { blocked: string } | undefined): T => {
  expect(r).toBeDefined();
  expect(r && ('needs' in r || 'blocked' in r) ? r : undefined).toBeUndefined();
  return r as T;
};

describe('A3: the rate +1 and +2 points, the whole schedule worked again', () => {
  it('Tripadi: +1 gives lowest 2029-30 1.298142 and average 1.801827; +2 gives 1.266238 and 1.729115', () => {
    const [one, two] = ok<RateLine[]>(rateStress(tripadiYears(), TRIPADI_LOAN, COMMON));
    expect([one.points, one.label, two.points, two.label]).toEqual([1, 'Rate 1 point higher', 2, 'Rate 2 points higher']);
    expect(one.minimum).toEqual({ fy: '2029-30', dscr: expect.closeTo(1.298142, 6) });
    expect(one.average).toBeCloseTo(1.801827, 6);
    expect(two.minimum).toEqual({ fy: '2029-30', dscr: expect.closeTo(1.266238, 6) });
    expect(two.average).toBeCloseTo(1.729115, 6);
    expect([one.belowFloor, two.belowFloor]).toEqual([false, false]);
  });
  it('the small case: +1 gives 1.162283 and 1.183398; +2 gives 1.149464 and 1.171958', () => {
    const [one, two] = ok<RateLine[]>(rateStress(smallYears(), SMALL_LOAN, COMMON));
    expect(one.minimum).toEqual({ fy: '2027-28', dscr: expect.closeTo(1.162283, 6) });
    expect(one.average).toBeCloseTo(1.183398, 6);
    expect(two.minimum).toEqual({ fy: '2027-28', dscr: expect.closeTo(1.149464, 6) });
    expect(two.average).toBeCloseTo(1.171958, 6);
  });
  it('the EMI rises with the rate: the schedule is worked again, never the interest alone', () => {
    const [one, two] = ok<RateLine[]>(rateStress(smallYears(), SMALL_LOAN, COMMON));
    const base = ok(amortization(SMALL_LOAN)).level;
    // The EMI on the balance after the holiday (10,30,301 at 13% and 14%, 24 months), by the annuity's closed form.
    const added = (pct: number) => 1e6 * (1 + pct / 1200) ** 3, emi = (pct: number) => { const r = pct / 1200; return (added(pct) * r) / (1 - (1 + r) ** -24); };
    expect(base).toBeCloseTo(emi(12), 6);
    expect(one.emi).toBeCloseTo(emi(13), 6);
    expect(two.emi).toBeCloseTo(emi(14), 6);
  });
  it('raises every new loan, and leaves the loans already running at their rate', () => {
    const running = [{ balance: 500000, ratePct: 11, emi: 20000 }];
    const l = rateRaised({ ...SMALL_LOAN, alongside: { loans: [{ ...(SMALL_LOAN as LoanTerms), ratePct: 10 }], running: running as never } }, 2);
    expect(l.ratePct).toBe(14);
    expect(l.alongside?.loans?.[0].ratePct).toBe(12);
    expect(l.alongside?.running).toBe(running);
  });
});

describe('A4: the lowest year\'s headroom and its break points', () => {
  it('Tripadi: lowest 2028-29 1.345140, headroom 7,14,195.69 against 1.25', () => {
    const b = ok<BreakPoints>(breakPoints(tripadiYears(), TRIPADI_LOAN, COMMON, 1.25));
    expect([b.fy, b.bench]).toEqual(['2028-29', 1.25]);
    expect(b.dscr).toBeCloseTo(1.34514, 6);
    expect(b.available).toBeCloseTo(10097697.6099, 3);
    expect(b.service).toBeCloseTo(7506801.5395, 3);
    expect(b.headroom).toBeCloseTo(714195.6855, 3);
  });
  it('Tripadi: PBDIT may fall 9,54,398.77 (7.8876%) in 2028-29; the tax rate 35.042038% binds in 2029-30; the rate may rise 2.366645 points', () => {
    const b = ok<BreakPoints>(breakPoints(tripadiYears(), TRIPADI_LOAN, COMMON, 1.25));
    expect(b.pbdit?.way).toBe('fall');
    expect(b.pbdit?.by).toBeCloseTo(954398.7673, 3);
    expect(b.pbdit?.pct).toBeCloseTo(7.8876, 4);
    expect(b.tax?.fy).toBe('2029-30');
    expect(b.tax?.pct).toBeCloseTo(35.042038, 5);
    expect(b.rate && 'points' in b.rate ? b.rate.points : undefined).toBeCloseTo(2.366645, 5);
  });
  it('the small case: short by 43,465.53, so PBDIT must rise 57,954.03; tax at 19.968519% meets; no rate rise', () => {
    const b = ok<BreakPoints>(breakPoints(smallYears(), SMALL_LOAN, COMMON, 1.25));
    expect(b.fy).toBe('2027-28');
    expect(b.dscr).toBeCloseTo(1.175317, 6);
    expect(b.headroom).toBeCloseTo(-43465.5257, 3);
    expect(b.pbdit?.way).toBe('rise');
    expect(b.pbdit?.by).toBeCloseTo(57954.0343, 3);
    expect(b.tax).toEqual({ fy: '2027-28', pct: expect.closeTo(19.968519, 5) });
    expect(b.rate).toBeUndefined();
  });
  it('each answer, put back by hand through the second computation, gives the benchmark', () => {
    const b = ok<BreakPoints>(breakPoints(tripadiYears(), TRIPADI_LOAN, COMMON, 1.25));
    const fell = tripadiYears().map((p) => (p.fy === b.fy ? { ...p, pbdit: (p.pbdit as number) - (b.pbdit?.by as number) } : p));
    expect(planCheck(fell, TRIPADI_LOAN as LoanTerms, COMMON).rows.find((r) => r.fy === b.fy)?.dscr).toBeCloseTo(1.25, 8);
    const pts = (b.rate as { points: number }).points;
    expect(planCheck(tripadiYears(), { ...(TRIPADI_LOAN as LoanTerms), ratePct: 9 + pts }, COMMON).minimum?.dscr).toBeCloseTo(1.25, 8);
    const taxed = tripadiYears().map((p) => ({ ...p, taxPct: b.tax?.pct }));
    expect(planCheck(taxed, TRIPADI_LOAN as LoanTerms, COMMON).minimum?.dscr).toBeCloseTo(1.25, 8);
  });
  it('a plan with room past 20 points says so; the tax rate is n/a when a year taxes by who the borrower is', () => {
    const b = ok<BreakPoints>(breakPoints(smallYears(5e6), SMALL_LOAN, COMMON, 1.25));
    expect(b.rate).toEqual({ beyond: 20 });
    // The tax rate that breaks it, put back through the second computation.
    const taxed = smallYears(5e6).map((p) => ({ ...p, taxPct: b.tax?.pct }));
    expect(planCheck(taxed, SMALL_LOAN as LoanTerms, COMMON).minimum?.dscr).toBeCloseTo(1.25, 8);
    const slabs = smallYears().map((p) => ({ ...p, taxPct: undefined, taxBy: 'company' }));
    const c = breakPoints(slabs, SMALL_LOAN, COMMON, 1.25);
    expect(c && 'fy' in c ? c.tax : 'none').toBeUndefined();
  });
});

describe('A5: the average without the first part year', () => {
  it('Tripadi: 2027-28 holds 4 instalments; without it 1.824079, without the last 1.745629, without both 1.680325', () => {
    const s = (planStatement(tripadiYears(), TRIPADI_LOAN, COMMON) as Plan).statement;
    expect(s.withoutFirst?.fy).toBe('2027-28');
    expect(s.withoutFirst?.average).toBeCloseTo(1.824079, 6);
    expect(s.without?.fy).toBe('2036-37');
    expect(s.without?.average).toBeCloseTo(1.745629, 6);
    expect(s.withoutBoth?.fy).toBe('2027-28 and 2036-37');
    expect(s.withoutBoth?.average).toBeCloseTo(1.680325, 6);
    // Shown only: the verdict's average is still the whole loan's.
    expect(s.average).toBeCloseTo(1.879221, 6);
  });
  it('the small case has no part year, and none is said', () => {
    const s = (planStatement(smallYears(), SMALL_LOAN, COMMON) as Plan).statement;
    expect([s.withoutFirst, s.without, s.withoutBoth]).toEqual([undefined, undefined, undefined]);
  });
  it('a year that holds an existing EMI as well is not a first part year', () => {
    const ys = tripadiYears().map((p) => (p.fy === '2027-28' ? { ...p, existingEmis: 100000 } : p));
    expect((planStatement(ys, TRIPADI_LOAN, COMMON) as Plan).statement.withoutFirst).toBeUndefined();
  });
});

describe('A6: the DSCR over all borrowings', () => {
  it('Tripadi: lowest 2029-30 1.295102, average 1.698080', () => {
    const a = ok<Summary>(allBorrowings(tripadiYears(), TRIPADI_LOAN, COMMON));
    expect(a.minimum).toEqual({ fy: '2029-30', dscr: expect.closeTo(1.295102, 6) });
    expect(a.average).toBeCloseTo(1.69808, 6);
  });
  it('is not worked when no working-capital interest is typed, or when the method already counts it', () => {
    expect(allBorrowings(smallYears(), SMALL_LOAN, COMMON)).toBeUndefined();
    expect(allBorrowings(tripadiYears(), TRIPADI_LOAN, { ...COMMON, interest: 'all-borrowings' })).toBeUndefined();
  });
});

describe('carried to the project report', () => {
  const r = projectReport(CASE_R) as Report;
  it('runs the break points and the all-borrowings DSCR on the report\'s own plan', () => {
    const x = lenderReadings(r);
    const b = x.breaks as BreakPoints, low = r.lowest as { fy: string; dscr: number };
    expect([b.fy, b.dscr]).toEqual([low.fy, low.dscr]);
    // The headroom from the report's own rows: the lowest year's cash available less 1.25 × its debt service.
    const row = r.plan.statement.rows.find((y) => y.fy === low.fy) as { available: number; service: number };
    expect(b.headroom).toBeCloseTo(row.available - 1.25 * row.service, 6);
    expect(b.tax).toBeUndefined(); // the report taxes by who the borrower is
    // All borrowings, a second way: each year's working-capital interest (the report's own line) added to both sides.
    const a = x.allBorrowings as Summary, wc = new Map(r.years.map((y) => [y.fy, y.wcInterest]));
    const counted = r.plan.statement.rows.filter((y) => y.counted);
    const avg = counted.reduce((t, y) => t + y.available + (wc.get(y.fy) ?? 0), 0) / counted.reduce((t, y) => t + y.service + (wc.get(y.fy) ?? 0), 0);
    if (r.years.some((y) => y.wcInterest > 0)) expect(a.average).toBeCloseTo(avg, 9);
    else expect(a).toBeUndefined();
  });
  it('says the first part year\'s average when the loan\'s first instalments are a part year', () => {
    const f = r.plan.statement.withoutFirst;
    expect(r.withoutFirst).toEqual(f);
    expect(r.planInput.def).toEqual(expect.objectContaining({ interest: expect.any(String) }));
  });
});

/*
 * A6 in the CMA (case K, tests/cma.test.ts), by hand in lakh. Each year the cash available with both interests added back
 * is the profit before interest, depreciation and tax with the other income, less the tax and the drawings or dividend
 * (DRAW3, D-POL-56: 15, 18, 22 and 26); the debt service is both
 * interests and the principal (the year before's due within 12 months):
 *   2024-25: PBDIT 42 + 6 = 48, + 2 − 8.8 − 15 = 26.2; service 6 + 3 + 6 = 15; 1.746667 (term loans alone 2.2444).
 *   2025-26: 47 + 7 + 3 − 10.1 − 18 = 28.9; 7 + 2.5 + 6 = 15.5; 1.864516.
 *   2026-27: 54 + 8 + 3 − 11.8 − 22 = 31.2; 8 + 2 + 6 = 16; 1.95.
 *   2027-28: 65 + 9 + 3 − 14 − 26 = 37; 9 + 3 + 6 = 18; 2.055556.
 * The first year has no service, so no DSCR either way; a year with no working-capital interest has none over all borrowings.
 */
describe('DSCR8a2 A6 in the CMA: the DSCR over all borrowings', () => {
  const K = cma(CASE_K) as Cma;
  it('works each year as by hand, beside the term-loan DSCR', () => {
    expect(K.years[0].dscrAll).toBeUndefined();
    for (const [i, [a, b]] of [[26.2, 15], [28.9, 15.5], [31.2, 16], [37, 18]].entries()) {
      expect(K.years[i + 1].dscrAll).toBeCloseTo(a / b, 9);
      expect(K.years[i + 1].dscrAll as number).toBeLessThan(K.years[i + 1].dscr as number);
    }
  });
  it('is left out when the books show no working-capital interest', () => {
    const f = Object.fromEntries(Object.entries(CASE_K.figures).map(([id, y]) => [id, { ...y, wcInterest: 0 }]));
    const r = cma({ ...CASE_K, figures: f }) as Cma;
    expect('years' in r).toBe(true);
    for (const y of r.years) expect(y.dscrAll).toBeUndefined();
  });
});
