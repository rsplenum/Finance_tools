import { describe, expect, it } from 'vitest';
import type { Doc, Row } from '../site/src/doc/doc';
import { xlsxOf } from '../site/src/doc/xlsx';
import { cmaDoc, docStatus } from '../site/src/cma/document';
import { emptyState, exampleState, preview } from '../site/src/cma/model';
import { formulaParts, workbook } from '../scripts/read-doc.mjs';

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
    expect(list.items.length).toBe(8);
    expect(list.items[6]).toMatch(/^Tax and drawings: Tax the same share/);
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
    expect(row('available').values).toEqual(['35,20,000', '39,90,000', '45,20,000', '54,00,000']);
    expect(row('service').values).toEqual(['9,00,000', '8,50,000', '8,00,000', '9,00,000']);
    expect(row('DSCR (A ÷ B)').values).toEqual(['3.91', '4.69', '5.65', '6.00']);
    // Each subtotal is the lines above it: A from the three before it, B from the two between them.
    const n = t.rows.map((r) => r.n as number[]), [ai, bi] = [t.rows.indexOf(row('available')), t.rows.indexOf(row('service'))];
    for (let k = 0; k < 4; k++) {
      expect(n[0][k] + n[1][k] + n[2][k]).toBeCloseTo(n[ai][k], 4);
      expect(n[ai + 1][k] + n[ai + 2][k]).toBeCloseTo(n[bi][k], 4);
    }
  });
});
