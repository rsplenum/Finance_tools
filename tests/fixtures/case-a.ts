/**
 * Fictional case A (docs/GOLDEN-CASES.md), as a user types it on the DSCR page: a "None" for other non-cash charges and
 * other term loans, and one figure for working-capital interest and the tax rate, each answered once for every year.
 * Worked by hand in tests/dscr.test.ts; its figures on the map (`docs/twins.json`, `case-a`) are read from here.
 */
import { START, type State } from '../../site/src/dscr/model';

export const CASE_A: State = {
  ...START, source: 'plan', method: 'common',
  loan: { amount: '12 L', ratePct: '12', disbursed: '2026-04', moratoriumMonths: '6', instalments: '12', repayment: 'quarterly' },
  cells: { pbdit: ['5,00,000', '7,50,000', '8,00,000', '8,00,000'], depreciation: ['1,50,000', '1,30,000', '1,10,000', '1,00,000'], interestOther: ['50,000'], taxPct: ['25'] },
  modes: { pbdit: 'years', depreciation: 'years', nonCash: 'none', otherLoans: 'none', interestOther: 'same', taxPct: 'same' },
};
export const TARGETS = { average: '1.50', minimum: '1.20' };
