/**
 * One sample paper for each tool that works today (HOME2, H-1 point 4): the document the tool's own builder writes for a
 * fictional case, the case the home's tests already hold by hand (story.ts), with fictional names filled so that it is
 * complete rather than provisional, and "Sample" at the top of every page. Nothing here words or works out a figure: the
 * builders and the engine do both, as on the page. The PDFs are written at build time (pages/samples/[file].pdf.ts); the
 * home shows each one's first page, and in its row a page from inside it, found by its heading (home/pictures.ts).
 * tests/home-samples.test.ts reads each file back.
 */
import type { Doc } from '../doc/doc';
import { todayIso } from '../../../engine/review';
import { preview as dscrPreview } from '../dscr/model';
import { allNeeds as dscrNeeds, statementDoc } from '../dscr/document';
import { door } from '../dscr/home-case';
import { preview as reportPreview } from '../report/model';
import { allNeeds as reportNeeds, pageDoc as reportDoc } from '../report/document';
import { planPreview } from '../estimate/plan-model';
import { planAllNeeds, planDoc } from '../estimate/plan-document';
import { preview as cmaPreview } from '../cma/model';
import { allNeeds as cmaNeeds, cmaDoc } from '../cma/document';
import { eligibilityDoc } from '../eligibility/document';
import { checkedEligibility } from '../../../engine/eligibility-check';
import type { EligInput } from '../../../engine/eligibility';
import { CMA_FIXED, ESTIMATE_FIXED, REPORT_FIXED } from './story';

export type SampleId = 'dscr' | 'report' | 'estimate' | 'cma' | 'eligibility';
/** `inside`: the page a tool's row shows, by a heading on it, and what it shows. */
export interface Inside { heading: string; what: string }
export interface Sample { id: SampleId; file: string; href: string; doc: Doc; label: string; inside?: Inside }

/** A fictional lender, never a real bank's name (CLAUDE.md 19, 20). */
const LENDER = 'Example Bank';
const MARK = 'Sample';

/** The document marked as a sample on every page, its file name and where the home links it. */
function sample(id: SampleId, file: string, label: string, doc: Doc | undefined, needs: string[], inside?: Inside): Sample {
  if (!doc || needs.length) throw new Error(`The ${id} sample is not complete: ${needs.join('; ') || 'no document'}.`);
  return { id, file, href: `/samples/${file}.pdf`, label, doc: { ...doc, mark: MARK }, ...(inside ? { inside } : {}) };
}

/** The home's DSCR case repaid over 8 years, the whole years a bank writes (H-1 point 12), so every year passes. */
export const SAMPLE_DSCR_CASE = (() => {
  const s = door('96');
  return { ...s, doc: { ...s.doc, borrower: 'Example Traders', lender: LENDER } };
})();
export const SAMPLE_REPORT_CASE = { ...REPORT_FIXED, doc: { ...REPORT_FIXED.doc, lender: LENDER } };
export const SAMPLE_ESTIMATE_CASE = { ...ESTIMATE_FIXED, doc: { ...ESTIMATE_FIXED.doc, owner: 'Example Family', property: 'Flat 12, Example Towers, Pune' } };
export const SAMPLE_CMA_CASE = { ...CMA_FIXED, doc: { ...CMA_FIXED.doc, lender: LENDER } };

/** The eligibility's case E1 (tests/eligibility.test.ts, worked by hand there): take-home ₹80,000 and rent ₹20,000 a month,
 *  ₹8,000 of running EMIs, age 35, a home loan at 8.5%, ₹60 lakh wanted. */
export const SAMPLE_ELIGIBILITY_CASE: EligInput = { loan: 'home', incomes: [{ kind: 'salary', amount: 80000 }, { kind: 'rent', amount: 20000 }],
  running: 8000, age: 35, ratePct: 8.5, wanted: 6000000 };

/** The samples, made once per build on the day of the build. */
export function samples(today = todayIso()): Record<SampleId, Sample> {
  const d = SAMPLE_DSCR_CASE, dp = dscrPreview(d);
  const r = SAMPLE_REPORT_CASE, rp = reportPreview(r);
  const e = SAMPLE_ESTIMATE_CASE, ep = planPreview(e);
  const c = SAMPLE_CMA_CASE, cp = cmaPreview(c);
  const g = SAMPLE_ELIGIBILITY_CASE, gp = checkedEligibility(g);
  return {
    dscr: sample('dscr', 'dscr-statement', 'DSCR statement', statementDoc(d, dp, today), dscrNeeds(d, dp)),
    report: sample('report', 'project-report', 'Project report', reportDoc(r, rp, today), reportNeeds(r, rp),
      { heading: 'The project at a glance', what: 'The project at a glance, each ratio against its benchmark, and the cash for the loan against what is due, year by year' }),
    estimate: sample('estimate', 'construction-estimate', 'Construction estimate', planDoc(e, ep, today), planAllNeeds(e, ep),
      { heading: 'Detailed estimate', what: 'The detailed estimate, each piece of work with its quality level, quantity, rate and amount' }),
    cma: sample('cma', 'cma-data', 'CMA data', cmaDoc(c, cp, today), cmaNeeds(c, cp),
      { heading: 'How the working-capital gap is met', what: 'How the working-capital gap is met, year by year, then Form IV, the current assets and liabilities' }),
    eligibility: sample('eligibility', 'loan-eligibility', 'Loan eligibility', eligibilityDoc(g, gp, today), [...gp.missing, ...gp.check.notes],
      { heading: 'The income, and how much of each a lender counts', what: 'Each income and how much of it a lender counts, then how the largest loan is worked out' }),
  };
}
