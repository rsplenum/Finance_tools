/**
 * DSCR8f: the project report's draws in stages and a holiday's interest paid in one sum at its end (A8), and a company's
 * regular rate picked on the report, the CMA and the projections (Q2, C2). Every figure is worked a second way here by
 * hand (rule 15): the interest as amount × 10% ÷ 12 × months, the schedule's balance falling ₹41,666.67 a month (₹25,00,000
 * over 60), the tax at the Finance Act's rate and cess. Fictional cases only (D-BIZ-02).
 */
import { describe, expect, it } from 'vitest';
import { projectReport, type Report, type ReportInput } from '../engine/report';
import { COMPANY_TAX, taxByWho, withTaxedAsBooked } from '../engine/tax';
import { assumptionsOf, inputOf, viewOf, EMPTY, type ReportState } from '../site/src/report/model';
import { CASE_R } from './report.test';

const r = 0.1 / 12, AMOUNT = 2500000, EACH = AMOUNT / 60;
// The NEW case of tests/idc.test.ts: drawn 2026-04, sales from 2026-07, a holiday of three months to the first sale.
const NEW: ReportInput = { ...CASE_R, monthsToStart: 3, loan: { ...CASE_R.loan, moratoriumMonths: 3, tenureMonths: 63 } };
const run = (x: ReportInput) => projectReport(x) as Report;
const withLoan = (l: Partial<ReportInput['loan']>) => run({ ...NEW, loan: { ...NEW.loan, ...l } });

function addsUp(rep: Report) {
  const v = viewOf(rep);
  for (const id of ['cost', 'finance'] as const) {
    const t = v.tables.find((x) => x.id === id)!, rows = t.rows.slice(0, t.rows.findIndex((x) => x.kind === 'total'));
    expect(rows.reduce((a, x) => a + (x.n?.[0] ?? 0), 0)).toBeCloseTo(t.rows.find((x) => x.kind === 'total')!.n![0] as number, 2);
  }
}

describe('a moratorium interest paid in one sum at its end (A8)', () => {
  const paid = run(NEW);
  it('paid before the first sale, it is paid from the cost, as interest paid is: the same report as paid each month', () => {
    const lump = withLoan({ holidayInterest: 'lump' });
    // By hand: three months on ₹25,00,000 at 10%: 25,00,000 × 10% ÷ 12 × 3 = ₹62,500, the partners' to bring.
    expect(lump.idc.way).toBe('lump');
    expect(lump.idc.total).toBeCloseTo(AMOUNT * r * 3, 2);
    expect(lump.idc.promoters).toBeCloseTo(62500, 2);
    expect(lump.idc.loan).toBe(0);
    expect(lump.projectCost).toBeCloseTo(paid.projectCost, 2);
    // Year 1's debt service holds no sum the cost already paid: interest July to March on the balance falling ₹41,666.67 a
    // month, 10% ÷ 12 × (25,00,000 × 9 − 41,666.67 × (0 + 1 + … + 8)) = ₹1,75,000, and nine instalments, ₹3,75,000.
    const hand = r * (AMOUNT * 9 - EACH * 36) + EACH * 9;
    expect(lump.years[0].principal + lump.years[0].tlInterest).toBeCloseTo(hand, 2);
    expect(lump.years[0].tax).toBeCloseTo(paid.years[0].tax, 2);
    addsUp(lump);
  });

  it('paid after the first sale, the loan carries what is owed at the sale and the business pays it all in the sum', () => {
    const lump = withLoan({ holidayInterest: 'lump', moratoriumMonths: 6, tenureMonths: 66 });
    // By hand: April to June owed before the sale, ₹62,500, funds the cost on the loan; July to September owed after it,
    // ₹62,500 more; the sum in September is ₹1,25,000. No interest on what is owed.
    expect(lump.idc.way).toBe('lump');
    expect(lump.idc.loan).toBeCloseTo(AMOUNT * r * 3, 2);
    expect(lump.idc.later).toBeCloseTo(AMOUNT * r * 3, 2);
    expect(lump.idc.promoters).toBe(0);
    expect(lump.finance.interestAdded).toBeCloseTo(62500, 2);
    expect(lump.projectCost).toBeCloseTo(paid.projectCost, 2);
    // Year 1's cash to the bank: the sum ₹1,25,000; six instalments, ₹2,50,000; interest October to March,
    // 10% ÷ 12 × (25,00,000 × 6 − 41,666.67 × 15) = ₹1,19,791.67: ₹4,94,791.67 in all.
    const y = lump.years[0], interestPaid = r * (AMOUNT * 6 - EACH * 15);
    expect(y.principal).toBeCloseTo(AMOUNT * r * 6 + EACH * 6, 2);
    expect(y.principal + y.tlInterest - y.interestAdded).toBeCloseTo(AMOUNT * r * 6 + EACH * 6 + interestPaid, 2);
    // The tax deducts the interest after the sale only, the July to September sum as it is paid: the part before the sale
    // is in the assets' cost. So the profit the tax sees is the paid case's, less the interest after the sale beyond it:
    // (62,500 + 1,19,791.67) − 1,75,000 = ₹7,291.67.
    expect(y.released).toBeCloseTo(62500, 2);
    expect(paid.years[0].taxProfit - y.taxProfit).toBeCloseTo(AMOUNT * r * 3 + interestPaid - 175000, 2);
    addsUp(lump);
  });

  it('the page and the paper say the sum, never “added to the loan”', () => {
    const lump = withLoan({ holidayInterest: 'lump', moratoriumMonths: 6, tenureMonths: 66 });
    const cost = viewOf(lump).tables.find((t) => t.id === 'pl');
    const labels = cost?.rows.map((x) => x.label).join(' | ') ?? '';
    expect(labels).toContain('moratorium interest owed on the loan');
    expect(labels).not.toContain('interest added to the loan');
  });
});

describe('a loan drawn in stages (A8)', () => {
  it('each draw bears interest from its month; the cost and its finance add up', () => {
    const paid = run(NEW);
    const d = withLoan({ holidayInterest: 'lump', moratoriumMonths: 6, draws: [{ month: '2026-06', pct: 40 }] });
    // By hand: ₹15,00,000 from April and ₹10,00,000 from June, before the July sale:
    // 15,00,000 × 10% ÷ 12 × 3 + 10,00,000 × 10% ÷ 12 × 1 = 37,500 + 8,333.33 = ₹45,833.33.
    const before = 1500000 * r * 3 + 1000000 * r;
    expect(d.idc.total).toBeCloseTo(before, 2);
    // July to September on the whole loan, ₹62,500, owed till the sum.
    expect(d.idc.later).toBeCloseTo(AMOUNT * r * 3, 2);
    // The cost is lower than the paid case's by what the later draw saved: 62,500 − 45,833.33 = ₹16,666.67.
    expect(paid.projectCost - d.projectCost).toBeCloseTo(AMOUNT * r * 3 - before, 2);
    addsUp(d);
  });

  it('the page reads the draws typed, and only with a moratorium', () => {
    const s: ReportState = { ...EMPTY, loan: { ...EMPTY.loan, amount: '25,00,000', moratoriumMonths: '6', draws: [{ month: '2026-06', pct: '40' }] } };
    expect(inputOf(s).loan.draws).toEqual([{ month: '2026-06', pct: 40 }]);
    expect(inputOf({ ...s, loan: { ...s.loan, moratoriumMonths: '0' } }).loan.draws).toBeUndefined();
  });

  it('a draw outside the moratorium is asked again, never taken', () => {
    const d = projectReport({ ...NEW, loan: { ...NEW.loan, moratoriumMonths: 6, tenureMonths: 66, draws: [{ month: '2027-06', pct: 40 }] } });
    expect('needs' in d && d.needs.some((n) => n.startsWith('The term loan: '))).toBe(true);
  });
});

describe('a company’s regular rate (Q2, C2)', () => {
  it('the picker sets who is taxed, the concessional rate unless a regular one is picked', () => {
    expect(taxByWho('company', 'company-25')).toBe('company-25');
    expect(taxByWho('company', 'concessional')).toBe('company');
    expect(taxByWho('company')).toBe('company');
    expect(taxByWho('firm', 'company-25')).toBe('firm');
  });

  it('the report taxes at the rate picked', () => {
    // By hand, under ₹1 crore of profit: the regular 25% with the 4% cess, 25 × 1.04 = 26%; the concessional 22% with its
    // 10% surcharge and the cess, 22 × 1.10 × 1.04 = 25.168%.
    for (const [who, rate] of [['company-25', 0.25 * 1.04], ['company', 0.22 * 1.1 * 1.04]] as const) {
      const rep = run({ ...CASE_R, taxBy: who });
      for (const y of rep.years) expect(y.tax).toBeCloseTo(Math.max(0, y.taxProfit) * rate, 2);
    }
  });

  it('the stated rate is said while none is picked, and dropped when one is', () => {
    const co: ReportState = { ...EMPTY, borrower: 'company' };
    expect(assumptionsOf(co).map((a) => a.id)).toContain('companyTax');
    expect(assumptionsOf({ ...co, companyRegime: 'company-25' }).map((a) => a.id)).not.toContain('companyTax');
    expect(inputOf({ ...co, companyRegime: 'company-25' }).taxBy).toBe('company-25');
    // The CMA and the projections say it beside the tax rule, through one function.
    expect(withTaxedAsBooked([{ id: 'tax' }], 'tax', 0, 'company').map((a) => a.id)).toContain(COMPANY_TAX.id);
    expect(withTaxedAsBooked([{ id: 'tax' }], 'tax', 0, 'company-25').map((a) => a.id)).not.toContain(COMPANY_TAX.id);
  });
});
