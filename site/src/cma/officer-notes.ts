/** What a credit officer would ask of the CMA (DESK-CMA): the engine's queries (`engine/cma-officer.ts`), each on the step
 * whose box answers it, on the notepad beside the line it questions, and in one line on a phone's bar. Nothing is worked
 * out here. */
import { brief as short } from '../desk/inputs';
import type { OfficerAsked, OfficerNote } from '../desk/contract';
import { cma } from '../../../engine/cma';
import { cmaOfficerQueries, isCma, type CmaQuery, type CmaQueryId } from '../../../engine/cma-officer';
import type { Stop } from './heads';
import { cmaBench, inputOf, type CmaState } from './model';

export type CmaAsked = OfficerAsked<Stop, CmaQueryId>;
const pct = (n: number) => `${+n.toFixed(1)}%`;
export function briefOf(q: CmaQuery): string {
  const by = short(Math.ceil(Math.abs(q.by ?? 0)));
  switch (q.id) {
    case 'mpbf': return `Limit is ${by} above the assessed MPBF`;
    case 'nwc': return `Net working capital is ${by} short`;
    case 'fund': return `${by} of short-term funds used long term`;
    case 'growth': return `Sales growth of ${pct(q.is)} is not explained`;
    case 'margin': return `A ${pct(q.is)} margin is above the audited years`;
    case 'stockDays': case 'debtorDays': case 'creditorDays': return `${q.id === 'stockDays' ? 'Stock' : q.id === 'debtorDays' ? 'Debtor' : 'Creditor'} days move to ${Math.round(q.is)}`;
    case 'quasi': return 'Subordinated loans are being repaid';
    case 'tolTnw': return 'TOL/TNW is above the benchmark';
    case 'iscr': return `Short by ${by} for interest (ISCR)`;
    case 'dscr': return `Short by ${by} for term-loan repayment (DSCR)`;
    case 'cash': return `Closing cash is short by ${short(Math.ceil(Math.abs(q.by ?? q.is)))}`;
    case 'drawings': return `Drawings are ${by} above the profit`;
  }
}
const boxOf = (field: string) => (field === 'quasi' ? 'fld-cma-quasi' : `fld-cma-${field.replace('.', '-')}`);
const stepOf = (field: string): Stop => (field === 'quasi' ? 'limit' : 'sales');

/** Every query on the case as it stands, the ones that stop it first; none before the figures are in. `short`: the closing
 * cash an arrangement being tried lacks at its limit. */
export function cmaAsks(s: CmaState, short?: number): CmaAsked[] {
  const x = inputOf(s), r = cma(x), { c, levels } = cmaBench(s);
  if ('needs' in r) return [];
  return cmaOfficerQueries(x, isCma(r) ? r : undefined, { case: c, levels, ...(short ? { short } : {}) }).map((q) => ({ id: q.id, step: stepOf(q.field), box: boxOf(q.field), tone: q.tone, brief: briefOf(q), eq: q.eq, says: q.says, question: q.question,
    ...(q.id === 'mpbf' ? { glance: briefOf(q) } : {}) }));
}
export function cmaNotes(asks: CmaAsked[]): Partial<Record<Stop, OfficerNote[]>> {
  const out: Partial<Record<Stop, OfficerNote[]>> = {};
  for (const q of asks) (out[q.step] ??= []).push({ id: q.id, box: q.box, tone: q.tone, question: q.question, says: `${q.eq}. ${q.says}` });
  return out;
}
