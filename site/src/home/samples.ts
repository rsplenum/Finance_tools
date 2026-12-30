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
import { allNeeds as reportNeeds, pageDoc as reportDoc, readAll } from '../report/document';
import { issuedDoc } from '../doc/headings';
import { voiced } from '../doc/voice';
import { planPreview } from '../estimate/plan-model';
import { planAllNeeds, planDoc } from '../estimate/plan-document';
import { preview as cmaPreview } from '../cma/model';
import { allNeeds as cmaNeeds, cmaDoc } from '../cma/document';
import { eligibilityDoc } from '../eligibility/document';
import { checkedEligibility } from '../../../engine/eligibility-check';
import type { EligInput } from '../../../engine/eligibility';
import { answerOf, example as scheduleExample } from '../schedule/model';
import { scheduleDoc } from '../schedule/document';
import { CMA_FIXED, ESTIMATE_FIXED, REPORT_FIXED } from './story';

export type SampleId = 'dscr' | 'report' | 'estimate' | 'cma' | 'eligibility' | 'schedule';
/** `inside`: the page a tool's row shows, by a heading on it, and what it shows. */
export interface Inside { heading: string; what: string }
export interface Sample { id: SampleId; file: string; href: string; doc: Doc; label: string; inside?: Inside }

/** The four papers on the home's stage, one at a time in this order (HERO2's fan, retired by HOME1; Rahul, 27-11-2026). */
export const FAN: SampleId[] = ['dscr', 'report', 'estimate', 'cma'];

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
// Prepared by a fictional firm, so its signature reads "For Example Engineers" and the page home shows never says
// "architect" (rule 21; the stage's fan shows this first page, HERO2).
export const SAMPLE_ESTIMATE_CASE = { ...ESTIMATE_FIXED, doc: { ...ESTIMATE_FIXED.doc, owner: 'Example Family', property: 'Flat 12, Example Towers, Pune', preparedBy: 'Example Engineers' } };
export const SAMPLE_CMA_CASE = { ...CMA_FIXED, doc: { ...CMA_FIXED.doc, lender: LENDER } };

/** The eligibility's case R1, Rahul's two applicants (tests/eligibility.test.ts, worked by hand there in Python): ages 50
 *  and 60, business income ₹12 lakh and professional fees ₹9 lakh a year, both exiting at 75, a home loan at 8.5%, no running
 *  EMIs, a 5% step-up asked and ₹2 crore wanted, a ready flat of ₹5 crore at a 20% margin (the income sets the loan): 15
 *  years on both incomes, then 10 on the younger's, so tiers lead. */
export const SAMPLE_ELIGIBILITY_CASE: EligInput = { loan: 'home', purpose: 'ready', letting: false, asset: { value: 50000000, marginPct: 20 }, applicants: [
  { age: 50, incomes: [{ kind: 'business', verifiable: true, continuous: true, amount: 1200000, depreciation: 0, all3: true }], itr: { tax: 0 } }, { age: 60, incomes: [{ kind: 'profession', verifiable: true, continuous: true, amount: 900000, depreciation: 0, all3: true }], itr: { tax: 0 } }],
  running: 0, ratePct: 8.5, wanted: 20000000, stepPct: 5 };

/** The schedule's own worked example, the one its page puts back (schedule/model.ts): ₹25 lakh at 10.5% over 84 months,
 *  the first 6 a holiday with the interest paid, then 78 EMIs (tests/home-samples.test.ts works the EMI by hand). */
export const SAMPLE_SCHEDULE_CASE = scheduleExample();

/** The samples, made once per build on the day of the build. */
export function samples(today = todayIso()): Record<SampleId, Sample> {
  const d = SAMPLE_DSCR_CASE, dp = dscrPreview(d);
  // The sample's chapters are ours, read and confirmed as they read (WRITE1).
  const rp = reportPreview(SAMPLE_REPORT_CASE), r = readAll(SAMPLE_REPORT_CASE, rp);
  const e = SAMPLE_ESTIMATE_CASE, ep = planPreview(e);
  const c = SAMPLE_CMA_CASE, cp = cmaPreview(c);
  const g = SAMPLE_ELIGIBILITY_CASE, gp = checkedEligibility(g);
  const sa = answerOf(SAMPLE_SCHEDULE_CASE), sd = 'needs' in sa ? undefined : sa;
  return {
    dscr: sample('dscr', 'dscr-statement', 'DSCR statement', statementDoc(d, dp, today), dscrNeeds(d, dp)),
    report: sample('report', 'project-report', 'Project report', voiced(issuedDoc(reportDoc(r, rp, today)!)), reportNeeds(r, rp),
      { heading: 'Project at a glance', what: 'The project at a glance, each ratio against its benchmark, and cash available against debt service, year by year' }),
    estimate: sample('estimate', 'construction-estimate', 'Construction estimate', planDoc(e, ep, today), planAllNeeds(e, ep),
      { heading: 'Detailed estimate', what: 'The detailed estimate, each piece of work with its quality level, quantity, rate and amount' }),
    cma: sample('cma', 'cma-data', 'CMA data', cmaDoc(c, cp, today), cmaNeeds(c, cp),
      { heading: 'CMA at a glance', what: 'The limit sought against the assessed MPBF, each ratio against its benchmark, and the working-capital gap year by year' }),
    eligibility: sample('eligibility', 'loan-eligibility', 'Loan eligibility', eligibilityDoc(g, gp, today), [...gp.missing, ...gp.check.notes],
      { heading: 'Step-by-step eligibility proof', what: 'How your eligible loan is calculated, step by step: the income counted, the EMIs permitted, and the loan supported by the income and by the property' }),
    schedule: sample('schedule', 'repayment-schedule', 'Repayment schedule', scheduleDoc(sd, today), 'needs' in sa ? sa.needs : [],
      { heading: 'Month-wise schedule', what: 'Each month’s instalment, its interest and principal, and the outstanding balance' }),
  };
}
