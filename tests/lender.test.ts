/**
 * DSCR as lenders test it (D1) on fictional case L: case A's projections and loan (tests/dscr.test.ts) with sales of
 * 25, 30, 32 and 32 lakh. Worked outside the engine (a short script of plain arithmetic, its base matching case A's
 * 1.4519) and the first year of each line again by hand below: model-worked, not yet golden (D-BIZ-02).
 */
import { describe, it, expect } from 'vitest';
import { planStatement, type Definition, type Plan, type ProjectionYear } from '../engine/dscr';
import { auditedYear, cashCheck, promotersRepaid, stressTests, wcPctFrom, type LenderYear, type StressLine } from '../engine/lender';
import type { LoanTerms } from '../engine/loan';
import { ASSUMED, NO_LENDER, preview, type State } from '../site/src/dscr/model';

const year = (fy: string, pbdit: number, depreciation: number): ProjectionYear =>
  ({ fy, pbdit, assetIncome: 0, depreciation, nonCash: 0, interestOther: 50000, otherLoansInterest: 0, otherLoansPrincipal: 0, existingEmis: 0, taxPct: 25 });
const CASE = [year('2026-27', 500000, 150000), year('2027-28', 750000, 130000), year('2028-29', 800000, 110000), year('2029-30', 800000, 100000)];
const LOAN: LoanTerms = { amount: 1200000, ratePct: 12, disbursed: '2026-04', moratoriumMonths: 6, instalments: 12, frequency: 'quarterly', style: 'equal-principal' };
const COMMON: Definition = { interest: 'term-loans', leases: 'no', years: 'repayment', average: 'totals' };
const SALES = [2500000, 3000000, 3200000, 3200000];
const EXTRA: LenderYear[] = CASE.map((p, i) => ({ fy: p.fy, sales: SALES[i], capex: 50000, promoterLoans: [0, 100000, 100000, 0][i] }));
const yearly = (l: { rows: { dscr?: number }[] }) => l.rows.map((r) => r.dscr?.toFixed(4));

describe('sales price 5% lower and costs 10% higher, each alone (fictional case L)', () => {
  // Price, 2026-27: 5,00,000 − 5% of 25,00,000 = 3,75,000; before tax 3,75,000 − 1,50,000 − 1,41,000 − 50,000 = 34,000;
  //   tax 8,500; cash 3,75,000 − 50,000 − 8,500 = 3,16,500 / 3,41,000 = 0.9282. Average 17,40,250 / 15,06,000 = 1.1555.
  // Costs, 2026-27: costs 25,00,000 − 5,00,000 = 20,00,000, 10% more is 2,00,000 off: 3,00,000; before tax −41,000, no tax;
  //   cash 3,00,000 − 50,000 = 2,50,000 / 3,41,000 = 0.7331. The loss of 41,000 is carried forward (TAX1): 2027-28 is taxed
  //   on 2,43,000 − 41,000 = 2,02,000, tax 50,500 (60,750 before), cash 4,24,500 / 5,02,000 = 0.8456. Average 15,07,750 /
  //   15,06,000 = 1.0012 (0.9944 before TAX1).
  it('each line year by year, its average and lowest year, flagged below 1.00', () => {
    const [price, costs] = stressTests(CASE, LOAN, COMMON, EXTRA) as StressLine[];
    expect(yearly(price)).toEqual(['0.9282', '0.9373', '1.0650', '2.2476']);
    expect(price.average?.toFixed(4)).toBe('1.1555');
    expect(price.minimum).toMatchObject({ fy: '2026-27' });
    expect(yearly(costs)).toEqual(['0.7331', '0.8456', '0.9328', '1.9605']);
    expect(costs.average?.toFixed(4)).toBe('1.0012');
    expect([price.belowFloor, costs.belowFloor]).toEqual([true, true]);
  });
  it('the base plan is untouched: case A still averages 1.4519', () => {
    expect((planStatement(CASE, LOAN, COMMON) as Plan).statement.average?.toFixed(4)).toBe('1.4519');
  });
  it('asks for sales, never takes them as nil', () => {
    expect(stressTests(CASE, LOAN, COMMON, EXTRA.slice(0, 3))).toEqual({ needs: ['Sales for 2029-30'] });
    expect(stressTests(CASE, LOAN, COMMON, [])).toMatchObject({ needs: expect.arrayContaining(['Sales for 2026-27']) });
  });
});

describe("promoters' loans repaid (fictional case L)", () => {
  // 1,00,000 repaid in 2027-28 and in 2028-29: 5,83,000 / 6,02,000 = 0.9684; 6,03,500 / 5,54,000 = 1.0894;
  // average 21,86,500 / 17,06,000 = 1.2817.
  it('counted in debt service in full', () => {
    const p = promotersRepaid(CASE, LOAN, COMMON, EXTRA) as { average: number; minimum: { fy: string }; rows: { dscr?: number }[] };
    expect(yearly(p)).toEqual(['1.2031', '0.9684', '1.0894', '2.8218']);
    expect(p.average.toFixed(4)).toBe('1.2817');
    expect(p.minimum.fy).toBe('2027-28');
  });
  it('nothing when none is repaid: they are kept in the business (the assumption)', () => {
    expect(promotersRepaid(CASE, LOAN, COMMON, EXTRA.map((e) => ({ ...e, promoterLoans: 0 })))).toBeUndefined();
  });
});

describe('a loss carried in from before, in the lender’s lines too (TAX1, D-POL-28)', () => {
  // A business loss of 1,00,000 from 2024-25, entered under More options, rides on the first year, as the page puts it.
  // Promoters' line (the base profits): 2026-27 before tax 1,59,000 takes all of it: taxed 59,000, tax 14,750 (39,750
  //   before); 4,35,250 / 3,41,000 = 1.2764; the other years as before. Average 22,11,500 / 17,06,000 = 1.2963; the plan
  //   itself 22,11,500 / 15,06,000 = 1.4685.
  // Price 5% lower: 2026-27 before tax 34,000, all set off, no tax (8,500 before): 3,25,000 / 3,41,000 = 0.9531; 66,000 left
  //   for 2027-28: before tax 3,18,000, taxed 2,52,000, tax 63,000 (79,500): 4,87,000 / 5,02,000 = 0.9701. Average
  //   17,65,250 / 15,06,000 = 1.1721.
  // Costs 10% higher: 2026-27 loses 41,000, all of it depreciation; 2027-28's 2,43,000 sets off the business loss of 1,00,000
  //   first, then the depreciation of 41,000: taxed 1,02,000, tax 25,500 (50,500): 4,49,500 / 5,02,000 = 0.8954. Average
  //   15,32,750 / 15,06,000 = 1.0178.
  const LOSS: ProjectionYear[] = [{ ...CASE[0], lossesBefore: { business: [{ fy: '2024-25', amount: 100000 }] } }, ...CASE.slice(1)];
  it('each line takes the loss, never "blocked": the same ledger as the plan', () => {
    expect((planStatement(LOSS, LOAN, COMMON) as Plan).statement.average?.toFixed(4)).toBe('1.4685');
    const [price, costs] = stressTests(LOSS, LOAN, COMMON, EXTRA) as StressLine[];
    expect([yearly(price), price.average?.toFixed(4)]).toEqual([['0.9531', '0.9701', '1.0650', '2.2476'], '1.1721']);
    expect([yearly(costs), costs.average?.toFixed(4)]).toEqual([['0.7331', '0.8954', '0.9328', '1.9605'], '1.0178']);
    const p = promotersRepaid(LOSS, LOAN, COMMON, EXTRA) as { average: number; rows: { dscr?: number }[] };
    expect([yearly(p), p.average.toFixed(4)]).toEqual([['1.2764', '0.9684', '1.0894', '2.8218'], '1.2963']);
  });
  it('asks the year a loss arose before working any line', () => {
    const open: ProjectionYear[] = [{ ...CASE[0], lossesBefore: { business: [{ fy: '', amount: 100000 }] } }, ...CASE.slice(1)];
    expect(stressTests(open, LOAN, COMMON, EXTRA)).toMatchObject({ needs: expect.arrayContaining(['The year the business loss of 100000 arose, before 2026-27']) });
  });
});

describe('the cash check (fictional case L)', () => {
  // Working capital 20% of sales; the last audited year's sales 22,00,000; replacement capex 50,000 a year.
  // 2026-27: growth 20% × 3,00,000 = 60,000; left 4,10,250 − 60,000 − 50,000 − 3,41,000 = −40,750; cover 3,00,250 / 3,41,000 = 0.8805.
  // 2027-28: 1,00,000; left −69,000; 0.8625. 2028-29: 40,000; left 59,500; 1.1311. 2029-30: nil; left 3,30,750; 2.5825.
  it('cash left after the instalments each year, the lowest cover and the years short', () => {
    const p = planStatement(CASE, LOAN, COMMON) as Plan;
    const c = cashCheck(p, EXTRA, 20, 2200000);
    if (!('rows' in c)) throw new Error(JSON.stringify(c));
    expect(c.rows.map((r) => [r.fy, Math.round(r.wcGrowth), Math.round(r.left), r.cover?.toFixed(4)])).toEqual([
      ['2026-27', 60000, -40750, '0.8805'], ['2027-28', 100000, -69000, '0.8625'], ['2028-29', 40000, 59500, '1.1311'], ['2029-30', 0, 330750, '2.5825'],
    ]);
    expect(c.lowest).toMatchObject({ fy: '2027-28' });
    expect(c.short).toEqual(['2026-27', '2027-28']);
  });
  it('asks what it needs', () => {
    const p = planStatement(CASE, LOAN, COMMON) as Plan;
    expect(cashCheck(p, EXTRA.map((e) => ({ ...e, capex: undefined })), undefined, undefined)).toMatchObject({
      needs: expect.arrayContaining(['Working capital needed, as a % of sales', 'Replacement capex for 2026-27 (0 if none)']),
    });
  });
});

describe('working capital from the last balance sheet (fictional case L, DSCR row C point 7)', () => {
  // Stock 2,40,000 + debtors 3,00,000 − creditors 1,00,000 = 4,40,000; on last year's sales of 22,00,000 that is
  // 4,40,000 / 22,00,000 = 20%, the very % the cash check above was worked with (by hand: 22,00,000 × 0.20 = 4,40,000).
  it('works the % from stock, debtors and creditors, and the cash check reads as with 20% typed', () => {
    const w = wcPctFrom({ stock: 240000, debtors: 300000, creditors: 100000 }, 2200000);
    if (!('pct' in w)) throw new Error(JSON.stringify(w));
    expect([w.wc, w.pct.toFixed(6)]).toEqual([440000, '20.000000']);
    const p = planStatement(CASE, LOAN, COMMON) as Plan;
    expect(cashCheck(p, EXTRA, w.pct, 2200000)).toEqual(cashCheck(p, EXTRA, 20, 2200000));
  });
  it('asks for what is missing, and for the % when creditors are more than stock and debtors', () => {
    expect(wcPctFrom({ stock: 240000, debtors: 300000 }, undefined)).toEqual({
      needs: ['Creditors at the end of that year (money you owed suppliers)', "The last audited year's sales, for working capital as a % of them"],
    });
    expect(wcPctFrom({ stock: 100000, debtors: 100000, creditors: 300000 }, 2200000)).toEqual({
      needs: ['Creditors are more than stock and debtors: type the working capital needed as a % of sales (0 if none)'],
    });
  });
});

describe('the last audited year beside the projections', () => {
  // 2025-26: before tax 4,40,000 − 1,60,000 − 60,000 = 2,20,000; after tax 1,65,000; cash accrual 3,25,000; margin 20%.
  // 2026-27: sales up 25,00,000 / 22,00,000 − 1 = 13.64%; margin 5,00,000 / 25,00,000 = 20%, not above: no flag.
  const A = { sales: 2200000, pbdit: 440000, depreciation: 160000, interest: 60000, tax: 55000 };
  it('worked out, the year named from the first year of figures', () => {
    const a = auditedYear(A, { fy: '2026-27', pbdit: 500000, sales: 2500000 });
    expect(a).toMatchObject({ fy: '2025-26', pbt: 220000, pat: 165000, accrual: 325000, margin: 0.2, flags: [] });
    expect('next' in a && a.next?.salesGrowth.toFixed(4)).toBe('0.1364');
  });
  it('flags a projected margin above the audited one, never blocks', () => {
    expect(auditedYear(A, { fy: '2026-27', pbdit: 600000, sales: 2500000 })).toMatchObject({ flags: [expect.stringContaining('above the last audited')] });
  });
  it('asks for each missing figure', () => {
    expect(auditedYear({ ...A, tax: undefined }, { fy: '2026-27' })).toEqual({ needs: ["The last audited year's tax"] });
  });
});

describe('on the page: the lines beside the DSCR, from the front door (fictional case A′)', () => {
  // Case A′ (tests/dscr-page.test.ts) with this year's sales 50,00,000, growing 10% with the profit. Price 5% lower:
  // profit 2,50,000 · 2,75,000 · 3,02,500 · 3,32,750; before tax −91,000 · −27,000 · 48,500 · 1,23,750. Both losses are
  // depreciation carried forward (TAX1): 2028-29 sets off 48,500 and pays nil, 2029-30 sets off the 69,500 left and pays
  // 31.2% of 54,250, 16,926 (before TAX1, 15,132 and 38,610); cash 2,00,000 · 2,25,000 · 2,52,500 · 2,65,824; average
  // 9,43,324 / 15,06,000 = 0.63 (0.60 before), lowest 2,25,000 / 5,02,000 = 0.45 in 2027-28 (by hand and a script).
  // Working-capital interest held at 50,000 every year (Same every year, chosen), as when these figures were worked.
  const A2: State = {
    ...ASSUMED,
    loan: { amount: '12 L', ratePct: '12', disbursed: '2026-04', moratoriumMonths: '6', instalments: '12', repayment: 'quarterly' },
    cells: { ...ASSUMED.cells, pbdit: ['5,00,000'], depreciation: ['1,50,000'], interestOther: ['50,000'] },
    modes: { ...ASSUMED.modes, interestOther: 'same' },
    rates: { pbdit: '10' },
  };
  it('asks for sales in one line until given; the promoters\' assumption shows', () => {
    const v = preview(A2).lender!;
    expect(v.stress).toEqual([]);
    expect(v.ask).toBe('Banks also test the DSCR with the sales price 5% lower and with costs 10% higher.');
    expect(v.promoters).toEqual({ assumed: expect.stringContaining('subordinated') });
    expect(v.cash).toBeUndefined();
  });
  it('the stress lines once sales are in, flagged below 1.00; the verdict and the DSCR unchanged', () => {
    const p = preview({ ...A2, lender: { ...NO_LENDER, sales: ['50 L'] } });
    expect(p.lender!.stress[0]).toMatchObject({ label: 'Sales price 5% lower', average: '0.63', lowest: '0.45', lowestYear: '2027-28', below: true });
    expect([p.average, p.verdict?.meets]).toEqual(['1.16', false]);
  });
  it('working capital from the balance sheet: said in a line, and the cash check as with the same % typed', () => {
    // Stock 6,00,000 + debtors 8,00,000 − creditors 4,00,000 = 10,00,000; ÷ last year's sales 50,00,000 = 20%.
    const books = { ...NO_LENDER, sales: ['50 L'], capex: '50,000', audited: { ...NO_LENDER.audited, sales: '50 L' } };
    const byBooks = preview({ ...A2, lender: { ...books, wcBy: 'books', books: { stock: '6 L', debtors: '8 L', creditors: '4 L' } } }).lender!;
    const byPct = preview({ ...A2, lender: { ...books, wcBy: 'pct', wcPct: '20' } }).lender!;
    expect(byBooks.wcWorked).toBe("Working capital (stock and debtors less creditors) ₹10,00,000 ÷ last year's sales ₹50,00,000 = 20.0%. It grows with sales.");
    // Sales 50,00,000 · 55,00,000 · 60,50,000 · 66,55,000 against last year's 50,00,000: growth nil, 5,00,000, 5,50,000,
    // 6,05,000; × 20% = nil, 1,00,000, 1,10,000, 1,21,000 tied up in working capital (by hand).
    const cash = byBooks.cash;
    if (!cash || !('rows' in cash)) throw new Error(JSON.stringify(cash));
    expect(cash.rows.map((r) => r.wc)).toEqual(['₹0', '₹1,00,000', '₹1,10,000', '₹1,21,000']);
    expect(byBooks.cash).toEqual(byPct.cash);
    expect(byPct.wcWorked).toBeUndefined();
    // Creditors left blank: asked, with nothing worked.
    const half = preview({ ...A2, lender: { ...books, wcBy: 'books', books: { stock: '6 L', debtors: '8 L' } } }).lender!;
    expect(half.cash).toEqual({ needs: ['Creditors at the end of that year (money you owed suppliers)'] });
  });
  it("promoters' loans repaid leave the assumptions and show their own line against the target", () => {
    const p = preview({ ...A2, lender: { ...NO_LENDER, promoters: ['', '1 L'] } });
    expect(p.assumed.map((a) => a.id)).not.toContain('promoters');
    expect(p.lender!.promoters).toMatchObject({ line: { meets: false, lowestYear: '2027-28' } });
  });
});
