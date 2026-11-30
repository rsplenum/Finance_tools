/**
 * The light part every tool loads with the client band (SUBS2): which years a client's books hold, what a tool took from
 * the client, and the books a tool holds, kept back into the card. It reads amounts with the engine's own parser and
 * imports no tool, so the band adds little to a page; each tool's own map (`map-<tool>.ts`) loads only when a client is
 * picked. A blank or unreadable head stays out, never 0 (CLAUDE.md 14).
 */
import type { HeadId } from '../../../engine/cma';
import type { YearHeads } from '../../../engine/client';
import { fyOf } from '../../../engine/loan';
import { parseAmount } from '../../../engine/parse';
import { inr } from '../../../engine/util';
import type { CmaState } from '../cma/model';
import type { ProjState } from '../projections/model';
import type { Client, YearBooks } from './client';

/** The tools a client opens in, by the key each keeps its pick under. */
export type ToolId = 'dscr' | 'report' | 'cma' | 'projections' | 'eligibility';

/** The years that hold a typed figure, latest first. */
export const bookYears = (c: Pick<Client, 'books'>): number[] =>
  Object.entries(c.books).filter(([, b]) => Object.values(b).some((t) => t?.trim())).map(([y]) => Number(y)).filter(Number.isFinite).sort((a, b) => b - a);

/** A client's text, laid over the tool's only where the client holds one. */
export const or = (mine: string, theirs: string | undefined) => (mine.trim() ? mine.trim() : theirs ?? '');
/** A year's heads read as numbers: a blank or unreadable head stays out, never 0. */
export const headsOf = (c: Pick<Client, 'books'>, y: number): YearHeads => {
  const out: YearHeads = {};
  for (const [h, t] of Object.entries(c.books[String(y)] ?? {})) { const n = parseAmount(t ?? ''); if (n !== undefined) out[h as HeadId] = n; }
  return out;
};
/** An engine figure as a box takes it: whole rupees, or two places for a fraction; blank when there is none. */
export const say = (n: number | undefined) => (n === undefined ? '' : inr(n, Number.isInteger(n) ? 0 : 2));

/** What a tool took from the client, for the line under the band: the facts and the years. */
/** What the business calls the people whose own income the eligibility counts (SUBS2b); none for a proprietor. */
/** A label inside a sentence: its first letter small, unless it opens with a short form kept in capitals ("GST", "PAT"). */
export const lowerFirst = (t: string) => (/^[A-Z]{2}/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1));
export const ROLE: Partial<Record<string, { one: string; of: string }>> = { firm: { one: 'partner', of: 'firm' }, company: { one: 'director', of: 'company' } };
/** `who`: on the eligibility, the partner or director the loan is for, by their id in the card. */
export function brought(c: Client, tool: ToolId, who?: string): string {
  const years = bookYears(c), n = years.length;
  const books = n ? `its books for ${years.slice().reverse().map((y) => fyOf(y, 4)).join(', ')}` : '';
  if (tool === 'eligibility') {
    if (c.borrower === 'proprietor') return n ? `The proprietor’s business income from ${fyOf(years[0], 4)}.` : 'Nothing yet: its books bring the proprietor’s business income.';
    // A firm's or a company's profit is not a person's income: only the person's own income from it comes over.
    const r = ROLE[c.borrower], p = c.people?.find((x) => x.id === who && x.name.trim());
    if (!r) return 'Nothing yet: say who runs the business in the card.';
    if (p) return `${p.name.trim()}’s own income from the ${r.of}, never its profit.`;
    return c.people?.some((x) => x.name.trim()) ? `Nothing yet: pick the ${r.one} the loan is for, with Change.` : `Nothing yet: add each ${r.one} and their own income to the card.`;
  }
  // Only the facts the card holds, as each tool takes them: the DSCR and the report put the trade and the place on the paper.
  const paper = tool === 'report' || tool === 'dscr';
  const facts = ['its name', paper && c.trade && 'what it does', paper && c.place && 'where it works', c.borrower && 'who runs it'].filter(Boolean) as string[];
  const said = facts.length > 1 ? `${facts.slice(0, -1).join(', ')} and ${facts[facts.length - 1]}` : facts[0];
  const tail = tool === 'report' ? '.' : books ? `, with ${books}.` : '. No books yet.';
  return `${said.charAt(0).toUpperCase()}${said.slice(1)}${tail}`;
}

/** The books a CMA holds, as a client keeps them: each audited column with a figure typed, by the year its April starts. */
export function booksOfCma(s: CmaState): Record<string, YearBooks> {
  const out: Record<string, YearBooks> = {};
  (['a1', 'a2', 'a3'] as const).forEach((id, i) => { const y = typedOf(s.figures[id]); if (y) out[String(s.startYear - 3 + i)] = y; });
  return out;
}
/** The books the projections hold: last year's and the year before's. */
export function booksOfProjections(s: ProjState): Record<string, YearBooks> {
  const out: Record<string, YearBooks> = {}, last = typedOf(s.books.last), before = typedOf(s.books.before);
  if (last) out[String(s.startYear - 1)] = last;
  if (before) out[String(s.startYear - 2)] = before;
  return out;
}
const typedOf = (f: Partial<Record<HeadId, string>> | undefined): YearBooks | undefined => {
  const out: YearBooks = {};
  for (const [h, t] of Object.entries(f ?? {})) if (t?.trim()) out[h as HeadId] = t.trim();
  return Object.keys(out).length ? out : undefined;
};
/** Whether a tool's books add a year or a figure to the client's, or change one: alike as amounts, or as text where unread. */
export function addsBooks(c: Client, b: Record<string, YearBooks>): boolean {
  return Object.entries(b).some(([y, heads]) => Object.entries(heads).some(([h, t]) => {
    const was = (c.books[y]?.[h as HeadId] ?? '').trim(), a = parseAmount(was), n = parseAmount(t ?? '');
    return a !== undefined && n !== undefined ? a !== n : was !== (t ?? '').trim();
  }));
}
/** The client with a tool's books laid over its own, year by year and head by head. */
export const withBooks = (c: Client, b: Record<string, YearBooks>): Client =>
  ({ ...c, books: Object.fromEntries([...new Set([...Object.keys(c.books), ...Object.keys(b)])].map((y) => [y, { ...c.books[y], ...b[y] }])) });
