/**
 * /samples/project-report/ and /samples/cma-data/ (row B1-5 of docs/SEO-TODO.md, Archetype 3, D-BIZ-80): the two sample
 * documents a borrower hands a bank, each the tool's own PDF for a fictional case, marked as a worked example on every
 * page, written when the site is built. The project report is Kiran Packaging, the CGTMSE guide's pouch-printing unit
 * (guide/report-cases.ts), opened as the project report opens it from this page (report/carry.ts), so the page and the PDF
 * agree, in the month it was issued (SAMPLE_DAY). The CMA data is case K, Kiran Steel Furniture (cma/example.ts), whose
 * audited year 2025-26 is the statement the CMA page reads on /for-cas/ (trust/read-sample.ts): this page follows each
 * figure from its page and line in that statement to its cell in Form II or III. Every figure is the engine's, read
 * from the page's own view; nothing here works one out. A label this file looks for that the engine no longer writes,
 * or a statement figure that no longer lands in its Form cell, stops the build.
 */
import { preview as reportPreview, type ViewTable as ReportTable } from '../report/model';
import { allNeeds as reportNeeds, readAll, reportDoc } from '../report/document';
import { carriedCase, reportHref } from '../report/carry';
import { preview as cmaPreview, columnsOf, type ViewTable as CmaTable } from '../cma/model';
import { allNeeds as cmaNeeds, cmaDoc } from '../cma/document';
import { caseState } from './cma-excel';
import { SAMPLE_DAY } from './cases';
import { readSample, type ReadSample } from '../trust/read-sample';
import { markExample } from '../LoadExample';
import { partPages } from '../doc/layout';
import { inr } from '../../../engine/util';
import type { Block, Doc, Test } from '../doc/doc';
import type { FormatShowcase, PreviewTable } from './format-showcase';

/** A fictional lender, never a real bank's name (CLAUDE.md 19). */
const LENDER = 'Example Bank';
const rs = (t: string) => (/^-?[\d,.]+$/.test(t) ? `${t.startsWith('-') ? '−' : ''}₹${t.replace(/^-/, '')}` : t);
const num = (t: string) => Number(t.replace(/,/g, ''));

/** A page of the PDF shown as a picture: the part it opens, its page number, and the picture's file stem. */
export interface Shown { name: string; page: number; stem: string }
/** The PDF page by page: every part with the page it starts on, the pages in all, and the pages drawn. */
export interface PaperMap { parts: { name: string; page: number }[]; pages: number; shown: Shown[] }
/** The widths a page picture is drawn at: a phone's, and twice it for a sharp screen. */
export const PAGE_WIDTHS = [320, 640] as const;
export const pageHref = (folder: string, stem: string, width: number) => `/samples/${folder}/${stem}-${width}.webp`;

/** A part's name as the reader sees it: its line in the PDF's contents where it has one (a part's own name is cut to a
 * sheet tab's 31 letters), the number set apart as the contents sets it ("5 Cost of project"); else its own name. */
const titled = (p: { name: string; section?: string }) => (p.section ?? p.name).replace(/^(\d+)\.\s/, '$1 ');
function paperMap(doc: Doc, file: string, shown: string[]): PaperMap {
  const { parts: raw, pages } = partPages(doc), parts = raw.map((p) => ({ ...p, name: titled(p) }));
  const at = (name: string) => {
    const p = parts.find((x) => x.name === name) ?? parts.find((x) => x.name.startsWith(name));
    if (!p) throw new Error(`The sample ${file} has no part "${name}": its parts are ${parts.map((x) => x.name).join(', ')}.`);
    return p;
  };
  // A part that carries on the one before ("Annex A, continued") is not a new line of the contents.
  return { parts: parts.filter((p) => !/, (more|continued)\b/.test(p.name)).map((p) => ({ name: p.name, page: p.page })), pages,
    // Parts that run on share a page (D-DOC-41): each page is shown once, under the first part named on it.
    shown: shown.map((n) => { const p = at(n); return { name: p.name, page: p.page, stem: `${file}-p${p.page}` }; }).filter((x, i, all) => all.findIndex((y) => y.page === x.page) === i) };
}

const tableOf = <T extends { id: string; title: string }>(tables: T[], id: string, page: string): T => {
  const t = tables.find((x) => x.id === id);
  if (!t) throw new Error(`${page}: the tool has no table ${id}`);
  return t;
};
const sheet = (t: { title: string; first: string; columns: string[]; rows: { label: string; values: string[]; kind?: string }[] }, tab: string): PreviewTable => ({
  caption: t.title, tab, head: [t.first, ...t.columns],
  rows: t.rows.map((r) => (r.kind === 'head' ? [r.label, ...t.columns.map(() => '')] : [r.label, ...r.values])),
  kinds: t.rows.map((r) => (r.kind === 'head' || r.kind === 'total' ? r.kind : undefined)),
});

/* ------------------------------------------------------------------ the project report */

export const REPORT_FOLDER = 'project-report';
export const REPORT_FILE = 'kiran-packaging-sample';
export const REPORT_PDF = `/samples/${REPORT_FOLDER}/${REPORT_FILE}.pdf`;

export interface ReportSample {
  name: string; activity: string; place: string; years: string[];
  /** The case as typed, for the intro. */
  typed: { building: string; machinery: string; loan: string; ratePct: string; years: string; products: string; sellFrom: string };
  totals: { cost: string; loan: string; own: string; ownPct: string; average: string; lowest: string; lowestFy: string; fee: string; checks: number; met: number };
  /** The bank's checks as the report's Findings page prints them. */
  checks: Test[];
  /** The figures behind the totals, for the test's second working: every cost line, the loan, the promoters' part, and
   * the DSCR table's cash available and debt service, year by year and in all. */
  sums: { costLines: number[]; cost: number; loan: number; own: number; cash: number[]; due: number[]; dscr: string[]; average: string };
  tables: ReportTable[]; showcase: FormatShowcase; doc: Doc; paper: PaperMap;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const reportMemo = new Map<string, ReportSample>();

/** Kiran Packaging's report on the day it was issued, as the project report opens it from this page in that month. */
export function reportSample(today = SAMPLE_DAY): ReportSample {
  const day = today.toISOString().slice(0, 10), kept = reportMemo.get(day);
  if (kept) return kept;
  const at0 = '/samples/project-report/';
  const base = carriedCase('cgtmse', '', today);
  const s = { ...base, doc: { ...base.doc, name: 'Kiran Packaging', activity: 'Printing and making flexible pouches for food brands', address: 'Plot 14, Example Industrial Estate, Nashik', lender: LENDER, preparedBy: '' } };
  const p = reportPreview(s), v = p.view, r = readAll(s, p), needs = reportNeeds(r, p);
  if (!v || p.blocked || p.misses || p.short || p.runsOut || needs.length) throw new Error(`${at0}: Kiran Packaging no longer works out whole (${p.blocked ?? needs.join('; ') ?? 'a check missed'})`);
  const raw = reportDoc(r, p, day);
  if (!raw) throw new Error(`${at0}: the project report wrote no document for Kiran Packaging`);
  const doc = markExample(raw);

  const cost = tableOf(v.tables, 'cost', at0), finance = tableOf(v.tables, 'finance', at0), pl = tableOf(v.tables, 'pl', at0), dscr = tableOf(v.tables, 'dscr', at0);
  const row = (t: ReportTable, start: string) => {
    const x = t.rows.find((y) => y.kind !== 'head' && y.label.startsWith(start));
    if (!x) throw new Error(`${at0}: ${t.title} has no line "${start}"`);
    return x;
  };
  const total = dscr.columns.length - 1;
  if (dscr.columns[total] !== 'Total') throw new Error(`${at0}: the DSCR table has no Total column`);
  const years = pl.columns;
  const costTotal = row(cost, 'Total cost of the project'), loan = row(finance, 'Term loan'), own = row(finance, 'Promoters’ contribution');
  const ownPct = own.label.match(/\(([\d.]+%)\)/)?.[1];
  if (!ownPct) throw new Error(`${at0}: the promoters’ line has lost its share`);
  const fee = row(cost, 'Guarantee fee');
  const cashRow = row(dscr, 'Cash available (A)'), dueRow = row(dscr, 'Debt service (B)'), dscrRow = row(dscr, 'DSCR (A ÷ B)');
  const yearly = years.map((fy, i) => ({ fy, dscr: dscrRow.values[i] }));
  const lowest = yearly.reduce((m, c) => (Number(c.dscr) < Number(m.dscr) ? c : m), yearly[0]);

  // The bank's checks, as the Findings page prints them.
  const findings = doc.parts.find((x) => x.name === 'Financial summary');
  const tests = findings?.blocks.find((b): b is Extract<Block, { kind: 'tests' }> => b.kind === 'tests');
  if (!tests) throw new Error(`${at0}: the report's Financial summary has no checks`);
  const checks: PreviewTable = {
    caption: tests.title, tab: 'Checks', head: ['Check', tests.figureName, tests.targetName, 'Result'],
    rows: tests.items.map((t) => [t.sub ? `${t.label}, ${t.sub}` : t.label, t.value, t.target, t.word]),
  };
  const costs: PreviewTable = {
    caption: 'Cost of the project and means of finance', tab: 'Cost and finance', head: ['Item', 'Rupees'],
    rows: [['Cost of the project', ''], ...cost.rows.map((x) => [x.label, x.values[0]]), ['Means of finance', ''], ...finance.rows.map((x) => [x.label, x.values[0]])],
    kinds: ['head', ...cost.rows.map((x) => x.kind), 'head', ...finance.rows.map((x) => x.kind)] as PreviewTable['kinds'],
  };
  const paper = paperMap(doc, REPORT_FILE, ['Cover', 'Project at a glance', '6 Projected operating performance', '7 Debt service coverage', 'Annexure A']);
  if (!s.sellFrom) throw new Error(`${at0}: Kiran Packaging has no month of first sales`);
  const [yy, mm] = s.sellFrom.split('-').map(Number);

  const out: ReportSample = {
    name: 'A packaging unit', activity: s.doc.activity, place: 'Nashik', years,
    typed: { building: rs(row(cost, 'Building').values[0]), machinery: rs(row(cost, 'Plant and machinery').values[0]), loan: rs(loan.values[0]), ratePct: s.loan.ratePct, years: s.years ?? '', products: s.products.map((x) => x.name.toLowerCase()).join(' and '), sellFrom: `${MONTHS[mm - 1]} ${yy}` },
    totals: { cost: rs(costTotal.values[0]), loan: rs(loan.values[0]), own: rs(own.values[0]), ownPct, average: dscrRow.values[total], lowest: lowest.dscr, lowestFy: lowest.fy, fee: rs(fee.values[0]), checks: tests.items.length, met: tests.items.filter((t) => t.ok).length },
    checks: tests.items,
    sums: {
      costLines: cost.rows.filter((x) => !x.kind).map((x) => num(x.values[0])), cost: num(costTotal.values[0]), loan: num(loan.values[0]), own: num(own.values[0]),
      cash: years.map((_, i) => num(cashRow.values[i])), due: years.map((_, i) => num(dueRow.values[i])), dscr: years.map((_, i) => dscrRow.values[i]), average: dscrRow.values[total],
    },
    tables: [cost, finance, pl, dscr],
    showcase: {
      preview: [checks, costs, sheet(pl, 'Profit and loss'), sheet(dscr, 'DSCR')],
      download: { href: REPORT_PDF, format: 'pdf', label: 'Download the sample report (PDF)', watermark: `${paper.pages} pages, each marked as a worked example` },
      generator: {
        href: reportHref('cgtmse', ''), head: 'Your own project report', cta: 'Open this case in the project report',
        privacy: 'The project report opens with this sample’s figures, for you to replace with your own: the cost, the products and their prices, the loan. Your figures stay in this browser, and the report downloads as PDF, Word and Excel once every chapter is filled.',
      },
    },
    doc, paper,
  };
  reportMemo.set(day, out);
  return out;
}

/* ------------------------------------------------------------------ the CMA data */

export const CMA_FOLDER = 'cma-data';
export const CMA_FILE = 'kiran-steel-furniture-sample';
export const CMA_PDF = `/samples/${CMA_FOLDER}/${CMA_FILE}.pdf`;
const FORMS: Record<string, string> = { form1: 'Form I', form2: 'Form II', form3: 'Form III', form4: 'Form IV', form5: 'Form V', form6: 'Form VI' };

/** One figure followed from the audited statement into the CMA: the statement's lines, the figure read, and the Form cell. */
export interface Trace {
  label: string; form: string;
  lines: { page: number; line: number; text: string; raw: string; less: boolean }[];
  /** The figure the reader took, in rupees, and the same Form cell as the Form prints it and as the engine holds it. */
  value: number; cell: string; cellN: number;
}
export interface CmaSample {
  name: string; years: string[]; fy: string; unit: string; read: ReadSample;
  totals: { limit: string; limitFy: string; sales: string; need: string; lessMargin: string; lessNwc: string; short: string; traced: number };
  traces: Trace[]; tables: CmaTable[]; showcase: FormatShowcase; doc: Doc; paper: PaperMap;
  /** Form V's own lines for the year the limit is set, and Form I's limit, for the test's second working of the limit. */
  limitParts: { lessMargin: number; lessNwc: number; limit: number; formI: number };
}

const cmaMemo = new Map<string, Promise<CmaSample>>();

/** Case K's CMA data, in the years that hold its audited 2025-26, the statement read on /for-cas/. */
export function cmaSample(today = new Date()): Promise<CmaSample> {
  const day = today.toISOString().slice(0, 10), kept = cmaMemo.get(day);
  if (kept) return kept;
  const made = makeCma(day);
  cmaMemo.set(day, made);
  return made;
}

async function makeCma(day: string): Promise<CmaSample> {
  const at0 = '/samples/cma-data/';
  const read = await readSample();
  // The years start so that the statement's year is the latest audited one, as the CMA page would set them for this file.
  const start = Number(read.fy.slice(0, 4)) + 1;
  const cols = columnsOf(start);
  const audited = cols.filter((c) => c.kind === 'audited').at(-1);
  if (audited?.fy !== read.fy) throw new Error(`${at0}: the statement's ${read.fy} is not the CMA's latest audited year`);
  const base = caseState(start);
  const s = { ...base, doc: { ...base.doc, lender: LENDER } };
  const p = cmaPreview(s), v = p.view, needs = cmaNeeds(s, p);
  if (!v || p.blocked || needs.length) throw new Error(`${at0}: case K no longer works out whole (${p.blocked ?? needs.join('; ')})`);
  const raw = cmaDoc(s, p, day);
  if (!raw) throw new Error(`${at0}: the CMA page wrote no document for case K`);
  const doc = markExample(raw);
  const tables = Object.keys(FORMS).map((id) => tableOf(v.tables, id, at0));
  const form = (id: string) => tables.find((t) => t.id === id) as CmaTable;

  // Each figure read from the statement, followed to its line in Form II or III, in the statement's year.
  const traces: Trace[] = read.figures.map((f) => {
    for (const id of ['form2', 'form3']) {
      const t = form(id), i = t.columns.findIndex((c) => c.startsWith(read.fy)), r = t.rows.find((x) => x.kind !== 'head' && x.label === f.label);
      if (!r || i < 0) continue;
      const cellN = r.n?.[i];
      if (cellN !== f.value) throw new Error(`${at0}: ${f.label} reads ${f.value} from the statement but ${FORMS[id]} holds ${cellN} for ${read.fy}`);
      return { label: f.label, form: FORMS[id], lines: f.at.map((a) => ({ page: a.page, line: a.line, text: a.text, raw: a.raw, less: !!a.less })), value: f.value, cell: r.values[i], cellN };
    }
    throw new Error(`${at0}: no line of Form II or III is "${f.label}"`);
  });

  const f5 = form('form5'), last = f5.columns.length - 1, limitFy = f5.columns[last].replace(/ \(.*\)$/, '');
  const line = (t: CmaTable, start: string) => {
    const r = t.rows.find((x) => x.kind !== 'head' && x.label.startsWith(start));
    if (!r) throw new Error(`${at0}: ${t.title} has no line "${start}"`);
    return { text: r.values[last], n: r.n?.[last] as number };
  };
  const f1 = form('form1'), formI = f1.rows.find((x) => x.kind === 'total' && x.label.startsWith('Assessed by the turnover method'));
  if (!formI?.n?.[0]) throw new Error(`${at0}: Form I has no assessed limit`);
  const sales = line(f5, 'Turnover'), need = line(f5, 'Working capital requirement'), lessMargin = line(f5, 'Requirement less the 5% margin'), lessNwc = line(f5, 'Requirement less net working capital');
  const limit = line(f5, 'The limit: the lower'), short = line(f5, 'Shortfall in margin');
  const paper = paperMap(doc, CMA_FILE, doc.parts.map(titled));

  return {
    name: 'A steel furniture manufacturer', years: cols.map((c) => c.fy), fy: read.fy, unit: read.unit, read,
    totals: { limit: rs(limit.text), limitFy, sales: rs(sales.text), need: rs(need.text), lessMargin: rs(lessMargin.text), lessNwc: rs(lessNwc.text), short: rs(short.text), traced: traces.length },
    traces, tables, doc, paper, limitParts: { lessMargin: lessMargin.n, lessNwc: lessNwc.n, limit: limit.n, formI: formI.n[0] as number },
    showcase: {
      preview: tables.map((t) => sheet(t, FORMS[t.id])),
      download: { href: CMA_PDF, format: 'pdf', label: 'Download the sample CMA data (PDF)', watermark: `${paper.pages} pages, each marked as a worked example` },
      generator: {
        href: '/cma/?example=k', head: 'Your own CMA data', cta: 'Open this case in the CMA data',
        privacy: 'The CMA page opens with this sample’s figures. Type your own three audited years and two projected ones, or upload the audited statement as a PDF and tick each figure read from it. Your figures stay in this browser, and the forms download as PDF, Word and Excel.',
        reader: { href: '/for-cas/#read', text: 'How the audited statement is read' },
      },
    },
  };
}

/** Rupees as the pages print them, for a figure the reader took (in rupees). */
export const rupees = (n: number) => `₹${inr(n)}`;
