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
import { reportOf } from '../site/src/doc/sheets';
import { lockedWords, restOf } from '../site/src/report/Companion';
import { reportDoc } from '../site/src/report/document';
import { preview } from '../site/src/report/model';
import { downloadPages } from '../site/src/report/pages';
import { APPLICATIONS, carried } from './report-cases';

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

/**
 * Rahul's review of PR #696, 26-12-2026 (ledger UX-93): page 2 and the sentence on page 4 gave ₹144.03 lakh as the total
 * credit exposure, and the table under it 153.22; and the check said 8 or 18 pages of a PDF that had 21.
 */
describe('UX-93: one figure under one name', () => {
  const OWED = 'interest added to the loan', LATER = 'interest added past the first sale';
  /** Every amount given as the total credit exposure, in ₹ lakh to two places: the first figure after the words. */
  const totals = (said: string[]) => [...said.join(' ').matchAll(/total credit exposure[^\d]{0,90}?(\d[\d,]*(?:\.\d+)?)/gi)]
    .map((m) => { const n = Number(m[1].replace(/,/g, '')); return (n > 1e5 ? n / 1e5 : n).toFixed(2); });
  const excel = async (f: Files) => (await f.sheets).flatMap((s) => s.data).map((r) => r.filter((c) => c !== null && c !== '').join(' | '));

  it.each([OWED, LATER, 'PMEGP', YEARLY])('%s: the total credit exposure is the limits as sanctioned, wherever a copy names it', async (name) => {
    const f = files(name), want = name === OWED || name === LATER ? '144.03' : totals(await lines(f))[0]; // 94.03 + 50.00
    for (const said of [await lines(f), await f.word, await excel(f)]) {
      const all = totals(said);
      expect(all.length).toBeGreaterThanOrEqual(3); // page 2, the sentence and the table
      expect([...new Set(all)]).toEqual([want]);
    }
  });

  it('names the sum with the interest apart, and it is the loan grown month by month', async () => {
    // By hand: ₹94,03,000 at 9.36% a year, 0.78% a month, for the 12 months to the first sale, then 18.
    const grown = (n: number) => { let owed = 9403000; for (let i = 0; i < n; i++) owed *= 1.0078; return owed; };
    const lakh = (n: number) => (n / 1e5).toFixed(2);
    expect([lakh(grown(12) - 9403000), lakh(grown(12) + 5000000)]).toEqual(['9.19', '153.22']);
    for (const [name, n, interest, peak] of [
      [OWED, 12, 'Interest during construction, capitalised to the term loan', 'Peak exposure (including capitalised IDC)'],
      [LATER, 18, 'Interest during the moratorium, capitalised to the term loan', 'Peak exposure (including capitalised interest)'],
    ] as const) {
      const f = files(name), rows = [`${interest} | ${lakh(grown(n) - 9403000)}`, `${peak} | ${lakh(grown(n) + 5000000)}`];
      const word = (await f.word).map((t) => t.replace(/[ |]+$/, ''));
      expect(word).toEqual(expect.arrayContaining(rows));
      expect(await excel(f)).toEqual(expect.arrayContaining(rows));
      expect(await lines(f)).toContainEqual(expect.stringMatching(new RegExp(`^Peak exposure \\(including capitalised .*${lakh(grown(n) + 5000000).replace('.', '\\.')}$`)));
    }
  });

  it('prints no peak where the interest is paid as it falls due', async () => {
    const all = [...await lines(files(YEARLY)), ...await files(YEARLY).word];
    expect(all.filter((t) => /Peak exposure/.test(t))).toEqual([]);
  });

  it('says why the last year counts twelve months of sales while its loan closes part-way', async () => {
    // Drawn in November 2026 over 120 months: the last instalment falls in October 2036.
    const note = 'The term loan closes in October 2036, part-way through 2036-37; operations run all 12 months of that year.';
    const f = files(OWED);
    for (const said of [(await lines(f)).join(' '), (await f.word).join(' '), (await excel(f)).join(' ')]) expect(said).toContain(note);
  });

  it('asks an encumbrance certificate for the last 13 years (or as required by the lender)', async () => {
    const f = files(YEARLY);
    expect(await f.word).toContainEqual(expect.stringContaining('Encumbrance certificate of the property for the last 13 years (or as required by the lender)'));
  });
});

describe('UX-93: the check says the pages of the download, at the report type chosen', () => {
  it.each(['basic', 'advanced', 'professional'] as const)('%s: the pages counted are the PDF’s own, and so is its contents', async (level) => {
    const s = { ...carried('added'), level }, p = preview(s), counted = downloadPages(s, p, '2026-12-26')!;
    const whole = reportDoc(s, p, '2026-12-26')!, pdf = (await pdfLines(pdfOf(whole, DAY))) as Line[][];
    expect(counted.total).toBe(pdf.length);
    expect(counted.free).toBe(2); // the cover with its contents, and Project at a glance
    for (const [name, page] of counted.sections) {
      const title = name.replace(/^(\d+)\. |^Annexure ([A-Z]) · /, '').split(' ').slice(0, 3).join(' ');
      expect(pdf[page - 1].map((l) => l.text).join('\n'), `${name} on page ${page}`).toContain(title);
    }
    expect(lockedWords(counted)).toBe(`The cover, the contents and the report at a glance show here. The other ${pdf.length - 2} pages open with the download.`);
    expect(restOf(counted)).toEqual({ contents: counted.sections, says: `Pages 3 to ${pdf.length} open with the download` });
  });
  it('gives no number until the pages are counted', () => {
    expect([lockedWords(), restOf().says].join(' ')).not.toMatch(/\d/);
  });
  it('sets the later years of a split table at the width of the years above', () => {
    const years = Array.from({ length: 10 }, (_, i) => ({ label: `20${27 + i}-${28 + i}` }));
    const row = (name: string, x: string) => ({ cells: [{ text: name }, ...years.map(() => ({ text: x }))] });
    const table = { columns: [{ label: 'Ratio (%)' }, ...years], rows: [row('Return on capital employed (ROCE)', '27.90 / 1,00,000'), row('Break-even, share of sales', '49.10 / 1,00,000')] };
    // The screen takes the PDF's own columns (doc/sheets.ts), so both runs of a split table hold a year to one width.
    const runs = reportOf({ title: 'T', header: 'T', footer: '', creator: '', parts: [{ name: 'A', blocks: [{ kind: 'table', table }] }] }).sheets.flatMap((p) => p.frags).filter((f) => f.k === 'table');
    expect(runs.length).toBeGreaterThan(1);
    const widths = new Set(runs.flatMap((f) => f.g.map((g) => f.colW[g].toFixed(3))));
    expect(widths.size).toBe(1);
    for (const f of runs) expect(f.keyW).toBeGreaterThan(f.colW[f.g[0]]);
  });
});
