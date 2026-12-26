/**
 * The project report as a conversation in steps (FLOW3, D-UX-433, from the STEP1 demo `docs/design-reference/step-demos/`,
 * "Project report"): one question a step, in the order a borrower tells it, with the one to four boxes that answer it. The
 * working capital is asked inside the cost of project (PR-06), never on a step of its own. The purpose and the kind come first, as they change the questions after them; PMEGP alone adds its
 * step, and PMFME its own; Mudra asks no security, so that step goes. The answer comes last, on "Your report". Nothing here works out a figure
 * (rule 12): the steps only say where each box is asked.
 */
import type { ReportState } from './model';

export type StepId = 'project' | 'kind' | 'who' | 'scheme' | 'pmegp' | 'pmfme' | 'cost' | 'loan' | 'security' | 'sales' | 'costs' | 'check';

export interface Step {
  id: StepId;
  /** Its name on the rail, and the short one where the rail is narrow. */
  name: string; short: string;
  /** The step's question, its heading, and the one line under it. */
  q: string; why?: string;
}

const ALL: Step[] = [
  { id: 'project', name: 'Project', short: 'Project', q: 'The business and the project', why: 'The purpose decides the questions that follow.' },
  { id: 'kind', name: 'Activity', short: 'Activity', q: 'Nature of activity', why: 'Sets the cost heads asked next.' },
  { id: 'who', name: 'Borrower', short: 'Borrower', q: 'Type of borrower', why: 'Sets the tax rate.' },
  { id: 'scheme', name: 'Scheme', short: 'Scheme', q: 'Government scheme', why: 'A scheme changes your contribution and the security for the loan.' },
  { id: 'pmegp', name: 'PMEGP details', short: 'PMEGP', q: 'Applicant details for PMEGP', why: 'The PMEGP subsidy and your own contribution depend on these.' },
  { id: 'pmfme', name: 'PMFME details', short: 'PMFME', q: 'District and ODOP product for PMFME', why: 'PMFME backs each district’s One District One Product first.' },
  { id: 'cost', name: 'Cost of project', short: 'Cost', q: 'Cost of project', why: 'From your quotations. Leave a head blank if it does not apply. Working capital is part of the cost.' },
  { id: 'loan', name: 'Means of finance', short: 'Loan', q: 'Loan amount and rate', why: 'The balance of the cost is your contribution.' },
  { id: 'security', name: 'Security', short: 'Security', q: 'Security for the loan' },
  { id: 'sales', name: 'Products and services', short: 'Sales', q: 'Products and sales', why: 'One line for each product or service.' },
  { id: 'costs', name: 'Running costs', short: 'Costs', q: 'Running costs', why: 'Materials as a share of sales, and the overheads each month.' },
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
  if (/^(fld-rep-(note|blank|words|story|lender|preparedBy)|rep-read)/.test(id)) return 'check';
  // PR-21: the business's name, activity and address open the walk, with the purpose.
  if (/^fld-(purpose|rep-(name|activity|address))/.test(id)) return 'project';
  if (/^fld-kind/.test(id)) return 'kind';
  if (/^fld-(rep-|borrower|partners|dues|company-regime)/.test(id)) return 'who';
  if (/^fld-(scheme|other-)/.test(id)) return 'scheme';
  if (/^fld-(district|odop|pmfme)/.test(id)) return s?.scheme === 'pmfme' ? 'pmfme' : 'scheme';
  if (/^fld-(category|area|activity|pmegp)/.test(id)) return s?.scheme === 'pmegp' ? 'pmegp' : 'scheme';
  // PR-06: the working capital is asked inside the cost of project, as it is part of the cost.
  if (id === 'cost' || id === 'wc' || /^fld-(cost-|wc|days-|standing|vehicles|quote)/.test(id)) return 'cost';
  if (id === 'fld-pending') return 'check';
  if (/^fld-feeRate/.test(id)) return s?.scheme === 'mudra' ? 'loan' : 'security';
  if (/^fld-(security|collateral|concession|paper-|guarantor)/.test(id)) return s?.scheme === 'mudra' ? 'loan' : 'security';
  if (/^fld-(tl-|tenure|years|tarun|subsidy|unsecured|cashAtStart|bankMargin|running|losses|draw(s|-))|^rep-(running|losses)/.test(id)) return 'loan';
  if (/^fld-(variablePct|fixedMonth|fixedGrowth|fixedYears|drawings|employees|head-)|^rep-heads/.test(id)) return 'costs';
  return 'sales';
}
