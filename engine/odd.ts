/**
 * Odd answers (PROVE1, was PROVE5; rule 16, flag and never restrict): a figure past any end a lender would think of,
 * answered as typed and said once on the answer, so the borrower can look again. Nothing here changes a figure or refuses
 * a case; each edge is a dated value in `engine/data/` (CLAUDE.md 13), never a lender's norm.
 *
 * - A holiday longer than the longest a lender commonly allows a whole loan, holiday and all (`ratios.json` term): the DSCR
 *   and the project report, for each new loan (`plan` in engine/dscr.ts).
 * - A working-capital limit above a full first year's sales (`report.json` workingCapital.aboveSales): the project report.
 *
 * Each line is an equation (EQN1): the figure typed, the sign, the edge and what the edge is, then the one question.
 */
import RATIOS from './data/ratios.json';
import DATA from './data/report.json';
import { inr, saidApart } from './util';

/** The fact an odd answer is about: the proving ground reads these to tell a tool that spoke from one that was silent. */
export type OddId = 'holiday' | 'limit';
export interface Odd { id: OddId; text: string }

const monthsText = (n: number) => `${inr(n, Number.isInteger(n) ? 0 : 2)} month${n === 1 ? '' : 's'}`;

/** A new loan's holiday past the longest whole loan; `who` names the loan when there are several ("New term loan 2"). */
export function oddHoliday(months: number | undefined, who?: string): Odd | undefined {
  const most = RATIOS.term.longestMonths;
  if (typeof months !== 'number' || !Number.isFinite(months) || months <= most) return undefined;
  return { id: 'holiday', text: `${who ? `${who}: moratorium` : 'Moratorium'} of ${monthsText(months)} is more than ${monthsText(most)}, the longest tenure lenders commonly allow for a whole loan, moratorium included. The figures are calculated as entered: is ${monthsText(months)} right?` };
}

/** A working-capital limit above a full first year's sales (`fy`, the first year with twelve months of sales). */
export function oddLimit(limit: number, sales: number | undefined, fy: string | undefined): Odd | undefined {
  const times = DATA.workingCapital.aboveSales.times;
  if (!(limit > 0) || typeof sales !== 'number' || !(sales > 0) || !fy || limit <= sales * times) return undefined;
  // Money in a sentence in lakh or crore (UXR2b), the two read apart however close.
  const [asked, year] = saidApart(limit, sales);
  return { id: 'limit', text: `Working-capital limit of ${asked} is more than ${year}, a full first year’s sales (${fy}). A limit is drawn against stock and debtors, which are only part of a year’s sales. The figures are calculated as entered: is ${asked} right?` };
}
