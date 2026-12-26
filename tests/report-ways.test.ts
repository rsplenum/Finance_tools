/**
 * The report's two ways are one form (MODE3; Rahul, ledger UX-24: "one mode the professional mode ... we ask user only
 * those [fields we cannot assume] when the user toggles to simple mode. The rest are reasonable assumptions prefilled that
 * the user can change ... user filled data in assumed fields is given primacy"). What the page relies on, held here:
 *
 *   A. the state holds only what the reader typed; a case kept the old Professional way is carried over with no figure moved;
 *   B. what a Professional box shows while it is blank is what the engine uses;
 *   C. a figure typed over an assumption is used, and is counted as the reader's in both ways;
 *   D. the lines that count what Simple leaves out add up to the boxes Professional adds.
 *
 * The page's side (the boxes drawn, the toggle, the reload) is Rahul's to see by eye (the site check went, D-TECH-141).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { emisOf } from '../engine/loan';
import { moreWords } from '../site/src/worked/Assumed';
import { REPORT_EXAMPLES } from '../site/src/report/examples';
import { extrasOf, moreOf, proOnly } from '../site/src/report/extras';
import { ASSUMED_IN, EMPTY, canon, fixedMonthText, holidayAssumed, inputOf, preview, simpleCostOf, withMode, HEADS, type ReportState } from '../site/src/report/model';

const DOC = { name: 'Meera Foods', activity: 'Roasted snacks', address: 'Example village, Nashik', lender: '', preparedBy: '' };
const PRODUCTS = [{ name: 'Roasted chana', units: '2,500', price: '200' }, { name: 'Roasted peanuts', units: '1,500', price: '200' }];
/** A fictional case as the page keeps it: only the questions Simple asks are answered. */
const S: ReportState = {
  ...EMPTY, mode: 'simple', borrower: 'firm', purpose: 'new', kind: 'making', cost: { ...EMPTY.cost, building: '6 L', machinery: '20 L' }, products: PRODUCTS, sellFrom: '2027-01',
  variablePct: '70', fixedMonth: '1 L', loan: { ...EMPTY.loan, amount: '20 L', ratePct: '10' }, years: '4', wcBy: 'worked', security: 'neither', doc: DOC,
};
/** The same kind of case typed the old Professional way: every field its own, a year's fixed costs, instalments, months to the first sales. */
const OLD: ReportState = {
  ...EMPTY, borrower: 'firm', cost: { ...EMPTY.cost, land: '2 L', building: '6 L', machinery: '20 L', preliminary: '50,000' },
  loan: { amount: '24 L', ratePct: '10', disbursed: 'Oct 2026', moratoriumMonths: '6', instalments: '48', repayment: 'monthly' },
  products: PRODUCTS, monthsToStart: '3', variablePct: '70', fixed: '12 L', fixedGrowth: '5', wcLimit: '3 L', wcRate: '11', doc: DOC,
};

describe('the report: one form, two ways (MODE3)', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date('2026-10-15T10:00:00Z')); });
  afterEach(() => { vi.useRealTimers(); });

  it('A: carrying a case over moves no figure, for every worked example and the old Professional way', () => {
    for (const e of REPORT_EXAMPLES) {
      const made = e.make(new Date()), kept = canon(made);
      expect(kept.mode, e.case.id).toBe('simple');
      expect(inputOf(kept), e.case.id).toEqual(inputOf(made));
      expect(preview(kept).needs, e.case.id).toEqual(preview(made).needs);
      // Carried over once, it stays as it is: the pill never rewrites an answer.
      expect(canon(kept), e.case.id).toBe(kept);
    }
    const kept = canon(OLD);
    expect(inputOf(kept)).toEqual(inputOf(OLD));
    // What was typed is still typed: the holiday of 6 months was the reader's (the sales start after 3), the limit's rate too.
    // Its 48 instalments after the 6 months are a total tenure of 54 months (PR-02).
    // The month drawn was this month, which is what is assumed: typing the assumption is not a change.
    expect([kept.loan.moratoriumMonths, kept.wcRate, kept.loan.repayment, kept.tenure, kept.fixedMonth, kept.sellFrom, kept.loan.disbursed]).toEqual(['6', '11', 'monthly', '54', '1,00,000', '2027-01', '']);
    // Another month is the reader's own, and is kept: drawn in August, selling three months on.
    const aug = canon({ ...OLD, loan: { ...OLD.loan, disbursed: 'Aug 2026' } });
    expect([aug.loan.disbursed, aug.sellFrom, inputOf(aug)]).toEqual(['Aug 2026', '2026-11', inputOf({ ...OLD, loan: { ...OLD.loan, disbursed: 'Aug 2026' } })]);
  });
  it('A: a year\'s fixed costs that do not divide by twelve stand as typed, shown by the month', () => {
    const odd = canon({ ...OLD, fixed: '10 L' });
    expect([odd.fixed, odd.fixedMonth ?? '']).toEqual(['10 L', '']);
    expect(inputOf(odd).fixedCosts).toBe(1000000);
    // ₹10,00,000 ÷ 12 = ₹83,333.33: the box shows it, and the year's figure is used until a month's is typed over it.
    expect(fixedMonthText(odd)).toBe('83,333.33');
    expect(inputOf({ ...odd, fixedMonth: '90,000', fixed: '' }).fixedCosts).toBe(1080000);
  });
  it('A: a quarterly loan\'s years are four instalments a year', () => {
    // 5 years × 4 = 20 instalments, never 60 (5 × 12); both run 60 months after the moratorium.
    const q: ReportState = { ...S, years: '5', loan: { ...S.loan, repayment: 'quarterly' } };
    expect(emisOf(inputOf(q).loan)).toBe(20);
    expect(emisOf(inputOf({ ...S, years: '5' }).loan)).toBe(60);
    // And back: 20 quarterly instalments typed the old way, after 6 months, read as a total tenure of 66 months.
    expect(canon({ ...OLD, loan: { ...OLD.loan, instalments: '20', repayment: 'quarterly' } }).tenure).toBe('66');
  });

  it('B: a blank Professional box shows what the engine uses', () => {
    const x = inputOf(S);
    expect(x.loan.disbursed).toBe(ASSUMED_IN.drawn());
    expect(String(x.loan.moratoriumMonths)).toBe(holidayAssumed(S));
    expect(x.loan.style).toBe(ASSUMED_IN.repayment);
    expect(String(x.fixedGrowthPct)).toBe(ASSUMED_IN.fixedGrowth);
    // The limit's rate follows the term loan's; the days, the use of the capacity and the price growth are the blank state's.
    expect(String(x.wcRatePct)).toBe(S.loan.ratePct);
    expect([S.days, S.utilisation, S.priceGrowth]).toEqual([EMPTY.days, EMPTY.utilisation, EMPTY.priceGrowth]);
    expect(ASSUMED_IN.salesBy(S)).toBe('drivers');
    expect(ASSUMED_IN.salesBy({ purpose: 'grow' })).toBe('expansion');
    // A cost head this kind of business is not asked is none until typed.
    for (const h of HEADS) if (!simpleCostOf(S).includes(h.id)) expect(S.cost[h.id], h.id).toBe('');
  });

  it('C: a figure typed over an assumption is used and counted as the reader\'s', () => {
    const mine: ReportState = { ...S, days: { ...S.days, stock: '45' }, wcRate: '12', loan: { ...S.loan, moratoriumMonths: '6', repayment: 'monthly' }, scheme: 'other', otherScheme: 'custom', subsidy: '2 L' };
    const x = inputOf(mine);
    expect([x.loan.moratoriumMonths, x.loan.style, x.wcRatePct, x.subsidy]).toEqual([6, 'equal-principal', 12, 200000]);
    expect(inputOf(mine)).not.toEqual(inputOf(S));
    const yours = extrasOf(mine).filter((e) => e.mine).map((e) => e.id);
    expect(yours).toEqual(['fld-subsidy', 'fld-tl-moratorium', 'fld-tl-repayment', 'fld-wcRate', 'fld-days-stock']);
    // Typing the assumption itself is not a change: the box keeps it blank, and nothing is counted.
    expect(extrasOf({ ...S, loan: { ...S.loan, repayment: 'emi' } }).filter((e) => e.mine)).toEqual([]);
    // The old converter still takes such a case to the old shape and back with nothing lost.
    expect(inputOf(canon(withMode(mine, 'expert')))).toEqual(x);
  });

  it('D: each head\'s line counts the boxes Professional adds', () => {
    const list = extrasOf(S);
    expect(new Set(list.map((e) => e.id)).size).toBe(list.length);
    const heads = ['who', 'cost', 'loan', 'security', 'sales', 'costs', 'words'] as const, more = Object.fromEntries(heads.map((h) => [h, moreOf(list, h)]));
    for (const h of heads) expect(more[h].assumed + more[h].yours + more[h].optional, h).toBe(list.filter((e) => e.head === h).length);
    // A firm that makes goods, a new unit, the limit worked out, nothing backing the loan beyond the project.
    expect(more).toEqual({
      // The working capital is asked inside the cost of the project (PR-06): the limit's rate and the three days, four more.
      who: { assumed: 0, yours: 0, optional: 1 }, cost: { assumed: HEADS.length - simpleCostOf(S).length + 4, yours: 0, optional: 2 },
      // DSCR8f: the later draws inside the holiday, optional under the loan. The seventh is the bank's required margin (PR-10). No scheme, so no subsidy (PR-04).
      loan: { assumed: 6, yours: 0, optional: 2 }, security: { assumed: 0, yours: 0, optional: 0 },
      sales: { assumed: 3, yours: 0, optional: 0 }, costs: { assumed: 1, yours: 0, optional: 3 },
      words: { assumed: 0, yours: 0, optional: 2 },   // the lender and who prepared it, on the cover, with the write-up (POL7)
    });
    expect(moreWords(more.loan)).toBe('6 filled for you, 2 optional');
    expect(moreWords({ assumed: 9, yours: 1, optional: 1 })).toBe('9 filled for you, 1 yours, 1 optional');
    expect(moreWords({ assumed: 0, yours: 0, optional: 0 })).toBeUndefined();
    // A link to a box only Professional shows turns Professional on first; a question both ways ask does not.
    expect(['fld-days-stock', 'fld-tl-repayment-monthly', 'fld-rep-lender', 'fld-cost-land', 'fld-concession-0'].map((id) => proOnly(S, id))).toEqual([true, true, true, true, true]);
    expect(['fld-tl-amount', 'fld-tenure', 'fld-sellFrom', 'fld-fixedMonth', 'fld-security-neither', 'fld-rep-name'].map((id) => proOnly(S, id))).toEqual([false, false, false, false, false, false]);
  });
  it('D: an early choice takes its boxes out of the count', () => {
    const ids = (s: ReportState) => extrasOf(s).map((e) => e.id);
    expect(ids({ ...S, wcBy: 'none' })).not.toContain('fld-wcRate');
    expect(ids({ ...S, security: 'cgtmse' })).toEqual(expect.arrayContaining(['fld-concessions', 'fld-feeRate']));
    expect(ids(S)).not.toContain('fld-feeRate');
    expect(ids({ ...S, salesBy: 'typed' })).not.toContain('fld-utilisation');
    expect(ids({ ...S, borrower: 'company' })).not.toContain('fld-partners');
  });
});
