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
import { lossesTyped } from '../losses-in';
import { F } from './front-words';

/**
 * The books in eight steps by the accounts' own sections (FLOW3, D-UX-433; the step demo's `BOOKS`): the profit and loss in
 * three, the balance sheet's liabilities in three and its assets in two. Every head of the 25 sits in one step.
 */
export const BOOK_STEPS = [
  { id: 'b-in', part: 'pl', heads: ['sales', 'otherIncome'] },
  { id: 'b-cost', part: 'pl', heads: ['materials', 'otherDirect', 'employees', 'sga'] },
  { id: 'b-int', part: 'pl', heads: ['depreciation', 'wcInterest', 'tlInterest', 'tax'] },
  { id: 'b-own', part: 'bs', heads: ['capital', 'reserves', 'promoterLoans', 'drawings'] },
  { id: 'b-loans', part: 'bs', heads: ['termLoans', 'tlDue12', 'bankWc'] },
  { id: 'b-trade', part: 'bs', heads: ['creditors', 'otherCl'] },
  { id: 'b-fixed', part: 'bs', heads: ['netBlock', 'nonCurrent'] },
  { id: 'b-current', part: 'bs', heads: ['stock', 'debtors', 'cash', 'otherCa'] },
] as const satisfies readonly { id: string; part: 'pl' | 'bs'; heads: readonly HeadId[] }[];
export type BookStop = (typeof BOOK_STEPS)[number]['id'];
export const BOOK_IDS: BookStop[] = BOOK_STEPS.map((b) => b.id);
export const isBook = (x: string): x is BookStop => (BOOK_IDS as string[]).includes(x);
/** The step that asks a head. */
export const bookOf = (h: HeadId): BookStop => BOOK_STEPS.find((b) => (b.heads as readonly string[]).includes(h))!.id;
export const headsOf = (b: BookStop): readonly HeadId[] => BOOK_STEPS.find((x) => x.id === b)!.heads;

export type Stop = 'figures' | 'statement' | BookStop | 'sales' | 'limit' | 'check';
/**
 * The steps in order (12; 13 when reading, a step for the file; 4 with no books). With no audited books yet there are no
 * books to give and no limit today to weigh against; before the way is chosen, the walk a borrower with books takes.
 */
export const stopsOf = (way: CmaWay | ''): Stop[] => (way === 'none' ? ['figures', 'sales', 'check']
  : ['figures', ...(way === 'read' ? ['statement' as const] : []), ...BOOK_IDS, 'sales', 'limit', 'check']);
const noLefts = (): Lefts => Object.fromEntries((['figures', 'statement', ...BOOK_IDS, 'sales', 'limit', 'check'] as Stop[]).map((x) => [x, []])) as unknown as Lefts;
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
  }): Lefts {
  const { fit: s, way, whole } = o;
  const out = noLefts();
  if (!way) out.figures.push({ what: F.wayQ, to: 'fld-cma-way-read' });
  // The years ahead's own needs that are no year's: a firm's partners, asked with who runs the business; the sales they
  // wait on, which the sales head asks; and what they wait on in the books, named there when nothing else is.
  const fromBooks: Left[] = [];
  for (const n of o.ahead ?? []) {
    if (yearOfNeed(s, n)) continue;
    if (/partners/i.test(n)) out.figures.push({ what: n, to: 'fld-cma-partners' });
    else if (/unpaid dues|dues unpaid/i.test(n)) out.figures.push({ what: n, to: /year the unpaid dues are for/i.test(n) ? 'fld-cma-dues-owed' : /are paid/i.test(n) ? 'fld-cma-dues-paid' : 'fld-cma-dues-amount' });
    else if (/business loss|unabsorbed/i.test(n)) out.figures.push({ what: n, to: /unabsorbed/i.test(n) ? 'fld-losses-depreciation' : /year the/i.test(n) ? 'fld-losses-fy' : 'fld-losses-business' });
    else if (!/sales you expect/i.test(n) && (way === 'read' || way === 'type')) fromBooks.push({ what: n });
  }
  // Each blank or refused head of the books, under the step that asks it, its box the year's cell there.
  if (way === 'read' || way === 'type') {
    const gaps = gapsOf(s);
    if (!gaps) {
      const fy = columnsOf(s.startYear).find((c) => c.id === LATEST)?.fy;
      if (way === 'type') for (const st of BOOK_STEPS) for (const h of st.heads) out[st.id].push({ what: `${fy}: ${HEADS.find((x) => x.id === h)!.label}`, to: `fld-cma-${LATEST}-${h}` });
      else out.statement.push({ what: F.readQ, to: 'read-file' });
    } else for (const g of gaps) for (const st of BOOK_STEPS) for (const h of st.heads) if (g.heads.includes(h)) out[st.id].push({ what: `${g.fy}: ${FULL[h]}`, to: `fld-cma-${g.year}-${h}` });
  }
  // The engine's needs beyond a blank box: a year that does not balance, more due within 12 months than owed, intangibles.
  for (const n of o.needs) {
    const c = yearOfNeed(s, n);
    if (!c) continue;
    const audited = c.kind === 'audited';
    if (audited && way === 'none') continue;
    if (!audited && (!whole || way === 'none')) continue;
    const at: Stop = /intangible/.test(n) ? 'b-fixed' : /due within 12 months/.test(n) ? 'b-loans' : 'b-current';
    const to = /intangible/.test(n) ? `fld-cma-intangibles-${c.id}`
      : !audited ? 'form-II-ahead'
      : /due within 12 months/.test(n) ? `fld-cma-${c.id}-tlDue12`
      : /does not balance/.test(n) ? `cma-books-balance-${c.id}`
      : undefined;
    // A blank or unread box is the books' gap above, named once.
    if (audited && !to) continue;
    (audited ? out[at] : out.sales).push({ what: n, to });
  }
  if (!BOOK_IDS.some((b) => out[b].length)) out['b-current'].push(...fromBooks);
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
    case 'statement': return o.way === 'read' && !!gapsOf(o.fit);
    case 'b-in': case 'b-cost': case 'b-int': case 'b-own': case 'b-loans': case 'b-trade': case 'b-fixed': case 'b-current':
      return o.way === 'read' || o.way === 'type' ? !!gapsOf(o.fit) : false;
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
      put(lossesTyped(s.losses));
      break;
    // An earlier year is one tap on every book step, both ways; Professional adds the intangibles beside the fixed assets.
    case 'b-fixed':
      if (o.way !== 'read' && o.way !== 'type') break;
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
