import { describe, expect, it } from 'vitest';
import { beyond, plain } from '../site/src/words';

// NEW4: each assumption shows a one-sentence reason; a tap shows only what the whole why says beyond it, never the reason twice.
describe('beyond: the whole why, less its reason', () => {
  it('says nothing when the why is the reason', () => {
    expect(beyond('Few small businesses have them', 'Few small businesses have them.')).toBe('');
  });
  it('drops the reason when the why opens with it', () => {
    expect(beyond('A usual condition of a term loan. If any are repaid sooner, add the repayments in Professional mode', 'A usual condition of a term loan.'))
      .toBe('If any are repaid sooner, add the repayments in Professional mode');
    expect(beyond('The usual for a term loan; type the month in expert mode', 'The usual for a term loan.')).toBe('type the month in expert mode');
  });
  it('drops a first sentence the reason opens with', () => {
    expect(beyond('Leaving it out errs low. Add it if the asset adds to profit, from the month it starts running', 'Leaving it out errs low, on the careful side.'))
      .toBe('Add it if the asset adds to profit, from the month it starts running');
  });
  it('says nothing when the why is the reason in other words', () => {
    expect(beyond('The only growth asked for is in sales', "Only the growth in sales is asked, so profit keeps this year's share of sales.")).toBe('');
    expect(beyond('How chartered accountants and banks usually work it for term loans', 'How banks and chartered accountants usually work it for a term loan.')).toBe('');
  });
  it('keeps a why that says much more', () => {
    const why = 'Other income would put the profit in higher slabs, and the old regime (with deductions) is not offered: type a rate if either applies';
    expect(beyond(why, 'The new regime is the default; other income would raise the rate.')).toBe(why);
  });
  it('keeps the why whole when there is no reason', () => {
    expect(beyond('Anything at all', undefined)).toBe('Anything at all');
  });
});

describe('plain: no record codes or file names on screen', () => {
  it('strips decision codes, file names and dated codes', () => {
    expect(plain('The middle (E2, D-DATA-09)')).toBe('The middle');
    expect(plain('The commonly quoted examples (benchmarks in dscr.json); each lender sets its own')).toBe('The commonly quoted examples; each lender sets its own');
    expect(plain("Today's balance sheet is not asked (O3, 26-11-2026); the DSCR counts each loan in full")).toBe("Today's balance sheet is not asked; the DSCR counts each loan in full");
  });
});
