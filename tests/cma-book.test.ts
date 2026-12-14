/**
 * CMA4a: an accountant's own CMA workbook read into the CMA's heads, the estimate and the projection with the audited years,
 * with no AI. Case K (site/src/cma/example.ts, fictional, worked by hand in tests/cma.test.ts) as an accountant lays it out
 * on the RBI's forms (tests/fixtures/cma-k-book.ts: Forms I to VI, serials in their own column, parts on lines of their
 * own) gives back every one of its 25 heads for all five years; each figure is worked a second time in whole paise from
 * the cells it cites, and once more from the fixture's own splits. Then the blank Arthaganit workbook, downloaded, filled
 * with case K in Excel's place and read back through the file reader.
 */
import { describe, expect, it } from 'vitest';
import { readSheets, type Sheet } from '../engine/read-sheet';
import { numbersOf } from '../engine/read';
import { HEADS, YEARS, type HeadId, type YearId } from '../engine/cma';
import { EXAMPLE } from '../site/src/cma/example';
import { TEMPLATE_FORMS, templateDoc, templateYears } from '../site/src/cma/template';
import { xlsxOf } from '../site/src/doc/xlsx';
import { bookOf } from '../site/src/doc/xlsx-read';
import { CMA_K_BOOK, K_PARTS, sheetsOf } from './fixtures/cma-k-book';
import { workbook as readBack } from '../scripts/read-doc.mjs';

const L = 100000;
const MADE = new Date('2026-06-30T00:00:00Z');
const IDS = YEARS.map((y) => y.id as YearId);
/** Case K's figure in whole paise, from its lakh as typed (300, 11.2): the first computation's answer. */
const kPaise = (h: string, i: number) => BigInt(Math.round(EXAMPLE.rows[h][i] * 10)) * BigInt(L) * 10n;
/** A figure worked again from the cells it cites, in whole paise: each cell's printed digits × its units, added as integers, less taken away; a dash is nil. */
const paise = (at: { raw: string; mult?: number; less?: true }[]) => at.reduce((s, a) => {
  if (/^\s*-\s*$/.test(a.raw)) return s;
  const n = numbersOf(a.raw)[0];
  return s + (n.negative ? -1n : 1n) * (a.less ? -1n : 1n) * BigInt(n.digits) * BigInt(a.mult!) * 100n / 10n ** BigInt(n.frac);
}, 0n);
const cellOf = (sheets: Sheet[], sheet: string, cell: string) => {
  const m = /^([A-Z]+)(\d+)$/.exec(cell)!, c = m[1].charCodeAt(0) - 65, r = Number(m[2]) - 1;
  return sheets.find((s) => s.name === sheet)!.cells.find((x) => x.r === r && x.c === c)?.v;
};

describe('an accountant’s CMA workbook, on the RBI’s forms (case K)', () => {
  const sheets = sheetsOf(CMA_K_BOOK);
  const r = readSheets(sheets, { startYear: 2026, ahead: true });

  it('gives every head of case K for all five years, each worked again in paise from the cells it cites', () => {
    for (const h of HEADS) IDS.forEach((y, i) => {
      const f = r.figures.find((x) => x.year === y && x.head === h.id);
      expect(f, `${h.id} ${y}`).toBeDefined();
      expect(BigInt(Math.round(f!.value * 100)), `${h.id} ${y}`).toBe(kPaise(h.id, i));
      expect(paise(f!.at), `${h.id} ${y} from its cells`).toBe(kPaise(h.id, i));
      // Each cited cell holds the figure quoted for it, on the sheet and cell named.
      for (const a of f!.at) expect(String(cellOf(sheets, a.sheet!, a.cell!)), `${h.id} ${y} ${a.cell}`).toBe(a.raw);
    });
    expect(r.figures).toHaveLength(HEADS.length * IDS.length);
  });

  it('adds the parts printed on lines of their own, and takes out what the form deducts', () => {
    // The raw materials of 2023-24: imported and indigenous, with the stocks in process and of finished goods each grown by 1.
    const m = r.figures.find((f) => f.year === 'a1' && f.head === 'materials')!;
    expect(m.at.map((a) => [a.label, a.raw, !!a.less])).toEqual([
      ['(a) Imported', '15', false], ['(b) Indigenous', '182', false],
      ['(viii) Add: Opening stocks-in-process', '4', false], ['(ix) Deduct: Closing stocks-in-process', '5', true],
      ['(xi) Add: Opening stock of finished goods', '7', false], ['(xii) Deduct: Closing stock of finished goods', '8', true],
    ]);
    // By hand: 15 + 182 + 4 − 5 + 7 − 8 = 195, case K's materials; 182 is 195 + 2 − 15.
    expect(15 + 182 + 4 - 5 + 7 - 8).toBe(EXAMPLE.rows.materials[0]);
    expect(EXAMPLE.rows.materials[0] + (K_PARTS.sip - K_PARTS.sipOpen[0]) + (K_PARTS.fg - K_PARTS.fgOpen[0]) - K_PARTS.imported[0]).toBe(182);
    // "of which salaries" is the employees' head and comes out of the selling expenses it is printed within: 35 − 20 = 15.
    const sga = r.figures.find((f) => f.year === 'a1' && f.head === 'sga')!;
    expect(sga.at.map((a) => [a.label, a.raw, !!a.less])).toEqual([['Selling, general and administrative expenses', '35', false], ['(a) of which salaries and staff costs', '20', true]]);
    // The term loan: its instalments due within a year (6) and the rest (24) make the loan (30); the instalments are the 12 months' head.
    expect(r.figures.find((f) => f.year === 'a1' && f.head === 'termLoans')!.at.map((a) => a.raw).filter((x) => x !== '-').sort()).toEqual(['24', '6']);
    expect(r.figures.find((f) => f.year === 'a1' && f.head === 'tlDue12')!.at.map((a) => a.raw)).toEqual(['6']);
  });

  it('ties every check, all five years', () => {
    expect(r.years.map((y) => y.year)).toEqual([...IDS].reverse());
    for (const y of r.years) {
      expect(y.checks.map((c) => [c.id, c.state]), y.year).toEqual([['liabilities', 'ties'], ['assets', 'ties'], ['profit', 'ties'], ['balance', 'ties']]);
      expect(y.ties, y.year).toBe(true);
    }
  });

  it('leaves the forms worked from the others unread, and says so', () => {
    for (const f of ['Form I', 'Form IV', 'Form V', 'Form VI'])
      expect(r.notes).toContain(`Sheet ‘${f}’ is not read: the CMA works it out from the operating statement and the balance sheet.`);
    expect(r.sheets.filter((s) => s.used).map((s) => s.name)).toEqual(['Form II', 'Form III']);
    expect(r.sheets.some((s) => s.waits)).toBe(false);
  });

  it('lists the revaluation reserve to place by hand, and nothing else', () => {
    expect(r.unplaced.map((u) => u.label)).toEqual(['Revaluation reserve']);
    expect(r.unplaced[0].say).toMatch(/revaluation reserve/);
  });

  it('finds the year of the CMA from the years the workbook calls audited', () => {
    const own = readSheets(sheets, { ahead: true });
    expect(own.figures).toEqual(r.figures);
  });

  it('says when the workbook calls a year otherwise than this CMA does', () => {
    const later = readSheets(sheets, { startYear: 2027, ahead: true });
    expect(later.notes).toContain('The workbook calls the year ended March 2027 estimated, but this CMA takes it as an audited year (2026-27): check the year the CMA is for.');
    expect(later.notes).toContain('The workbook calls the year ended March 2028 projected, but this CMA takes it as the estimate (2027-28): check the year the CMA is for.');
    expect(later.notes.some((n) => /^The year ended March 2024 is not among the years of this CMA/.test(n))).toBe(true);
  });

  it('reads the audited years alone where the estimate and the projection are not asked for (the projections’ read)', () => {
    const past = readSheets(sheets, { startYear: 2026 });
    expect([...new Set(past.figures.map((f) => f.year))].sort()).toEqual(['a1', 'a2', 'a3']);
    for (const f of past.figures) expect(f).toEqual(r.figures.find((x) => x.year === f.year && x.head === f.head));
    expect(past.notes.some((n) => /^The years ended March 2027, March 2028 are not among the audited years here \(2023-24, 2024-25, 2025-26\)/.test(n))).toBe(true);
  });
});

describe('the blank Arthaganit CMA workbook', () => {
  const bytes = xlsxOf(templateDoc(2026), MADE);
  const R = EXAMPLE.rows, sum = (hs: string[], i: number) => hs.reduce((s, h) => s + Math.round(R[h][i] * 10), 0) / 10;
  // The totals as the accountant's own working gives them, added here apart from the engine (in tenths of a lakh).
  const pbt = (i: number) => sum(['sales', 'otherIncome'], i) - sum(['materials', 'otherDirect', 'employees', 'sga', 'depreciation', 'wcInterest', 'tlInterest'], i);
  const by: Record<string, (i: number) => number> = {
    'Profit before tax': (i) => Math.round(pbt(i) * 10) / 10,
    'Net profit': (i) => Math.round((pbt(i) - R.tax[i]) * 10) / 10,
    'Instalments of term loans due within one year': (i) => R.tlDue12[i],
    'Term loans (excluding instalments due within one year)': (i) => Math.round((R.termLoans[i] - R.tlDue12[i]) * 10) / 10,
    'Total liabilities': (i) => sum(['capital', 'reserves', 'promoterLoans', 'termLoans', 'bankWc', 'creditors', 'otherCl'], i),
    'Total assets': (i) => sum(['netBlock', 'nonCurrent', 'stock', 'debtors', 'cash', 'otherCa'], i),
  };
  for (const f of TEMPLATE_FORMS) for (const g of f.groups) for (const l of g.lines) by[l.label] ??= (i) => R[l.head!][i];

  it('holds the two forms, the five year ends with their words, and no figure or formula', async () => {
    // Read back by read-excel-file, a reader written by others.
    const back = await readBack(bytes) as { sheet: string; data: unknown[][] }[];
    expect(back.map((s) => s.sheet)).toEqual(['How to fill', 'Form II', 'Form III']);
    const rows = back[1].data.map((row) => row.filter((v) => v !== null && v !== '').map(String).join('|'));
    expect(rows).toContain(['Particulars', '31-03-2024', '31-03-2025', '31-03-2026', '31-03-2027', '31-03-2028'].join('|'));
    expect(rows).toContain('Audited|Audited|Audited|Estimated|Projected');
    expect(rows).toContain('Net sales');
    for (const s of back) for (const row of s.data) for (const v of row) expect(typeof v === 'number', `${s.sheet}: ${String(v)}`).toBe(false);
    // The workbook is stored, not deflated: no cell anywhere holds a formula.
    expect(new TextDecoder('latin1').decode(bytes)).not.toMatch(/<f[ >]/);
  });

  it('filled with case K and read back, gives every head for all five years, every check tied', async () => {
    const book = await bookOf('cma.xlsx', bytes);
    for (const sh of book.sheets) {
      const labels = sh.cells.filter((c) => c.c === 0 && typeof c.v === 'string' && by[c.v as string]);
      for (const c of labels) for (let i = 0; i < 5; i++) sh.cells.push({ r: c.r, c: i + 1, v: by[c.v as string](i) });
    }
    const r = readSheets(book.sheets, { startYear: 2026, ahead: true });
    for (const h of HEADS) IDS.forEach((y, i) => {
      const f = r.figures.find((x) => x.year === y && x.head === h.id);
      expect(f, `${h.id} ${y}`).toBeDefined();
      expect(BigInt(Math.round(f!.value * 100)), `${h.id} ${y}`).toBe(kPaise(h.id, i));
      expect(paise(f!.at), `${h.id} ${y} from its cells`).toBe(kPaise(h.id, i));
    });
    expect(r.unplaced).toEqual([]);
    for (const y of r.years) expect(y.checks.map((c) => c.state), y.year).toEqual(['ties', 'ties', 'ties', 'ties']);
    expect(r.sheets.find((s) => s.name === 'Form II')!.mult).toBe(L);
  });

  it('follows the year the CMA is for', () => {
    expect(templateYears(2027).map((y) => `${y.end} ${y.word}`)).toEqual(['31-03-2025 Audited', '31-03-2026 Audited', '31-03-2027 Audited', '31-03-2028 Estimated', '31-03-2029 Projected']);
  });
});

// The fresh review of #585: two ways the forms' reading reached ordinary statements or the wrong head.
describe('the forms read only where they belong (review of #585)', () => {
  const v = (x: number) => [x, x, x, x, x];
  const form = (rows: (string | number | null)[][]) => sheetsOf([{ name: 'Form II', rows: [['(Rs. in lakh)'],
    [null, 'Particulars', '31-03-2024', '31-03-2025', '31-03-2026', '31-03-2027', '31-03-2028'],
    [null, '', 'Audited', 'Audited', 'Audited', 'Estimated', 'Projected'], ...rows] }]);
  const a3 = (r: ReturnType<typeof readSheets>, h: string) => r.figures.find((f) => f.year === 'a3' && f.head === h)?.value;

  it('"of which salaries" comes out of selling and administration only when printed under it', () => {
    const under = readSheets(form([['(iv)', 'Direct labour', ...v(10)], ['(a)', 'of which salaries', ...v(3)], ['6', 'Selling, general and administrative expenses', ...v(9)]]), { startYear: 2026, ahead: true });
    expect(a3(under, 'otherDirect')).toBe(10 * L);
    expect(a3(under, 'sga')).toBe(9 * L);
    expect(a3(under, 'employees')).toBeUndefined();
    expect(under.unplaced.map((u) => u.label)).toContain('(a) of which salaries');
    const alone = readSheets(form([['(a)', 'of which salaries', ...v(3)]]), { startYear: 2026, ahead: true });
    expect(alone.figures.some((f) => f.head === 'sga')).toBe(false);
    const right = readSheets(form([['6', 'Selling, general and administrative expenses', ...v(9)], ['(a)', 'of which salaries', ...v(3)]]), { startYear: 2026, ahead: true });
    expect([a3(right, 'sga'), a3(right, 'employees')]).toEqual([6 * L, 3 * L]);
  });

  it('a "Ratios" note on an ordinary notes sheet is read as a note, not a part to skip', () => {
    const h: (string | number | null)[] = ['Particulars', 'Note', '31 March 2026', '31 March 2025'];
    const book = sheetsOf([
      { name: 'Balance sheet', rows: [['Balance sheet as at 31 March 2026'], ['(Rs. in lakh)'], h, ['Equity and liabilities'], ['Share capital', 1, 10, 10], ['Long-term borrowings', 2, 20, 20], ['Trade payables', '', 5, 5], ['Total', '', 35, 35], ['Assets'], ['Property, plant and equipment', '', 25, 25], ['Cash and cash equivalents', '', 10, 10], ['Total', '', 35, 35]] },
      { name: 'Notes', rows: [['Notes to accounts'], ['(Rs. in lakh)'], h, ['1 Share capital'], ['Equity shares', '', 10, 10], ['Total', '', 10, 10], ['Ratios'], ['Current ratio', '', 2, 2], ['2 Long-term borrowings'], ['Term loan from bank', '', 15, 15], ['Loan from directors', '', 5, 5], ['Total', '', 20, 20]] },
    ]);
    const r = readSheets(book, { startYear: 2026 });
    expect([a3(r, 'termLoans'), a3(r, 'promoterLoans')]).toEqual([15 * L, 5 * L]);
  });
});
