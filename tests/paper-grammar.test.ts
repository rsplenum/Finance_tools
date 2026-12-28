// The compact grammar (D-DOC-41) on the DSCR statement and the CMA data, as tests/report-grammar.test.ts holds it on the
// project report: every page at least half full and the last a quarter, nothing in the footer's room, no heading left at
// a page's foot, the DSCR's months in two sets with a total a financial year, and the CMA's forms in their order, I to VI.
// The files are read back by readers written by others (scripts/read-doc.mjs).
import { describe, expect, it } from 'vitest';
import { once, type Doc, type Table } from '../site/src/doc/doc';
import { pdfOf } from '../site/src/doc/pdf';
import { docxOf } from '../site/src/doc/docx';
import { BOTTOM, TOP_BARE } from '../site/src/doc/layout';
import { checkedEligibility } from '../engine/eligibility-check';
import { eligibilityDoc } from '../site/src/eligibility/document';
import { ELIG_CASES } from './elig-cases';
import { statementDoc } from '../site/src/dscr/document';
import { previewOf, writeYears } from '../site/src/dscr/worked';
import { samples, SAMPLE_DSCR_CASE } from '../site/src/home/samples';
import { docxLines, pdfLines, zipPart } from '../scripts/read-doc.mjs';

const TODAY = '2026-12-14', DAY = new Date(`${TODAY}T10:00:00`);
/** The sample's loan over another tenure, with no moratorium. */
const over = (months: number): Doc => {
  const s = writeYears(structuredClone(SAMPLE_DSCR_CASE) as Parameters<typeof writeYears>[0], { years: String(months / 12), holiday: '0' });
  return statementDoc(s, previewOf(s), TODAY)!;
};
const CASES: Record<string, () => Doc> = {
  'the DSCR statement, the sample': () => samples(TODAY).dscr.doc,
  'the DSCR statement, five years': () => over(60),
  'the DSCR statement, ten years': () => over(120),
  'the CMA data, the sample': () => samples(TODAY).cma.doc,
  // The eligibility on the officer's cases (DESK-ELIG).
  ...Object.fromEntries(Object.entries(ELIG_CASES).map(([k, i]) => [`the eligibility, ${k}`, () => eligibilityDoc(i, checkedEligibility(i), TODAY)!])),
};

type Line = { text: string; y: number; size: number };
const built = new Map<string, Promise<{ doc: Doc; pages: Line[][]; word: string[]; xml: string }>>();
const files = (name: string) => {
  if (!built.has(name)) built.set(name, (async () => {
    const doc = CASES[name](), docx = docxOf(doc, DAY);
    return { doc, pages: await pdfLines(pdfOf(doc, DAY)), word: (await docxLines(docx)).lines, xml: (await zipPart(docx, 'word/document.xml'))! };
  })());
  return built.get(name)!;
};
const body = (p: Line[]) => p.filter((l) => l.y >= BOTTOM && l.y <= TOP_BARE + 5);
const fill = (p: Line[]) => (TOP_BARE - Math.min(TOP_BARE, ...body(p).map((l) => l.y))) / (TOP_BARE - BOTTOM);
const heading = (l: Line) => l.size >= 11.8 && /\p{L}{3}/u.test(l.text) && !/^[₹\d,.\s%×x–-]+$/.test(l.text);

describe.each(Object.keys(CASES))('the compact grammar, %s', (name) => {
  it('is a compact paper: its first part at a glance, the rest running on', async () => {
    const { doc } = await files(name);
    expect(doc.compact).toBe(true);
    // The cover, the glance and the first chapter each start a page (D-DOC-41); a paper whose cover is a part of its own has one more.
    const parts = once(doc).parts;
    expect(parts.slice(parts[0].name === 'Cover' ? 3 : 2).every((p) => p.flow)).toBe(true);
  }, 60_000);

  it('leaves no page more than half empty, and no stub at the end', async () => {
    const { pages } = await files(name), shares = pages.map(fill);
    const thin = shares.flatMap((f, i) => (f < (i < pages.length - 1 ? 0.5 : 0.25) ? [`page ${i + 1} of ${pages.length}: ${Math.round(f * 100)}% full`] : []));
    expect(thin).toEqual([]);
  }, 60_000);

  it('runs nothing into the footer’s room', async () => {
    const { pages } = await files(name);
    expect(pages.flatMap((p, i) => p.filter((l) => l.y < BOTTOM && !/Page \d+ of \d+$/.test(l.text)).map((l) => `page ${i + 1}: ${l.text}`))).toEqual([]);
  }, 60_000);

  it('leaves no heading at a page’s foot without what it heads', async () => {
    const { pages } = await files(name);
    const orphans = pages.flatMap((p, i) => {
      const own = body(p);
      return own.filter(heading).filter((h) => own.filter((l) => l.y < h.y && !heading(l)).length < 2).map((h) => `page ${i + 1}: ${h.text}`);
    });
    expect(orphans).toEqual([]);
  }, 60_000);
});

describe.each(Object.keys(CASES).filter((n) => n.startsWith('the DSCR')))('the months of %s', (name) => {
  it('stand in two sets down the page, a total closing each financial year, in the PDF and the Word copy', async () => {
    const { doc, pages, word, xml } = await files(name);
    const table = once(doc).parts.flatMap((p) => p.blocks).flatMap((b) => (b.kind === 'table' && b.table.sets ? [b.table as Table] : []))[0];
    expect(table.sets).toBe(2);
    const said = (r: Table['rows'][number]) => { const c = r.cells[0]; return typeof c === 'string' ? c : c.text; };
    const totals = table.rows.filter((r) => r.kind === 'total');
    expect(totals.length).toBeGreaterThanOrEqual(5);
    expect(totals.every((r) => /^FY \d{4}-\d{2}$/.test(said(r)))).toBe(true);
    // The PDF: the head of both sets on one line, and the page's contents on page 1.
    const texts = pages.map((p) => p.map((l) => l.text));
    expect(texts.flat()).toContain('Month No. Interest Principal Balance Month No. Interest Principal Balance');
    expect(texts[0].some((t) => t.startsWith('01 Debt service coverage computation 3'))).toBe(true);
    // Every row once in the Word copy, in the schedule's order, in sections of two columns of no more than a hundred rows.
    const inWord = word.filter((l) => /^(?:[A-Z][a-z]{2} \d{4}|FY \d{4}-\d{2}) \| \d* \| [\d,]+ \| [\d,]+ \| [\d,]+$/.test(l));
    expect(inWord.map((l) => l.split(' | ')[0])).toEqual(table.rows.map(said));
    expect(xml.match(/<w:cols w:num="2"/g)).toHaveLength(Math.ceil(table.rows.length / 100));
  }, 60_000);
});

describe('the CMA data’s forms', () => {
  it('stand in their order, I to VI, in the PDF and the Word copy', async () => {
    const { pages, word } = await files('the CMA data, the sample');
    const forms = (lines: string[]) => lines.flatMap((l) => { const m = /^Form (I|II|III|IV|V|VI) — /.exec(l); return m ? [m[1]] : []; }).filter((f, i, a) => a[i - 1] !== f);
    expect(forms(pages.flat().map((l) => l.text))).toEqual(['I', 'II', 'III', 'IV', 'V', 'VI']);
    expect(forms(word)).toEqual(['I', 'II', 'III', 'IV', 'V', 'VI']);
  }, 60_000);
});
