/**
 * The credit officer's questions on a DSCR (DESK-DSCR), beside the answers they rest on: at the foot of the step that asked,
 * on the notepad's line and in the bar above. The engine raises each one (engine/dscr-officer.ts); here is only the box it is
 * answered in and the few words that name it.
 */
import { dscrOfficerQueries, type DscrComputed, type DscrField, type DscrQuery, type DscrQueryId } from '../../../engine/dscr-officer';
import { runSeat } from '../../../engine/dscr-seat';
import type { OfficerAsked, OfficerNote } from '../desk/contract';
import { brief as short } from '../desk/inputs';
import { dscrCaseOf, type State } from './model';
import { stepOf, stepOfSlot, stepsOf, type StepId } from './steps';

export type DscrAsked = OfficerAsked<StepId, DscrQueryId>;

/** The question's few words, before its equation: what is short, high or missing. */
function briefOf(q: DscrQuery): string {
  const by = short(Math.ceil(Math.abs(q.by ?? 0)));
  switch (q.id) {
    case 'worst-year': return q.by ? `${q.fy} is ${by} short of cash` : `${q.fy} misses its benchmark`;
    case 'average': return q.by ? `The average is ${by} short of cash` : 'The average misses its benchmark';
    case 'part-year': return 'A part year lifts the average';
    case 'no-drawings': return 'No drawings are deducted';
    case 'depreciation': return `${q.fy} repayment depends on depreciation`;
    case 'existing-debt': return 'Existing loans pull the DSCR below the benchmark';
    case 'all-borrowings': return 'DSCR is lower on all borrowings';
    case 'moratorium': return q.by ? `The moratorium costs ${by} of interest` : 'A long moratorium';
    case 'thin-rate': return 'DSCR falls below the benchmark if the rate rises 1 point';
    case 'thin-profit': return 'DSCR falls below the benchmark if profit falls a little';
  }
}

/** Where a field is answered in this case: its step, and the box the officer's `Review` lands on. */
export function placeOf(s: State, field: DscrField): { step: StepId; box: string } {
  const plan = s.source === 'plan', has = (id: StepId) => stepsOf(s).some((x) => x.id === id), first = (...ids: StepId[]) => ids.find(has) ?? stepsOf(s)[0].id;
  const fact = (id: Parameters<typeof stepOf>[1], ...or: StepId[]): StepId => stepOf(s, id) ?? first(...or);
  switch (field) {
    case 'pbdit': return plan ? { step: fact('profit', 'plan'), box: 'fld-fd-profit' } : { step: fact('ahead', 'ahead'), box: 'fld-fd-ahead' };
    case 'amount': return { step: fact('amount', 'loan'), box: 'fld-fd-amount' };
    case 'instalments': case 'moratoriumMonths': return { step: fact('years', 'loan'), box: 'fld-fd-years' };
    case 'ratePct': return { step: fact('rate', 'loan'), box: 'fld-fd-rate' };
    case 'drawings': return { step: stepOfSlot(s, 'drawings') ?? first('who'), box: 'fld-dscr-drawings' };
    case 'depreciation': return plan ? { step: fact('depreciation', 'plan'), box: 'fld-fd-depreciation' } : { step: stepOfSlot(s, 'depreciation') ?? first('ahead', 'growth'), box: 'fld-fd-depreciation' };
    case 'running': return { step: fact('emis', 'running'), box: 'fld-fd-emis' };
    case 'interestOther': return plan ? { step: fact('interest', 'plan'), box: 'fld-fd-interest' } : { step: stepOfSlot(s, 'interest') ?? first('ahead', 'growth'), box: 'fld-fd-interest' };
  }
}

/** Every question the figures raise, in the engine's order; none until the case can be worked. */
export function dscrAsks(s: State): DscrAsked[] {
  const c = dscrCaseOf(s), run = c && runSeat(c);
  if (!c || !run) return [];
  const computed: DscrComputed = { statement: run.statement, years: run.plan.years, profit: run.plan.profit };
  return dscrOfficerQueries(c, computed).map((q) => ({ id: q.id, ...placeOf(s, q.field), tone: q.tone, brief: briefOf(q), eq: q.eq, says: q.says, question: q.question }));
}

/** The same questions at the foot of the step each is answered on. */
export function dscrNotes(asks: DscrAsked[]): Partial<Record<StepId, OfficerNote[]>> {
  const out: Partial<Record<StepId, OfficerNote[]>> = {};
  for (const q of asks) (out[q.step] ??= []).push({ id: q.id, box: q.box, tone: q.tone, question: q.question, says: `${q.eq}. ${q.says}` });
  return out;
}
