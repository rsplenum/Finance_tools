/**
 * A client, typed once (SUBS2, docs/rows/SUBS2.md): the business's name, who runs it, its trade and its place, and its
 * books a year, in the CMA's heads, as typed. Every tool fills its own answers from it on a tap (`map.ts`); the figures
 * shown are worked again by the engine each time, never read back from here (CLAUDE.md 12). No PAN, GSTIN, Udyam or
 * Aadhaar number is kept: a box holding one is refused (CLAUDE.md 19).
 */
import { HEADS, type HeadId } from '../../../engine/cma';
import { bookBars, type BookBar } from '../../../engine/client';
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
}

export const blankClient = (): Client => ({ name: '', borrower: '', trade: '', place: '', books: {} });
export const BORROWER_CHOICES = BORROWERS.map((b) => ({ value: b.id, label: b.label }));
export const borrowerName = (id: string) => BORROWERS.find((b) => b.id === id)?.label;

export type ClientField = 'name' | 'trade' | 'place';
/** What stops a client from being kept, by box: the name is needed; no box may hold an ID number or letters the PDF cannot print. */
export function clientProblems(c: Client): Partial<Record<ClientField, string>> {
  const out: Partial<Record<ClientField, string>> = {};
  if (!c.name.trim()) out.name = 'Give the business’s name.';
  for (const k of ['name', 'trade', 'place'] as const) { const w = whyNot(c[k]); if (w) out[k] = w.replace('printed in the report', 'kept here').replace('in the report', 'here'); }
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
