/**
 * The DSCR's map from a client (SUBS2): the name, what it does and where on the paper; who runs it; the latest audited year;
 * and the books as its books screen takes them, year by year from the latest: the profit worked by the engine
 * (`engine/client.ts`, twice), the tax, depreciation and both interests as typed, the principal repaid left blank for the
 * DSCR to ask, since no head holds it (CLAUDE.md 14). Only what the client gave becomes the borrower's. Tested in
 * tests/clients-map.test.ts.
 */
import { pastLinesOf } from '../../../engine/client';
import { fyOf } from '../../../engine/loan';
import { SIZING_KEYS, booksOf, withMine, writeBooks, writeFact, type BooksAnswer, type Case, type FactId } from '../dscr/worked';
import { bookYears, headsOf, or, say } from './books';
import type { Client } from './client';

export function toDscr(c: Client, x: Case): Case {
  let s: Case['s'] = { ...x.s, doc: { ...x.s.doc, borrower: or(c.name, x.s.doc.borrower), activity: or(c.trade, x.s.doc.activity), address: or(c.place, x.s.doc.address) } };
  const mine: FactId[] = [];
  if (c.borrower) { s = writeFact(s, 'borrower', c.borrower); mine.push('borrower'); }
  const years = bookYears(c);
  if (years.length) {
    s = writeFact(s, 'fy', fyOf(years[0], 4)); mine.push('fy');
    const blank = booksOf(s);
    const a: BooksAnswer = { years: blank.years.map((y, i) => {
      const lines = pastLinesOf(headsOf(c, years[0] - i)), out = { ...y };
      for (const k of SIZING_KEYS) if (k !== 'principalTL') out[k] = say(lines[k as keyof typeof lines]);
      return out;
    }) };
    if (a.years.some((y) => Object.values(y).some((t) => t.trim()))) s = writeBooks(s, a);
  }
  return { ...x, s, mine: withMine(x.mine, mine) };
}
