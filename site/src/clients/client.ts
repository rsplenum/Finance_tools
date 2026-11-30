/**
 * A client, typed once (SUBS2, docs/rows/SUBS2.md): the business's name, who runs it, its trade and its place, and its
 * books a year, in the CMA's heads, as typed. Every tool fills its own answers from it on a tap (`map.ts`); the figures
 * shown are worked again by the engine each time, never read back from here (CLAUDE.md 12). No PAN, GSTIN, Udyam or
 * Aadhaar number is kept: a box holding one is refused (CLAUDE.md 19). A firm's partners and a company's directors are kept
 * by name with their own income from it (SUBS2b, `Person`), for the loan eligibility to count for each of them.
 */
import { HEADS, type HeadId } from '../../../engine/cma';
import { PERSON_KINDS, bookBars, personIncomeOf, type BookBar, type PersonIncome, type PersonKind, type PersonYear } from '../../../engine/client';
import { fyOf } from '../../../engine/loan';
import { parseAmount } from '../../../engine/parse';
import { todayIso } from '../../../engine/review';
import { bookYears, headsOf } from './books';
import { BORROWERS } from '../../../engine/tax';
import { inr } from '../../../engine/util';
import { EXAMPLE } from '../cma/example';
import { whyNot } from '../report/read';

/** One year's books: each head as typed, by the year its April starts (2025 for 2025-26), so the years stay right as time turns. */
export type YearBooks = Partial<Record<HeadId, string>>;
export interface Client {
  /** The business's name, as on its papers. */
  name: string;
  /** Who runs it (engine/data/tax.json `borrowers`): it sets the tax every tool works; '' until said. */
  borrower: string;
  /** What it does, in a few words: "makes steel furniture". */
  trade: string;
  /** Where it works: a town, or the address as on its papers. */
  place: string;
  /** The audited years, by the year their April starts. */
  books: Record<string, YearBooks>;
  /** The worked example's client: fictional, marked so wherever it shows. */
  example?: boolean;
  /** A firm's partners or a company's directors, each with their own income from it (SUBS2b); optional. */
  people?: Person[];
}

/** A partner or a director: a name and their own income from the business, as typed; never an ID number or a date of birth. */
export interface Person {
  /** Kept with each project of theirs, so their case is never another's. */
  id: string;
  name: string;
  /** Their own income from the business a year, by the year its April starts (2025 for 2025-26), each kind as typed. */
  income: Record<string, Partial<Record<PersonKind, string>>>;
}
/** Each kind as the card and its form say it. */
export const PERSON_LABELS: Record<PersonKind, string> = {
  share: 'Share of profit', remuneration: 'Remuneration', capital: 'Interest on capital', director: 'Salary as director', commission: 'Commission',
};
/** What a firm or a company calls its people; none for a proprietor, whose income is the business's own. */
export const roleOf = (borrower: string) => (borrower === 'firm' ? 'partner' : borrower === 'company' ? 'director' : undefined);
export const kindsOf = (borrower: string): PersonKind[] => PERSON_KINDS[borrower] ?? [];
/** The year a person's income is typed for: the last year ended by today (its April's year: 2025 for 2025-26 on 30-11-2026). */
export const personYear = (today = todayIso()) => { const [y, m] = today.split('-').map(Number); return Number(fyOf(y, m).slice(0, 4)) - 1; };
/** The people the client's kind of business pays, with a name. */
export const peopleOf = (c: Pick<Client, 'borrower' | 'people'>) => (kindsOf(c.borrower).length ? (c.people ?? []).filter((p) => p.name.trim()) : []);
/** A person's years as numbers: a blank or unreadable box is absent, never 0. */
export function personYears(p: Person): Record<number, PersonYear> {
  return Object.fromEntries(Object.entries(p.income).map(([y, t]) => [Number(y),
    Object.fromEntries(Object.entries(t).flatMap(([k, v]) => { const n = parseAmount(v ?? ''); return n === undefined ? [] : [[k, n]]; }))]));
}
/** What comes over for a person, as the engine reads it (`personIncomeOf`). */
export const personIncome = (c: Pick<Client, 'borrower'>, p: Person): PersonIncome | undefined => personIncomeOf(personYears(p), kindsOf(c.borrower));
export const newPersonId = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`);
/** The people as kept: rows with nothing typed dropped, and only the kinds this kind of business pays. */
export function keptPeople(c: Client): Person[] | undefined {
  const kinds = kindsOf(c.borrower);
  if (!kinds.length) return undefined;
  const out = (c.people ?? []).map((p) => ({ ...p, name: p.name.trim(),
    income: Object.fromEntries(Object.entries(p.income).map(([y, t]) => [y, Object.fromEntries(Object.entries(t).filter(([k, v]) => kinds.includes(k as PersonKind) && v?.trim()))]).filter(([, t]) => Object.keys(t).length)) }))
    .filter((p) => p.name || Object.keys(p.income).length);
  return out.length ? out : undefined;
}

export const blankClient = (): Client => ({ name: '', borrower: '', trade: '', place: '', books: {} });
export const BORROWER_CHOICES = BORROWERS.map((b) => ({ value: b.id, label: b.label }));
export const borrowerName = (id: string) => BORROWERS.find((b) => b.id === id)?.label;

/** A box's key: the client's own, or a person's name or figure (`p:<id>:name`, `p:<id>:<kind>`). */
export type ClientField = 'name' | 'trade' | 'place' | `p:${string}`;
const here = (w: string) => w.replace('printed in the report', 'kept here').replace('in the report', 'here');
/**
 * What stops a client from being kept, by box: the name is needed; no box may hold an ID number or letters the PDF cannot
 * print; a person with a figure needs a name, and each figure must read as an amount, below nil only for a share of a loss.
 */
export function clientProblems(c: Client): Partial<Record<ClientField, string>> {
  const out: Partial<Record<ClientField, string>> = {};
  if (!c.name.trim()) out.name = 'Give the business’s name.';
  for (const k of ['name', 'trade', 'place'] as const) { const w = whyNot(c[k]); if (w) out[k] = here(w); }
  const kinds = kindsOf(c.borrower);
  if (kinds.length) for (const p of c.people ?? []) {
    const typed = Object.values(p.income).flatMap((t) => kinds.filter((k) => t[k]?.trim()).map((k) => [k, t[k] as string] as const));
    const w = whyNot(p.name);
    if (w) out[`p:${p.id}:name`] = here(w);
    else if (!p.name.trim() && typed.length) out[`p:${p.id}:name`] = `Give the ${roleOf(c.borrower)}’s name.`;
    for (const [k, t] of typed) {
      const n = parseAmount(t);
      if (n === undefined) out[`p:${p.id}:${k}`] = 'Type an amount, like 4,80,000 or 4.8 L.';
      else if (n < 0 && k !== 'share') out[`p:${p.id}:${k}`] = 'It cannot be below nil.';
    }
  }
  return out;
}

/** What stops a project's name being kept: it is needed, and holds no ID number (CLAUDE.md 19). */
export function projectNameProblem(name: string): string | undefined {
  if (!name.trim()) return 'Give it a name.';
  return whyNot(name)?.replace('printed in the report', 'kept here').replace('in the report', 'here');
}

export { bookYears } from './books';

/** The client's books as its card draws them: sales and profit before tax a year, both read and worked by the engine. */
export const barsOf = (c: Pick<Client, 'books'>): BookBar[] => bookBars(Object.fromEntries(bookYears(c).map((y) => [y, headsOf(c, y)])));

/**
 * The worked example's client: fictional case K, the steel furniture company of the CMA's example (tests/cma.test.ts),
 * with its three audited years, 2023-24 to 2025-26, as the CMA's example types them.
 */
export const EXAMPLE_CLIENT: Client = {
  name: 'Kiran Steel Furniture', borrower: 'company', trade: 'Makes steel furniture', place: 'Pune', example: true,
  books: Object.fromEntries([2023, 2024, 2025].map((y, k) => [String(y),
    Object.fromEntries(HEADS.map((h) => [h.id, inr(EXAMPLE.rows[h.id][k] * 100000)])) as YearBooks])),
};
