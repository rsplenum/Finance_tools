/**
 * The Excel copy's formulas (D-DOC-40, Rahul 22-12-2026): each is a proof of a figure already on its sheet, and none works
 * a projection out.
 *  - Every workbook this site writes holds only proofs: a check (a total against its lines, a ratio against its two
 *    sides, a balance carried forward), a side's total on the ratio workings, or a ratio as one cell over another.
 *  - Each comes to the figure the engine stored beside it, worked here from the sheet's own numbers by a reader that is
 *    not our writer (scripts/read-doc.mjs, over JSZip), and a second time from the cells read-excel-file reads.
 *  - Anything else is caught: a constant, another function, another sheet, a cell with no number, a figure that the
 *    formula does not come to.
 *  - The PDF and the Word copy know nothing of it: no check row and no ratio workings on paper.
 */
import { describe, expect, it } from 'vitest';
import { docText, once, type Doc } from '../site/src/doc/doc';
import { CHECKS_HEAD } from '../site/src/doc/proofs';
import { xlsxOf } from '../site/src/doc/xlsx';
import { zip } from '../site/src/doc/zip';
import { reportSample } from '../site/src/guide/samples';
import { carriedCase } from '../site/src/report/carry';
import { reportDoc } from '../site/src/report/document';
import { REPORT_EXAMPLES } from '../site/src/report/examples';
import { preview, type ReportState } from '../site/src/report/model';
import { WORKINGS } from '../site/src/report/paper';
import { formulaParts, proofs, workbook } from '../scripts/read-doc.mjs';
import { papers } from './papers';

const TODAY = '2026-12-14', DAY = new Date(`${TODAY}T10:00:00`);
const named = (s: ReportState, name: string): ReportState => ({ ...s, doc: { ...s.doc, name: s.doc.name || name, address: s.doc.address || 'Pune', lender: 'Example Bank' } });
const REPORTS: [string, () => Doc][] = [
  ['the sample report: seven years, a moratorium, a working-capital limit', () => reportSample(DAY).doc],
  ['the restaurant: five years', () => { const s = named(REPORT_EXAMPLES.find((e) => e.case.id === 'restaurant')!.make(DAY), 'Example Restaurant'); return reportDoc(s, preview(s), TODAY)!; }],
  ['ten years of projections, a benchmark missed', () => { const s = named({ ...carriedCase('cgtmse', '?years=10', DAY) }, 'Kiran Packaging'); return reportDoc(s, preview(s), TODAY)!; }],
];

type Sheet = { sheet: string; data: (string | number | boolean | Date | null)[][] };
const sheetOf = (book: Sheet[], name: string) => { const s = book.find((x) => x.sheet === name); expect(s, `the sheet ${name}`).toBeDefined(); return s!.data; };
const col = (letters: string) => [...letters].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;
/** A cell of a sheet as read-excel-file gives it, by its name ("B13"). */
const at = (data: Sheet['data'], ref: string) => { const m = /^([A-Z]+)(\d+)$/.exec(ref)!; return data[Number(m[2]) - 1]?.[col(m[1])]; };

describe('every workbook this site writes: its formulas are proofs, each coming to the engine’s figure beside it', () => {
  const all: [string, () => Doc][] = [...papers().map(([name, doc]): [string, () => Doc] => [name, () => doc]), ...REPORTS];
  it('the list is the papers the other tests read, and the three reports', () => { expect(all.length).toBeGreaterThan(REPORTS.length + 10); });
  it.each(all)('%s', async (_name, make) => {
    const bytes = xlsxOf(make(), DAY), found = await proofs(bytes);
    expect(await formulaParts(bytes)).toEqual([]);
    expect(found.filter((p) => p.why)).toEqual([]);
    // A check's stored figure is nil; a total's and a ratio's is the engine's own, never left for Excel to fill.
    for (const p of found) expect(p.value, `${p.sheet} ${p.cell}`).toEqual(p.kind === 'check' ? 0 : expect.any(Number));
  });
});

describe('the sample report’s workbook, sheet by sheet', () => {
  const doc = reportSample(DAY).doc, bytes = xlsxOf(doc, DAY);
  const read = async () => ({ found: await proofs(bytes), book: (await workbook(bytes)) as Sheet[] });

  it('the balance sheet: every total against its lines and assets against liabilities, in each of the seven years', async () => {
    const { found, book } = await read(), b = sheetOf(book, 'Annexure B'), here = found.filter((p) => p.sheet === 'Annexure B');
    const head = b.findIndex((r) => r[0] === CHECKS_HEAD);
    expect(head).toBeGreaterThan(0);
    const labels = b.slice(head + 1).map((r) => r[0]).filter(Boolean);
    expect(labels).toEqual(['Net worth: against its lines', 'Total liabilities: against its lines', 'Net fixed assets: against its lines', 'Total assets: against its lines', 'Total assets: against total liabilities']);
    expect(here.length).toBe(5 * 7);
    expect(here.every((p) => p.kind === 'check' && p.value === 0 && p.worked === 0)).toBe(true);
    // A second route, from the cells read-excel-file reads: total liabilities are net worth and the three kinds of debt.
    const row = (label: string) => b.find((r) => r[0] === label)!.slice(1, 8) as number[];
    const [worth, loan, wc, creditors, liabilities, assets] = ['Net worth', 'Term loan', 'Working-capital loan', 'Creditors', 'Total liabilities', 'Total assets'].map(row);
    for (let y = 0; y < 7; y++) { expect(worth[y] + loan[y] + wc[y] + creditors[y]).toBe(liabilities[y]); expect(assets[y]).toBe(liabilities[y]); }
    // The statement's own figures stay plain numbers: no formula stands in a line or a total.
    const cells = new Set(here.map((p) => Number(/\d+$/.exec(p.cell)![0])));
    expect(Math.min(...cells)).toBeGreaterThan(head + 1);
  });

  it('profit and loss, cash flow, the DSCR and the working capital carry their checks too', async () => {
    const { found, book } = await read();
    const said = (sheet: string) => { const d = sheetOf(book, sheet), h = d.findIndex((r) => r[0] === CHECKS_HEAD); return h < 0 ? [] : d.slice(h + 1).map((r) => r[0]).filter((x) => typeof x === 'string' && /: /.test(x)); };
    expect(said('Annexure A')).toEqual(['Profit before interest, depreciation and tax: against its lines', 'Profit before tax: against its lines', 'Profit after tax: against its lines']);
    expect(said('Annexure C')).toEqual(['Total sources: against its lines', 'Total uses: against its lines', 'Net cash flow: against total sources less total uses', 'Closing cash and bank balance: against the opening balance and net cash flow', 'Opening cash and bank balance: against the closing balance of the previous year']);
    expect(said('Annexure D').slice(0, 5)).toEqual(['Cash available (A): against its lines', 'Debt service (B): against its lines', 'DSCR: against A ÷ B', 'Cash available (A): against the sum of its years', 'Debt service (B): against the sum of its years']);
    // Cash at the start has no year before it in the first column: six checks, not seven.
    expect(found.filter((p) => p.sheet === 'Annexure C').length).toBe(4 * 7 + 6);
    for (const sheet of ['Annexure A', 'Annexure C', 'Annexure D', 'Annexure F']) expect(found.filter((p) => p.sheet === sheet).every((p) => p.kind === 'check')).toBe(true);
  });

  it('the repayment schedule: every month’s balance is the one before it, add interest, less paid', async () => {
    const { found, book } = await read(), g = sheetOf(book, 'Annexure G'), here = found.filter((p) => p.sheet === 'Annexure G');
    const head = g.find((r) => r[0] === 'Month')!, end = head.indexOf('Closing balance'), start = head.indexOf('Opening balance'), interest = head.indexOf('Interest'), paid = head.indexOf('Payment');
    const months = g.filter((r) => typeof r[end] === 'number' && typeof r[paid] === 'number');
    // Four months of moratorium and 84 instalments.
    expect(months.length).toBe(88);
    expect(here.length).toBe(88);
    expect(here.every((p) => p.kind === 'check' && /^ROUND\([A-Z]+\d+-\(/.test(p.formula))).toBe(true);
    // The second route: carried forward by hand from the cells, the last balance is nil and each month ties to a paisa.
    let balance = months[0][start] as number;
    for (const m of months) { balance = balance + (m[interest] as number) - (m[paid] as number); expect(Math.abs(balance - (m[end] as number))).toBeLessThan(0.005); balance = m[end] as number; }
    expect(Math.abs(balance)).toBeLessThan(0.005);
  });

  it('the ratio workings: a sheet of the Excel copy alone, each side a sum of its lines and each ratio one side over the other', async () => {
    const { found, book } = await read(), w = sheetOf(book, WORKINGS.name), here = found.filter((p) => p.sheet === WORKINGS.name);
    expect(w.map((r) => r[0])).toContain(WORKINGS.note);
    const totals = here.filter((p) => p.kind === 'total'), ratios = here.filter((p) => p.kind === 'ratio');
    expect(here.length).toBe(totals.length + ratios.length);
    expect(totals.every((p) => /^SUM\([A-Z]+\d+:[A-Z]+\d+\)$/.test(p.formula) && p.worked === p.value)).toBe(true);
    expect(ratios.every((p) => /^[A-Z]+\d+\/[A-Z]+\d+(\*100)?$/.test(p.formula))).toBe(true);
    // The current ratio in 2027-28, by hand from the lines the sheet prints: stock 6,42,082 + debtors 10,35,616 + cash
    // 15,83,463 = 32,61,161; working-capital limit 7,76,712 (75% of the debtors, stock and creditors being equal) + creditors
    // 6,42,082 + the term loan due in a year 4,56,352 = 18,75,146; 32,61,161 ÷ 18,75,146 = 1.7391, printed 1.74.
    const r = w.findIndex((x) => x[0] === 'Current ratio' && typeof x[1] === 'number');
    expect(r).toBeGreaterThan(0);
    const ratio = ratios.find((p) => p.cell === `B${r + 1}`)!;
    expect(ratio.value).toBe(1.74);
    const [top, bottom] = /^([A-Z]+\d+)\/([A-Z]+\d+)$/.exec(ratio.formula)!.slice(1).map((ref) => at(w, ref));
    expect([top, bottom]).toEqual([642082 + 1035616 + 1583463, 776712 + 642082 + 456352]);
    expect(((top as number) / (bottom as number)).toFixed(2)).toBe('1.74');
    // Every one of the report's ratios that is a figure in a year is proved there: none is typed without its division.
    const typed = w.filter((x, i) => typeof x[1] === 'number' && /\.\d\d$/.test(Number(x[1]).toFixed(2)) && w[i + 1]?.[1] == null && w[i - 1]?.[0] !== '÷' && here.every((p) => p.cell !== `B${i + 1}`) && !Number.isInteger(x[1]));
    expect(typed.map((x) => x[0])).toEqual([]);
    // The annexure of ratios points to the sheet, in the Excel copy alone.
    expect(sheetOf(book, 'Annexure E').map((x) => x[0])).toContain(WORKINGS.see);
  });

  it('the PDF and the Word copy know nothing of it: no ratio workings, no check rows', () => {
    const paper = docText(once(doc));
    for (const t of [WORKINGS.title, WORKINGS.note, WORKINGS.see, CHECKS_HEAD]) expect(paper).not.toContain(t);
    expect(once(doc).parts.map((p) => p.name)).not.toContain(WORKINGS.name);
    expect(doc.parts.map((p) => p.name)).toContain(WORKINGS.name);
  });

  it('per cent is said once on Returns and margins, in the head, and no cell repeats it', async () => {
    const s = sheetOf((await read()).book, 'Financial summary'), h = s.findIndex((r) => r[0] === 'Ratio (%)');
    expect(h).toBeGreaterThan(0);
    const rows = s.slice(h + 1, h + 4);
    expect(rows.map((r) => r[0])).toEqual(['Return on capital employed (ROCE)', 'Return on equity (ROE)', 'Operating margin (EBITDA)']);
    expect(rows.flat().filter((c) => /%/.test(String(c)))).toEqual([]);
    // Profit before interest and tax ÷ capital employed, both on the workings: 21,57,807 ÷ 58,19,156 and 29,59,971 ÷ 72,29,199.
    expect(rows[0].slice(1, 3)).toEqual(['37.1', '40.9']);
  });
});

describe('a formula that is not a proof is caught, with its cell and the reason', () => {
  const part = (name: string, x: string) => ({ name, data: new TextEncoder().encode(x) });
  const n = (ref: string, v: number, f = '') => `<c r="${ref}">${f}<v>${v}</v></c>`;
  /** A sheet of B1 = 100, C1 = 200, D1 a word, and one formula in A2 with the figure stored beside it. */
  const sheet = (formula: string, value: number, attrs = '') => zip([part('xl/worksheets/sheet1.xml',
    `<sheetData><row r="1">${n('B1', 100)}${n('C1', 200)}<c r="D1" t="s"><v>0</v></c></row><row r="2">${n('A2', value, `<f${attrs}>${formula}</f>`)}${n('B2', 300)}${n('C2', 50)}</row></sheetData>`)], DAY);
  const caught = async (formula: string, value: number, attrs = '') => (await formulaParts(sheet(formula, value, attrs)))[0] ?? 'passes';

  it('the three shapes of proof pass when they come to the stored figure', async () => {
    for (const [f, v] of [['B1+C1', 300], ['SUM(B1:C1)', 300], ['C1-B1', 100], ['SUM(B1:B2)-C2', 350], ['B1/C1', 0.5], ['B1/C1*100', 50], ['ROUND(B2-SUM(B1:C1),0)', 0], ['ROUND(B2-(B1+C1),0)', 0], ['ROUND(C2-(B1/C1*100),4)', 0], ['ROUND(B1-MIN(B1:B2),0)', 0], ['ROUND(C2-MIN(B1,C2,B2),0)', 0]] as const) {
      expect(await caught(f, v), f).toBe('passes');
    }
    // A ratio is stored as printed, to two places: 100 ÷ 300 = 0.3333 against 0.33.
    expect(await caught('B1/B2', 0.33)).toBe('passes');
  });
  it('a figure the formula does not come to', async () => {
    expect(await caught('B1+C1', 2)).toBe('xl/worksheets/sheet1.xml A2: =B1+C1: comes to 300, not the 2 stored');
    expect(await caught('B1/C1', 0.6)).toMatch(/comes to 0\.5, not the 0\.6 stored$/);
    expect(await caught('ROUND(B2-B1,0)', 0)).toMatch(/comes to 200, not the 0 stored$/);
    expect(await caught('ROUND(B2-SUM(B1:C1),0)', 5)).toMatch(/not the 5 stored$/);
  });
  it('a constant, a rate, a growth: anything that could work a projection out', async () => {
    for (const f of ['B1*1.1', 'B1*C1', 'B1+50', 'B1*(1+0.08)', 'B1/C1*12', 'PMT(0.1/12,60,B1)', 'FV(0.1,5,0,-B1)', 'IF(B1>C1,B1,C1)', 'ROUND(B1*1.1-C1,0)', 'ROUND(B1,0)', 'SUM(B1:C1)*2', 'B1^2', '-B1']) {
      expect(await caught(f, 110), f).toMatch(/not a proof|not a check|one cell over another/);
    }
  });
  it('the lowest of cells is a check’s other side and nothing else: no constant, no one cell, no other place', async () => {
    for (const f of ['MIN(B1:B2)', 'MIN(B1,C1)', 'B1+MIN(B1,C1)', 'ROUND(B1-MIN(B1:B1),0)', 'ROUND(B1-MIN(B1),0)', 'ROUND(B1-MIN(B1,50),0)', 'ROUND(B1-MIN(B1:C2),0)', 'ROUND(B1-MIN(B1*1.1,C1),0)', 'ROUND(B1-MIN(B1,C1)*2,0)', 'ROUND(B1-MAX(B1,C1),0)', 'ROUND(B1-MIN(B1,Sheet2!C1),0)']) {
      expect(await caught(f, 0), f).toMatch(/not a proof|not a check|two cells or more/);
    }
    expect(await caught('ROUND(B2-MIN(B1:B2),0)', 0)).toMatch(/comes to 200, not the 0 stored$/);
    expect(await caught('ROUND(B1-MIN(B1,D1),0)', 0)).toMatch(/D1 holds no number$/);
  });
  it('another sheet, a fixed reference, a block, one cell alone, a shared formula', async () => {
    expect(await caught("'Inputs'!B1+C1", 300)).toMatch(/not a proof/);
    expect(await caught('Sheet2!B1', 100)).toMatch(/not a proof/);
    expect(await caught('$B$1+C1', 300)).toMatch(/not a proof/);
    expect(await caught('SUM(B1:C2)', 650)).toMatch(/a SUM over a block/);
    expect(await caught('B1', 100)).toMatch(/one cell alone proves nothing/);
    expect(await caught('B1+C1', 300, ' t="shared" ref="A2:A3" si="0"')).toMatch(/a shared or array formula/);
  });
  it('a cell that holds a word or nothing, and a division by nil', async () => {
    expect(await caught('B1+D1', 100)).toMatch(/D1 holds no number$/);
    expect(await caught('B1+Z9', 100)).toMatch(/Z9 holds no number$/);
    expect(await caught('SUM(B1:D1)', 300)).toMatch(/D1 holds no number$/);
    expect(await formulaParts(zip([part('xl/worksheets/sheet1.xml', `<sheetData><row r="1">${n('A1', 0, '<f>B1/C1</f>')}${n('B1', 5)}${n('C1', 0)}</row></sheetData>`)], DAY))).toEqual(['xl/worksheets/sheet1.xml A1: =B1/C1: a division by nil']);
  });
  it('a formula with no figure stored beside it, and a chart that reads cells', async () => {
    expect(await formulaParts(zip([part('xl/worksheets/sheet1.xml', '<sheetData><row r="1"><c r="A1"><f>B1+C1</f></c><c r="B1"><v>1</v></c><c r="C1"><v>2</v></c></row></sheetData>')], DAY)))
      .toEqual(['xl/worksheets/sheet1.xml A1: =B1+C1: no figure stored beside the formula']);
    expect(await formulaParts(zip([part('xl/charts/chart1.xml', "<c:numRef><c:f>'Sheet'!$B$1</c:f></c:numRef>"), part('xl/styles.xml', '<fonts count="1"/><fills count="1"/>')], DAY))).toEqual(['xl/charts/chart1.xml']);
  });
});
