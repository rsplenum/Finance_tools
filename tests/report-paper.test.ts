/**
 * The project report's paper made from the report factory's tree (PAPER2a: site/src/report/paper.ts), on the page's
 * worked example (tests/report-example.test.ts works its first year by hand: sales 79,20,000, debt service 4,58,936,
 * cash available 10,62,086, DSCR 2.31). The three files are read back by readers written by others.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { docText } from '../site/src/doc/doc';
import { docxOf } from '../site/src/doc/docx';
import { pdfOf } from '../site/src/doc/pdf';
import { xlsxOf } from '../site/src/doc/xlsx';
import { reportDoc, treeInput } from '../site/src/report/document';
import { reportExample } from '../site/src/report/example';
import { preview } from '../site/src/report/model';
import { composeReport } from '../engine/report-compose';
import { shown, textOf } from '../site/src/report/paper';
import { SITE_NAME } from '../site/src/site';
import DATA from '../engine/data/report.json';
import { docxLines, formulaParts, pdfPages, workbook } from '../scripts/read-doc.mjs';

const TODAY = '2026-10-15', MADE = new Date('2026-10-15T10:00:00Z');

describe('the project report’s paper, from the tree (PAPER2a)', () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-10-15T12:00:00')); });
  afterEach(() => { vi.useRealTimers(); });
  const made = () => { const s = reportExample(), p = preview(s); return { s, p, doc: reportDoc(s, p, TODAY)! }; };

  it('the worked example: complete, numbered and versioned, every chapter and Annex A in the tree’s order', () => {
    const { doc } = made(), sections = doc.parts.map((x) => x.section).filter(Boolean);
    expect(doc.mark).toBeUndefined();
    expect(doc.footer).toBe('Report no. FS-2026-SNK-0001, version 1 · 15 October 2026');
    // What the paper was made from, once, under "What this report is" in chapter 12; never on the footer (REC1 review).
    const close = doc.parts.find((x) => x.section?.startsWith('12. '))!.blocks.map((b) => ('text' in b ? b.text : ''));
    expect(close[close.indexOf('What this report is') + 2]).toMatch(/^This version was made from the answers [0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4} with the rules and wording [0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}\. /);
    expect(sections.slice(0, 2)).toEqual(['The project in brief', '1. Who will run the business']);
    expect(sections).toContain('12. What is still to be done, and the declaration');
    expect(sections.indexOf('Annex A, continued. The loan month by month, and the rules used')).toBe(sections.indexOf('Annex A. Financial statements') + 1);
    const text = docText(doc);
    expect(text).not.toMatch(/undefined|NaN|\{|\}|Still to be written/);
  });

  it('holds no figure the tree, the page or the user did not give (rule 12)', () => {
    const { s, p, doc } = made(), text = docText(doc);
    const sources = [JSON.stringify(composeReport(treeInput(s, p, TODAY))), JSON.stringify(p), JSON.stringify(s), JSON.stringify(DATA), SITE_NAME].join('\n');
    const figures = text.replace(/\b[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}\b/g, '').replace(/^(?:\d+\.)+\d* |^\d+ (?=[A-Z])|Chapter \d+|^A\.\d+ /gm, '').match(/\d+(?:,\d+)*(?:\.\d+)?/g) ?? [];
    expect(figures.length).toBeGreaterThan(500);
    expect(figures.filter((f) => !sources.includes(f))).toEqual([]);
  });

  it('the first year as worked by hand, in Annex A and on the chart of chapter 8', () => {
    const lines = docText(made().doc).split('\n');
    expect(lines.find((l) => l.startsWith('Sales | 79,20,000 | '))).toBeDefined();
    expect(lines.find((l) => l.startsWith('Debt service (B) | 4,58,936 | '))).toBeDefined();
    expect(lines.find((l) => l.startsWith('Cash available (A) | 10,62,086 | '))).toBeDefined();
    expect(lines.find((l) => l.startsWith('DSCR (A ÷ B) | 2.31 | '))).toBeDefined();
    expect(lines).toContain('2027-28: 2.31 | Usual level 1.25');
  });

  it('the loan month by month in the annex, worked by hand; the year by year only once, as A.8 (PAPER2a review)', () => {
    const { doc } = made(), lines = docText(doc).split('\n');
    // ₹18,00,000 at 10% over 60 months: EMI 38,244.68 (tests/report-example.test.ts); the first month's interest
    // 18,00,000 × 10% ÷ 12 = 15,000, principal 38,244.68 − 15,000 = 23,244.68, balance 17,76,755.32; the last month's
    // interest 37,928.61 × 10% ÷ 12 = 316.07, and nothing left.
    expect(lines).toContain('A.11 The term loan month by month');
    expect(lines).toContain('Apr 2027 | 1 | 18,00,000 | 15,000 | 23,245 | 38,245 | 17,76,755');
    expect(lines).toContain('Mar 2032 | 60 | 37,929 | 316 | 37,929 | 38,245 | 0');
    expect(lines.filter((l) => /Repayment of the term loan$/.test(l))).toEqual(['A.8 Repayment of the term loan']);
  });

  it('chapter 8 reads the whole loan against the average’s level, as the summary’s dial does', () => {
    const part = made().doc.parts.find((x) => x.section === '8. Can the business repay the loan?')!;
    const chart = part.blocks.find((b) => b.kind === 'chart');
    const rows = chart?.kind === 'chart' ? chart.chart.rows.map((r) => `${r.label}: ${r.texts.join(' | ')}`) : [];
    expect(rows[0]).toBe('2027-28: 2.31 | Usual level 1.25');
    expect(rows[rows.length - 1]).toBe('Over the loan: 2.91 | Usual level 1.50');
  });

  it('a borrower’s own report: no heading over an empty list or table; the names still to be written are listed', () => {
    const s0 = reportExample(), s = { ...s0, doc: { ...s0.doc, name: 'Asha Snacks', address: 'Plot 4, Sinnar' } }, doc = reportDoc(s, preview(s), TODAY)!;
    const text = docText(doc);
    expect(text).toMatch(/Still to be written by the owners\n(?:.+\n)*?The name of the owner or the first partner\n/);
    expect(text).not.toMatch(/^(?:Still to be done|Papers with this report)$/m);
    for (const part of doc.parts) part.blocks.forEach((b, i) => {
      if (b.kind !== 'heading') return;
      const next = part.blocks[i + 1];
      const empty = !next || next.kind === 'title' || (next.kind === 'list' && !next.items.length) || (next.kind === 'table' && !next.table.rows.length);
      expect(empty, `${part.name}: "${b.text}" has nothing under it`).toBe(false);
    });
  });

  it('a bar is sized from the figure as printed, never worked out', () => {
    expect([shown('₹18.00 lakh'), shown('−53.86'), shown('70.2%'), shown('2,31,000'), shown('—')]).toEqual([18, -53.86, 70.2, 231000, NaN]);
    expect(textOf([{ t: 'text', s: 'Cash' }, { t: 'br' }, { t: 'fig', s: '2.31' }])).toBe('Cash · 2.31');
  });

  it('the PDF, the Excel copy and the Word copy read back the same; no formula; Annex A’s exact figures', async () => {
    const { doc } = made();
    const pages = await pdfPages(pdfOf(doc, MADE)), all = pages.join('\n');
    expect(pages.length).toBeGreaterThan(18);
    expect(pages[0]).toContain('Meera Foods');
    expect(all).toContain('Sales 79,20,000');
    expect(all).toContain('DSCR (A ÷ B) 2.31');
    // The break-even chart's note keeps its figure (cut at the label column's width, it lost it: PAPER2a review).
    // Its name is said once, in the chart's unit (FLOW1), the figure beside its year.
    expect(all).toContain('beside each year, break-even, share of sales');
    expect(all).toContain('70.3%');
    for (const page of pages.slice(1)) expect(page).toMatch(/Report no\. FS-2026-SNK-0001, version 1/);
    const bytes = xlsxOf(doc, MADE), book = await workbook(bytes);
    expect(await formulaParts(bytes)).toEqual([]);
    expect(book.map((x) => x.sheet)).toEqual(doc.parts.map((x) => x.name));
    const annex = book.find((x) => x.sheet === 'Annex A')!.data, row = (label: string) => annex.find((r) => r[0] === label)?.filter((c) => c !== null);
    expect(row('Sales')?.[1]).toBe(7920000);
    expect(typeof row('Use of the capacity')?.[1]).toBe('string'); // "60%" as printed, not a bare 60
    const { lines: word, messages } = await docxLines(docxOf(doc, MADE));
    expect(messages).toEqual([]);
    expect(word.some((l) => l.startsWith('Sales | 79,20,000'))).toBe(true);
  }, 60_000);
});
