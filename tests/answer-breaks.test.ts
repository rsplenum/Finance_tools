/**
 * ANSWER2b: the room in the whole answer (`answerBreaks`, engine/lender.ts), not the lowest year's alone. A fictional case
 * of our own, worked here a second way in closed form, apart from the engine's schedule and statement:
 *
 * Rs. 12,00,000 at 12% a year, 36 equal monthly instalments from April 2026, so three whole financial years and no part
 * year (no "without" average). EMI = P r / (1 - (1 + r)^-n), r = 1% a month. Balance after k months
 * B(k) = P (1 + r)^k - EMI ((1 + r)^k - 1) / r; a year's interest = 12 EMI - (B(start) - B(end)). Tax 25% on profit after
 * interest and depreciation; cash available = profit after tax + depreciation + term-loan interest = PBDIT - tax. So with
 * every year's PBDIT cut by a share u, cash_y(u) = 0.75 PBDIT_y (1 - u) + 0.25 (dep + interest_y): straight lines in u, and
 * the share at which each test reaches its benchmark is solved exactly. The rate rise is found by halving on the same
 * closed form at the raised rate.
 */
import { describe, expect, it } from 'vitest';
import { fyRange, planStatement, type Definition, type LoanInput, type Plan, type ProjectionYear } from '../engine/dscr';
import { answerBreaks, breakPoints, type AnswerBreaks, type BreakPoints } from '../engine/lender';

const COMMON: Definition = { interest: 'term-loans', leases: 'no', years: 'repayment', average: 'totals' };
const LOAN: LoanInput = { amount: 1200000, ratePct: 12, disbursed: '2026-04', moratoriumMonths: 0, instalments: 36, frequency: 'monthly', style: 'emi', holidayInterest: 'added' };
const PBDIT = [880000, 840000, 940000], DEP = 100000, TAX = 0.25;
const years = (): ProjectionYear[] => fyRange('2026-27', 3).map((fy, k) => ({
  fy, pbdit: PBDIT[k], assetIncome: 0, depreciation: DEP, nonCash: 0, interestOther: 0, otherLoansInterest: 0, otherLoansPrincipal: 0, existingEmis: 0, taxPct: 100 * TAX,
}));
const ok = <T extends object>(r: T | { needs: string[] } | { blocked: string } | undefined): T => {
  expect(r).toBeDefined();
  expect(r && ('needs' in r || 'blocked' in r) ? r : undefined).toBeUndefined();
  return r as T;
};

/** The second computation: the loan in closed form at a yearly rate, its three years' interest and service. */
function byHand(ratePct: number) {
  const P = 1200000, n = 36, r = ratePct / 1200, emi = (P * r) / (1 - (1 + r) ** -n);
  const B = (k: number) => P * (1 + r) ** k - (emi * ((1 + r) ** k - 1)) / r;
  const interest = [0, 1, 2].map((y) => 12 * emi - (B(12 * y) - B(12 * y + 12)));
  const service = 12 * emi;
  const cash = (u: number) => PBDIT.map((p, y) => (1 - TAX) * p * (1 - u) + TAX * (DEP + interest[y]));
  const dscrs = (u: number) => cash(u).map((c) => c / service);
  const average = (u: number) => cash(u).reduce((a, c) => a + c, 0) / (3 * service);
  // The share u at which year y, or the average, reaches its benchmark b: cash_y(u) = b × service, a straight line.
  const uYear = (y: number, b: number) => 1 - (b * service - TAX * (DEP + interest[y])) / ((1 - TAX) * PBDIT[y]);
  const uAverage = (b: number) => 1 - (3 * b * service - TAX * (3 * DEP + interest.reduce((a, x) => a + x, 0))) / ((1 - TAX) * PBDIT.reduce((a, x) => a + x, 0));
  return { emi, interest, service, dscrs, average, uYear, uAverage };
}

/** The rate rise at which the closed form first misses the target, by halving (a route apart from the engine's search). */
function riseByHand(t: { minimum?: number; average?: number }): number {
  const miss = (d: number) => { const h = byHand(12 + d); return (t.minimum !== undefined && Math.min(...h.dscrs(0)) < t.minimum) || (t.average !== undefined && h.average(0) < t.average); };
  let lo = 0, hi = 20;
  for (let i = 0; i < 100; i++) { const mid = (lo + hi) / 2; if (miss(mid)) hi = mid; else lo = mid; }
  return (lo + hi) / 2;
}

describe('the room in the whole answer (ANSWER2b)', () => {
  const h = byHand(12);

  it('the engine’s statement is the closed form’s: three whole years, no part year', () => {
    const p = ok<Plan>(planStatement(years(), LOAN, COMMON));
    expect(p.statement.without).toBeUndefined();
    p.statement.rows.forEach((r, y) => { expect(r.service).toBeCloseTo(h.service, 4); expect(r.dscr as number).toBeCloseTo(h.dscrs(0)[y], 9); });
    expect(p.statement.average as number).toBeCloseTo(h.average(0), 9);
    // By hand: EMI 39,857.17; interest 1,24,987.40, 80,180.28 and 29,690.51; DSCRs 1.4975, 1.4114 (2027-28, the lowest), 1.5418; average 1.4836.
    expect(h.emi).toBeCloseTo(39857.17, 2);
    expect(h.dscrs(0).map((d) => d.toFixed(4))).toEqual(['1.4975', '1.4114', '1.5418']);
    expect(h.average(0).toFixed(4)).toBe('1.4836');
  });

  it('the average gives way before the lowest year: the answer has less room than the year', () => {
    const t = { minimum: 1.2, average: 1.4 };
    const a = ok<AnswerBreaks>(answerBreaks(years(), LOAN, COMMON, t));
    // By hand: the average reaches 1.40 at u = 6.01% (1 - (3 × 1.40 × 4,78,286.06 - 0.25 × 5,34,858.19) ÷ (0.75 × 26,60,000)); 2027-28 alone would reach 1.20 at u = 16.05%.
    const uA = h.uAverage(1.4), uY = h.uYear(1, 1.2);
    expect((100 * uA).toFixed(2)).toBe('6.01');
    expect((100 * uY).toFixed(2)).toBe('16.05');
    expect(a.pbdit?.pct).toBeCloseTo(100 * uA, 6);
    expect(a.pbdit?.limit).toEqual({ kind: 'average' });
    // The rate: by hand, by halving on the closed form.
    const rise = riseByHand(t);
    expect(a.rate && 'points' in a.rate ? a.rate.points : NaN).toBeCloseTo(rise, 6);
    expect(a.rate && 'limit' in a.rate ? a.rate.limit : undefined).toEqual({ kind: 'average' });
    // The lowest year's own break point reads more room than the answer has: the gap this row closes.
    const b = ok<BreakPoints>(breakPoints(years(), LOAN, COMMON, 1.2));
    expect(b.rate && 'points' in b.rate ? b.rate.points : 0).toBeGreaterThan(rise);
  });

  it('with a low benchmark for the average, the lowest year gives way first, in its own year', () => {
    const t = { minimum: 1.3, average: 1.2 };
    const a = ok<AnswerBreaks>(answerBreaks(years(), LOAN, COMMON, t));
    const uY = Math.min(h.uYear(0, 1.3), h.uYear(1, 1.3), h.uYear(2, 1.3));
    expect(uY).toBeCloseTo(h.uYear(1, 1.3), 12); // 2027-28 binds
    expect(a.pbdit?.pct).toBeCloseTo(100 * uY, 6);
    expect(a.pbdit?.limit).toEqual({ kind: 'minimum', fy: '2027-28' });
    expect(a.rate && 'points' in a.rate ? a.rate.points : NaN).toBeCloseTo(riseByHand(t), 6);
  });

  it('only the lowest year set: the share and the rise are the lowest year’s', () => {
    const a = ok<AnswerBreaks>(answerBreaks(years(), LOAN, COMMON, { minimum: 1.2 }));
    expect(a.pbdit?.pct).toBeCloseTo(100 * h.uYear(1, 1.2), 6);
    expect(a.rate && 'points' in a.rate ? a.rate.points : NaN).toBeCloseTo(riseByHand({ minimum: 1.2 }), 6);
  });

  it('beyond reach: still carries with the whole range of rate added', () => {
    const a = ok<AnswerBreaks>(answerBreaks(years(), LOAN, COMMON, { minimum: 1.0 }));
    // By hand at 32%: the lowest year still above 1.00.
    expect(Math.min(...byHand(32).dscrs(0))).toBeGreaterThan(1);
    expect(a.rate).toEqual({ beyond: 20 });
  });

  it('nothing when the answer does not carry, or no benchmark is set', () => {
    expect(answerBreaks(years(), LOAN, COMMON, { minimum: 1.5 })).toBeUndefined();
    expect(answerBreaks(years(), LOAN, COMMON, {})).toBeUndefined();
  });
});
