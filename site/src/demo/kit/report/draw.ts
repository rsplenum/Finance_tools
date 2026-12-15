/** Drawing the kit's pictures and tables on a report page, from the same geometry as the screen (`stripRects`). */
import { stripRects, type SegKind, type StripSpec } from '../strip';
import { EDGE, INK, LINE, MUTED, Page, PAGE_W, PEN, RED, width, type RGB } from './pdf';

export const M = 48, COL = PAGE_W - 2 * M;
const FILL: Partial<Record<SegKind, RGB>> = { cash: [0.78, 0.8, 0.83], pay: [0.16, 0.18, 0.2], keep: [0.78, 0.8, 0.83], running: [0.54, 0.56, 0.61], emi: [0.16, 0.18, 0.2], left: [0.93, 0.93, 0.95] };

/** A strip at (x, y), `w` wide, on the shared scale of `all`; returns the y below it. Bars are 14 pt, text 9 pt. */
export function drawStrip(p: Page, spec: StripSpec, all: StripSpec[], x: number, y: number, w: number): number {
  const r = stripRects(all, w)[all.indexOf(spec)], k = 0.7; // screen px to points: lanes keep their proportions
  for (const l of r.lanes) {
    const ty = y + l.textY * k, by = y + l.y * k, bh = 22 * k;
    p.text(l.text, x, ty, { size: 9 });
    if (l.right) p.text(l.right.text, x + w, ty, { size: 9, bold: true, color: l.right.tone === 'red' ? RED : INK, align: 'right' });
    for (const g of l.rects) {
      if (g.kind === 'spill' || g.kind === 'over') p.hatch(x + g.x, by, g.w, bh, RED);
      else if (g.kind === 'cushion') p.frame(x + g.x, by, g.w, bh, EDGE, 0.8, [3, 2]);
      else p.rect(x + g.x, by, g.w, bh, FILL[g.kind] ?? INK);
    }
  }
  if (r.notch) {
    p.line(x + r.notch.x, y + r.notch.y0 * k, x + r.notch.x, y + r.notch.y1 * k, INK, 1.4);
    const lw = width(r.notch.label, 9), nx = Math.min(Math.max(x + r.notch.x - lw / 2, x), x + w - lw);
    p.text(r.notch.label, nx, y + r.notch.y1 * k + 10, { size: 9 });
  }
  return y + r.height * k + 22;
}

export interface Cell { t: string; typed?: boolean; bold?: boolean; red?: boolean }
/** A table: the first column left, the rest right; a rule under the head and a hairline under each row. */
export function drawTable(p: Page, head: string[], rows: Cell[][], x: number, y: number, widths: number[], size = 9): number {
  const at = (i: number) => x + widths.slice(0, i + 1).reduce((a, b) => a + b, 0);
  head.forEach((h, i) => p.text(h, i === 0 ? x : at(i), y, { size, bold: true, color: MUTED, align: i === 0 ? 'left' : 'right' }));
  y += 5; p.line(x, y, at(widths.length - 1), y, EDGE, 0.8); y += size + 6;
  for (const r of rows) {
    r.forEach((c, i) => p.text(c.t, i === 0 ? x : at(i), y, { size, bold: c.bold, color: c.red ? RED : c.typed ? PEN : INK, align: i === 0 ? 'left' : 'right', dotted: c.typed }));
    y += 5; p.line(x, y, at(widths.length - 1), y, LINE, 0.4); y += size + 5;
  }
  return y;
}

/** The page's head: the title, a line under it, the borrower's name and the page number. */
export function head(p: Page, title: string, name: string, n: number, of: number): number {
  p.text(name || 'Prepared for the lender', M, 44, { size: 9, color: MUTED });
  p.text(`Page ${n} of ${of}`, PAGE_W - M, 44, { size: 9, color: MUTED, align: 'right' });
  p.text(title, M, 80, { size: 20, bold: true });
  p.line(M, 92, PAGE_W - M, 92, INK, 1);
  return 120;
}
/** Wrapped text, `w` wide; returns the y below. */
export function para(p: Page, t: string, x: number, y: number, w: number, o: { size?: number; color?: RGB; bold?: boolean } = {}): number {
  const size = o.size ?? 10, words = t.split(' ');
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (width(next, size, o.bold) > w && line) { p.text(line, x, y, { size, color: o.color, bold: o.bold }); y += size * 1.45; line = word; }
    else line = next;
  }
  if (line) { p.text(line, x, y, { size, color: o.color, bold: o.bold }); y += size * 1.45; }
  return y;
}
/** A fact typed by the borrower (ballpoint, dotted) or a stand-in (print) with its reason under it. */
export function fact(p: Page, label: string, value: string, typed: boolean, y: number, why?: string): number {
  const lw = COL * 0.55;
  const yEnd = para(p, label, M, y, lw - 12, { size: 9.5, color: MUTED });
  p.text(value, PAGE_W - M, y, { size: 10, color: typed ? PEN : INK, bold: !typed, align: 'right', dotted: typed });
  let yy = Math.max(yEnd, y + 14);
  if (why) yy = para(p, why, M, yy, COL, { size: 8.5, color: MUTED }) + 2;
  p.line(M, yy - 6, PAGE_W - M, yy - 6, LINE, 0.4);
  return yy + 8;
}
