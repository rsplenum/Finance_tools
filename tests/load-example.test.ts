/**
 * "Load a worked example" (EXAMPLE1): the case each tool loads on a tap, and the mark on every paper made while it is
 * loaded. The figures are the case's tested ones (rule 15): the DSCR's are worked by hand in tests/dscr-worked.test.ts
 * (the EMI by its closed form, each year by stepping the balance, the largest loan solved directly), and the loaded case,
 * typed as a borrower would on the plan's walk, must give the very same figures from the engine.
 */
import { describe, expect, it } from 'vitest';
import { barsOf, exampleCase, exampleLoaded, PLAN_WALK, previewOf, readingOf, unanswered, walkOf } from '../site/src/dscr/worked';
import { allNeeds, statementDoc } from '../site/src/dscr/document';
import { EXAMPLE } from '../site/src/dscr/words';
import { EXAMPLE_LINE, EXAMPLE_MARK, exampleFile, markExample } from '../site/src/LoadExample';
import { pdfOf } from '../site/src/doc/pdf';
import { xlsxOf } from '../site/src/doc/xlsx';
import { docxOf } from '../site/src/doc/docx';
import type { Doc } from '../site/src/doc/doc';
import { docxLines, pdfPages, workbook, zipPart } from '../scripts/read-doc.mjs';
import JSZip from 'jszip';

const MONTH = '2026-11', TODAY = '2026-11-28', MADE = new Date('2026-11-28T10:00:00Z');

describe('the DSCR worked example, loaded', () => {
  const c = exampleLoaded(MONTH), p = previewOf(c.s);
  it('is every question of the plan’s walk answered, so the report shows whole', () => {
    expect(walkOf(c.s)).toEqual(PLAN_WALK);
    expect(c.mine).toEqual(PLAN_WALK);
    expect(unanswered(c)).toEqual([]);
    expect(allNeeds(c.s, p)).toEqual([]);
  });
  it('gives the tested figures: 1.83 on average, 1.47 in 2027-28, about ₹13.69 lakh carried', () => {
    expect(p.average).toBe('1.83');
    expect(p.lowest).toBe('1.47');
    expect(p.lowestYear).toBe('2027-28');
    const r = readingOf(c, p);
    expect(r.state).toBe('carries');
    expect(r.hero).toMatchObject({ figure: '₹13.69 lakh' });
    expect(barsOf(p).map((x) => `${x.fy} ${x.cashText} ${x.serviceText}${x.tight ? ' tight' : ''}`)).toEqual([
      '2026-27 4.31 1.33', '2027-28 4.72 3.20 tight', '2028-29 4.86 3.20', '2029-30 5.00 3.20', '2030-31 5.14 3.20', '2031-32 5.29 1.87']);
  });
  it('is the same case as the tested example, figure for figure', () => {
    const q = previewOf(exampleCase(MONTH).s);
    expect(p.statement!.lines.map((l) => [l.id, l.n])).toEqual(q.statement!.lines.map((l) => [l.id, l.n]));
    expect(p.largest?.amount).toBe(q.largest?.amount);
  });
  it('has a hint for every figure it fills, and names its case', () => {
    for (const id of PLAN_WALK) expect(EXAMPLE.hints[id as keyof typeof EXAMPLE.hints], id).toBeTruthy();
    expect(EXAMPLE.line).toContain(EXAMPLE.name);
    expect(JSON.stringify(EXAMPLE)).not.toMatch(/architect/i);
  });
});

/** Every block of `d`, in order, as text: a mark adds a line, never drops or changes one. */
const blocksOf = (d: Doc) => d.parts.flatMap((p) => p.blocks.map((b) => JSON.stringify(b)));

describe('a paper made while the example is loaded', () => {
  const c = exampleLoaded(MONTH), p = previewOf(c.s), doc = statementDoc(c.s, p, TODAY)!, marked = markExample(doc);
  it('keeps every block of the paper, with one line atop each part', () => {
    const line = JSON.stringify({ kind: 'text', text: EXAMPLE_LINE });
    expect(blocksOf(marked).filter((b) => b !== line)).toEqual(blocksOf(doc));
    expect(marked.parts.every((x) => x.blocks.some((b) => b.kind === 'text' && b.text === EXAMPLE_LINE))).toBe(true);
    expect(marked.mark).toBe(doc.mark ? `${EXAMPLE_MARK} · ${doc.mark}` : EXAMPLE_MARK);
  });
  it('the PDF: the mark on every page', async () => {
    const pages = await pdfPages(pdfOf(marked, MADE));
    expect(pages.length).toBeGreaterThan(1);
    for (const [i, t] of pages.entries()) expect(t, `page ${i + 1}`).toContain(EXAMPLE_MARK);
  });
  it('the Excel copy: the line on every sheet, and the mark in each sheet’s printed header', async () => {
    const bytes = xlsxOf(marked, MADE), book = await workbook(bytes);
    expect(book.length).toBe(marked.parts.length);
    for (const s of book) expect(s.data.flat().map(String).some((v) => v.includes(EXAMPLE_MARK)), s.sheet).toBe(true);
    const zip = await JSZip.loadAsync(bytes), sheets = Object.keys(zip.files).filter((n) => /^xl\/worksheets\/sheet\d+\.xml$/.test(n));
    for (const n of sheets) expect(await zipPart(bytes, n), n).toContain(EXAMPLE_MARK);
  });
  it('the Word copy: the mark in every header, and the line in the body', async () => {
    const bytes = docxOf(marked, MADE), zip = await JSZip.loadAsync(bytes);
    const headers = Object.keys(zip.files).filter((n) => /^word\/header\d+\.xml$/.test(n));
    expect(headers.length).toBeGreaterThan(0);
    for (const n of headers) expect(await zipPart(bytes, n), n).toContain(EXAMPLE_MARK);
    expect((await docxLines(bytes)).lines).toContain(EXAMPLE_LINE);
  });
  it('is named as an example', () => {
    expect(exampleFile('DSCR statement - Asha Traders.pdf')).toBe('Worked example - DSCR statement - Asha Traders.pdf');
  });
});
