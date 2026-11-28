/**
 * CMA4, step 5: an Excel copy of the audited statements, read on the phone into the same numbered lines as a PDF
 * (site/src/cma/xlsx-lines.ts), then read as the PDF is (engine/read.ts). The fictional statement K as a workbook
 * (tests/fixtures/statement-k-xlsx.ts) is read twice: by our reader, and by read-excel-file, a reader written by others;
 * every row must say the same. Then, pointed to as an honest reader would, it gives back case K's 2025-26 and 2024-25
 * (tests/cma.test.ts, worked by hand in statement-k.ts), every check tying, as the PDF does (tests/read.test.ts).
 */
import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { numbersOf, place, yearEndsOf, type Answer, type Column } from '../engine/read';
import { EXAMPLE } from '../site/src/cma/example';
import { kindOf, linesOfXlsx, unzip } from '../site/src/cma/xlsx-lines';
import { xlsxOf } from '../site/src/doc/xlsx';
import { POINTS_K, STATEMENT_K, TOTALS_K, statementK } from './fixtures/statement-k';
import { workbookK } from './fixtures/statement-k-xlsx';
import { workbook } from '../scripts/read-doc.mjs';

const L = 100000;
const bytes = await workbookK(), book = await linesOfXlsx(bytes), lines = book.lines;
// The site check uploads the same workbook and has its pretend Worker answer with these pointers.
writeFileSync(new URL('./fixtures/statement-k.xlsx', import.meta.url), bytes);

const find = (label: string) => { const l = lines.find((x) => x.text.startsWith(label)); if (!l) throw new Error(`no row ${label}`); return l; };
const point = (label: string, c: Column) => { const l = find(label), n = numbersOf(l.text).length; return { page: l.page, line: l.line, n: c === 'current' ? n - 1 : n }; };
const answer = (): Answer => ({
  yearsAt: { page: find('Particulars').page, line: find('Particulars').line },
  unitsAt: { page: find('All amounts').page, line: find('All amounts').line },
  placements: (['current', 'previous'] as Column[]).flatMap((column) => POINTS_K.map(([head, labels]) => ({ head, column, at: labels.map((l) => point(l, column)) }))),
  totals: (['current', 'previous'] as Column[]).flatMap((column) => TOTALS_K.map(([total, label]) => ({ total, column, at: point(label, column) }))),
});
writeFileSync(new URL('./fixtures/statement-k.xlsx.answer.json', import.meta.url), JSON.stringify(answer()) + '\n');

/** A cell as read-excel-file gives it, written as our reader writes it: a date as its day, a number to four places. */
const two = (n: number) => String(n).padStart(2, '0');
const said = (v: unknown) => v instanceof Date ? `${two(v.getUTCDate())}-${two(v.getUTCMonth() + 1)}-${v.getUTCFullYear()}`
  : typeof v === 'number' ? String(Number(v.toFixed(4))) : v === null || v === undefined ? '' : String(v).replace(/\s+/g, ' ').trim();

describe('a workbook into lines', () => {
  it('is known by its first bytes, as a PDF is', () => {
    expect(kindOf(bytes)).toBe('zip');
    expect(kindOf(statementK())).toBe('pdf');
    expect(kindOf(Uint8Array.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]))).toBe('office');
    expect(kindOf(new TextEncoder().encode('hello'))).toBeUndefined();
  });
  it('names each sheet, a sheet a page, in the workbook’s order', () => {
    expect(book.sheets).toEqual(STATEMENT_K.parts.map((p) => p.name));
    expect(new Set(lines.map((l) => l.page))).toEqual(new Set([1, 2, 3]));
  });
  it('says every row as read-excel-file reads it, cell by cell', async () => {
    const theirs: { sheet: string; data: unknown[][] }[] = await workbook(bytes); // read-excel-file
    expect(theirs.map((s) => s.sheet)).toEqual(book.sheets);
    theirs.forEach((s, i) => {
      const rows = s.data.map((r) => r.map(said).filter(Boolean).join(' ')).filter(Boolean);
      expect(lines.filter((l) => l.page === i + 1).map((l) => l.text)).toEqual(rows);
    });
  });
  it('writes the year ends as days, a formula as its stored result, a minus as a minus, inline words as words', () => {
    expect(find('Particulars').text).toBe('Particulars Note 31-03-2026 31-03-2025');
    expect(yearEndsOf(find('Particulars').text)).toEqual([2026, 2025]);
    expect(find('Total equity and liabilities').text).toBe('Total equity and liabilities 188.6 169.2');
    expect(find('Changes in inventories').text).toBe('Changes in inventories of finished goods -3 -2.5');
    expect(find('All amounts').text).toBe('All amounts in ₹ lakh unless stated otherwise');
    expect(find('Share capital')).toEqual({ page: 1, line: 6, text: 'Share capital 1 30 30' });
  });
  it('reads a stored workbook too (our own Excel copy), and an empty row holds no line', async () => {
    const own = await linesOfXlsx(xlsxOf(STATEMENT_K, new Date('2026-06-30T00:00:00Z')));
    expect(own.sheets).toEqual(book.sheets);
    expect(own.lines.some((l) => l.text.startsWith('Trade receivables'))).toBe(true);
    expect(own.lines.every((l) => l.text.trim() !== '')).toBe(true);
  });
  it('refuses what is not a workbook', async () => {
    await expect(linesOfXlsx(new TextEncoder().encode('not a zip at all, just words'))).rejects.toThrow();
    expect(() => unzip(new Uint8Array(10))).toThrow();
  });
});

describe('statement K read from Excel into the CMA heads', () => {
  const r = place(lines, answer(), 2026, undefined, (a) => `sheet “${book.sheets[a.page - 1]}”, row ${a.line}`);
  it('gives back case K for 2025-26 and 2024-25, every head, in lakh, as the PDF does', () => {
    expect(r.notes).toEqual([]);
    expect(r.unit).toEqual({ mult: L, word: 'lakh', from: 'statement' });
    expect(r.years.map((y) => [y.year, y.fy, y.column])).toEqual([['a3', '2025-26', 'current'], ['a2', '2024-25', 'previous']]);
    expect(r.figures).toHaveLength(50);
    for (const f of r.figures) expect([f.head, f.year, f.value]).toEqual([f.head, f.year, Math.round(EXAMPLE.rows[f.head][f.year === 'a3' ? 2 : 1] * L)]);
    const materials = r.figures.find((f) => f.head === 'materials' && f.year === 'a3')!;
    expect(materials.at.map((a) => [a.page, a.line, a.raw])).toEqual([[2, 7, '256'], [2, 8, '-3']]); // 256 − 3 = 253 L
  });
  it('ties every check against the totals the workbook holds', () => {
    for (const y of r.years) expect(y.checks.map((c) => [c.id, c.state])).toEqual(y.checks.map((c) => [c.id, 'ties']));
  });
  it('names a place by its sheet and row when a pointer lands on no figure', () => {
    const a = answer();
    a.placements[0] = { ...a.placements[0], at: [{ page: 1, line: 1, n: 9 }] };
    const said = place(lines, a, 2026, undefined, (p) => `sheet “${book.sheets[p.page - 1]}”, row ${p.line}`).notes;
    expect(said.some((n) => n.includes('sheet “Balance sheet”, row 1'))).toBe(true);
  });
});
