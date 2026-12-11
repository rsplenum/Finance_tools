/**
 * The bank's "last audited year" check reads the books the walk holds (MODE2c, UX-39.5): only its sales are asked again.
 * Fictional books for 2025-26, worked by hand (model-worked, D-BIZ-02): profit before tax 2,10,000, tax 60,000,
 * depreciation 1,60,000, term-loan interest 50,000, working-capital interest 20,000, non-cash charges 30,000.
 *   profit before interest, depreciation and tax for the check = 2,10,000 + 1,60,000 + 50,000 + 20,000 = 4,40,000
 *   (the non-cash 30,000 left out, so the check's profit before tax is the books' own: 4,40,000 − 1,60,000 − 70,000 = 2,10,000)
 *   after tax 2,10,000 − 60,000 = 1,50,000; cash accrual 1,50,000 + 1,60,000 = 3,10,000; margin 4,40,000 ÷ 22,00,000 = 20.0%
 */
import { describe, expect, it } from 'vitest';
import { auditedOfBooks, auditedYear } from '../engine/lender';
import { ASSUMED, NO_LENDER, auditedOfWalk, preview, type State } from '../site/src/dscr/model';

const BOOKS = { fy: '2025-26', pbt: 210000, tax: 60000, depreciation: 160000, interestTL: 50000, interestOther: 20000, nonCash: 30000 };

describe('the audited year from the books', () => {
  it('works the four lines the check reads, its profit before tax the books\' own', () => {
    expect(auditedOfBooks(BOOKS)).toEqual({ pbdit: 440000, depreciation: 160000, interest: 70000, tax: 60000 });
    const a = auditedYear({ ...(auditedOfBooks(BOOKS) as object), sales: 2200000 }, { fy: '2026-27' });
    expect(a).toMatchObject({ pbt: 210000, pat: 150000, accrual: 310000 });
    expect('margin' in a && a.margin).toBeCloseTo(0.2, 12);
  });
  it('takes a finance cost kept whole, and names what the books still need, never a 0', () => {
    expect(auditedOfBooks({ fy: '2025-26', pbt: 210000, tax: 60000, depreciation: 160000, financeCost: 70000 })).toEqual({ pbdit: 440000, depreciation: 160000, interest: 70000, tax: 60000 });
    const n = auditedOfBooks({ fy: '2025-26', pbt: 210000 });
    expect('needs' in n && n.needs.length).toBeGreaterThan(0);
  });
});

describe('on the page: the check asks only the sales on the audited walk', () => {
  const RUN: State = {
    ...ASSUMED,
    loan: { amount: '12 L', ratePct: '12', disbursed: '2026-04', moratoriumMonths: '6', instalments: '12', repayment: 'quarterly' },
    cells: { ...ASSUMED.cells, pbdit: ['5,00,000'], depreciation: ['1,50,000'], interestOther: ['50,000'] },
    modes: { ...ASSUMED.modes, interestOther: 'same' },
    rates: { pbdit: '10' },
    latestFy: '2025-26', newBusiness: false,
    past: { count: 1, cells: { pbt: ['2,10,000'], tax: ['60,000'], depreciation: ['1,60,000'], interestTL: ['50,000'], interestOther: ['20,000'], nonCash: ['30,000'], principalTL: ['1,00,000'] } },
  };
  it('reads the profit, depreciation, interest and tax from the books, the sales typed', () => {
    const a = preview({ ...RUN, lender: { ...NO_LENDER, audited: { ...NO_LENDER.audited, sales: '22,00,000' } } }).lender!.audited!;
    expect('rows' in a).toBe(true);
    const rows = 'rows' in a ? Object.fromEntries(a.rows.map((r) => [r.id, r.n])) : {};
    expect(rows).toMatchObject({ sales: 2200000, pbdit: 440000, depreciation: 160000, interest: 70000, pbt: 210000, tax: 60000, pat: 150000, accrual: 310000 });
    expect('fy' in a && a.fy).toBe('2025-26');
  });
  it('ignores any of the four typed before, and shows nothing until the sales are typed', () => {
    const stale = { ...NO_LENDER, audited: { sales: '', pbdit: '9 L', depreciation: '1 L', interest: '1 L', tax: '1 L' } };
    expect(preview({ ...RUN, lender: stale }).lender?.audited).toBeUndefined();
    const a = preview({ ...RUN, lender: { ...stale, audited: { ...stale.audited, sales: '22 L' } } }).lender!.audited!;
    expect('rows' in a && a.rows.find((r) => r.id === 'pbdit')?.n).toBe(440000);
  });
  it('points to the books when they are not given yet; asks the five on the plan\'s walk', () => {
    expect(auditedOfWalk({ ...RUN, past: undefined })).toEqual({ needs: ['Your accounts for 2025-26, at the step "Profit and tax"'] });
    expect(auditedOfWalk({ ...RUN, latestFy: undefined })).toBeUndefined();
    expect(auditedOfWalk({ ...RUN, newBusiness: true })).toBeUndefined();
  });
});
