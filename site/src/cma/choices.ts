/**
 * FLOW1 (Rahul, 28-11-2026): "Every initial choice the user makes should dictate what down the line choices he should be
 * served with. Initial choices should eliminate irrelevant choices for the selected scenario."
 *
 * The CMA's choice map, in the DSCR's pattern (site/src/dscr/choices.ts): each early choice and what it rules out. The
 * page hides what `ruledOut` names; the reading, the papers and the walk read `fitted`, so a figure typed before the
 * choice changed is never counted or printed (the saved state keeps it, so choosing back brings it back).
 * `tests/flow-cma.test.ts` walks every rule here. Type-only imports from the model, as the DSCR's.
 */
import { ASSUMPTIONS, HEADS, YEARS, type HeadId, type YearId } from '../../../engine/cma';
import { aheadRules, type Ahead } from '../../../engine/cma-ahead';
import { isPencil, type Pencil } from './ahead';
import type { CmaState } from './model';

/** How the borrower starts: the audited statement read, its figures typed, or no audited books yet. */
export type CmaWay = 'read' | 'type' | 'none';

/** The things a choice can rule out, by name. */
export type CmaItem =
  /** The audited years' figures (Forms II and III's first three columns), asked, read and counted. */
  | 'books'
  /** The years ahead carried in pencil from the latest audited year, and their stated rules. */
  | 'ahead'
  /** The limit today, asked only beside the books' reading. */
  | 'today'
  /** The reading by the books: the limit worked whole, what it still needs, and what to look at. */
  | 'reading';

export interface CmaChoiceRule {
  choice: 'way';
  when: string;
  holds: (way: CmaWay | '' | undefined) => boolean;
  rulesOut: { id: CmaItem; what: string }[];
}

export const CMA_CHOICES: CmaChoiceRule[] = [
  {
    choice: 'way', when: 'No audited books yet', holds: (w) => w === 'none',
    rulesOut: [
      { id: 'books', what: 'The audited year’s figures, asked, read and counted' },
      { id: 'ahead', what: 'The years ahead carried from the books, and the rules they were carried on' },
      { id: 'today', what: 'The limit today, which only the books’ reading sets beside the limit' },
      { id: 'reading', what: 'The limit by the books, what it still needs and what to look at' },
    ],
  },
];

/** Everything the borrower's first choice rules out. */
export function ruledOut(way: CmaWay | '' | undefined): Set<CmaItem> {
  const out = new Set<CmaItem>();
  for (const r of CMA_CHOICES) if (r.holds(way)) for (const x of r.rulesOut) out.add(x.id);
  return out;
}

const AUDITED = YEARS.filter((y) => y.kind === 'audited').map((y) => y.id as YearId);
const AHEAD_IDS = YEARS.filter((y) => y.kind !== 'audited').map((y) => y.id as YearId);

/**
 * The state as the choice leaves it, for the reading and the papers: the ruled-out figures blank, the pencil the books
 * wrote taken away (the borrower's own ink kept), the limit today blank. The same object when nothing is ruled out, and
 * again on its own result (idempotent). Never saved.
 */
export function fitted(s: CmaState, way: CmaWay | '' | undefined, pencil: Pencil = {}): CmaState {
  const out = ruledOut(way);
  if (!out.size) return s;
  let figures = s.figures, moved = false;
  const blankRow = (y: YearId, keep: (h: HeadId) => boolean) => {
    const row = figures[y];
    if (HEADS.every((h) => keep(h.id as HeadId) || !row[h.id].trim())) return;
    if (!moved) { figures = { ...figures }; moved = true; }
    figures[y] = Object.fromEntries(HEADS.map((h) => [h.id, keep(h.id as HeadId) ? row[h.id] : ''])) as typeof row;
  };
  if (out.has('books')) for (const y of AUDITED) blankRow(y, () => false);
  if (out.has('ahead')) for (const y of AHEAD_IDS) blankRow(y, (h) => !isPencil(s, pencil, y, h));
  const today = out.has('today') && s.existingLimit.trim() ? '' : s.existingLimit;
  return moved || today !== s.existingLimit ? { ...s, figures, existingLimit: today } : s;
}

type Assumption = (typeof ASSUMPTIONS)[number];
type Variant = Partial<Pick<Assumption, 'shown' | 'why' | 'brief' | 'reason'>> & { source?: string; sure?: string };
/**
 * The stated assumptions as the choice leaves them: one that speaks of the audited years says the case's own reason when
 * there are none (`none` in engine/data/cma.json, with its source), never the audited firm's.
 */
export function assumptionsFor(way: CmaWay | '' | undefined): Omit<Assumption, 'none'>[] {
  return ASSUMPTIONS.map((a) => {
    const { none, ...rest } = a as Assumption & { none?: Variant };
    if (!(none && ruledOut(way).has('books'))) return rest;
    const { source: _s, sure: _m, ...words } = none;
    return { ...rest, ...words };
  });
}

/** The rules the years ahead were carried on, for this case: none when the books are ruled out, and the rule on a year's
 * loss only when the engine found one (engine/cma-ahead.ts `aheadRules`). */
export const rulesFor = (way: CmaWay | '' | undefined, a?: Pick<Ahead, 'losses' | 'taxBy' | 'partners' | 'duesGiven'>) => (ruledOut(way).has('ahead') || !a ? [] : aheadRules(a));
