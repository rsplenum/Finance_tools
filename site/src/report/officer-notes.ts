/** What a credit officer would ask of the figures so far, by the step that asks them (REPORT37-W3): the engine's queries
 * (`engine/officer.ts`), each on the screen where its answer is typed. Nothing is worked out here. */
import { officerQueries, type OfficerQuery } from '../../../engine/officer';
import { boxOfField } from './limits';
import { inputOf, plainOf, shareFor, type ReportState } from './model';
import { otherOf } from './offers';
import { stepOfBox, type StepId } from './steps';

/** Already said beside its own box, so only the officer's question is added. */
const SAID = new Set<OfficerQuery['id']>(['deficit', 'loanShare', 'limitAboveGap', 'margin', 'moratoriumShort']);
const BOX: Record<string, string> = { fixedCosts: 'fld-fixedMonth', collateral: 'fld-collateral', wcLimit: 'fld-wcLimit', variablePct: 'fld-variablePct',
  'loan.amount': 'fld-tl-amount', 'loan.tenureMonths': 'fld-tenure', 'loan.moratoriumMonths': 'fld-tl-moratorium' };
export interface OfficerNote { id: string; box: string; says?: string; question: string; tone: OfficerQuery['tone'] }
export function officerNotes(s: ReportState): Partial<Record<StepId, OfficerNote[]>> {
  const o = otherOf(s), most = o?.shareMost, out: Partial<Record<StepId, OfficerNote[]>> = {};
  const qs = officerQueries(inputOf(s), { kind: s.kind, of: shareFor(s), category: s.category,
    ...(s.bankMargin?.trim() ? { marginPct: plainOf(s.bankMargin) } : {}), ...(o && most !== undefined ? { scheme: { label: o.short, mostPct: most } } : {}) });
  for (const q of qs) {
    const box = BOX[q.field] ?? boxOfField(q.field);
    if (!box) continue;
    const step = stepOfBox(box, s) as StepId;
    (out[step] ??= []).push({ id: q.id, box, tone: q.tone, question: q.question, // The bar beside the loan says the usual share, never the scheme's own limit.
      ...(SAID.has(q.id) && !(q.id === 'loanShare' && most !== undefined) ? {} : { says: `${q.eq}. ${q.says}` }) });
  }
  return out;
}
