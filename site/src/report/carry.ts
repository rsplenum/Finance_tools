/**
 * The shared query reader (WB2): a guide's workbench and the project report read the same few answers from an address,
 * so the guide's button opens the report on the guide's case with the reader's own figures in place. Each field is one
 * of the report's own answers (the machinery, the loan, PMEGP's category ...), kept as the report keeps it, as typed; the
 * address carries amounts as plain digits and drops anything that does not read as its kind. The workbench works its
 * figures with the report's engine on the same state, so the page and the report agree to the rupee.
 */
import { monthOfDay, tenureText, withTenure, type ReportState } from './model';
import { exampleSellFrom } from './example';
import { CASES } from '../guide/report-cases';
import type { ExampleCase } from '../LoadExample';
import { parseAmount } from '../../../engine/parse';
import { inr } from '../../../engine/util';

type Kind = 'amount' | 'rate' | 'months' | 'years' | readonly string[];
interface Field { kind: Kind; get: (s: ReportState) => string; put: (s: ReportState, v: string) => ReportState }

/** The answers a workbench may change, by the key the address carries. */
export const FIELDS = {
  machinery: { kind: 'amount', get: (s) => s.cost.machinery, put: (s, v) => ({ ...s, cost: { ...s.cost, machinery: v } }) },
  building: { kind: 'amount', get: (s) => s.cost.building, put: (s, v) => ({ ...s, cost: { ...s.cost, building: v } }) },
  loan: { kind: 'amount', get: (s) => s.loan.amount, put: (s, v) => ({ ...s, loan: { ...s.loan, amount: v } }) },
  /** Blank: the report works the limit out from the sales; typed: the limit asked for. */
  limit: { kind: 'amount', get: (s) => (s.wcBy === 'typed' ? s.wcLimit ?? '' : ''), put: (s, v) => (v.trim() ? { ...s, wcBy: 'typed', wcLimit: v } : { ...s, wcBy: 'worked', wcLimit: '' }) },
  rate: { kind: 'rate', get: (s) => s.loan.ratePct, put: (s, v) => ({ ...s, loan: { ...s.loan, ratePct: v } }) },
  /** The total tenure in months, the moratorium inside it (PR-02). */
  tenure: { kind: 'months', get: tenureText, put: withTenure },
  /** An address shared before PR-02 carried the years after the moratorium: still read, never written. */
  years: { kind: 'years', get: () => '', put: (s, v) => (v ? { ...s, tenure: '', years: v } : s) },
  category: { kind: ['general', 'special'], get: (s) => s.category ?? '', put: (s, v) => ({ ...s, category: v as ReportState['category'] }) },
  area: { kind: ['urban', 'rural'], get: (s) => s.area ?? '', put: (s, v) => ({ ...s, area: v as ReportState['area'] }) },
  /** Mudra's Tarun Plus opens only to a borrower who has repaid a Tarun loan. */
  tarun: { kind: ['yes', 'no'], get: (s) => (s.tarunRepaid ? 'yes' : 'no'), put: (s, v) => ({ ...s, tarunRepaid: v === 'yes' }) },
  activity: { kind: ['manufacturing', 'service'], get: (s) => s.activity ?? '', put: (s, v) => ({ ...s, activity: v as ReportState['activity'] }) },
} satisfies Record<string, Field>;
export type FieldKey = keyof typeof FIELDS;
/** A workbench's answers, as typed. */
export type Over = Partial<Record<FieldKey, string>>;

const KEYS = Object.keys(FIELDS) as FieldKey[];
const amountOf = (v: string) => { const n = parseAmount(v); return n !== undefined && n >= 0 ? n : undefined; };

/** The value as the address carries it, or undefined when it does not read as its kind ('' is a blank limit). */
function plain(k: FieldKey, v: string): string | undefined {
  const kind = FIELDS[k].kind as Kind;
  if (Array.isArray(kind)) return kind.includes(v) ? v : undefined;
  if (kind === 'amount') { const n = amountOf(v); return n === undefined ? undefined : String(n); }
  const n = Number(v.replace(/[%\s]/g, ''));
  if (v.trim() === '' || !Number.isFinite(n) || n <= 0) return undefined;
  if (kind === 'months' || kind === 'years') return Number.isInteger(n) && n <= (kind === 'months' ? 360 : 30) ? String(n) : undefined;
  return n < 50 ? String(n) : undefined;
}
/** A carried value as the report's box shows it: an amount with its commas. */
const shown = (k: FieldKey, v: string) => (FIELDS[k].kind === 'amount' ? inr(Number(v), Number.isInteger(Number(v)) ? 0 : 2) : v);

/** Two answers to one key read alike: amounts by their value ('12 L' and '12,00,000'), the rest as typed. */
export const sameAnswer = (k: FieldKey, a: string | undefined, b: string | undefined) =>
  FIELDS[k].kind === 'amount' ? (a ?? '').trim() === (b ?? '').trim() || (amountOf(a ?? '') !== undefined && amountOf(a ?? '') === amountOf(b ?? '')) : (a ?? '') === (b ?? '');

/** The case's answers for these keys, as the report holds them. */
export const overOf = (s: ReportState, keys: FieldKey[]): Over => Object.fromEntries(keys.map((k) => [k, FIELDS[k].get(s)]));
/** The case with these answers in place. */
export const withOver = (s: ReportState, o: Over): ReportState => KEYS.reduce((x, k) => (o[k] === undefined ? x : FIELDS[k].put(x, o[k]!)), s);

/** The answers an address carries, only the keys asked for (all by default), each as its box shows it. */
export function readOver(search: string, keys: FieldKey[] = KEYS): Over {
  const q = new URLSearchParams(search), out: Over = {};
  for (const k of keys) { const v = q.get(k); if (v === null) continue; const p = plain(k, v); if (p !== undefined && p !== '') out[k] = shown(k, p); }
  return out;
}
/** For the address: the answers that differ from the case's, each read as its kind; a blank limit is left out. */
export function queryOf(base: Over, now: Over): string {
  const q = new URLSearchParams();
  for (const k of KEYS) {
    const v = now[k];
    if (v === undefined || sameAnswer(k, v, base[k])) continue;
    const p = plain(k, v);
    if (p !== undefined && p !== '') q.set(k, p);
  }
  return q.toString();
}

/** The guides whose workbench opens the report, by the case each works. */
export type CaseId = 'pmegp' | 'mudra' | 'msme' | 'pmfme' | 'odop' | 'cgtmse';
/** The cases a scheme page's workbench runs (SchemeBench.tsx); the CGTMSE case opens only from the sample report. */
export type BenchId = Exclude<CaseId, 'cgtmse'>;
export const CARRIED: Record<CaseId, { name: string; from: string }> = {
  pmegp: { name: 'A leaf-plate unit', from: 'the PMEGP page' },
  mudra: { name: 'A tailoring shop', from: 'the Mudra page' },
  msme: { name: 'A corrugated box unit', from: 'the MSME loan page' },
  pmfme: { name: 'A mango-pulp unit', from: 'the PMFME page' },
  odop: { name: 'A raisin unit', from: 'the ODOP page' },
  cgtmse: { name: 'A packaging unit', from: 'the sample project report' },
};
const PREFIX = 'guide-';
/** The report's address for a guide's case, with the reader's changes. */
export const reportHref = (id: CaseId, query: string) => `/project-report/?example=${PREFIX}${id}${query ? `&${query}` : ''}`;
/** The case an example id names, when it is a guide's. */
export const carriedId = (id: string | null | undefined): CaseId | undefined => {
  const c = id?.startsWith(PREFIX) ? id.slice(PREFIX.length) : '';
  return c in CARRIED ? (c as CaseId) : undefined;
};
/** The report's state for a guide's case: the guide's answers, its sales starting from this month as every example's do,
 * and the reader's changes from the address. */
export const carriedCase = (id: CaseId, search: string, today: Date): ReportState =>
  withOver({ ...CASES[id], asOf: monthOfDay(today), sellFrom: exampleSellFrom(today) }, readOver(search));
/** The band's words while a guide's case is open. */
export const carriedExample = (id: CaseId, changed: boolean): ExampleCase => ({
  id: `${PREFIX}${id}`, name: CARRIED[id].name,
  line: `${CARRIED[id].name}, from ${CARRIED[id].from}${changed ? ', with your changes' : ''}`, hints: {},
});
