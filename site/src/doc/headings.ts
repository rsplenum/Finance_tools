import type { Block, Doc } from './doc';
/**
 * The headings an issued paper carries (Rahul, 22-12-2026, skill lender-documents "Two voices"): the site teaches in plain
 * questions, the PDF and the Word copy carry the headings a banker and a CA expect. The site's own words stay in the
 * report's library (engine/data/report/library/); only the paper maps them here.
 */

/** The project report's chapters by the tree's id (engine/data/report/rules/standard.json), as an issued report names them. */
export const CHAPTER_TITLES: Record<string, string> = {
  people: 'Promoter and enterprise',
  what: 'Project description',
  buyers: 'Market and pricing',
  unit: 'Operating arrangements',
  timeline: 'Implementation programme',
  cost: 'Basis of cost and proposed credit facilities',
  sales: 'Projected operating performance',
  repay: 'Debt service coverage and financial ratios',
  monthly: 'First-year monthly cash flow',
  cases: 'Sensitivity analysis',
  risks: 'Risks and mitigants',
  assume: 'Basis of financial projections',
  docs: 'Documents to submit with this application',
  close: 'Statutory approvals and declaration',
};

/** The page's report chapters (its draft and the report before the factory's tree prints it), as an issued report names them; the page keeps its own. */
export const ISSUED_TITLES: Record<string, string> = {
  'The project at a glance': 'Project at a glance',
  'Promoters and the business': 'Promoter and enterprise',
  'Cost of the project and means of finance': 'Cost of project and means of finance',
  'The basis of the projections': 'Basis of financial projections',
  'Projected financial statements': 'Projected financial statements',
  'DSCR, break-even, ratios and working capital': 'Debt service coverage and financial ratios',
  'Repayment of the term loan': 'Term loan repayment schedule',
  'DSCR, break-even and working capital': 'Debt service coverage and working capital',
  'How the figures are worked out, and the rules’ sources': 'Basis of computation and sources',
};

/** The CMA data's forms by the page's table id, as the forms are issued (§3C). */
export const CMA_FORMS: Record<string, string> = {
  form1: 'Form I — Particulars of existing and proposed limits',
  form2: 'Form II — Operating statement',
  form3: 'Form III — Analysis of balance sheet',
  form4: 'Form IV — Comparative statement of current assets and current liabilities',
  form5: 'Form V — Computation of maximum permissible bank finance (MPBF)',
  form5second: 'Form V — MPBF by the second method of lending',
  form6: 'Form VI — Fund flow statement',
};

/** The DSCR statement's parts as issued (§3C). */
export const DSCR_TITLES = { repay: 'Debt service coverage computation', basis: 'Basis of computation and assumptions', schedule: 'Term loan repayment schedule', papers: 'Documents to submit for DSCR and repayment appraisal' } as const;

/** A sub-heading of the report's library as the paper prints it. */
export const HEADINGS: Record<string, string> = {
  'How much it can do': 'Installed capacity and utilisation',
  'The dates that matter': 'Key milestones',
  'What the money buys': 'Cost of project',
  'Who pays': 'Means of finance',
  'Who pays for the project': 'Means of finance',
  'Each loan and limit': 'Proposed credit facilities',
  'Where the cash for the loan comes from, and what is owed': 'Debt service coverage summary',
  'The ratios a lender checks, year by year': 'Selected projected financial ratios',
  'The first year, month by month': 'Monthly statement',
  'How the figures are worked out': 'Basis of computation',
  'Key ratios, worked out': 'Computation of each ratio',
  'The proposal, as asked': 'Proposal',
  'In the owners’ own words': 'Promoter’s statement',
  'Returns and margins, year by year': 'Returns and margins',
  'How far from the benchmark': 'Against the benchmark',
};

/** A table's first column as the paper heads it, where the library's words are a question or a phrase. */
export const COLUMN_HEADS: Record<string, string> = { 'What the money buys': 'Particulars', 'Who pays': 'Source', 'Cost of project': 'Particulars', 'Means of finance': 'Source' };

/** The paper's heading for a library one: mapped, or as it is. */
export const headingOf = (t: string): string => HEADINGS[t] ?? t;

/**
 * Never on an issued PDF or Word paper (§3D): headings that sell, ask the reader a question or speak like a web page.
 * `tests/paper-headings.test.ts` reads every built paper for them; the skill lender-documents lists them too.
 */
export const NEVER_ON_PAPER = [
  'At a glance: the findings', 'Why this project makes sense', 'What the business will sell', 'How the business will work',
  'Where the money goes', 'Where the money comes from', 'Our assumptions', 'How much the business makes', 'What the business owns',
  'Where cash goes', 'Can it pay the EMI?', 'What the money buys', 'Who pays', 'In its favour', 'To watch', 'meet the benchmark',
  'Executive Vision', 'Strategic Imperative', 'Key Viability Highlights',
];

/** A chapter's or heading's words as issued, its number kept: "2. Promoters and the business" → "2. Promoter and enterprise". */
const issuedLine = (t: string): string => t.replace(/^((?:\d+(?:\.\d+)?\.?|Annex\.) )?(.*)$/s, (_, k: string | undefined, x: string) => (k ?? '') + (ISSUED_TITLES[x] ?? headingOf(x)));

/** The page's own paper as it is issued (a PDF or Word download): every chapter, heading and drawing title in the paper's voice. */
export function issuedDoc(d: Doc): Doc;
export function issuedDoc(d: Doc | undefined): Doc | undefined;
export function issuedDoc(d: Doc | undefined): Doc | undefined {
  if (!d) return d;
  const block = (b: Block): Block => b.kind === 'title' || b.kind === 'heading' ? { ...b, text: issuedLine(b.text) }
    : b.kind === 'limits' ? { ...b, limits: { ...b.limits, title: issuedLine(b.limits.title) } } : b;
  return { ...d, parts: d.parts.map((p) => ({ ...p, ...(p.section ? { section: issuedLine(p.section) } : {}), blocks: p.blocks.map(block) })) };
}
