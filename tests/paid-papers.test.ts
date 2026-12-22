/**
 * P1d: what a buyer gets for the money. The clean copy of each paid paper (the DSCR statement, the project report at
 * every level, the CMA data) is written as the page writes it once a payment opens it (Downloads.tsx: the paper as
 * built, with no example mark and no preview mark) and each of its three files, PDF, Word and Excel, is read back with
 * readers written by others (scripts/read-doc.mjs): no "Worked example", no "sample", no "Preview" anywhere, on a page,
 * in a header or footer, or on a sheet. The same readers are first shown to see each mark where it is put (the free
 * preview and a loaded example), so a clean reading means the mark is absent and not that the reader is blind to it.
 */
import { describe, expect, it } from 'vitest';
import JSZip from 'jszip';
import type { Doc } from '../site/src/doc/doc';
import { pdfOf } from '../site/src/doc/pdf';
import { xlsxOf } from '../site/src/doc/xlsx';
import { docxOf } from '../site/src/doc/docx';
import { EXAMPLE_MARK, EXAMPLE_WATERMARK, markExample } from '../site/src/LoadExample';
import { statementDoc } from '../site/src/dscr/document';
import { previewOf } from '../site/src/dscr/worked';
import { DSCR_EXAMPLES } from '../site/src/dscr/examples';
import { reportDoc } from '../site/src/report/document';
import { reportExample } from '../site/src/report/example';
import { preview as reportPreview } from '../site/src/report/model';
import { LEVEL_DEFS } from '../engine/report-compose';
import { cmaDoc } from '../site/src/cma/document';
import { emptyState, exampleState, preview as cmaPreview } from '../site/src/cma/model';
import PRICE from '../engine/data/price.json';
import { docxLines, pdfPages, workbook, zipPart } from '../scripts/read-doc.mjs';

const TODAY = '2026-12-22', MADE = new Date('2026-12-22T10:00:00Z');
/**
 * The marks no paid copy may carry: an example's, the preview's (the PDF's watermark is read back letter by letter,
 * "P R E V I E W"), a specimen's, a draft's, and the word "sample". Whole words, so "overdraft" is not a draft.
 */
const MARKS = /w ?o ?r ?k ?e ?d\s+e ?x ?a ?m ?p ?l ?e|p ?r ?e ?v ?i ?e ?w|\bsamples?\b|\bspecimen\b|\bdraft\b/i;

/** Every word a reader of the file can meet: each PDF page, the Word body with every header and footer, each sheet's cells and its printed header and footer. */
async function words(d: Doc): Promise<Record<string, string[]>> {
  const pdf = await pdfPages(pdfOf(d, MADE));
  const docx = docxOf(d, MADE), dz = await JSZip.loadAsync(docx);
  const word = [...(await docxLines(docx)).lines];
  for (const n of Object.keys(dz.files).filter((f) => /^word\/(header|footer)\d+\.xml$/.test(f))) word.push(((await zipPart(docx, n)) ?? '').replace(/<[^>]+>/g, ' '));
  const xlsx = xlsxOf(d, MADE), xz = await JSZip.loadAsync(xlsx);
  const excel = (await workbook(xlsx)).flatMap((s: { sheet: string; data: unknown[][] }) => [s.sheet, ...s.data.flat().filter((v) => v != null).map(String)]);
  for (const n of Object.keys(xz.files).filter((f) => /^xl\/worksheets\/sheet\d+\.xml$/.test(f))) excel.push(...(((await zipPart(xlsx, n)) ?? '').match(/<(?:odd|even|first)(?:Header|Footer)>[^<]*/g) ?? []));
  return { pdf, word, excel };
}

const own = (): [string, Doc][] => {
  const dscr = structuredClone(DSCR_EXAMPLES[0].make('2026-11').s);
  const cma = { ...exampleState(emptyState(2026)), doc: { name: 'K Steel Furniture Pvt Ltd', preparedBy: '', lender: '' } };
  return [
    ['dscr', statementDoc(dscr, previewOf(dscr), TODAY)!],
    // A borrower's own report: the example's figures under another name, so the cover is not the specimen's (isExample).
    ...LEVEL_DEFS.map((l): [string, Doc] => { const e = reportExample(), s = { ...e, level: l.id, doc: { ...e.doc, name: 'Kaveri Agro Foods', address: 'Plot 12, Ozar, Nashik' } }; return [`report ${l.id}`, reportDoc(s, reportPreview(s), TODAY)!]; }),
    ['cma', cmaDoc(cma, cmaPreview(cma), TODAY)!],
  ];
};

describe('a paid paper is clean in all three files (P1d)', () => {
  const papers = own();
  it('covers every paper that is sold', () => {
    expect(papers.every(([, d]) => !!d)).toBe(true);
    expect([...new Set(papers.map(([n]) => n.split(' ')[0]))].sort()).toEqual(Object.keys(PRICE.papers).sort());
  });
  it('the readers see a mark where one is put: the preview on every PDF page, an example in all three files', async () => {
    const [, d] = papers[0];
    const peek = await pdfPages(pdfOf({ ...d, watermark: 'PREVIEW', mark: 'Preview' }, MADE));
    expect(peek.length).toBeGreaterThan(0);
    for (const [i, t] of peek.entries()) { expect(t, `page ${i + 1}`).toContain('P R E V I E W'); expect(t, `page ${i + 1}`).toContain('Preview'); expect(t).toMatch(MARKS); }
    const ex = await words(markExample(d));
    for (const t of ex.pdf) { expect(t).toContain(EXAMPLE_MARK); expect(t).toContain([...EXAMPLE_WATERMARK.split(' ')[0]].join(' ')); expect(t).toMatch(MARKS); }
    expect(ex.word.some((t) => t.includes(EXAMPLE_MARK))).toBe(true);
    expect(ex.excel.some((t) => t.includes(EXAMPLE_MARK))).toBe(true);
  });
  for (const [name, d] of papers) it(`${name}: no example, sample or preview mark in the PDF, the Word copy or the Excel copy`, async () => {
    expect(d.watermark).toBeUndefined();
    expect(d.mark ?? '').not.toMatch(MARKS);
    const w = await words(d), found: string[] = [];
    for (const [file, lines] of Object.entries(w)) {
      expect(lines.length, file).toBeGreaterThan(0);
      for (const [i, t] of lines.entries()) { const m = MARKS.exec(t); if (m) found.push(`${file} ${i + 1}: "${t.slice(Math.max(0, m.index - 30), m.index + 40)}"`); }
    }
    expect(found).toEqual([]);
  });
});
