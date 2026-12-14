/**
 * The DSCR as a conversation in steps (FLOW3, D-UX-433, from the STEP1 demo `docs/design-reference/step-demos/`): one
 * question a step, in the borrower's own order, with the one to three boxes that answer it. The heads (`heads.ts`) stay
 * what Your case and the papers group by; a step is how the page asks. An early answer takes away every step it rules
 * out: a business with audited accounts is asked its books in two steps (profit and tax, then the loans in them) and the
 * year ahead; a new one its plan and its growth (`walkOf`). Nothing here works out a figure (rule 12).
 */
import { AUDITED_WALK, booksOf, booksProblems, walkOf, unanswered, type Case, type FactId, type SizingKey } from './worked';
import type { State } from './model';
import { HEAD_OF, type HeadId } from './heads';

export type StepId = 'who' | 'fy' | 'sizing' | 'pl' | 'lb' | 'ahead' | 'plan' | 'growth' | 'running' | 'loan' | 'repay';

export interface Step {
  id: StepId;
  /** Its name on the rail, the short one where the rail is narrow. */
  name: string; short: string;
  /** The step's question, its heading, and the one line under it. */
  q: string; why: string;
  /** The walk's questions it asks, in order. */
  facts: FactId[];
  /** Professional's boxes it holds. */
  slots: string[];
  /** Of the books' six lines, the ones this step asks (the books in two steps, as the demo has them). */
  keys?: readonly SizingKey[];
}

export const PL_KEYS = ['pbt', 'tax', 'depreciation'] as const satisfies readonly SizingKey[];
export const LB_KEYS = ['interestTL', 'interestOther', 'principalTL'] as const satisfies readonly SizingKey[];
const BUSINESS = ['margin', 'depreciation', 'interest', 'asset', 'nonCash', 'losses'];

const ALL: Step[] = [
  { id: 'who', name: 'Who borrows', short: 'Who', q: 'Who is borrowing?', why: 'We need this to work out the tax.', facts: ['borrower'], slots: ['tax', 'partners', 'drawings'] },
  { id: 'fy', name: 'Audited year', short: 'Year', q: 'Your latest audited figures are for which year?', why: 'The year ahead and the years before count from it.', facts: ['fy'], slots: ['start'] },
  { id: 'sizing', name: 'Years that size it', short: 'Sizing', q: 'Which years should size the loan?', why: 'Some lenders test the last three audited years too, often for a home loan to a company.', facts: ['sizing'], slots: [] },
  { id: 'pl', name: 'Profit and tax', short: 'Profit', q: 'What do your audited accounts say?', why: 'From the profit and loss account. 0 if none.', facts: [], slots: [], keys: PL_KEYS },
  { id: 'lb', name: 'Loans in the accounts', short: 'Loans then', q: 'And the loans in those accounts?', why: 'From the loan statements. 0 if none.', facts: ['books'], slots: [], keys: LB_KEYS },
  { id: 'ahead', name: 'The year ahead', short: 'Ahead', q: 'And the year ahead?', why: 'The years after grow from here.', facts: ['ahead'], slots: BUSINESS },
  { id: 'plan', name: 'This year’s plan', short: 'Plan', q: 'Profit before interest, depreciation and tax?', why: 'This year’s plan, with what it says of depreciation and working-capital interest.', facts: ['profit', 'depreciation', 'interest'], slots: [] },
  { id: 'growth', name: 'Growth', short: 'Growth', q: 'How much will sales grow each year?', why: 'Profit grows with sales. 0 if none.', facts: ['growth'], slots: BUSINESS },
  { id: 'running', name: 'Loans running', short: 'Loans', q: 'Term loans you already repay?', why: 'One card for each loan, from its statement.', facts: ['emis'], slots: [] },
  { id: 'loan', name: 'The new loan', short: 'New loan', q: 'How much do you want to borrow, and on what terms?', why: 'As the bank’s letter has them.', facts: ['amount', 'rate', 'years'], slots: [] },
  { id: 'repay', name: 'How it is repaid', short: 'Repaid', q: 'When is it drawn, and how repaid?', why: 'From the bank’s letter.', facts: ['repayment'], slots: ['drawn', 'target', 'method', 'promoters'] },
];

/** The year not yet answered: the walk's figures are the plan's (as the examples have them), but the bar is not (D20). */
export const yearOpen = (s: Pick<State, 'latestFy' | 'newBusiness'>) => !s.latestFy && !s.newBusiness;
/** The steps that read the audited accounts of the year named, so wait for it (D20). */
export const BY_YEAR: readonly StepId[] = ['sizing', 'pl', 'lb', 'ahead'];
/** The steps this case is asked, in order: those whose questions its walk holds (the profit-and-tax step with the books).
 *  Until the year is answered the bar shows the audited accounts' steps, the common case, so a year answered changes
 *  nothing in it; only "A new business" swaps them for the plan and its growth, an answer ruling steps out (UXR1 D20). */
export function stepsOf(s: Pick<State, 'latestFy' | 'newBusiness'>): Step[] {
  const walk = new Set(yearOpen(s) ? AUDITED_WALK : walkOf(s));
  return ALL.filter((x) => (x.id === 'pl' ? walk.has('books') : x.facts.some((f) => walk.has(f))));
}
/** The step a question is asked in, for this case; a figure of the plan, while the year is open, at the year that decides it. */
export const stepOf = (s: Pick<State, 'latestFy' | 'newBusiness'>, id: FactId): StepId | undefined =>
  stepsOf(s).find((x) => x.facts.includes(id))?.id ?? (yearOpen(s) && walkOf(s).includes(id) ? 'fy' : undefined);
/** The step a Professional box sits in, for this case: a business box with the year ahead, or the growth for a new one. */
export const stepOfSlot = (s: Pick<State, 'latestFy' | 'newBusiness'>, slot: string): StepId | undefined => stepsOf(s).find((x) => x.slots.includes(slot))?.id;
/** The last step of a head, for this case: where a fact the head holds and no step asks is read back. */
export const lastOfHead = (s: Pick<State, 'latestFy' | 'newBusiness'>, head: HeadId): StepId | undefined =>
  [...stepsOf(s)].reverse().find((x) => x.facts.some((f) => HEAD_OF[f] === head))?.id;

/** The books' lines of these keys still empty or not read, over the years the books ask. */
export const booksOpen = (s: State, keys: readonly SizingKey[]) => booksProblems(booksOf(s)).filter((p) => keys.includes(p.at.split('-')[0] as SizingKey));

/** What a step still needs: its questions unanswered, or for the books' first step, its lines still empty. */
export function stepLeft(c: Case, st: Step): number {
  // A step of the accounts waits for their year: never ticked before it (D20).
  if (yearOpen(c.s) && BY_YEAR.includes(st.id)) return 1;
  if (st.keys && !st.facts.length) return c.mine.includes('books') ? 0 : booksOpen(c.s, st.keys).length ? 1 : 0;
  const open = new Set(unanswered(c));
  return st.facts.filter((f) => open.has(f)).length;
}
