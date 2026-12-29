/**
 * /dscr/excel/ (row B1-4 of docs/SEO-TODO.md, Archetype 3, D-BIZ-80): DSCR in Excel. One fictional case, Ravi Auto Spares
 * (guide/cases.ts), run whole by the DSCR statement's engine when the site is built, in the month the guides draw their
 * loans (GUIDE_MONTH), so the page holds still between builds and the DSCR opens on the very same figures
 * (`/dscr/?example=guide-excel`, dscr/carry.ts). Every figure is the engine's, read from the statement as the DSCR page
 * prints it (cast to whole rupees, its parts adding to its totals) or from the preview; nothing here works a figure out.
 * The mean of the yearly ratios, shown to warn against AVERAGE(), is the engine's too (engine/guide.ts, typedStatement),
 * and the average it works beside it must be the statement's, or the build stops. The workbook is the DSCR page's own
 * Excel copy of the case, marked as the example: the engine’s figures as numbers, the only formulas checks of them (D-DOC-40), so the page shows the formula
 * behind each total with the case's figures in it, and the sheet a reader would build, cell by cell. A line this file
 * looks for that the engine no longer writes stops the build, so a table and its prose never drift.
 * Held by tests/dscr-excel.test.ts, which works every figure a second way by hand.
 */
import { guideCase, overOfGuide, dscrHref } from '../dscr/carry';
import { LEVEL_TEXT } from './dscr-bench';
import { previewOf, type Case } from '../dscr/worked';
import type { Line, Preview } from '../dscr/model';
import { statementDoc, fileName } from '../dscr/document';
import { caseOf } from '../dscr/case-view';
import { markExample, exampleFile } from '../LoadExample';
import { typedStatement } from '../../../engine/guide';
import { ratioText } from '../dscr/model';
import type { Doc } from '../doc/doc';
import type { FormatShowcase, PreviewTable } from './format-showcase';
import { RAVI, GUIDE_MONTH } from './cases';
import type { Faq } from '../seo';
import type { RuleTable } from './rule-pages';

export const XLSX_FILE = 'dscr-statement-ravi-auto-spares.xlsx';
export const XLSX_HREF = `/dscr/excel/${XLSX_FILE}`;
export const DSCR_HREF = dscrHref('excel', '');

/** One total's formula: the line it gives, the formula in words, this case's figures in it, and the parts and the
 * result as the engine's printed figures, so a test can check the sum on what the page shows. */
export interface Formula { line: string; formula: string; working: string; parts: number[]; result: number; op: 'sum' | 'less' | 'ratio' | 'min' }
/** A year of the DSCR, drawn: the cash available against the debt service, both the engine's. */
export interface CoverYear { fy: string; cash: number; due: number; dscr: string; texts: { cash: string; due: string } }
/** A spreadsheet as it looks: column letters, row numbers, each cell's value and the formula behind it. */
export interface Sheet { cols: string[]; rows: { n: number; cells: { value: string; formula?: string; head?: boolean }[] }[] }

export interface DscrExcel {
  c: Case; p: Preview; name: string; years: string[]; fy: string;
  /** The case as typed, for the intro. */
  typed: { books: string; pbt: string; amount: string; rate: string; tenure: string; drawn: string; running: { amount: string; rate: string; taken: string; tenure: string; lastFy: string } };
  totals: { average: string; lowest: string; lowestFy: string; mean: string; cashTotal: string; serviceTotal: string; without?: { fy: string; average: string } };
  parts: { fy: string; text: string; dscr: string }[];
  /** Whether every part year scores above the average, so the page may say they lift it. */
  partsLift: boolean;
  showcase: FormatShowcase; formulas: { sheet: string; items: Formula[] }[]; cover: CoverYear[]; sheet: Sheet;
  /** The sheet's formulas in one table, with the lowest year's figure beside each, and the questions under the page (Gate 2). */
  answer: string; keys: RuleTable; faqs: Faq[];
  doc: Doc; sheets: string[]; file: string;
}

const rs = (t: string) => (/^-?[\d,.]+$/.test(t) ? `${t.startsWith('-') ? '−' : ''}₹${t.replace(/^-/, '')}` : t);
const num = (t: string) => Number(t.replace(/,/g, ''));
// A line's name in a formula: without "Less:" or "Add:", its letter or the brackets that say what it holds.
const named = (l: string) => l.replace(/^(Less|Add): /, '').replace(/ \((?:[AB]|A ÷ B|principal|amortisation, amounts written off)\)$/, '').replace(/^./, (c) => c.toUpperCase());
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const monthText = (ym: string) => { const [y, m] = ym.split('-').map(Number); return `${MONTHS[m - 1]} ${y}`; };
const lakh = (t: string) => t.replace(/\s*L$/, ' lakh');
const TABS = { profit: 'Profit', cash: 'Cash available', service: 'Debt & DSCR' };

let memo: DscrExcel | undefined;
/** The page's case, as the DSCR page opens it from `/dscr/?example=guide-excel`. */
export function dscrExcel(): DscrExcel {
  if (memo) return memo;
  const c = guideCase('excel', overOfGuide('excel')), p = previewOf(c.s), v = p.statement;
  if (!v || p.blocked || p.needs.length || !p.lowestYear) throw new Error(`/dscr/excel/: Ravi Auto Spares no longer works out whole (${p.blocked ?? p.needs.join(', ')})`);
  const years = v.years, lines = v.lines;
  if (!v.counted.every(Boolean)) throw new Error('/dscr/excel/: a year is not counted, and the page says every year is');
  const by = (id: Line['id']) => { const l = lines.find((x) => x.id === id); if (!l) throw new Error(`/dscr/excel/: the statement has no ${id} line`); return l; };
  const index = (l: Line) => lines.indexOf(l);
  const pbdit = by('pbdit'), pbt = by('pbt'), tax = by('tax'), A = by('available'), B = by('service'), dscr = by('dscr');
  const pat = lines[index(tax) + 1];
  if (!pat || pat.kind !== 'total' || !pat.label.startsWith('Profit after tax')) throw new Error('/dscr/excel/: no profit after tax under the tax');
  /** A line with a figure in some year: the all-zero lines the statement keeps for other cases are left off the page. */
  const shown = (l: Line) => l.kind === 'head' || l.kind === 'memo' ? l.kind === 'head' : l.values.some((x) => x && x !== '0' && x !== '—');
  const between = (a: Line, b: Line) => lines.slice(index(a) + 1, index(b)).filter((l) => !l.kind && shown(l));
  const fy = p.lowestYear, i = years.indexOf(fy);
  if (i < 0) throw new Error(`/dscr/excel/: no column for ${fy}`);
  const total = (l: Line) => { if (!l.total) throw new Error(`/dscr/excel/: ${l.label} has no Total`); return l.total.text; };

  const term = (l: Line, j = i) => ({ text: l.values[j], n: num(l.values[j]), label: l.label });
  const sum = (line: string, parts: Line[], to: Line, op: 'sum' | 'less' = 'sum'): Formula => {
    const xs = parts.map((x) => term(x)), z = term(to), sign = op === 'sum' ? ' + ' : ' − ';
    return { line, formula: xs.map((x) => named(x.label)).join(sign), working: `${xs.map((x) => rs(x.text)).join(sign)} = ${rs(z.text)}`, parts: xs.map((x) => x.n), result: z.n, op };
  };
  const pbtFrom = between(pbdit, pbt), cashAdds = between(pat, A), serviceLines = between(A, B);
  // Where the profit after tax opens the cash section, it is the same line again: start the sum from it.
  const patAgain = lines.slice(index(pat) + 1, index(A)).find((l) => !l.kind && l.label === pat.label);
  if (!patAgain) throw new Error('/dscr/excel/: the cash section does not open on the profit after tax');
  const adds = cashAdds.filter((l) => l !== patAgain);
  const lows = years.map((y, j) => ({ fy: y, text: dscr.values[j] }));
  const formulas: DscrExcel['formulas'] = [
    { sheet: `Profit, ${fy}`, items: [
      sum('Profit before tax', [pbdit, ...pbtFrom], pbt, 'less'),
      sum('Profit after tax', [pbt, tax], pat, 'less'),
    ] },
    { sheet: `Cash available and debt service, ${fy}`, items: [
      sum('Cash available (A)', [pat, ...adds], A),
      sum('Debt service (B)', serviceLines, B),
      { line: `DSCR, ${fy}`, formula: 'Cash available (A) ÷ Debt service (B)', working: `${rs(A.values[i])} ÷ ${rs(B.values[i])} = ${dscr.values[i]}`, parts: [num(A.values[i]), num(B.values[i])], result: num(dscr.values[i]), op: 'ratio' },
    ] },
    { sheet: 'Over the whole loan', items: [
      { line: 'Average DSCR', formula: 'Total cash available ÷ Total debt service', working: `${rs(total(A))} ÷ ${rs(total(B))} = ${total(dscr)}`, parts: [num(total(A)), num(total(B))], result: num(total(dscr)), op: 'ratio' },
      { line: 'Lowest year', formula: 'The smallest of the yearly DSCRs', working: `the smallest of ${lows.map((x) => x.text).join(', ')} = ${dscr.values[i]}, in ${fy}`, parts: lows.map((x) => num(x.text)), result: num(dscr.values[i]), op: 'min' },
    ] },
  ];

  // AVERAGE() of the yearly ratios, by the engine: each year's cash available and debt service, as the statement holds them.
  const exact = (l: Line, j: number) => { const n = l.n?.[j]; if (n === undefined) throw new Error(`/dscr/excel/: ${l.label} has no figure for ${years[j]}`); return n; };
  const t = typedStatement(years.map((y, j) => ({ fy: y, pat: exact(A, j), depreciation: 0, interest: 0, principal: exact(B, j) })));
  if (!t?.mean || t.average === undefined || Math.abs(t.average - (dscr.total?.n ?? NaN)) > 1e-9) throw new Error('/dscr/excel/: the engine’s two averages of the same years disagree');

  const cover: CoverYear[] = years.map((y, j) => ({ fy: y, cash: num(A.values[j]), due: num(B.values[j]), dscr: dscr.values[j], texts: { cash: rs(A.values[j]), due: rs(B.values[j]) } }));

  // The sheet a reader builds: the lines typed from the books and the loan schedules, and a formula in every total.
  const cols = ['A', ...years.map((_, j) => String.fromCharCode(66 + j))], T = String.fromCharCode(66 + years.length), L = cols[cols.length - 1];
  const typedRow = (n: number, label: string, l: Line) => ({ n, cells: [{ value: label }, ...l.values.map((x) => ({ value: x })), { value: total(l), formula: `=SUM(B${n}:${L}${n})` }] });
  const formulaRow = (n: number, label: string, l: Line, f: (col: string) => string) => ({ n, cells: [{ value: label, head: true }, ...l.values.map((x, j) => ({ value: x, formula: f(cols[j + 1]) })), { value: total(l), formula: `=SUM(B${n}:${L}${n})` }] });
  const one = (re: RegExp, from: Line[]) => { const l = from.find((x) => re.test(x.label)); if (!l) throw new Error(`/dscr/excel/: no line ${re}`); return l; };
  const dep = one(/depreciation/, pbtFrom), intNew = one(/interest on the new term loan/i, pbtFrom), intOld = one(/interest on existing (?:term )?loans/i, pbtFrom);
  const prNew = one(/new term loan \(principal\)/, serviceLines), prOld = one(/existing loans \(principal\)/, serviceLines);
  if (pbtFrom.length !== 3 || adds.length !== 3 || serviceLines.length !== 4) throw new Error('/dscr/excel/: the statement has a line the sheet below does not lay out');
  const sheet: Sheet = { cols: [...cols, T], rows: [
    { n: 1, cells: [{ value: 'Year', head: true }, ...years.map((y) => ({ value: y, head: true })), { value: 'Total', head: true }] },
    typedRow(2, 'Profit before interest, depreciation and tax', pbdit),
    typedRow(3, 'Depreciation', dep),
    typedRow(4, 'Interest, new term loan', intNew),
    typedRow(5, 'Interest, loan already running', intOld),
    formulaRow(6, 'Profit before tax', pbt, (x) => `=${x}2-${x}3-${x}4-${x}5`),
    typedRow(7, 'Tax', tax),
    formulaRow(8, 'Profit after tax', pat, (x) => `=${x}6-${x}7`),
    formulaRow(9, 'Cash available (A)', A, (x) => `=${x}8+${x}3+${x}4+${x}5`),
    typedRow(10, 'Principal, new term loan', prNew),
    typedRow(11, 'Principal, loan already running', prOld),
    formulaRow(12, 'Debt service (B)', B, (x) => `=${x}10+${x}11+${x}4+${x}5`),
    { n: 13, cells: [{ value: 'DSCR (A ÷ B)', head: true }, ...dscr.values.map((x, j) => ({ value: x, formula: `=${cols[j + 1]}9/${cols[j + 1]}12` })), { value: '' }] },
    { n: 14, cells: [{ value: 'Average DSCR', head: true }, { value: total(dscr), formula: `=${T}9/${T}12` }] },
    { n: 15, cells: [{ value: 'Lowest year', head: true }, { value: dscr.values[i], formula: `=MIN(B13:${L}13)` }] },
    // The cash worked a second way: the profit before interest and depreciation, less the tax, is the cash available again.
    { n: 16, cells: [{ value: 'Check (must be 0)', head: true }, ...[...years.map((_, j) => j), -1].map((j) => {
      const at = (l: Line) => num(j < 0 ? total(l) : l.values[j]), x = j < 0 ? T : cols[j + 1], off = at(A) - (at(pbdit) - at(tax));
      if (off !== 0) throw new Error(`/dscr/excel/: the check of column ${x} is ${off}, not 0`);
      return { value: '0', formula: `=${x}9-${x}2+${x}7` };
    })] },
  ] };

  const X = cols[i + 1], cell = (n: number, k = i + 1) => { const r = sheet.rows.find((y) => y.n === n)?.cells[k]; if (!r?.formula) throw new Error(`/dscr/excel/: row ${n} has no formula`); return r as { value: string; formula: string }; };
  const key = (name: string, n: number, says: string, k?: number) => { const r = cell(n, k); return { cells: [name, r.formula, says, n < 13 ? rs(r.value) : r.value], kind: n === 13 ? 'total' as const : undefined }; };
  const keys: RuleTable = {
    id: 'formulas', head: 'The DSCR formulas in Excel', caption: `The Excel formulas of a DSCR sheet, with the figures of ${fy}`, words: true,
    text: `One column per year; these are column ${X}, ${fy}, the year with the lowest DSCR. The rows are those of the full sheet further down.`,
    cols: ['Line', 'Excel formula', 'Calculation', 'Result'],
    rows: [
      key('Cash available', 9, 'Profit after tax, depreciation and the interest on both loans'),
      key('Debt service', 12, 'Principal and interest due on both loans'),
      key('DSCR', 13, 'Cash available ÷ debt service'),
      key('Check', 16, 'Cash available calculated a second way, as operating profit less tax. Any figure but 0 marks a mistake'),
      key('Average DSCR', 14, 'Total cash ÷ total debt service, over every year of the loan', 1),
      key('Lowest DSCR', 15, 'The smallest of the yearly ratios', 1),
    ],
  };
  // Which instalments of the new loan fall in that year: the first year is a part year (RAVI's loan, drawn in GUIDE_MONTH).
  const months = Number(RAVI.years) * 12, first = 12 - ((Number(GUIDE_MONTH.slice(5)) + 8) % 12), from = first + (i - 1) * 12 + 1;
  if (i < 1 || from + 11 > months) throw new Error('/dscr/excel/: the lowest year is not a full year of instalments');
  const faqs: Faq[] = [
    { q: 'What is the formula for DSCR in Excel?', a: `With the cash available in row 9 and the debt service in row 12, type ${cell(13).formula} under the year. For the average over the loan, divide the totals: ${cell(14, 1).formula}.` },
    { q: 'How do I check a DSCR sheet for mistakes?', a: `Calculate the cash available a second way. Operating profit less tax gives the same cash, so ${cell(16).formula} shows 0 while the rows above it agree.` },
    { q: 'Which Excel function gives a year’s loan interest?', a: `CUMIPMT, and CUMPRINC for the principal. =-CUMIPMT(${RAVI.rate}%/12,${months},${Number(num(RAVI.amount.replace(/\s*L$/, '')) * 100000)},${from},${from + 11},0) adds the interest in instalments ${from} to ${from + 11}: ₹${intNew.values[i]} in ${fy}. Excel returns it as a negative, so the minus sign in front makes it positive.` },
    { q: 'Do banks accept a DSCR calculated in Excel?', a: 'Practice differs, so ask the branch. A workbook with its formulas in place lets the credit officer trace each total. Send it along with the signed statement as a PDF.' },
  ];
  const answer = `To calculate DSCR in Excel, divide each year’s cash available for debt service by that year’s principal and interest. For the cash available, start with profit after tax and add back two items: depreciation, because it takes no cash, and loan interest, because profit has already been reduced by it and the instalments you divide by include it again.\n\nFor the average DSCR, divide the total cash of all the years by the total principal and interest. Averaging the yearly ratios gives a different answer, because it counts a year with small instalments as much as a year with large ones. Then find the lowest year. If it is below the usual ${LEVEL_TEXT}, a smaller loan or a longer tenure will raise it.`;

  const doc = markExample(statementDoc(c.s, p, `${GUIDE_MONTH}-01`, caseOf(c, p))!);
  const sheets = doc.parts.map((x) => x.name);
  const file = exampleFile(fileName(c.s, p, 'xlsx'));

  const head = ['', ...years, 'Total'];
  const table = (caption: string, tab: string, from: Line, to: Line): PreviewTable => {
    const ls = lines.slice(index(from), index(to) + 1).filter(shown);
    return { caption, tab, head, rows: ls.map((l) => (l.kind === 'head' ? [l.label, ...head.slice(1).map(() => '')] : [l.label, ...l.values, l.total?.text ?? ''])), kinds: ls.map((l) => (l.kind === 'memo' ? undefined : l.kind)) };
  };
  const profitHead = lines[index(pbdit) - 1], cashHead = lines[index(pat) + 1], serviceHead = lines[index(A) + 1];
  if (profitHead?.kind !== 'head' || cashHead?.kind !== 'head' || serviceHead?.kind !== 'head') throw new Error('/dscr/excel/: the statement’s sections have moved');
  const showcase: FormatShowcase = {
    preview: [
      table(`An auto-parts shop: profit, year by year`, TABS.profit, profitHead, pat),
      table(`An auto-parts shop: cash available for debt service`, TABS.cash, cashHead, A),
      table(`An auto-parts shop: debt service and DSCR`, TABS.service, serviceHead, dscr),
    ],
    download: { href: XLSX_HREF, format: 'xlsx', label: 'Download the Excel workbook', note: `${sheets.length} sheets: ${sheets.join(', ')}.` },
    generator: {
      href: DSCR_HREF, head: 'Your own DSCR statement', cta: 'Open this case in the DSCR statement',
      privacy: 'The DSCR statement opens with this sample’s figures, for you to replace with your own: the profit, the new loan and any existing loans. Your figures stay in this browser; the statement is worked out as you type, and downloads as PDF, Word and Excel.',
    },
  };

  const run = RAVI.loans[0];
  const lastOld = years.filter((_, j) => num(prOld.values[j]) > 0).at(-1);
  if (!lastOld) throw new Error('/dscr/excel/: the running loan repays nothing');
  const without = p.lender?.own?.without;
  memo = {
    c, p, name: 'An auto-parts shop', years, fy,
    typed: { books: RAVI.fy, pbt: rs(RAVI.books.pbt), amount: lakh(RAVI.amount), rate: RAVI.rate, tenure: RAVI.years, drawn: monthText(GUIDE_MONTH),
      running: { amount: lakh(run.amount), rate: run.rate, taken: monthText(run.taken), tenure: run.tenure, lastFy: lastOld } },
    totals: { average: total(dscr), lowest: dscr.values[i], lowestFy: fy, mean: ratioText(t.mean), cashTotal: rs(total(A)), serviceTotal: rs(total(B)), ...(without ? { without } : {}) },
    parts: Object.entries(p.partYears ?? {}).map(([y, text]) => ({ fy: y, text, dscr: dscr.values[years.indexOf(y)] })),
    partsLift: Object.keys(p.partYears ?? {}).every((y) => (dscr.n?.[years.indexOf(y)] ?? 0) > (dscr.total?.n ?? Infinity)),
    showcase, formulas, cover, sheet, answer, keys, faqs, doc, sheets, file,
  };
  return memo;
}
