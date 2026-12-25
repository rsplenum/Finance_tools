import { describe, expect, it } from 'vitest';
import type { Doc, Row } from '../site/src/doc/doc';
import { xlsxOf } from '../site/src/doc/xlsx';
import { docxOf } from '../site/src/doc/docx';
import { pdfOf } from '../site/src/doc/pdf';
import { HEADS, type HeadId } from '../engine/cma';
import { docStatus, fileName, projDoc } from '../site/src/projections/document';
import { cmaFrom, booksFromCma, emptyState, preview, type ProjState } from '../site/src/projections/model';
import { docxLines, formulaParts, pdfPages, workbook } from '../scripts/read-doc.mjs';
import { P_LAST, Q_BEFORE, Q_LAST } from './proj-cases';

/*
 * The projections' papers (PROJ1), from the page's state as a borrower types it: case P (tests/proj-cases.ts, worked by
 * hand in tests/projections.test.ts, run by its proprietor) gives the limit for 2027-28 of 32,29,086 and meets every
 * benchmark; case Q (a firm) misses two and meets them with the 6,79,510 of capital worked there in closed form.
 */
const text = (b: Record<HeadId, number>) => Object.fromEntries(HEADS.map((h) => [h.id, String(b[h.id])])) as Record<HeadId, string>;
const base = emptyState(2026);
const P: ProjState = { ...base, audited: 'yes', borrower: 'proprietor', books: { ...base.books, last: text(P_LAST) }, estSales: '2.16 Cr', growth: '10', doc: { name: 'Sample Metals', lender: '', preparedBy: '' } };
const Q: ProjState = { ...base, audited: 'no', borrower: 'firm', books: { before: text(Q_BEFORE), last: text(Q_LAST) }, growth: '10', doc: { name: 'Sample Metals', lender: '', preparedBy: '' } };
const MADE = new Date(2026, 10, 27);
const rowsOf = (d: Doc, part: string) => d.parts.find((p) => p.name === part)!.blocks.flatMap((b) => (b.kind === 'table' ? b.table.rows : [])) as Row[];

describe('projections document, case P', () => {
  const p = preview(P), d = projDoc(P, p, '2026-11-27') as Doc;
  it('the page: the limit for the first projected year, every benchmark met', () => {
    expect(p.needs).toEqual([]);
    expect(p.view!.limit).toEqual({ n: 3229086, text: '₹32,29,086', fy: '2027-28' });
    expect(p.view!.misses).toBe(0);
    expect(p.view!.checks.every((k) => k.verdict === 'meets')).toBe(true);
  });
  it('beside the download: complete with the name; without it, the name still needed', () => {
    expect(docStatus(P, p)).toBe('All questions answered');
    const t = { ...P, doc: { ...P.doc, name: '' } };
    expect(docStatus(t, preview(t))).toBe('1 detail for the cover page');
    expect(fileName(t, preview(t), 'pdf')).toBe('Projections (provisional).pdf');
    expect(fileName(P, p, 'pdf')).toBe('Projections - Sample Metals.pdf');
  });
  it('has four parts, Form I gives the limit as the page, and every benchmark is on page 1', () => {
    expect(d.parts.map((x) => x.name)).toEqual(['Summary', 'P&L and balance sheet', 'Working capital', 'Ratios']);
    const form1 = rowsOf(d, 'Summary').find((r) => r.cells[0].text === 'Assessed by the turnover method for 2027-28')!;
    expect(form1.cells[1].figure?.value).toBe(3229086);
    // Every one meets, so no row says it: the verdict over the table does, once (REP1).
    const levels = rowsOf(d, 'Summary').filter((r) => /^[≥≤] /.test(r.cells[1]?.text ?? ''));
    expect(levels.length).toBe(p.view!.checks.length);
    expect(levels.every((r) => r.cells.length === 3)).toBe(true);
  });
  it('writes a workbook of the same sheets, every figure a number and no formula but the checks (D-DOC-40)', async () => {
    const bytes = xlsxOf(d, MADE);
    expect((await workbook(bytes)).map((x: { sheet: string }) => x.sheet)).toEqual(['Summary', 'P&L and balance sheet', 'Working capital', 'Ratios']);
    expect(await formulaParts(bytes)).toEqual([]);
  });
  it('holds no figure the page did not already show or the user did not type', async () => {
    const { lines } = await docxLines(docxOf(d, MADE));
    const nums = (t: string) => t.match(/\d[\d,]*(\.\d+)?/g) ?? [];
    const sources = new Set([...nums(JSON.stringify(p.view)), ...nums(JSON.stringify(P)), ...nums(JSON.stringify(d.parts.at(-1)))]);
    const figures = nums(lines.join('\n')).filter((f) => !/^(27-11-2026|2026|27|11)$/.test(f));
    expect(figures.length).toBeGreaterThan(300);
    expect(figures.filter((f) => !sources.has(f))).toEqual([]);
  });
  it('the same words in the PDF, the Word copy and the workbook', async () => {
    const pdf = (await pdfPages(pdfOf(d, MADE))).join('\n'), word = (await docxLines(docxOf(d, MADE))).lines.join('\n');
    const cells = JSON.stringify(await workbook(xlsxOf(d, MADE)));
    for (const t of ['Sample Metals', 'Projected ratios against benchmarks', 'Assessed by the turnover method for', 'Authorised signatory'])
      expect([pdf.includes(t), cells.includes(t), word.includes(t)]).toEqual([true, true, true]);
    // The names take the whole width the figures leave (PR-35), so the limit's name and its year stand on one line.
    expect(pdf).toMatch(/\nAssessed by the turnover method for 2027-28 [\d,]+\n/);
    expect([cells, word].map((x) => x.includes('Assessed by the turnover method for 2027-28'))).toEqual([true, true]);
  });
});

describe('projections document, case Q: two benchmarks missed, met by the capital worked by hand', () => {
  it('names what misses, offers the capital, and once used says so on the paper', () => {
    const v = preview(Q).view!;
    expect(v.misses).toBe(2);
    const fix = v.fixes.find((f) => f.id === 'capitalIn')!;
    expect(fix.value).toBe('6,79,510');
    const used = { ...Q, levers: { ...Q.levers, capitalIn: fix.value } }, w = preview(used).view!;
    expect(w.misses).toBe(0);
    const d = projDoc(used, preview(used), '2026-11-27') as Doc;
    const box = d.parts[0].blocks.find((b) => b.kind === 'box' && b.title === 'Adjustments made to meet the benchmarks') as { items: string[] };
    expect(box.items).toEqual(['Capital introduced in the current year: ₹6,79,510']);
  });
});

describe('one business typed once: the projections and the CMA (decided (c))', () => {
  it('the books go to the CMA and come back unchanged, with the years ahead carried', () => {
    const p = preview(P).p!, c = cmaFrom(P, p);
    expect(booksFromCma(c)!.last).toEqual(P.books.last);
    expect(c.figures.a3.sales).toBe(P.books.last.sales);
    expect(c.figures.est.sales).toBe('2,16,00,000');
  });
});
