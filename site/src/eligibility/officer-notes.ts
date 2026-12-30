/**
 * The credit officer's questions on an eligibility (DESK-ELIG), beside the answers they rest on: at the foot of the step
 * that asked, on the notepad's line and in the bar above. The engine raises each one (engine/elig-officer.ts); here is only
 * the box it is answered in and the few words that name it.
 */
import type { EligInput, Eligibility, Question } from '../../../engine/eligibility';
import { eligOfficerQueries, type EligQuery, type EligQueryId } from '../../../engine/elig-officer';
import type { OfficerAsked, OfficerNote } from '../desk/contract';
import { brief as short } from '../desk/inputs';
import { LAST, askOf, boxOf, stopOf, type Stop } from './steps';

export type EligAsked = OfficerAsked<string, EligQueryId>;

/** The question's few words: what is short, high or missing. */
function briefOf(q: EligQuery): string {
  const by = short(Math.ceil(Math.abs(q.by ?? 0)));
  switch (q.id) {
    case 'foirCap': return `The loan your income allows is ${by} less than you need`;
    case 'ltvCap': return `The loan the property allows is ${by} less than you need`;
    case 'ageCap': return `Retirement age reduces the loan by ${by}`;
    case 'gap': return 'The price is not fully covered yet'; // The amount is said once on the answer (UX-115), and in the note itself.
    case 'ownCap': return 'Your savings are less than the margin';
    case 'emis': return `Existing EMIs reduce the loan by ${by}`;
    case 'rateRise': return q.norm !== undefined && q.is > q.norm ? 'If the rate rises by 1%, the FOIR goes above the limit' : 'If the rate rises by 1%, the EMI is more than your income allows';
    case 'variable': return 'Variable pay is a large part of the income';
    case 'rent': return 'Rent needs written proof';
    case 'selfIncome': return 'ITRs must support the income';
    case 'selfAge': return `The loan continues after age ${q.norm}`;
    case 'retire': return 'Retirement age not entered';
  }
}

/** Where a question of the engine's is answered in this case: its step, and the box `Review` lands on. */
const NEAR: Partial<Record<string, string[]>> = { wanted: ['mind', 'newLoan'], value: ['property', 'price'], margin: ['property', 'price'], own: ['property', 'price'], rate: ['newLoan'], emis: ['g1', 'running'], retireAge: ['p1'] };
export function placeOf(stops: Stop[], field: string, who?: number): { step: string; box: string } {
  const id = field as Question['id'], s = stopOf(stops, id, who), q = askOf(s, id, who);
  if (s && q) return { step: s.id, box: boxOf(q) };
  // Asked only in Expert, or folded into another box: the step that holds what it rests on.
  const near = [...(who ? [`g${who}`, `p${who}`] : []), ...(NEAR[field] ?? []), 'g1', 'p1'], at = near.map((x) => stops.find((y) => y.id === x)).find(Boolean) ?? stops.find((x) => x.id !== LAST) ?? stops[0];
  return { step: at.id, box: at.qs[0] ? boxOf(at.qs[0]) : `step-${at.id}-h` };
}

/** What stops the case, the largest sum first, so the phone's bar and Review open on it; the funding gap leads a tie, as the sum still to be found. */
const byWeight = (a: EligQuery, b: EligQuery) => (a.tone !== b.tone ? (a.tone === 'stop' ? -1 : 1) : a.tone === 'ask' ? 0 : (b.by ?? 0) - (a.by ?? 0) || Number(b.id === 'gap') - Number(a.id === 'gap'));
/** Every question the figures raise, those that stop the case by their size, then the rest in the engine's order; none until an answer is worked. */
export const eligAsks = (stops: Stop[], i: EligInput, e: Eligibility): EligAsked[] =>
  [...eligOfficerQueries(i, e)].sort(byWeight).map((q) => ({ id: q.id, ...placeOf(stops, q.field, q.who), tone: q.tone, brief: briefOf(q), says: q.says, question: q.question }));

/** The same questions at the foot of the step each is answered on. */
export function eligNotes(asks: EligAsked[]): Partial<Record<string, OfficerNote[]>> {
  const out: Partial<Record<string, OfficerNote[]>> = {};
  for (const q of asks) (out[q.step] ??= []).push({ id: q.id, box: q.box, tone: q.tone, question: q.question, says: q.says });
  return out;
}
