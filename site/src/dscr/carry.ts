/**
 * The DSCR's carried case (DSCR-WB, after WB2's site/src/report/carry.ts): a DSCR guide's workbench and the DSCR statement
 * read the same five answers from an address, so the guide's button opens /dscr/ on the guide's own case with the reader's
 * figures in place. Each answer is one the DSCR's walk asks (the loan, its rate, its years, the profit, its growth), kept
 * as typed; the address carries amounts as plain digits and drops anything that does not read as its kind. The case is
 * drawn in the month the guides draw theirs (GUIDE_MONTH), so the page and the statement agree to the rupee.
 */
import { running, MACHINE, OFFICE, FIRM, LLP, type Running, type DscrExample } from './examples';
import { POOJA, LAKSHMI, RAVI, GUIDE_MONTH } from '../guide/cases';
import { exampleLoaded, type Case } from './worked';
import { EXAMPLE } from './words';
import type { ExampleCase } from '../LoadExample';
import { parseAmount } from '../../../engine/parse';
import { inr } from '../../../engine/util';

type Kind = 'amount' | 'rate' | 'growth' | 'years';
/** The answers a DSCR workbench may change, by the key the address carries. */
export const DSCR_FIELDS: Record<'amount' | 'rate' | 'years' | 'profit' | 'growth', Kind> = { amount: 'amount', rate: 'rate', years: 'years', profit: 'amount', growth: 'growth' };
export type DscrKey = keyof typeof DSCR_FIELDS;
export type DscrOver = Record<DscrKey, string>;
const KEYS = Object.keys(DSCR_FIELDS) as DscrKey[];

/** The guides whose button opens the DSCR statement on their own case, by the page's slug; the Excel page (/dscr/excel/,
 * a format page) opens its case unchanged. */
export type DscrGuideId = 'formula' | 'benchmark' | 'average-or-lowest' | 'gross-and-net' | 'term-loan' | 'iscr' | 'excel' | 'project-report';
const RUNS: Partial<Record<DscrGuideId, { x: Running; name: string }>> = {
  formula: { x: MACHINE, name: 'Kiran Precision Works' },
  benchmark: { x: POOJA, name: 'Pooja Bakers' },
  'average-or-lowest': { x: LLP, name: 'Tarang Consulting LLP' },
  'gross-and-net': { x: OFFICE, name: 'Nirmala Clinics' },
  'term-loan': { x: FIRM, name: 'Sharma Brothers' },
  iscr: { x: LAKSHMI, name: 'Lakshmi Cold Storage' },
  excel: { x: RAVI, name: 'Ravi Auto Spares' },
};
const IDS: DscrGuideId[] = ['formula', 'benchmark', 'average-or-lowest', 'gross-and-net', 'term-loan', 'iscr', 'excel', 'project-report'];
/** Asha Traders, the plan's case, as exampleLoaded types it. */
const PLAN: DscrOver = { amount: '12 L', rate: '12', years: '5', profit: '6 L', growth: '5' };

/** The guide's case's answers, as its walk typed them. */
export function overOfGuide(id: DscrGuideId): DscrOver {
  const r = RUNS[id];
  return r ? { amount: r.x.amount, rate: r.x.rate, years: r.x.years, profit: r.x.books.pbt, growth: r.x.growth } : { ...PLAN };
}
/** The guide's case with these answers in place, drawn in `month`: a running business's profit is its latest audited
 * year's profit before tax; the plan's is its first year's profit before interest, depreciation and tax. */
export function guideCase(id: DscrGuideId, o: DscrOver, month = GUIDE_MONTH): Case {
  const r = RUNS[id];
  if (r) return running({ ...r.x, amount: o.amount, rate: o.rate, years: o.years, growth: o.growth, books: { ...r.x.books, pbt: o.profit } }, month);
  return exampleLoaded(month, o);
}
/** What the profit box is, by the case's kind. */
export const profitIsPlan = (id: DscrGuideId) => !RUNS[id];
/** The running business behind a guide, if it has books. */
export const runningOf = (id: DscrGuideId): Running | undefined => RUNS[id]?.x;

const amountOf = (v: string) => { const n = parseAmount(v); return n !== undefined ? n : undefined; };
/** The value as the address carries it, or undefined when it does not read as its kind. */
function plain(k: DscrKey, v: string): string | undefined {
  const kind = DSCR_FIELDS[k];
  if (kind === 'amount') { const n = amountOf(v); return n === undefined || (k === 'amount' && n <= 0) ? undefined : String(n); }
  const n = Number(v.replace(/[%\s]/g, ''));
  if (v.trim() === '' || !Number.isFinite(n)) return undefined;
  if (kind === 'years') return Number.isInteger(n) && n >= 1 && n <= 30 ? String(n) : undefined;
  if (kind === 'growth') return n > -50 && n < 100 ? String(n) : undefined;
  return n > 0 && n < 50 ? String(n) : undefined;
}
/** Two answers read alike: amounts by their value ('12 L' and '12,00,000'), the rest by their number. */
export const sameDscr = (k: DscrKey, a: string, b: string) => a.trim() === b.trim() || (plain(k, a) !== undefined && plain(k, a) === plain(k, b));

/** For the address: the answers that differ from the case's, each read as its kind. */
export function dscrQuery(base: DscrOver, now: DscrOver): string {
  const q = new URLSearchParams();
  for (const k of KEYS) { if (sameDscr(k, now[k], base[k])) continue; const p = plain(k, now[k]); if (p !== undefined) q.set(k, p); }
  return q.toString();
}
/** The answers an address carries over the base, each as its box shows it (an amount with its commas). */
export function readDscr(search: string, base: DscrOver): DscrOver {
  const q = new URLSearchParams(search), out = { ...base };
  for (const k of KEYS) { const v = q.get(k); const p = v === null ? undefined : plain(k, v); if (p !== undefined) out[k] = DSCR_FIELDS[k] === 'amount' ? inr(Number(p), Number.isInteger(Number(p)) ? 0 : 2) : p; }
  return out;
}

const PREFIX = 'guide-';
/** The statement's address for a guide's case, with the reader's changes; the Excel guide's opens it plain. */
export const dscrHref = (id: DscrGuideId | undefined, query: string) => (id ? `/dscr/?example=${PREFIX}${id}${query ? `&${query}` : ''}` : '/dscr/');
/** The guide an example id names, when it is one. */
export const carriedDscr = (id: string | null | undefined): DscrGuideId | undefined => {
  const c = id?.startsWith(PREFIX) ? id.slice(PREFIX.length) : '';
  return (IDS as string[]).includes(c) ? (c as DscrGuideId) : undefined;
};
/** The statement's case for a guide's example id and address. */
export const carriedDscrCase = (id: DscrGuideId, search: string): Case => guideCase(id, readDscr(search, overOfGuide(id)));
/** The band's words while a guide's case is open on the statement. */
export function carriedDscrExample(id: DscrGuideId, changed: boolean): ExampleCase {
  const name = RUNS[id]?.name ?? EXAMPLE.name;
  return { id: `${PREFIX}${id}`, name, line: `${name}, from the DSCR guide${changed ? ', with your changes' : ''}`, hints: {} };
}
/** The library entry a guide's id stands for, for the statement's loader. */
export const carriedEntry = (id: DscrGuideId, search: string): DscrExample => ({
  case: carriedDscrExample(id, new URLSearchParams(search).toString().replace(/(^|&)example=[^&]*/, '') !== ''),
  make: () => carriedDscrCase(id, search),
});
