/** What a credit officer would ask of the figures so far, by the step that asks them (REPORT37-W3, W4): the engine's queries
 * (`engine/officer.ts`), each on the screen where its answer is typed, on the notepad beside the line it questions, and in
 * one line on a phone's bar. Nothing is worked out here. */
import { inr } from '../../../engine/util';
import { officerQueries, type OfficerQuery } from '../../../engine/officer';
import { boxOfField } from './limits';
import { inputOf, plainOf, shareFor, type ReportState } from './model';
import { otherOf } from './offers';
import { stepOfBox, type StepId } from './steps';

/** Already said beside its own box, so only the officer's question is added. */
const SAID = new Set<OfficerQuery['id']>(['deficit', 'loanShare', 'limitAboveGap', 'margin', 'moratoriumShort']);
const BOX: Record<string, string> = { fixedCosts: 'fld-fixedMonth', collateral: 'fld-collateral', wcLimit: 'fld-wcLimit', variablePct: 'fld-variablePct',
  'loan.amount': 'fld-tl-amount', 'loan.tenureMonths': 'fld-tenure', 'loan.moratoriumMonths': 'fld-tl-moratorium' };

/** One query as the notepad writes it. `brief`: the same in a phone's one line. */
export interface OfficerAsked { id: OfficerQuery['id']; step: StepId; box: string; tone: OfficerQuery['tone']; brief: string; eq: string; says: string; question: string }
/** An amount short enough for a phone's bar: ₹24.1 L, ₹1.25 Cr. */
const short = (n: number) => (n >= 1e7 ? `₹${+(n / 1e7).toFixed(2)} Cr` : n >= 1e5 ? `₹${+(n / 1e5).toFixed(1)} L` : `₹${inr(n)}`);
const months = (n: number) => `${n} month${n === 1 ? '' : 's'}`;
function briefOf(q: OfficerQuery): string {
  const { is, by } = q;
  if (is === undefined || by === undefined) return q.says;
  switch (q.id) {
    case 'deficit': return `Costs exceed sales by ${short(by)} a year`;
    case 'netLoss': return `The first full year loses ${short(by)}`;
    case 'loanShare': return q.norm === undefined ? q.says : `Loan ${short(by)} above ${+q.norm.toFixed(1)}% of project cost`;
    case 'limitAboveGap': return `Limit is ${short(by)} above the working-capital gap`;
    case 'margin': return `A ${+is.toFixed(1)}% margin is unusually high`;
    case 'netMargin': return `A ${+is.toFixed(1)}% net profit is unusually high`;
    case 'securityCover': return `Security is ${short(by)} short`;
    case 'tenure': return `Loan runs ${months(by)} longer than usual`;
    case 'moratoriumShort': return `EMIs start ${months(by)} before sales`;
    default: return `EMIs start ${months(by)} after first sales`;
  }
}
const queriesOf = (s: ReportState): OfficerQuery[] => {
  const o = otherOf(s), most = o?.shareMost;
  return officerQueries(inputOf(s), { kind: s.kind, of: shareFor(s), category: s.category,
    ...(s.bankMargin?.trim() ? { marginPct: plainOf(s.bankMargin) } : {}), ...(o && most !== undefined ? { scheme: { label: o.short, mostPct: most } } : {}) });
};
/** Every query on the case so far, the ones that stop it first. */
export function officerAsks(s: ReportState): OfficerAsked[] {
  return queriesOf(s).flatMap((q) => { const box = BOX[q.field] ?? boxOfField(q.field);
    return box ? [{ id: q.id, step: stepOfBox(box, s) as StepId, box, tone: q.tone, brief: briefOf(q), eq: q.eq, says: q.says, question: q.question }] : []; });
}

export interface OfficerNote { id: string; box: string; says?: string; question: string; tone: OfficerQuery['tone'] }
export function officerNotes(s: ReportState, asks = officerAsks(s)): Partial<Record<StepId, OfficerNote[]>> {
  const most = otherOf(s)?.shareMost, out: Partial<Record<StepId, OfficerNote[]>> = {};
  for (const q of asks) (out[q.step] ??= []).push({ id: q.id, box: q.box, tone: q.tone, question: q.question, // The bar beside the loan says the usual share, never the scheme's own limit.
    ...(SAID.has(q.id) && !(q.id === 'loanShare' && most !== undefined) ? {} : { says: `${q.eq}. ${q.says}` }) });
  return out;
}
