/**
 * FLOW1 (Rahul, 28-11-2026): "Every initial choice the user makes should dictate what down the line choices he should be
 * served with. Initial choices should eliminate irrelevant choices for the selected scenario."
 *
 * The DSCR's choice map: each early choice and every later question, section, optional field, stated assumption,
 * hint and paper line it rules out. The page hides what `ruledOut` names; the model reads `fitted`, so a figure typed
 * before the choice changed is never counted or printed (the state keeps it, so choosing back brings it back).
 * `tests/flow-choices.test.ts` walks every choice here and fails any ruled-out item that still shows or prints; the site
 * check walks the new business on the page. Type-only imports: the model imports this file.
 */
import type { LenderText, State } from './model';

/** The things a choice can rule out, by name. */
export type DscrItem =
  /** The bank's other checks: the last audited year's five figures, on the page and the papers. */
  | 'check:audited'
  /** The cash check's working capital from the last balance sheet (stock, debtors, creditors, last year's sales). */
  | 'wc:books'
  /** Past years from the books, asked among the options and shown as a statement of their own. */
  | 'past'
  /** Losses carried in from before the first year (TAX1), its boxes and its stated assumption. */
  | 'lossesBefore'
  /** The largest loan on the last audited years (the sizing question). */
  | 'sizing';

export interface ChoiceRule {
  /** The early question, by its fact id (`site/src/dscr/worked.ts` FACTS). */
  choice: string;
  /** The answer, in the page's words. */
  when: string;
  holds: (s: State) => boolean;
  rulesOut: { id: DscrItem; what: string }[];
}

export const DSCR_CHOICES: ChoiceRule[] = [
  {
    choice: 'fy', when: 'A new business: no audited accounts yet', holds: (s) => !!s.newBusiness,
    rulesOut: [
      { id: 'check:audited', what: 'The last audited year, in the bank’s other checks and in the statement' },
      { id: 'wc:books', what: 'Working capital from the last balance sheet, in the cash check' },
      { id: 'past', what: 'Past years from the books' },
      { id: 'lossesBefore', what: 'Losses carried in from earlier years, and its stated assumption' },
      { id: 'sizing', what: 'Maximum eligible loan on the last audited years' },
    ],
  },
];

/** What the case's early choices rule out. */
export const ruledOut = (s: State): Set<DscrItem> =>
  new Set(DSCR_CHOICES.filter((c) => c.holds(s)).flatMap((c) => c.rulesOut.map((r) => r.id)));

const BLANK_AUDITED = { sales: '', pbdit: '', depreciation: '', interest: '', tax: '' };

/** The case as the model reads it: what the early choices rule out taken away, so it is neither counted nor printed. */
export function fitted(s: State): State {
  const out = ruledOut(s);
  if (!out.size) return s;
  let x = s;
  if (out.has('past') && x.past) { const { past: _, ...rest } = x; x = rest as State; }
  if (out.has('sizing') && x.sizing) { const { sizing: _, ...rest } = x; x = rest as State; }
  if (out.has('lossesBefore') && x.losses) {
    // The losses within the plan's years still count; only what is carried in from before goes.
    const { business: _b, fy: _f, depreciation: _d, ...keep } = x.losses;
    x = { ...x, losses: keep };
  }
  if (x.lender && (out.has('check:audited') || out.has('wc:books'))) {
    const l = x.lender;
    x = { ...x, lender: {
      ...l,
      ...(out.has('check:audited') ? { audited: BLANK_AUDITED } : {}),
      ...(out.has('wc:books') ? { wcBy: 'pct' as const, books: undefined } : {}),
    } };
  }
  return x;
}

/** The bank's other checks, in the order offered: the step lays them out as cards; an assumption changed in place uses one. */
export type CheckId = 'sales' | 'promoters' | 'audited' | 'cash';
const CHECKS: CheckId[] = ['sales', 'promoters', 'audited', 'cash'];
const filled = (xs: (string | undefined)[]) => xs.some((x) => !!x?.trim());

/** The checks a case is offered: those its early choices leave. */
export const checksFor = (s: State): CheckId[] => CHECKS.filter((k) => !(k === 'audited' && ruledOut(s).has('check:audited')));

/** FLOW1, point 2: one check back to its stated default, what was typed in it gone (owners' loans: they stay in). */
export function clearCheck(l: LenderText, k: CheckId): LenderText {
  if (k === 'sales') return { ...l, sales: [] };
  if (k === 'promoters') return { ...l, promoters: [] };
  if (k === 'audited') return { ...l, audited: BLANK_AUDITED };
  const { books: _b, wcBy: _w, ...rest } = l;
  return { ...rest, wcPct: '', capex: '' };
}

/** Whether anything is typed in the bank's other checks: then the block always offers the way back. */
export const lenderTyped = (l?: LenderText) => !!l && (filled(l.sales) || filled(l.promoters) || filled(Object.values(l.audited))
  || filled([l.wcPct, l.capex, ...Object.values(l.books ?? {})]));
