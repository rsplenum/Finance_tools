// /cma/excel/ (row B1-1, Archetype 3, D-BIZ-80): the showcase passes its contract, each formula the page shows holds on
// the engine's own figures (the second computation, done here, never by the page), the limit is the one worked by hand
// for case K in tests/cma.test.ts, and the workbook to download reads back with its sheets, its figures and no formula but the checks (D-DOC-40).
import { describe, it, expect } from 'vitest';
import { cmaExcel } from '../site/src/guide/cma-excel';
import { formatProblems } from '../site/src/guide/format-showcase';
import { xlsxOf } from '../site/src/doc/xlsx';
import { formulaParts, workbook } from '../scripts/read-doc.mjs';

const c = cmaExcel(2026, '2026-12-20');

describe('/cma/excel/: case K, Kiran Steel Furniture', () => {
  it('passes the format showcase contract, with the six forms and the ratios', () => {
    expect(formatProblems(c.showcase)).toEqual([]);
    expect(c.showcase.preview.map((t) => t.tab)).toEqual(['Form I', 'Form II', 'Form III', 'Form IV', 'Form V', 'Form V, second method', 'Form VI', 'Ratios']);
    expect(c.years).toEqual(['2023-24 (audited)', '2024-25 (audited)', '2025-26 (audited)', '2026-27 (estimate)', '2027-28 (projection)']);
  });

  it('each formula on the page holds on the figures it shows', () => {
    const all = c.formulas.flatMap((g) => g.items);
    expect(all.length).toBeGreaterThanOrEqual(12);
    for (const f of all) {
      const [a, b] = f.parts;
      expect(Number.isFinite(a) && Number.isFinite(b) && Number.isFinite(f.result), f.line).toBe(true);
      if (f.op === '−') expect(Math.abs(a - b - f.result), f.line).toBeLessThan(1);
      if (f.op === '+') expect(Math.abs(a + b - f.result), f.line).toBeLessThan(1);
      if (f.op === '÷') expect(Math.abs(a / b - f.result), f.line).toBeLessThan(0.005);
      if (f.op === 'days') expect(Math.abs((a / b) * 365 - f.result), f.line).toBeLessThan(0.5);
      if (f.op === 'pct') expect(Math.abs((a / 100) * b - f.result), f.line).toBeLessThan(1);
      if (f.op === 'lower') expect(Math.min(a, b), f.line).toBe(f.result);
    }
  });

  it('sets the limit as worked by hand: 25% of ₹5.20 crore less the 5% margin, ₹1.04 crore', () => {
    const p = c.picture;
    expect(p.fy).toBe('2027-28');
    expect(p.need).toBe(5_20_00_000 * 0.25);
    expect(p.margin).toBe(26_00_000);
    expect(p.nwc).toBe(23_80_000);
    expect(p.limit).toBe(1_04_00_000);
    expect(p.short).toBe(2_20_000);
    expect(p.limit + p.margin).toBe(p.need);
    expect(p.nwc + p.short).toBe(p.margin);
  });

  it('offers a workbook of the same sheets, the limit in it as a number, and no formula but the checks (D-DOC-40)', async () => {
    const bytes = xlsxOf(c.doc, new Date(2026, 11, 20));
    const book = await workbook(bytes);
    expect(book.map((x) => x.sheet)).toEqual(c.sheets);
    expect(c.sheets).toEqual(['Cover', 'CMA at a glance', 'Form I', 'Forms II and III', 'Forms IV to VI', 'Ratios', 'Documents to submit']);
    expect(book.flatMap((x) => x.data.flat()).includes(1_04_00_000)).toBe(true);
    expect(await formulaParts(bytes)).toEqual([]);
    expect(JSON.stringify(book)).toContain('Kiran Steel Furniture');
  });
});
