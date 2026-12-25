/**
 * The project report's linked loan terms (MODE3c, engine/report-links.ts) and the cover's "What the business does" drawn
 * from the walk. Each misfit is worked by hand in its comment, and the holiday's is checked a second way against the
 * engine's own schedule (engine/loan.ts `months`): the instalments that fall before the first sale, counted.
 */
import { describe, expect, it } from 'vitest';
import { REPORT_LINKS, reportMisfits } from '../engine/report-links';
import { monthAfter, months } from '../engine/loan';
import { EMPTY, canon, drawnActivity, factsOf, reportMisfitsOf, takeReportMisfit, takeReportMisfitAlt, type ReportState } from '../site/src/report/model';
import { docNeeds } from '../site/src/report/document';

/** The instalments the engine's schedule puts before the first sale, `t` months after a January 2027 drawing. */
const beforeSale = (h: number, t: number, frequency: 'monthly' | 'quarterly') => {
  const a = monthAfter('2027-01', t), sale = `${a.year}-${String(a.month).padStart(2, '0')}`;
  return months({ amount: 1200000, ratePct: 12, disbursed: '2027-01', moratoriumMonths: h, instalments: 8, frequency, style: 'equal-principal' })
    .filter((m) => m.instalment && m.month < sale).length;
};

describe('the report link map', () => {
  it('names what follows what', () => {
    expect(REPORT_LINKS.sellFrom).toEqual(['holiday']);
    expect(REPORT_LINKS.tenure).toEqual(['tenure', 'term']);
  });

  it('flags a typed moratorium that ends before the first sale, with the fitting one', () => {
    // Drawn January, first sale July (6 months on), a holiday of 3 months typed: instalments in April, May and June, three
    // before the first sale. The fitting holiday is 6, the months to the first sale.
    const [m] = reportMisfits({ holidayMonths: 3, holidayTyped: true, toStartMonths: 6, monthsEach: 1, repaymentMonths: 60 });
    expect(m.field).toBe('holiday');
    expect(m.why).toBe('A moratorium of 3 months ends before your first sale, 6 months after the first disbursement: 3 instalments fall before any sales.');
    expect(m.take).toEqual({ holiday: 6 });
    expect(beforeSale(3, 6, 'monthly')).toBe(3);
    expect(beforeSale(6, 6, 'monthly')).toBe(0);
    expect(reportMisfits({ holidayMonths: 6, holidayTyped: true, toStartMonths: 6, monthsEach: 1, repaymentMonths: 60 })).toEqual([]);
  });

  it('reads a quarterly loan by its first instalment, three months on', () => {
    // Quarterly, a holiday of 3: the first instalment in June (3 + 2 months on), the first sale in July: one before. A
    // holiday of 4 puts it in July, the month of the first sale: none before.
    const [m] = reportMisfits({ holidayMonths: 3, holidayTyped: true, toStartMonths: 6, monthsEach: 3, repaymentMonths: 60 });
    expect(m.why).toContain('an instalment falls before any sales');
    expect(m.fits.low).toBe(4);
    expect(beforeSale(3, 6, 'quarterly')).toBe(1);
    expect(beforeSale(4, 6, 'quarterly')).toBe(0);
    expect(reportMisfits({ holidayMonths: 4, holidayTyped: true, toStartMonths: 6, monthsEach: 3, repaymentMonths: 60 })).toEqual([]);
  });

  it('offers a second cure: the first sale moved to the month of the first instalment (PROVE1)', () => {
    // Monthly, a holiday of 3: the first instalment 3 + 1 − 1 = 3 months after a January drawing, April 2027; selling from
    // April puts no instalment before a sale. Quarterly: 3 + 3 − 1 = 5 months on, June 2027.
    const [m] = reportMisfits({ holidayMonths: 3, holidayTyped: true, toStartMonths: 6, monthsEach: 1, repaymentMonths: 60, drawn: '2027-01' });
    expect(m.alt).toEqual({ take: { toStart: 3 }, takeText: 'Or start selling in April 2027, with the first instalment' });
    expect(beforeSale(3, 3, 'monthly')).toBe(0);
    const [q] = reportMisfits({ holidayMonths: 3, holidayTyped: true, toStartMonths: 6, monthsEach: 3, repaymentMonths: 60 });
    expect(q.alt).toEqual({ take: { toStart: 5 }, takeText: 'Or start sales 5 months after the first disbursement' });
    expect(beforeSale(3, 5, 'quarterly')).toBe(0);
  });

  it('never flags a moratorium left to follow the first sale', () => {
    expect(reportMisfits({ holidayMonths: 3, holidayTyped: false, toStartMonths: 6, repaymentMonths: 60 })).toEqual([]);
  });

  it("holds PMEGP's repayment to 3 to 7 years after the moratorium", () => {
    // 10 years is past 7: take 7, 6 + 84 = 90 months door to door. 2 years is short of 3: take 3, 6 + 36 = 42. 5 years fits.
    expect(reportMisfits({ holidayMonths: 6, repaymentMonths: 120, pmegp: true })[0]).toMatchObject({ field: 'tenure', take: { tenure: 90 }, takeText: 'Use a total tenure of 90 months',
      why: 'PMEGP repays over 3 to 7 years after the moratorium; 10 years is longer.' });
    expect(reportMisfits({ holidayMonths: 6, repaymentMonths: 24, pmegp: true })[0]).toMatchObject({ field: 'tenure', take: { tenure: 42 } });
    expect(reportMisfits({ holidayMonths: 6, repaymentMonths: 60, pmegp: true })).toEqual([]);
    expect(reportMisfits({ holidayMonths: 6, repaymentMonths: 120 })).toEqual([]);
  });

  it('holds the whole loan to the longest, 180 months', () => {
    // A holiday of 24 and 14 years (168): 192 months door to door, so the longest, 180, is what fits (PR-02).
    const [m] = reportMisfits({ holidayMonths: 24, repaymentMonths: 168 });
    expect(m).toMatchObject({ field: 'term', take: { tenure: 180 }, takeText: 'Use 180 months' });
    expect(reportMisfits({ holidayMonths: 12, repaymentMonths: 168 })).toEqual([]);
    // A holiday that leaves less than a year: nothing to take.
    expect(reportMisfits({ holidayMonths: 175, repaymentMonths: 12 })[0].take).toBeUndefined();
  });

  it('never counts more instalments than the loan has (the review)', () => {
    // No holiday, the first sale 24 months on, 12 monthly instalments: at months 0 to 11, all before the sale (not 24).
    const [m] = reportMisfits({ holidayMonths: 0, holidayTyped: true, toStartMonths: 24, monthsEach: 1, repaymentMonths: 12 });
    expect(m.why).toMatch(/all 12 instalments fall before any sales\.$/);
    // Three instalments, the sale 4 months on: months 0, 1 and 2, all three.
    expect(reportMisfits({ holidayMonths: 0, holidayTyped: true, toStartMonths: 4, monthsEach: 1, repaymentMonths: 3 })[0].why).toMatch(/all 3 instalments fall/);
  });

  it('works the tenure that fits, the moratorium inside it, so Take all lands within 180 (the review)', () => {
    // Holiday 3 typed, the first sale 13 months on, 15 years: 3 + 180 = 183. The holiday's take is 13, inside a tenure of
    // 180: 13 months of moratorium and 167 of instalments, never 13 + 180 = 193 (PR-02).
    const ms = reportMisfits({ holidayMonths: 3, holidayTyped: true, toStartMonths: 13, monthsEach: 1, repaymentMonths: 180 });
    expect(ms.map((m) => m.take)).toEqual([{ holiday: 13 }, { tenure: 180 }]);
    expect(reportMisfits({ holidayMonths: 13, holidayTyped: true, toStartMonths: 13, monthsEach: 1, repaymentMonths: 13 * 12 })).toEqual([]);
  });
});

describe('the misfits on the page', () => {
  const S: ReportState = canon({ ...EMPTY, mode: 'simple', loan: { ...EMPTY.loan, amount: '20 L', ratePct: '10', disbursed: '2027-01', moratoriumMonths: '3' }, sellFrom: '2027-07', years: '5' });

  it('reads the case and takes the fix back to the first sale', () => {
    const ms = reportMisfitsOf(S);
    expect(ms.map((m) => m.field)).toEqual(['holiday']);
    const t = takeReportMisfit(S, ms[0]);
    expect(t.loan.moratoriumMonths).toBe('');
    expect(reportMisfitsOf(t)).toEqual([]);
  });

  it('takes the second cure: the first sale on the first instalment', () => {
    // Drawn January 2027, a holiday of 3: the first instalment in April 2027, so the sale moves there and nothing is left.
    const [m] = reportMisfitsOf(S);
    const t = takeReportMisfitAlt(S, m);
    expect(t.sellFrom).toBe('2027-04');
    expect(t.loan.moratoriumMonths).toBe('3');
    expect(reportMisfitsOf(t)).toEqual([]);
  });

  it('takes the tenure into its box', () => {
    const long = { ...S, loan: { ...S.loan, moratoriumMonths: '' }, years: '16' };
    const [m] = reportMisfitsOf(long);
    // The holiday follows the sale, 6 months, and 16 years after it make 198 months: 180 door to door is what fits.
    expect(m).toMatchObject({ field: 'term', take: { tenure: 180 } });
    expect(takeReportMisfit(long, m)).toMatchObject({ tenure: '180', years: undefined });
    expect(reportMisfitsOf(takeReportMisfit(long, m))).toEqual([]);
  });
});

describe('what the business does, from the walk', () => {
  const P = (...names: string[]) => names.map((name) => ({ ...EMPTY.products[0], name }));
  it('draws it from the kind of business and the products', () => {
    expect(drawnActivity({ kind: 'making', salesBy: 'drivers', products: P('Corrugated boxes') })).toBe('Manufacture of corrugated boxes');
    expect(drawnActivity({ kind: 'trading', salesBy: 'drivers', products: P('Cement', 'Steel bars', 'TMT rods') })).toBe('Trading in cement, steel bars and TMT rods');
    expect(drawnActivity({ kind: 'service', salesBy: 'drivers', products: P('hair cuts', 'Facials') })).toBe('Hair cuts and facials');
    expect(drawnActivity({ kind: 'making', salesBy: 'drivers', products: P('', ' ') })).toBeUndefined();
    expect(drawnActivity({ kind: 'making', salesBy: 'typed', products: P('Boxes') })).toBeUndefined();
  });

  it('asks for it on the cover only when neither typed nor drawn', () => {
    const s = { ...EMPTY, kind: 'making' as const, products: P('Corrugated boxes'), doc: { ...EMPTY.doc, name: 'Asha Packaging', address: 'Pune' } };
    expect(factsOf(s).activity).toBe('Manufacture of corrugated boxes');
    expect(docNeeds(factsOf(s))).toEqual([]);
    expect(docNeeds(factsOf({ ...s, products: P('') }))).toEqual(['What the business does']);
    // Typed words win over the drawn ones.
    expect(factsOf({ ...s, doc: { ...s.doc, activity: 'Corrugated boxes and cartons' } }).activity).toBe('Corrugated boxes and cartons');
  });
});
