/**
 * NEW3: the years ahead in pencil, placed in the page's state. The figures are the engine's (`projectAhead`); this only
 * writes them into the boxes still empty or still holding the pencil it wrote, so a figure the borrower typed is never
 * overwritten (ink wins). A cell is pencil while its text is the one kept in `pencil` for it.
 */
import { HEADS, type HeadId, type YearId } from '../../../engine/cma';
import { firstLimit, projectAhead, type Ahead, type FirstLimit } from '../../../engine/cma-ahead';
import { amountOf, inputOf, tidyAmount, type CmaState } from './model';

export type Pencil = Record<string, string>;
const AHEAD_IDS: YearId[] = ['est', 'proj'];
const key = (y: YearId, h: HeadId) => `${y}.${h}`;

/** The sales expected next year: the projection's net sales, typed in the door's box or the grid's, whichever was last. */
export const salesText = (s: CmaState) => s.figures.proj.sales;
export const isPencil = (s: CmaState, p: Pencil, y: YearId, h: HeadId) => p[key(y, h)] !== undefined && s.figures[y][h] === p[key(y, h)];
/** The most the page takes for one figure, as the DSCR's own bound (dscr/worked.ts): past it the box says so. */
export const MOST = 1e11;
/** Sales the years ahead can rest on: a figure above 0 and within the bound; any other is said back at the box. */
export const usable = (n: number | undefined) => (n !== undefined && n > 0 && n <= MOST ? n : undefined);
/** The projection's sales when the borrower gave them (ink), never the pencil's own. */
const inkSales = (s: CmaState, p: Pencil) => (isPencil(s, p, 'proj', 'sales') ? undefined : usable(amountOf(salesText(s))));

export function first(s: CmaState, p: Pencil): FirstLimit | undefined {
  const n = inkSales(s, p);
  if (n === undefined) return undefined;
  const r = firstLimit(n);
  return 'limit' in r ? r : undefined;
}

/** The state with the years ahead filled in pencil, and the pencil kept; the same state when nothing moves. */
export function withAhead(s: CmaState, p: Pencil): { s: CmaState; pencil: Pencil; ahead?: Ahead; needs?: string[] } {
  const a = projectAhead(inputOf(s), inkSales(s, p));
  const figures = { ...s.figures }, pencil: Pencil = {};
  let moved = false;
  for (const y of AHEAD_IDS) {
    const row = { ...figures[y] };
    for (const h of HEADS) {
      const k = key(y, h.id), cur = row[h.id], was = p[k];
      const free = !cur.trim() || cur === was;
      if (!free) continue;
      const v = 'figures' in a ? a.figures[y]?.[h.id as HeadId] : undefined;
      const text = v === undefined ? '' : tidyAmount(String(v));
      if (text) pencil[k] = text;
      if (text !== cur) { row[h.id] = text; moved = true; }
    }
    figures[y] = row;
  }
  const same = moved ? false : JSON.stringify(pencil) === JSON.stringify(p);
  const next = moved ? { ...s, figures } : s;
  return { s: next, pencil: same ? p : pencil, ...('figures' in a ? { ahead: a } : { needs: 'needs' in a ? a.needs : [a.blocked] }) };
}

/** How many boxes of the years ahead are still pencil. */
export const pencilCount = (s: CmaState, p: Pencil) => Object.keys(p).filter((k) => { const [y, h] = k.split('.') as [YearId, HeadId]; return isPencil(s, p, y, h); }).length;
