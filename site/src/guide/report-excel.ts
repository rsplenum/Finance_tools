/**
 * /project-report/excel/ (row B1-3 of docs/SEO-TODO.md, Archetype 3, D-BIZ-80): the project report's cost and means of
 * finance, its profit and loss and its DSCR for the report's own worked example, Meera Foods (site/src/report/example.ts,
 * worked by hand in tests/report-example.test.ts), as the report page works them on the day the site is built. Every
 * figure is the engine's, read from the page's own view (report/model.ts `preview`), cast to whole rupees as the paper
 * prints them; nothing here works a figure out. The workbook is the report page's own Excel copy of the same case, marked
 * as the example as the page marks it: the engine’s figures as numbers, the only formulas checks of them (D-DOC-40), so the page shows the formula behind each
 * total with the case's figures in it. A label this file looks for that the engine no longer writes stops the build, so a
 * table and its prose never drift. The button opens the report on the same case (`?example=meera`), which starts its
 * sales from the day it is opened, as this page does from the day it is built.
 */
import { preview, type ReportState, type ViewTable } from '../report/model';
import { fileName, paperDoc } from '../report/document';
import { reportExample } from '../report/example';
import { SAMPLE_DAY } from './cases';
import { markExample } from '../LoadExample';
import type { Doc } from '../doc/doc';
import { ratesOf } from '../doc/voice';
import type { FormatShowcase, PreviewTable } from './format-showcase';

export const XLSX_FILE = 'project-report-meera-foods.xlsx';
export const XLSX_HREF = `/project-report/excel/${XLSX_FILE}`;
export const REPORT_HREF = '/project-report/?example=meera';

/** One total's formula: the line it gives, the formula in words, this case's figures in it, and the parts and the
 * result as the engine's printed figures, so a test can check the sum on what the page shows. */
export interface Formula { line: string; formula: string; working: string; parts: number[]; result: number; op: 'sum' | 'less' | 'ratio' }
/** A year of the DSCR, drawn: the cash for the loan against what falls due, both the engine's. */
export interface CoverYear { fy: string; cash: number; due: number; dscr: string; texts: { cash: string; due: string } }

export interface ReportExcel {
  s: ReportState; name: string; activity: string; place: string; borrower: string; fy: string; years: string[];
  /** The case as typed, each as the report holds it, for the intro. */
  typed: { building: string; machinery: string; loan: string; ratePct: string; years: string; sellFrom: string; products: string };
  totals: { cost: string; loan: string; own: string; ownPct: string; average: string; lowest: string; lowestFy: string };
  tables: ViewTable[]; showcase: FormatShowcase; formulas: { sheet: string; items: Formula[] }[]; cover: CoverYear[];
  doc: Doc; sheets: string[]; file: string;
}

const TABS: Record<string, string> = { costs: 'Cost and finance', pl: 'Profit and loss', dscr: 'DSCR' };
const rs = (t: string) => (/^-?[\d,.]+$/.test(t) ? `${t.startsWith('-') ? '−' : ''}₹${t.replace(/^-/, '')}` : t);
const num = (t: string) => Number(t.replace(/,/g, ''));
// A line's name in a formula: without "Less:" or "Add:", its share in brackets or its letter ("Cash available (A)").
const named = (l: string) => l.replace(/^(Less|Add): /, '').replace(/ \((?:[\d.]+%|[AB]|A ÷ B)\)$/, '').replace(/^./, (c) => c.toUpperCase());
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const memo = new Map<string, ReportExcel>();
/** The page's case on the day the sample was issued, as the report's example opens in that month. */
export function reportExcel(today = SAMPLE_DAY): ReportExcel {
  const day = today.toISOString().slice(0, 10), kept = memo.get(day);
  if (kept) return kept;
  const s = reportExample(today), p = preview(s), v = p.view;
  if (!v || p.blocked || p.misses || p.short || p.runsOut) throw new Error(`/project-report/excel/: Meera Foods no longer works out whole (${p.blocked ?? 'a check missed'})`);
  const table = (id: string) => {
    const t = v.tables.find((x) => x.id === id);
    if (!t) throw new Error(`/project-report/excel/: the report has no table ${id}`);
    return t;
  };
  const cost = table('cost'), finance = table('finance'), pl = table('pl'), dscr = table('dscr');
  const row = (t: ViewTable, start: string) => {
    const r = t.rows.find((x) => x.kind !== 'head' && x.label.startsWith(start));
    if (!r) throw new Error(`/project-report/excel/: ${t.title} has no line "${start}"`);
    return r;
  };
  /** A line's figure as printed, in the column given (the first year by default), and its name. */
  const at = (t: ViewTable, start: string, i = 0) => { const r = row(t, start); return { text: r.values[i], n: num(r.values[i]), label: r.label }; };
  const years = pl.columns, fy = years[0], total = dscr.columns.length - 1;
  if (dscr.columns[total] !== 'Total') throw new Error('/project-report/excel/: the DSCR table has no Total column');

  /** A total that is the sum, or the first less the rest, of the lines named: the working in this case's figures. */
  const sum = (t: ViewTable, line: string, parts: string[], to: string, op: 'sum' | 'less' = 'sum', i = 0): Formula => {
    const xs = parts.map((x) => at(t, x, i)), z = at(t, to, i), sign = op === 'sum' ? ' + ' : ' − ';
    return { line, formula: xs.map((x) => named(x.label)).join(sign), working: `${xs.map((x) => rs(x.text)).join(sign)} = ${rs(z.text)}`, parts: xs.map((x) => x.n), result: z.n, op };
  };
  const ratio = (t: ViewTable, line: string, a: string, b: string, to: string, i = 0): Formula => {
    const x = at(t, a, i), y = at(t, b, i), z = at(t, to, i);
    return { line, formula: `${named(x.label)} ÷ ${named(y.label)}`, working: `${rs(x.text)} ÷ ${rs(y.text)} = ${z.text}`, parts: [x.n, y.n], result: z.n, op: 'ratio' };
  };

  const costLines = cost.rows.filter((r) => !r.kind).map((r) => r.label);
  const loan = at(finance, 'Term loan'), own = at(finance, 'Promoters’ contribution'), costTotal = at(cost, 'Total cost of the project');
  const ownPct = own.label.match(/\(([\d.]+%)\)/)?.[1];
  if (!ownPct) throw new Error('/project-report/excel/: the promoters’ line has lost its share');
  // The lines a total is worked from: those printed between it and the total above it (or the sales), as the sheet sets
  // them out; a year that adds lines for the tax alone (the tax's depreciation) adds them below the profit before tax.
  const between = (tb: ViewTable, from: string, to: string) => {
    const i = tb.rows.indexOf(row(tb, from)), j = tb.rows.indexOf(row(tb, to));
    return tb.rows.slice(i + 1, j).filter((r) => !r.kind).map((r) => r.label);
  };
  const beforeDep = between(pl, 'Sales', 'Profit before interest'), afterDep = between(pl, 'Profit before interest', 'Profit before tax');
  const cashAdds = between(dscr, 'Profit after tax', 'Cash available (A)'), serviceLines = between(dscr, 'Cash available (A)', 'Debt service (B)');

  const formulas: ReportExcel['formulas'] = [
    { sheet: 'Cost of the project and means of finance', items: [
      sum(cost, 'Total cost of the project', costLines, 'Total cost of the project'),
      { line: 'Promoters’ contribution', formula: 'Total cost of the project − Term loan', working: `${rs(costTotal.text)} − ${rs(loan.text)} = ${rs(own.text)}`, parts: [costTotal.n, loan.n], result: own.n, op: 'less' },
    ] },
    { sheet: `Profit and loss, ${fy}`, items: [
      sum(pl, 'Profit before interest, depreciation and tax', ['Sales', ...beforeDep], 'Profit before interest, depreciation and tax', 'less'),
      sum(pl, 'Profit before tax', ['Profit before interest, depreciation and tax', ...afterDep], 'Profit before tax', 'less'),
      sum(pl, 'Profit after tax', ['Profit before tax', 'Less: tax'], 'Profit after tax', 'less'),
    ] },
    { sheet: `DSCR, ${fy}`, items: [
      sum(dscr, 'Cash available (A)', ['Profit after tax', ...cashAdds], 'Cash available (A)'),
      sum(dscr, 'Debt service (B)', serviceLines, 'Debt service (B)'),
      ratio(dscr, 'DSCR', 'Cash available (A)', 'Debt service (B)', 'DSCR (A ÷ B)'),
    ] },
    { sheet: 'Average DSCR over the whole loan', items: [ratio(dscr, 'Average DSCR', 'Cash available (A)', 'Debt service (B)', 'DSCR (A ÷ B)', total)] },
  ];

  const cover: CoverYear[] = years.map((y, i) => {
    const a = at(dscr, 'Cash available (A)', i), b = at(dscr, 'Debt service (B)', i);
    return { fy: y, cash: a.n, due: b.n, dscr: at(dscr, 'DSCR (A ÷ B)', i).text, texts: { cash: rs(a.text), due: rs(b.text) } };
  });
  const lowest = cover.reduce((m, c) => (Number(c.dscr) < Number(m.dscr) ? c : m), cover[0]);

  const doc = markExample(ratesOf(paperDoc(s, p, day)));
  const sheets = doc.parts.map((x) => x.name);

  // The cost and its finance on one sheet, as the workbook's "Cost and finance" holds them; then the profit and loss and the DSCR.
  const costs: PreviewTable = {
    caption: 'Cost of the project and means of finance', tab: TABS.costs, head: ['Item', 'Rupees'],
    rows: [['Cost of the project', ''], ...cost.rows.map((r) => [r.label, r.values[0]]), ['Means of finance', ''], ...finance.rows.map((r) => [r.label, r.values[0]])],
    kinds: ['head', ...cost.rows.map((r) => r.kind), 'head', ...finance.rows.map((r) => r.kind)] as PreviewTable['kinds'],
  };
  const sheet = (t: ViewTable, id: string): PreviewTable => ({
    caption: t.title, tab: TABS[id], head: [t.first, ...t.columns],
    rows: t.rows.map((r) => (r.kind === 'head' ? [r.label, ...t.columns.map(() => '')] : [r.label, ...r.values])),
    kinds: t.rows.map((r) => r.kind) as PreviewTable['kinds'],
  });
  const file = fileName(s, p, 'xlsx');
  const showcase: FormatShowcase = {
    preview: [costs, sheet(pl, 'pl'), sheet(dscr, 'dscr')],
    download: { href: XLSX_HREF, format: 'xlsx', label: 'Download the Excel workbook', note: `${sheets.length} sheets: ${sheets.join(', ')}.` },
    generator: {
      href: REPORT_HREF, head: 'Your own project report', cta: 'Open this case in the project report',
      privacy: 'The project report opens with this sample’s figures, for you to replace with your own: the cost, the products and their prices, the loan. Your figures stay in this browser; every statement, the DSCR and the checks a bank runs are worked out as you type, and download as PDF, Word and Excel.',
    },
  };
  if (!s.sellFrom) throw new Error('/project-report/excel/: Meera Foods has no month of first sales');
  const [yy, mm] = s.sellFrom.split('-').map(Number);
  const out: ReportExcel = {
    s, name: 'A snack unit', activity: s.doc.activity, place: s.doc.address.replace(/^.*, /, ''), borrower: s.borrower ?? '', fy, years,
    typed: { building: rs(at(cost, 'Building').text), machinery: rs(at(cost, 'Plant and machinery').text), loan: rs(loan.text), ratePct: s.loan.ratePct, years: s.years ?? '', sellFrom: `${MONTHS[mm - 1]} ${yy}`, products: s.products.map((x) => x.name.toLowerCase()).join(' and ') },
    totals: { cost: rs(costTotal.text), loan: rs(loan.text), own: rs(own.text), ownPct, average: at(dscr, 'DSCR (A ÷ B)', total).text, lowest: lowest.dscr, lowestFy: lowest.fy },
    tables: [cost, finance, pl, dscr], showcase, formulas, cover, doc, sheets, file,
  };
  memo.set(day, out);
  return out;
}
