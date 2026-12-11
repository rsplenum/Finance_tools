/**
 * Say it once on paper (REP1, docs/DESIGN.md; Rahul, UX-34.3: "you keep repeating one word like 25 times on a page … change,
 * meets, assumed"): no word, label or tag on more than three rows of one PDF page, in each tool's worked case. The site
 * check counts every paper it downloads the same way (`saver` in scripts/site-check.mjs) and every screen state
 * (`repeatedWords` in scripts/design-checks.mjs).
 */
import { describe, expect, it } from 'vitest';
import type { Doc } from '../site/src/doc/doc';
import { pdfOf } from '../site/src/doc/pdf';
import { pdfRepeats } from '../scripts/read-doc.mjs';
import { exampleState as dscrExample } from '../site/src/dscr/worked';
import { preview as dscrPreview } from '../site/src/dscr/model';
import { statementDoc } from '../site/src/dscr/document';
import { DSCR_EXAMPLES } from '../site/src/dscr/examples';
import { ESTIMATE_EXAMPLES } from '../site/src/estimate/examples';
import { EMPTY_PLAN, planPreview, type PlanState } from '../site/src/estimate/plan-model';
import { planDoc, billDoc } from '../site/src/estimate/plan-document';
import { withExtent } from '../site/src/estimate/plan-state';
import { emptyState, exampleState as cmaExample, preview as cmaPreview } from '../site/src/cma/model';
import { cmaDoc } from '../site/src/cma/document';
import { reportExample } from '../site/src/report/example';
import { preview as reportPreview } from '../site/src/report/model';
import { reportDoc } from '../site/src/report/document';
import { answerOf, example as scheduleExample } from '../site/src/schedule/model';
import { scheduleDoc } from '../site/src/schedule/document';
import { samples } from '../site/src/home/samples';
import { projDoc } from '../site/src/projections/document';
import { emptyState as projEmpty, preview as projPreview, type ProjState } from '../site/src/projections/model';
import { HEADS, type HeadId } from '../engine/cma';
import { P_LAST, Q_BEFORE, Q_LAST } from './proj-cases';

const MADE = new Date('2026-10-02T10:00:00+05:30'), TODAY = '2026-10-02';
const home = samples(TODAY);
// The projections' cases P and Q (tests/projections-document.test.ts): one meets every benchmark, one misses two.
const heads = (b: Record<HeadId, number>) => Object.fromEntries(HEADS.map((h) => [h.id, String(b[h.id])])) as Record<HeadId, string>;
const pb = projEmpty(2026);
const P: ProjState = { ...pb, audited: 'yes', borrower: 'proprietor', books: { ...pb.books, last: heads(P_LAST) }, estSales: '2.16 Cr', growth: '10', doc: { name: 'Sample Metals', lender: '', preparedBy: '' } };
const Q: ProjState = { ...pb, audited: 'no', borrower: 'firm', books: { before: heads(Q_BEFORE), last: heads(Q_LAST) }, growth: '10', doc: { name: 'Sample Metals', lender: '', preparedBy: '' } };
const papers: [string, () => Doc | undefined][] = [
  ['the DSCR statement', () => { const s = dscrExample('2026-10'); return statementDoc(s, dscrPreview(s), TODAY); }],
  ['the CMA', () => { const s = { ...cmaExample(emptyState(2026)), doc: { name: 'K Steel Furniture Pvt Ltd', preparedBy: '' } }; return cmaDoc(s, cmaPreview(s), TODAY); }],
  ['the CMA with the years ahead', () => { const s = { ...cmaExample(emptyState(2026)), doc: { name: 'K Steel Furniture Pvt Ltd', preparedBy: '' } }; return cmaDoc(s, cmaPreview(s), TODAY, true); }],
  ['the project report', () => { const s = reportExample(MADE); return reportDoc(s, reportPreview(s), TODAY); }],
  ['the repayment schedule', () => { const a = answerOf(scheduleExample()); return 'needs' in a ? undefined : scheduleDoc(a, TODAY); }],
  ['the loan eligibility', () => home.eligibility.doc],
  ['the projections, every benchmark met', () => projDoc(P, projPreview(P), TODAY)],
  ['the projections, two benchmarks missed', () => projDoc(Q, projPreview(Q), TODAY)],
];

describe('say it once on paper (REP1)', () => {
  it.each(papers)('%s: no word on more than three rows of a page', async (_, make) => {
    const doc = make();
    expect(doc).toBeDefined();
    expect(await pdfRepeats(pdfOf(doc!, MADE))).toEqual([]);
  });
  // REP4: the estimate says each room once (the bill's Where, Annex 1 by item) and each unit in its column's head.
  it('the construction estimate on the home page', async () => {
    expect(await pdfRepeats(pdfOf(home.estimate.doc, MADE))).toEqual([]);
  });
  it.each(ESTIMATE_EXAMPLES.map((x) => [x.case.id, x] as const))('the estimate\'s example %s: plan and bill of quantities', async (_, x) => {
    const s = x.make(), p = planPreview(s);
    expect(await pdfRepeats(pdfOf(planDoc(s, p, TODAY)!, MADE))).toEqual([]);
    expect(await pdfRepeats(pdfOf(billDoc(s, p, TODAY)!, MADE))).toEqual([]);
  }, 60000);
  // The site check's flat (scripts/site-check.mjs, a 2 BHK of 1,000 sq ft in Pune renovated at Basic): its bill's third page
  // holds three tables' heads and the closing totals, so the totals' column is "Rupees", not a fourth "Amount".
  it('the bill of quantities of the site check\'s flat', async () => {
    const s = { ...EMPTY_PLAN, kind: 'renovate', home: 'flat', city: 'pune', area: '1,000', bhk: '2', level: 1, doc: { owner: 'Asha Rao', property: 'Flat 4, Example Towers, Pune', lender: '', preparedBy: '' } } as PlanState;
    expect(await pdfRepeats(pdfOf(billDoc(s, planPreview(s), TODAY)!, MADE))).toEqual([]);
  }, 60000);
  // The site check's new house (scripts/site-check.mjs): at Premium with a bathroom at Luxury, "(Luxury)" wrapped onto a row
  // of its own five times on the detailed estimate's page once its item column narrowed (INK1b).
  it('the detailed estimate of the site check\'s new house, a bathroom at its own level', async () => {
    const s = withExtent({ ...EMPTY_PLAN, kind: 'build', floors: 2, city: 'pune', area: '2,000', bhk: '3', level: 3, roomLevels: { 'bath-1': 4 }, doc: { owner: 'Asha Rao', property: 'Plot 4, Example Nagar, Pune', lender: '', preparedBy: '' } } as PlanState, 'finished');
    expect(await pdfRepeats(pdfOf(planDoc(s, planPreview(s), TODAY)!, MADE))).toEqual([]);
  }, 60000);
  // REP4: a year table split into column groups said the DSCR's profit after tax four times on a page.
  it.each(DSCR_EXAMPLES.map((x) => [x.case.id, x] as const))('the DSCR\'s example %s', async (_, x) => {
    const { s } = x.make('2026-10');
    expect(await pdfRepeats(pdfOf(statementDoc(s, dscrPreview(s), TODAY)!, MADE))).toEqual([]);
  }, 60000);
  it('the count sees a word said on every row, and not one said in the head', async () => {
    const doc = (rows: string[][]): Doc => ({ title: 'Test', header: 'Test', footer: 'A test', creator: 'Test', parts: [{ name: 'One', blocks: [{ kind: 'table', table: {
      columns: [{ label: 'Year' }, { label: 'DSCR' }, { label: 'Benchmark' }], rows: rows.map((r) => ({ cells: r.map((text) => ({ text })) })) } }] }] });
    const every = await pdfRepeats(pdfOf(doc([['2025-26', '1.42', 'Meets'], ['2026-27', '1.50', 'Meets'], ['2027-28', '1.61', 'Meets'], ['2028-29', '1.70', 'Meets']]), MADE));
    expect(every.some((x) => x.includes('"meets" 4 times'))).toBe(true);
    const once = await pdfRepeats(pdfOf(doc([['2025-26', '1.42', ''], ['2026-27', '1.50', ''], ['2027-28', '1.61', ''], ['2028-29', '0.92', 'Falls short']]), MADE));
    expect(once).toEqual([]);
  });
});
