/**
 * T6 (LAW1c, s.43B of the Income-tax Act 1961; s.37(2) of the 2025 Act): taxes, duties and the employer's PF and gratuity
 * dues unpaid at the return's date are deducted only in the year they are paid. One sum, the year it is for and the year
 * paid (or 'later', after the years shown), through the one shared `duesAddBack` (engine/tax.ts) in every tool that taxes
 * a profit: the DSCR, the project report, the CMA's years ahead and the cash-credit projections; worked again by
 * `duesCheck` (engine/dscr-check.ts) as the change in the balance unpaid at each year's end. Each case worked by hand
 * below (model-worked, fictional). A firm is taxed 31.2% (30% and 4% cess, no surcharge below ₹1 crore of income).
 */
import { describe, it, expect } from 'vitest';
import { planStatement, type Definition, type Plan, type ProjectionYear } from '../engine/dscr';
import { projectReport, type Report } from '../engine/report';
import { projectAhead, type Ahead } from '../engine/cma-ahead';
import type { CmaInput, Figures } from '../engine/cma';
import { project, type Projection } from '../engine/projections';
import { duesAddBack, duesNeeds, type Dues } from '../engine/tax';
import { duesCheck } from '../engine/dscr-check';
import { duesLaw } from '../engine/laws';
import { CASE_R } from './report.test';
import { CASE_Q } from './proj-cases';

const L = 100000;
const FIRM = 0.312;
const FYS = ['2026-27', '2027-28', '2028-29'];

describe('the shared rule, both ways', () => {
  const d: Dues = { amount: 2 * L, owed: '2026-27', paid: '2028-29' };
  it('back in the year it is for, off in the year paid, nil between and after', () => {
    // Unpaid at the year's end: 2025-26 nil, 2026-27 ₹2,00,000, 2027-28 ₹2,00,000, 2028-29 nil (paid), 2029-30 nil.
    const want = [0, 2 * L, 0, -2 * L, 0];
    const years = ['2025-26', ...FYS, '2029-30'];
    expect(years.map((fy) => duesAddBack(fy, d))).toEqual(want);
    expect(years.map((fy) => duesCheck(fy, d))).toEqual(want);
  });
  it('paid after the years shown: back once, never off', () => {
    const later: Dues = { amount: 2 * L, owed: '2026-27', paid: 'later' };
    expect(FYS.map((fy) => duesAddBack(fy, later))).toEqual([2 * L, 0, 0]);
    expect(FYS.map((fy) => duesCheck(fy, later))).toEqual([2 * L, 0, 0]);
  });
  it('asks what is missing, and takes nothing until whole', () => {
    expect(duesNeeds(undefined)).toEqual([]);
    expect(duesNeeds({ amount: 2 * L })).toEqual(['The year the unpaid dues are for', 'The year the unpaid dues are paid']);
    expect(duesNeeds({ amount: 0, owed: '2026-27', paid: '2027-28' })).toEqual(['The dues unpaid at the return’s date, as a figure above nil']);
    expect(duesNeeds({ amount: 2 * L, owed: '2027-28', paid: '2026-27' })).toEqual(['The year the unpaid dues are paid, after the year they are for']);
    for (const half of [{ amount: 2 * L, owed: '2026-27' }, { amount: 2 * L, owed: '2027-28', paid: '2027-28' }, { amount: NaN, owed: '2026-27', paid: '2027-28' }])
      expect(FYS.map((fy) => duesAddBack(fy, half))).toEqual([0, 0, 0]);
  });
});

describe('the T6 law (engine/laws.ts) bites', () => {
  const d: Dues = { amount: 2 * L, owed: '2026-27', paid: '2027-28' };
  const at = (xs: number[]) => xs.map((added, i) => ({ fy: FYS[i], added }));
  it('passes the right series, and one owed in the year before the years', () => {
    expect(duesLaw(at([2 * L, -2 * L, 0]), d)).toEqual([]);
    expect(duesLaw(at([-2 * L, 0, 0]), { amount: 2 * L, owed: '2025-26', paid: '2026-27' })).toEqual([]);
    expect(duesLaw(at([2 * L, 0, 0]), { ...d, paid: 'later' })).toEqual([]);
  });
  it('flags a deduction in the year they are for, one never made, and any without dues', () => {
    expect(duesLaw(at([0, 0, 0]), d).map((b) => b.rule)).toEqual(['T6']);
    expect(duesLaw(at([2 * L, 0, 0]), d).map((b) => b.fy)).toEqual(['2027-28', '2028-29']);
    expect(duesLaw(at([0, 5, 0]), undefined).length).toBeGreaterThan(0);
  });
});

describe('the DSCR (a firm)', () => {
  // Three years of PBDIT ₹30,00,000 and depreciation ₹1,00,000; ₹2,00,000 of GST and PF unpaid at the return's date for
  // 2026-27, paid in 2027-28. The tax sees 2026-27's profit + 2,00,000 (tax up 2,00,000 × 31.2% = ₹62,400) and
  // 2027-28's − 2,00,000 (down ₹62,400); 2028-29 as booked. Over the three years the tax is the same.
  const base: ProjectionYear[] = FYS.map((fy) => ({
    fy, pbdit: 30 * L, assetIncome: 0, depreciation: L, nonCash: 0, interestOther: 0, leaseRentals: 0, otherLoansInterest: 0,
    otherLoansPrincipal: 0, existingEmis: 0, taxBy: 'firm',
  }));
  const def: Definition = { interest: 'term-loans', leases: 'no', years: 'repayment', average: 'totals' };
  const loan = { amount: 20 * L, ratePct: 10, disbursed: '2026-04', moratoriumMonths: 0, instalments: 36, frequency: 'monthly', style: 'emi' } as const;
  const dues: Dues = { amount: 2 * L, owed: '2026-27', paid: '2027-28' };
  const none = planStatement(base, loan, def) as Plan;
  const plan = planStatement(base.map((y) => ({ ...y, dues })), loan, def) as Plan;
  it('adds ₹2,00,000 back in the year it is for and takes it off in the year paid', () => {
    expect(plan.profit.map((p) => p.duesAdded)).toEqual([2 * L, -2 * L, 0]);
    expect(plan.profitTotal?.duesAdded).toBe(0);
    plan.profit.forEach((p, i) => {
      expect(p.pbt).toBeCloseTo(none.profit[i].pbt, 6);
      expect(p.taxProfit).toBeCloseTo(p.pbt + [2 * L, -2 * L, 0][i], 6);
      expect(p.tax).toBeCloseTo((p.pbt + [2 * L, -2 * L, 0][i]) * FIRM, 4);
    });
  });
  it('moves the tax by ₹62,400 each way, and the three years’ tax not at all', () => {
    expect(plan.profit[0].tax - none.profit[0].tax).toBeCloseTo(62400, 4);
    expect(plan.profit[1].tax - none.profit[1].tax).toBeCloseTo(-62400, 4);
    expect(plan.profit[2].tax).toBeCloseTo(none.profit[2].tax, 6);
    expect(plan.profitTotal!.tax).toBeCloseTo(none.profitTotal!.tax, 4);
  });
  it('the same sum on one year only reads the same', () => {
    const one = planStatement(base.map((y, i) => (i === 2 ? { ...y, dues } : y)), loan, def) as Plan;
    expect(one.profit.map((p) => p.duesAdded)).toEqual([2 * L, -2 * L, 0]);
  });
  it('paid after the years shown: the tax up ₹62,400 in 2026-27 alone', () => {
    const later = planStatement(base.map((y) => ({ ...y, dues: { ...dues, paid: 'later' } })), loan, def) as Plan;
    expect(later.profit.map((p) => p.duesAdded)).toEqual([2 * L, 0, 0]);
    expect(later.profitTotal!.tax - none.profitTotal!.tax).toBeCloseTo(62400, 4);
  });
  it('asks the year paid before it works', () => {
    const asked = planStatement(base.map((y) => ({ ...y, dues: { amount: 2 * L, owed: '2026-27' } })), loan, def);
    expect('needs' in asked && asked.needs).toContain('The year the unpaid dues are paid');
  });
  it('dues first, then the partners’ book profit, as the Act works it', () => {
    // PBDIT ₹8,00,000 (after the partners' pay of ₹12,00,000), so a profit before tax of a few lakh. In 2027-28 the book
    // profit is the profit − 2,00,000 + the 12,00,000 paid; the pay allowed is 90% of the first 6,00,000 and 60% of the
    // rest (never below 3,00,000), and the pay above it goes back. Worked here from the profit alone:
    const low = base.map((y) => ({ ...y, pbdit: 8 * L, partners: { pay: 12 * L }, dues }));
    const p = planStatement(low, loan, def) as Plan;
    const allowed = (bp: number) => Math.max(3 * L, bp <= 6 * L ? 0.9 * bp : 5.4 * L + 0.6 * (bp - 6 * L));
    p.profit.forEach((y, i) => {
      const adj = [2 * L, -2 * L, 0][i], bp = y.pbt + adj + 12 * L, back = Math.max(0, 12 * L - allowed(bp));
      expect(y.duesAdded).toBe(adj);
      expect(y.partnersAdded).toBeCloseTo(back, 4);
      expect(y.taxProfit).toBeCloseTo(y.pbt + adj + back, 4);
    });
    // In 2027-28 the order shows: without the dues the book profit is ₹2,00,000 higher and its limit
    // clears the ₹12,00,000 paid, so nothing goes back; with them the lower book profit's limit does not.
    const nodues = planStatement(low.map(({ dues: _, ...y }) => y), loan, def) as Plan;
    const y2 = nodues.profit[1];
    expect(y2.partnersAdded).toBeCloseTo(Math.max(0, 12 * L - allowed(y2.pbt + 12 * L)), 4);
    expect(y2.partnersAdded).toBe(0);
    expect(p.profit[1].partnersAdded).toBeGreaterThan(0);
  });
});

describe('the project report (case R, a firm)', () => {
  // ₹2,00,000 unpaid at the return's date for 2026-27 (case R's first year), paid in 2027-28: year 1's tax is 31.2% of its
  // profit + 2,00,000, year 2's of its profit − 2,00,000 (case R has no loss to set off in either).
  const r = projectReport({ ...CASE_R, dues: { amount: 2 * L, owed: '2026-27', paid: '2027-28' } }) as Report;
  const r0 = projectReport(CASE_R) as Report;
  it('years 1 and 2 by hand', () => {
    expect(r.years.map((y) => y.duesAdded)).toEqual([2 * L, -2 * L, 0, 0, 0]);
    expect(r.years[0].pbt).toBeCloseTo(1677916.67, 2);
    expect(r.years[0].tax).toBeCloseTo((1677916.67 + 2 * L) * FIRM, 1);
    expect(r.years[1].tax).toBeCloseTo((r.years[1].pbt - 2 * L) * FIRM, 1);
    // Case R's first year's tax without the dues is ₹5,23,510 (tests/partners.test.ts): up 62,400 to ₹5,85,910.
    expect(r0.years[0].tax).toBeCloseTo(523510, 1);
    expect(r.years[0].tax).toBeCloseTo(585910, 1);
  });
});

describe('the CMA’s years ahead (case M, a firm)', () => {
  // Case M (tests/partners.test.ts): profit before tax 2026-27 ₹13,90,000 and 2027-28 ₹16,15,000, sales of 121 L.
  // ₹1,00,000 for 2026-27 paid in 2027-28: tax (13,90,000 + 1,00,000) × 31.2% = ₹4,64,880, then (16,15,000 − 1,00,000)
  // × 31.2% = ₹4,72,680. For the books' year 2025-26, paid in 2026-27: (13,90,000 − 1,00,000) × 31.2% = ₹4,02,480, then
  // 16,15,000 × 31.2% = ₹5,03,880.
  const M: Figures = {
    sales: 100, otherIncome: 1, materials: 60, otherDirect: 10, employees: 8, sga: 6, depreciation: 2, wcInterest: 2, tlInterest: 1,
    tax: 3, drawings: 3, capital: 20, reserves: 10, promoterLoans: 5, termLoans: 10, tlDue12: 2, bankWc: 20, creditors: 15, otherCl: 5,
    netBlock: 18, nonCurrent: 2, stock: 24, debtors: 20, cash: 17, otherCa: 4,
  } as Figures;
  const a3 = Object.fromEntries(Object.entries(M).map(([k, v]) => [k, Math.round(v * L)])) as Figures;
  const x: CmaInput = { startYear: 2026, existingLimit: 20 * L, figures: { a3 }, taxBy: 'firm' };
  it('dues for the first year ahead', () => {
    const a = projectAhead({ ...x, dues: { amount: L, owed: '2026-27', paid: '2027-28' } }, 121 * L) as Ahead;
    expect(a.dues).toEqual({ est: L, proj: -L });
    expect([a.figures.est?.tax, a.figures.proj?.tax]).toEqual([464880, 472680]);
  });
  it('dues for the books’ year, paid in the first year ahead', () => {
    const a = projectAhead({ ...x, dues: { amount: L, owed: '2025-26', paid: '2026-27' } }, 121 * L) as Ahead;
    expect(a.dues).toEqual({ est: -L, proj: 0 });
    expect([a.figures.est?.tax, a.figures.proj?.tax]).toEqual([402480, 503880]);
  });
});

describe('the projections (case Q, a firm)', () => {
  // ₹1,00,000 for the first year ahead, paid in the second: each year's tax is 31.2% of its own profit + the add-back,
  // rounded to the rupee (no loss in case Q's years ahead).
  const q0 = project(CASE_Q) as Projection;
  const fys = q0.years.filter((y) => y.kind !== 'audited' && y.kind !== 'unaudited').map((y) => y.fy);
  const p = project({ ...CASE_Q, dues: { amount: L, owed: fys[0], paid: fys[1] } }) as Projection;
  const ahead = p.years.filter((y) => y.kind !== 'audited' && y.kind !== 'unaudited');
  it('adds back ₹1,00,000, then takes it off, and taxes each year so', () => {
    expect(p.losses).toBeUndefined();
    const want = fys.map((_, i) => [L, -L][i] ?? 0);
    expect(fys.map((fy) => p.dues?.[fy] ?? 0)).toEqual(want);
    ahead.forEach((y, i) => expect(y.f.tax).toBe(Math.round((y.pbt + want[i]) * FIRM)));
  });
});
