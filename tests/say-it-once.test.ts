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
  // REP4 (docs/TODO.md), open: the estimate's bill of quantities says its unit on each row ("sq ft", "nos") and each
  // room's name on each of its items. Until that row lands, no other word may join them.
  it('the construction estimate: only the bill of quantities\' units and rooms, open as REP4', async () => {
    const open = ['sq ft', 'nos', 'mm', 'set', 'bathroom', 'bedroom'];
    const words = (await pdfRepeats(pdfOf(home.estimate.doc, MADE))).map((x) => /"(.+)"/.exec(x)![1]);
    expect(words.filter((w) => !open.includes(w))).toEqual([]);
  });
  it('the count sees a word said on every row, and not one said in the head', async () => {
    const doc = (rows: string[][]): Doc => ({ title: 'Test', header: 'Test', footer: 'A test', creator: 'Test', parts: [{ name: 'One', blocks: [{ kind: 'table', table: {
      columns: [{ label: 'Year' }, { label: 'DSCR' }, { label: 'Benchmark' }], rows: rows.map((r) => ({ cells: r.map((text) => ({ text })) })) } }] }] });
    const every = await pdfRepeats(pdfOf(doc([['2025-26', '1.42', 'Meets'], ['2026-27', '1.50', 'Meets'], ['2027-28', '1.61', 'Meets'], ['2028-29', '1.70', 'Meets']]), MADE));
    expect(every.some((x) => x.includes('"meets" 4 times'))).toBe(true);
    const once = await pdfRepeats(pdfOf(doc([['2025-26', '1.42', ''], ['2026-27', '1.50', ''], ['2027-28', '1.61', ''], ['2028-29', '0.92', 'Falls short']]), MADE));
    expect(once).toEqual([]);
  });
});
