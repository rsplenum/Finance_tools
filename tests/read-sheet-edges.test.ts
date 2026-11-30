/**
 * SUBS5, the review of #344 (D-UX-406): the edges a statement in Excel carries, each figure worked by hand in the comment
 * beside it from the digits typed into the test, never from what the reader returns (CLAUDE.md 15). R Rollers is a
 * fictional company made for these tests. Lakh = Rs. 1,00,000; crore = Rs. 1,00,00,000; million = Rs. 10,00,000.
 *
 * The base balance sheet, in lakh, 2026 then 2025:
 *   liabilities 20 + 30 + 15 + 12 + 8 + 5 = 90, and 20 + 25 + 18 + 10 + 7 + 4 = 84;
 *   assets      40 + 20 + 18 + 7 + 5 = 90,       and 38 + 18 + 17 + 6 + 5 = 84.
 * Promoters' loans and the non-current assets are not printed, so the borrower says them nil (NIL) for the checks to run.
 */
import JSZip from 'jszip';
import { afterEach, describe, expect, it } from 'vitest';
import { READ_SHEET, readSheets, unitAsked, type SheetRead, type Sheet, type SheetCell, type SheetOptions, type CrMeans } from '../engine/read-sheet';
import { numbersOf, unitsIn } from '../engine/read';
import { entriesOf, fileOf, ZipTooBig } from '../site/src/doc/unzip';
import { bookOf, BookError } from '../site/src/doc/xlsx-read';
import { SAID_BESIDE } from '../site/src/cma/said';

type V = string | number | null;
const TITLE = 'R Rollers Private Limited (fictional, made for a test)';
const NIL = ['a3:promoterLoans', 'a2:promoterLoans', 'a3:nonCurrent', 'a2:nonCurrent'];
const sheet = (name: string, rows: V[][], frac = 2): Sheet => ({
  name, cells: rows.flatMap((row, r) => row.flatMap((v, c): SheetCell[] => v === null || v === '' ? [] : [typeof v === 'number' ? { r, c, v, frac } : { r, c, v }])),
});
const bs = <T>(unit: string | null, l: T[][], lt: T[], a: T[][], at: T[]): (T | string)[][] => [
  [TITLE], ['Balance sheet as at 31 March 2026'], ...(unit ? [[unit]] : []), ['Particulars', '31-03-2026', '31-03-2025'],
  ['Equity and liabilities'], ...l, ['Total equity and liabilities', ...lt], ['Assets'], ...a, ['Total assets', ...at]];
const L: V[][] = [['Share capital', 20, 20], ['Reserves and surplus', 30, 25], ['Long-term borrowings', 15, 18], ['Short-term borrowings', 12, 10], ['Trade payables', 8, 7], ['Other current liabilities', 5, 4]];
const A: V[][] = [['Property, plant and equipment', 40, 38], ['Inventories', 20, 18], ['Trade receivables', 18, 17], ['Cash and cash equivalents', 7, 6], ['Other current assets', 5, 5]];
const read = (rows: V[][], opts: SheetOptions = {}, frac = 2) => readSheets([sheet('Balance sheet', rows, frac)], { nil: NIL, ...opts });
const fig = (r: SheetRead, head: string, year = 'a3') => r.figures.find((f) => f.head === head && f.year === year && !f.nil)?.value;
const check = (r: SheetRead, id: string, year = 'a3') => r.years.find((y) => y.year === year)!.checks.find((c) => c.id === id)!;

describe('units: every sheet says its own, or waits', () => {
  // Share capital printed as 20 under each heading; worked: 20 × the unit.
  const cases: [string, string, number][] = [
    ['(₹ in Cr.)', 'crore', 200000000], // 20 × 1,00,00,000 = 20,00,00,000
    ['(Rs. in crs)', 'crore', 200000000],
    ['₹ in L', 'lakh', 2000000], // 20 × 1,00,000 = 20,00,000
    ['(₹ in lacs)', 'lakh', 2000000],
    ['(Rs. in lakhs)', 'lakh', 2000000],
    ['(Rs. in 000s)', 'thousand', 20000], // 20 × 1,000
    ["(Rs. in 000's)", 'thousand', 20000],
    ['Amount in Rs. 000', 'thousand', 20000],
    ['(₹ in Mn)', 'million', 20000000], // 20 × 10,00,000 = 2,00,00,000
    ['(All amounts in ₹ million)', 'million', 20000000],
  ];
  it.each(cases)('reads %s as %s', (words, word, capital) => {
    expect(unitsIn(words).unit?.word).toBe(word);
    const r = readSheets([sheet('Balance sheet', [[TITLE], ['Balance sheet as at 31 March 2026'], [words], ['Particulars', '31-03-2026', '31-03-2025'], ['Equity and liabilities'], ['Share capital', 20, 20]])]);
    expect(r.sheets[0]).toMatchObject({ word, from: 'sheet' });
    expect(fig(r, 'capital')).toBe(capital);
  });
  it('takes no unit from a name that only looks like one', () => {
    for (const t of ['Investment in LIC policy', 'Loan from L&T Finance', 'Interest in Mnemonic Ltd']) expect(unitsIn(t).unit, t).toBeUndefined();
  });

  it('a sheet naming two units waits for the borrower, and reads their choice', () => {
    const rows = bs('(₹ in lakh)', [['Rs. in crore'], ...L], [90, 84], A, [90, 84]);
    const r = read(rows);
    expect(r.sheets[0]).toMatchObject({ conflict: ['lakh', 'crore'], waits: true });
    expect(r.sheets[0].mult).toBeUndefined();
    expect(r.figures.filter((f) => !f.nil)).toEqual([]);
    expect(r.notes.join(' ')).toContain("Sheet ‘Balance sheet’ names two units (lakh and crore): say which its figures are in.");
    expect(check(r, 'liabilities').waits).toContain("the units of sheet ‘Balance sheet’");
    const lakh = read(rows, { units: { 'Balance sheet': 100000 } });
    expect(lakh.sheets[0]).toMatchObject({ word: 'lakh', from: 'chosen' });
    expect(fig(lakh, 'capital')).toBe(2000000); // 20 L
    expect(check(lakh, 'liabilities').state).toBe('ties'); // 90 L against 90 L
  });

  it('a sheet with no unit words waits, never taking another sheet’s', () => {
    const pl = sheet('Profit and loss', [[TITLE], ['Statement of profit and loss for the year ended 31 March 2026'], ['Particulars', '31-03-2026', '31-03-2025'], ['Revenue from operations', 1200, 1000]]);
    const r = readSheets([sheet('Balance sheet', bs('(₹ in lakh)', L, [90, 84], A, [90, 84])), pl], { nil: NIL });
    expect(fig(r, 'capital')).toBe(2000000); // the balance sheet says lakh: 20 L
    expect(r.sheets[1]).toMatchObject({ name: 'Profit and loss', waits: true });
    expect(r.sheets[1].mult).toBeUndefined();
    expect(fig(r, 'sales')).toBeUndefined();
    expect(r.notes.join(' ')).toContain("Sheet ‘Profit and loss’ does not say its units");
    const chosen = readSheets([sheet('Balance sheet', bs('(₹ in lakh)', L, [90, 84], A, [90, 84])), pl], { nil: NIL, units: { 'Profit and loss': 100000 } });
    expect(fig(chosen, 'sales')).toBe(120000000); // 1,200 × 1,00,000 = 12,00,00,000
    expect(fig(chosen, 'sales', 'a2')).toBe(100000000); // 1,000 L
  });

  it('a whole balance sheet with no units waits on both checks, naming the units', () => {
    const r = read(bs(null, L, [90, 84], A, [90, 84]));
    expect(r.sheets[0].waits).toBe(true);
    for (const id of ['liabilities', 'assets']) {
      expect(check(r, id).state, id).not.toBe('ties');
      expect(check(r, id).waits, id).toContain("the units of sheet ‘Balance sheet’");
    }
    expect(r.notes.join(' ')).not.toMatch(/No line of a balance sheet/);
  });
});

describe('Dr and Cr after a figure', () => {
  it('a debit balance on the liabilities side counts as minus', () => {
    // Profit and loss account 5.00 Dr: reserves −5 L. 2026: 20 − 5 + 15 + 12 + 8 + 5 = 55; assets 20 + 10 + 15 + 5 + 5 = 55.
    // 2025: 25.00 Cr, the usual credit: 20 + 25 + 18 + 10 + 7 + 4 = 84 against 84.
    const r = read(bs('(₹ in lakh)', [['Share capital', 20, 20], ['Profit and loss account', '5.00 Dr', '25.00 Cr'], ['Long-term borrowings', 15, 18], ['Short-term borrowings', 12, 10], ['Trade payables', 8, 7], ['Other current liabilities', 5, 4]], [55, 84],
      [['Property, plant and equipment', 20, 38], ['Inventories', 10, 18], ['Trade receivables', 15, 17], ['Cash and cash equivalents', 5, 6], ['Other current assets', 5, 5]], [55, 84]));
    expect(fig(r, 'reserves')).toBe(-500000);
    expect(fig(r, 'reserves', 'a2')).toBe(2500000);
    expect(r.sheets[0].cr).toBe('credit'); // the sheet writes Dr too, so its Cr is credit
    expect(r.sheets[0].crAsks).toBeUndefined();
    for (const y of ['a3', 'a2']) for (const id of ['liabilities', 'assets']) expect(check(r, id, y).state, `${y} ${id}`).toBe('ties');
    expect(check(r, 'liabilities').sum).toBe(5500000);
  });

  // Every liability for 2026 written "x.00 Cr", Dr nowhere, the sheet in lakh: Cr could be credit or crore.
  const crRows = bs('(₹ in lakh)', [['Share capital', '20.00 Cr', 20], ['Reserves and surplus', '30.00 Cr', 25], ['Long-term borrowings', '15.00 Cr', 18], ['Short-term borrowings', '12.00 Cr', 10], ['Trade payables', '8.00 Cr', 7], ['Other current liabilities', '5.00 Cr', 4]], [90, 84], A, [90, 84]);
  it('asks what Cr means where the sheet cannot say, and holds those figures', () => {
    const r = read(crRows);
    expect(r.sheets[0].crAsks).toBe(true);
    expect(r.unread.filter((u) => u.why === 'cr').map((u) => u.head)).toEqual(['capital', 'reserves', 'termLoans', 'bankWc', 'creditors', 'otherCl']);
    expect(fig(r, 'capital')).toBeUndefined();
    expect(check(r, 'liabilities').state).toBe('waits');
    expect(check(r, 'liabilities', 'a2').state).toBe('ties'); // 2025 has no Cr: 84 against 84
    expect(r.notes.join(' ')).toContain("Sheet ‘Balance sheet’ writes Cr after figures and Dr nowhere: say whether Cr there means credit or crore.");
  });
  it('reads the answer credit as the figures in lakh, and crore as crore, which the check then catches', () => {
    const credit = read(crRows, { cr: { 'Balance sheet': 'credit' } });
    expect(fig(credit, 'capital')).toBe(2000000); // 20 L
    expect(check(credit, 'liabilities').state).toBe('ties'); // 90 L
    const crore = read(crRows, { cr: { 'Balance sheet': 'crore' } });
    expect(fig(crore, 'capital')).toBe(200000000); // 20 crore
    // 90 crore = 90,00,00,000 against the printed 90 L = 90,00,000: off by 89,10,00,000.
    expect(check(crore, 'liabilities')).toMatchObject({ state: 'differs', diff: 891000000 });
  });
  it('takes Cr as crore by itself where the sheet is in crore and every figure says Cr', () => {
    const rows = bs('(₹ in crore)', [['Share capital', '2.00 Cr', '2.00 Cr']], ['2.00 Cr', '2.00 Cr'], [['Cash and cash equivalents', '2.00 Cr', '2.00 Cr']], ['2.00 Cr', '2.00 Cr']);
    const r = readSheets([sheet('Balance sheet', rows)]);
    expect(r.sheets[0]).toMatchObject({ cr: 'crore' });
    expect(r.sheets[0].crAsks).toBeUndefined();
    expect(fig(r, 'capital')).toBe(20000000); // 2 crore = 2,00,00,000
  });
});

describe('a line the reader does not know holds its check', () => {
  // An unknown 2 L line on the liabilities side, totals 92 and 84, other current assets 7 so the assets are 92 too.
  // Printed in whole lakh, the room is half a lakh a figure: six heads and the total give 7 × Rs. 50,000 = Rs. 3,50,000,
  // more than the 2 L line, so only the holding keeps it from tying. Printed to two decimals, the room is 7 × Rs. 500 =
  // Rs. 3,500, far less than the line.
  const rows = bs('(₹ in lakh)', [...L, ['Qwerty zxcv account', 2, 0]], [92, 84], [...A.slice(0, 4), ['Other current assets', 7, 5]], [92, 84]);
  it('waits while the line is unplaced, never tying on rounding room', () => {
    const r = read(rows, {}, 0);
    expect(r.unplaced.map((u) => [u.key, u.waits])).toEqual([['Balance sheet!A12', true]]);
    expect(check(r, 'liabilities').state).toBe('waits');
    expect(check(r, 'assets').state).toBe('ties'); // 40 + 20 + 18 + 7 + 7 = 92: a liabilities line does not hold it
  });
  it('differs by the line once it is left out, and ties once it is placed', () => {
    const out = read(rows, { as: { 'Balance sheet!A12': '' } });
    expect(check(out, 'liabilities')).toMatchObject({ state: 'differs', diff: -200000 }); // 90 − 92 = −2 L
    const placed = read(rows, { as: { 'Balance sheet!A12': 'otherCl' } });
    expect(fig(placed, 'otherCl')).toBe(700000); // 5 + 2 = 7 L
    expect(check(placed, 'liabilities').state).toBe('ties');
  });
  it('allows half a printed unit of each figure and of the total, and no more', () => {
    const at = (extra: number) => {
      const s = sheet('Balance sheet', bs('(₹ in lakh)', [L[0], ['Reserves and surplus', 30 + extra, 25], ...L.slice(2)], [90, 84], [...A.slice(0, 4), ['Other current assets', 5 + extra, 5]], [90, 84]));
      for (const c of s.cells) if (typeof c.v === 'number' && s.cells.some((x) => x.r === c.r && x.c === 0 && /^Total/.test(String(x.v)))) c.frac = 0;
      return readSheets([s], { nil: NIL });
    };
    // Totals print whole lakh, Rs. 50,000 of room; each figure two decimals, Rs. 500. Liabilities: six heads, 6 × 500 +
    // 50,000 = Rs. 53,000. Assets: five heads read (the non-current ones said nil add none), 5 × 500 + 50,000 = Rs. 52,500.
    // The parts add to 90.52 L and 90.54 L: Rs. 52,000 ties both, Rs. 54,000 neither.
    expect(check(at(0.52), 'liabilities')).toMatchObject({ state: 'ties', diff: 52000 });
    expect(check(at(0.52), 'assets')).toMatchObject({ state: 'ties', diff: 52000 });
    expect(check(at(0.54), 'liabilities')).toMatchObject({ state: 'differs', diff: 54000 });
    expect(check(at(0.54), 'assets')).toMatchObject({ state: 'differs', diff: 54000 });
  });
  it('ties three lakh lines against a total printed a thousand off (Orchestrator 21: S3)', () => {
    // 10.00 + 20.00 + 30.00 = 60.00 L against 60.01 L printed: Rs. 1,000 short. Room: three figures and the total, each
    // half of 0.01 L, 4 × Rs. 500 = Rs. 2,000, so it ties. The rest of the liabilities are said nil.
    const rows = bs('(₹ in lakh)', [['Share capital', 10, 10], ['Reserves and surplus', 20, 20], ['Long-term borrowings', 30, 30]], [60.01, 60], [['Property, plant and equipment', 60.01, 60]], [60.01, 60]);
    const nil = ['bankWc', 'creditors', 'otherCl', 'promoterLoans', 'stock', 'debtors', 'cash', 'otherCa', 'nonCurrent'].flatMap((h) => [`a3:${h}`, `a2:${h}`]);
    const r = readSheets([sheet('Balance sheet', rows)], { nil });
    expect(check(r, 'liabilities')).toMatchObject({ state: 'ties', diff: -1000 });
  });
});

describe('a Less line nets in its head, read or placed', () => {
  it('debtors less the provision for doubtful debts', () => {
    // 10.50 − 0.50 = 10.00 L, and 17.50 − 0.50 = 17.00 L. Assets 40 + 20 + 10 + 15 + 5 = 90; 38 + 18 + 17 + 6 + 5 = 84.
    const r = read(bs('(₹ in lakh)', L, [90, 84], [['Property, plant and equipment', 40, 38], ['Inventories', 20, 18], ['Sundry debtors', 10.5, 17.5], ['Less: Provision for doubtful debts', 0.5, 0.5], ['Cash and cash equivalents', 15, 6], ['Other current assets', 5, 5]], [90, 84]));
    expect(fig(r, 'debtors')).toBe(1000000);
    expect(fig(r, 'debtors', 'a2')).toBe(1700000);
    for (const y of ['a3', 'a2']) expect(check(r, 'assets', y).state, y).toBe('ties');
  });
  it('the provision for tax less the advance tax paid', () => {
    // 10 − 8 = 2 L; 9 − 5 = 4 L. Liabilities 20 + 30 + 15 + 12 + 8 + 2 = 87; 20 + 25 + 18 + 10 + 7 + 4 = 84.
    const r = read(bs('(₹ in lakh)', [...L.slice(0, 5), ['Provision for tax', 10, 9], ['Less: Advance tax', 8, 5]], [87, 84], A.map((x) => x[0] === 'Trade receivables' ? ['Trade receivables', 15, 17] : x), [87, 84]));
    expect(fig(r, 'otherCl')).toBe(200000);
    expect(fig(r, 'otherCl', 'a2')).toBe(400000);
    for (const y of ['a3', 'a2']) expect(check(r, 'liabilities', y).state, y).toBe('ties');
  });
  it('a line the borrower places keeps its Less', () => {
    // An unknown receivable 3 L less an adjustment 0.5 L, both placed in other current assets beside 2.5 L printed there:
    // 3 − 0.5 + 2.5 = 5 L; 2025: 5 − 0 + 0 = 5 L. Assets 40 + 20 + 18 + 7 + 5 = 90; 38 + 18 + 17 + 6 + 5 = 84.
    const rows = bs('(₹ in lakh)', L, [90, 84], [...A.slice(0, 4), ['Qwerty zxcv receivable', 3, 5], ['Less: Asdf adjustment', 0.5, 0], ['Other current assets', 2.5, 0]], [90, 84]);
    const before = read(rows);
    expect(before.unplaced.map((u) => [u.key, u.values.map((v) => v.value)])).toEqual([['Balance sheet!A18', [300000, 500000]], ['Balance sheet!A19', [-50000, 0]]]);
    expect(check(before, 'assets').state).toBe('waits');
    const placed = read(rows, { as: { 'Balance sheet!A18': 'otherCa', 'Balance sheet!A19': 'otherCa' } });
    expect(fig(placed, 'otherCa')).toBe(500000);
    expect(fig(placed, 'otherCa', 'a2')).toBe(500000);
    for (const y of ['a3', 'a2']) expect(check(placed, 'assets', y).state, y).toBe('ties');
  });
});

describe('figures as text and as Excel holds them', () => {
  it('reads a Unicode minus as minus', () => {
    const n = numbersOf('−3.00')[0];
    expect([n.negative, n.digits, n.frac]).toEqual([true, '300', 2]);
    // Reserves −3 L: 20 − 3 + 15 + 12 + 8 + 5 = 57; assets 20 + 10 + 15 + 7 + 5 = 57.
    const r = read(bs('(₹ in lakh)', [L[0], ['Reserves and surplus', '−3.00', 25], ...L.slice(2)], [57, 84], [['Property, plant and equipment', 20, 38], ['Inventories', 10, 18], ['Trade receivables', 15, 17], ['Cash and cash equivalents', 7, 6], ['Other current assets', 5, 5]], [57, 84]));
    expect(fig(r, 'reserves')).toBe(-300000);
    expect(check(r, 'liabilities').state).toBe('ties');
  });
  it('keeps every decimal of a figure in crore', () => {
    // 0.123456789 crore × 1,00,00,000 = 12,34,567.89 rupees.
    const rows = bs('(₹ in crore)', [['Share capital', 0.123456789, 0.1]], [0.123456789, 0.1], [['Cash and cash equivalents', 0.123456789, 0.1]], [0.123456789, 0.1]);
    expect(fig(readSheets([sheet('Balance sheet', rows, 9)]), 'capital')).toBe(1234567.89);
  });
  it('takes a whole number 2026 for a year only in a header, and never a percent', () => {
    const s = sheet('Profit and loss', [[TITLE], ['Statement of profit and loss'], ['(₹ in lakh)'], ['Particulars', 2026, 2025], ['Revenue from operations', 1200, 1000], ['Other income', 2026, 2025]], 0);
    for (const c of s.cells) if (c.r === 3 && typeof c.v === 'number') delete c.frac; // a year typed as a number, format General
    const r = readSheets([s]);
    expect(fig(r, 'sales')).toBe(120000000); // 1,200 L
    expect(fig(r, 'otherIncome')).toBe(202600000); // a line of 2,026 L once figures have begun, not a year
    expect(fig(r, 'otherIncome', 'a2')).toBe(202500000);
  });
});

// ---- Workbooks written part by part, so each test writes the XML it is about ----
const NS = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
type X = V | { s: number; v: number } | { xml: (ref: string) => string };
const colName = (c: number): string => (c < 26 ? String.fromCharCode(65 + c) : colName(Math.floor(c / 26) - 1) + colName(c % 26));
const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** Rows as sheet XML: text inline (or by `str` to a shared string's index), numbers styled 1 (#,##0.00), or a cell's own XML. */
const rowsXml = (rows: X[][], str?: (t: string) => number) => rows.map((row, r) => `<row r="${r + 1}">${row.map((v, c) => {
  const ref = `${colName(c)}${r + 1}`;
  if (v === null || v === '') return '';
  if (typeof v === 'number') return `<c r="${ref}" s="1"><v>${v}</v></c>`;
  if (typeof v === 'string') return str ? `<c r="${ref}" t="s"><v>${str(v)}</v></c>` : `<c r="${ref}" t="inlineStr"><is><t>${esc(v)}</t></is></c>`;
  return 'xml' in v ? v.xml(ref) : `<c r="${ref}" s="${v.s}"><v>${v.v}</v></c>`;
}).join('')}</row>`).join('');
interface Parts { sheet: string; merges?: string; strings?: string; styles?: string; pad?: number }
const STYLES = `<styleSheet ${NS}><numFmts count="1"><numFmt numFmtId="166" formatCode="0.0%"/></numFmts><cellXfs count="4"><xf numFmtId="0"/><xf numFmtId="4" applyNumberFormat="1"/><xf numFmtId="10" applyNumberFormat="1"/><xf numFmtId="166" applyNumberFormat="1"/></cellXfs></styleSheet>`;
async function book(p: Parts): Promise<Uint8Array> {
  const z = new JSZip();
  z.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/></Types>');
  z.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
  z.file('xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8"?><workbook ${NS}><sheets><sheet name="Balance sheet" sheetId="1" r:id="rId1"/></sheets></workbook>`);
  z.file('xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
    + '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>'
    + '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>'
    + '<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/></Relationships>');
  z.file('xl/styles.xml', p.styles ?? STYLES);
  z.file('xl/sharedStrings.xml', `<sst ${NS}>${p.strings ?? ''}</sst>`);
  z.file('xl/worksheets/sheet1.xml', `<worksheet ${NS}><sheetData>${p.sheet}</sheetData>${p.merges ? `<mergeCells>${p.merges}</mergeCells>` : ''}${p.pad ? `<!--${' '.repeat(p.pad)}-->` : ''}</worksheet>`);
  return z.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
}
const BASE = bs<X>('(₹ in lakh)', L, [90, 84], A, [90, 84]);
/** The base rows with one cell's XML replaced: `r`, `c` from 0 (reserves for 2026 are row 6, column 1: B7). */
const withCell = (r: number, c: number, xml: (ref: string) => string) => BASE.map((row, i) => i === r ? row.map((v, j) => j === c ? { xml } : v) : row);
const readBook = async (bytes: Uint8Array, opts: SheetOptions = {}) => readSheets((await bookOf('statements.xlsx', bytes)).sheets, { nil: NIL, ...opts });

describe('cells Excel holds no figure for', () => {
  it('a formula with no result saved is unread, never nil, and holds its check; a saved one reads', async () => {
    const rows = withCell(6, 1, (ref) => `<c r="${ref}" s="1"><f>SUM(Notes!C4:C9)</f></c>`);
    rows[5] = ['Share capital', { xml: (ref) => `<c r="${ref}" s="1"><f>10+10</f><v>20</v></c>` }, 20];
    const bytes = await book({ sheet: rowsXml(rows) });
    expect((await bookOf('statements.xlsx', bytes)).sheets[0].cells.find((c) => c.r === 6 && c.c === 1)).toMatchObject({ unread: true, v: '' });
    const r = await readBook(bytes, { nil: [...NIL, 'a3:reserves'] }); // the borrower even says reserves nil: refused for a cell not read
    expect(fig(r, 'capital')).toBe(2000000); // the formula's saved 20 L
    expect(r.figures.find((f) => f.year === 'a3' && f.head === 'reserves')).toBeUndefined();
    expect(r.unread).toEqual([expect.objectContaining({ sheet: 'Balance sheet', cell: 'B7', year: 'a3', head: 'reserves', why: 'formula' })]);
    expect(check(r, 'liabilities').state).toBe('waits');
    expect(check(r, 'liabilities', 'a2').state).toBe('ties'); // 2025's reserves 25 were saved: 84 against 84
    expect(r.notes.join(' ')).toContain("Sheet ‘Balance sheet’, cell B7: a formula with no figure saved in the file, so not read (never taken as nil). Open the file in Excel, save it, and choose it again.");
  });
  it('an error in place of a figure is unread, with the error named', async () => {
    const r = await readBook(await book({ sheet: rowsXml(withCell(6, 1, (ref) => `<c r="${ref}" s="1" t="e"><f>1/0</f><v>#DIV/0!</v></c>`)) }));
    expect(r.unread).toEqual([expect.objectContaining({ cell: 'B7', head: 'reserves', why: 'error', error: '#DIV/0!' })]);
    expect(fig(r, 'reserves')).toBeUndefined();
    expect(r.notes.join(' ')).toContain("cell B7 (#DIV/0!): an error in place of a figure, so not read (never taken as nil)");
  });
  it('a percent is no amount, by a built-in format or its own', async () => {
    // A share of the total beside the payables (8.89% and 8.33%): the payables stay 8 L, and the liabilities 90 L.
    const rows = [...BASE.slice(0, 10), ['Trade payables as a share of the total', { s: 2, v: 0.0889 }, { s: 3, v: 0.0833 }], ...BASE.slice(10)];
    const r = await readBook(await book({ sheet: rowsXml(rows) }));
    expect(fig(r, 'creditors')).toBe(800000);
    expect(r.unplaced).toEqual([]);
    expect(check(r, 'liabilities').state).toBe('ties');
  });
});

describe('shared strings read in order', () => {
  it('an empty item, an empty text and rich text with a phonetic guide shift no label', async () => {
    const items: string[] = ['<si/>', '<si><t/></si>'], index = new Map<string, number>();
    const str = (t: string) => {
      if (!index.has(t)) {
        index.set(t, items.length);
        items.push(t === 'Reserves and surplus'
          ? '<si><r><t xml:space="preserve">Reserves </t></r><r><rPr><b/></rPr><t>and surplus</t></r><rPh sb="0" eb="1"><t>リザーブ</t></rPh></si>'
          : `<si><t>${esc(t)}</t></si>`);
        items.push('<si><t/></si>'); // an empty one after each, as some programs write
      }
      return index.get(t)!;
    };
    const sheetXml = rowsXml(BASE, str);
    const r = await readBook(await book({ sheet: sheetXml, strings: items.join('') }));
    expect(fig(r, 'capital')).toBe(2000000);
    expect(fig(r, 'reserves')).toBe(3000000);
    expect(fig(r, 'cash')).toBe(700000);
    for (const id of ['liabilities', 'assets']) expect(check(r, id).state, id).toBe('ties');
  });
});

/** The central directory's record of a file, to make it lie about its size. */
function patchSize(bytes: Uint8Array, name: string, size: number) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), dec = new TextDecoder();
  for (let p = 0; p + 46 < bytes.length; p++) if (v.getUint32(p, true) === 0x02014b50 && dec.decode(bytes.subarray(p + 46, p + 46 + v.getUint16(p + 28, true))) === name) { v.setUint32(p + 24, size, true); return; }
  throw new Error(`no ${name}`);
}

describe('files built to blow up', () => {
  const keep = { ...READ_SHEET };
  afterEach(() => Object.assign(READ_SHEET, keep));
  it('a merge over the whole sheet reads at once', async () => {
    const t = Date.now();
    const r = await readBook(await book({ sheet: rowsXml(BASE), merges: '<mergeCell ref="A1:XFD1048576"/><mergeCell ref="B4:XFD1048576"/>' }));
    expect(Date.now() - t).toBeLessThan(3000);
    expect(fig(r, 'capital')).toBe(2000000);
  });
  it('more merges than the cells read here is refused by name', async () => {
    const merges = Array.from({ length: READ_SHEET.maxCells + 1 }, (_, i) => `<mergeCell ref="D${i + 1}:E${i + 1}"/>`).join('');
    await expect(bookOf('statements.xlsx', await book({ sheet: rowsXml(BASE), merges }))).rejects.toThrow(/more than 2,00,000 cells/);
  });
  it('more shared strings than the cells read here is refused before they are split', async () => {
    await expect(bookOf('statements.xlsx', await book({ sheet: rowsXml(BASE), strings: '<si/>'.repeat(READ_SHEET.maxCells + 1) }))).rejects.toThrow(/more than 2,00,000 cells/);
  });
  it('a part that says it unpacks past 50 MB is refused unopened', async () => {
    const bytes = await book({ sheet: rowsXml(BASE) });
    patchSize(bytes, 'xl/worksheets/sheet1.xml', 60_000_000);
    await expect(bookOf('statements.xlsx', bytes)).rejects.toThrow(BookError);
    await expect(bookOf('statements.xlsx', bytes)).rejects.toThrow(/unpacks to more than 50 MB in one part or 100 MB in all/);
  });
  it('a part that lies about its size is stopped while it unpacks', async () => {
    const bytes = await book({ sheet: rowsXml(BASE), pad: 40_000 });
    const e = entriesOf(bytes)!.get('xl/worksheets/sheet1.xml')!;
    expect(e.size).toBeGreaterThan(40_000);
    patchSize(bytes, 'xl/worksheets/sheet1.xml', 100);
    const lie = entriesOf(bytes)!.get('xl/worksheets/sheet1.xml')!;
    await expect(fileOf(bytes, lie, 10_000)).rejects.toThrow(ZipTooBig);
    READ_SHEET.maxUnpacked = 10_000;
    await expect(bookOf('statements.xlsx', bytes)).rejects.toThrow(/unpacks to more than/);
  });
  it('the parts together are held to the limit for the whole file', async () => {
    const bytes = await book({ sheet: rowsXml(BASE), pad: 20_000 });
    await expect(bookOf('statements.xlsx', bytes)).resolves.toBeTruthy();
    READ_SHEET.maxUnpackedAll = 15_000; // each part is under the one-part limit; together they are past this
    await expect(bookOf('statements.xlsx', bytes)).rejects.toThrow(/unpacks to more than/);
  });
});

describe('files that are not what their name says', () => {
  const ole = (extra: number[]) => new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, ...new Array(504).fill(0), ...extra, ...new Array(64).fill(0)]);
  const utf16 = (s: string) => [...s].flatMap((ch) => [ch.charCodeAt(0), 0]);
  it('a workbook locked with a password is named so, called .xlsx or .xls', async () => {
    for (const name of ['statements.xlsx', 'statements.xls']) await expect(bookOf(name, ole([...utf16('EncryptionInfo'), 0, 0, ...utf16('EncryptedPackage')]))).rejects.toThrow(/locked with a password/);
  });
  it('an old .xls is asked to be saved as .xlsx, and an .xlsx called .xls is read', async () => {
    await expect(bookOf('statements.xls', ole(utf16('Workbook')))).rejects.toThrow(/older Excel file \(\.xls\)/);
    const r = readSheets((await bookOf('statements.xls', await book({ sheet: rowsXml(BASE) }))).sheets, { nil: NIL });
    expect(fig(r, 'capital')).toBe(2000000);
  });
});

describe('a .csv as programs write it', () => {
  const csv = async (text: string, opts: SheetOptions = {}) => readSheets((await bookOf('statements.csv', new TextEncoder().encode(text))).sheets, opts);
  it('split by semicolons, with Indian commas inside the figures', async () => {
    const r = await csv([`${TITLE};;`, 'Statement of profit and loss for the year ended 31 March 2026;;', '(Amount in ₹);;', 'Particulars;31-03-2026;31-03-2025', 'Revenue from operations;12,34,567.00;11,00,000.00'].join('\r\n'));
    expect(fig(r, 'sales')).toBe(1234567);
    expect(fig(r, 'sales', 'a2')).toBe(1100000);
  });
  it('years as 2026 and 2025, or FY26 and FY25, in the header', async () => {
    for (const head of ['Particulars,2026,2025', 'Particulars,FY26,FY25', 'Particulars,FY 25-26,FY 24-25']) {
      const r = await csv([TITLE, 'Statement of profit and loss', '(₹ in lakh)', head, 'Revenue from operations,1200.00,1000.00', 'Other income,2026,2025'].join('\n'));
      expect(fig(r, 'sales'), head).toBe(120000000); // 1,200 L
      expect(fig(r, 'sales', 'a2'), head).toBe(100000000); // 1,000 L
      expect(fig(r, 'otherIncome'), head).toBe(202600000); // 2,026 L: a line, not a year, once figures have begun
    }
  });
  it('"current year" with no year anywhere stops with a note; beside a sheet that names one, it takes that year, said', async () => {
    const lone = await csv([TITLE, 'Statement of profit and loss', '(₹ in lakh)', 'Particulars,Current year,Previous year', 'Revenue from operations,1200.00,1000.00'].join('\n'));
    expect(lone.figures).toEqual([]);
    expect(lone.notes.join(' ')).toContain('say “current year” and “previous year” but not which years they are');
    const pl = sheet('Profit and loss', [[TITLE], ['Statement of profit and loss'], ['(₹ in lakh)'], ['Particulars', 'Current year', 'Previous year'], ['Revenue from operations', 1200, 1000]]);
    const r = readSheets([sheet('Balance sheet', bs('(₹ in lakh)', L, [90, 84], A, [90, 84])), pl], { nil: NIL });
    expect(fig(r, 'sales')).toBe(120000000);
    expect(fig(r, 'sales', 'a2')).toBe(100000000);
    expect(r.notes.join(' ')).toContain("Sheet ‘Profit and loss’ says “current year” and “previous year” without naming them: read as the years ended March 2026 and March 2025");
  });
});

describe('a statement the file does not hold (Orchestrator 20’s walk of #344)', () => {
  it('never takes a head of the missing statement as nil, and runs none of its checks', () => {
    const r = read(bs('(₹ in lakh)', L, [90, 84], A, [90, 84]), { nil: [...NIL, 'a3:sales', 'a3:otherIncome', 'a3:tax'] });
    expect(r.figures.filter((f) => ['sales', 'otherIncome', 'tax'].includes(f.head))).toEqual([]);
    expect(check(r, 'profit')).toMatchObject({ state: 'missing', none: 'pl' });
    // A head of the statement the file holds is still nil, head by head: the promoters' loans, as the borrower said.
    expect(r.figures.find((f) => f.head === 'promoterLoans' && f.year === 'a3')).toMatchObject({ value: 0, nil: true });
    expect(check(r, 'liabilities')).toMatchObject({ state: 'ties', sum: 9000000 }); // 20 + 30 + 15 + 12 + 8 + 5 = 90 L
    expect(check(r, 'liabilities').none).toBeUndefined();
    // The checks run all tie, so the year ties, and "Confirm all" may show; the profit's check is not run.
    expect(r.years.find((y) => y.year === 'a3')!.ties).toBe(true);
  });
  it('a .csv of a balance sheet alone, figures quoted with Indian commas, offers no nil for the sales', async () => {
    // Liabilities 1,00,000 + 50,000 = 1,50,000 and 1,00,000 + 40,000 = 1,40,000; assets 90,000 + 60,000 and 80,000 + 60,000, the same.
    const text = [TITLE, 'Balance sheet as at 31 March 2026', '(Amount in ₹)', 'Particulars,31-03-2026,31-03-2025', 'Equity and liabilities',
      'Share capital,"1,00,000","1,00,000"', 'Trade payables,"50,000","40,000"', 'Total equity and liabilities,"1,50,000","1,40,000"',
      'Assets', 'Inventories,"90,000","80,000"', 'Cash and cash equivalents,"60,000","60,000"', 'Total assets,"1,50,000","1,40,000"'].join('\n');
    const r = readSheets((await bookOf('bs.csv', new TextEncoder().encode(text))).sheets, { nil: ['a3:sales', 'a3:reserves'] });
    expect(fig(r, 'capital')).toBe(100000);
    expect(r.figures.some((f) => f.head === 'sales')).toBe(false);
    expect(r.figures.find((f) => f.head === 'reserves' && f.year === 'a3')).toMatchObject({ value: 0, nil: true });
    expect(check(r, 'profit')).toMatchObject({ state: 'missing', none: 'pl' });
    expect(check(r, 'liabilities')).toMatchObject({ state: 'missing' }); // the loans are neither printed nor said nil
    expect(check(r, 'liabilities').none).toBeUndefined();
    expect(check(r, 'balance')).toMatchObject({ state: 'ties', sum: 150000, printed: 150000 });
  });
  it('a profit and loss account alone runs no balance sheet check and takes no balance sheet head as nil', () => {
    const r = readSheets([sheet('Profit and loss', [[TITLE], ['Statement of profit and loss for the year ended 31 March 2026'], ['(₹ in lakh)'],
      ['Particulars', '31-03-2026', '31-03-2025'], ['Revenue from operations', 120, 100]])], { nil: ['a3:capital', 'a3:cash', 'a3:tax'] });
    expect(fig(r, 'sales')).toBe(12000000); // 120 lakh
    for (const id of ['liabilities', 'assets', 'balance']) expect(check(r, id).none, id).toBe('bs');
    expect(r.figures.filter((f) => f.nil).map((f) => f.head)).toEqual(['tax']);
    expect(check(r, 'profit').none).toBeUndefined();
  });
  it('a balance sheet whose units wait is never called absent', () => {
    const r = read(bs(null, L, [90, 84], A, [90, 84]));
    for (const id of ['liabilities', 'assets', 'balance']) expect(check(r, id).none, id).toBeUndefined();
    expect(check(r, 'liabilities').state).toBe('waits');
    // Its printed totals wait with the units too: they are in the file, not missing.
    expect(check(r, 'balance').state).toBe('waits');
    expect(check(r, 'balance').waits).toEqual(['the units of sheet ‘Balance sheet’']);
  });
  it('a line not yet placed never holds up the printed totals', () => {
    const rows = bs('(₹ in lakh)', [...L, ['Widget fund', 2, 1.5]], [92, 85.5], A, [90, 84]).filter((row) => !String(row[0]).startsWith('Total'));
    const r = read(rows);
    expect(check(r, 'liabilities').state).toBe('waits');
    expect(check(r, 'balance').state).toBe('missing');
    expect(check(r, 'balance').missing).toEqual(['the printed total of liabilities', 'the printed total of assets']);
  });
  it('a line not matched gives each figure its own cell and units', () => {
    const r = read(bs('(₹ in lakh)', [...L, ['Widget fund', 2, 1.5]], [92, 85.5], A, [90, 84]));
    expect(r.unplaced.map((u) => u.values)).toEqual([[
      { year: 'a3', fy: '2025-26', value: 200000, raw: '2.00', cell: 'B12', mult: 100000 }, // 2 lakh = Rs. 2,00,000
      { year: 'a2', fy: '2024-25', value: 150000, raw: '1.50', cell: 'C12', mult: 100000 }, // 1.5 lakh = Rs. 1,50,000
    ]]);
  });
});

// ---- Orchestrator 21's code review of 0bb392d: each point a test, each figure worked by hand ----
describe('Orchestrator 21 on 0bb392d: Excel shows a cell divided by its thousands (M1)', () => {
  // Formats: 2 is #,##0, (thousands), 3 is #,##0.00,, (millions), 4 writes Dr or Cr in place of the sign.
  const styles = `<styleSheet ${NS}><numFmts count="3"><numFmt numFmtId="167" formatCode="#,##0,"/><numFmt numFmtId="168" formatCode="#,##0.00,,"/><numFmt numFmtId="169" formatCode="0.00&quot; Dr&quot;;0.00&quot; Cr&quot;"/></numFmts>`
    + '<cellXfs count="5"><xf numFmtId="0"/><xf numFmtId="4" applyNumberFormat="1"/><xf numFmtId="167" applyNumberFormat="1"/><xf numFmtId="168" applyNumberFormat="1"/><xf numFmtId="169" applyNumberFormat="1"/></cellXfs></styleSheet>';
  const scaled = (unit: string, s: number, by: number) => bs<X>(unit, L, [90, 84], A, [90, 84]).map((row) => row.map((v) => typeof v === 'number' ? { s, v: v * by } : v));
  it("reads 20000 shown as 20 under ‘(₹ in '000)’ as ₹20,000, not ₹2,00,00,000", async () => {
    // Share capital holds 20,000 and shows 20 (#,##0, divides by 1,000); 20 × ₹1,000 = ₹20,000. Total 90 shown: 90,000.
    const bytes = await book({ sheet: rowsXml(scaled("(₹ in '000)", 2, 1000)), styles });
    expect((await bookOf('statements.xlsx', bytes)).sheets[0].cells.find((c) => c.r === 5 && c.c === 1)).toMatchObject({ v: 20, frac: 0 });
    const r = await readBook(bytes);
    expect(fig(r, 'capital')).toBe(20000);
    expect(fig(r, 'reserves')).toBe(30000); // 30 × 1,000
    expect(check(r, 'liabilities')).toMatchObject({ state: 'ties', diff: 0 }); // 20 + 30 + 15 + 12 + 8 + 5 = 90 thousand
  });
  it('reads 2,00,00,000 shown as 20.00 under ‘(₹ in million)’ as 20 million', async () => {
    // #,##0.00,, divides by 10,00,000: 2,00,00,000 shows 20.00; 20 × ₹10,00,000 = ₹2,00,00,000.
    const r = await readBook(await book({ sheet: rowsXml(scaled('(₹ in million)', 3, 1_000_000)), styles }));
    expect(fig(r, 'capital')).toBe(20000000);
    expect(check(r, 'assets')).toMatchObject({ state: 'ties', diff: 0 });
  });
  it('reads Dr and Cr written by a cell’s format as its sign (m2)', async () => {
    // Reserves 35 L, and the profit and loss account 5.00 shown "5.00 Dr" (a debit balance on the liabilities side):
    // 35 − 5 = 30 L. Liabilities 20 + 30 + 15 + 12 + 8 + 5 = 90.
    const rows = bs<X>('(₹ in lakh)', [L[0], ['Reserves and surplus', 35, 25], ['Profit and loss account', { s: 4, v: 5 }, '-'], ...L.slice(2)], [90, 84], A, [90, 84]);
    const r = await readBook(await book({ sheet: rowsXml(rows), styles }));
    expect(fig(r, 'reserves')).toBe(3000000);
    expect(check(r, 'liabilities')).toMatchObject({ state: 'ties', diff: 0 });
  });
});

describe('Orchestrator 21 on 0bb392d: a statement split over sheets (M2)', () => {
  const pl = (name: string, title: string, lines: V[][]) => sheet(name, [[TITLE], [title], ['(₹ in lakh)'], ['Particulars', '31-03-2026'], ...lines]);
  const NIL_PL = ['otherIncome', 'otherDirect', 'depreciation', 'wcInterest', 'tlInterest', 'tax'].map((h) => `a3:${h}`);
  it('reads a trading account and a profit and loss account as one statement', () => {
    // Sales 100 − purchases 60 − salaries 10 − rent 5 = 25 L, the net profit printed on the second sheet.
    const r = readSheets([
      pl('Trading account', 'Trading account for the year ended 31 March 2026', [['Sales', 100], ['Purchases', 60], ['Gross profit', 40]]),
      pl('Profit and loss account', 'Profit and loss account for the year ended 31 March 2026', [['Gross profit', 40], ['Salaries', 10], ['Rent', 5], ['Net profit', 25]]),
    ], { nil: NIL_PL });
    expect(r.notes.some((n) => /repeats/.test(n))).toBe(false);
    expect(fig(r, 'sales')).toBe(10000000);
    expect(fig(r, 'employees')).toBe(1000000);
    expect(check(r, 'profit')).toMatchObject({ state: 'ties', diff: 0 });
  });
  it('leaves out a sheet that repeats one, holds its checks while it alone gives a head, and never says that head nil', () => {
    // The second sheet prints the same totals and adds loans from directors 3 L: a copy, not a part. Promoters' loans are
    // given only by the copy, so they are never nil, and the liabilities wait for the borrower to keep one sheet.
    const copy = sheet('Balance sheet (2)', bs('(₹ in lakh)', [...L, ['Unsecured loans from directors', 3, 3]], [93, 87], A, [93, 87]));
    const r = readSheets([sheet('Balance sheet', BASE as V[][]), copy], { nil: NIL });
    expect(r.notes).toContain('Sheet ‘Balance sheet (2)’ repeats sheet ‘Balance sheet’ for the same statement and year, so its figures for them are left out.');
    expect(fig(r, 'capital')).toBe(2000000); // read once: 20 L
    expect(r.figures.some((f) => f.head === 'promoterLoans' && f.year === 'a3')).toBe(false);
    expect(check(r, 'liabilities')).toMatchObject({ state: 'waits', waits: ['sheet ‘Balance sheet (2)’ (it repeats ‘Balance sheet’: keep one of them in the file)'] });
  });
  it('lets the checks stand when the copy adds only a head outside them, and still never says that head nil', () => {
    // The copy repeats the profit and loss account and adds drawings 2 L, which no check sums: the profit still ties at
    // 100 − 60 − 10 − 5 = 25 L, and drawings, given only by the copy, are not taken as nil though the borrower ticked nil.
    const lines: V[][] = [['Sales', 100], ['Purchases', 60], ['Salaries', 10], ['Rent', 5], ['Net profit', 25]];
    const title = 'Profit and loss account for the year ended 31 March 2026';
    const r = readSheets([pl('Profit and loss account', title, lines), pl('P&L (2)', title, [...lines, ['Drawings', 2]])], { nil: [...NIL_PL, 'a3:drawings'] });
    expect(r.notes.some((n) => /‘P&L \(2\)’ repeats/.test(n))).toBe(true);
    expect(check(r, 'profit')).toMatchObject({ state: 'ties', diff: 0 });
    expect(r.figures.some((f) => f.head === 'drawings' && f.year === 'a3')).toBe(false);
  });
});

describe('Orchestrator 21 on 0bb392d: merges cost no more than the cells read (M3)', () => {
  // 100 × 100 text cells and a statement's few figures: the merges below took 4 s and, at the limits, nearly an hour.
  const text: SheetCell[] = Array.from({ length: 10000 }, (_, i) => ({ r: 20 + Math.floor(i / 100), c: Math.floor(i % 100), v: 'x' }));
  const base = sheet('Balance sheet', BASE as V[][]);
  it('5,000 copies of one merge over the text', () => {
    const merges = Array.from({ length: 5000 }, () => ({ r0: 20, c0: 0, r1: 119, c1: 99 }));
    const t = Date.now();
    const r = readSheets([{ ...base, cells: [...base.cells, ...text], merges }], { nil: NIL });
    expect(Date.now() - t).toBeLessThan(1500);
    expect(fig(r, 'capital')).toBe(2000000);
  });
  it('5,000 different merges over the text', () => {
    const merges = Array.from({ length: 5000 }, (_, i) => ({ r0: 20, c0: 0, r1: 119 - (i % 90), c1: 99 - Math.floor(i / 90) }));
    const t = Date.now();
    readSheets([{ ...base, cells: [...base.cells, ...text], merges }], { nil: NIL });
    expect(Date.now() - t).toBeLessThan(1500);
  });
});

describe('Orchestrator 21 on 0bb392d: a deduction in brackets is still taken off (S1)', () => {
  it('debtors less a provision printed in brackets', () => {
    // 18.50 − 0.50 = 18.00 L; 17.50 − 0.50 = 17.00 L. Assets 40 + 20 + 18 + 7 + 5 = 90.
    const r = read(bs('(₹ in lakh)', L, [90, 84], [A[0], A[1], ['Sundry debtors', 18.5, 17.5], ['Less: Provision', -0.5, -0.5], A[3], A[4]], [90, 84]));
    expect(fig(r, 'debtors')).toBe(1800000);
    expect(check(r, 'assets')).toMatchObject({ state: 'ties', diff: 0 });
  });
  it('the gross block less its depreciation in brackets', () => {
    // 60.00 − 20.00 = 40.00 L of net block; assets 40 + 20 + 18 + 7 + 5 = 90.
    const r = read(bs('(₹ in lakh)', L, [90, 84], [['Gross block', 60, 55], ['Less: Acc. dep.', -20, -17], ...A.slice(1)], [90, 84]));
    expect(fig(r, 'netBlock')).toBe(4000000);
    expect(check(r, 'assets')).toMatchObject({ state: 'ties', diff: 0 });
  });
  it('closing stock in brackets in a trading account', () => {
    // Purchases 70 − closing stock 20 = 50 L of materials; 100 − 50 − 10 − 5 = 35 L of net profit.
    const s = sheet('Profit and loss', [[TITLE], ['Profit and loss account for the year ended 31 March 2026'], ['(₹ in lakh)'], ['Particulars', '31-03-2026'],
      ['Sales', 100], ['Purchases', 70], ['Closing stock', -20], ['Salaries', 10], ['Rent', 5], ['Net profit', 35]]);
    const r = readSheets([s], { nil: ['otherIncome', 'otherDirect', 'depreciation', 'wcInterest', 'tlInterest', 'tax'].map((h) => `a3:${h}`) });
    expect(fig(r, 'materials')).toBe(5000000);
    expect(check(r, 'profit')).toMatchObject({ state: 'ties', diff: 0 });
  });
});

describe('Orchestrator 21 on 0bb392d: a figure as text is read, or held, never nil (S2, m1)', () => {
  // Reserves 35 L and a debit balance of 5 L in the profit and loss account: 35 − 5 = 30 L; liabilities 90.
  const withPl = (pl: V, tail: V[] = []) => bs('(₹ in lakh)', [L[0], ['Reserves and surplus', 35, 25], ['Profit and loss account', pl, ...tail], ...L.slice(2)], [90, 84], A, [90, 84]);
  it.each(['−₹5.00', '-Rs. 5', '- 5.00', '(₹ 5.00)', 'Dr 5', '(Dr) 5', 'Dr. 5.00', '5.00/-  Dr'])('reads ‘%s’ as minus 5 L', (t) => {
    const r = read(withPl(t, ['-']));
    expect(fig(r, 'reserves')).toBe(3000000);
    expect(check(r, 'liabilities').state).toBe('ties');
  });
  it('reads Dr in its own cell after the figure (m1)', () => {
    const rows = withPl(5, ['Dr', '-']).map((row) => row.length === 3 && row[0] === 'Particulars' ? ['Particulars', '31-03-2026', '', '31-03-2025'] : row.length === 3 && typeof row[0] === 'string' && row[0] !== 'Particulars' ? [row[0], row[1], '', row[2]] : row);
    const r = read(rows);
    expect(fig(r, 'reserves')).toBe(3000000);
    expect(check(r, 'liabilities')).toMatchObject({ state: 'ties', diff: 0 });
  });
  it('holds a figure written as text it cannot read, and refuses nil for it', () => {
    const r = read(bs('(₹ in lakh)', [L[0], ['Reserves and surplus', '30..00', 25], ...L.slice(2)], [90, 84], A, [90, 84]), { nil: [...NIL, 'a3:reserves'] });
    expect(r.unread).toContainEqual(expect.objectContaining({ cell: 'B7', head: 'reserves', why: 'text' }));
    expect(r.figures.some((f) => f.head === 'reserves' && f.year === 'a3')).toBe(false);
    expect(check(r, 'liabilities').state).toBe('waits');
    expect(r.notes.some((n) => /B7: a figure written as text that could not be read/.test(n))).toBe(true);
  });
  it('holds a line with two figures for one year, and refuses nil for it', () => {
    // No year over the columns: the sheet's one year, 2026, is every figure's, and share capital prints two.
    const s = sheet('Balance sheet', [[TITLE], ['Balance sheet as at 31 March 2026'], ['(₹ in lakh)'], ['Equity and liabilities'], ['Share capital', 10, 20], ['Reserves and surplus', 30], ['Total', 50]]);
    const r = readSheets([s], { nil: ['a3:capital'] });
    expect(r.unread).toContainEqual(expect.objectContaining({ head: 'capital', why: 'twice' }));
    expect(r.figures.some((f) => f.head === 'capital' && f.year === 'a3')).toBe(false);
    expect(check(r, 'liabilities').state).toBe('waits');
  });
  it('says each cell not read once on the page: under its year, never again among the notes', () => {
    // The page leaves out of its notes each one it says under a year (site/src/cma/said.ts). Every note on a cell not read
    // must match it, whatever the reason, or the borrower reads the same cell twice (found on the walk).
    const text = read(bs('(₹ in lakh)', [L[0], ['Reserves and surplus', '30..00', 25], ...L.slice(2)], [90, 84], A, [90, 84]));
    const twice = readSheets([sheet('Balance sheet', [[TITLE], ['Balance sheet as at 31 March 2026'], ['(₹ in lakh)'], ['Equity and liabilities'], ['Share capital', 10, 20], ['Reserves and surplus', 30], ['Total', 50]])]);
    const notes = [...text.notes, ...twice.notes].filter((n) => /not read/.test(n));
    expect(notes).toHaveLength(2);
    for (const n of notes) expect(n).toMatch(SAID_BESIDE);
  });
  it('keeps a numbering beside a heading as words', () => {
    const r = read(bs('(₹ in lakh)', [['1.', "Shareholders' funds"], ...L], [90, 84], A, [90, 84]));
    expect(r.unread).toEqual([]);
    expect(check(r, 'liabilities')).toMatchObject({ state: 'ties', diff: 0 });
  });
});

describe('Orchestrator 21 on 0bb392d: a group whose parts do not add up counts once (S4)', () => {
  it('current liabilities 13 over creditors 8 and duties 4 stay 13 of other current liabilities', () => {
    // 8 + 4 = 12, not 13: the line counts as printed. Liabilities 20 + 30 + 15 + 12 + 13 = 90, creditors said nil.
    const r = read(bs('(₹ in lakh)', [...L.slice(0, 4), ['Current liabilities', 13, 11], ['   Sundry creditors', 8, 7], ['   Duties and taxes', 4, 4]], [90, 84], A, [90, 84]), { nil: [...NIL, 'a3:creditors', 'a2:creditors'] });
    expect(fig(r, 'otherCl')).toBe(1300000);
    expect(r.figures.find((f) => f.head === 'creditors' && f.year === 'a3')).toMatchObject({ value: 0, nil: true }); // as the borrower said, never 8
    expect(check(r, 'liabilities')).toMatchObject({ state: 'ties', diff: 0 });
  });
});

describe('Orchestrator 21 on 0bb392d: Cr asked wherever it is written (S5)', () => {
  it('a lakh sheet whose figures all say Cr is asked what Cr means', () => {
    const cr = (rows: V[][]) => rows.map(([l, a, b]) => [l, `${a} Cr`, `${b} Cr`]);
    const r = read(bs('(₹ in lakh)', cr(L), ['90 Cr', '84 Cr'], cr(A), ['90 Cr', '84 Cr']));
    expect(r.sheets[0]).toMatchObject({ crAsks: true, used: false, asked: true });
    expect(unitAsked(r.sheets[0])).toBe(true);
  });
});

describe('Orchestrator 21 on 0bb392d: a provision for doubtful debts is the debtors’ (S6)', () => {
  it('under a Less: of its own row', () => {
    // 18.50 − 0.50 = 18.00 L; 17.50 − 0.50 = 17.00 L. Assets 40 + 20 + 18 + 7 + 5 = 90.
    const r = read(bs('(₹ in lakh)', L, [90, 84], [A[0], A[1], ['Sundry debtors', 18.5, 17.5], ['Less:'], ['Provision for doubtful debts', 0.5, 0.5], A[3], A[4]], [90, 84]));
    expect(fig(r, 'debtors')).toBe(1800000);
    expect(fig(r, 'otherCl')).toBe(500000); // the liabilities' own 5 L, nothing added
    expect(check(r, 'assets')).toMatchObject({ state: 'ties', diff: 0 });
  });
  it('on the assets side with no Less', () => {
    const r = read(bs('(₹ in lakh)', L, [90, 84], [A[0], A[1], ['Sundry debtors', 18.5, 17.5], ['Provision for doubtful debts', 0.5, 0.5], A[3], A[4]], [90, 84]));
    expect(fig(r, 'debtors')).toBe(1800000);
    expect(check(r, 'assets')).toMatchObject({ state: 'ties', diff: 0 });
  });
});

describe('Orchestrator 21 on 0bb392d: a tab-separated file whose title has no tab (m3)', () => {
  it('reads 20,00,000 as twenty lakh, not as three cells', async () => {
    // Rupees, tab-separated; share capital 20,00,000 and reserves 30,00,000: 50,00,000 of liabilities.
    const txt = [TITLE, 'Balance sheet as at 31 March 2026', '(Amount in ₹)', 'Particulars\t31-03-2026', 'Equity and liabilities', 'Share capital\t20,00,000', 'Reserves and surplus\t30,00,000', 'Total\t50,00,000'].join('\n');
    const b = await bookOf('statements.txt', new TextEncoder().encode(txt));
    expect(b.sheets[0].cells.find((c) => c.v === 'Share capital')).toBeDefined();
    const r = readSheets(b.sheets, { units: { [b.sheets[0].name]: 1 } });
    expect(fig(r, 'capital')).toBe(2000000);
    expect(fig(r, 'reserves')).toBe(3000000);
  });
});

// ---- Orchestrator 21's preview walk of 0bb392d: each point a test, each figure worked by hand ----
describe('Orchestrator 21’s walk of 0bb392d', () => {
  // unplaced.csv, rebuilt from the walk's words: the base balance sheet in lakh with a 2 L line the reader does not know
  // among the liabilities, 2025-26 2 L and 2024-25 nil. Liabilities 20 + 30 + 15 + 12 + 8 + 5 + 2 = 92 and
  // 20 + 25 + 18 + 10 + 7 + 4 + 0 = 84; assets 40 + 20 + 18 + 7 + 7 = 92 and 38 + 18 + 17 + 6 + 5 = 84.
  const text = [TITLE, 'Balance sheet as at 31 March 2026', '(₹ in lakh)', 'Particulars,31-03-2026,31-03-2025', 'Equity and liabilities',
    'Share capital,20,20', 'Reserves and surplus,30,25', 'Long-term borrowings,15,18', 'Short-term borrowings,12,10', 'Trade payables,8,7',
    'Other current liabilities,5,4', 'Widget fund,2,0', 'Total equity and liabilities,92,84', 'Assets', '"Property, plant and equipment",40,38',
    'Inventories,20,18', 'Trade receivables,18,17', 'Cash and cash equivalents,7,6', 'Other current assets,7,5', 'Total assets,92,84'].join('\n');
  const PL = ['sales', 'otherIncome', 'tax'];
  const csv = async (opts: SheetOptions = {}) =>
    readSheets((await bookOf('unplaced.csv', new TextEncoder().encode(text))).sheets, { ...opts, nil: [...NIL, ...PL.flatMap((h) => [`a3:${h}`, `a2:${h}`]), ...(opts.nil ?? [])] });
  const widget = (r: SheetRead) => r.unplaced.find((u) => u.label === 'Widget fund')!;

  it('W1: a line among the liabilities placed under a profit and loss head is refused, and the account stays absent', async () => {
    const key = widget(await csv()).key;
    for (const head of ['sales', 'otherIncome'] as const) {
      const r = await csv({ as: { [key]: head } });
      for (const y of ['a3', 'a2']) expect(check(r, 'profit', y), `${head} ${y}`).toMatchObject({ state: 'missing', none: 'pl' });
      expect(r.figures.filter((f) => (PL as string[]).includes(f.head)), head).toEqual([]);
      expect(widget(r).waits, head).toBe(true);
      expect(check(r, 'liabilities').state, head).toBe('waits');
    }
    // Placed where it belongs, the liabilities tie: other current liabilities 5 + 2 = 7 L, the sum 92 L.
    const placed = await csv({ as: { [key]: 'otherCl' } });
    expect(fig(placed, 'otherCl')).toBe(700000);
    expect(check(placed, 'liabilities')).toMatchObject({ state: 'ties', sum: 9200000 });
  });
  it('W1: offers a line among the liabilities the balance sheet’s heads alone, the liabilities first, drawings last', async () => {
    expect(widget(await csv())).toMatchObject({ kind: 'bs', side: 'l', heads: [
      'capital', 'reserves', 'promoterLoans', 'termLoans', 'tlDue12', 'bankWc', 'creditors', 'otherCl',
      'netBlock', 'nonCurrent', 'stock', 'debtors', 'cash', 'otherCa', 'drawings'] });
  });
  it('W1: a line from a sheet of neither statement, placed as sales, does not make a profit and loss account', async () => {
    // A stock list in lakh beside the balance sheet, a sheet of neither statement: its one line, 2 L, placed as sales by
    // the borrower. The sales figure stands as placed (2 × 1,00,000), but no other profit and loss head is taken as nil
    // and its check is not run.
    const book = (await bookOf('unplaced.csv', new TextEncoder().encode(text))).sheets;
    const list = sheet('Stock list', [['(₹ in lakh)'], ['Particulars', '31-03-2026', '31-03-2025'], ['Widgets on hand', 2, 1]]);
    const first = readSheets([...book, list], { nil: NIL });
    const line = first.unplaced.find((u) => u.label === 'Widgets on hand')!;
    expect(line.kind).toBeUndefined();
    expect(line.heads).toHaveLength(25);
    expect(line.heads).toContain('sales');
    const r = readSheets([...book, list], { nil: [...NIL, 'a3:otherIncome', 'a3:tax'], as: { [line.key]: 'sales', [widget(first).key]: 'otherCl' } });
    expect(fig(r, 'sales')).toBe(200000);
    expect(r.figures.filter((f) => f.nil && (f.head === 'otherIncome' || f.head === 'tax'))).toEqual([]);
    expect(check(r, 'profit')).toMatchObject({ state: 'missing', none: 'pl' });
  });

  // A profit and loss account in lakh that prints its profit before tax: sales 100, materials 40, employees 20, tax 10.
  // Worked: 100 − 40 − 20 = 40 before tax; 40 − 10 = 30 after it.
  const pl = (lines: V[][]) => readSheets([sheet('Profit and loss', [[TITLE], ['Statement of profit and loss for the year ended 31 March 2026'], ['(₹ in lakh)'],
    ['Particulars', '31-03-2026'], ['Revenue from operations', 100], ['Cost of materials consumed', 40], ['Employee benefits expense', 20], ...lines])],
  { nil: ['otherIncome', 'otherDirect', 'sga', 'depreciation', 'wcInterest', 'tlInterest'].map((h) => `a3:${h}`) });
  it('W4: a printed profit before tax is checked when no profit after tax is printed', () => {
    const r = pl([['Profit before tax', 40], ['Tax expense', 10]]);
    expect(check(r, 'profit')).toMatchObject({ state: 'ties', sum: 4000000, printed: 4000000, diff: 0, what: 'The profit before tax worked from the heads ties to the one printed' });
    expect(fig(r, 'tax')).toBe(1000000); // read, and left out of the check before tax
    // Printed 41 against 40 worked: 1 L short, more than the room (four figures and the total, each half a paisa of
    // a lakh written to two decimals, 5 × Rs. 500 = Rs. 2,500).
    expect(check(pl([['Profit before tax', 41], ['Tax expense', 10]]), 'profit')).toMatchObject({ state: 'differs', diff: -100000 });
    // "Profit/(Loss) before tax" reads the same.
    expect(check(pl([['Profit/(Loss) before tax', 40], ['Tax expense', 10]]), 'profit').state).toBe('ties');
  });
  it('W4: the profit after tax is checked where both are printed, and its words say "for the year"', () => {
    const r = pl([['Profit before tax', 40], ['Tax expense', 10], ['Profit for the year', 30]]);
    expect(check(r, 'profit')).toMatchObject({ state: 'ties', sum: 3000000, printed: 3000000, what: 'The profit worked from the heads ties to the profit printed' });
    expect(check(pl([['Tax expense', 10]]), 'profit').missing).toEqual(['the printed profit (or loss) for the year']);
  });
  it('W3: a cell that names its own unit says so, and the page adds none', () => {
    // "20.00 Cr" on a lakh sheet with Cr taken as crore: the cell says crore itself. As credit, it says lakh by its sheet.
    const crRows = bs('(₹ in lakh)', [['Share capital', '20.00 Cr', 20], ...L.slice(1)], [90, 84], A, [90, 84]);
    const ref = (cr: CrMeans) => read(crRows, { cr: { 'Balance sheet': cr } }).figures.find((f) => f.head === 'capital' && f.year === 'a3')!.at[0];
    expect(ref('crore')).toMatchObject({ raw: '20.00 Cr', mult: 10000000, own: true });
    expect(ref('credit').own).toBeUndefined();
    expect(fig(read(rows())!, 'capital')).toBe(2000000);
  });
  const rows = () => bs('(₹ in lakh)', L, [90, 84], A, [90, 84]);
  it('W5: a sheet’s units say the one word its header names', () => {
    expect(read(rows()).sheets[0]).toMatchObject({ from: 'sheet', word: 'lakh', header: 'lakh' });
    expect(read(bs('(Rs. in lacs)', L, [90, 84], A, [90, 84])).sheets[0].header).toBe('lakh');
    expect(read(bs(null, L, [90, 84], A, [90, 84])).sheets[0].header).toBeUndefined();
  });
});

// ---- Orchestrator 22's code review of cb2725c: each point a test, each figure worked by hand ----
describe('Orchestrator 22 on cb2725c', () => {
  // Reserves 35 L and a debit balance of 5 L in the profit and loss account: 35 − 5 = 30 L, never 35 + 5 = 40 L.
  // Liabilities 20 + 30 + 15 + 12 + 8 + 5 = 90.
  const withPl = (pl: V, tail: V[] = []) => bs('(₹ in lakh)', [L[0], ['Reserves and surplus', 35, 25], ['Profit and loss account', pl, ...tail], ...L.slice(2)], [90, 84], A, [90, 84]);
  it.each(['(5.00) Dr', 'Dr (5.00)', '-5.00 Dr', '(5.00) Dr.'])('N1: reads ‘%s’ as a debit of 5 L, the minus and the Dr one sign', (t) => {
    const r = read(withPl(t, ['-']));
    expect(fig(r, 'reserves')).toBe(3000000);
    expect(check(r, 'liabilities')).toMatchObject({ state: 'ties', diff: 0 });
  });
  it('N1: reads −5 with Dr in the next cell as a debit of 5 L', () => {
    const rows = withPl(-5, ['Dr', '-']).map((row) => row.length === 3 && row[0] === 'Particulars' ? ['Particulars', '31-03-2026', '', '31-03-2025'] : row.length === 3 && typeof row[0] === 'string' && row[0] !== 'Particulars' ? [row[0], row[1], '', row[2]] : row);
    const r = read(rows);
    expect(fig(r, 'reserves')).toBe(3000000);
    expect(check(r, 'liabilities')).toMatchObject({ state: 'ties', diff: 0 });
  });

  it('N3: an indented Less: Provision for doubtful debts is taken off the debtors above it', () => {
    // 18.50 − 0.50 = 18.00 L and 17.50 − 0.50 = 17.00 L. Assets 40 + 20 + 18 + 7 + 5 = 90 and 38 + 18 + 17 + 6 + 5 = 84.
    const r = read(bs('(₹ in lakh)', L, [90, 84], [A[0], A[1], ['Trade receivables', 18.5, 17.5], ['    Less: Provision for doubtful debts', 0.5, 0.5], A[3], A[4]], [90, 84]));
    expect(fig(r, 'debtors')).toBe(1800000);
    expect(fig(r, 'debtors', 'a2')).toBe(1700000);
    for (const y of ['a3', 'a2']) expect(check(r, 'assets', y), y).toMatchObject({ state: 'ties', diff: 0 });
  });
  it('N3: an indented Less: Accumulated depreciation is taken off the gross block above it', () => {
    // 60 − 20 = 40 L and 56 − 18 = 38 L of net block; assets 90 and 84 as in the base.
    const r = read(bs('(₹ in lakh)', L, [90, 84], [['Gross block', 60, 56], ['    Less: Accumulated depreciation', 20, 18], ...A.slice(1)], [90, 84]));
    expect(fig(r, 'netBlock')).toBe(4000000);
    expect(fig(r, 'netBlock', 'a2')).toBe(3800000);
    for (const y of ['a3', 'a2']) expect(check(r, 'assets', y), y).toMatchObject({ state: 'ties', diff: 0 });
  });

  it('N2: a details sheet sharing half its heads with the balance sheet is a repeat, never counted twice', () => {
    // Trade payables 8 L on both sheets: 8 L once, not 8 + 8 = 16 L. The loans from directors only the details give.
    const details = sheet('Details', [[TITLE], ['Balance sheet as at 31 March 2026'], ['(₹ in lakh)'], ['Particulars', '31-03-2026', '31-03-2025'], ['Trade payables', 8, 7], ['Unsecured loans from directors', 6, 5]]);
    const r = readSheets([sheet('Balance sheet', bs('(₹ in lakh)', L, [90, 84], A, [90, 84])), details], { nil: NIL });
    expect(fig(r, 'creditors')).toBe(800000);
    expect(JSON.stringify(r)).toContain('it repeats ‘Balance sheet’');
  });

  it('N4: a format writing Dr above nil and nothing below shows a credit without its minus', async () => {
    // 0.00" Dr";0.00: the liabilities held as credits (below nil) show 20.00, the assets as debits "40.00 Dr".
    // Share capital 20 L; liabilities 90 and assets 90 as in the base.
    const styles = `<styleSheet ${NS}><numFmts count="1"><numFmt numFmtId="170" formatCode="0.00&quot; Dr&quot;;0.00"/></numFmts>`
      + '<cellXfs count="2"><xf numFmtId="0"/><xf numFmtId="170" applyNumberFormat="1"/></cellXfs></styleSheet>';
    const as = (rows: V[][], by: number): X[][] => rows.map(([l, ...v]) => [l, ...v.map((n) => ({ s: 1, v: by * (n as number) }))]);
    const r = await readBook(await book({ sheet: rowsXml(bs<X>('(₹ in lakh)', as(L, -1), [90, 84], as(A, 1), [90, 84])), styles }));
    expect(fig(r, 'capital')).toBe(2000000);
    expect(fig(r, 'netBlock')).toBe(4000000);
    for (const id of ['liabilities', 'assets']) expect(check(r, id), id).toMatchObject({ state: 'ties', diff: 0 });
  });

  it('N5: merges past the cells read here are said, not passed over', () => {
    const keep = READ_SHEET.maxCells;
    try {
      // 48 cells, under 100; each merge from A1 walks 16 rows × 4 cells = 64, so two walk 128, past 100.
      Object.assign(READ_SHEET, { maxCells: 100 });
      const base = sheet('Balance sheet', bs('(₹ in lakh)', L, [90, 84], A, [90, 84]));
      const one = readSheets([{ ...base, merges: [{ r0: 0, c0: 0, r1: 200, c1: 2 }] }], { nil: NIL });
      expect(one.notes.join(' ')).not.toContain('more merged cells');
      const two = readSheets([{ ...base, merges: [{ r0: 0, c0: 0, r1: 200, c1: 2 }, { r0: 0, c0: 0, r1: 201, c1: 2 }] }], { nil: NIL });
      expect(two.notes).toContain('Sheet ‘Balance sheet’ has more merged cells than are read here, so a heading over merged cells may be read in its first cell only. Unmerge them in Excel, save the file, and choose it again.');
    } finally { Object.assign(READ_SHEET, { maxCells: keep }); }
  });
});
