/**
 * Glue only, built on ANSWER1's glue (`../answer1/calc.ts`): the Simple path's facts in, the page's own figures out.
 * Every amount, ratio, month and break point is read from the repo's engine or the DSCR page's pure model; nothing is
 * worked out here. Added for ANSWER2: the ready plans the page offers when the loan falls short (`optionsFor`, worked.ts),
 * and the kinds of borrower (`BORROWER_CHOICES`, model.ts).
 */
import { caseOf, fmt, work, type Facts } from '../answer1/calc';
import { BORROWER_CHOICES } from '../../../site/src/dscr/model';
import { optionsFor, previewOf } from '../../../site/src/dscr/worked';

export { fmt, work };
export const borrowers = BORROWER_CHOICES.map((b) => ({ id: b.id, label: b.label }));

export interface Plan { id: string; title: string; amount: number; instalments: number; rows: { label: string; was?: string; now: string }[]; more: string }
/** The page's "Make it work" plans for this case, each with the loan it turns the facts into. */
export function plans(f: Facts): Plan[] {
  const c = caseOf(f);
  return optionsFor(c.s, previewOf(c.s)).map((o) => ({ id: o.id, title: o.title, amount: o.terms.amount, instalments: o.terms.instalments, rows: o.rows, more: o.more }));
}
