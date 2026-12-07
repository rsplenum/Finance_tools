/**
 * The CMA as one form in heads (MODE4c, ledger UX-24): where the figures are, the books, the sales, the limit, and the
 * check. Each head knows what is still to answer under it, so the line at the top, the rail's counts and the check's
 * counter read one list; and what Professional adds under it, for the line that turns the way from the head in hand.
 * No DOM and no figure: the engine's needs (`preview`) and the books' gaps (`gaps.ts`) are only sorted to their heads.
 */
import { yearName, type HeadId, type YearId } from '../../../engine/cma';
import type { CmaWay } from './choices';
import { FULL, gapsOf } from './gaps';
import { salesText } from './ahead';
import { HEADS, amountOf, columnsOf, tidyAmount, type CmaState } from './model';
import type { More } from '../worked/Assumed';
import type { LevelsView } from './levers';
import { F } from './front-words';

export type Stop = 'figures' | 'books' | 'sales' | 'limit' | 'check';
/** The heads in order; with no audited books yet there are no books to give and no limit today to weigh against. */
export const stopsOf = (way: CmaWay | ''): Stop[] => (way === 'none' ? ['figures', 'sales', 'check'] : ['figures', 'books', 'sales', 'limit', 'check']);
/** One thing still to answer: its words, and the box that answers it (Professional's own boxes turn Professional on). */
export interface Left { what: string; to?: string }
export type Lefts = Record<Stop, Left[]>;

const LATEST = 'a3';
const usable = (t: string, least = 0) => { const n = amountOf(t); return n !== undefined && n >= least; };
const yearOfNeed = (s: CmaState, n: string) => columnsOf(s.startYear).find((c) => n.startsWith(`${yearName(c.fy, c.kind)}:`));

/**
 * What each head still waits on. `fit` is the state as the first choice leaves it (`fitted`), `whole` whether the books
 * carry the years ahead (`withAhead` gave them), `ahead` the years ahead's own needs when they could not be carried (a
 * firm's partners), `needs` the engine's for the whole CMA and `waits` what the lender's levels wait on beyond the
 * figures (fresh or renewal, the collateral). Each box named is the one the way in hand shows.
 */
export function leftOf(o: { fit: CmaState; way: CmaWay | ''; pro: boolean; whole: boolean; ahead?: string[]; needs: string[]; waits: { to: string; what: string }[];
  /** A statement is open in Simple's reader: its own boxes ask the gaps. */ reading?: boolean }): Lefts {
  const { fit: s, way, pro, whole } = o;
  const out: Lefts = { figures: [], books: [], sales: [], limit: [], check: [] };
  if (!way) out.figures.push({ what: F.wayQ, to: 'fld-cma-way-read' });
  // The years ahead's own needs that are no year's: a firm's partners, asked with who runs the business; the sales they
  // wait on, which the sales head asks; and what they wait on in the books, named there when nothing else is.
  const fromBooks: Left[] = [];
  for (const n of o.ahead ?? []) {
    if (yearOfNeed(s, n)) continue;
    if (/partners/i.test(n)) out.figures.push({ what: n, to: 'fld-cma-partners' });
    else if (!/sales you expect/i.test(n) && (way === 'read' || way === 'type')) fromBooks.push({ what: n });
  }
  if (way === 'read' || way === 'type') {
    const gaps = gapsOf(s);
    const box = (y: string, h: string) => (pro ? `fld-cma-${y}-${h}` : way === 'type' && y === LATEST ? `fld-cma-${y}-${h}` : o.reading ? 'read' : `cma-gap-${y}-${h}`);
    if (!gaps) {
      if (way === 'type') out.books.push(...HEADS.map((h) => ({ what: `${columnsOf(s.startYear).find((c) => c.id === LATEST)?.fy}: ${h.label}`, to: `fld-cma-${LATEST}-${h.id}` })));
      else out.books.push({ what: F.readQ, to: 'read-file' });
    } else for (const g of gaps) for (const h of g.heads) out.books.push({ what: `${g.fy}: ${FULL[h]}`, to: box(g.year, h) });
  }
  // The engine's needs beyond a blank box: a year that does not balance, more due within 12 months than owed, intangibles.
  for (const n of o.needs) {
    const c = yearOfNeed(s, n);
    if (!c) continue;
    const audited = c.kind === 'audited';
    if (audited && way === 'none') continue;
    if (!audited && (!whole || way === 'none')) continue;
    const to = /intangible/.test(n) ? `fld-cma-intangibles-${c.id}`
      : !audited ? 'form-II-ahead'
      : /due within 12 months/.test(n) ? (pro || (way === 'type' && c.id === LATEST) ? `fld-cma-${c.id}-tlDue12` : 'read')
      : /does not balance/.test(n) ? (pro ? `cma-input-III-${c.id}` : way === 'type' && c.id === LATEST ? 'cma-books-balance' : 'read')
      : undefined;
    // A blank or unread box is the books' gap above, named once.
    if (audited && !to) continue;
    (audited ? out.books : out.sales).push({ what: n, to });
  }
  if (!out.books.length) out.books.push(...fromBooks);
  if (!usable(salesText(s), 1e-9)) out.sales.unshift({ what: F.salesQ, to: 'fld-cma-proj-sales' });
  if (way !== 'none') {
    if (!usable(s.existingLimit)) out.limit.push({ what: F.todayQ, to: 'fld-cma-existing' });
    if (s.collateral.trim() && !usable(s.collateral)) out.limit.push({ what: F.collateralBad, to: 'fld-cma-collateral' });
    for (const w of o.waits) if (!out.limit.some((x) => x.to === w.to)) out.limit.push(w);
  }
  return out;
}

/** What the lender's levels wait on beyond the figures: fresh or renewal, and the collateral when the cover asks for it. */
export const waitsOn = (l?: LevelsView) => [
  ...(l?.ask ? [{ to: 'fld-cma-case', what: 'Whether the limit is fresh or enhanced, or a renewal' }] : []),
  ...(l?.checks?.some((k) => k.id === 'securityCover' && k.verdict === 'wait') ? [{ to: 'fld-cma-collateral', what: 'Collateral’s market value (0 if none)' }] : []),
];

/** Whether a head is done: something answered under it and nothing left. */
export function doneOf(stop: Stop, l: Lefts, o: { fit: CmaState; way: CmaWay | ''; whole: boolean }): boolean {
  if (l[stop].length) return false;
  switch (stop) {
    case 'figures': return !!o.way;
    case 'books': return o.way === 'read' || o.way === 'type' ? !!gapsOf(o.fit) : false;
    case 'sales': return usable(salesText(o.fit), 1e-9);
    case 'limit': return usable(o.fit.existingLimit);
    case 'check': return o.whole;
  }
}

/** What Professional adds under a head: still as assumed, changed by the reader, or optional and empty (`MoreLine`). */
export function moreOf(stop: Stop, s: CmaState, o: { way: CmaWay | ''; today: number; pencil: number }): More {
  const m: More = { assumed: 0, yours: 0, optional: 0 };
  const put = (yours: boolean, assumed = false) => { if (yours) m.yours++; else if (assumed) m.assumed++; else m.optional++; };
  const cols = columnsOf(s.startYear);
  const typed = (ids: string[]) => ids.some((y) => HEADS.some((h) => s.figures[y as keyof CmaState['figures']][h.id]?.trim()));
  switch (stop) {
    case 'figures':
      put(s.startYear !== o.today, true);
      put(!!s.taxBy);
      break;
    case 'books':
      if (o.way !== 'read' && o.way !== 'type') break;
      put(typed(cols.filter((c) => c.kind === 'audited' && c.id !== LATEST).map((c) => c.id)));
      put(cols.some((c) => c.kind === 'audited' && s.intangibles[c.id].trim()));
      break;
    case 'sales':
      if (o.way === 'none' || !o.way) break;
      if (o.pencil) m.assumed++;
      else put(typed(['est']));
      break;
    case 'limit':
      put(s.quasi, true);
      put(!!s.loanCase);
      put(!!s.collateral.trim());
      break;
  }
  return m;
}

/**
 * One writer a box, whichever way shows it (MODE4c): a cell of the books or the years ahead, from Simple's card, the gaps
 * card or Professional's grid; and the sales expected, from Simple's one box or Professional's cell for that year. The
 * box tidies what is typed before it lands (`CellInput`'s `tidy`), so the same answer is the same state both ways.
 */
export const cellInto = (s: CmaState, y: YearId, h: HeadId, t: string): CmaState => ({ ...s, figures: { ...s.figures, [y]: { ...s.figures[y], [h]: t } } });
export const salesInto = (s: CmaState, t: string): CmaState => cellInto(s, 'proj', 'sales', t.trim() ? tidyAmount(t) : '');

/** Where a kept draft opens: the head that holds the next question, or the answer once nothing is left. Never a scroll. */
export const openAt = (stops: Stop[], l: Lefts): Stop => stops.find((x) => x !== 'check' && l[x].length) ?? 'check';

/**
 * The way a draft kept before MODE4c implies. The old Professional page took the books typed with no way chosen; such a
 * draft comes back as typed, so its books stay where the reader left them, and it is never asked where its figures are.
 */
export const keptWay = (way: CmaWay | '', s: CmaState): CmaWay | '' =>
  way || !columnsOf(s.startYear).some((c) => c.kind === 'audited' && HEADS.some((h) => s.figures[c.id][h.id]?.trim())) ? way : 'type';
