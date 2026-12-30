/**
 * DSCR8c (More options): a loan drawn in stages and a holiday's interest paid in one sum at its end (A8), worked by
 * hand here (rule 15, model-worked, Rahul's fictional figures style) and held to the engine and its second computation.
 */
import { describe, expect, it } from 'vitest';
import { amortization, loanNeeds } from '../engine/dscr';
import { holidayCheck } from '../engine/dscr-check';
import type { LoanTerms } from '../engine/loan';

const isA = (x: ReturnType<typeof amortization>): x is Extract<typeof x, { months: unknown }> => 'months' in x;

describe('a moratorium paid in one sum at its end', () => {
  // ₹12,00,000 at 12% (1% a month), drawn April 2026, six months' holiday, then 12 equal monthly principals of ₹1,00,000.
  // By hand: the holiday's interest 12,00,000 × 1% × 6 = 72,000, never compounded, paid in September 2026; after it,
  // interest 1% of 12, 11, …, 1 lakh = 1% × 78,00,000 = 78,000; all interest 1,50,000.
  const t: LoanTerms = { amount: 1200000, ratePct: 12, disbursed: '2026-04', moratoriumMonths: 6, instalments: 12, frequency: 'monthly', style: 'equal-principal', holidayInterest: 'lump' };
  const a = amortization(t);
  it('agrees with its second computation and the hand figures', () => {
    expect(isA(a)).toBe(true);
    if (!isA(a)) return;
    expect(a.totalInterest).toBeCloseTo(150000, 6);
    const sep = a.months.find((m) => m.month === '2026-09')!;
    expect(sep.paid).toBeCloseTo(72000, 6);
    expect(sep.released).toBeCloseTo(72000, 6);
    expect(a.months.find((m) => m.month === '2026-08')!.paid).toBe(0);
    expect(a.months.find((m) => m.month === '2026-10')!.principal).toBeCloseTo(100000, 6);
    expect(a.level).toBeCloseTo(100000, 6);
    // FY 2026-27: the lump 72,000 and six principals of 1 lakh; interest 72,000 + 1% × (12 + … + 7) lakh = 72,000 + 57,000.
    const y = a.years[0];
    expect(y.principal).toBeCloseTo(672000, 6);
    expect(y.interest).toBeCloseTo(129000, 6);
    expect(holidayCheck(t)).toEqual({ added: 72000, base: 1200000 });
  });
});

describe('a loan drawn in stages', () => {
  // ₹10,00,000 at 12%, first drawn April 2026 (60%), 40% more in May; three months' holiday, then 12 EMIs.
  const base: LoanTerms = { amount: 1000000, ratePct: 12, disbursed: '2026-04', moratoriumMonths: 3, instalments: 12, frequency: 'monthly', style: 'emi', draws: [{ month: '2026-05', pct: 40 }] };
  it('pays interest on what is drawn: 6,000 in April, 10,000 in May and June', () => {
    const a = amortization({ ...base, holidayInterest: 'paid' });
    expect(isA(a)).toBe(true);
    if (!isA(a)) return;
    expect(a.months.slice(0, 3).map((m) => m.paid)).toEqual([6000, 10000, 10000].map((x) => expect.closeTo(x, 6)));
    expect(a.months[1].opening).toBeCloseTo(1000000, 6);
  });
  it('adds it: 6,00,000 × 1.01³ + 4,00,000 × 1.01² = 10,26,220.60 when the moratorium ends', () => {
    const a = amortization({ ...base, holidayInterest: 'added' });
    expect(isA(a)).toBe(true);
    if (!isA(a)) return;
    expect(a.months[2].closing).toBeCloseTo(1026220.6, 6);
    expect(a.holiday?.added).toBeCloseTo(26220.6, 6);
    // EMI on 10,26,220.60 over 12 months at 1%: P × r ÷ (1 − 1.01^−12) = 91,177.39 (by hand: 1.01^12 = 1.126825030).
    expect(a.level).toBeCloseTo((1026220.6 * 0.01) / (1 - 1 / 1.12682503013197), 4);
  });
  it('owes it to the moratorium’s end: 6,000 + 10,000 + 10,000 paid in June', () => {
    const a = amortization({ ...base, holidayInterest: 'lump' });
    expect(isA(a)).toBe(true);
    if (!isA(a)) return;
    expect(a.months[2].paid).toBeCloseTo(26000, 6);
    expect(a.months[1].closing).toBeCloseTo(1016000, 6);
  });
  it('asks again for terms past what the schedule works (SIM0\'s walk), never passes them to it', () => {
    expect(loanNeeds({ ...base, instalments: 36000 })).toEqual(['Number of instalments, 50 years at most with the moratorium']);
    expect(loanNeeds({ ...base, ratePct: 100 })).toEqual(['Interest rate (% per year), 60% per year at most']);
  });
  it('asks again for a draw outside the moratorium or shares of 100% or more', () => {
    expect(loanNeeds({ ...base, draws: [{ month: '2026-07', pct: 40 }] }).length).toBe(1);
    expect(loanNeeds({ ...base, draws: [{ month: '2026-05', pct: 100 }] }).length).toBe(1);
    expect(loanNeeds(base)).toEqual([]);
  });
});

import { planStatement, type Definition, type Plan, type ProjectionYear } from '../engine/dscr';
import { fyRange } from '../engine/dscr';
import { borrowerOf, taxOn } from '../engine/tax';

describe('a loan for an asset first put to use when the moratorium ends (A7, T4)', () => {
  // ₹12,00,000 at 12%, drawn April 2026, six months' holiday, 12 equal principals; PBDIT ₹10,00,000 a year, tax 25%.
  // By hand: the holiday's 72,000 is the asset's cost, put to use in October 2026 (182 days to March: a full year),
  // depreciated at 15% written down: 10,800, 9,180, 7,803. FY 2026-27: interest 72,000 + 57,000 = 1,29,000, profit
  // before tax 8,71,000, taxed on 8,71,000 + 72,000 − 10,800 = 9,32,200: 2,33,050 (2,17,750 were it in use).
  // FY 2027-28: interest 21,000, taxed on 9,79,000 − 9,180 = 9,69,820: 2,42,455. FY 2028-29: on 9,92,197: 2,48,049.25.
  const DEF: Definition = { interest: 'term-loans', leases: 'no', years: 'repayment', average: 'totals' };
  const proj: ProjectionYear[] = fyRange('2026-27', 3).map((fy) => ({ fy, pbdit: 1000000, assetIncome: 0, depreciation: 0, nonCash: 0, interestOther: 0, otherLoansInterest: 0, otherLoansPrincipal: 0, existingEmis: 0, taxPct: 25 }));
  const loan = { amount: 1200000, ratePct: 12, disbursed: '2026-04', moratoriumMonths: 6, instalments: 12, frequency: 'monthly', style: 'equal-principal' } as const;
  const tax = (l: object) => (planStatement(proj, { ...loan, ...l }, DEF) as Plan).profit.map((y) => y.tax);
  it('adds the interest back and deducts its depreciation, paid or in one sum, with its second computation', () => {
    expect(tax({})[0]).toBeCloseTo(217750, 6);
    for (const how of ['paid', 'lump', 'added'] as const) {
      const p = planStatement(proj, { ...loan, holidayInterest: how, purpose: 'new-asset' }, DEF) as Plan;
      expect('profit' in p).toBe(true);
      if (how === 'added') continue; // added compounds: 12,00,000 × (1.01⁶ − 1) = 73,824.24 goes to the cost instead
      expect(p.profit.map((y) => y.tax)).toEqual([233050, 242455, 248049.25].map((x) => expect.closeTo(x, 6)));
      expect(p.profit.map((y) => y.beforeUseDepreciation)).toEqual([10800, 9180, 7803].map((x) => expect.closeTo(x, 6)));
    }
  });
  it('takes half the first year’s depreciation when put to use from November', () => {
    const p = planStatement(proj, { ...loan, disbursed: '2026-05', purpose: 'new-asset' }, DEF) as Plan;
    expect(p.profit[0].beforeUseDepreciation).toBeCloseTo(5400, 6);
  });
});

describe('a company on the regular rate (C2)', () => {
  // ₹2 crore at 25%: 50,00,000; surcharge 7% above ₹1 crore, 53,50,000 (relief caps it at 25,00,000 + 1,00,00,000, not met);
  // cess 4%: 55,64,000. At 30%: 60,00,000 × 1.07 × 1.04 = 66,76,800.
  it('taxes by the rates found under its own id', () => {
    expect(taxOn(20000000, borrowerOf('company-25')!)).toBeCloseTo(5564000, 6);
    expect(taxOn(20000000, borrowerOf('company-30')!)).toBeCloseTo(6676800, 6);
  });
});

// ---- The page (C2): the four choices under More options reach the engine, and the default path is unchanged. ----
import { door } from '../site/src/dscr/home-case';
import { preview, withBorrower as withWho, type State as PageState } from '../site/src/dscr/model';

describe('the page: More options (C2)', () => {
  // Fictional case S (home-case.ts) as a company, with a 6-month holiday: ₹12,00,000 at 12%, 60 months in all.
  const base: PageState = (() => { const s = withWho(door('54'), 'company'); return { ...s, loan: { ...s.loan, moratoriumMonths: '6' } }; })();
  const taxLine = (p: ReturnType<typeof preview>) => p.statement?.lines.find((l) => l.id === "tax")?.values ?? [];
  const ids = (p: ReturnType<typeof preview>) => p.assumed.map((a) => a.id);

  it('states the concessional regime, an asset in use and one draw while none is picked', () => {
    const p = preview(base);
    expect(ids(p)).toEqual(expect.arrayContaining(['companyTax', 'loanPurpose', 'oneDraw']));
  });
  it('a regular rate taxes more than the concessional one, and leaves the stated regime', () => {
    const c = preview(base), r = preview({ ...base, companyRegime: 'company-30' });
    expect(ids(r)).not.toContain('companyTax');
    const n = (v: string[]) => v.map((x) => Number(x.replace(/,/g, '')));
    n(taxLine(r)).forEach((t, i) => expect(t).toBeGreaterThanOrEqual(n(taxLine(c))[i]));
    expect(n(taxLine(r)).reduce((a, b) => a + b, 0)).toBeGreaterThan(n(taxLine(c)).reduce((a, b) => a + b, 0));
  });
  it('a new asset puts its moratorium interest and its depreciation on the way to the profit for tax', () => {
    const p = preview({ ...base, loan: { ...base.loan, purpose: 'new-asset' } });
    expect(p.blocked).toBeUndefined();
    const labels = p.statement?.lines.map((l) => l.label) ?? [];
    expect(labels).toContain('Add: moratorium interest paid, part of the new asset’s cost');
    expect(labels).toContain('Less: tax depreciation on that interest');
    expect(ids(p)).not.toContain('loanPurpose');
  });
  it('a later draw and the lump reach the engine; a draw left half typed is asked for again', () => {
    const drawn = preview({ ...base, loan: { ...base.loan, holidayInterest: 'lump', draws: [{ month: '2027-01', pct: '40' }] } });
    expect(drawn.blocked).toBeUndefined();
    expect(drawn.needs).toEqual([]);
    expect(ids(drawn)).not.toContain('oneDraw');
    const half = preview({ ...base, loan: { ...base.loan, draws: [{ month: '2027-01', pct: '' }] } });
    expect(half.needs.join(' ')).toMatch(/later disbursement/);
  });
});
