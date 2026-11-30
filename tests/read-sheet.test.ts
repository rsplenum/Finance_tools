/**
 * SUBS5 (D-BIZ-39 point 8, "Excel first"): the borrower's own workbook read into the CMA heads with no AI. Statement K
 * (tests/fixtures/statement-k.ts, worked by hand there) as our Excel copy writes it gives back case K's 2025-26 and
 * 2024-25, as the PDF read does (tests/read.test.ts); each figure is worked a second time in whole paise from the cells it
 * cites. Case T, a fictional trader's books laid out as Tally prints them (in rupees, parts in an inner column, liabilities
 * beside assets), is written by JSZip, a library by others, and worked by hand below. Then the extremes of the walk:
 * crores beside thousands, a loss year, totals that do not tie, a sheet with no recognisable head, a large file.
 */
import { writeFileSync } from 'node:fs';
import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';
import { normLabel, readSheets, type Sheet } from '../engine/read-sheet';
import { numbersOf } from '../engine/read';
import { EXAMPLE } from '../site/src/cma/example';
import { xlsxOf } from '../site/src/doc/xlsx';
import { bookOf } from '../site/src/doc/xlsx-read';
import { STATEMENT_K } from './fixtures/statement-k';
import { workbook as readBack } from '../scripts/read-doc.mjs';

const L = 100000;
const MADE = new Date('2026-06-30T00:00:00Z');
/** A figure worked again from the cells it cites, in whole paise: each cell's printed digits × its units, added as integers, less taken away. */
const paise = (at: { raw: string; mult?: number; less?: true }[]) => at.reduce((s, a) => {
  const n = numbersOf(a.raw)[0];
  return s + (n.negative ? -1n : 1n) * (a.less ? -1n : 1n) * BigInt(n.digits) * BigInt(a.mult!) * 100n / 10n ** BigInt(n.frac);
}, 0n);

// ---- A workbook written by JSZip: shared strings, numbers styled #,##0.00 or 0.000, merged ranges, deflated ----
type Value = string | number | null;
interface Spec { name: string; rows: Value[][]; merges?: string[]; style?: number }
const col = (c: number): string => (c < 26 ? String.fromCharCode(65 + c) : col(Math.floor(c / 26) - 1) + col(c % 26));
const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
async function workbook(specs: Spec[], store = false): Promise<Uint8Array> {
  const z = new JSZip(), strings: string[] = [], index = new Map<string, number>();
  const s = (t: string) => { let i = index.get(t); if (i === undefined) { i = strings.push(t) - 1; index.set(t, i); } return i; };
  const ns = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
  specs.forEach((sp, k) => {
    const rows = sp.rows.map((row, r) => `<row r="${r + 1}">${row.map((v, c) => v === null || v === '' ? ''
      : typeof v === 'number' ? `<c r="${col(c)}${r + 1}" s="${sp.style ?? 1}"><v>${v}</v></c>`
      : `<c r="${col(c)}${r + 1}" t="s"><v>${s(v)}</v></c>`).join('')}</row>`).join('');
    z.file(`xl/worksheets/sheet${k + 1}.xml`, `<?xml version="1.0" encoding="UTF-8"?><worksheet ${ns}><sheetData>${rows}</sheetData>`
      + (sp.merges?.length ? `<mergeCells count="${sp.merges.length}">${sp.merges.map((m) => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>` : '') + '</worksheet>');
  });
  z.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
    + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'
    + '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
    + specs.map((_, k) => `<Override PartName="/xl/worksheets/sheet${k + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')
    + '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'
    + '<Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/></Types>');
  z.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
  z.file('xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8"?><workbook ${ns}><sheets>${specs.map((sp, k) => `<sheet name="${esc(sp.name)}" sheetId="${k + 1}" r:id="rId${k + 1}"/>`).join('')}</sheets></workbook>`);
  z.file('xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
    + specs.map((_, k) => `<Relationship Id="rId${k + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${k + 1}.xml"/>`).join('')
    + `<Relationship Id="rId${specs.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>`
    + `<Relationship Id="rId${specs.length + 2}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/></Relationships>`);
  z.file('xl/styles.xml', `<?xml version="1.0" encoding="UTF-8"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">`
    + '<numFmts count="2"><numFmt numFmtId="164" formatCode="#,##0.00"/><numFmt numFmtId="165" formatCode="0.000"/></numFmts>'
    + '<fonts count="1"><font><sz val="11"/></font></fonts><fills count="1"><fill><patternFill patternType="none"/></fill></fills><borders count="1"><border/></borders>'
    + '<cellXfs count="4"><xf numFmtId="0"/><xf numFmtId="164" applyNumberFormat="1"/><xf numFmtId="165" applyNumberFormat="1"/><xf numFmtId="14" applyNumberFormat="1"/></cellXfs></styleSheet>');
  z.file('xl/sharedStrings.xml', `<?xml version="1.0" encoding="UTF-8"?><sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="${strings.length}" uniqueCount="${strings.length}">${strings.map((t) => `<si><t xml:space="preserve">${esc(t)}</t></si>`).join('')}</sst>`);
  z.forEach((_, f) => { f.date = MADE; }); // the same bytes on every run, so the fixtures kept below do not churn
  return z.generateAsync({ type: 'uint8array', compression: store ? 'STORE' : 'DEFLATE' });
}

/** Statement K's three parts as sheets of numbers (not text), each part scaled from lakh by `scale` and headed by `unit`. */
type Part = 'Balance sheet' | 'Profit and loss' | 'Notes';
function kSpecs(scale: Partial<Record<Part, number>> = {}, unit: Partial<Record<Part, string>> = { 'Balance sheet': 'All amounts in ₹ lakh unless stated otherwise', 'Profit and loss': '(₹ in lakh)', Notes: '(₹ in lakh)' }, edit?: (part: Part, label: string, v: number[]) => number[]): Spec[] {
  return STATEMENT_K.parts.map((p) => {
    const part = p.name as Part, rows: Value[][] = [];
    for (const b of p.blocks) {
      if (b.kind === 'title') rows.push([b.text], []);
      if (b.kind === 'table') {
        if (unit[part]) rows.push([unit[part]!]);
        rows.push(b.table.columns.map((c) => c.label));
        for (const r of b.table.rows) {
          const [label, note, ...figs] = r.cells.map((c) => ('text' in c ? c.text : ''));
          let v = figs.map((t) => (t ? numbersOf(t)[0] : undefined)).map((n) => (n ? (n.negative ? -1 : 1) * Number(n.digits) / 10 ** n.frac : NaN));
          if (edit && v.every((x) => !Number.isNaN(x))) v = edit(part, label, v);
          rows.push([label, note ? Number(note) : null, ...v.map((x) => (Number.isNaN(x) ? null : round(x * (scale[part] ?? 1))))]);
        }
      }
    }
    return { name: part, rows, style: (scale[part] ?? 1) < 1 ? 2 : 1 };
  });
}
const round = (x: number) => Number(x.toFixed(6));
/** The workbooks the site check and the walk upload (tests/fixtures/sheet-*.xlsx), kept as read here; a large one only when SHEET_WALK names a folder. */
const keep = (name: string, bytes: Uint8Array) => { writeFileSync(new URL(`./fixtures/${name}`, import.meta.url), bytes); return bytes; };

describe('statement K, as our Excel copy writes it', () => {
  it('gives back case K for 2025-26 and 2024-25, every head, each figure from its sheet and cell', async () => {
    const book = await bookOf('statement-k.xlsx', xlsxOf(STATEMENT_K, MADE));
    expect(book.sheets.map((s) => s.name)).toEqual(['Balance sheet', 'Profit and loss', 'Notes']);
    // Statement K says its units once, on the balance sheet: the other two sheets are asked, never taken from it (D-UX-406).
    const asked = readSheets(book.sheets);
    expect(asked.sheets.map((s) => [s.name, s.word, s.from, s.waits])).toEqual([['Balance sheet', 'lakh', 'sheet', undefined], ['Profit and loss', undefined, undefined, true], ['Notes', undefined, undefined, true]]);
    // A check waits while a sheet's units are asked: no head is offered as nil while a sheet could still give it.
    expect(asked.years[0].checks.find((c) => c.id === 'profit')).toMatchObject({ state: 'waits', waits: ["the units of sheet ‘Profit and loss’", "the units of sheet ‘Notes’"] });
    const r = readSheets(book.sheets, { units: { 'Profit and loss': L, Notes: L } });
    expect(r.notes).toEqual([]);
    expect(r.unplaced).toEqual([]);
    expect(r.unread).toEqual([]);
    expect(r.unit).toEqual({ mult: L, word: 'lakh', from: 'statement' });
    expect(r.sheets.map((s) => [s.name, s.word, s.from])).toEqual([['Balance sheet', 'lakh', 'sheet'], ['Profit and loss', 'lakh', 'chosen'], ['Notes', 'lakh', 'chosen']]);
    expect(r.years.map((y) => [y.year, y.fy])).toEqual([['a3', '2025-26'], ['a2', '2024-25']]);
    expect(r.figures).toHaveLength(50);
    for (const f of r.figures) {
      expect([f.head, f.year, f.value]).toEqual([f.head, f.year, Math.round(EXAMPLE.rows[f.head][f.year === 'a3' ? 2 : 1] * L)]);
      expect(paise(f.at)).toBe(BigInt(Math.round(f.value * 100))); // the second computation, from the cells cited
    }
    const where = (head: string) => r.figures.find((f) => f.head === head && f.year === 'a3')!.at.map((a) => `${a.sheet}!${a.cell} ${a.raw}`);
    expect(where('materials')).toEqual(['Profit and loss!C8 256.00', 'Profit and loss!C9 (3.00)']); // 256 − 3 = 253 L
    expect(where('termLoans')).toEqual(['Notes!C13 12.00', 'Notes!C17 6.00']); // note 3's term loan and note 4's current maturities: 18 L
    expect(where('tlDue12')).toEqual(['Notes!C17 6.00']);
    expect(where('wcInterest')).toEqual(['Notes!C19 7.00']); // note 5 stands in for finance costs 9.50: 7 + 2.5
    expect(where('drawings')).toEqual(['Notes!C10 18.00']); // the dividend, from inside note 2
    for (const y of r.years) {
      expect(y.ties).toBe(true);
      expect(y.checks.map((c) => [c.id, c.state, c.diff])).toEqual([['liabilities', 'ties', 0], ['assets', 'ties', 0], ['profit', 'ties', 0], ['balance', 'ties', 0]]);
    }
    expect(r.years[0].checks[0].printed).toBe(18860000); // 188.60 L
  });

  it('without the dividend and the current maturities, the two heads are left to ask beside the read', async () => {
    // The site check's Simple read (Orchestrator 24's MUST): 18 typed beside this statement, in lakh, is said back as ₹18.
    const drop = /^(Less: dividend paid|Current maturities of long-term debt)$/, doc = structuredClone(STATEMENT_K);
    for (const p of doc.parts ?? []) for (const b of p.blocks) if (b.kind === 'table') b.table.rows = b.table.rows.filter((row) => !drop.test('text' in row.cells[0] ? row.cells[0].text : ''));
    const r = readSheets((await bookOf('k.xlsx', keep('sheet-k-gaps.xlsx', xlsxOf(doc, MADE)))).sheets, { units: { 'Profit and loss': L, Notes: L } });
    expect(r.unit).toEqual({ mult: L, word: 'lakh', from: 'statement' });
    expect(r.figures.filter((f) => f.head === 'drawings' || f.head === 'tlDue12')).toEqual([]);
    expect(r.figures.find((f) => f.head === 'reserves' && f.year === 'a3')!.value).toBe(2360000); // 23.60 L, as in statement K
  });

  it('reads the same cells as read-excel-file, a reader by others', async () => {
    const bytes = xlsxOf(STATEMENT_K, MADE), ours = await bookOf('k.xlsx', bytes), theirs = await readBack(bytes);
    for (const [k, s] of ours.sheets.entries()) {
      const a = s.cells.map((c) => String(c.v).trim()).sort(), b = theirs[k].data.flat().filter((v) => v !== null && v !== '').map((v) => String(v).trim()).sort();
      expect(a).toEqual(b);
    }
  });

  it('reads the same from numbers as from text, crores beside thousands, each sheet in its own units', async () => {
    const r = readSheets((await bookOf('k.xlsx', keep('sheet-k-units.xlsx', await workbook(kSpecs(
      { 'Balance sheet': 0.01, 'Profit and loss': 100, Notes: 1 },
      { 'Balance sheet': '(₹ in crore)', 'Profit and loss': 'Amounts in ₹ thousand', Notes: 'Rs. in lakhs' },
    ))))).sheets);
    expect(r.sheets.map((s) => [s.name, s.mult, s.from])).toEqual([['Balance sheet', 1e7, 'sheet'], ['Profit and loss', 1000, 'sheet'], ['Notes', L, 'sheet']]);
    expect(r.unit).toBeUndefined(); // no one unit for the whole workbook
    expect(r.figures).toHaveLength(50);
    for (const f of r.figures) expect([f.head, f.year, f.value]).toEqual([f.head, f.year, Math.round(EXAMPLE.rows[f.head][f.year === 'a3' ? 2 : 1] * L)]);
    expect(r.figures.find((f) => f.head === 'reserves' && f.year === 'a3')!.at[0]).toMatchObject({ sheet: 'Balance sheet', cell: 'C7', raw: '0.236', mult: 1e7 }); // 0.236 Cr = 23.60 L
    expect(r.years.every((y) => y.ties)).toBe(true);
  });

  it('a sheet that does not say its units waits for the borrower, by name', async () => {
    const specs = kSpecs({ 'Balance sheet': 0.01, 'Profit and loss': 100 }, { 'Balance sheet': '(₹ in crore)', 'Profit and loss': '(₹ in thousand)' });
    const sheets = (await bookOf('k.xlsx', await workbook(specs))).sheets;
    const r = readSheets(sheets);
    expect(r.notes).toEqual([
      "Sheet ‘Notes’ does not say its units: say whether its figures are in rupees, thousand, lakh, million or crore.",
      "Short-term borrowings (sheet ‘Balance sheet’, A9) is counted as bank borrowing for working capital, unless its note in the file splits it.",
      "Finance costs (sheet ‘Profit and loss’, A12) is taken as interest on term loans; split out the interest on working capital, from its note.",
    ]);
    // Without its notes the face counts as printed: long-term borrowings 27 L as term loans, short-term 66 L as bank borrowing.
    expect(r.figures.find((f) => f.head === 'termLoans' && f.year === 'a3')?.value).toBe(2700000);
    expect(r.figures.some((f) => f.head === 'promoterLoans')).toBe(false);
    expect(r.years[0].checks[0]).toMatchObject({ id: 'liabilities', state: 'waits', missing: ['Unsecured loans from promoters'], waits: ["the units of sheet ‘Notes’"] });
    const chosen = readSheets(sheets, { units: { Notes: L } });
    expect(chosen.notes).toEqual([]);
    expect(chosen.figures).toHaveLength(50);
    expect(chosen.sheets[2]).toMatchObject({ name: 'Notes', mult: L, from: 'chosen' });
  });
});

/**
 * Case T: T Traders, a proprietor's trading business, fictional, its books as Tally prints them, in rupees, for the year
 * ended 31 March 2026. Worked by hand:
 *   capital 5,00,000 + 2,40,000 − 1,20,000 = 6,20,000; bank OD 3,00,000; creditors 1,80,000 + duties 30,000 = 2,10,000;
 *   total 6,20,000 + 3,00,000 + 2,10,000 = 11,30,000. Fixed assets 80,000 + 1,20,000 = 2,00,000; current assets
 *   4,00,000 + 3,50,000 + 30,000 + 1,50,000 = 9,30,000; total 11,30,000.
 *   Trading: 3,50,000 + 24,00,000 + 1,20,000 + gross profit 4,30,000 = 33,00,000 = 29,00,000 + 4,00,000.
 *   Profit and loss: 1,20,000 + 40,000 + 20,000 + 30,000 + 2,40,000 = 4,50,000 = 4,30,000 + 20,000.
 *   As the CMA's heads: materials 3,50,000 + 24,00,000 − 4,00,000 = 23,50,000; profit 29,00,000 + 20,000 − 23,50,000
 *   − 1,20,000 − 1,20,000 − 40,000 − 20,000 − 30,000 = 2,40,000. Cash 30,000 + 1,50,000 = 1,80,000.
 */
const T: Spec[] = [
  { name: 'Balance Sheet', merges: ['A1:F1', 'A2:F2', 'B4:C4', 'E4:F4'], rows: [
    ['T Traders (fictional, made for a test)'],
    ['Balance Sheet as at 31-Mar-2026'],
    [],
    ['Liabilities', null, 'Amount (Rs.)', 'Assets', null, 'Amount (Rs.)'],
    ['Capital Account', null, 620000, 'Fixed Assets', null, 200000],
    ['  Opening Balance', 500000, null, '  Furniture', 80000, null],
    ['  Add: Net Profit', 240000, null, '  Computers', 120000, null],
    ['  Less: Drawings', 120000, null, 'Current Assets', null, 930000],
    ['Loans (Liability)', null, 300000, '  Closing Stock', 400000, null],
    ['  Bank OD A/c', 300000, null, '  Sundry Debtors', 350000, null],
    ['Current Liabilities', null, 210000, '  Cash-in-hand', 30000, null],
    ['  Sundry Creditors', 180000, null, '  Bank Accounts', 150000, null],
    ['  Duties & Taxes', 30000, null],
    ['Total', null, 1130000, 'Total', null, 1130000],
  ] },
  { name: 'Profit & Loss A/c', merges: ['A1:F1', 'A2:F2', 'A3:F3', 'B4:C4', 'E4:F4'], rows: [
    ['T Traders (fictional, made for a test)'],
    ['Profit & Loss A/c'],
    ['1-Apr-2025 to 31-Mar-2026'],
    ['Particulars', null, 'Amount (Rs.)', 'Particulars', null, 'Amount (Rs.)'],
    ['To Opening Stock', null, 350000, 'By Sales Accounts', null, 2900000],
    ['To Purchase Accounts', null, 2400000, 'By Closing Stock', null, 400000],
    ['To Direct Expenses', null, 120000],
    ['To Gross Profit c/o', null, 430000],
    [null, null, 3300000, null, null, 3300000],
    ['To Salary', null, 120000, 'By Gross Profit b/f', null, 430000],
    ['To Rent', null, 40000, 'By Discount Received', null, 20000],
    ['To Depreciation', null, 20000],
    ['To Interest on OD', null, 30000],
    ['To Nett Profit', null, 240000],
    [null, null, 450000, null, null, 450000],
  ] },
];
const NIL_T = ['reserves', 'promoterLoans', 'termLoans', 'nonCurrent', 'otherCa', 'tlInterest', 'tax'].map((h) => `a3:${h}`);

describe('case T, books as Tally prints them, written by JSZip', () => {
  it('reads liabilities beside assets, parts in the inner column, and the trading account, in rupees', async () => {
    const book = await bookOf('t-traders.xlsx', keep('sheet-t-traders.xlsx', await workbook(T)));
    const r = readSheets(book.sheets, { nil: NIL_T });
    expect(r.notes).toEqual([]);
    expect(r.unit).toEqual({ mult: 1, word: 'rupees', from: 'statement' });
    expect(r.years.map((y) => [y.year, y.fy])).toEqual([['a3', '2025-26']]);
    const got = Object.fromEntries(r.figures.filter((f) => !f.nil).map((f) => [f.head, f.value]));
    expect(got).toEqual({
      sales: 2900000, otherIncome: 20000, materials: 2350000, otherDirect: 120000, employees: 120000, sga: 40000, depreciation: 20000,
      wcInterest: 30000, drawings: 120000, capital: 620000, bankWc: 300000, creditors: 180000, otherCl: 30000,
      netBlock: 200000, stock: 400000, debtors: 350000, cash: 180000,
    });
    for (const f of r.figures.filter((x) => !x.nil)) expect(paise(f.at)).toBe(BigInt(f.value * 100));
    expect(r.figures.find((f) => f.head === 'materials')!.at.map((a) => a.less ?? false)).toEqual([false, false, true]); // closing stock taken away
    expect(r.figures.find((f) => f.head === 'materials')!.at.map((a) => `${a.sheet}!${a.cell}`)).toEqual(['Profit & Loss A/c!C5', 'Profit & Loss A/c!C6', 'Profit & Loss A/c!F6']);
    expect(r.figures.find((f) => f.head === 'drawings')!.at.map((a) => `${a.sheet}!${a.cell} ${a.label}`)).toEqual(['Balance Sheet!B8 Less: Drawings']);
    expect(r.years[0].checks.map((c) => [c.id, c.state, c.diff, c.printed])).toEqual([['liabilities', 'ties', 0, 1130000], ['assets', 'ties', 0, 1130000], ['profit', 'ties', 0, 240000], ['balance', 'ties', 0, 1130000]]);
  });

  it('without the nil heads said, the checks wait and name them', async () => {
    const r = readSheets((await bookOf('t.xlsx', await workbook(T))).sheets);
    expect(r.years[0].checks.map((c) => [c.id, c.state, c.missing])).toEqual([
      ['liabilities', 'missing', ['Reserves and surplus', 'Unsecured loans from promoters', 'Term loans outstanding']],
      ['assets', 'missing', ['Investments and other non-current assets', 'Other current assets']],
      ['profit', 'missing', ['Interest on term loans', 'Tax']],
      ['balance', 'ties', []], // the two printed totals are equal: 11,30,000 each
    ]);
  });

  it('reads the same cells as read-excel-file, a reader by others', async () => {
    const bytes = await workbook(T), ours = await bookOf('t.xlsx', bytes), theirs = await readBack(bytes);
    for (const [k, s] of ours.sheets.entries()) {
      expect(s.cells.map((c) => String(c.v).trim()).sort()).toEqual(theirs[k].data.flat().filter((v) => v !== null && v !== '').map((v) => String(v).trim()).sort());
    }
    expect(ours.sheets[0].merges).toContainEqual({ r0: 3, c0: 1, r1: 3, c1: 2 });
  });

  it('reads the profit and loss account saved as .csv, figures written with Indian commas', async () => {
    const csv = T[1].rows.map((row) => row.map((v) => (typeof v === 'number' ? `"${v.toLocaleString('en-IN', { minimumFractionDigits: 2 })}"` : v ?? '')).join(',')).join('\r\n');
    expect(csv).toContain('"29,00,000.00"');
    const r = readSheets((await bookOf('pl.csv', new TextEncoder().encode(csv))).sheets, { nil: ['a3:tlInterest', 'a3:tax'] });
    expect(r.figures.find((f) => f.head === 'materials')).toMatchObject({ value: 2350000 });
    expect(r.years[0].checks.find((c) => c.id === 'profit')).toMatchObject({ state: 'ties', diff: 0, printed: 240000 });
  });
});

describe('the extremes', () => {
  it('a loss year: a loss printed in brackets counts as minus, and the reserves go below nil', async () => {
    // Fictional case L, in lakh: 100 − 80 − 15 − 4 − 3 − 6 = (8.00) this year, 120 − 85 − 14 − 3 − 3 − 8 = 7.00 the year before;
    // reserves 5.00 + (8.00) = (3.00); liabilities 20 − 3 + 25 + 18 = 60 = 30 + 15 + 12 + 3; the year before 20 + 5 + 30 + 15 = 70 = 33 + 17 + 15 + 5.
    const head = ['Particulars', '31 March 2026', '31 March 2025'];
    const sheets: Spec[] = [
      { name: 'BS', rows: [['Balance sheet as at 31 March 2026'], ['(₹ in lakh)'], head, ['Equity and liabilities'], ['Share capital', 20, 20], ['Reserves and surplus', -3, 5],
        ['Long-term borrowings', 25, 30], ['Trade payables', 18, 15], ['Total', 60, 70], ['Assets'], ['Property, plant and equipment', 30, 33], ['Inventories', 15, 17],
        ['Trade receivables', 12, 15], ['Cash and cash equivalents', 3, 5], ['Total', 60, 70]] },
      { name: 'PL', rows: [['Statement of profit and loss for the year ended 31 March 2026'], ['(₹ in lakh)'], head, ['Revenue from operations', 100, 120], ['Cost of materials consumed', 80, 85],
        ['Employee benefits expense', 15, 14], ['Finance costs', 4, 3], ['Depreciation and amortisation expense', 3, 3], ['Other expenses', 6, 8], ['Profit/(loss) for the year', -8, 7]] },
    ];
    const nil = ['a3', 'a2'].flatMap((y) => ['otherIncome', 'otherDirect', 'promoterLoans', 'bankWc', 'otherCl', 'nonCurrent', 'otherCa', 'wcInterest', 'tax'].map((h) => `${y}:${h}`));
    const r = readSheets((await bookOf('l.xlsx', keep('sheet-loss.xlsx', await workbook(sheets)))).sheets, { nil });
    const v = (head: string, year: string) => r.figures.find((f) => f.head === head && f.year === year)?.value;
    expect([v('reserves', 'a3'), v('reserves', 'a2'), v('tlInterest', 'a3')]).toEqual([-300000, 500000, 400000]);
    expect(r.years.map((y) => [y.year, y.ties, y.checks.find((c) => c.id === 'profit')!.printed])).toEqual([['a3', true, -800000], ['a2', true, 700000]]);
    expect(r.notes).toEqual(["Finance costs (sheet ‘PL’, A7) is taken as interest on term loans; split out the interest on working capital, from its note."]);
  });

  it('totals that do not tie: the check says by how much, and the figure stays as printed', async () => {
    const r = readSheets((await bookOf('k.xlsx', keep('sheet-k-untied.xlsx', await workbook(kSpecs({}, undefined, (part, label, v) => (label === 'Trade payables' ? [30, v[1]] : v)))))).sheets);
    expect(r.figures.find((f) => f.head === 'creditors' && f.year === 'a3')?.value).toBe(3000000);
    expect(r.years[0].ties).toBe(false);
    expect(r.years[0].checks[0]).toMatchObject({ id: 'liabilities', state: 'differs', diff: -200000, printed: 18860000 }); // 30 − 32 = −2 L
    expect(r.years[1].ties).toBe(true);
  });

  it('a sheet with no recognisable head: its lines are shown, never guessed, and the borrower can say where each goes', async () => {
    const sheets: Spec[] = [{ name: 'Stock list', rows: [['Stock as on 31-03-2026'], ['Rs.'], ['Item', 'Value'], ['Steel sheets 1 mm', 125000], ['Hinges, brass', 18000]] }];
    const r = readSheets((await bookOf('s.xlsx', keep('sheet-stock.xlsx', await workbook(sheets)))).sheets);
    expect(r.figures).toEqual([]);
    expect(r.unplaced.map((u) => [u.key, u.label, u.values.map((x) => [x.year, x.value, x.cell])])).toEqual([
      ['Stock list!A4', 'Steel sheets 1 mm', [['a3', 125000, 'B4']]], ['Stock list!A5', 'Hinges, brass', [['a3', 18000, 'B5']]],
    ]);
    const as = readSheets((await bookOf('s.xlsx', await workbook(sheets))).sheets, { as: { 'Stock list!A4': 'stock', 'Stock list!A5': 'stock' } });
    expect(as.figures.map((f) => [f.year, f.head, f.value])).toEqual([['a3', 'stock', 143000]]);
    const none = readSheets((await bookOf('n.xlsx', await workbook([{ name: 'Sheet1', rows: [['Item', 'Qty'], ['Hinges', 40]] }]))).sheets);
    expect(none.notes).toEqual(['The years the statements are for were not found: name them in a header row, such as “31 March 2026”, and try again.']);
  });

  it('a 2 MB file with a long ledger beside the statements reads in time, and an oversized one is refused by name', async () => {
    const ledger: Spec = { name: 'Ledger', rows: [['Day book for 2025-26'], ['Date', 'Voucher', 'Amount']] };
    for (let k = 0; k < 30000; k++) ledger.rows.push([`Voucher ${k + 1}`, `Party ${k % 97}`, 1000 + (k % 500)]);
    const bytes = await workbook([...kSpecs(), ledger], true);
    if (process.env.SHEET_WALK) writeFileSync(`${process.env.SHEET_WALK}/sheet-k-ledger.xlsx`, bytes); // 2 MB: for the walk, not kept in the repo
    expect(bytes.length).toBeGreaterThan(2e6);
    const t0 = Date.now(), r = readSheets((await bookOf('big.xlsx', bytes)).sheets);
    expect(Date.now() - t0).toBeLessThan(8000);
    expect(r.figures).toHaveLength(50);
    expect(r.years.every((y) => y.ties)).toBe(true);
    await expect(bookOf('huge.xlsx', new Uint8Array(9e6))).rejects.toThrow('This file is 9.0 MB, more than the 8 MB read here');
    await expect(bookOf('old.xls', new Uint8Array([0xd0, 0xcf, 0x11, 0xe0]))).rejects.toThrow('save it as .xlsx');
  }, 30000);
});

describe('the words of a line, put plainly', () => {
  it('drops numbering, brackets and to, by, add; notes less', () => {
    expect(normLabel('(a) Trade Payables (Note 12)')).toEqual({ norm: 'trade payables', less: false });
    expect(normLabel('Less: Drawings')).toEqual({ norm: 'drawings', less: true });
    expect(normLabel('To Opening Stock')).toEqual({ norm: 'opening stock', less: false });
    expect(normLabel('ii. Bank OD A/c')).toEqual({ norm: 'bank od account', less: false });
    expect(normLabel('Profit & Loss A/c')).toEqual({ norm: 'profit and loss account', less: false });
  });
});
