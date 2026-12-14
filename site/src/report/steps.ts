/**
 * The project report as a conversation in steps (FLOW3, D-UX-433, from the STEP1 demo `docs/design-reference/step-demos/`,
 * "Project report (12 steps; 13 with PMEGP)"): one question a step, in the order a borrower tells it, with the one to four
 * boxes that answer it. The purpose and the kind come first, as they change the questions after them; PMEGP alone adds its
 * step, and PMFME its own; Mudra asks no security, so that step goes. The answer comes last, on "Your report". Nothing here works out a figure
 * (rule 12): the steps only say where each box is asked.
 */
import type { ReportState } from './model';

export type StepId = 'project' | 'kind' | 'who' | 'scheme' | 'pmegp' | 'pmfme' | 'cost' | 'loan' | 'security' | 'wc' | 'sales' | 'costs' | 'check';

export interface Step {
  id: StepId;
  /** Its name on the rail, and the short one where the rail is narrow. */
  name: string; short: string;
  /** The step's question, its heading, and the one line under it. */
  q: string; why?: string;
}

const ALL: Step[] = [
  { id: 'project', name: 'The project', short: 'Project', q: 'What is the project?', why: 'It decides what the report asks next.' },
  { id: 'kind', name: 'What it does', short: 'Does', q: 'What will the business do?', why: 'It names the costs asked next.' },
  { id: 'who', name: 'Who borrows', short: 'Who', q: 'Who is the borrower?', why: 'We need this to work out the tax.' },
  { id: 'scheme', name: 'A scheme', short: 'Scheme', q: 'Is it under a government scheme?', why: 'A scheme changes your own share and what backs the loan.' },
  { id: 'pmegp', name: 'For PMEGP', short: 'PMEGP', q: 'For PMEGP, a little about you.', why: 'The scheme’s share and your own depend on these.' },
  { id: 'pmfme', name: 'For PMFME', short: 'PMFME', q: 'For PMFME, your district and its product.', why: 'PMFME backs each district’s One District One Product first.' },
  { id: 'cost', name: 'The cost', short: 'Cost', q: 'What will it cost to set up?', why: 'From the quotes you have. Leave a head empty if there is none; the working-capital margin is added for you.' },
  { id: 'loan', name: 'The loan', short: 'Loan', q: 'How much will you borrow, and at what rate?', why: 'You bring in the rest of the cost.' },
  { id: 'security', name: 'Security', short: 'Security', q: 'What backs the loan besides the project’s own assets?' },
  { id: 'wc', name: 'Working capital', short: 'Working', q: 'And the working capital?', why: 'The money held in stock and in what buyers owe you.' },
  { id: 'sales', name: 'What you sell', short: 'Sales', q: 'What will you sell?', why: 'One line for each product or service.' },
  { id: 'costs', name: 'Running costs', short: 'Costs', q: 'What will it cost to run?', why: 'Materials as a share of sales, and the overheads each month.' },
  { id: 'check', name: 'Your report', short: 'Report', q: 'Your report' },
];

export const STEP_IDS = ALL.map((x) => x.id);
export const stepNamed = (id: StepId) => ALL.find((x) => x.id === id) as Step;

/** The steps this case is asked: PMEGP's only under PMEGP, PMFME's under PMFME; no security under Mudra. Sales typed reads as such. */
export function stepsOf(s: ReportState): Step[] {
  return ALL.filter((x) => (x.id === 'pmegp' ? s.scheme === 'pmegp' : x.id === 'pmfme' ? s.scheme === 'pmfme' : x.id === 'security' ? s.scheme !== 'mudra' : true))
    .map((x) => (x.id === 'sales' && s.salesBy === 'typed' ? { ...x, why: 'Your sales in a full first year, and how they grow.' }
      : x.id === 'sales' && s.salesBy === 'expansion' ? { ...x, why: 'What the business sells today, and the new line.' } : x));
}

/** The step a box is asked in, by its id: for the counts on the rail and to open its step from a link. */
export function stepOfBox(id: string, s?: Pick<ReportState, 'scheme'>): StepId {
  if (/^(fld-rep-(note|blank|words|story|name|activity|address|lender|preparedBy)|rep-read)/.test(id)) return 'check';
  if (/^fld-purpose/.test(id)) return 'project';
  if (/^fld-kind/.test(id)) return 'kind';
  if (/^fld-(rep-|borrower|partners)/.test(id)) return 'who';
  if (/^fld-scheme/.test(id)) return 'scheme';
  if (/^fld-(district|odop|pmfme)/.test(id)) return s?.scheme === 'pmfme' ? 'pmfme' : 'scheme';
  if (/^fld-(category|area|activity|pmegp)/.test(id)) return s?.scheme === 'pmegp' ? 'pmegp' : 'scheme';
  if (id === 'cost' || id.startsWith('fld-cost-')) return 'cost';
  if (id === 'fld-pending') return 'check';
  if (/^fld-feeRate/.test(id)) return s?.scheme === 'mudra' ? 'loan' : 'security';
  if (/^fld-(security|collateral|concession)/.test(id)) return s?.scheme === 'mudra' ? 'loan' : 'security';
  if (/^fld-(tl-|years|tarun|subsidy|unsecured|cashAtStart|running|losses)|^rep-(running|losses)/.test(id)) return 'loan';
  if (/^fld-(wc|days-)/.test(id)) return 'wc';
  if (/^fld-(variablePct|fixedMonth|fixedGrowth|drawings|head-)|^rep-heads/.test(id)) return 'costs';
  return 'sales';
}
