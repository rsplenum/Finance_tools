/**
 * A table says its unit once, in the column's head (CLAUDE.md 26, Rahul 21-12-2026): a column whose every figure is in
 * rupees reads "Interest (₹)" over 63,717, never ₹63,717 on every row. On a phone that is also the width that lets a
 * table of four or five columns fit whole (UX-102). Where the unit changes from row to row (EMI, instalments, interest),
 * the row's own label carries it: "EMI (₹)". Done as the page is drawn, so the data keeps its figures as they are.
 */
export interface Cells { head: string[]; rows: { cells: string[] }[] }
const NIL = /^(?:nil|none|not set|not used|[–—-]|)$/i, RUPEES = /^[−-]?₹/;
/** The columns that are all rupees: two figures or more, every other cell empty or nil, and a head to hold the unit. */
const inRupees = (t: Cells, i: number): boolean => {
  const said = t.rows.map((r) => (r.cells[i] ?? '').trim()).filter((c) => !NIL.test(c));
  return said.length > 1 && said.every((c) => RUPEES.test(c)) && !!t.head[i]?.trim() && !t.head[i].includes('₹');
};
export function rupeeOnce<T extends Cells>(t: T): T {
  const cols = new Set(t.head.map((_, i) => i).filter((i) => inRupees(t, i)));
  if (!cols.size) {
    const inRow = (c: string[]) => { const said = c.slice(1).map((x) => x.trim()).filter((x) => !NIL.test(x)); return said.length > 1 && said.every((x) => RUPEES.test(x)) && !!c[0]?.trim() && !c[0].includes('₹'); };
    return { ...t, rows: t.rows.map((r) => (inRow(r.cells) ? { ...r, cells: r.cells.map((c, i) => (i ? c.replaceAll('₹', '') : `${c} (₹)`)) } : r)) };
  }
  return { ...t, head: t.head.map((h, i) => (cols.has(i) ? `${h} (₹)` : h)), rows: t.rows.map((r) => ({ ...r, cells: r.cells.map((c, i) => (cols.has(i) ? c.replaceAll('₹', '') : c)) })) };
}
