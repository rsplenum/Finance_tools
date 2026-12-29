/**
 * /cma/excel/ (row B1-1 of docs/SEO-TODO.md, Archetype 3, D-BIZ-80): the CMA data's six forms and its ratios for fictional
 * case K, Kiran Steel Furniture (site/src/cma/example.ts, worked by hand in tests/cma.test.ts), as the CMA page works them.
 * Every figure is the engine's, read from the page's own view (cma/model.ts) when the site is built; nothing here works
 * a figure out. The workbook is the CMA page's own Excel copy of the same case: the engine’s figures as numbers, the only formulas checks of them (D-DOC-40), so
 * the formulas are shown on the page beside the figures they give, for the reader to check with their own.
 * A label this file looks for that the engine no longer writes stops the build, so a table and its prose never drift.
 */
import { emptyState, exampleState, preview, startYearOf, type CmaState, type ViewRow, type ViewTable } from '../cma/model';
import { cmaDoc } from '../cma/document';
import { EXAMPLE_CLIENT } from '../clients/client';
import { TURNOVER } from '../../../engine/cma';
import type { Doc } from '../doc/doc';
import type { FormatShowcase, PreviewTable } from './format-showcase';

export const XLSX_FILE = 'cma-data-kiran-steel-furniture.xlsx';
export const XLSX_HREF = `/cma/excel/${XLSX_FILE}`;

/** One formula: the line it gives, the formula in words, and this case's figures in it, the engine's, for the year shown. */
export interface Formula { line: string; formula: string; working: string; parts: number[]; result: number; op: '−' | '+' | '÷' | 'days' | 'pct' | 'lower' }
/** The turnover method drawn to scale: the need, split into the bank's limit and the business's own part. */
export interface LimitPicture {
  fy: string; sales: string; need: number; limit: number; margin: number; nwc: number; short: number;
  texts: { need: string; limit: string; margin: string; nwc: string; short: string; lessMargin: string; lessNwc: string };
}
export interface CmaExcel {
  s: CmaState; name: string; trade: string; place: string; years: string[]; tables: ViewTable[];
  showcase: FormatShowcase; formulas: { form: string; items: Formula[] }[]; picture: LimitPicture; doc: Doc; sheets: string[];
}

const TABS: Record<string, string> = { form1: 'Form I', form2: 'Form II', form3: 'Form III', form4: 'Form IV', form5: 'Form V', form5second: 'Form V, second method', form6: 'Form VI', ratios: 'Ratios' };
const rs = (t: string) => (/^-?[\d,.]+$/.test(t) ? `${t.startsWith('-') ? '−' : ''}₹${t.replace(/^-/, '')}` : t);
// A line's name in a formula: without its sign key or the words after a colon ("Long-term surplus (+) or deficit (−)" reads "Long-term surplus").
const named = (l: string) => l.replace(/ \(\+\) or deficit \(−\)/, '').replace(/:.*$/, '').replace(/ \(without GST\)/, '');

/** The case as the CMA page holds it once its example is loaded, with the business's name for the workbook. */
export const caseState = (startYear: number): CmaState => ({ ...exampleState(emptyState(startYear)), doc: { name: EXAMPLE_CLIENT.name, preparedBy: '', lender: '' } });

const memo = new Map<number, CmaExcel>();
export function cmaExcel(startYear = startYearOf(new Date()), today = new Date().toISOString().slice(0, 10)): CmaExcel {
  const kept = memo.get(startYear);
  if (kept) return kept;
  const s = caseState(startYear), p = preview(s), v = p.view;
  if (!v || p.blocked || p.needs.length) throw new Error(`/cma/excel/: case K no longer works out whole (${p.blocked ?? p.needs.join('; ')})`);
  const tables = Object.keys(TABS).map((id) => {
    const t = v.tables.find((x) => x.id === id);
    if (!t) throw new Error(`/cma/excel/: the CMA page has no table ${id}`);
    return t;
  });
  const table = (id: string) => tables.find((t) => t.id === id) as ViewTable;
  const row = (id: string, start: string): ViewRow => {
    const r = table(id).rows.find((x) => x.kind !== 'head' && x.label.startsWith(start));
    if (!r) throw new Error(`/cma/excel/: ${TABS[id]} has no line "${start}"`);
    return r;
  };
  // The year every formula is shown for: the projection, the last column, the one the limit is set on.
  const last = (id: string, start: string) => { const r = row(id, start), i = r.values.length - 1; return { text: r.values[i], n: r.n?.[i] as number, label: r.label }; };
  const fy = (table('form5').columns.at(-1) as string).replace(/ \(.*\)$/, '');

  const minus = (line: string, a: [string, string], b: [string, string], to: [string, string]): Formula => {
    const x = last(...a), y = last(...b), z = last(...to);
    return { line, formula: `${named(x.label)} − ${named(y.label)}`, working: `${rs(x.text)} − ${rs(y.text)} = ${rs(z.text)}`, parts: [x.n, y.n], result: z.n, op: '−' };
  };
  const plus = (line: string, a: [string, string], b: [string, string], to: [string, string]): Formula => {
    const x = last(...a), y = last(...b), z = last(...to);
    return { line, formula: `${named(x.label)} + ${named(y.label)}`, working: `${rs(x.text)} + ${rs(y.text)} = ${rs(z.text)}`, parts: [x.n, y.n], result: z.n, op: '+' };
  };
  const over = (line: string, a: [string, string], b: [string, string], to: [string, string]): Formula => {
    const x = last(...a), y = last(...b), z = last(...to);
    return { line, formula: `${named(x.label)} ÷ ${named(y.label)}`, working: `${rs(x.text)} ÷ ${rs(y.text)} = ${z.text}`, parts: [x.n, y.n], result: z.n, op: '÷' };
  };
  const days = (line: string, a: [string, string], b: [string, string], to: [string, string]): Formula => {
    const x = last(...a), y = last(...b), z = last(...to);
    return { line, formula: `${named(x.label)} ÷ ${named(y.label)} × 365`, working: `${rs(x.text)} ÷ ${rs(y.text)} × 365 = ${z.text}`, parts: [x.n, y.n], result: z.n, op: 'days' };
  };

  const need = last('form5', 'Working capital requirement'), margin = last('form5', 'The borrower’s margin'), nwc = last('form5', 'Net working capital');
  const lessMargin = last('form5', 'Requirement less the 5%'), lessNwc = last('form5', 'Requirement less net'), limit = last('form5', 'The limit');
  const shortRow = table('form5').rows.find((r) => r.label.startsWith('Shortfall in margin'));
  const short = shortRow ? { text: shortRow.values.at(-1) as string, n: shortRow.n?.at(-1) ?? 0 } : { text: '0', n: 0 };
  const sales = last('form5', 'Turnover');

  const formulas: CmaExcel['formulas'] = [
    { form: 'Form II, operating statement', items: [
      minus('Gross profit', ['form2', 'Net sales'], ['form2', 'Cost of sales'], ['form2', 'Gross profit']),
      minus('Net profit', ['form2', 'Profit before tax'], ['form2', 'Tax'], ['form2', 'Net profit']),
    ] },
    { form: 'Form III, balance sheet', items: [
      plus('Net worth', ['form3', 'Capital'], ['form3', 'Reserves and surplus'], ['form3', 'Net worth']),
      plus('Total liabilities', ['form3', 'Total outside liabilities'], ['form3', 'Net worth'], ['form3', 'Total liabilities']),
    ] },
    { form: 'Form IV, current assets and liabilities', items: [
      days('Stock days', ['form4', 'Stock'], ['form2', 'Cost of sales'], ['form4', 'Days, of the cost of sales']),
      days('Debtor days', ['form4', 'Debtors'], ['form2', 'Net sales'], ['form4', 'Days, of net sales']),
      minus('Working-capital gap', ['form4', 'Total current assets'], ['form4', 'Current liabilities other than bank'], ['form4', 'Working-capital gap']),
      minus('Net working capital', ['form3', 'Total current assets'], ['form3', 'Total current liabilities'], ['form4', 'Net working capital']),
    ] },
    { form: 'Form V, the limit by the turnover method', items: [
      { line: 'Working capital needed', formula: `${TURNOVER.needPct}% of ${sales.label.replace(/^Turnover: /, '')}`, working: `${TURNOVER.needPct}% × ${rs(sales.text)} = ${rs(need.text)}`, parts: [TURNOVER.needPct, sales.n], result: need.n, op: 'pct' },
      { line: 'Bank finance by the turnover method', formula: 'Lower of (Working capital needed − 5% margin, Working capital needed − Net working capital)', working: `Lower of (${rs(need.text)} − ${rs(margin.text)}, ${rs(need.text)} − ${rs(nwc.text)}) = ${rs(limit.text)}`, parts: [lessMargin.n, lessNwc.n], result: limit.n, op: 'lower' },
    ] },
    { form: 'Form VI, funds flow', items: [
      minus('Net surplus or deficit', ['form6', 'Long-term surplus'], ['form6', 'Increase in the working-capital gap'], ['form6', 'Net surplus']),
    ] },
    { form: 'Ratios', items: [
      over('Current ratio', ['form3', 'Total current assets'], ['form3', 'Total current liabilities'], ['ratios', 'Current ratio']),
      over('Outside liabilities to net worth', ['form3', 'Total outside liabilities'], ['form3', 'Net worth'], ['ratios', 'Outside liabilities to net worth']),
    ] },
  ];

  const picture: LimitPicture = {
    fy, sales: rs(sales.text), need: need.n, limit: limit.n, margin: margin.n, nwc: nwc.n, short: short.n,
    texts: { need: rs(need.text), limit: rs(limit.text), margin: rs(margin.text), nwc: rs(nwc.text), short: rs(short.text), lessMargin: rs(lessMargin.text), lessNwc: rs(lessNwc.text) },
  };

  const doc = cmaDoc(s, p, today);
  if (!doc) throw new Error('/cma/excel/: the CMA page made no document for case K');
  const sheets = doc.parts.map((x) => x.name);

  const preview_: PreviewTable[] = tables.map((t) => ({
    caption: t.title, tab: TABS[t.id], head: [t.first, ...t.columns],
    rows: t.rows.map((r) => (r.kind === 'head' ? [r.label, ...t.columns.map(() => '')] : [r.label, ...r.values])),
    kinds: t.rows.map((r) => r.kind),
  }));
  const showcase: FormatShowcase = {
    preview: preview_,
    download: { href: XLSX_HREF, format: 'xlsx', label: 'Download the Excel workbook', note: `${sheets.length} sheets: ${sheets.join(', ')}.` },
    generator: {
      href: '/cma/', head: 'Your own CMA data', cta: 'Make your CMA data',
      privacy: 'Type last year’s audited figures, or let the page read your accountant’s audited PDF. Your figures stay in this browser; the forms, the ratios and the limit are worked out as you go, and download as PDF and Excel.',
      reader: { href: '/for-cas/#read', text: 'See an audited statement turned into CMA data, line by line' },
    },
  };
  const out: CmaExcel = { s, name: 'A steel furniture manufacturer', trade: EXAMPLE_CLIENT.trade, place: EXAMPLE_CLIENT.place ?? '', years: v.years, tables, showcase, formulas, picture, doc, sheets };
  memo.set(startYear, out);
  return out;
}
