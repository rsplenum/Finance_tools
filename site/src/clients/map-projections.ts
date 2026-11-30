/** The projections' map from a client (SUBS2): the name, who runs it, and last year's books (and the year before's) as the
 *  CMA hands them over (PROJ1), head by head: a head the client lacks keeps what was typed. Tested in tests/clients-map.test.ts. */
import { emptyState as cmaEmpty } from '../cma/model';
import { booksFromCma, type ProjState } from '../projections/model';
import { or } from './books';
import type { Client } from './client';
import { over, toCma } from './map-cma';

export function toProjections(c: Client, s: ProjState): ProjState {
  const fromClient = booksFromCma(toCma(c, cmaEmpty(s.startYear)));
  const books = fromClient && { last: over(s.books.last, fromClient.last), before: over(s.books.before, fromClient.before) };
  const out: ProjState = { ...s, doc: { ...s.doc, name: or(c.name, s.doc.name) }, borrower: c.borrower || s.borrower };
  if (!books) return out;
  // As the projections bring the CMA's books on a tap: two years typed are taken as not audited, one as audited.
  return { ...out, books, audited: s.audited || (Object.values(books.before).some((t) => t.trim()) ? 'no' : 'yes') };
}
