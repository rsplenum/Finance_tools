import { describe, expect, it } from 'vitest';
import type { Doc, Row } from '../site/src/doc/doc';
import { xlsxOf } from '../site/src/doc/xlsx';
import { docxOf } from '../site/src/doc/docx';
import { pdfOf } from '../site/src/doc/pdf';
import { HEADS } from '../engine/cma';
import { projectAhead, type Ahead } from '../engine/cma-ahead';
import { inr } from '../engine/util';
import { cmaDoc, docStatus } from '../site/src/cma/document';
import { emptyState, exampleState, preview } from '../site/src/cma/model';
import { docxLines, formulaParts, pdfPages, workbook } from '../scripts/read-doc.mjs';

/*
 * The CMA document, case K (tests/cma.test.ts's): the PDF's parts are the Excel copy's sheets, and the Excel copy holds
 * the engine's figures as numbers, never a formula (D-DOC-21).
 */
const rowsOf = (d: Doc, part: string) => d.parts.find((p) => p.name === part)!.blocks.flatMap((b) => (b.kind === 'table' ? b.table.rows : [])) as Row[];

describe('CMA document, case K', () => {
  const s = { ...exampleState(emptyState(2026)), doc: { name: 'K Steel Furniture Pvt Ltd', preparedBy: '' } };
  const d = cmaDoc(s, preview(s), '2026-10-11') as Doc;
  it('beside the download: complete with the name; without it, the figures complete and the name still needed (review finding 14)', () => {
    expect(docStatus(s, preview(s))).toBe('All questions answered');
    const t = { ...s, doc: { ...s.doc, name: '' } };
    expect(docStatus(t, preview(t))).toBe('1 question left, for the document');
  });
  it('has the four parts, and no Check sheet', () => expect(d.parts.map((p) => p.name)).toEqual(['Summary', 'Forms II and III', 'Forms IV to VI', 'Ratios']));
  it('says its accounting framework under the ratios, from the DSCR paper\'s words, and carries no DSCR (DSCR8e point 16; MV4)', async () => {
    const ratios = d.parts.find((p) => p.name === 'Ratios')!.blocks, last = ratios.slice(-2);
    expect(last[0]).toEqual({ kind: 'heading', text: 'Taken as given' });
    expect(last[1]).toEqual({ kind: 'list', items: ['Accounting framework: That of the borrower’s books, Ind AS or the Accounting Standards as its CA applies them.'] });
    const text = (await pdfPages(pdfOf(d, new Date('2026-10-11T10:00:00Z')))).join('\n');
    expect(text).toContain('Accounting framework: That of the borrower’s books');
    expect(text).not.toMatch(/DSCR|benchmark|viable/i);
  });
  it('gives the limit by the turnover method for the estimate and the projection (Form V)', () => {
    const limit = rowsOf(d, 'Forms IV to VI').find((r) => r.cells[0].text === 'The limit: the lower of the two')!;
    expect(limit.cells.slice(1).map((c) => c.figure?.value)).toEqual([8900000, 10400000]);
  });
  // NEW3 review (27-11-2026): while a figure of the years ahead is still the page's pencil, the paper says how they were carried.
  it('states how the years ahead were carried only while some are still in pencil', () => {
    const heads = (x: Doc) => x.parts.find((p) => p.name === 'Ratios')!.blocks.filter((b) => b.kind === 'heading').map((b) => (b as { text: string }).text);
    expect(heads(d)).not.toContain('The years ahead, carried from the latest audited year until changed');
    const a = cmaDoc(s, preview(s), '2026-10-11', true) as Doc, i = heads(a).indexOf('The years ahead, carried from the latest audited year until changed');
    expect(i).toBeGreaterThan(-1);
    const list = a.parts.find((p) => p.name === 'Ratios')!.blocks.filter((b) => b.kind === 'list')[1] as { items: string[] };
    // FLOW1: case K makes no loss ahead, so neither the rule on a year's loss nor the other income against one is said; the profit the
    // tax sees follows the tax (LAW1, T6, T13): 9 of 11.
    expect(list.items.length).toBe(9);
    expect(list.items[6]).toMatch(/^Tax and drawings: Tax the same share/);
    expect(list.items.some((x) => /^A year's loss|^Other income, against a loss/.test(x))).toBe(false);
    // TAX1 (D-POL-28): when the engine finds a year ahead's loss, it is set off against the next years' profit, with its law.
    const lost = cmaDoc(s, preview(s), '2026-10-11', { losses: [] as never[] }) as Doc;
    const all = lost.parts.find((p) => p.name === 'Ratios')!.blocks.filter((b) => b.kind === 'list')[1] as { items: string[] };
    expect(all.items.length).toBe(11);
    expect(all.items[7]).toMatch(/^The profit the tax sees: The profit as the books give it/);
    expect(all.items[8]).toMatch(/^A year's loss: Set off against the next year's profit/);
    // TAX1b (review of #298, rule 14): the other income taken as none of the business's, stated with the rest.
    expect(all.items[9]).toMatch(/^Other income, against a loss: None of it the business's/);
  });
  it('writes a workbook of the same sheets, every figure a number and not one formula', async () => {
    const bytes = xlsxOf(d, new Date(2026, 9, 11));
    expect((await workbook(bytes)).map((x) => x.sheet)).toEqual(['Summary', 'Forms II and III', 'Forms IV to VI', 'Ratios']);
    expect(await formulaParts(bytes)).toEqual([]);
  });
});

describe('CMA page, case K: the DSCR year by year (TWIN3)', () => {
  const v = preview(exampleState(emptyState(2026))).view!;
  it('shows the four years with a year before, each sum adding up, the DSCR as tests/cma.test.ts works it by hand', () => {
    const t = v.dscr!;
    expect(t.keys.map((k) => k.key)).toEqual(['a2', 'a3', 'est', 'proj']);
    const row = (id: string) => t.rows.find((r) => r.id === id || r.label === id)!;
    expect(row('Less: drawings or dividend').values).toEqual(['15,00,000', '18,00,000', '22,00,000', '26,00,000']);
    expect(row('available').values).toEqual(['20,20,000', '21,90,000', '23,20,000', '28,00,000']);
    expect(row('service').values).toEqual(['9,00,000', '8,50,000', '8,00,000', '9,00,000']);
    expect(row('DSCR (A ÷ B)').values).toEqual(['2.24', '2.58', '2.90', '3.11']);
    // Each subtotal is the lines above it: A from the three added and the drawings taken off, B from the two between them.
    const n = t.rows.map((r) => r.n as number[]), [ai, bi] = [t.rows.indexOf(row('available')), t.rows.indexOf(row('service'))];
    for (let k = 0; k < 4; k++) {
      expect(n[0][k] + n[1][k] + n[2][k] - n[3][k]).toBeCloseTo(n[ai][k], 4);
      expect(n[ai + 1][k] + n[ai + 2][k]).toBeCloseTo(n[bi][k], 4);
    }
  });
});

/*
 * CMA3: fictional case N (tests/cma-ahead.test.ts, worked by hand there): ₹560 crore of sales next year, a need of ₹140
 * crore, no bank limit by the turnover method. The ₹5 crore line is the need's, so the warning is on each copy, PDF, Excel
 * and Word, in the "To look at" box the engine's flags fill.
 */
describe('CMA document, case N: the ₹5 crore line on every copy', () => {
  const M: Record<string, number> = { sales: 100, otherIncome: 1, materials: 60, otherDirect: 10, employees: 8, sga: 6, depreciation: 2, wcInterest: 2,
    tlInterest: 1, tax: 3, drawings: 3, capital: 20, reserves: 10, promoterLoans: 5, termLoans: 10, tlDue12: 2, bankWc: 20, creditors: 15, otherCl: 5,
    netBlock: 18, nonCurrent: 2, stock: 24, debtors: 20, cash: 17, otherCa: 4 };
  const a3 = Object.fromEntries(HEADS.map((h) => [h.id, M[h.id] * 5 * 1e7])) as never;
  const a = projectAhead({ startYear: 2026, existingLimit: 0, figures: { a3 } }, 560 * 1e7) as Ahead;
  const text = (f: Record<string, number>) => Object.fromEntries(HEADS.map((h) => [h.id, inr(f[h.id])]));
  const e = emptyState(2026);
  const s = { ...e, existingLimit: '0', figures: { ...e.figures, a3: text(a3), est: text(a.figures.est!), proj: text(a.figures.proj!) }, doc: { name: 'N Traders Pvt Ltd', preparedBy: '', lender: '' } } as typeof e;
  const p = preview(s), d = cmaDoc(s, p, '2026-11-27') as Doc;
  const flag = 'This business needs ₹1,40,00,00,000 of working capital, more than ₹5 crore, so lenders work its limit out by the working-capital gap (the second method), not the turnover method';
  const squash = (t: string) => t.replace(/\s+/g, ' ');
  it('the page and the document carry the flag, the limit nil', () => {
    expect(p.view?.limits[0].n).toBe(0);
    expect(p.view?.aboveNeed).toBe('₹1,40,00,00,000');
    expect(p.view?.flags).toContain(flag);
  });
  it('on the PDF, the Excel copy and the Word copy', async () => {
    const made = new Date(2026, 10, 27);
    expect(squash((await pdfPages(pdfOf(d, made))).join(' '))).toContain(squash(flag));
    expect(JSON.stringify(await workbook(xlsxOf(d, made)))).toContain(flag);
    expect(squash((await docxLines(docxOf(d, made))).lines.join(' '))).toContain(squash(flag));
  });
});
