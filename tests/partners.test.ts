/**
 * T13 (LAW1b): a firm's partners' pay and interest, the part beyond the Act's limits added back before the tax, through
 * the one shared `partnersAddBack` in every tool that taxes a firm: the DSCR, the project report, the CMA's years ahead
 * and the cash-credit projections. Each case worked by hand below (model-worked, fictional; the limits from
 * engine/data/tax.json `partners`: interest at most 12% a year simple; pay at most 90% of the first ₹6,00,000 of book
 * profit and 60% of the rest, never below ₹3,00,000; book profit = profit + pay + the interest beyond the limit).
 */
import { describe, it, expect } from 'vitest';
import { planStatement, type Definition, type Plan, type ProjectionYear } from '../engine/dscr';
import { projectReport, type Report } from '../engine/report';
import { projectAhead, type Ahead } from '../engine/cma-ahead';
import type { CmaInput, Figures } from '../engine/cma';
import { project, type Projection } from '../engine/projections';
import { borrowerOf, taxOn } from '../engine/tax';
import { CASE_R } from './report.test';
import { CASE_Q } from './proj-cases';

const L = 100000;
const FIRM = borrowerOf('firm')!;

describe('the DSCR', () => {
  // Three years of PBDIT ₹30,00,000 and depreciation ₹1,00,000; a firm paying its partners ₹9,00,000 and ₹1,50,000 of
  // interest at 15%. The capital is 1,50,000 × 100 ÷ 15 = ₹10,00,000, so 12% allows ₹1,20,000: ₹30,000 beyond. The book
  // profit is far above ₹6,00,000 (about ₹36.6 lakh), so its limit (about ₹23.7 lakh) is above the ₹9,00,000 paid: only
  // the ₹30,000 goes back. The tax is the firm's 31.2% (30% and 4% cess, no surcharge below ₹1 crore) on the profit + 30,000.
  const proj: ProjectionYear[] = ['2026-27', '2027-28', '2028-29'].map((fy) => ({
    fy, pbdit: 30 * L, assetIncome: 0, depreciation: L, nonCash: 0, interestOther: 0, leaseRentals: 0, otherLoansInterest: 0,
    otherLoansPrincipal: 0, existingEmis: 0, taxBy: 'firm', partners: { pay: 9 * L, interest: 1.5 * L, ratePct: 15 },
  }));
  const def: Definition = { interest: 'term-loans', leases: 'no', years: 'repayment', average: 'totals' };
  const loan = { amount: 20 * L, ratePct: 10, disbursed: '2026-04', moratoriumMonths: 0, instalments: 36, frequency: 'monthly', style: 'emi' } as const;
  const plan = planStatement(proj, loan, def) as Plan;
  it('adds back the ₹30,000 of interest beyond 12% each year, and taxes it', () => {
    expect(plan.profit.map((p) => p.partnersAdded)).toEqual([30000, 30000, 30000]);
    for (const p of plan.profit) {
      expect(p.taxProfit).toBeCloseTo(p.pbt + 30000, 6);
      expect(p.tax).toBeCloseTo((p.pbt + 30000) * 0.312, 4);
    }
    expect(plan.profitTotal?.partnersAdded).toBe(90000);
  });
  it('adds nothing for a company, nor with nothing given', () => {
    const co = planStatement(proj.map((y) => ({ ...y, taxBy: 'company' })), loan, def) as Plan;
    expect(co.profit.map((p) => p.partnersAdded)).toEqual([0, 0, 0]);
    const none = planStatement(proj.map(({ partners: _, ...y }) => y), loan, def) as Plan;
    expect(none.profit.map((p) => p.partnersAdded)).toEqual([0, 0, 0]);
  });
});

describe('the project report (case R, a firm)', () => {
  // Case R's year 1 profit before tax is ₹16,77,916.67 (tests/report.test.ts). Partners paid ₹6,00,000 and ₹1,20,000 of
  // interest at 18%: the capital is ₹6,66,666.67, 12% allows ₹80,000, so ₹40,000 is beyond. Book profit 16,77,916.67 +
  // 6,00,000 + 40,000 = ₹23,17,916.67; the pay limit 5,40,000 + 60% × 17,17,916.67 = ₹15,70,750, above the ₹6,00,000
  // paid. So ₹40,000 goes back: taxed ₹17,17,916.67, tax at 31.2% ₹5,35,990.00 (was ₹5,23,510).
  const r = projectReport({ ...CASE_R, partners: { pay: 6 * L, interest: 1.2 * L, ratePct: 18 } }) as Report;
  it('year 1 by hand', () => {
    expect(r.plan.profit[0].pbt).toBeCloseTo(1677916.67, 2);
    expect(r.plan.profit[0].partnersAdded).toBeCloseTo(40000, 6);
    expect(r.years[0].tax).toBeCloseTo(535990, 1);
  });
});

describe('the CMA’s years ahead (case M, a firm)', () => {
  // Case M (tests/cma-ahead.test.ts): profit before tax 2026-27 ₹13,90,000 and 2027-28 ₹16,15,000, with sales of 121 L.
  // Partners paid ₹30,00,000, no interest. 2026-27: book profit 43,90,000; limit 5,40,000 + 60% × 37,90,000 =
  // ₹28,14,000; ₹1,86,000 beyond. Taxed 15,76,000 at 31.2%: ₹4,91,712. 2027-28: book profit 46,15,000; limit 5,40,000 +
  // 60% × 40,15,000 = ₹29,49,000; ₹51,000 beyond. Taxed 16,66,000 at 31.2%: ₹5,19,792.
  const M: Figures = {
    sales: 100, otherIncome: 1, materials: 60, otherDirect: 10, employees: 8, sga: 6, depreciation: 2, wcInterest: 2, tlInterest: 1,
    tax: 3, drawings: 3, capital: 20, reserves: 10, promoterLoans: 5, termLoans: 10, tlDue12: 2, bankWc: 20, creditors: 15, otherCl: 5,
    netBlock: 18, nonCurrent: 2, stock: 24, debtors: 20, cash: 17, otherCa: 4,
  } as Figures;
  const a3 = Object.fromEntries(Object.entries(M).map(([k, v]) => [k, Math.round(v * L)])) as Figures;
  const x: CmaInput = { startYear: 2026, existingLimit: 20 * L, figures: { a3 }, taxBy: 'firm', partners: { pay: 30 * L } };
  const a = projectAhead(x, 121 * L) as Ahead;
  it('by hand', () => {
    expect(a.partners).toEqual({ est: 186000, proj: 51000 });
    expect([a.figures.est?.tax, a.figures.proj?.tax]).toEqual([491712, 519792]);
  });
});

describe('the projections (case Q, a firm)', () => {
  // Partners' interest ₹1,50,000 at 18%, no pay: the capital is ₹8,33,333.33, 12% allows ₹1,00,000, so ₹50,000 beyond in
  // every year ahead; each year's tax is the firm's on its profit + 50,000 (no loss in case Q's years ahead).
  const p = project({ ...CASE_Q, partners: { interest: 1.5 * L, ratePct: 18 } }) as Projection;
  const ahead = p.years.filter((y) => y.kind !== 'audited' && y.kind !== 'unaudited');
  it('adds back ₹50,000 a year ahead, and taxes it', () => {
    expect(p.losses).toBeUndefined();
    expect(Object.values(p.partners ?? {})).toEqual([50000, 50000, 50000, 50000]);
    for (const y of ahead) expect(y.f.tax).toBe(Math.round(taxOn(y.pbt + 50000, FIRM)));
  });
});
