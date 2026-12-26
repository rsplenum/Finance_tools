/**
 * What a case may open. Two gates, in this order: the viability gate (UX-96.1), where a project that does not yet stand keeps the page to why
 * and what would mend it; and the paid pages (NEW2, docs/WORKED-PAGE.md §7), locked on Rahul's word of 15-11-2026 (a report shown whole on the
 * screen is copied, not paid for). `?paper=open` shows every page, for review and the site check; a paid document (PAY1, site/src/pay.ts)
 * opens them for that borrower's paper, named in its file name (`file`). A payment says so with a 'paid' event on the window.
 */
import { useEffect, useState } from 'preact/hooks';
import { nameOf, paidUntil, paperKey } from '../pay';

/** Whether the case stands, and whether its page keeps to what mends it. A document already paid for stays its buyer's. */
export function viability({ stands, figures, deficit, bought }: { stands: boolean; figures: boolean; /** The first full year loses money before the loan. */ deficit?: boolean; bought: boolean }) {
  const viable = stands || (figures && bought);
  return { viable, gated: !viable && (figures || !!deficit) };
}

/** This borrower's document is paid for: its buyer keeps the way to the files whatever the figures read (UX-96.1). */
export function boughtFor(tool: string, file: string): boolean {
  try { return paidUntil(tool, paperKey(nameOf(file))) !== undefined; } catch { return false; }
}
export function paperOpen(tool: string, file: string): boolean {
  try { return new URLSearchParams(location.search).get('paper') === 'open' || boughtFor(tool, file); } catch { return false; }
}
/** Both, read once the page is on the screen and again as a payment lands. */
export function usePaid(tool: string, file: string) {
  const [at, set] = useState({ open: false, bought: false });
  useEffect(() => {
    const f = () => set({ open: paperOpen(tool, file), bought: boughtFor(tool, file) });
    f(); addEventListener('paid', f);
    return () => removeEventListener('paid', f);
  }, [tool, file]);
  return at;
}
