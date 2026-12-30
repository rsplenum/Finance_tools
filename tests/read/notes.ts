/** Every note the eligibility can raise on the made-up cases, with its figures in it: what `npm run notes` prints and
 * `tests/plain-words.test.ts` reads. Nobody's case; the figures are round ones made up here. */
import type { EligInput } from '../../engine/eligibility';
import { wayRows } from '../../engine/eligibility';
import { bridgesOf, closureRows, eligDiagnosisOf, eligOfficerQueries, eligRead, runEligSeat } from '../../engine/elig-officer';
import { runElig, seatOf } from '../../engine/elig-seat';
import { closingLead, closureSaid, soonSaid } from '../../site/src/eligibility/Deck';
import { loanName, working, planSaid, principalSays, repayPlan, stepSays, whyNone } from '../../site/src/eligibility/words';
import { ELIG_CASES } from '../elig-cases';

const L = 100000, TODAY = '2026-11-28';
const at = (o: object) => ({ today: TODAY, simple: true, joint: false, ...o }) as unknown as EligInput;
const loan = (type: string, emi: number, ends: string, o: object = {}) => ({ type, emi, ends, who: 1, pays: 'all', ...o });
const own = { purpose: 'ready', loan: 'home', letting: false, ratePct: 8.5 };

/** A salary that stops at 60 with rent that goes on: one EMI ends at 60 though the rent does not. */
export const RETIRES = at({ ...own, letting: true, ownsHome: true, asset: { value: 150 * L, marginPct: 20 }, letValue: 30000, anyRunning: true,
  applicants: [{ age: 42, retireAge: 60, itr: { tax: 0 }, incomes: [{ kind: 'salary', amount: 130000 }, { kind: 'rent', amount: 20000, rent: { tax: 0, upkeep: 0 } }] }],
  loans: [loan('Personal', 12000, '2029-03'), loan('Personal', 8000, '2028-06', { balance: 1.4 * L }), loan('Vehicle', 14000, '2031-01', { balance: 5.5 * L })] });
/** Rahul's case (UX-115), made up by them: the margin alone is ₹1 lakh short, the whole purchase ₹35.6 lakh. */
export const SHORT_TWICE = at({ today: '2026-12-30', ...own, ownsHome: false, asset: { value: 80 * L, marginPct: 20 }, own: 15 * L, anyRunning: true,
  applicants: [{ dob: '1984-05-10', retireAge: 60, itr: { tax: 0, other: 0 }, incomes: [{ kind: 'salary', amount: 90000 }] }],
  loans: [loan('Personal', 10956, '2029-06', { balance: 2.85 * L }), loan('Vehicle', 15000, '2032-06', { balance: 7 * L }), loan('Personal', 6000, '2027-07', { balance: 0.4 * L }), loan('Credit card', 1042, '2028-03')] });
const one = (kind: string, amount: number, o: object = {}, a: object = {}) => ({ joint: false, anyRunning: false, applicants: [{ age: 45, itr: { tax: 0, other: 0 }, incomes: [{ kind, amount, ...o }], ...a }] });
export const NOTE_CASES: Record<string, EligInput> = { 'short twice': SHORT_TWICE, 'salary to 60, rent after it': RETIRES,
  'asks above the property': at({ ...own, purpose: undefined, loan: 'mortgage', forWhom: 'own', ratePct: 10, asset: { value: 60 * L, marginPct: 40 }, wanted: 45 * L, ...one('salary', 150000, {}, { retireAge: 60 }) }),
  'business past 70': at({ ...own, purpose: undefined, loan: 'mortgage', forWhom: 'own', ratePct: 10, asset: { value: 100 * L, marginPct: 40 }, ...one('business', 1500000, { exitAge: 75 }, { age: 62 }) }),
  'no retirement age': at({ ...own, asset: { value: 90 * L, marginPct: 20 }, own: 40 * L, ...one('salary', 120000, {}, { noRetire: true }) }),
  'expected rent': at({ ...own, letting: true, asset: { value: 80 * L, marginPct: 20 }, letValue: 200 * L, own: 30 * L, ...one('salary', 120000, {}, { retireAge: 60 }) }),
  'savings under the margin': at({ ...own, asset: { value: 80 * L, marginPct: 20 }, own: 17 * L, charges: 3 * L, wanted: 60 * L, ...one('salary', 200000, {}, { retireAge: 60 }) }),
  'a shorter tenure asked': at({ ...own, asset: { value: 90 * L, marginPct: 20 }, years: 10, wanted: 60 * L, ...one('salary', 90000, {}, { retireAge: 65 }), anyRunning: true, loans: [loan('Vehicle', 15000, '2031-01', { balance: 5 * L })] }),
  'salary stops, business goes on': at({ ...own, asset: { value: 200 * L, marginPct: 20 }, joint: true, anyRunning: false,
    applicants: [{ age: 50, retireAge: 60, itr: { tax: 0 }, incomes: [{ kind: 'salary', amount: 120000 }] }, { age: 40, itr: { tax: 0 }, incomes: [{ kind: 'business', amount: 900000, exitAge: 68 }] }] }), ...ELIG_CASES,
  'two applicants': at({ ...own, joint: true, asset: { value: 200 * L, marginPct: 20 }, own: 20 * L, wanted: 150 * L, anyRunning: false,
    applicants: [{ age: 50, retireAge: 60, itr: { tax: 0 }, incomes: [{ kind: 'salary', amount: 120000 }, { kind: 'variable', amount: 600000 }] }, { age: 38, retireAge: 60, itr: { tax: 0 }, incomes: [{ kind: 'salary', amount: 70000 }] }] }) };

/** What a case says, one sentence or note a line, each with the part it is from. */
export function saidOf(i: EligInput): string[] {
  const e = runElig(i), r = eligRead(i, e), out: string[] = [], add = (at: string, s?: string) => { if (s) out.push(`[${at}] ${s}`); };
  add('no loan', whyNone(i, e));
  if (!r) return [`[missing] ${e.missing.join(', ')}`];
  for (const q of eligOfficerQueries(i, e)) add(q.id, `${q.says} ${q.question}`);
  add('short', eligDiagnosisOf(i, e)?.says);
  const rows = closureRows(i, runEligSeat(i, e, seatOf(i, e, 0)));
  if (rows.some((c) => !c.soon && c.extra >= 1)) add('close', closingLead(rows));
  for (const c of rows) add('close', closureSaid(c) && `${c.name}: ${closureSaid(c)}`);
  if (rows.some((c) => c.soon)) add('close', soonSaid(rows.filter((c) => c.soon).map((c) => c.name)));
  for (const b of bridgesOf(i, e)?.list ?? []) add('bridge', `${b.name}: ${b.does}`);
  for (const w of wayRows(e)) for (const p of repayPlan(w.way, e, i.applicants.length, 'page')) add(w.key, planSaid(p, repayPlan(w.way, e, i.applicants.length, 'page').length));
  for (const w of wayRows(e)) if (w.vs) add(w.key, w.id === 'principal' ? principalSays(w, e.hold) : w.id === 'step' ? stepSays(w, i.stepPct ?? 5) : undefined);
  for (const s of working(i, e, loanName(i.loan))) add('working', s);
  return out;
}
export const finished = (): Record<string, string[]> => Object.fromEntries(Object.entries(NOTE_CASES).map(([k, i]) => [k, saidOf(i)]));
