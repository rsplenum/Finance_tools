/**
 * PR-01, PR-02, PR-06, PR-11 (D-POL-86, D-POL-87): the working capital inside the cost of project, the tenure asked
 * whole, and one promoters' contribution on page 2, the balance sheet and the cash flow. A fictional snack maker.
 *
 * By hand, a full first year: sales ₹150,00,000, variable costs 60% = ₹90,00,000; 30 days of stock, debtors, creditors.
 *   stock 90,00,000 × 30 ÷ 365 = 7,39,726.03; debtors 150,00,000 × 30 ÷ 365 = 12,32,876.71; creditors 7,39,726.03
 *   requirement W = 7,39,726.03 + 12,32,876.71 − 7,39,726.03 = 12,32,876.71
 *   25% = 3,08,219.18, the bank's 75% = 9,24,657.53 (under 20% of the sales, 30,00,000)
 *   fixed assets 10,00,000 + 32,50,000 + 2,00,000 = 44,50,000
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { emisOf } from '../engine/loan';
import { projectReport, workedLimit, workingCapitalAsk } from '../engine/report';
import { reviewSums } from '../engine/report-review';
import { EMPTY, contributionView, inputOf, preview, tenureLine, wcAskView, type ReportState, type ViewTable } from '../site/src/report/model';

const W = 15000000 * 30 / 365, ASSETS = 4450000;
const CASE = {
  ...EMPTY, mode: 'expert', borrower: 'proprietor', purpose: 'new', kind: 'making', cost: { ...EMPTY.cost, building: '10 L', machinery: '32.5 L', furniture: '2 L' },
  salesBy: 'typed', sales: '150 L', sellFrom: '2026-04', monthsToStart: '0', variablePct: '60', fixed: '30 L', fixedGrowth: '5', drawings: '1 L', salesGrowth: '6',
  loan: { ...EMPTY.loan, amount: '25 L', ratePct: '10', disbursed: 'Apr 2026', moratoriumMonths: '11', repayment: 'emi', holidayInterest: 'paid' }, tenure: '108', wcBy: 'typed', wcLimit: '9,24,657.53', wcRate: '10', security: 'neither',
  days: { stock: '30', debtors: '30', creditors: '30' }, doc: { name: 'Meera Foods', activity: 'Roasted snacks', address: 'Example village, Nashik', lender: '', preparedBy: '' },
} as ReportState;
const worked = (s: ReportState) => { const r = projectReport(inputOf(s)); if (!('finance' in r)) throw new Error(JSON.stringify(r).slice(0, 300)); return r; };

describe('working capital in the cost of project (PR-01, PR-06)', () => {
  it('a term loan with a cash-credit limit: the 25% margin in the cost, the limit beside the means, both in the exposure', () => {
    const r = worked(CASE);
    expect(r.workingCapital).toMatchObject({ composite: false });
    expect(r.workingCapital.margin).toBeCloseTo(W / 4, 0);
    expect(r.finance.wcLoan).toBe(0);
    expect(r.finance.total).toBeCloseTo(ASSETS + W / 4, 0);
    expect(r.finance.promoter).toBeCloseTo(ASSETS + W / 4 - 2500000, 0);
    expect(r.exposure.total).toBeCloseTo(2500000 + 924657.53, 2);
  });
  it('a limit under the bank’s 75% leaves the rest to the promoters', () => {
    expect(worked({ ...CASE, wcLimit: '5 L' }).workingCapital.margin).toBeCloseTo(W - 500000, 2);
  });
  it('PMEGP and Mudra: the whole requirement in the cost, the working-capital loan among the means', () => {
    const r = worked({ ...CASE, scheme: 'mudra', loan: { ...CASE.loan, amount: '6 L' }, wcLimit: '4 L' } as ReportState);
    expect(r.workingCapital.composite).toBe(true);
    expect(r.finance.wcLoan).toBe(400000);
    expect(r.finance.total).toBeCloseTo(ASSETS + W, 2);
    expect(r.finance.promoter).toBeCloseTo(ASSETS + W - 600000 - 400000, 2);
  });
  it('the worked limit is 75% of the requirement, or 20% of the sales when that is lower', () => {
    expect(workedLimit(inputOf(CASE))!.limit).toBeCloseTo(924657.53, 2);
    // 120 days of debtors: 75% × 49,31,506.85 = 36,98,630.14, over 20% of 150,00,000 = 30,00,000.
    expect(workedLimit(inputOf({ ...CASE, days: { stock: '30', debtors: '120', creditors: '30' } }))!.limit).toBeCloseTo(3000000, 2);
  });
  it('the answers alone give what the whole report gives, before it can be worked', () => {
    for (const s of [CASE, { ...CASE, wcLimit: '5 L' }, { ...CASE, scheme: 'mudra', loan: { ...CASE.loan, amount: '6 L' }, wcLimit: '4 L' } as ReportState]) {
      const r = worked(s), ask = workingCapitalAsk(inputOf(s))!;
      expect(ask.need).toBeCloseTo(W, 2);
      expect(ask.inCost).toBeCloseTo(r.workingCapital.inCost, 2);
      expect(reviewSums(inputOf(s)).own!.amount).toBeCloseTo(r.finance.promoter, 0);
      expect(wcAskView(s)).toBeDefined();
    }
  });
});

describe('one promoters’ contribution on every page (PR-11)', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date('2026-04-15T10:00:00Z')); });
  afterEach(() => { vi.useRealTimers(); });
  const table = (s: ReportState, id: string): ViewTable => { const t = preview(s).view?.tables.find((x) => x.id === id); if (!t) throw new Error(`no ${id}`); return t; };
  const first = (t: ViewTable, label: RegExp) => t.rows.find((r) => label.test(r.label) && r.n?.length)?.n?.[0];
  for (const cash of ['', '5 L'])
    it(`with ${cash || 'no'} extra cash, page 2, the balance sheet and the cash flow say one figure`, () => {
      const s = { ...CASE, cashAtStart: cash } as ReportState, r = worked(s), own = ASSETS + W / 4 - 2500000;
      expect(first(table(s, 'finance'), /^Promoters’ contribution/)).toBeCloseTo(own, 0);
      for (const id of ['bs', 'cf']) {
        expect(first(table(s, id), /^Promoters’ contribution/), id).toBeCloseTo(own, 0);
        expect(first(table(s, id), /^Additional cash buffer/), id).toBe(cash ? 500000 : undefined);
      }
      // The buffer never enters the cost of project nor the contribution's share of it.
      expect(r.finance.total).toBeCloseTo(ASSETS + W / 4, 0);
      expect(r.finance.capital).toBeCloseTo(own + (cash ? 500000 : 0), 0);
    });
  it('the ledger on the loan step is the cost less every other source', () => {
    const v = contributionView({ ...CASE, scheme: 'other', otherScheme: 'custom', subsidy: '3 L', unsecured: '2 L' } as ReportState)!;
    // 44,50,000 + 3,08,219.18 = 47,58,219.18; less 25,00,000, 3,00,000 and 2,00,000 = 17,58,219.18.
    expect(JSON.stringify(v)).toContain('47,58,219');
    expect(JSON.stringify(v)).toContain('17,58,219');
  });
});

describe('the tenure asked whole (PR-02)', () => {
  it('108 months with 11 of moratorium is 97 EMIs, said under the box', () => {
    expect(emisOf(inputOf(CASE).loan)).toBe(97);
    expect(tenureLine(CASE)).toBe('11 months moratorium + 97 monthly EMIs');
    expect(inputOf(CASE).loan.tenureMonths).toBe(108);
  });
  it('a tenure that leaves under 12 months to repay in is refused with its reason, never worked', () => {
    const s = { ...CASE, tenure: '22' };
    expect(tenureLine(s)).toBeUndefined();
    const r = projectReport(inputOf(s));
    expect(r).toHaveProperty('needs');
    expect(JSON.stringify(r)).toContain('at least 12 months longer than the moratorium');
    expect(projectReport(inputOf({ ...CASE, tenure: '23' }))).toHaveProperty('finance');
  });
});
