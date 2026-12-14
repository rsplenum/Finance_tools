/**
 * ACCT3: what the account page shows of the workspace, worked from its records alone (no figure of money): each client
 * with its latest document, the most recently busy first, and how many documents were made this month. A document made
 * is a version kept in Your clients (a paper record, clients/store.ts `addPaper`), on any device in step.
 */
import type { ToolId } from '../clients/books';
import type { ClientRecord, PaperRecord } from '../clients/store';

export interface ClientLine {
  id: string; name: string; sample: boolean; trade: string; place: string;
  /** The newest version of any of its projects' documents, or none yet. */
  latest?: { tool: ToolId; at: string };
  /** When it was last busy: the client changed or a document made, ISO. */
  busy: string;
}

/** The clients, the most recently busy first, each with its latest document. */
export function clientLines(clients: ClientRecord[], papers: PaperRecord[]): ClientLine[] {
  const newest = new Map<string, PaperRecord>();
  for (const p of papers) { const was = newest.get(p.client); if (!was || p.updated > was.updated) newest.set(p.client, p); }
  return clients.map((c) => {
    const p = newest.get(c.id), busy = p && p.updated > c.updated ? p.updated : c.updated;
    return { id: c.id, name: c.body.name, sample: !!c.body.example, trade: c.body.trade, place: c.body.place, busy,
      ...(p ? { latest: { tool: p.body.tool, at: p.updated } } : {}) };
  }).sort((a, b) => b.busy.localeCompare(a.busy) || a.name.localeCompare(b.name));
}

/** The documents made in the calendar month of `now`, on this device's clock. */
export function madeThisMonth(papers: PaperRecord[], now = new Date()): number {
  return papers.filter((p) => { const d = new Date(p.updated); return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth(); }).length;
}
