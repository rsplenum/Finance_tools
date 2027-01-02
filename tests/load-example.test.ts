/**
 * "Load a worked example" (EXAMPLE1): the case each tool loads on a tap, and the mark on every paper made while it is
 * loaded. The figures are the case's tested ones (rule 15): the DSCR's are worked by hand in tests/dscr-worked.test.ts
 * (the EMI by its closed form, each year by stepping the balance, the largest loan solved directly), and the loaded case,
 * typed as a borrower would on the plan's walk, must give the very same figures from the engine.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { barsOf, exampleCase, exampleLoaded, PLAN_WALK, previewOf, readingOf, unanswered, walkOf } from '../site/src/dscr/worked';
import { allNeeds, statementDoc } from '../site/src/dscr/document';
import { EXAMPLE } from '../site/src/dscr/words';
import { ruledOut } from '../site/src/dscr/choices';
import { EXAMPLE_LINE, EXAMPLE_MARK, LOAN_SAMPLE, exampleFile, exampleLine, libraryOf, markExample } from '../site/src/LoadExample';
import { E } from '../site/src/estimate/worked-words';
import { pdfOf } from '../site/src/doc/pdf';
import { xlsxOf } from '../site/src/doc/xlsx';
import { docxOf } from '../site/src/doc/docx';
import type { Doc } from '../site/src/doc/doc';
import { docxLines, pdfPages, workbook, zipPart } from '../scripts/read-doc.mjs';
import JSZip from 'jszip';
import { preview as reportPreview } from '../site/src/report/model';
import { allNeeds as reportNeeds, reportDoc } from '../site/src/report/document';
import { reportExample } from '../site/src/report/example';
import { EXAMPLE as REPORT } from '../site/src/report/words';
import { planPreview } from '../site/src/estimate/plan-model';
import { planDoc, planDocNeeds } from '../site/src/estimate/plan-document';
import { ESTIMATE_EXAMPLE, ESTIMATE_HOME } from '../site/src/estimate/home-case';
import { EXAMPLE as ESTIMATE } from '../site/src/estimate/worked-words';
// @ts-expect-error plain JavaScript, no types
import { say } from '../scripts/figures.mjs';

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
      '2026-27 4.3 1.3', '2027-28 4.7 3.2 tight', '2028-29 4.9 3.2', '2029-30 5.0 3.2', '2030-31 5.1 3.2', '2031-32 5.3 1.9']); // in lakh to one place (UX-43.10): 4.31, 1.33, 4.72, 3.20, 4.86, 5.00, 5.14, 5.29, 1.87 rounded
  });
  it('is the same case as the tested example, figure for figure', () => {
    const q = previewOf(exampleCase(MONTH).s);
    expect(p.statement!.lines.map((l) => [l.id, l.n])).toEqual(q.statement!.lines.map((l) => [l.id, l.n]));
    expect(p.largest?.amount).toBe(q.largest?.amount);
  });
  it('has a hint for every figure it fills, and names its case', () => {
    for (const id of PLAN_WALK) expect(EXAMPLE.hints[id as keyof typeof EXAMPLE.hints], id).toBeTruthy();
    expect(EXAMPLE.name).toMatch(/^an? [a-z]/); // a plain type, never an invented name (D-UX-464)
    expect(JSON.stringify(EXAMPLE)).not.toMatch(/architect/i);
  });
  // Rahul, 28-11-2026: "Initial choices should eliminate irrelevant choices for the selected scenario." The example is a
  // new business, so nothing of an audited year or of a running business shows: not in its walk, its view or its papers.
  it('is a new business, and shows nothing of an audited year or a running business', async () => {
    expect(walkOf(c.s)).not.toContain('books');
    const v = JSON.stringify(p.lender ?? {});
    expect(v).not.toMatch(/"audited":\{/);
    const doc = statementDoc(c.s, p, TODAY)!, text = JSON.stringify(doc);
    expect(text).not.toMatch(/audited year|last audited|is running, so/i);
    const pages = await pdfPages(pdfOf(doc, MADE));
    for (const [i, t] of pages.entries()) expect(t, `page ${i + 1}`).not.toMatch(/audited year|is running, so/i);
  });

  it('fills nothing its first choice rules out, and no assumption calls it running (FLOW1\'s map)', () => {
    expect([...ruledOut(c.s)]).toContain('check:audited');
    expect(c.s.past).toBeUndefined();
    expect(c.s.sizing).toBeUndefined();
    expect(Object.values(c.s.lender?.audited ?? {}).filter(Boolean)).toEqual([]);
    expect(c.s.lender?.books).toBeUndefined();
    const said = JSON.stringify(p.assumed);
    expect(said).not.toMatch(/is running/i);
  });
});

/** Every block of `d`, in order, as text: a mark adds a line, never drops or changes one. */
// A cover that carries its own notes (the project report's, D-DOC-41) says the example's line among them, so the line
// never stands alone on the next page: read without it, the cover is the paper's own.
const blocksOf = (d: Doc) => d.parts.flatMap((p) => p.blocks.map((b) => JSON.stringify(b.kind === 'cover' && b.notes ? { ...b, notes: b.notes.filter((n) => n !== EXAMPLE_LINE) } : b)));

describe('a paper made while the example is loaded', () => {
  const c = exampleLoaded(MONTH), p = previewOf(c.s), doc = statementDoc(c.s, p, TODAY)!, marked = markExample(doc);
  it('keeps every block of the paper, with one line atop each part', () => {
    const line = JSON.stringify({ kind: 'text', text: EXAMPLE_LINE });
    expect(blocksOf(marked).filter((b) => b !== line && b !== JSON.stringify({ kind: 'text', text: EXAMPLE_LINE, again: true }))).toEqual(blocksOf(doc));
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

/**
 * The project report's example, Meera Foods (site/src/report/example.ts, D-UX-342), as the page loads it: its figures are
 * worked by hand, by a second route, in tests/report-example.test.ts (opened on 15-10-2026: cost ₹28,52,740, DSCR 2.87 on
 * average, 65,76,316.28 ÷ 22,94,680.83, and 2.29 at its lowest); loaded, the engine gives the very same.
 */
describe('the project report’s worked example, loaded', () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-10-15T12:00:00')); });
  afterEach(() => { vi.useRealTimers(); });
  it('gives the tested figures and needs nothing more', () => {
    const s = reportExample(new Date()), p = reportPreview(s);
    expect(p.view!.key.slice(0, 3).map((k) => `${k.label}: ${k.value}`)).toEqual(['Cost of the project: ₹28,52,740', 'Average DSCR: 2.87', 'Lowest DSCR: 2.29']);
    expect([p.misses, p.blocked, reportNeeds(s, p)]).toEqual([undefined, undefined, []]);
  });
  it('quotes in each hint the very figure the case holds', () => {
    const s = reportExample(new Date());
    const pairs: [string, string][] = [['fld-cost-building', s.cost.building], ['fld-cost-machinery', s.cost.machinery], ['fld-tl-amount', s.loan.amount],
      ['fld-tl-rate', s.loan.ratePct], ['fld-product-0-units', s.products[0].units], ['fld-product-0-price', s.products[0].price],
      ['fld-product-1-units', s.products[1].units], ['fld-product-1-price', s.products[1].price], ['fld-variablePct', s.variablePct], ['fld-fixedMonth', s.fixedMonth ?? '']];
    for (const [id, v] of pairs) { expect(v, id).not.toBe(''); expect(REPORT.hints[id], id).toContain(v); }
    // The tenure follows the day it is opened (the months to the first sale, then the EMIs), so its hint gives no figure.
    expect(REPORT.hints['fld-tenure']).not.toMatch(/\d/);
    expect(REPORT.name).toMatch(/^an? [a-z]/); // a plain type on the page (D-UX-464); the sample paper keeps its own name
    expect(REPORT.line).not.toContain(s.doc.name);
    expect(JSON.stringify(REPORT)).not.toMatch(/architect/i);
  });
  it('its report, made while loaded: the mark on every PDF page, every sheet and every Word header', async () => {
    const s = reportExample(new Date()), p = reportPreview(s), doc = reportDoc(s, p, '2026-10-15')!, marked = markExample(doc);
    expect(blocksOf(marked).filter((b) => b !== JSON.stringify({ kind: 'text', text: EXAMPLE_LINE }) && b !== JSON.stringify({ kind: 'text', text: EXAMPLE_LINE, again: true }))).toEqual(blocksOf(doc));
    const pages = await pdfPages(pdfOf(marked, MADE));
    expect(pages.length).toBeGreaterThan(10);
    for (const [i, t] of pages.entries()) expect(t, `page ${i + 1}`).toContain(EXAMPLE_MARK);
    const xlsx = xlsxOf(marked, MADE), zx = await JSZip.loadAsync(xlsx);
    for (const n of Object.keys(zx.files).filter((x) => /^xl\/worksheets\/sheet\d+\.xml$/.test(x))) expect(await zipPart(xlsx, n), n).toContain(EXAMPLE_MARK);
    const docx = docxOf(marked, MADE), zd = await JSZip.loadAsync(docx);
    const heads = Object.keys(zd.files).filter((x) => /^word\/header\d+\.xml$/.test(x));
    expect(heads.length).toBeGreaterThan(0);
    for (const n of heads) expect(await zipPart(docx, n), n).toContain(EXAMPLE_MARK);
  }, 60000);
});

describe('the estimate’s worked example, loaded', () => {
  const s = ESTIMATE_EXAMPLE, p = planPreview(s);
  it('is the Pune flat the map holds, its total the tested one, and its paper needs nothing more', () => {
    expect({ ...s, doc: ESTIMATE_HOME.doc }).toEqual(ESTIMATE_HOME);
    // The flat's total is on the map (docs/twins.json, home-estimate.total), held to the engine by tests/map.test.ts.
    expect(Math.round(p.view!.n.total)).toBe(Number(say('home-estimate.total', 'plain').replace(/,/g, '')));
    expect([p.needs, p.blocked, planDocNeeds(s.doc)]).toEqual([[], undefined, []]);
  });
  it('quotes in each hint the very answer the case holds', () => {
    for (const [id, v] of [['city', 'Pune'], ['area', s.area], ['bhk', `${s.bhk} BHK`], ['level', 'Standard'], ['home', 'flat'], ['work', 'renovation']]) expect(ESTIMATE.hints[id], id).toContain(v);
    expect(ESTIMATE.line).toContain('Pune');
    expect(JSON.stringify(ESTIMATE)).not.toMatch(/architect/i);
  });
  it('its planning estimate, made while loaded: the mark on every PDF page, every sheet and every Word header', async () => {
    const doc = planDoc(s, p, TODAY)!, marked = markExample(doc, E.sampleOf), line = exampleLine(E.sampleOf);
    expect(blocksOf(marked).filter((b) => b !== JSON.stringify({ kind: 'text', text: line }) && b !== JSON.stringify({ kind: 'text', text: line, again: true }))).toEqual(blocksOf(doc));
    const pages = await pdfPages(pdfOf(marked, MADE));
    expect(pages[0]).toContain('The figures do not relate to any actual property or quotation.');
    expect(pages.join(' ')).not.toContain('actual business');
    expect(pages.length).toBeGreaterThan(1);
    for (const [i, t] of pages.entries()) expect(t, `page ${i + 1}`).toContain(EXAMPLE_MARK);
    const xlsx = xlsxOf(marked, MADE), zx = await JSZip.loadAsync(xlsx);
    for (const n of Object.keys(zx.files).filter((x) => /^xl\/worksheets\/sheet\d+\.xml$/.test(x))) expect(await zipPart(xlsx, n), n).toContain(EXAMPLE_MARK);
    const docx = docxOf(marked, MADE), zd = await JSZip.loadAsync(docx);
    const heads = Object.keys(zd.files).filter((x) => /^word\/header\d+\.xml$/.test(x));
    expect(heads.length).toBeGreaterThan(0);
    for (const n of heads) expect(await zipPart(docx, n), n).toContain(EXAMPLE_MARK);
  }, 60000);
});

describe('the sample line names what the tool’s papers are about (UX-137.1)', () => {
  it('a business where the tool says nothing, and its own subject where it does', () => {
    expect(EXAMPLE_LINE).toBe('Worked example: sample. The figures do not relate to any actual business.');
    expect(exampleLine(E.sampleOf)).toBe('Worked example: sample. The figures do not relate to any actual property or quotation.');
    expect(exampleLine(LOAN_SAMPLE)).toBe('Worked example: sample. The figures do not relate to any actual borrower or loan.');
  });
  it('a library carries its subject to the download, and only when it has one', () => {
    const one = [{ case: { id: 'a', name: 'A flat', line: 'A flat.' } }] as unknown as Parameters<typeof libraryOf>[0];
    expect(libraryOf(one, E.sampleOf)[0]!.about).toBe(E.sampleOf);
    expect(libraryOf(one)[0]).not.toHaveProperty('about');
  });
});
