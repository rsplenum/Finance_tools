/** The Assumptions page of the DSCR's notepad (DESK-DSCR): beside what is taken as given, the terms the borrower gave that the
 * statement rests on: the tax of their kind of business, the moratorium's interest and each running loan. */
import { expect, test } from 'vitest';
import { DSCR_EXAMPLES } from '../site/src/dscr/examples';
import { caseOf } from '../site/src/dscr/case-view';
import { assumedRows, termRows } from '../site/src/dscr/desk';
import { previewOf } from '../site/src/dscr/worked';

const rowsOf = (id: string, change: (s: ReturnType<(typeof DSCR_EXAMPLES)[number]['make']>['s']) => typeof s = (s) => s) => {
  const made = DSCR_EXAMPLES.find((x) => x.case.id === id)!.make('2027-01'), c = { ...made, s: change(made.s) }, view = caseOf(c, previewOf(c.s), []);
  const stated = assumedRows(view, () => false, () => undefined);
  return [...stated, ...termRows(c.s, view, stated)].map((x) => x.row);
};

test('a running loan, a moratorium and the tax of the borrower stand among the assumptions, only where the case has them', () => {
  const firm = rowsOf('firm'), llp = rowsOf('llp'), asha = rowsOf('asha');
  expect(firm.find((r) => r.id === 'terms-loan-0')).toMatchObject({ what: 'Existing loan', shown: '₹8,00,000 at 9%', brief: 'Disbursed in October 2024, repaid over 5 years' });
  expect(firm.find((r) => r.id === 'terms-tax')!.shown).toMatch(/^31\.2%/);
  expect(llp.find((r) => r.id === 'terms-holiday')).toMatchObject({ shown: 'Paid each month', brief: '6 months before the first instalment' });
  expect(asha.filter((r) => /^terms-(loan|holiday)/.test(r.id))).toEqual([]);
  for (const id of ['asha', 'machine', 'office', 'firm', 'llp', 'press']) expect(rowsOf(id).filter((r) => r.what === 'Tax rate' || r.id === 'slot-tax'), id).toHaveLength(1);
});

test('drawings typed stay on the page with their figure', () => {
  expect(rowsOf('machine', (s) => ({ ...s, drawings: '30000' })).find((r) => r.id === 'slot-drawings')).toMatchObject({ what: 'Drawings', shown: '₹30,000 per month' });
});
