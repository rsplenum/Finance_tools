/**
 * FLOW1 (Rahul, 28-11-2026): "Every initial choice the user makes should dictate what down the line choices he should be
 * served with. Initial choices should eliminate irrelevant choices for the selected scenario."
 *
 * The project report's choice map, as the DSCR's (`site/src/dscr/choices.ts`): each early choice and every later question,
 * optional field, stated assumption and paper line it rules out. The page hides what `ruledOut` names; the model and the
 * papers read `fitted`, so a figure typed before the choice changed is never counted or printed (the saved answers keep
 * it, so choosing back brings it back). `tests/flow-choices.test.ts` walks every rule here.
 */
import { parseAmount } from '../../../engine/parse';
import { otherScheme } from '../../../engine/other-scheme';
import type { ReportState } from './model';

/** The things a choice can rule out, by name. */
export type ReportItem =
  /** PMEGP among the schemes: for new units only (its own condition, engine/data/report.json). */
  | 'scheme:pmegp'
  /** PMFME among the schemes (ODOP1): for food processing, so only for a business that makes goods. */
  | 'scheme:pmfme'
  /** The capital subsidy box: no scheme, no subsidy (PR-04); under PMEGP its margin money is the subsidy, under PMFME its grant. */
  | 'subsidy'
  /** Dues unpaid when the return is filed (PR-04): a new business has filed none. */
  | 'dues'
  /** Interest in the holiday, paid or added to the loan, and its stated assumption: there is no holiday. */
  | 'holidayInterest'
  /** A limit typed: the engine works it out, or none is asked. */
  | 'wcLimit'
  /** The limit's rate, its stated assumption "fully used", the bank's share and the limit rows: no limit is asked. */
  | 'wcRate'
  /** Collateral's market value and the way to type it: Mudra lends without, or the borrower said no property backs it. */
  | 'collateral'
  /** DRAW (D-POL-52): the owner's drawings, asked of a proprietor only. */
  | 'drawings'
  /** REPORT9 (ledger UX-20.12, "I chose trader. Then why is it asking for plant & machinery?"): a trader's shop is fit-out,
   * not machines, in Expert too. */
  | 'machinery'
  /** Make it work's "a larger plant", whose cost goes to the machinery: a shop has no plant to enlarge. */
  | 'plant';

export interface ReportRule {
  choice: string;
  when: string;
  holds: (s: ReportState) => boolean;
  rulesOut: { id: ReportItem; what: string }[];
}

const months = (t: string) => (t.trim() ? parseAmount(t, false) : undefined);
/** How the limit is set, as the model reads it (`wcByOf` in model.ts): typed where a limit is, else worked out. */
const wcBy = (s: ReportState) => s.wcBy ?? (s.wcLimit.trim() ? 'typed' : 'worked');

export const REPORT_CHOICES: ReportRule[] = [
  {
    choice: 'purpose', when: 'A new business', holds: (s) => s.purpose === 'new',
    rulesOut: [{ id: 'dues', what: 'Dues unpaid when the return is filed: a new business has filed no return' }],
  },
  {
    choice: 'scheme', when: 'No government scheme', holds: (s) => s.scheme === '',
    rulesOut: [{ id: 'subsidy', what: 'A capital subsidy: it comes with a scheme' }],
  },
  {
    choice: 'otherScheme', when: 'A scheme that gives no capital subsidy', holds: (s) => s.scheme === 'other' && otherScheme(s.otherScheme)?.subsidy === 'none',
    rulesOut: [{ id: 'subsidy', what: 'A capital subsidy: Stand-Up India and the AIF give none' }],
  },
  {
    choice: 'borrower', when: 'A firm or a company borrows', holds: (s) => !!s.borrower && s.borrower !== 'proprietor',
    rulesOut: [{ id: 'drawings', what: 'The owner’s monthly drawings: a proprietor’s question' }],
  },
  {
    choice: 'kind', when: 'Trading', holds: (s) => s.kind === 'trading',
    rulesOut: [
      { id: 'machinery', what: 'Plant and machinery, on the page and in the report: a shop is fit-out, not machines' },
      { id: 'plant', what: 'A larger plant among the ways to make it work' },
    ],
  },
  {
    choice: 'salesBy', when: 'An expansion: a running business adds a line', holds: (s) => s.salesBy === 'expansion',
    rulesOut: [{ id: 'scheme:pmegp', what: 'PMEGP, which finances new units only' }],
  },
  {
    choice: 'scheme', when: 'PMEGP', holds: (s) => s.scheme === 'pmegp' && s.salesBy !== 'expansion',
    rulesOut: [{ id: 'subsidy', what: 'A capital subsidy of its own: the margin money is the subsidy' }],
  },
  {
    choice: 'kind', when: 'A business that does not make goods', holds: (s) => !!s.kind && s.kind !== 'making',
    rulesOut: [{ id: 'scheme:pmfme', what: 'PMFME, which backs food processing units only' }],
  },
  {
    choice: 'scheme', when: 'PMFME', holds: (s) => s.scheme === 'pmfme' && (!s.kind || s.kind === 'making'),
    rulesOut: [{ id: 'subsidy', what: 'A capital subsidy of its own: the PMFME grant is the subsidy' }],
  },
  {
    choice: 'scheme', when: 'Mudra', holds: (s) => s.scheme === 'mudra',
    rulesOut: [{ id: 'collateral', what: 'Collateral and the way to type its value: Mudra lends without' }],
  },
  {
    choice: 'security', when: 'No property backs the loan', holds: (s) => s.mode === 'simple' && (s.security === 'cgtmse' || s.security === 'neither'),
    rulesOut: [{ id: 'collateral', what: 'Collateral and the way to type its value' }],
  },
  {
    choice: 'moratorium', when: 'No moratorium before the first instalment', holds: (s) => months(s.loan.moratoriumMonths) === 0,
    rulesOut: [{ id: 'holidayInterest', what: 'Interest during the moratorium, paid or added to the loan, and its stated assumption' }],
  },
  {
    choice: 'wcBy', when: 'No working-capital limit', holds: (s) => wcBy(s) === 'none',
    rulesOut: [
      { id: 'wcLimit', what: 'A limit typed earlier, on the page and in the report' },
      { id: 'wcRate', what: 'The interest rate on the limit, "fully used", the bank’s share and the limit applied for' },
    ],
  },
  {
    choice: 'wcBy', when: 'The limit worked out by the engine', holds: (s) => wcBy(s) === 'worked',
    rulesOut: [{ id: 'wcLimit', what: 'A limit typed earlier, on the page and in the report' }],
  },
];

/** What the case's early choices rule out. */
export const ruledOut = (s: ReportState): Set<ReportItem> =>
  new Set(REPORT_CHOICES.filter((c) => c.holds(s)).flatMap((c) => c.rulesOut.map((r) => r.id)));

/** The case as the model and the papers read it: what the early choices rule out taken away. The same object when nothing
 * is, so a page's memo by identity holds. Never saved: the saved answers keep every figure typed. */
export function fitted(s: ReportState): ReportState {
  if (!ruledOut(s).size) return s;
  let x = s;
  // An expansion sets PMEGP aside first: what PMEGP itself rules out (the subsidy box) then no longer holds.
  if (ruledOut(x).has('scheme:pmegp') && x.scheme === 'pmegp') x = { ...x, scheme: '' };
  if (ruledOut(x).has('scheme:pmfme') && x.scheme === 'pmfme') x = { ...x, scheme: '' };
  const out = ruledOut(x);
  if (out.has('subsidy') && x.subsidy.trim()) x = { ...x, subsidy: '' };
  if (out.has('dues') && x.dues) { const { dues: _, ...rest } = x; x = rest; }
  if (out.has('collateral') && x.collateral.trim()) x = { ...x, collateral: '' };
  if (out.has('holidayInterest') && x.loan.holidayInterest) { const { holidayInterest: _, ...loan } = x.loan; x = { ...x, loan }; }
  if (out.has('wcLimit') && x.wcLimit.trim()) x = { ...x, wcLimit: '' };
  if (out.has('wcRate') && x.wcRate.trim()) x = { ...x, wcRate: '' };
  if (out.has('drawings') && x.drawings?.trim()) x = { ...x, drawings: '' };
  if (out.has('machinery') && x.cost.machinery.trim()) x = { ...x, cost: { ...x.cost, machinery: '' } };
  if (out.has('machinery') && (x.quotations || x.vehicles)) { const { quotations: _q, vehicles: _v, ...rest } = x; x = rest; }
  return x;
}
