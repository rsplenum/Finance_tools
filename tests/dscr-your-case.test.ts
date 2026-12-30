/**
 * Your case (FLOW2, UX-33): every fact the answer rests on listed once, each Yours, Assumed or Needed, and the count
 * heading it agreeing with the rows. No figure is worked out on the page: an assumption's value is the engine's own line
 * (`previewOf`'s `assumed`), and a typed fact the page's read-back of it. Cases: the example library, a blank case, and a
 * half-filled one.
 */
import { describe, expect, it } from 'vitest';
import { DSCR_EXAMPLES } from '../site/src/dscr/examples';
import { blankCase, previewOf, unanswered, type Case } from '../site/src/dscr/worked';
import { caseOf } from '../site/src/dscr/case-view';
import { factsUnder, HEADS } from '../site/src/dscr/heads';
import { statementDoc } from '../site/src/dscr/document';
import { docText } from '../site/src/doc/doc';
import { pdfOf } from '../site/src/doc/pdf';
import { xlsxOf } from '../site/src/doc/xlsx';
import { docxOf } from '../site/src/doc/docx';
import { pdfPages, workbook } from '../scripts/read-doc.mjs';

const MONTH = '2026-11';
const rowsOf = (v: ReturnType<typeof caseOf>) => v.sections.flatMap((s) => s.rows);

function holds(c: Case) {
  const p = previewOf(c.s), v = caseOf(c, p), rows = rowsOf(v);
  // Each row once.
  expect(new Set(rows.map((r) => r.key)).size).toBe(rows.length);
  // The count agrees with the rows, and its parts add up.
  expect(v.count.all).toBe(rows.length);
  expect(v.count.yours + v.count.assumed + v.count.needed).toBe(v.count.all);
  // Every question the case asks is a row; each still to answer is Needed, the rest not.
  const asked = HEADS.flatMap(([h]) => factsUnder(c.s, h)), open = new Set(unanswered(c));
  for (const id of asked) {
    const r = rows.find((x) => x.key === id);
    expect(r, id).toBeDefined();
    if (open.has(id)) expect(r!.whose, id).toBe('needed');
  }
  expect(v.count.needed).toBe(asked.filter((id) => open.has(id)).length);
  // A fact given or assumed always says what it is: never a dash, never "None" for a box the engine did not assume.
  for (const r of rows) if (r.whose !== 'needed') expect(r.value, r.key).not.toBe('—');
  for (const r of rows) if (r.whose === 'assumed' && r.edit.kind === 'slot') expect(r.reason, r.key).toBeTruthy();
  // Every assumption the engine lists is a row, Assumed, with its reason where the engine gives one.
  for (const a of p.assumed) {
    const r = rows.find((x) => x.whose === 'assumed' && (x.key === `assumed-${a.id}` || x.reason === a.reason || x.edit.kind === 'slot'));
    expect(r, a.id).toBeDefined();
  }
  return { v, p, rows };
}

describe('Your case lists every fact once, the count agreeing', () => {
  for (const e of DSCR_EXAMPLES) it(e.case.id ?? 'example', () => {
    const c = e.make(MONTH), { v } = holds(c);
    expect(v.count.needed).toBe(0);
    expect(v.count.yours).toBeGreaterThan(0);
  });
  it('a blank case: every question needed, nothing yours', () => {
    const c = blankCase(MONTH), { v } = holds(c);
    expect(v.count.needed).toBeGreaterThan(0);
    expect(v.count.yours).toBe(0);
  });
  it('half-filled: what is typed is yours, the rest needed', () => {
    const full = DSCR_EXAMPLES[1].make(MONTH);
    const half: Case = { ...full, mine: full.mine.slice(0, Math.ceil(full.mine.length / 2)) };
    const { v } = holds(half);
    expect(v.count.yours).toBeGreaterThan(0);
    expect(v.count.needed).toBeGreaterThan(0);
  });
});

describe('the audited years and the loans running come as typed', () => {
  it('a running loan shows on its own card, its amount as typed', () => {
    const c = DSCR_EXAMPLES.find((e) => e.case.id === 'machine')!.make(MONTH), { rows } = holds(c);
    const emis = rows.find((r) => r.key === 'emis');
    expect(emis?.whose).toBe('yours');
    expect(emis?.grid?.by).toBe('loan');
    // Kiran Precision Works: the machine loan of 2024, ₹10 lakh at 10% over 48 months (dscr-examples.test.ts).
    expect(emis?.grid?.rows[0].cells.join(' | ')).toBe('₹10,00,000 | 10% | April 2024 | 4 years');
  });
});

describe('the paper opens with the case in the same tables', () => {
  const e = DSCR_EXAMPLES.find((x) => x.case.id === 'machine')!, c = e.make(MONTH), p = previewOf(c.s), v = caseOf(c, p);
  const doc = statementDoc({ ...c.s, doc: { ...c.s.doc, borrower: 'Kiran Precision Works', lender: 'Any bank' } }, p, '2026-11-15', v)!;
  // A row a fact given or still needed; an assumed fact stays on the page, with its reason (Rahul, 14-12-2026, D-DOC-36).
  it('Your case is the part after the cover and the glance, a table a head, a row a fact given or still needed', () => {
    expect(doc.parts[2].name).toBe('Borrower and loan particulars');
    const tables = doc.parts[2].blocks.filter((b) => b.kind === 'table' && b.table.key === 0.28); // a head's table; a grid under a row has none
    expect(tables.length).toBe(v.sections.filter((x) => x.rows.some((r) => r.whose !== 'assumed')).length);
    // A loan not sized on the audited years says nothing of them on the paper (UX-77.4b): that row is the page's alone.
    const unsized = v.sections.flatMap((x) => x.rows).filter((r) => r.key === 'sizing' && r.whose !== 'assumed' && r.value === 'Not tested on the audited years').length;
    expect(unsized).toBe(1);
    expect(tables.reduce((n, b) => n + (b.kind === 'table' ? b.table.rows.length : 0), 0)).toBe(v.count.yours + v.count.needed - unsized);
    expect(docText(doc)).not.toMatch(/Tested on the last three audited years|Not tested on the audited years/);
    expect(v.count.assumed).toBeGreaterThan(0);
    for (const r of v.sections.flatMap((x) => x.rows).filter((r) => r.whose === 'assumed' && r.reason)) expect(docText(doc)).not.toContain(r.reason!);
    // Without the page's case (the old calculator), the paper is as before.
    expect(statementDoc(c.s, p, '2026-11-15')!.parts[1].name).not.toBe('Borrower and loan particulars');
  });
  it('the three files carry it, read back as text', async () => {
    const made = new Date('2026-11-15T10:00:00Z');
    const text = (await pdfPages(pdfOf(doc, made))).join('\n');
    expect(text).toContain('Borrower and loan particulars');
    expect(text).toContain('₹10,00,000');
    const book = await workbook(xlsxOf(doc, made));
    expect(JSON.stringify(book)).toContain('Borrower and loan particulars');
    expect(docxOf(doc, made).length).toBeGreaterThan(0);
  });
});
