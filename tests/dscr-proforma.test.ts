/**
 * DSCR7, Rahul's point 1 (D-POL-23): every past year actual and pro forma. Figures worked by hand and again by a separate
 * Python script (closed-form EMI and a month loop), never the engine's months; all fictional.
 *
 * Case P (Rahul approved this worked year, 25-11-2026): before tax 50,00,000, tax 12,60,000, depreciation 10,00,000,
 * term-loan interest 8,00,000, working-capital interest 5,00,000, principal repaid 20,00,000. Cash available 37,40,000 +
 * 10,00,000 + 8,00,000 = 55,40,000; debt service 28,00,000: actual 1.9785714. New loan 1,00,00,000 at 10% over 84 EMIs
 * from 2026-11: EMI 1,66,011.84, twelve of them 19,92,142.08 (interest 9,53,239.67, principal 10,38,902.41 in the first
 * twelve). Pro forma 55,40,000 ÷ 47,92,142.08 = 1.1560592.
 *
 * Case H (tests/dscr-past-size.test.ts) at 12,00,000, 12% over 60 EMIs: pro forma 1.2386995, 1.2034659, 2.2325223; actual
 * 11,40,000 ÷ 6,00,000 = 1.9, 19,50,000 ÷ 13,00,000 = 1.5, 10,50,000 ÷ 1,50,000 = 7.
 */
import { describe, it, expect } from 'vitest';
import { proFormaPast, reconcileRunning, type ProForma } from '../engine/past-size';
import type { Definition, PastYear } from '../engine/dscr';
import type { LoanTerms } from '../engine/loan';

const DEF: Definition = { interest: 'term-loans', leases: 'no', years: 'repayment', average: 'totals' };
const P: PastYear[] = [{ fy: '2025-26', pbt: 5000000, tax: 1260000, depreciation: 1000000, interestTL: 800000, interestOther: 500000, principalTL: 2000000 }];
const LOAN: LoanTerms = { amount: 10000000, ratePct: 10, disbursed: '2026-11', moratoriumMonths: 0, instalments: 84, frequency: 'monthly', style: 'emi' };
const H: PastYear[] = [
  { fy: '2023-24', pbt: 1000000, tax: 260000, depreciation: 200000, financeCost: 600000, interestTL: 200000, principalTL: 400000 },
  { fy: '2024-25', pbt: 1200000, tax: 300000, depreciation: 250000, financeCost: 800000, principalTL: 500000 },
  { fy: '2025-26', pbt: 800000, tax: 200000, depreciation: 300000, financeCost: 900000, interestTL: 150000, principalTL: 0 },
];

describe('Past years, actual and pro forma (case P, Rahul\'s worked year)', () => {
  const r = proFormaPast(P, DEF, LOAN, '2026-27') as ProForma;
  it('keeps the books as they are for the actual DSCR', () => {
    expect(r.years[0].available).toBeCloseTo(5540000, 2);
    expect(r.years[0].service).toBeCloseTo(2800000, 2);
    expect(r.years[0].actual).toBeCloseTo(1.9785714, 6);
  });
  it('adds the new loan\'s fullest twelve months to debt service, cash left as booked', () => {
    expect(r.yearly).toBeCloseTo(1992142.08, 1);
    expect(r.interest).toBeCloseTo(953239.67, 1);
    expect(r.principal).toBeCloseTo(1038902.41, 1);
    expect(r.years[0].proForma).toBeCloseTo(1.1560592, 6);
  });
});

describe('Past years, actual and pro forma (case H)', () => {
  const r = proFormaPast(H, DEF, { ...LOAN, amount: 1200000, ratePct: 12, instalments: 60 }, '2026-27') as ProForma;
  it('gives each year both readings', () => {
    expect(r.years.map((y) => y.actual)).toEqual([expect.closeTo(1.9, 6), expect.closeTo(1.5, 6), expect.closeTo(7, 6)]);
    expect(r.years.map((y) => y.proForma)).toEqual([expect.closeTo(1.2386995, 6), expect.closeTo(1.2034659, 6), expect.closeTo(2.2325223, 6)]);
    expect(r.lowest.proForma.fy).toBe('2024-25');
  });
  it('never adds a running loan again: the books already hold it (point 6)', () => {
    const running = { running: [{ amount: 900000, ratePct: 11, start: '2022-04', tenureMonths: 60, holidayMonths: 0 }] } as unknown as LoanTerms['alongside'];
    const again = proFormaPast(H, DEF, { ...LOAN, amount: 1200000, ratePct: 12, instalments: 60, alongside: running }, '2026-27') as ProForma;
    expect(again.years.map((y) => y.service)).toEqual(r.years.map((y) => y.service));
    expect(again.yearly).toBeCloseTo(r.yearly, 6);
  });
  it('asks for the loan rather than guessing it', () => {
    expect('needs' in proFormaPast(H, DEF, { ...LOAN, ratePct: undefined } as unknown as LoanTerms)).toBe(true);
  });
});

// Point 6: the running loans in the books beside those entered for the years ahead, so each is counted once and none is
// left out unsaid. FY 2025-26 of the page's case: term-loan interest ₹1,50,000 and principal ₹4,00,000, so ₹5,50,000.
describe('reconcileRunning (DSCR7, point 6)', () => {
  const latest = { fy: '2025-26', interestTL: 150000, principalTL: 400000 };
  it('says the books hold term-loan service that no running loan entered covers', () => {
    const r = reconcileRunning(latest, { fy: '2026-27', interestRunning: 0, principalRunning: 0 });
    expect(r).toMatchObject({ books: 550000, booksInterest: 150000, booksPrincipal: 400000, ahead: 0, reading: 'none', aheadFy: '2026-27' });
  });
  it('keeps each source in its own years once loans are entered: never the sum', () => {
    const r = reconcileRunning(latest, { fy: '2026-27', interestRunning: 120000, principalRunning: 420000 });
    expect(r).toMatchObject({ books: 550000, ahead: 540000, reading: 'entered' });
  });
  it('says nothing when the books show no term-loan service', () => {
    expect(reconcileRunning({ fy: '2025-26', interestTL: 0, principalTL: 0 }, { fy: '2026-27', interestRunning: 0, principalRunning: 0 })).toBeUndefined();
  });
});
