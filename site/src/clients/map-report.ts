/** The project report's map from a client (SUBS2): the name, what it does, where, and who runs it; the rest as typed.
 *  Tested in tests/clients-map.test.ts. */
import type { ReportState } from '../report/model';
import { or } from './books';
import type { Client } from './client';

export function toReport(c: Client, s: ReportState): ReportState {
  return { ...s, ...(c.borrower ? { borrower: c.borrower as ReportState['borrower'] } : {}),
    doc: { ...s.doc, name: or(c.name, s.doc.name), activity: or(c.trade, s.doc.activity), address: or(c.place, s.doc.address) } };
}
