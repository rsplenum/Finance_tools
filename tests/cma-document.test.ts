import { describe, expect, it } from 'vitest';
import { docText, type Doc, type Row } from '../site/src/doc/doc';
import { xlsxOf } from '../site/src/doc/xlsx';
import { docxOf } from '../site/src/doc/docx';
import { pdfOf } from '../site/src/doc/pdf';
import { parseAmount } from '../engine/parse';
import { inr } from '../engine/util';
import { cmaDoc, docStatus } from '../site/src/cma/document';
import { emptyState, exampleState, preview } from '../site/src/cma/model';
import { caseState } from '../site/src/guide/cma-excel';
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
    expect(docStatus(t, preview(t))).toBe('1 detail for the cover page');
  });
  it('has the cover, the glance, the forms, the ratios and the documents to submit, and no Check sheet', () => expect(d.parts.map((p) => p.name)).toEqual(['Cover', 'CMA at a glance', 'Form I', 'Forms II and III', 'Forms IV to VI', 'Ratios', 'Documents to submit']));
  // D-DOC-36 (Rahul, 14-12-2026): what the paper takes as given and assumes stays on the page; the ratios end the paper.
  // DESK-CMA (Rahul’s brief): the glance carries the benchmarks and the DSCR where term debt exists, over MV4.
  it('prints no assumptions and nothing taken as given (D-DOC-36)', async () => {
    const heads = d.parts.find((p) => p.name === 'Ratios')!.blocks.filter((b) => b.kind === 'heading').map((b) => (b as { text: string }).text);
    expect(heads).not.toContain('Taken as given');
    expect(heads).not.toContain('Assumed until changed');
    const text = (await pdfPages(pdfOf(d, new Date('2026-10-11T10:00:00Z')))).join('\n');
    expect(text).not.toContain('Accounting framework');
    expect(text).not.toMatch(/viable/i);
  });
  it('gives the limit by the turnover method for the estimate and the projection (Form V)', () => {
    const limit = rowsOf(d, 'Forms IV to VI').find((r) => r.cells[0].text === 'MPBF: the lower of the two')!;
    expect(limit.cells.slice(1).map((c) => c.figure?.value)).toEqual([8900000, 10400000]);
  });
  // NEW3 review (27-11-2026) said how the years ahead were carried while some were in pencil; D-DOC-36 keeps that on the page.
  it('never states how the years ahead were carried, as estimates or not (D-DOC-36)', () => {
    const heads = (x: Doc) => x.parts.find((p) => p.name === 'Ratios')!.blocks.filter((b) => b.kind === 'heading').map((b) => (b as { text: string }).text);
    expect(heads(d)).not.toContain('The years ahead, carried from the latest audited year until changed');
    for (const x of [cmaDoc(s, preview(s), '2026-10-11', true) as Doc, cmaDoc(s, preview(s), '2026-10-11', { losses: [] as never[] }) as Doc]) {
      expect(heads(x)).not.toContain('The years ahead, carried from the latest audited year until changed');
      expect(docText(x)).not.toMatch(/Tax and drawings: Tax the same share|A year's loss: Set off/);
    }
  });
  it('writes a workbook of the same sheets, every figure a number and no formula but the checks (D-DOC-40)', async () => {
    const bytes = xlsxOf(d, new Date(2026, 9, 11));
    expect((await workbook(bytes)).map((x) => x.sheet)).toEqual(['Cover', 'CMA at a glance', 'Form I', 'Forms II and III', 'Forms IV to VI', 'Ratios', 'Documents to submit']);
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
 * D-POL-95: the ₹5 crore ceiling is on the working-capital limit. Case K (tests/cma-officer.test.ts, worked by hand there) at
 * five times its size: sales ₹26 crore, need 26 × 25% = ₹6.5 crore, margin 26 × 5% = ₹1.3 crore, net working capital 5 × 23.8 L =
 * ₹1.19 crore under it, so a limit of 6.5 − 1.3 = ₹5.2 crore, above the ceiling: the flag is on each copy, PDF, Excel and Word, in
 * the "Key observations" box the engine’s flags fill. At four times it is ₹4.16 crore and no copy carries it.
 */
describe('CMA document, case K at five times: the ₹5 crore ceiling on every copy', () => {
  const at = (k: number) => {
    const o = caseState(2026), up = (v: string | undefined) => (v && parseAmount(v) !== undefined ? inr(parseAmount(v)! * k) : v ?? '');
    return { ...o, existingLimit: up(o.existingLimit), figures: Object.fromEntries(Object.entries(o.figures).map(([y, f]) => [y, Object.fromEntries(Object.entries(f as Record<string, string>).map(([h, v]) => [h, up(v)]))])) } as typeof o;
  };
  const s = at(5), p = preview(s), d = cmaDoc(s, p, '2026-11-27') as Doc;
  const flag = 'The turnover method gives a working-capital limit of ₹5,20,00,000, above its ₹5 crore ceiling, so lenders work the limit out by the working-capital gap (the second method)';
  const squash = (t: string) => t.replace(/\s+/g, ' ');
  it('the page and the document carry the flag and the limit it is on', () => {
    expect(p.view?.limits[0].n).toBe(52000000);
    expect(p.view?.aboveLimit).toBe('₹5,20,00,000');
    expect(p.view?.flags).toContain(flag);
    expect(preview(at(4)).view?.aboveLimit).toBeUndefined();
  });
  it('on the PDF, the Excel copy and the Word copy', async () => {
    const made = new Date(2026, 10, 27);
    expect(squash((await pdfPages(pdfOf(d, made))).join(' '))).toContain(squash(flag));
    expect(JSON.stringify(await workbook(xlsxOf(d, made)))).toContain(flag);
    expect(squash((await docxLines(docxOf(d, made))).lines.join(' '))).toContain(squash(flag));
  });
});
