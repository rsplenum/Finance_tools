/** The CMA's map from a client (SUBS2): the name, who runs it (its tax), and the three audited columns from the client's
 *  years that match them, head by head: a head the client lacks keeps what the column holds, and a year the client lacks
 *  leaves its column as it was. Tested in tests/clients-map.test.ts. */
import { HEADS, type HeadId } from '../../../engine/cma';
import type { CmaState } from '../cma/model';
import { or } from './books';
import type { Client, YearBooks } from './client';

/** A year's books with every head, blank where not typed: the CMA's and the projections' shape. */
export const fullYear = (b: YearBooks | undefined): Record<HeadId, string> =>
  Object.fromEntries(HEADS.map((h) => [h.id, b?.[h.id as HeadId] ?? ''])) as Record<HeadId, string>;

/** The client's typed heads laid over a column, one by one. */
export const over = (was: Partial<Record<HeadId, string>> | undefined, b: YearBooks): Record<HeadId, string> =>
  ({ ...fullYear(was as YearBooks), ...Object.fromEntries(Object.entries(b).filter(([, t]) => t?.trim()).map(([h, t]) => [h, (t as string).trim()])) });

export function toCma(c: Client, s: CmaState): CmaState {
  const figures = { ...s.figures };
  (['a1', 'a2', 'a3'] as const).forEach((id, i) => {
    const b = c.books[String(s.startYear - 3 + i)];
    if (b && Object.values(b).some((t) => t?.trim())) figures[id] = over(s.figures[id], b);
  });
  return { ...s, doc: { ...s.doc, name: or(c.name, s.doc.name) }, ...(c.borrower ? { taxBy: c.borrower } : {}), figures };
}
