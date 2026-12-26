/**
 * Whether the report's pages are open (NEW2, docs/WORKED-PAGE.md §7). Locked by default on Rahul's word (his review of
 * NEW2, 15-11-2026: a report shown whole on the screen is copied, not paid for): the first page shows, the rest open with
 * the download. `?paper=open` shows them all, for review and the site check; a paid report (PAY1, site/src/pay.ts) opens
 * them for that borrower's paper, named in its file name (`file`). A payment says so with a 'paid' event on the window.
 */
import { nameOf, paidUntil, paperKey } from '../pay';

export function paperOpen(file = ''): boolean {
  try { return new URLSearchParams(location.search).get('paper') === 'open' || boughtFor(file); } catch { return false; }
}
/** This borrower's report is paid for: its buyer keeps the way to the files whatever the figures read (UX-96.1). */
export function boughtFor(file = ''): boolean {
  try { return paidUntil('report', paperKey(nameOf(file))) !== undefined; } catch { return false; }
}
