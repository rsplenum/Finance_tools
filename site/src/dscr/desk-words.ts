/** The words of the DSCR's desk: the notepad's own, and why each step asks what it asks (the Simple way's hints; a tick in the Professional). */
import type { StepId } from './steps';

export const D = {
  parts: { who: 'The borrower', books: 'Latest audited year', ahead: 'Projected profit', running: 'Existing loans', loan: 'The new loan' },
  instalment: 'Instalment', done: 'Done', see: 'See the statement',
  gate: 'The statement opens once the case meets the benchmark.',
  gateTry: 'These changes meet the benchmark. Use them to open the statement.',
  terms: {
    tax: 'Tax rate', taxBy: 'By the kind of borrower chosen',
    holiday: 'Interest during the moratorium', months: (n: number) => `${n} month${n === 1 ? '' : 's'} before the first instalment`,
    how: { paid: 'Paid each month', added: 'Added to the loan', lump: 'Paid in one sum at its end' } as Record<'paid' | 'added' | 'lump', string>,
    loan: (n: number, of: number) => (of > 1 ? `Existing loan ${n}` : 'Existing loan'),
    sum: (amount: string, rate: string) => `${amount} at ${rate}`, term: (taken: string, tenure: string) => `Disbursed in ${taken}, repaid over ${tenure}`,
  },
  works: 'Works', short: 'Falls short', lowest: (x: string) => `Lowest DSCR ${x}`,
  /** Drawings at nil in the cockpit (UX-99.7). */
  noDrawings: 'Drawings are ₹0. The borrowing capacity below is overstated until living expenses are deducted.',
  drawingsBox: 'Drawings a month', drawingsSet: 'Deduct drawings',
};

export const WHY: Partial<Record<StepId, string>> = {
  who: 'A bank checks the cash left to pay the loan. In a proprietorship or a partnership the household lives on the same cash, so what the owners take out comes off first. A company pays its directors a salary, which is already a cost.',
  pl: 'The cash that can pay the loan starts from profit after tax. Depreciation is added back because no money leaves the business for it.',
  lb: 'Term-loan interest is added back to the cash. It is then counted once, with the principal, in the debt service. Interest on a cash-credit limit stays a cost.',
  ahead: 'Loans are repaid from profits still to come. The bank compares the projected years with the audited year.',
  plan: 'Profit before interest, depreciation and tax is where the cash to repay starts. Interest on a cash-credit limit and tax come off it.',
  growth: 'A bank accepts growth the business has already shown. A higher figure needs orders or added capacity behind it.',
  running: 'The bank tests the new loan alone, then every loan together. An instalment already running takes its share of the cash first.',
  loan: 'The amount, the rate and the tenure set the instalment. The instalments of one year are what that year’s cash must cover.',
  repay: 'Equal instalments cost the same each month. Equal principal starts higher, falls every month and costs less interest in all.',
};
