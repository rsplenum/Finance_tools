/** Why a lender asks for each part of the CMA, in the borrower's words (DESK-CMA): under a step's heading, always in the
 * Simple way and on a tick in the Professional (`hintsOn`). Every level quoted is the data's own. */
import TURNOVER from '../../../engine/data/cma.json';
import { inLakhs } from '../desk/inputs';
import type { Stop } from './heads';

const T = TURNOVER.turnover;
export const WHY: Partial<Record<Stop, string>> = {
  'b-in': 'The limit is worked out on next year’s sales. The lender compares them with these audited figures first.',
  'b-cost': 'These costs set your gross margin. A projected margin above the audited years needs a reason, such as a new product or a cheaper supplier.',
  'b-int': 'Keep cash-credit interest apart from term-loan interest. Only the term-loan part counts as debt service in the DSCR.',
  'b-own': 'Capital and reserves are your stake in the business. Loans from promoters or family can count with them once they are subordinated to the bank in writing.',
  'b-loans': 'Instalments due within 12 months are a current liability, so they lower the current ratio.',
  'b-trade': 'Suppliers’ credit already pays for part of your stock and debtors, so the bank finances only the rest.',
  'b-fixed': 'Machinery and buildings should be paid for with capital or a term loan. Form VI shows it when cash credit paid for them, and lenders decline limits for this.',
  'b-current': 'Form IV turns stock and debtors into holding days. More days mean a larger limit, so the lender asks why the days went up.',
  sales: `Up to a requirement of ${inLakhs(T.maxLimit)}, the bank finances ${T.needPct - T.marginPct}% of next year’s sales and the business brings ${T.marginPct}%.`,
  limit: 'If you have a limit today, this is a renewal or an enhancement, and the lender also checks your last sanction letter and how the account was run.',
};
