/** Every note the eligibility can raise on the made-up cases, with its figures in it: what `npm run notes` prints and
 * `tests/plain-words.test.ts` reads. Nobody's case; the figures are round ones made up here. */
import type { EligInput } from '../../engine/eligibility';
import { wayRows } from '../../engine/eligibility';
import { bridgesOf, closureRows, eligDiagnosisOf, eligOfficerQueries, eligRead, runEligSeat } from '../../engine/elig-officer';
import { runElig, seatOf } from '../../engine/elig-seat';
import { closureSaid } from '../../site/src/eligibility/Deck';
import { loanName, working, principalSays, repayPlan, stepSays, whyNone } from '../../site/src/eligibility/words';
import { ELIG_CASES } from '../elig-cases';

const L = 100000, TODAY = '2026-11-28';
const at = (o: object) => ({ today: TODAY, simple: true, joint: false, ...o }) as unknown as EligInput;
const loan = (type: string, emi: number, ends: string, o: object = {}) => ({ type, emi, ends, who: 1, pays: 'all', ...o });
const own = { purpose: 'ready', loan: 'home', letting: false, ratePct: 8.5 };

/** A salary that stops at 60 with rent that goes on: one EMI ends at 60 though the rent does not. */
export const RETIRES = at({ ...own, letting: true, ownsHome: true, asset: { value: 150 * L, marginPct: 20 }, letValue: 30000, anyRunning: true,
  applicants: [{ age: 42, retireAge: 60, itr: { tax: 0 }, incomes: [{ kind: 'salary', amount: 130000 }, { kind: 'rent', amount: 20000, rent: { tax: 0, upkeep: 0 } }] }],
  loans: [loan('Personal', 12000, '2029-03'), loan('Personal', 8000, '2028-06', { balance: 1.4 * L }), loan('Vehicle', 14000, '2031-01', { balance: 5.5 * L })] });
export const NOTE_CASES: Record<string, EligInput> = { 'salary to 60, rent after it': RETIRES, ...ELIG_CASES,
  'two applicants': at({ ...own, joint: true, asset: { value: 200 * L, marginPct: 20 }, own: 20 * L, wanted: 150 * L, anyRunning: false,
    applicants: [{ age: 50, retireAge: 60, itr: { tax: 0 }, incomes: [{ kind: 'salary', amount: 120000 }, { kind: 'variable', amount: 600000 }] }, { age: 38, retireAge: 60, itr: { tax: 0 }, incomes: [{ kind: 'salary', amount: 70000 }] }] }) };

/** What a case says, one sentence or note a line, each with the part it is from. */
export function saidOf(i: EligInput): string[] {
  const e = runElig(i), r = eligRead(i, e), out: string[] = [], add = (at: string, s?: string) => { if (s) out.push(`[${at}] ${s}`); };
  add('no loan', whyNone(i, e));
  if (!r) return [`[missing] ${e.missing.join(', ')}`];
  for (const q of eligOfficerQueries(i, e)) add(q.id, `${q.says} ${q.question}`);
  add('short', eligDiagnosisOf(i, e)?.says);
  for (const c of closureRows(i, runEligSeat(i, e, seatOf(i, e, 0)))) add('close', `${c.name}: ${closureSaid(c)}`);
  for (const b of bridgesOf(i, e)?.list ?? []) add('bridge', `${b.name}: ${b.does}`);
  for (const w of wayRows(e)) for (const p of repayPlan(w.way, e, i.applicants.length, 'page')) add(w.key, `${p.pay} ${p.note}`);
  for (const w of wayRows(e)) if (w.vs) add(w.key, w.id === 'principal' ? principalSays(w, e.hold) : w.id === 'step' ? stepSays(w, i.stepPct ?? 5) : undefined);
  for (const s of working(i, e, loanName(i.loan))) add('working', s);
  return out;
}
export const finished = (): Record<string, string[]> => Object.fromEntries(Object.entries(NOTE_CASES).map(([k, i]) => [k, saidOf(i)]));
