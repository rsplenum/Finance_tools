/**
 * Rahul's review of 24-12-2026, wave 2 (docs/REVIEW-37-TRACKER.md, PR-32 to PR-37), read back from the files a lender
 * gets: the PDF by pdf.js, the Word copy by mammoth, the Excel copy by read-excel-file. Each point is held on the cases it
 * was raised on and on the ones that break it first: costs too high, a scheme, ten years, a loan of crores.
 */
import { describe, expect, it } from 'vitest';
import { docText, type Doc } from '../site/src/doc/doc';
import { docxOf } from '../site/src/doc/docx';
import { pdfOf } from '../site/src/doc/pdf';
import { xlsxOf } from '../site/src/doc/xlsx';
import { docxLines, pdfLines, workbook } from '../scripts/read-doc.mjs';
import { APPLICATIONS } from './report-cases';

const DAY = new Date('2026-12-14T10:00:00');
type Line = { text: string; y: number; size: number; left: number; right: number };
type Sheet = { sheet: string; data: unknown[][] };
/** Each copy is written and read the first time a check asks for it. */
class Files {
  readonly doc: Doc;
  #pages?: Promise<Line[][]>; #word?: Promise<string[]>; #sheets?: Promise<Sheet[]>;
  constructor(name: string) { this.doc = APPLICATIONS[name](); }
  get pages() { return (this.#pages ??= pdfLines(pdfOf(this.doc, DAY))); }
  get word() { return (this.#word ??= docxLines(docxOf(this.doc, DAY)).then((x) => x.lines)); }
  get sheets() { return (this.#sheets ??= workbook(xlsxOf(this.doc, DAY))); }
}
const built = new Map<string, Files>();
const files = (name: string) => {
  if (!built.has(name)) built.set(name, new Files(name));
  return built.get(name)!;
};
const EVERY = Object.keys(APPLICATIONS), YEARLY = 'yearly sales, ten years';
/** The page's right edge, 51 pt in from A4's 595.28. */
const EDGE = 595.28 - 51;
const lines = async (f: Files) => (await f.pages).flat().map((l) => l.text);
/** The lines of one annexure or chapter in the PDF, from its heading to the next one's. */
const under = async (f: Files, from: RegExp, to: RegExp) => { const all = (await f.pages).slice(1).flat(), i = all.findIndex((l) => l.size > 14 && from.test(l.text)); const j = all.findIndex((l, k) => k > i && l.size > 14 && to.test(l.text)); expect(i).toBeGreaterThanOrEqual(0); return all.slice(i, j < 0 ? undefined : j); };

describe('PR-35: the whole width of the page', () => {
  it.each([YEARLY, 'costs too high', 'the worked example over ten years'])('%s: every row of figures ends at the right edge, in Chapter 5 and Annexures A to F', async (name) => {
    const f = files(name);
    const rows = [...await under(f, /Projected operating performance$/, /Debt service coverage and financial ratios$/), ...await under(f, /^A Projected statement/, /^[GH] Term loan repayment schedule/)]
      .filter((l) => l.left < 52 && / −?[\d,]+\.\d\d$/.test(l.text) && !/^\d{4}-\d\d /.test(l.text) && l.size < 10.5);
    expect(rows.length).toBeGreaterThan(60);
    expect(rows.filter((l) => l.right < EDGE - 6).map((l) => `${l.text} ends at ${l.right.toFixed(0)}`)).toEqual([]);
  });

  it('sets a paragraph across the page: a line that wraps leaves less than its next word', async () => {
    const all = (await files(YEARLY).pages).flat();
    const at = all.findIndex((l) => l.text.startsWith('The proprietor seeks a term loan of'));
    expect(at).toBeGreaterThan(0);
    expect(all[at].right).toBeGreaterThan(EDGE - 60);
  });

  it('keeps the name of the average without the last part year on one line (Annexure D)', async () => {
    expect(await lines(files(YEARLY))).toContainEqual(expect.stringMatching(/^Average without 2036-37, the last part year \d+\.\d\d$/));
  });
});

describe('PR-33: Project at a glance on page 2', () => {
  it.each(EVERY)('%s: page 2 holds it whole, and page 3 opens the first chapter', async (name) => {
    const pages = await files(name).pages, own = pages[1].map((l) => l.text), next = pages[2].filter((l) => l.size > 14);
    expect(own).toContain('Project at a glance');
    expect(own.some((t) => t.startsWith('Key ratios'))).toBe(true);
    expect(own).toContain('Key observations');
    expect(next[0].text).toMatch(/^0?1 Promoter and enterprise$/);
    expect(pages[2].map((l) => l.text).join('\n')).not.toMatch(/Project at a glance, continued|Key observations/);
  });

  it('sets the eight ratios four to a row, each figure beside its benchmark, and Cost of project beside Means of finance', async () => {
    const pages = await files(YEARLY).pages, own = pages[1].map((l) => l.text), at = own.findIndex((t) => t.startsWith('Key ratios'));
    const grid = own.slice(at + 1, at + 7);
    expect(grid.filter((t) => (t.match(/[≥≤] \d+\.\d\d/g) ?? []).length === 4)).toHaveLength(2);
    expect(own).toContainEqual(expect.stringMatching(/^Cost of project Means of finance$/));
    expect(own.join('\n')).toMatch(/working[- ]capital/i);
  });

  it.each(EVERY)('%s: the contents on the cover stay clear of the particulars at its foot', async (name) => {
    const pages = await files(name).pages, cover = pages[0], at = (re: RegExp) => cover.find((l) => re.test(l.text))!;
    const foot = at(/^(Projection period|PROJECTION PERIOD|Report reference)/i), entries = cover.filter((l) => /^(0?\d+|[A-H]) .+ \d+$/.test(l.text));
    expect(entries.length).toBeGreaterThan(6);
    expect(Math.min(...entries.map((l) => l.y))).toBeGreaterThan(foot.y + 8);
  });
});

describe('PR-34: Chapter 5 without empty capacity lines', () => {
  it('on yearly sales alone, prints no capacity row and no capacity stub, in any copy', async () => {
    const f = files(YEARLY), cells = (await f.sheets).flatMap((s) => s.data.flat()).filter((x): x is string => typeof x === 'string');
    for (const said of [await lines(f), await f.word, cells, docText(f.doc).split('\n')]) {
      expect(said.filter((t) => /Capacity utilisation|Installed capacity and projected utilisation/.test(t))).toEqual([]);
      expect(said.filter((t) => /— —|— \| —/.test(t))).toEqual([]);
    }
    // The chapters close up: the second is the programme, and none is left out of the count.
    const chapters = f.doc.parts.map((p) => /^(\d+)\. /.exec(p.section ?? '')?.[1]).filter(Boolean).map(Number);
    expect(chapters).toEqual(chapters.map((_, i) => i + 1));
  });

  it('with a product schedule, keeps the capacity row, its figures filled', async () => {
    expect(await lines(files('the worked example over ten years'))).toContainEqual(expect.stringMatching(/^Capacity utilisation.* \d+%/));
  });
});

describe('PR-36: the IRR’s cash flows under one heading', () => {
  const HEAD = 'Annual net cash inflows (cash available less working-capital margin addition)';
  it.each([YEARLY, 'costs too high'])('%s: the words once in the PDF, Word and Excel copies, then a row a year', async (name) => {
    const f = files(name), cells = (await f.sheets).flatMap((s) => s.data.map((r) => String(r[0] ?? '')));
    for (const said of [await lines(f), (await f.word).map((l) => l.replace(/( \| )+$/, '').trim()), cells]) {
      expect(said.filter((t) => t.startsWith(HEAD))).toHaveLength(1);
      expect(said.filter((t) => /less addition to margin for working capital/.test(t))).toEqual([]);
      const at = said.findIndex((t) => t.startsWith(HEAD));
      expect(said.slice(at + 1, at + 4).map((t) => /^\d{4}-\d\d/.exec(t)?.[0])).toEqual(['2027-28', '2028-29', '2029-30']);
    }
  });
});

describe('PR-32: the documents to submit, by what was entered', () => {
  const said = (name: string) => {
    const t = docText(files(name).doc).split('\n'), i = t.findIndex((l) => l === 'Constitution, KYC and registration | '), j = t.findIndex((l, k) => k > i && /^\d+\. Statutory/.test(l));
    expect(i).toBeGreaterThan(0);
    return t.slice(i, j).join('\n');
  };
  it('a new proprietorship with a building, machinery and a property', () => {
    const t = said(YEARLY);
    for (const has of ['PAN of the proprietor, with Aadhaar', 'Udyam Registration Certificate', 'GST registration certificate', 'Civil estimate', 'Supplier quotations', 'Title deed of the property', 'for the last 13 years', 'Valuation report', 'Rent or lease deed', 'Income-tax returns of the proprietor for the last 3 years']) expect(t).toContain(has);
    for (const not of ['Partnership deed', 'Memorandum', 'CGTMSE', 'Government scheme', 'Past performance of the existing business']) expect(t).not.toContain(not);
    // Each amount is the report's own: the machinery entered, 60 lakh, and the building, 20 lakh.
    expect(t).toMatch(/Supplier quotations.* \| Plant and machinery: ₹60\.00 lakh/);
    expect(t).toMatch(/Civil estimate.* \| Building: ₹20\.00 lakh/);
  });
  it.each([
    ['a firm, growing', ['Partnership deed and registration certificate of the firm', 'PAN of the firm', 'Financial statements and income-tax returns of the business for the last 3 years', 'GST returns'], ['LLP', 'Memorandum', 'has no past accounts']],
    ['an LLP', ['LLP agreement and certificate of incorporation', 'PAN of the LLP'], ['Partnership deed', 'Memorandum']],
    ['a company under CGTMSE', ['Certificate of incorporation, Memorandum and Articles of Association', 'Board resolution', 'Consent of the borrower to CGTMSE cover'], ['Partnership deed', 'Title deed of the property', 'Encumbrance']],
    ['PMEGP', ['Government scheme: PMEGP', 'KVIC portal', 'EDP training certificate', 'Rural area certificate', 'Class VIII pass certificate | Project cost above ₹10 lakh: PMEGP guidelines'], ['PMFME', 'FSSAI']],
    ['PMFME', ['Government scheme: PMFME', 'FSSAI'], ['PMEGP', 'KVIC', 'EDP']],
  ] as const)('%s', (name, has, not) => {
    const t = said(name);
    for (const x of has) expect(t).toContain(x);
    for (const x of not) expect(t).not.toContain(x);
  });
  it('stands before the declaration in all three copies', async () => {
    const f = files(YEARLY), word = await f.word, at = (xs: string[], re: RegExp) => xs.findIndex((t) => re.test(t));
    const pdf = (await f.pages).slice(2).flat().filter((l) => l.size > 14).map((l) => l.text);
    expect(at(pdf, /Statutory approvals and declaration$/) - at(pdf, /^0?9 Documents to submit with this application$/)).toBe(1);
    expect(at(word, /^9\. Documents to submit/)).toBeLessThan(at(word, /^10\. Statutory/));
    expect(at(word, /^9\. Documents to submit/)).toBeGreaterThan(0);
    expect((await f.sheets).some((s) => s.data.some((r) => String(r[0] ?? '').startsWith('Encumbrance certificate')))).toBe(true);
  });
  it('a scheme’s security says the property’s value once, never “none” beside it', () => {
    expect(docText(files('PMFME').doc)).not.toContain('No collateral specified');
  });
});

describe('PR-37: the figures and signs', () => {
  it('prints whole months of sales: those of the first year, then 12 a year', async () => {
    // Drawn November 2026: sales from November 2027 leave 5 months to March 2028, and from September 7.
    const f = files(YEARLY), months = ['5', ...Array.from({ length: 9 }, () => '12')];
    expect(docText(files('sales from September').doc)).toMatch(/\nMonths of sales( \|)? 7 \| 12 \| 12/);
    const pdf = (await lines(f)).filter((t) => t.startsWith('Months of sales ')).flatMap((t) => t.slice(16).split(' '));
    expect(pdf).toEqual(months);
    const word = (await f.word).filter((t) => t.startsWith('Months of sales | ')).flatMap((t) => t.split(' | ').slice(1));
    expect(word).toEqual(months);
    const excel = (await f.sheets).flatMap((s) => s.data).filter((r) => r[0] === 'Months of sales').flatMap((r) => r.slice(1)).filter((x) => x !== null);
    expect(excel).toEqual(months.map(Number));
  });

  it.each([YEARLY, 'costs too high', 'PMEGP', 'a loan of ₹12 crore'])('%s: no hyphen for a minus, no “Rs”, no box for a sign the letters lack', async (name) => {
    const f = files(name);
    for (const said of [await lines(f), await f.word]) {
      expect(said.filter((t) => /(^|[\s|(])-[\d₹]|\bRs\.? ?\d|[\uFFFD\u25A1]|>=|<=/.test(t))).toEqual([]);
      const all = said.join('\n');
      for (const sign of ['₹', '−', '÷', '≥', '≤']) expect(all).toContain(sign);
    }
  });

  it.each(['yearly sales, ten years', 'a loan of ₹86.59 lakh', 'a loan of ₹12 crore'])('%s: the repayment schedule keeps every amount whole', async (name) => {
    const all = await under(files(name), /^[GH] Term loan repayment schedule/, /^$/), rows = all.filter((l) => /^[A-Z][a-z]{2} 20\d\d /.test(l.text));
    expect(rows.length).toBeGreaterThan(55);
    // A row holds its month, number, interest, principal and balance, or a year its total, once or twice over; a broken amount would leave a stray.
    const ONE = String.raw`([A-Z][a-z]{2} 20\d\d( \d+| —)?|FY 20\d\d-\d\d)( [\d,]+| —){3}`;
    expect(rows.filter((l) => !new RegExp(`^${ONE}( ${ONE})?$`).test(l.text)).map((l) => l.text)).toEqual([]);
    expect(all.filter((l) => /(^|\s)[\d,]*,\d?\d?(\s|$)/.test(l.text)).map((l) => l.text)).toEqual([]);
  });
});
