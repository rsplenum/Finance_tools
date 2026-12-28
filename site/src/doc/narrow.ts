/**
 * A table of years on a phone (UX-99.3a): the years said short, and as many beside the names as stand in their own
 * widths; the rest run on in a second table, the names repeated, as the PDF does past its own width. Pure.
 */
import type { Table } from './doc';

/** A text's width in ems of the paper's face, bold and a little over: a figure's digits are all one width. */
const ems = (s: string) => [...s].reduce((w, c) => w + (/\d/.test(c) ? 0.62 : /[,.:\s]/.test(c) ? 0.3 : 0.58), 0);
/** The most columns of figures a page holds beside the names, the most on a phone, and the room either side of a figure. */
const MOST = 8, BAND = 5, PHONE = 480, PAD = 1;
/** The least width, in px, a table's names keep beside its years. */
const NAMES = 112;
/** A table with its years short, "2026-27" as "26-27", and what a year is (audited, projection) on a line under it. */
export const slimYears = (t: Table): Table => ({ ...t, columns: t.columns.map((c, i) => {
  const m = i ? /^(?:20)(\d\d-\d\d)(?: \((.+)\))?$/.exec(c.label) : null, sub = [m?.[2], c.sub].filter(Boolean).join('; ');
  return m ? { ...c, label: m[1], ...(sub ? { sub: sub.replace(/\b20(\d\d-\d\d)\b/g, '$1') } : {}) } : c;
}) });
/** How many years one band holds in `w` px: as many as stand in their own widths beside the names, never past the page's own. */
export function bandOf(t: Table, w: number | undefined, px = 12): number {
  if (!w) return MOST;
  const year = Math.max(0, ...t.columns.slice(1).flatMap((c, i) => [c.label, ...(c.sub?.split(' ') ?? []), ...t.rows.map((r) => (r.kind === 'head' ? '' : r.cells[i + 1]?.text ?? ''))]).map(ems)) + PAD;
  const names = Math.min(NAMES, Math.max(...t.rows.map((r) => (r.kind === 'head' ? 0 : ems(r.cells[0]?.text ?? ''))), ems(t.columns[0].label), 0) * px + px);
  return Math.max(2, Math.min(w <= PHONE ? BAND : MOST, Math.floor((w - names) / (year * px))));
}
/** The columns `g` in even runs of what `w` px holds: eleven years as 4, 4, 3. A column of words, or a table that fits, stays one. */
export function runsOf(t: Table, g: number[], w: number | undefined): number[][] {
  const room = bandOf(t, w), n = g.length;
  if (n <= room || t.columns.some((c) => c.wrap)) return [g];
  const most = Math.ceil(n / Math.ceil(n / room));
  return Array.from({ length: Math.ceil(n / most) }, (_, k) => g.slice(k * most, (k + 1) * most));
}
