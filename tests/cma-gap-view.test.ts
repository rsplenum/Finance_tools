/**
 * CMA4 step 3: the gap's hints in words, from the page's state. Fictional case G (tests/cma-gap.test.ts), balanced at
 * ₹1,02,24,000, typed as the borrower types it in the latest audited year; each slip is the engine's, the words the view's.
 * Every figure here was worked again by an exact-fraction script (CMA4 session, check/gap.py in its notes).
 */
import { describe, expect, it } from 'vitest';
import { emptyState, type CmaState } from '../site/src/cma/model';
import { gapView } from '../site/src/cma/gap';

const G: Record<string, string> = {
  sales: '1,94,60,000', otherIncome: '38,000', materials: '1,21,47,000', otherDirect: '19,26,000', employees: '15,84,000', sga: '11,93,000',
  depreciation: '4,12,000', wcInterest: '2,87,000', tlInterest: '1,96,000', tax: '3,48,000', drawings: '1,20,000',
  capital: '18,75,000', reserves: '14,62,000', promoterLoans: '4,85,000', termLoans: '21,36,000', tlDue12: '3,84,000', bankWc: '26,48,000',
  creditors: '13,27,000', otherCl: '2,91,000', netBlock: '31,56,000', nonCurrent: '2,17,000', stock: '29,83,000', debtors: '27,64,000',
  cash: '3,49,000', otherCa: '7,55,000',
};
const typed = (change: Record<string, string> = {}): CmaState => {
  const s = emptyState(2026);
  return { ...s, figures: { ...s.figures, a3: { ...s.figures.a3, ...G, ...change } } };
};

describe('the gap’s hints', () => {
  it('say nothing while the year balances, or while a box is empty', () => {
    expect(gapView(typed(), 'a3')).toBeUndefined();
    expect(gapView(typed({ cash: '' }), 'a3')).toBeUndefined();
  });

  it('point to an instalment counted twice, in both views’ words', () => {
    const v = gapView(typed({ otherCl: '6,75,000' }), 'a3')!;
    expect(v.title).toBe('Where the ₹3,84,000 may be');
    expect(v.lines).toEqual([{ head: 'otherCl', text: 'The ₹3,84,000 of term loans due within 12 months may be in Other current liabilities and provisions too: it belongs only inside the term loans.' }]);
    expect(v.sides).toBe('The assets add to ₹1,02,24,000, the liabilities to ₹1,06,08,000: the audited totals show which side is off. Nothing here is changed for you.');
    expect(gapView(typed({ otherCl: '6,75,000' }), 'a3', true)!.sides).toBe('What it has adds to ₹1,02,24,000, what it owes and owns to ₹1,06,08,000: the audited totals show which side is off. Nothing here is changed for you.');
  });

  it('name a figure typed in lakh with what it would be', () => {
    const v = gapView(typed({ stock: '29.83' }), 'a3')!;
    expect(v.lines.map((l) => l.text)).toContain('Stock, typed ₹29.83, may be ₹29,83,000: typed in lakh.');
  });

  it('group the digits that may be swapped, a box each', () => {
    const v = gapView(typed({ debtors: '26,74,000' }), 'a3')!;
    const swap = v.lines.find((l) => l.items)!;
    expect(swap.text).toBe('Two digits may be swapped in one of these:');
    expect(swap.items!.map((x) => x.head)).toEqual(['capital', 'creditors', 'debtors', 'cash']);
    expect(swap.items![2].text).toBe('Debtors: ₹26,74,000 may be ₹27,64,000');
  });

  it('give the whole gap and half of it when no one figure explains it', () => {
    const v = gapView(typed({ otherCa: '11,65,000' }), 'a3')!;
    expect(v.title).toBe('No one figure explains the ₹4,10,000');
    expect(v.lines).toEqual([{ text: 'Look on the audited balance sheet for ₹4,10,000: a figure left out or counted twice. Or for ₹2,05,000: one on the wrong side.' }]);
  });
});
