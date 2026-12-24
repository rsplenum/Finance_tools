/**
 * The grammar an issued project report is set in (D-DOC-41, Rahul 22-12-2026), read back from the files themselves:
 *  - no page inside the report is left more than half empty, the last is never a stub, and nothing runs into the footer;
 *  - every exhibit has one home on paper (D-DOC-27): no table or chart is printed twice, in the PDF or in the Word copy;
 *  - no heading is left at a page's foot without what it heads; the declaration never stands on a page alone, and nothing stands under its place to sign;
 *  - cost of project stands beside means of finance with the two totals on one line, and the monthly schedule runs in
 *    two sets down the page with a total a financial year, in the PDF and the Word copy alike.
 * The PDF is read with pdf.js, the Word copy with mammoth and JSZip (scripts/read-doc.mjs), never with our own writers.
 */
import { describe, expect, it } from 'vitest';
import { once, plainOf, signed, type Block, type Cell, type Doc, type Table } from '../site/src/doc/doc';
import { pdfOf } from '../site/src/doc/pdf';
import { docxOf } from '../site/src/doc/docx';
import { BOTTOM, TOP_BARE, WIDTH, measure, setMeasure } from '../site/src/doc/layout';
import { tightLine } from '../site/src/doc/chart';
import { reportSample } from '../site/src/guide/samples';
import { carriedCase } from '../site/src/report/carry';
import { reportDoc } from '../site/src/report/document';
import { reportExample } from '../site/src/report/example';
import { REPORT_EXAMPLES } from '../site/src/report/examples';
import { preview, type ReportState } from '../site/src/report/model';
import { docxLines, pdfLines, zipPart } from '../scripts/read-doc.mjs';
import { REPORT_CASES } from './report-cases';

const TODAY = '2026-12-14', DAY = new Date(`${TODAY}T10:00:00`);
const made = (s: ReportState) => reportDoc(s, preview(s), TODAY)!;
const named = (s: ReportState, name: string): ReportState => ({ ...s, doc: { ...s.doc, name: s.doc.name || name, address: s.doc.address || 'Pune', lender: 'Example Bank' } });
const carried = (years: string) => named({ ...carriedCase('cgtmse', `?years=${years}`, DAY) }, 'Kiran Packaging');
/** A project of ₹2 crore with a term loan of ₹1.6 crore: the schedule's figures at their widest for a small unit. */
const crore = (): ReportState => {
  const s = carried('7');
  return { ...s, cost: { ...s.cost, building: '48 L', machinery: '1.52 Cr' }, loan: { ...s.loan, amount: '1.6 Cr' }, products: [{ ...s.products[0], units: '20,00,000' }], fixedMonth: '6.4 L' };
};
/** A term loan of ₹16 crore against property: figures of ten digits, which two sets cannot hold at the table floor. */
const large = (): ReportState => {
  const s = carried('7');
  return { ...s, security: 'property', cgtmse: false, cost: { ...s.cost, building: '4.8 Cr', machinery: '15.2 Cr' }, loan: { ...s.loan, amount: '16 Cr' }, products: [{ ...s.products[0], units: '2,00,00,000' }], fixedMonth: '64 L' };
};
const dipped = (): ReportState => ({ ...reportExample(DAY), level: 'professional', loan: { ...reportExample(DAY).loan, moratoriumMonths: '9' } });

const CASES: Record<string, () => Doc> = {
  'the sample: seven years, with a working-capital limit': () => reportSample(DAY).doc,
  'the restaurant: five years': () => made(named(REPORT_EXAMPLES.find((e) => e.case.id === 'restaurant')!.make(DAY), 'Example Restaurant')),
  'the hotel: ten years': REPORT_CASES['report hotel'],
  'the café, short of its benchmarks': REPORT_CASES['report cafe, short of its benchmarks'],
  'ten years of projections': () => made(carried('10')),
  'the worked example': () => made(reportExample(DAY)),
  'the worked example, Professional, with a moratorium': () => made(dipped()),
  'a term loan over ₹1 crore': () => made(crore()),
  'a term loan of ₹16 crore': () => made(large()),
};

type Line = { text: string; y: number; size: number };
const built = new Map<string, Promise<{ doc: Doc; pages: Line[][]; word: string[]; xml: string }>>();
const files = (name: string) => {
  if (!built.has(name)) built.set(name, (async () => {
    const doc = CASES[name](), docx = docxOf(doc, DAY);
    return { doc, pages: await pdfLines(pdfOf(doc, DAY)), word: (await docxLines(docx)).lines, xml: (await zipPart(docx, 'word/document.xml'))! };
  })());
  return built.get(name)!;
};

/** A page's own lines: under the running head, over the footer. */
const body = (p: Line[]) => p.filter((l) => l.y >= BOTTOM && l.y <= TOP_BARE + 5);
/** How far down its page the lowest line stands, as a share of the page's room. */
const fill = (p: Line[]) => (TOP_BARE - Math.min(TOP_BARE, ...body(p).map((l) => l.y))) / (TOP_BARE - BOTTOM);
/** A heading as the PDF sets one: in larger letters than the words, and not a key figure. */
const heading = (l: Line) => l.size >= 11.8 && /\p{L}{3}/u.test(l.text) && !/^[₹\d,.\s%×x–-]+$/.test(l.text);

/**
 * The one page under the floor, named here so that it is seen and held where it is: the café's declaration page. Its
 * last chapter is short (no open points, no enclosures) and the page before ends on a table of tall rows, so no whole
 * row carried over leaves both pages half full: with none carried they stand at 62% and 46%, with one at 49.6% and 69%
 * and a row alone atop a page. It stood so on main before the café joined this file.
 */
const SHORT: Record<string, string[]> = { 'the café, short of its benchmarks': ['page 8 of 13: 46% full'] };

describe.each(Object.keys(CASES))('the project report’s pages, %s', (name) => {
  it('leaves no page inside the report more than half empty, and no stub at the end', async () => {
    const { pages } = await files(name), shares = pages.map(fill);
    // The cover is designed whole. Every page after it but the last is at least half full; the last at least a quarter.
    const thin = shares.flatMap((f, i) => (i > 0 && f < (i < pages.length - 1 ? 0.5 : 0.25) ? [`page ${i + 1} of ${pages.length}: ${Math.round(f * 100)}% full`] : []));
    expect(thin).toEqual(SHORT[name] ?? []);
  }, 60_000);

  it('runs nothing into the footer: under the page’s room stands only the footer’s own line', async () => {
    const { pages } = await files(name);
    const low = pages.flatMap((p, i) => p.filter((l) => l.y < BOTTOM && !/Page \d+ of \d+$/.test(l.text)).map((l) => `page ${i + 1}: ${l.text}`));
    expect(low).toEqual([]);
    // The lowest line of a page stands clear of the footer's rule by at least a line of the table's letters.
    for (const p of pages.slice(1)) expect(Math.min(...body(p).map((l) => l.y))).toBeGreaterThanOrEqual(BOTTOM);
  }, 60_000);

  it('leaves no heading at a page’s foot without what it heads', async () => {
    const { pages } = await files(name);
    const orphans = pages.flatMap((p, i) => {
      const own = body(p);
      // Under a heading, on its own page, stand at least two lines that are not headings themselves.
      return own.filter(heading).filter((h) => own.filter((l) => l.y < h.y && !heading(l)).length < 2).map((h) => `page ${i + 1}: ${h.text}`);
    });
    expect(orphans.filter((o) => !o.startsWith('page 1:'))).toEqual([]);
  }, 60_000);

  it('never sets the declaration on a page alone, and leaves the room under it to sign', async () => {
    const { pages } = await files(name), at = pages.findIndex((p) => p.some((l) => l.text === 'Declaration' && heading(l)));
    expect(at).toBeGreaterThan(0);
    const own = body(pages[at]), d = own.find((l) => l.text === 'Declaration' && heading(l))!;
    // Under it stand only its own words and the place to sign: the annexures start a fresh page, never close under it.
    // Over it stands the chapter it closes; and the page is one inside the report, so the fill floor above holds it at
    // least half full (a short one takes lines from the page before: the balanced tail).
    expect(own.filter((l) => l.y < d.y).map((l) => l.text).join(' ')).toMatch(/^The (?:proprietor declares|partners declare) .* Place and date$/);
    expect(own.filter((l) => l.y > d.y).length).toBeGreaterThanOrEqual(3);
    expect(at).toBeLessThan(pages.length - 1);
  }, 60_000);
});

/** A table's rows of figures as they are printed: its label and at least three figures. */
const figureRows = (t: Table) => t.rows.map((r) => r.cells.map((c) => (typeof c === 'string' ? c : c.text))).filter((c) => c.slice(1).filter((x) => /\d/.test(x)).length >= 3).map((c) => c.join(' | '));
type Exhibit = { part: string; kind: string; title: string; rows: string[] };
const said = (c: Cell) => (typeof c === 'string' ? c : c.text);
/**
 * Every exhibit a copy prints, in order. The PDF draws a picture where the Word copy prints the table it stands for
 * (`plain`), so each copy is read as it prints.
 */
function exhibits(doc: Doc, copy: 'pdf' | 'word'): Exhibit[] {
  const out: Exhibit[] = [];
  const walk = (part: string, b: Block): void => {
    if (b.kind === 'table') out.push({ part, kind: 'table', title: '', rows: figureRows(b.table) });
    else if (b.kind === 'heading') out.push({ part, kind: 'heading', title: b.text, rows: [] });
    else if (b.kind === 'chart') out.push({ part, kind: 'chart', title: b.chart.title, rows: b.chart.rows.map((r) => `${r.label} | ${(r.texts ?? r.values).join(' | ')}`) });
    else if (b.kind === 'side') b.plain.forEach((x) => walk(part, x));
    else if (b.kind === 'drawing' || b.kind === 'glance') { if (copy === 'word') b.plain.forEach((x) => walk(part, x)); else out.push({ part, kind: b.kind, title: b.plain.flatMap((x) => (x.kind === 'heading' ? [x.text] : []))[0] ?? '', rows: [] }); }
    else if (b.kind === 'tests' || b.kind === 'limits') { if (copy === 'word') plainOf(b).forEach((x) => { if (x.kind === 'table') walk(part, x); }); else out.push({ part, kind: b.kind, title: b.kind === 'tests' ? b.title : '', rows: [] }); }
  };
  for (const p of once(doc).parts) for (const b of p.blocks) walk(p.name, b);
  return out;
}

describe.each(Object.keys(CASES))('one home for every exhibit (D-DOC-27), %s', (name) => {
  it.each(['pdf', 'word'] as const)('prints no table or chart twice in the %s copy', async (copy) => {
    const all = exhibits((await files(name)).doc, copy);
    expect(all.filter((x) => x.kind !== 'heading').length).toBeGreaterThan(12);
    // No heading or title stands twice: an exhibit is headed once.
    const titles = all.map((x) => x.title).filter(Boolean);
    expect(titles.filter((t, i) => titles.indexOf(t) !== i)).toEqual([]);
    // No table is mostly another's rows. Statements tie through a row or two (profit after tax opens the cash flow, stock
    // and debtors stand in the balance sheet and the working-capital assessment): a link, never a second copy.
    const tables = all.filter((x) => x.kind === 'table' && x.rows.length);
    const twice = tables.flatMap((a, i) => tables.slice(i + 1).flatMap((b) => {
      const shared = a.rows.filter((r) => b.rows.includes(r)).length;
      return shared * 2 >= Math.min(a.rows.length, b.rows.length) && shared > 0 ? [`${a.part} and ${b.part}: ${shared} rows alike of ${Math.min(a.rows.length, b.rows.length)}`] : [];
    }));
    expect(twice).toEqual([]);
    // No chart is another's rows over again.
    const charts = all.filter((x) => x.kind === 'chart');
    expect(charts.flatMap((a, i) => charts.slice(i + 1).filter((b) => a.rows.length === b.rows.length && a.rows.every((r) => b.rows.includes(r))).map((b) => `${a.title} and ${b.title}`))).toEqual([]);
  }, 60_000);

  it('sets cost of project beside means of finance once, the two totals on one line, in the PDF and the Word copy', async () => {
    const { pages, word } = await files(name), lines = pages.flatMap((p) => p.map((l) => l.text));
    const totals = /^Total project cost ([\d,]+) Total means of finance ([\d,]+)$/;
    const both = lines.filter((l) => totals.test(l));
    expect(both).toHaveLength(1);
    const [, cost, means] = totals.exec(both[0])!;
    expect(cost).toBe(means);
    // Exact rupees on page 2, said nowhere else: no second cost table in a chapter.
    expect(pages.findIndex((p) => p.some((l) => totals.test(l.text)))).toBe(1);
    expect(lines.filter((l) => /Total project cost|Total means of finance/.test(l))).toHaveLength(1);
    expect(lines.filter((l) => l === 'Cost of project Means of finance')).toHaveLength(1);
    const row = word.filter((l) => /Total project cost|Total means of finance/.test(l));
    expect(row).toEqual([`Total project cost | ${cost} |  | Total means of finance | ${means}`]);
  }, 60_000);

  it('prints the ratios once, in their annexure, with the basis of each under them and no days said in a cell', async () => {
    const { doc, pages, word } = await files(name), lines = pages.flatMap((p) => p.map((l) => l.text));
    for (const text of [lines.join('\n'), word.join('\n')]) {
      expect(text).not.toContain('Selected projected financial ratios');
      expect(text).toContain('Projected financial ratios and basis of computation');
      expect(text).toMatch(/\nRatio(?: \|)? Basis of computation\n/);
    }
    // A ratio's row of years stands once; its second line is its basis, in words.
    // Ten years stand in two groups of year columns, each with the ratio's name, in the PDF and the Word copy alike.
    const ratios = once(doc).parts.find((p) => p.section?.endsWith('Projected financial ratios and basis of computation'))!.blocks.flatMap((x) => (x.kind === 'table' ? [x.table] : []))[0];
    const groups = measure(signed(ratios), WIDTH).groups.length;
    expect(groups).toBe(/ten years/.test(name) ? 2 : 1);
    for (const label of ['Current ratio', 'Debt-equity', 'TOL/TNW', 'Stock days', 'Debtor days']) {
      expect(lines.filter((l) => new RegExp(`^${label} (?:[≥≤] [\\d.]+ )?[\\d.,%–↓↑ -]+$`).test(l)), label).toHaveLength(groups);
      expect(word.filter((l) => l.startsWith(`${label} | `) && /\d \| [\d–-]/.test(l)), label).toHaveLength(groups);
    }
    // The benchmark stands in its own column, never an empty one (the paper's voice once blanked it: the reading's
    // "at least" had become "≥" before the column was cut from it), and break-even has one basis line, not two.
    for (const [label, sign] of [['Current ratio', '≥'], ['Debt-equity', '≤'], ['TOL/TNW', '≤']]) {
      expect(lines.filter((l) => new RegExp(`^${label} ${sign} \\d+\\.\\d\\d `).test(l)), label).toHaveLength(1);
      expect(word.filter((l) => new RegExp(`^${label} \\| ${sign} \\d+\\.\\d\\d \\| `).test(l)), label).toHaveLength(1);
    }
    expect(word.filter((l) => /^Break-even, [^|]*\| \(fixed costs/.test(l))).toHaveLength(1);
    // The unit is the row's name (CLAUDE.md 26): bare numbers in the cells.
    for (const label of ['Stock days', 'Debtor days', 'Creditor days']) {
      expect(lines.find((l) => l.startsWith(`${label} `) && /\d$/.test(l)), label).toMatch(new RegExp(`^${label}( [\\d,]+| –)+$`));
      expect(word.find((l) => l.startsWith(`${label} | `) && !/÷/.test(l)), label).not.toMatch(/days \|.*days/);
    }
  }, 60_000);
});

/** Where a row of the schedule stands in time: a month, or the financial year that closes after its March. */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const when = (row: string) => {
  const fy = /^FY (\d{4})-\d{2}/.exec(row), m = /^([A-Z][a-z]{2}) (\d{4})/.exec(row);
  return fy ? (Number(fy[1]) + 1) * 12 + 2.5 : m ? Number(m[2]) * 12 + MONTHS.indexOf(m[1]) : NaN;
};
const rising = (xs: number[]) => xs.every((x, i) => !i || xs[i - 1] < x);

describe.each(Object.keys(CASES))('the monthly schedule, %s', (name) => {
  // Figures of ten digits (a loan of ₹10 crore and more) do not fit two sets at the table's smallest letters (8.5 pt):
  // the schedule then prints as one set, a row a line, rather than in smaller letters.
  const one = name.includes('₹16 crore');
  it(`runs in ${one ? 'one set, its figures too wide for two' : 'two sets down the page'}, a total closing each financial year, in the PDF and the Word copy`, async () => {
    const { doc, pages, word, xml } = await files(name);
    const part = once(doc).parts.find((p) => p.section?.endsWith('Term loan repayment schedule'))!;
    const table = part.blocks.flatMap((x) => (x.kind === 'table' ? [x.table] : []))[0];
    expect(table.sets).toBe(2);
    expect(!setMeasure(table, WIDTH)).toBe(one);
    expect(measure(signed(table), WIDTH).size).toBeGreaterThanOrEqual(8.5);
    // Five columns a set: no opening balance and no column of what was paid (the instalment is said once, over the table).
    expect(table.columns.map((c) => c.label)).toEqual(['Month', 'No.', 'Interest', 'Principal', 'Balance']);
    expect(part.blocks.flatMap((x) => (x.kind === 'text' ? [x.text] : [])).join(' ')).toMatch(/^Instalment: ₹[\d,]+ a month\./);
    const labels = table.rows.map((r) => said(r.cells[0])), years = table.rows.filter((r) => /^FY \d{4}-\d{2}$/.test(said(r.cells[0])));
    const months = labels.filter((l) => /^[A-Z][a-z]{2} \d{4}$/.test(l));
    expect(years.length).toBeGreaterThan(2);
    expect(months.length + years.length).toBe(table.rows.length);
    // A year's row is a total, in bold, after its March (or the loan's last month), and the rows stand in time's order.
    for (const y of years) expect(y.kind).toBe('total');
    expect(rising(labels.map(when))).toBe(true);
    // The PDF. A line of the schedule holds a row of the left set and, beside it, one of the right.
    const row = /(?:[A-Z][a-z]{2} \d{4}|FY \d{4}-\d{2})(?: [\d,]+){3,4}/g;
    const lines = pages.map((p) => p.flatMap((l) => { const m = l.text.match(row); return m && m.join(' ') === l.text ? [m.map(when)] : []; }));
    const on = lines.filter((p) => p.length);
    expect(on.length).toBeGreaterThan(0);
    const inWord = word.filter((l) => /^(?:[A-Z][a-z]{2} \d{4}|FY \d{4}-\d{2}) \| \d* \| [\d,]+ \| [\d,]+ \| [\d,]+$/.test(l));
    expect(inWord.map((l) => l.split(' | ')[0])).toEqual(labels);
    if (one) {
      // One set: a row a line, in time's order, under its header on every page; and no section of two columns in Word.
      expect(on.every((p) => p.every((r) => r.length === 1))).toBe(true);
      expect(rising(on.flat(2))).toBe(true);
      expect(on.flat()).toHaveLength(table.rows.length);
      expect(xml).not.toMatch(/<w:cols w:num="2"/);
      return;
    }
    // Read as a newspaper: down the left set, then down the right; every row of the left before any of the right; and
    // one page's rows before the next page's. Never across and back. (A row alone on its line is the right set's where
    // the right set is the longer by it: a year's total never opens a set, so its last month goes over with it.)
    const order = on.flatMap((p) => {
      const first = p.find((r) => r.length === 2)![1];
      const left = p.flatMap((r) => (r.length === 2 || r[0] < first ? [r[0]] : [])), right = p.flatMap((r) => (r.length === 2 ? [r[1]] : r[0] < first ? [] : [r[0]]));
      // The two sets stand level: neither is longer than the other by more than two rows (a month and its year's total).
      expect(Math.abs(left.length - right.length)).toBeLessThanOrEqual(2);
      return [...left, ...right];
    });
    expect(rising(order)).toBe(true);
    expect(order).toHaveLength(table.rows.length);
    // The Word copy: sections of two columns that run on (never a page of their own), each row once, in order; a
    // schedule of over a hundred rows in pieces of no more, so that no section runs past a second page.
    expect(xml.match(/<w:cols w:num="2"/g)).toHaveLength(Math.ceil(table.rows.length / 100));
    expect(xml).toMatch(/<w:type w:val="continuous"\/>/);
  }, 60_000);
});

describe.each(Object.keys(CASES))('the Word copy keeps a heading with what it heads, %s', (name) => {
  it('by Word’s own rules: headings keep with the next line, a table’s lead-in with the table, and no row splits', async () => {
    const { xml } = await files(name), docx = docxOf((await files(name)).doc, DAY), styles = (await zipPart(docx, 'word/styles.xml'))!;
    for (const id of ['Title', 'Heading1', 'Heading2']) expect(new RegExp(`w:styleId="${id}">.*?<w:pPr><w:keepNext/>`).test(styles), id).toBe(true);
    // Every row stays whole on a page.
    expect(xml.split('<w:tr>').length - 1).toBeGreaterThan(40);
    expect(xml.split('<w:tr><w:trPr><w:cantSplit/>').length).toBe(xml.split('<w:tr>').length);
    // The body's own paragraphs and tables, in order.
    const top: string[] = [], inner = xml.slice(xml.indexOf('<w:body>') + 8), tag = /<(\/?)w:(p|tbl)(?=[ >])[^>]*>/g;
    let depth = 0, start = 0, m: RegExpExecArray | null;
    while ((m = tag.exec(inner))) {
      if (m[0].endsWith('/>')) continue;
      if (!m[1]) { if (!depth) start = m.index; depth++; } else if (!--depth) top.push(inner.slice(start, m.index + m[0].length));
    }
    const kind = (x: string) => (x.startsWith('<w:tbl') ? 'table' : /<w:drawing>/.test(x) ? 'drawing' : 'words');
    const words = (x: string) => [...x.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>/g)].map((r) => r[1]).join('').trim();
    const style = (x: string) => /^<w:p><w:pPr><w:pStyle w:val="([^"]+)"/.exec(x)?.[1] ?? '';
    const keeps = (x: string) => /^<w:p><w:pPr>(?:<w:pStyle [^>]*>)?<w:keepNext\/>/.test(x) || /^Heading|^Title/.test(style(x));
    // Walk back from each table or picture over what keeps with it. Where the walk stops there is a heading, or words of
    // the chapter; a single short line straight under a heading is the table's own lead-in, and must keep with it too.
    const loose: string[] = [];
    top.forEach((x, i) => {
      if (kind(x) === 'words') return;
      let j = i - 1;
      while (j >= 0 && kind(top[j]) === 'words' && keeps(top[j]) && !style(top[j])) j--;
      const stop = top[j];
      if (!stop || kind(stop) !== 'words' || style(stop)) return;
      let k = j - 1;
      while (k >= 0 && kind(top[k]) === 'words' && !words(top[k])) k--;
      if (words(stop) && words(stop).length < 80 && k >= 0 && /^Heading/.test(style(top[k]))) loose.push(words(stop));
    });
    expect(loose).toEqual([]);
  }, 60_000);
});

// The audit of the first compact papers (Rahul, 22-12-2026, ledger UX-76).
/**
 * The one case whose glance still runs on to page 3, named here so that it is seen: at Professional with a moratorium
 * it prints eight observations and a four-line label under the average DSCR. On main it ran further, and the worked
 * example's ran over as well; a row of its own fits the observations to the page.
 */
const RUNS_ON = new Set(['the worked example, Professional, with a moratorium']);

describe.each(Object.keys(CASES))('the front of the report (D-DOC-41), %s', (name) => {
  it('holds Project at a glance on page 2 alone, and opens the first chapter on page 3', async () => {
    const { pages } = await files(name), texts = (p: Line[]) => body(p).map((l) => l.text);
    // The cover's contents name it too, so the count starts at page 2: its heading stands there and on no later page.
    expect(pages.flatMap((p, i) => (i && p.some((l) => /^Project at a glance/.test(l.text) && heading(l)) ? [i + 1] : []))).toEqual([2]);
    expect(/^01 /.test(texts(pages[2])[0])).toBe(!RUNS_ON.has(name));
  }, 60_000);
});

describe('the hotel and the café are the cases meant', () => {
  it('projects ten years for the hotel, and the café falls short of a benchmark on page 2', async () => {
    const text = async (name: string) => (await files(name)).pages.map((p) => p.map((l) => l.text).join('\n'));
    const hotel = (await text('the hotel: ten years')).join('\n'), cafe = await text('the café, short of its benchmarks');
    expect(hotel).toMatch(/2035-36|2036-37/);
    expect(hotel).toMatch(/room nights/);
    expect(cafe[1]).toMatch(/falls? short of the benchmark/);
  }, 60_000);
});

describe('the audit of 22-12-2026 (UX-76)', () => {
  const TEN = 'ten years of projections', KIRAN = 'the sample: seven years, with a working-capital limit';
  const texts = (p: Line[]) => body(p).map((l) => l.text);

  it('keeps Project at a glance to page 2 where a benchmark is missed and four observations follow (76.1)', async () => {
    const { pages } = await files(TEN), two = texts(pages[1]);
    // The case is the one meant: a benchmark missed, said on the heading's own line, and four observations.
    expect(two).toContain('Key ratios 1 of 8 falls short of the benchmark: fixed-asset cover');
    const from = two.indexOf('Key observations');
    expect(from).toBeGreaterThan(0);
    expect(two.slice(from + 1).filter((t) => t.startsWith('• '))).toHaveLength(4);
    // Nothing of the glance goes over: page 3 opens with chapter 1.
    expect(texts(pages[2])[0]).toBe('01 Promoter and enterprise');
    expect(pages.flatMap((p, i) => (texts(p).includes('Key observations') ? [i + 1] : []))).toEqual([2]);
  }, 60_000);

  it('gives every row of Key ratios its answer in the Word copy (76.2a)', async () => {
    const { word } = await files(TEN), at = word.indexOf('Tested | Figure | Benchmark | Answer');
    expect(at).toBeGreaterThan(0);
    const rows = word.slice(at + 1, at + 9).map((l) => l.split(' | '));
    expect(rows.map((r) => r[0])).toContain('Fixed-asset cover, 2031-32');
    expect(rows.filter((r) => r.length !== 4 || !/^(Meets|Falls short)$/.test(r[3]))).toEqual([]);
    expect(rows.find((r) => r[0] === 'Fixed-asset cover, 2031-32')![3]).toBe('Falls short');
  }, 60_000);

  it('names the amber years under their case, a run of years by its first and last (76.2b)', () => {
    const row = (group: string, label: string, tight: boolean) => ({ group, label, tight, values: [1, 1], texts: ['1.00', '1.00'] });
    const years = ['2027-28', '2028-29', '2029-30', '2030-31', '2031-32'];
    const rows = [...years.map((y) => row('As planned', y, false)), ...years.map((y, i) => row('Worse', y, i === 0)), ...years.map((y) => row('Much worse', y, true))];
    const line = tightLine({ kind: 'bars', title: 'Sensitivity', unit: 'times', names: ['DSCR', 'Benchmark'], tightName: 'below benchmark', rows } as unknown as Parameters<typeof tightLine>[0]);
    expect(line).toBe('In amber (below benchmark): Worse — 2027-28; Much worse — 2027-28 to 2031-32.');
  });

  it('says what the ISCR is, in chapter 7 and in the basis of computation (76.3)', async () => {
    const { pages, word } = await files(TEN);
    expect(word.some((l) => l.startsWith('Interest service coverage ratio (ISCR: cash before interest ÷ interest) | '))).toBe(true);
    expect(word).toContain('Interest service coverage ratio (ISCR) | cash before interest ÷ interest charged');
    // The PDF sets the name on two lines of its column, the equation beside the first.
    const basis = pages.flat().map((l) => l.text), at = basis.indexOf('Interest service coverage ratio cash before interest ÷ interest charged');
    expect(at).toBeGreaterThan(0);
    expect(basis[at + 1]).toBe('(ISCR)');
  }, 60_000);

  it('keeps the words on all borrowings with chapter 7, so that chapter 8 opens its page (76.4a)', async () => {
    const { pages } = await files(KIRAN), at = pages.findIndex((p) => texts(p)[0] === '08 Sensitivity analysis');
    expect(at).toBeGreaterThan(0);
    expect(texts(pages[at - 1]).some((t) => t.startsWith('DSCR on all borrowings, including working capital:'))).toBe(true);
  }, 60_000);

  it('says the unit over the project return’s cash flows, and the fee’s source where the fee is stated (76.4c)', async () => {
    const { pages } = await files(TEN);
    const ret = pages.map(texts).find((t) => t.includes('Project return (IRR and NPV)'))!;
    expect(ret[ret.indexOf('Project return (IRR and NPV)') + 1]).toBe('Amounts in rupees');
    const fee = pages.flatMap((p, i) => (texts(p).some((t) => t.startsWith('Guarantee fee, source: CGTMSE')) ? [i] : []));
    expect(fee).toHaveLength(1);
    expect(pages[fee[0]][0].text).toMatch(/5 Basis of cost and proposed credit facilities/);
  }, 60_000);

  it('starts Annexure E on a page of its own for ten years, each table of years whole on its page (76.4d)', async () => {
    const { pages } = await files(TEN), at = pages.findIndex((p) => texts(p).includes('E Projected financial ratios and basis of computation'));
    expect(at).toBeGreaterThan(0);
    expect(texts(pages[at])[0]).toBe('E Projected financial ratios and basis of computation');
    // A table of the ratios' years opens "Ratio …" and closes on the cash break-even: as many of each on a page.
    const split = pages.flatMap((p, i) => {
      const t = texts(p), heads = t.filter((x) => /^Ratio (Benchmark )?\d{4}-\d{2}/.test(x)).length, ends = t.filter((x) => /^Cash break-even, share of sales [\d–-]/.test(x)).length;
      return heads === ends ? [] : [`page ${i + 1}: ${heads} opened, ${ends} closed`];
    });
    expect(split).toEqual([]);
    expect(pages.reduce((n, p) => n + texts(p).filter((x) => /^Ratio (Benchmark )?\d{4}-\d{2}/.test(x)).length, 0)).toBe(2);
  }, 60_000);
});

describe('Rahul’s second look at the Professional paper (UX-81)', () => {
  const PRO = 'the worked example, Professional, with a moratorium';
  const texts = (p: Line[]) => body(p).map((l) => l.text);

  it('sets how a facility is repaid as words across the page’s width, in the PDF and the Word copy (81.1)', async () => {
    const { doc, pages, word, xml } = await files(PRO);
    const t = doc.parts.flatMap((p) => p.blocks).flatMap((b) => (b.kind === 'table' ? [b.table] : [])).find((x: Table) => x.columns[0]?.label === 'Facility')!;
    expect(t.columns.map((c) => c.label)).toEqual(['Facility', '₹ lakh', 'Rate p.a.', 'Repayment']);
    // The PDF's measure: the table as wide as the page, the words holding over half of it and set to the left.
    const m = measure(t, WIDTH);
    expect(m.keyW + m.colW.reduce((a, x) => a + x, 0)).toBeCloseTo(WIDTH, 3);
    expect(t.columns[3].wrap).toBeTruthy();
    expect(m.colW[2]).toBeGreaterThan(WIDTH / 2);
    // Read back: each facility opens on one line with its name whole, its figures and its first words; the sentence
    // takes two lines at most, and no line is a word alone ("a").
    const page = pages.map(texts).find((p) => p.includes('Facility ₹ lakh Rate p.a. Repayment'))!;
    const from = page.indexOf('Facility ₹ lakh Rate p.a. Repayment'), rows = page.slice(from + 1, page.findIndex((x, i) => i > from && x.startsWith('Security')));
    expect(rows[0]).toMatch(/^Proposed term loan [\d.,]+ [\d.]+% \d+ monthly instalments from \w+ \d{4}, after a moratorium/);
    expect(rows.find((x) => x.startsWith('Working-capital limit '))).toMatch(/^Working-capital limit [\d.,]+ [\d.]+% Drawn as required; renewed annually$/);
    expect(rows.length).toBeLessThanOrEqual(2 * t.rows.length);
    expect(rows.filter((x) => x.length < 6)).toEqual([]);
    // The Word copy: the same row; its grid as wide as the page, the names with room for the cell's margins (never
    // "Proposed term / loan"), and the words still over half the width.
    expect(word).toContain('Facility | ₹ lakh | Rate p.a. | Repayment');
    const grid = [...xml.matchAll(/<w:tblGrid>((?:<w:gridCol w:w="\d+"\/>)+)<\/w:tblGrid>(?:(?!<w:tblGrid>).)*?<w:t[^>]*>Facility<\/w:t>/gs)].map((g) => [...g[1].matchAll(/w:w="(\d+)"/g)].map((x) => Number(x[1])))[0];
    expect(grid).toHaveLength(4);
    const all = grid.reduce((a, x) => a + x, 0);
    expect(Math.abs(all - WIDTH * 20)).toBeLessThan(40);
    expect(grid[0]).toBeGreaterThanOrEqual(Math.round(m.keyW * 20) + 100);
    expect(grid[3]).toBeGreaterThan(all / 2);
  }, 60_000);

  it('says × 100 in both break-even formulas, as the other ratios stated in per cent do (81.2)', async () => {
    const { word } = await files(PRO), basis = (name: string) => word.find((l) => l.startsWith(`${name} | (`))!;
    expect(basis('Break-even, share of sales')).toMatch(/÷ \(sales − variable costs\) × 100$/);
    expect(basis('Cash break-even, share of sales')).toMatch(/÷ \(sales − variable costs\) × 100$/);
    for (const name of ['Gross margin', 'Net profit margin']) expect(word.find((l) => l.startsWith(`${name} | `) && /[÷]/.test(l))).toMatch(/× 100$/);
  }, 60_000);
});
