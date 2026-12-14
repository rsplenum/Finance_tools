/**
 * The DSCR statement to download (site/src/dscr/document.ts), tested on its text: the document as built, the PDF as
 * pdf.js reads it back, the Excel copy as read-excel-file reads it back, and the Word copy as mammoth reads it back
 * (scripts/read-doc.mjs). The three read alike, part for part, and the Excel copy holds the engine's figures as numbers,
 * never a formula (D-DOC-21). Figures: fictional cases A and A′ (docs/GOLDEN-CASES.md), worked
 * by hand in tests/dscr.test.ts and tests/dscr-page.test.ts; model-worked until the owner confirms them.
 */
import { describe, it, expect } from 'vitest';
import DSCR from '../engine/data/dscr.json';
import DEFAULTS from '../engine/data/defaults.json';
import { PRESETS } from '../engine/dscr';
import { levelFor } from '../engine/ratios';
import { HOLIDAY_BAND, docText, type Doc, type Row } from '../site/src/doc/doc';
import { docxOf } from '../site/src/doc/docx';
import { pdfOf } from '../site/src/doc/pdf';
import { printable } from '../site/src/doc/face';
import { xlsxOf } from '../site/src/doc/xlsx';
import { crc32, zip } from '../site/src/doc/zip';
import { docNeeds, docStatus, fileName, sourceForLender, statementDoc } from '../site/src/dscr/document';
import { ID_SAID, boxSaid } from '../site/src/ids';
import { ASSUMED, ASSUMED_SET, BORROWER_CHOICES, START, preview, tidyAmount, withBorrower, type Preview, type State } from '../site/src/dscr/model';
import { barsOf, exampleState, pastBarsOf, readingOf } from '../site/src/dscr/worked';
import { W } from '../site/src/dscr/words';
import { SITE_NAME } from '../site/src/site';
import { shortFigures } from './chart-sources';
import { docxLines, docxPart, formulaParts, pdfPages, workbook, zipPart } from '../scripts/read-doc.mjs';

const TODAY = '2026-09-30', MADE = new Date('2026-09-30T10:00:00Z');
const FACTS = { borrower: 'Asha Traders', lender: 'Example Bank, Pune branch', preparedBy: '' };
const LOAN_A = { amount: '12 L', ratePct: '12', disbursed: '2026-04', moratoriumMonths: '6', instalments: '12', repayment: 'quarterly' } as const;

// Fictional case A′, the owner's quick path: case A's loan and this year's figures; the rest as assumed. Worked by hand
// in tests/dscr-page.test.ts: cash available 4,00,392, 4,22,624, 4,45,488, 4,73,072 against debt service 3,41,000,
// 5,02,000, 4,54,000, 2,09,000; DSCR 1.17, 0.84, 0.98, 2.26; average 1.16, lowest 0.84 in 2027-28.
// Working-capital interest held at 50,000 every year (Same every year, chosen), as when these figures were worked; the
// assumption that it grows with sales (DSCR row C, point 5) is worked in tests/dscr-page.test.ts.
const A2: State = {
  ...ASSUMED, loan: { ...LOAN_A }, doc: FACTS,
  cells: { ...ASSUMED.cells, pbdit: ['5,00,000'], depreciation: ['1,50,000'], interestOther: ['50,000'] },
  modes: { ...ASSUMED.modes, interestOther: 'same' },
  rates: { pbdit: '10' },
};
// Fictional case A as a CA's projection (tests/dscr-page.test.ts), with no target and nothing typed for the document.
const CASE_A: State = {
  ...START, source: 'plan', method: 'common', loan: { ...LOAN_A },
  cells: { pbdit: ['5,00,000', '7,50,000', '8,00,000', '8,00,000'], depreciation: ['1,50,000', '1,30,000', '1,10,000', '1,00,000'], interestOther: ['50,000'], taxPct: ['25'] },
  modes: { pbdit: 'years', depreciation: 'years', nonCash: 'none', otherLoans: 'none', interestOther: 'same', taxPct: 'same' },
};
// Own yearly figures, no loan typed: 2026-27 has no instalment, so it is not counted. By hand: A 1,50,000, 1,60,000,
// 1,60,000 against B 50,000, 1,40,000, 1,20,000; by totals 3,20,000 ÷ 2,60,000 = 1.231; by mean (1,60,000 ÷ 1,40,000 +
// 1,60,000 ÷ 1,20,000) ÷ 2 = (1.142857 + 1.333333) ÷ 2 = 1.238095. 2026-27's DSCR, 1,50,000 ÷ 50,000 = 3.00, is left out.
const OWN: State = {
  ...START, source: 'own', method: 'common', firstYear: '2026-27', yearCount: '3', doc: FACTS,
  cells: { pat: ['60,000', '80,000', '1,00,000'], depreciation: ['40,000', '40,000', '40,000'], interestTL: ['50,000', '40,000', '20,000'], principalTL: ['0', '1,00,000', '1,00,000'] },
  modes: { nonCash: 'none' }, target: { average: '1.5', minimum: '' },
};
const MEAN: State = { ...OWN, method: 'choose', choice: { interest: 'term-loans', leases: 'no', years: 'repayment', average: 'mean' } };
// Fictional case P (tests/dscr.test.ts): a proprietor; EMIs of 25,000 a month running on and 15,000 a month to December
// 2027; the new asset's 3,60,000 a year from October 2026.
const P: State = withBorrower({
  ...A2,
  cells: { ...A2.cells, pbdit: ['15 L'], depreciation: ['2 L'], interestOther: ['1 L'] },
  modes: { ...A2.modes, otherLoans: 'emi', assetIncome: 'from' },
  running: [{ emi: '25,000', last: '' }, { emi: '15,000', last: '2027-12' }], asset: { yearly: '3,60,000', from: '2026-10' },
}, 'proprietor');

const build = (s: State) => {
  const p = preview(s), doc = statementDoc(s, p, TODAY);
  if (!doc) throw new Error('no document');
  const text = docText(doc);
  return { p, doc, text, lines: text.split('\n') };
};
/**
 * Where every figure on paper may come from: the page's own figures and chart (in lakh, as the page draws it), each chart's
 * amounts in lakh or crore (`shortFigures`, UX-43.10), what the user typed, the dated data and the lender's usual levels from engine/data/ratios.json.
 */
const sourcesOf = (s: State, p: Preview, more: string[] = []) => [JSON.stringify(p), JSON.stringify(s), JSON.stringify(DSCR), JSON.stringify(DEFAULTS),
  JSON.stringify(barsOf(p)), JSON.stringify(pastBarsOf(p)), levelFor('dscrAverage', 'fresh').toFixed(2), levelFor('dscrLowest', 'fresh').toFixed(2), tidyAmount(s.loan.amount),
  ...Object.values(s.cells).flat().map(tidyAmount), '30-09-2026', SITE_NAME, ...shortFigures(statementDoc(s, p, TODAY)!), ...more].join('\n');
/** The one line naming a target: the assumption, printed whole in chapter 3 (DSCR8 B4). */
const TARGET_ASSUMED = "The lender's target: Average 1.50, lowest year 1.25. The commonly quoted examples; each lender sets its own.";
const figuresIn = (t: string) => t.match(/\d+(?:,\d+)*(?:\.\d+)?/g) ?? [];

// The months under the holiday band (REP1: the holiday named once over its months), up to the next band or year.
const underHoliday = (lines: string[]) => lines.flatMap((l, i) => {
  if (l !== HOLIDAY_BAND) return [];
  const end = lines.findIndex((x, j) => j > i && !x.includes(' | '));
  return lines.slice(i + 1, end < 0 ? undefined : end);
});

describe('what the document asks that the page does not', () => {
  it('the borrower\'s name and the lender, each once; who prepared it only if wanted', () => {
    expect(docNeeds({ borrower: '', lender: ' ', preparedBy: '' })).toEqual(["The borrower's name", 'The lender']);
    expect(docNeeds(FACTS)).toEqual([]);
    expect(docNeeds({ ...FACTS, preparedBy: 'R. Iyer & Co.' })).toEqual([]);
  });
  it('asks for English letters where the PDF could not print the name as typed', () => {
    expect(printable('Müller & Söhne (Pune) – 2nd unit')).toBe(true);
    expect(printable('श्री गणेश ट्रेडर्स')).toBe(false);
    expect(docNeeds({ ...FACTS, borrower: 'श्री गणेश ट्रेडर्स' })).toEqual(["The borrower's name, in English letters"]);
  });
  it('the address and the purpose only if given; no box takes a PAN, GSTIN, Udyam or Aadhaar number (D-BIZ-39 point 7)', () => {
    expect(docNeeds({ ...FACTS, address: '12 MIDC Road, Bhosari, Pune 411026', purpose: 'A new CNC machine' })).toEqual([]);
    // Each of the document's boxes refuses an ID number, said under the box and listed as still needed.
    const ids = ['PAN ABCDE1234F', 'GSTIN 27ABCDE1234F1Z5', 'UDYAM-MH-26-0012345', 'Aadhaar 2341 2341 2346'];
    for (const id of ids) {
      expect(boxSaid(`12 MIDC Road, ${id}`)).toBe(ID_SAID);
      expect(docNeeds({ ...FACTS, borrower: `Asha Traders ${id}`, lender: `Example Bank ${id}`, preparedBy: id, activity: id, address: id, purpose: id })).toEqual([
        "The borrower's name, without the ID number", 'The lender, without the ID number', 'Prepared by, without the ID number',
        "The business's work, without the ID number", 'The address, without the ID number', "The loan's purpose, without the ID number",
      ]);
    }
    // Twelve digits that fail Aadhaar's check, a phone number and an amount are left alone.
    for (const t of ['Phone 98765 43210', '2341 2341 2345', '12,00,00,00,000']) expect(boxSaid(t)).toBeUndefined();
    expect(docNeeds({ ...FACTS, address: 'पुणे', purpose: 'मशीन' })).toEqual(['The address, in English letters', "The loan's purpose, in English letters"]);
    // DSCR8d, D-12 point 34: what the business does, only if given, in letters the PDF prints.
    expect(docNeeds({ ...FACTS, activity: 'Makes auto parts for car makers' })).toEqual([]);
    expect(docNeeds({ ...FACTS, activity: 'ऑटो पार्ट्स' })).toEqual(["The business's work, in English letters"]);
  });
  it('names the file after the borrower, and says provisional while anything is missing', () => {
    expect(fileName(A2, preview(A2), 'pdf')).toBe('DSCR statement - Asha Traders.pdf');
    expect(fileName({ ...A2, doc: { ...FACTS, borrower: ' A/B: Traders ' } }, preview(A2), 'xlsx')).toBe('DSCR statement - A B Traders.xlsx');
    expect(fileName(CASE_A, preview(CASE_A), 'pdf')).toBe('DSCR statement (provisional).pdf');
  });
  it('makes no document until the statement shows figures', () => {
    expect(statementDoc(ASSUMED, preview(ASSUMED), TODAY)).toBeUndefined();
  });
});

describe('fictional case A′, complete: the statement for the lender', () => {
  const { p, doc, text, lines } = build(A2);
  it('opens at a glance: who asks and for what, the status, the benchmarks tested with the answer against each, each year against its benchmark, the debt it can service, the questions', () => {
    expect(lines.slice(3, 27)).toEqual([
      'Asha Traders', 'Debt service coverage ratio (DSCR), 2026-27 to 2029-30', 'Lender: Example Bank, Pune branch', 'Prepared on: 30-09-2026',
      'Loan asked: ₹12,00,000 at 12% a year, 12 instalments, equal principal every quarter', 'Status: Every input given. A lender will still ask for the documents behind these figures.',
      // Rahul's point 2 (PAPER1f): the two benchmarks the user set, each with the answer. By hand: lowest 0.84 < 1.25,
      // average 1.16 < 1.50, so both fall short.
      'The benchmarks tested',
      'Under each figure, its benchmark',
      'Any one year (lowest year, 2027-28): 0.84 ≥ 1.25 Falls short',
      // DSCR8 B1, Q4 open: the first part year's average shown beside, never tested. By hand: (17,41,576 − 4,00,392) ÷
      // (15,06,000 − 3,41,000) = 13,41,184 ÷ 11,65,000 = 1.151; without both, 8,68,112 ÷ 9,56,000 = 0.908.
      'On average (total cash available ÷ total debt service; 0.98 without 2029-30, the last part year): 1.16 ≥ 1.50 Falls short',
      // Rahul's fifth review, point 5: each year's cash and what is due in one picture, its DSCR at the row's end, every
      // counted year below the benchmark marked. By hand: 4.00 ÷ 3.41 = 1.17, 4.23 ÷ 5.02 = 0.84, 4.45 ÷ 4.54 = 0.98, 4.73 ÷ 2.09 = 2.26.
      'Year by year: cash for the loan, what is due, and the DSCR', '₹ lakh, cash / due', 'Cash available | Due',
      '2026-27 (below the benchmark, part year, 2 of 4 instalments): 4.00 | 3.41 | DSCR 1.17', '2027-28 (below the benchmark): 4.23 | 5.02 | DSCR 0.84',
      '2028-29 (below the benchmark): 4.45 | 4.54 | DSCR 0.98', '2029-30 (part year, 2 of 4 instalments): 4.73 | 2.09 | DSCR 2.26',
      // DSCR8 B1: how far from the benchmark in the lowest year. By hand: 1.25 × 5,02,000 − 4,22,624 = 2,04,876 short; the
      // PBDIT to find before tax at 31.2%, 2,04,876 ÷ 0.688 = 2,97,785, 54.1% of 2027-28's 5,50,000.
      'Short in 2027-28: about ₹2.05 lakh below the cash 1.25 needs', 'PBDIT must rise by: about ₹2.98 lakh 54.1% more, in 2027-28',
      // Rahul's point 14: how much debt it can service, the one limit, against what is asked.
      'How much debt it can service', 'Largest loan, ₹', 'The years ahead: ₹7,61,539', 'You apply for ₹12,00,000',
      'Cash available is before the stock and debtors growth ties up and worn machines replaced: no cash check of those is made. Each test is against the benchmarks set on the page.',
    ]);
    expect(p.one!.limits).toHaveLength(1);
    // The engine's limit (tests/dscr.test.ts holds its second computation); the document only writes it in rupees.
    // By hand: cash available less 31.2% of the loan's interest is 3,56,400, 3,90,800 and 4,28,640 before 2029-30, the
    // last part year (D-POL-25); at k × ₹12 lakh, (11,75,840 + 0.312 × 2,97,000 k) ÷ 12,97,000 k ≥ 1.50 gives
    // k ≤ 11,75,840 ÷ 18,52,836, ₹7,61,539. The lowest year alone would allow ₹7,87,273; the average without binds.
    expect(p.one!.limits[0].amount).toBe(761539);
    // A second computation: the same case worked again with the loan set at ₹7,61,539 meets the average without 2029-30
    // at the line (to the second decimal), and ₹10,000 more falls short of it.
    const at = (amount: string) => preview({ ...A2, loan: { ...A2.loan, amount } }).verdict!.rows!;
    expect(at('7,61,539').every((r) => r.ok)).toBe(true);
    expect(at('7,61,539').find((r) => r.id === 'average')?.without?.text).toBe('1.50');
    expect(at('7,71,539').some((r) => !r.ok)).toBe(true);
    // The chapters, each a credit question (SPEC4).
    const contents = lines.indexOf('The questions this statement answers');
    expect(lines.slice(contents + 1, contents + 5)).toEqual(['1. Can the business repay the loan?', '2. If things go worse', '3. Where the figures come from', '4. How the loan is repaid']);
    expect(doc.header).toBe('DSCR statement · Asha Traders');
    expect(doc.mark).toBeUndefined();
    expect(text).not.toMatch(/provisional|still needed/i);
  });
  it('gives the average and the lowest year again under the working; no verdict, and the largest loan, the fewest instalments and the target stay on the page', () => {
    const at = (l: string) => lines.lastIndexOf(l);
    expect(lines).toContain('Average DSCR: 1.16 total cash available ÷ total debt service');
    expect(lines).toContain('Lowest year: 0.84 in 2027-28');
    expect(at('Average DSCR: 1.16 total cash available ÷ total debt service')).toBeGreaterThan(at('DSCR (A ÷ B) | 1.17 | 0.84 | 0.98 | 2.26 | 1.16'));
    expect(at('DSCR (A ÷ B) | 1.17 | 0.84 | 0.98 | 2.26 | 1.16')).toBeGreaterThan(at('1. Can the business repay the loan?'));
    expect(at('For Asha Traders')).toBeGreaterThan(at('Lowest year: 0.84 in 2027-28'));
    for (const t of [p.verdict?.text, p.largest?.text, p.fewest?.text]) {
      expect(t).toBeTruthy();
      expect(text).not.toContain(t);
    }
    // The target only as the assumption it is (DSCR8 B4), never as a verdict.
    expect(lines.filter((l) => /target/i.test(l))).toEqual([TARGET_ASSUMED]);
  });
  it('shows the whole working as the page does, every line, nil lines too', () => {
    expect(text).toContain('Rupees | 2026-27 | 2027-28 | 2028-29 | 2029-30');
    expect(text).toContain('Cash available (A) | 4,00,392 | 4,22,624 | 4,45,488 | 4,73,072');
    expect(text).toContain('Debt service (B) | 3,41,000 | 5,02,000 | 4,54,000 | 2,09,000');
    expect(text).toContain('DSCR (A ÷ B) | 1.17 | 0.84 | 0.98 | 2.26');
    for (const l of p.statement!.lines) expect(lines).toContain(l.kind === 'head' ? l.label : [l.label, ...l.values, l.total?.text].join(' | '));
    // The Total column, worked by hand: 4,00,392 + 4,22,624 + 4,45,488 + 4,73,072 = 17,41,576; 3,41,000 + 5,02,000 +
    // 4,54,000 + 2,09,000 = 15,06,000; 17,41,576 ÷ 15,06,000 = 1.1564, the average.
    expect(lines).toContain('Rupees | 2026-27 | 2027-28 | 2028-29 | 2029-30 | Total');
    expect(lines).toContain('Cash available (A) | 4,00,392 | 4,22,624 | 4,45,488 | 4,73,072 | 17,41,576');
    expect(lines).toContain('Debt service (B) | 3,41,000 | 5,02,000 | 4,54,000 | 2,09,000 | 15,06,000');
    expect(lines).toContain('DSCR (A ÷ B) | 1.17 | 0.84 | 0.98 | 2.26 | 1.16');
  });
  it('states the method in plain words, with its source; not how far this site checked it, and not the planning rules', () => {
    expect(lines).toContain('Common term-loan DSCR.');
    expect(lines).toContain('Cash available (A) = profit after tax + depreciation + other non-cash charges (amortisation, amounts written off) + interest on term loans.');
    expect(lines).toContain('Debt service (B) = term-loan instalments (principal) + interest on term loans.');
    expect(lines).toContain('Years counted: years with a term-loan instalment.');
    expect(lines).toContain('The average: total cash available ÷ total debt service. The lowest year is the lowest DSCR among the years counted.');
    expect(lines).toContain('Source: Term-loan practice of Indian banks and chartered accountants: (net profit + depreciation + interest on term loans) ÷ (principal + interest on term loans), averaged over the repayment years. Dated 30-09-2026.');
    expect(text).not.toMatch(/checked|could not be opened|summaries|docs\//i);
    expect(text).not.toContain('How the figures are built');
    for (const rule of DSCR.planning.rules) expect(text).not.toContain(rule);
  });
  it('words every method\'s source for the lender: where it comes from, without this site\'s notes on checking it', () => {
    for (const x of PRESETS) {
      const t = sourceForLender(x.source);
      expect(t).not.toMatch(/checked|could not be opened|summaries|docs\//i);
      expect(x.source.startsWith(t.slice(0, 40))).toBe(true);
    }
    expect(sourceForLender(PRESETS[1].source)).toMatch(/^RBI circular DOR\.No\.BP\.BC\/13\/21\.04\.048\/2020-21 of 7 September 2020: .*period of the loan$/);
  });
  it('lists the facts entered once, and not the page\'s assumptions', () => {
    expect(lines).toContain('Amount: ₹12,00,000');
    expect(lines).toContain('Repaid: Equal principal every quarter');
    expect(lines).toContain('Instalments: 12 quarterly');
    expect(lines).toContain('Each instalment: Principal ₹1,00,000 a quarter, and interest on the balance every month.');
    expect(lines).toContain('Profit before interest, depreciation and tax: ₹5,00,000 in 2026-27, then growing 10% a year: the sales growth given, with the margin as in 2026-27');
    expect(lines).toContain('Depreciation: ₹1,50,000 every year');
    expect(lines).toContain('Tax rate (%): 31.2% every year');
    // DSCR8 B4 (D-12) sets aside D-DOC-03 for these: each assumption printed whole in chapter 3, with its reason, after
    // the figures entered, which leave out the lines it holds at None. Working-capital interest is chosen here (Same every
    // year), so not assumed; no loss carried in (TAX1) is; with its holiday, what the loan buys and how it is drawn (DSCR8c) are.
    expect(p.assumed).toHaveLength(12);
    const held = lines.indexOf(`Assumed until changed, as set on ${ASSUMED_SET}`), given = lines.indexOf('Taken as given');
    expect(held).toBeGreaterThan(lines.indexOf('3. Where the figures come from', lines.indexOf('3. Where the figures come from') + 1));
    for (const a of p.assumed) expect(lines.slice(held, given).some((l) => l.startsWith(`${a.what}: ${a.shown}.`))).toBe(true);
    expect(lines.slice(0, held).filter((l) => /^(Extra income from the new asset|(Term l|L)oans already running|Other non-cash charges[^:]*):/.test(l))).toEqual([]);
    expect(lines).toContain('The lender\'s target: Average 1.50, lowest year 1.25. The commonly quoted examples; each lender sets its own.');
    for (const t of ['The figures: ', 'Tax: On the profit after all interest and the depreciation entered', 'The average: The total cash available over the years counted ÷ their total debt service', 'What a DSCR leaves out: '])
      expect(lines.slice(given).some((l) => l.startsWith(t))).toBe(true);
    expect(text).not.toMatch(/docs\/|\.json|D-[A-Z]+-\d/);
  });
  it('reads alike in all three files: page 1, the statement and two annexes, each a page and a sheet (D-DOC-21)', () => {
    // DSCR8 B7: the rate stress and the DSCR over all borrowings make chapter 2 for every new loan.
    expect(doc.parts.map((x) => x.name)).toEqual(['At a glance', 'DSCR statement', 'Sensitivity', 'Basis', 'Repayment schedule']);
    expect(doc.parts.map((x) => x.blocks[0].kind === 'title' && x.blocks[0].text)).toEqual(['Asha Traders', '1. Can the business repay the loan?', '2. If things go worse', '3. Where the figures come from', '4. How the loan is repaid']);
    expect(text).toContain('2026-27 | 1,41,000 | 2,00,000 | 10,00,000');
    // December 2026, by hand: interest 1% of 12,00,000 = 12,000; the first quarterly instalment of 1,00,000.
    expect(text).toContain('Dec 2026 | 1 | 12,00,000 | 12,000 | 1,00,000 | 1,12,000 | 11,00,000');
  });
  it('holds no figure on paper the page did not already show or the user did not type (none is computed for the document)', () => {
    const figures = figuresIn(text), sources = sourcesOf(A2, p);
    expect(figures.length).toBeGreaterThan(300);
    expect(figures.filter((f) => !sources.includes(f))).toEqual([]);
  });
  it('prints every character in the PDF', () => {
    expect(lines.filter((l) => !printable(l))).toEqual([]);
  });
});

describe('the PDF, read back by pdf.js', () => {
  it('fictional case A′: page 1 at a glance; the statement and the signature on page 2; the annexes after; bookmarks and links', async () => {
    const { p, doc } = build(A2), bytes = pdfOf(doc, MADE), pages = await pdfPages(bytes);
    // DSCR8 B4: chapter 3 prints the assumptions whole, over three pages at 10 pt (INK1).
    expect(pages).toHaveLength(8);
    const first = pages[0].split('\n');
    expect(first.slice(0, 6)).toEqual([
      'DSCR statement · Asha Traders', 'Asha Traders', 'Debt service coverage ratio (DSCR), 2026-27 to 2029-30', 'Lender Example Bank, Pune branch Prepared on 30-09-2026',
      'Loan asked ₹12,00,000 at 12% a year, 12 instalments, equal principal every quarter', 'Status Every input given. A lender will still ask for the documents behind these figures.',
    ]);
    // The benchmarks tested, two tiles side by side, each with its answer.
    const tests = first.indexOf('The benchmarks tested Under each figure, its benchmark');
    expect(first.slice(tests, tests + 6)).toEqual(['The benchmarks tested Under each figure, its benchmark', 'Any one year On average', 'lowest year, 2027-28 total cash available ÷ total debt service; 0.98 without',
      '2029-30, the last part year', '0.84 1.16', 'Falls short ≥ 1.25 Falls short ≥ 1.50']);
    // A column a year, as the page draws them (ANSWER2b): pdf.js reads the columns across, line by line: the DSCRs, the
    // years, each year's cash / due, then the notes; the benchmark's line named once in the key, the years below it named.
    const pic = first.indexOf('Year by year: cash for the loan, what is due, and the DSCR ₹ lakh, cash / due');
    // A long note wraps under its year, never cut (F-1 point 1).
    expect(first.slice(pic, pic + 8)).toEqual(['Year by year: cash for the loan, what is due, and the DSCR ₹ lakh, cash / due', 'Cash available Due Cash needed for 1.25',
      '1.17 0.84 0.98 2.26', '2026-27 2027-28 2028-29 2029-30', '4.00 / 3.41 4.23 / 5.02 4.45 / 4.54 4.73 / 2.09',
      'below the benchmark, below the benchmark below the benchmark part year, 2 of 4', 'part year, 2 of 4 instalments', 'instalments']);
    // How far from the benchmark (DSCR8 B1), then how much debt it can service: the one limit, and the amount asked marked against it.
    expect(first.slice(pic + 8, pic + 12)).toEqual(['Short in 2027-28 PBDIT must rise by', 'about about', '₹2.05 lakh ₹2.98 lakh', 'below the cash 1.25 needs 54.1% more, in 2027-28']);
    expect(first.slice(pic + 12, pic + 18)).toEqual(['How much debt it can service Largest loan, ₹ lakh', 'The years ahead', '7.6', // ₹7,61,539 in lakh to one place (UX-43.10)
      'You apply for ₹12,00,000',
      'Cash available is before the stock and debtors growth ties up and worn machines replaced: no cash check of those', 'is made. Each test is against the benchmarks set on the page.']);
    // Two columns, read down then across (INK1): split each line at its page numbers.
    const entries = first.filter((l) => /^\d\. /.test(l)).flatMap((l) => l.match(/\d\. .+? [ .]*\d+(?= |$)/g) ?? []).map((e) => e.replace(/[ .]+(\d+)$/, ' … $1'));
    expect(entries.sort()).toEqual(['1. Can the business repay the loan? … 2', '2. If things go worse … 3', '3. Where the figures come from … 4', '4. How the loan is repaid … 7']);
    const second = pages[1].split('\n');
    expect(second[1]).toBe('1. Can the business repay the loan?');
    expect(second).toContain('Amount ₹12,00,000 Interest rate 12% a year');
    expect(second).toContain('Cash available (A) 4,00,392 4,22,624 4,45,488 4,73,072 17,41,576');
    expect(second).toContain('DSCR (A ÷ B) 1.17 0.84 0.98 2.26 1.16');
    // Every figure of the statement, in the order the page shows it, with its total.
    for (const l of p.statement!.lines) if (l.values.length) expect(second.some((x) => x.endsWith([...l.values, l.total?.text].join(' ')))).toBe(true);
    const under = second.indexOf('Average DSCR Lowest year');
    expect(second.slice(under, under + 3)).toEqual(['Average DSCR Lowest year', '1.16 0.84', 'total cash available ÷ total debt service in 2027-28']);
    // DSCR8 B6: the borrower signs the figures; Date and Place on one line keep the block on the statement's page.
    // INK1: as a CA signs, the date and place at the left, level with the signatory at the right.
    expect(second.slice(-4, -1)).toEqual(['The figures above are the borrower’s, for the borrower to sign; the working is from them.', 'For Asha Traders', 'Date: Place: Authorised signatory']);
    expect(pages[2].split('\n')[1]).toBe('2. If things go worse');
    expect(pages[3].split('\n')[1]).toBe('3. Where the figures come from');
    expect(pages.slice(3, 6).join('\n')).toContain('Taken as given');
    expect(pages[6].split('\n')[1]).toBe('4. How the loan is repaid'); // chapter 3 runs to three pages at 10 pt (INK1)
    pages.forEach((page, i) => expect(page).toMatch(new RegExp(`Page ${i + 1} of ${pages.length}$`)));
    const all = pages.join('\n');
    expect(all).toContain('Dec 2026 1 12,00,000 12,000 1,00,000 1,12,000 11,00,000');
    expect(all).toContain('Sep 2029 12 1,00,000 1,000 1,00,000 1,01,000 0');
    expect(all.replace("The lender's target: Average 1.50", '')).not.toMatch(/Provisional|target/i);
    // A bookmark for each part and a link from page 1's contents to each; "₹" from the one embedded face.
    const raw = new TextDecoder('latin1').decode(bytes);
    expect(raw.match(/\/Subtype \/Link/g)).toHaveLength(4);
    expect(raw).toMatch(/\/Type \/Outlines \/First \d+ 0 R \/Last \d+ 0 R \/Count 5/);
    expect(raw).toContain('/DisplayDocTitle true');
    expect(raw.match(/\/FontFile2/g)?.length).toBeGreaterThan(0);
  });
  it('fictional case A, provisional: marked on every page, with what is still needed; the usual levels when no target is typed', async () => {
    const { doc, lines } = build(CASE_A);
    expect(lines.slice(4, 6)).toEqual(['DSCR statement', 'Debt service coverage ratio (DSCR), 2026-27 to 2029-30']);
    expect(lines).toContain('Lender: Still needed');
    expect(lines).toContain('Status: Provisional: 2 still needed');
    const box = lines.indexOf('Provisional: 2 still needed');
    expect(lines.slice(box + 1, box + 3)).toEqual(["The borrower's name", 'The lender']);
    // No target typed: the lender's usual levels, from engine/data/ratios.json, named as such, with no answer against them
    // (the answer is against the user's own benchmarks only) and no year marked.
    expect(lines.find((l) => l.startsWith('2027-28: ') && l.endsWith('| DSCR 1.16'))).toBeTruthy();
    expect(lines).not.toContain('The benchmarks tested');
    expect(lines.join('\n')).not.toMatch(/Meets|Falls short|below the benchmark/);
    expect(lines.find((l) => l.startsWith('In its lowest year'))).toContain(`Lenders usually look for ${levelFor('dscrLowest', 'fresh').toFixed(2)} in any one year and ${levelFor('dscrAverage', 'fresh').toFixed(2)} on average.`);
    // Under the working, the strip as before, without the levels.
    expect(lines).toContain('Average DSCR: 1.45 total cash available ÷ total debt service');
    expect(lines).toContain('Lowest year: 1.16 in 2027-28');
    // The page still asks for a target (for its verdict); the document is complete without one.
    expect(preview(CASE_A).needs).toEqual(['A target DSCR for the average, the lowest year, or both']);
    expect(docStatus(CASE_A, preview(CASE_A))).toBe('2 details for the cover page');
    expect(docStatus({ ...CASE_A, doc: FACTS }, preview({ ...CASE_A, doc: FACTS }))).toBe('All questions answered');
    expect(fileName({ ...CASE_A, doc: FACTS }, preview({ ...CASE_A, doc: FACTS }), 'docx')).toBe('DSCR statement - Asha Traders.docx');
    const pages = await pdfPages(pdfOf(doc, MADE));
    for (const page of pages) expect(page.split('\n')[0]).toBe('DSCR statement Provisional');
    expect(pages[0]).toContain("• The borrower's name");
    // Each year's cash / due and its DSCR (point 5): by hand, 5.83 ÷ 5.02 = 1.16 in 2027-28; the average is said in words.
    expect(pages[0]).toContain('1.20 1.16 1.33 2.82\n2026-27 2027-28 2028-29 2029-30\n4.1 / 3.4 5.8 / 5.0 6.0 / 4.5 5.9 / 2.1'); // in lakh to one place (UX-43.10)
    expect(pages[0].replace(/\n/g, ' ')).toContain('1.45 times on average');
    // Case A by hand (tests/dscr.test.ts): cash available 4,10,250 and 5,83,000 against 3,41,000 and 5,02,000 in the
    // first two years; DSCR 1.2031, 1.1614, 1.3293 and 2.8218; average 1.45, lowest 1.16 in 2027-28.
    expect(pages[1]).toContain('Cash available (A) 4,10,250 5,83,000 6,03,500 5,89,750');
    expect(pages[1]).toContain('DSCR (A ÷ B) 1.20 1.16 1.33 2.82');
  });
  it('a long loan: the year columns split into tables that fit the page, every year kept', async () => {
    const s: State = { ...A2, loan: { amount: '50 L', ratePct: '10', disbursed: '2027-04', moratoriumMonths: '0', instalments: '144', repayment: 'emi' } };
    const { p, doc } = build(s), years = p.statement!.years;
    expect(years).toHaveLength(12);
    const text = (await pdfPages(pdfOf(doc, MADE))).join('\n').split('\n');
    const dscr = text.filter((l) => l.startsWith('DSCR (A ÷ B) ')).map((l) => l.slice('DSCR (A ÷ B) '.length).split(' '));
    expect(dscr.length).toBeGreaterThan(1);
    const row = p.statement!.lines.find((l) => l.id === 'dscr')!;
    expect(dscr.flat()).toEqual([...row.values, row.total?.text]);
  });
});

type Sheet = { sheet: string; data: unknown[][] };
const sheetOf = (book: Sheet[], name: string) => book.find((x) => x.sheet === name)!.data;
/** The row a label starts, without its empty cells; when the label also heads a section, the row with figures. */
const rowOf = (data: unknown[][], label: string) => data.filter((r) => r[0] === label).map((r) => r.filter((c) => c !== null)).filter((r) => r.length > 1).pop();

describe('the Excel copy, read back by read-excel-file', () => {
  it("fictional case A′: the PDF's parts as sheets, page 1 on top, the engine's figures as numbers and not one formula", async () => {
    const { p, doc } = build(A2), bytes = xlsxOf(doc, MADE), book: Sheet[] = await workbook(bytes);
    expect(book.map((x) => x.sheet)).toEqual(['At a glance', 'DSCR statement', 'Sensitivity', 'Basis', 'Repayment schedule']);
    expect(await formulaParts(bytes)).toEqual([]);
    const glance = sheetOf(book, 'At a glance'), g = (l: string) => rowOf(glance, l);
    expect(glance.slice(0, 2).map((r) => r[0])).toEqual(['Asha Traders', 'Debt service coverage ratio (DSCR), 2026-27 to 2029-30']);
    expect(g('Lender')?.slice(0, 2)).toEqual(['Lender', 'Example Bank, Pune branch']);
    expect(g('Loan asked')).toEqual(['Loan asked', '₹12,00,000 at 12% a year, 12 instalments, equal principal every quarter']);
    expect(g('Status')).toEqual(['Status', 'Every input given. A lender will still ask for the documents behind these figures.']);
    expect(doc.workbookNote).toBe('Each cell holds the exact figure worked out on the page, shown in whole rupees; there are no formulas.');
    expect(glance.flat()).toContain(doc.workbookNote);
    const statement = sheetOf(book, 'DSCR statement'), row = (l: string) => rowOf(statement, l);
    expect(row('Rupees')).toEqual(['Rupees', '2026-27', '2027-28', '2028-29', '2029-30', 'Total']);
    expect(row('Cash available (A)')).toEqual(['Cash available (A)', 400392, 422624, 445488, 473072, 1741576]);
    expect(row('Debt service (B)')).toEqual(['Debt service (B)', 341000, 502000, 454000, 209000, 1506000]);
    // The DSCR as the engine gave it, not rounded: 4,00,392 ÷ 3,41,000 and so on, and the average 17,41,576 ÷ 15,06,000.
    expect(row('DSCR (A ÷ B)')).toEqual(['DSCR (A ÷ B)', 400392 / 341000, 422624 / 502000, 445488 / 454000, 473072 / 209000, 1741576 / 1506000]);
    for (const l of p.statement!.lines) if (l.n) expect(row(l.label)?.slice(1)).toEqual([...l.n, l.total?.n]);
    expect(sheetOf(book, 'Basis').flat()).toContain('Common term-loan DSCR.');
    // The loan month by month: 42 months, April 2026 to September 2029; December 2026 as worked by hand above.
    const months = sheetOf(book, 'Repayment schedule');
    expect(months.find((r) => r[0] === 'Dec 2026')?.filter((c) => c !== null)).toEqual(['Dec 2026', 1, 1200000, 12000, 100000, 112000, 1100000]);
    expect(months.filter((r) => /^[A-Z][a-z]{2} \d{4}$/.test(String(r[0])))).toHaveLength(42);
  });
  it('own yearly figures: no loan and no schedule, the figures as entered, the years not counted said once', async () => {
    const { doc, lines } = build(OWN);
    expect(lines).toContain('Years: 2026-27 to 2028-29');
    expect(lines).toContain('Profit after tax: 2026-27: ₹60,000; 2027-28: ₹80,000; 2028-29: ₹1,00,000');
    expect(lines).toContain('Other non-cash charges (amortisation, amounts written off): None');
    expect(lines).toContain('Not counted: 2026-27 (no term-loan instalment).');
    expect(lines.join('\n')).not.toMatch(/target/i);
    expect(lines).not.toContain('The loan');
    const bytes = xlsxOf(doc, MADE), book: Sheet[] = await workbook(bytes);
    expect(book.map((x) => x.sheet)).toEqual(['At a glance', 'DSCR statement', 'Basis']);
    expect(await formulaParts(bytes)).toEqual([]);
    // The Total column leaves out 2026-27, not counted: 1,60,000 + 1,60,000.
    const statement = sheetOf(book, 'DSCR statement');
    expect(rowOf(statement, 'Rupees')).toEqual(['Rupees', '2026-27 (not counted)', '2027-28', '2028-29', 'Total (years counted)']);
    expect(rowOf(statement, 'Cash available (A)')).toEqual(['Cash available (A)', 150000, 160000, 160000, 320000]);
  });
  it('a stored zip that any reader opens: the checksum is the standard one', () => {
    expect(crc32(new TextEncoder().encode('123456789')).toString(16)).toBe('cbf43926');
  });
  it('the formula finder finds a formula in a cell or a chart, so its empty answer above means none (D-DOC-21)', async () => {
    const part = (name: string, x: string) => ({ name, data: new TextEncoder().encode(x) });
    const plain = '<sheetData><row r="1"><c r="A1"><v>1</v></c></row></sheetData><fonts count="1"/><fills count="1"/>';
    expect(await formulaParts(zip([part('xl/worksheets/sheet1.xml', plain)], MADE))).toEqual([]);
    expect(await formulaParts(zip([part('xl/worksheets/sheet1.xml', '<c r="A1"><f>B1+C1</f><v>2</v></c>'),
      part('xl/charts/chart1.xml', "<c:numRef><c:f>'Sheet'!$B$1</c:f></c:numRef>"), part('xl/styles.xml', plain)], MADE))).toEqual(['xl/worksheets/sheet1.xml', 'xl/charts/chart1.xml']);
  });
});

describe('the Word copy, read back by mammoth', () => {
  it('fictional case A′: the same page 1 and statement, as Word tables with heading styles; the annexes each from a new page', async () => {
    const { p, doc } = build(A2), bytes = docxOf(doc, MADE), { lines, messages } = await docxLines(bytes);
    expect(messages).toEqual([]);
    expect(lines.slice(0, 22)).toEqual([
      'Asha Traders', 'Debt service coverage ratio (DSCR), 2026-27 to 2029-30', 'Lender | Example Bank, Pune branch | Prepared on | 30-09-2026',
      'Loan asked | ₹12,00,000 at 12% a year, 12 instalments, equal principal every quarter', 'Status | Every input given. A lender will still ask for the documents behind these figures.',
      'The benchmarks tested', 'Tested | DSCR | Benchmark | Answer',
      'Any one year, lowest year, 2027-28 | 0.84 | ≥ 1.25 | Falls short', 'On average, total cash available ÷ total debt service; 0.98 without 2029-30, the last part year | 1.16 | ≥ 1.50 | Falls short',
      'In red: 2026-27, 2027-28 and 2028-29, below the benchmark.',
      'Short in 2027-28 about ₹2.05 lakh below the cash 1.25 needs | PBDIT must rise by about ₹2.98 lakh 54.1% more, in 2027-28',
      'How much debt it can service', 'Largest loan, ₹', 'Limit | Largest loan', 'The years ahead | ₹7,61,539', 'You apply for ₹12,00,000',
      'Cash available is before the stock and debtors growth ties up and worn machines replaced: no cash check of those is made. Each test is against the benchmarks set on the page.',
      'The questions this statement answers', '1. Can the business repay the loan? 2', '2. If things go worse 3', '3. Where the figures come from 4', '4. How the loan is repaid 7',
    ]);
    expect(lines).toContain('Amount | ₹12,00,000 | Interest rate | 12% a year');
    expect(lines).toContain('Rupees | 2026-27 | 2027-28 | 2028-29 | 2029-30 | Total');
    // Past three Less:/Add: lines, each drawn as its sign (REP1, say it once; `signed` in doc.ts).
    const sign = (t: string) => t.replace(/^Less: /, '− ').replace(/^Add: /, '+ ');
    for (const l of p.statement!.lines) expect(lines).toContain(l.kind === 'head' ? l.label : [sign(l.label), ...l.values, l.total?.text].join(' | '));
    expect(lines).toContain('Average DSCR 1.16 total cash available ÷ total debt service | Lowest year 0.84 in 2027-28');
    expect(lines).toContain('3. Where the figures come from');
    expect(lines).toContain('Dec 2026 | 1 | 12,00,000 | 12,000 | 1,00,000 | 1,12,000 | 11,00,000');
    expect(lines.filter((l) => l.replace(/^• /, '') !== TARGET_ASSUMED).join('\n')).not.toMatch(/target|checked|Provisional/i);
    // The chart as a Word chart; the parts as headings a reader can navigate.
    expect(await zipPart(bytes, 'word/charts/chart1.xml')).toMatch(/<c:barChart>/);
    expect(await zipPart(bytes, 'word/document.xml')).toMatch(/<w:pStyle w:val="Heading1"\/>/);
    // The header and footer on every page: the borrower, and the page number as Word counts it.
    expect(await docxPart(bytes, 'word/header1.xml')).toBe('DSCR statement · Asha Traders');
    expect(await docxPart(bytes, 'word/footer1.xml')).toMatch(/^Made with .+ every figure worked out twice\.\tPage \{PAGE\}1 of \{NUMPAGES\}1$/);
  });
  it('fictional case A, provisional: "Provisional" in the header of every page, and what is still needed', async () => {
    const { doc } = build(CASE_A), bytes = docxOf(doc, MADE), { lines } = await docxLines(bytes);
    expect(await docxPart(bytes, 'word/header1.xml')).toBe('DSCR statement\tProvisional');
    expect(lines).toContain("Provisional: 2 still needed • The borrower's name • The lender");
  });
  it('holds no figure the page did not already show or the user did not type', async () => {
    const { p, doc } = build(A2), { lines } = await docxLines(docxOf(doc, MADE));
    const figures = figuresIn(lines.join('\n')), sources = sourcesOf(A2, p);
    expect(figures.length).toBeGreaterThan(300);
    expect(figures.filter((f) => !sources.includes(f))).toEqual([]);
  });
  it('a long loan: the year columns split into tables that fit the page, as in the PDF, every year kept', async () => {
    const s: State = { ...A2, loan: { amount: '50 L', ratePct: '10', disbursed: '2027-04', moratoriumMonths: '0', instalments: '144', repayment: 'emi' } };
    const { p, doc } = build(s), { lines } = await docxLines(docxOf(doc, MADE));
    const dscr = lines.filter((l) => l.startsWith('DSCR (A ÷ B) | ')).map((l) => l.split(' | ').slice(1));
    expect(dscr.length).toBeGreaterThan(1);
    const row = p.statement!.lines.find((l) => l.id === 'dscr')!;
    expect(dscr.flat()).toEqual([...row.values, row.total?.text]);
  });
  it('keeps Word\'s letters beyond Latin, which the PDF cannot print', async () => {
    const { doc } = build(A2), named: Doc = { ...doc, header: 'DSCR statement · श्री गणेश ट्रेडर्स' };
    expect(await docxPart(docxOf(named, MADE), 'word/header1.xml')).toBe('DSCR statement · श्री गणेश ट्रेडर्स');
  });
});

describe('one document, three files', () => {
  it('the same words in each file, part for part', async () => {
    const { doc } = build(A2), pdf = (await pdfPages(pdfOf(doc, MADE))).join('\n'), word = (await docxLines(docxOf(doc, MADE))).lines.join('\n');
    const cells = (await workbook(xlsxOf(doc, MADE))).flatMap((x: Sheet) => x.data.flat()).filter((c: unknown): c is string => typeof c === 'string');
    const where = (t: string) => [pdf.includes(t), cells.some((c) => c.includes(t)), word.includes(t)];
    for (const t of ['Asha Traders', 'Example Bank, Pune branch', 'Debt service coverage ratio (DSCR), 2026-27 to 2029-30', '₹12,00,000 at 12% a year, 12 instalments, equal principal every quarter'])
      expect(where(t)).toEqual([true, true, true]);
    for (const t of ['Common term-loan DSCR.', '2. If things go worse', '3. Where the figures come from', '4. How the loan is repaid', 'Authorised signatory']) expect(where(t)).toEqual([true, true, true]);
    const doc2: Doc = { ...doc, parts: doc.parts.slice(0, 2) };
    expect((await pdfPages(pdfOf(doc2, MADE))).join('\n')).not.toContain('Repayment schedule');
  });
  it('not one formula in any Excel copy, whatever the case: every figure a number as the engine gave it (D-DOC-21)', async () => {
    for (const c of [A2, CASE_A, OWN, MEAN, P, CASE_AL, exampleState('2026-09')]) expect(await formulaParts(xlsxOf(build(c).doc, MADE))).toEqual([]);
  });
});

describe('fictional case P: who the borrower is, loans already running and the new asset, in the document', () => {
  const { p, text, lines } = build(P);
  it('holds no figure the page did not already show or the user did not type', () => {
    // The page shows each borrower's tax in words (BORROWER_CHOICES); the EMIs and the asset's income are typed.
    const sources = sourcesOf(P, p, [JSON.stringify(BORROWER_CHOICES), ...P.running.map((l) => tidyAmount(l.emi)), tidyAmount(P.asset.yearly)]);
    const figures = figuresIn(text);
    expect(figures.length).toBeGreaterThan(300);
    expect(figures.filter((f) => !sources.includes(f))).toEqual([]);
  });
  it('says who the borrower is, how the tax and the EMIs were given, and the new asset', () => {
    expect(lines).toContain('The borrower: Proprietor');
    expect(lines).toContain("Term loans already running: EMIs of ₹25,000 a month, running on; ₹15,000 a month, the last in December 2027. All of the proprietor's EMIs, business and personal: one cash flow pays them");
    expect(lines).toContain('Extra income from the new asset: ₹3,60,000 a year from October 2026');
    expect(lines).toContain('Tax rate (%): Worked out for a proprietor: slab rates of 5% to 30% with 4% cess, nothing up to ₹12,00,000 of profit');
    // DSCR8 B4: the assumption printed whole in chapter 3, after the figures entered.
    expect(lines.findIndex((l) => l.startsWith("A proprietor's tax: The new regime's slab rates"))).toBeGreaterThan(lines.indexOf('Tax rate (%): Worked out for a proprietor: slab rates of 5% to 30% with 4% cess, nothing up to ₹12,00,000 of profit'));
  });
  it('carries the new lines of the statement, with the engine\'s figures', () => {
    expect(text).toContain('Add: extra income from the new asset | 1,80,000 | 3,60,000 | 3,60,000 | 3,60,000');
    expect(text).toContain('EMIs on loans already running (interest and principal) | 4,80,000 | 4,35,000 | 3,00,000 | 3,00,000');
    expect(text).toContain('Less: tax | 40,560 | 1,26,464 | 1,70,768 | 2,20,350');
    expect(text).toContain('DSCR (A ÷ B) | 1.88 | 1.90 | 2.53 | 4.00');
    expect(lines).toContain('Debt service (B) = term-loan instalments (principal) + interest on term loans + existing EMIs (interest and principal).');
  });
});

// Fictional case A with the lenders' tests typed (D1b): sales 25,00,000, 30,00,000, 32,00,000 and 32,00,000; promoters'
// loans of 1,00,000 repaid in 2027-28 and 2028-29; working capital 20% of the rise in sales; replacement capex 50,000 a
// year; the last audited year (2025-26) sales 22,00,000, that profit 4,40,000, depreciation 1,60,000, interest 70,000, tax
// 60,000. Worked by hand from case A's statement (cash available 4,10,250, 5,83,000, 6,03,500, 5,89,750 against debt
// service 3,41,000, 5,02,000, 4,54,000, 2,09,000; interest 1,91,000, 1,52,000, 1,04,000, 59,000, of which 50,000 a year
// on other loans; tax 25%):
// - price 5% lower: that profit less 1,25,000, 1,50,000, 1,60,000, 1,60,000 gives profit before tax 34,000, 3,18,000,
//   4,26,000, 4,81,000; less 25% tax, plus depreciation and term-loan interest, cash 3,16,500, 4,70,500, 4,83,500,
//   4,69,750: 3,16,500 ÷ 3,41,000 = 0.928 the lowest, in 2026-27; 17,40,250 ÷ 15,06,000 = 1.156 on average;
// - costs 10% higher: costs 20,00,000, 22,50,000, 24,00,000, 24,00,000, so that profit less 2,00,000, 2,25,000,
//   2,40,000, 2,40,000; profit before tax -41,000 (no tax), 2,43,000, 3,46,000, 4,01,000; the loss of 41,000 is carried
//   forward and set off in 2027-28 (TAX1), which is taxed on 2,02,000; cash 2,50,000, 4,24,500, 4,23,500, 4,09,750:
//   2,50,000 ÷ 3,41,000 = 0.733 the lowest; 15,07,750 ÷ 15,06,000 = 1.001 on average (0.994 before TAX1);
// - promoters' loans repaid: 5,83,000 ÷ 6,02,000 = 0.968 the lowest, in 2027-28; 21,86,500 ÷ 17,06,000 = 1.282;
// - the cash check: working capital's growth 20% of 3,00,000, 5,00,000, 2,00,000, 0 = 60,000, 1,00,000, 40,000, 0;
//   cash left 4,10,250 - 60,000 - 50,000 - 3,41,000 = -40,750, then -69,000, 59,500, 3,30,750; cover 3,00,250 ÷ 3,41,000
//   = 0.88, 4,33,000 ÷ 5,02,000 = 0.86, 5,13,500 ÷ 4,54,000 = 1.13, 5,39,750 ÷ 2,09,000 = 2.58;
// - the audited year: profit before tax 4,40,000 - 1,60,000 - 70,000 = 2,10,000; after tax 1,50,000; cash accrual
//   3,10,000; margin 4,40,000 ÷ 22,00,000 = 20.0%, and 5,00,000 ÷ 25,00,000 = 20.0% in 2026-27; sales up 13.6%.
const CASE_AL: State = {
  ...CASE_A, doc: FACTS,
  lender: { sales: ['25,00,000', '30,00,000', '32,00,000', '32,00,000'], promoters: ['', '1,00,000', '1,00,000', ''], wcPct: '20', capex: '50,000',
    audited: { sales: '22,00,000', pbdit: '4,40,000', depreciation: '1,60,000', interest: '70,000', tax: '60,000' } },
};
const rowsOf = (d: Doc, part: string) => d.parts.find((x) => x.name === part)!.blocks.flatMap((b) => (b.kind === 'table' ? b.table.rows : [])) as Row[];

describe('fictional case A with the lenders\' tests: the sensitivity analysis (D1b)', () => {
  const { p, doc, text, lines } = build(CASE_AL);
  it('puts it in chapter 2, "If things go worse", after the statement, which points to it', () => {
    expect(doc.parts.map((x) => x.name)).toEqual(['At a glance', 'DSCR statement', 'Sensitivity', 'Basis', 'Repayment schedule']);
    expect(lines).toContain('Chapter 2, if things go worse, tests this DSCR as a lender may; it does not change it.');
    expect(lines.filter((l) => l === '2. If things go worse')).toHaveLength(2);
    expect(lines.filter((l) => /^\d\. /.test(l)).slice(0, 4)).toEqual(['1. Can the business repay the loan?', '2. If things go worse', '3. Where the figures come from', '4. How the loan is repaid']);
    // Without a lender's test or a new loan (own yearly figures, nothing to stress), no section and no pointer; a new
    // loan always has its rate stress (DSCR8 B7).
    const own = build(OWN);
    expect(own.doc.parts.map((x) => x.name)).not.toContain('Sensitivity');
    expect(own.text).not.toMatch(/sensitivity/i);
  });
  it('shows each test as the page does, with the figures worked by hand above', () => {
    expect(lines).toContain('Test | Average | Lowest year | In');
    expect(lines).toContain('Sales price 5% lower | 1.16 | 0.93 | 2026-27');
    expect(lines).toContain('Costs 10% higher | 1.00 | 0.73 | 2026-27');
    expect(lines).toContain("With the owners' loans paid back as given, counted with the instalments as a lender would | 1.28 | 0.97 | 2027-28");
    expect(lines).toContain("Promoters' loans repaid | 0 | 1,00,000 | 1,00,000 | 0");
    expect(lines).toContain("Debt service with them (B + promoters' loans) | 3,41,000 | 6,02,000 | 5,54,000 | 2,09,000");
    expect(lines).toContain('Cash left | −40,750 | −69,000 | 59,500 | 3,30,750');
    expect(lines).toContain('Cover: (A less working capital and capex) ÷ B | 0.88 | 0.86 | 1.13 | 2.58');
    expect(lines).toContain('Profit before tax | 2,10,000 | ');
    expect(lines).toContain('Cash accrual (profit after tax + depreciation) | 3,10,000 | ');
    expect(lines).toContain('Margin (that profit ÷ sales) | 20.0% | 20.0%');
    expect(lines).toContain('Sales growth into 2026-27: +13.6%.');
    expect(text).toContain('In the lowest year the cash does not cover the debt service: Sales price 5% lower; Costs 10% higher;');
    expect(text).toContain('A sensitivity analysis: the DSCR in chapter 1 tested under harder cases.');
    // The Excel copy's figures are the engine's, exact: the hand fractions above.
    const sens = rowsOf(doc, 'Sensitivity'), fig = (label: string) => sens.find((r) => r.cells[0].text === label)!.cells.slice(1).map((c) => c.figure?.value);
    expect(fig('Sales price 5% lower')[0]).toBeCloseTo(1740250 / 1506000, 10);
    expect(fig('Sales price 5% lower')[1]).toBeCloseTo(316500 / 341000, 10);
    expect(fig('Costs 10% higher')[0]).toBeCloseTo(1507750 / 1506000, 10);
    expect(fig('Costs 10% higher')[1]).toBeCloseTo(250000 / 341000, 10);
    expect(fig('Cash left')).toEqual([-40750, -69000, 59500, 330750]);
    expect(fig('Cover: (A less working capital and capex) ÷ B')).toEqual([300250 / 341000, 433000 / 502000, 513500 / 454000, 539750 / 209000]);
  });
  it('an assumption is listed once, in chapter 3; chapter 2 points there (Rahul, 29-11-2026)', () => {
    // Promoters' loans not typed: the stated assumption holds, listed whole in the basis, and chapter 2 only points to it.
    const none = build({ ...CASE_AL, assume: true, lender: { ...CASE_AL.lender!, promoters: ['', '', '', ''] } });
    expect(none.p.assumed.map((a) => a.id)).toContain('promoters');
    expect(none.lines).toContain("Promoters' loans: as assumed in chapter 3, with its reason.");
    expect(none.text).not.toContain("Money the owners lent the business (promoters' loans) stays in until this loan is repaid");
    expect(none.text.match(/Kept in the business until this loan is repaid \(subordinated\)/g)).toHaveLength(1);
    // Typed, as here: no assumption, and no pointer.
    expect(text).not.toContain("Promoters' loans: as assumed");
  });
  it('holds no figure on paper the page did not already show or the user did not type (none is computed for the document)', () => {
    const sources = sourcesOf(CASE_AL, p);
    expect(figuresIn(text).filter((f) => !sources.includes(f))).toEqual([]);
  });
  it('the PDF and the Word copy: the sensitivity analysis on page 3, after the statement', async () => {
    const pages = await pdfPages(pdfOf(doc, MADE)), all = pages.join('\n');
    expect(pages[1]).toContain('Chapter 2, if things go worse, tests this DSCR as a lender may; it does not change it.');
    expect(pages[1]).toMatch(/Authorised signatory/);
    expect(pages[2].split('\n')[1]).toBe('2. If things go worse');
    expect(pages[2]).toContain('Sales price 5% lower 1.16 0.93 2026-27');
    expect(pages[2]).toContain('Cash left −40,750 −69,000 59,500 3,30,750');
    expect(all).not.toMatch(/redone/);
    const word = (await docxLines(docxOf(doc, MADE))).lines.join('\n');
    expect(word).toContain('2. If things go worse');
    expect(word).not.toMatch(/redone/);
  });
  it('page 1 names the cash check made, and points to chapter 2 for it (DSCR8 C3, D-12 points 6, 25)', () => {
    const line = p.cashLine!;
    expect(line.checked).toBe(true);
    // Cover 0.88 and 0.86 in the hand working above: two years fall short.
    expect(line.short).toBe(true);
    const contents = lines.indexOf('The questions this statement answers'), at = lines.findIndex((l) => l.startsWith(line.text));
    expect(at).toBeGreaterThan(0);
    expect(at).toBeLessThan(contents);
    expect(lines[at]).toContain(`${line.text} Chapter 2 sets it out year by year.`);
    expect(text).not.toContain('no cash check of those is made');
  });
  it('the answer on the page carries the same line, short in red, with a way to see the check (DSCR8 C3, D-12 points 6, 25)', () => {
    const s: State = { ...CASE_AL, target: { average: '1.25', minimum: '1.1' } }, q = preview(s);
    expect(readingOf({ s, mine: [] }, q).hero?.cash).toEqual({ text: p.cashLine!.text, checked: true, short: true });
    // Capex of 50,00,000 a year is far above any year's cash available (under 7,00,000 in the working above): every year
    // falls short, said once, never as a run of years.
    const all = preview({ ...s, lender: { ...s.lender!, capex: '50,00,000' } }).cashLine!;
    expect(all.text).toBe('Cash falls short of the instalments every year, after working capital and replacement capex.');
  });
  it('the Excel copy: the Sensitivity sheet after the statement, its figures as numbers and not one formula', async () => {
    const bytes = xlsxOf(doc, MADE), book: Sheet[] = await workbook(bytes);
    expect(book.map((x) => x.sheet)).toEqual(['At a glance', 'DSCR statement', 'Sensitivity', 'Basis', 'Repayment schedule']);
    expect(rowOf(sheetOf(book, 'Sensitivity'), 'Cash left')).toEqual(['Cash left', -40750, -69000, 59500, 330750]);
    expect(await formulaParts(bytes)).toEqual([]);
  });
});

describe('the address and the purpose in the header (D2); no GSTIN (D-DOC-34)', () => {
  const MORE = { ...A2, doc: { ...FACTS, address: '12 MIDC Road, Bhosari, Pune 411026', purpose: 'A new CNC machine' } };
  it('printed under the lender when given; none when not given', async () => {
    const { lines, doc } = build(MORE);
    expect(lines).toContain('Address: 12 MIDC Road, Bhosari, Pune 411026');
    expect(lines).toContain('Purpose: A new CNC machine');
    expect(build(A2).text).not.toMatch(/Address|Purpose|GSTIN/);
    const head = (await pdfPages(pdfOf(doc, MADE)))[0].split('\n').slice(3, 8);
    expect(head).toEqual([
      'Lender Example Bank, Pune branch Prepared on 30-09-2026', 'Loan asked ₹12,00,000 at 12% a year, 12 instalments, equal principal every quarter',
      'Address 12 MIDC Road, Bhosari, Pune 411026', 'Purpose A new CNC machine', 'Status Every input given. A lender will still ask for the documents behind these figures.',
    ]);
  });
  it("what the business does, on page 1 on a line of its own before the address (DSCR8d, D-12 point 34)", async () => {
    const WITH = { ...MORE, doc: { ...MORE.doc, activity: '  Makes   auto parts for car makers ' } };
    const { lines, doc } = build(WITH);
    expect(lines).toContain('Business: Makes auto parts for car makers');
    expect(build(MORE).text).not.toMatch(/Business:/);
    // Not printed when the PDF could not print it, and the document lists it as still needed.
    const hindi = build({ ...MORE, doc: { ...MORE.doc, activity: 'ऑटो पार्ट्स' } });
    expect(hindi.text).not.toMatch(/Business:/);
    expect(hindi.text).toContain("The business's work, in English letters");
    const head = (await pdfPages(pdfOf(doc, MADE)))[0].split('\n').slice(5, 7);
    expect(head).toEqual(['Business Makes auto parts for car makers', 'Address 12 MIDC Road, Bhosari, Pune 411026']);
  });
  it('a PAN typed into the address is never printed, in any format, and the document says so (IDS1)', async () => {
    const PAN = { ...MORE, doc: { ...MORE.doc, address: '12 MIDC Road, Bhosari, Pune 411026, PAN ABCDE1234F' } };
    const { lines, p, doc, text } = build(PAN);
    expect(lines.join('\n')).not.toMatch(/Address:/);
    expect(text).toContain('The address, without the ID number');
    expect(docStatus(PAN, p)).toBe('1 detail for the cover page');
    const pdf = (await pdfPages(pdfOf(doc, MADE))).join('\n');
    const book = (await workbook(xlsxOf(doc, MADE)) as Sheet[]).flatMap((x) => x.data.flat()).join('\n');
    const word = (await docxLines(docxOf(doc, MADE))).lines.join('\n');
    for (const t of [text, pdf, book, word]) expect(t).not.toMatch(/ABCDE1234F/);
  });
  it('an old draft that kept a GSTIN prints none: the field is gone from the paper (D-BIZ-39 point 7)', () => {
    const OLD = { ...MORE, doc: { ...MORE.doc, gstin: '27ABCDE1234F1Z5' } as typeof MORE.doc };
    expect(build(OLD).text).not.toMatch(/GSTIN|27ABCDE1234F1Z5/);
  });
});

// Fictional case H's three years from the books (worked by hand in tests/dscr-past.test.ts: DSCR 1.90, 1.50 and 7.00,
// the last not counted; average 30,90,000 ÷ 19,00,000 = 1.63, lowest 1.50 in 2024-25) before case A's projections.
const WITH_H: State = { ...CASE_A, doc: FACTS, past: { count: 3, cells: {
  pbt: ['8 L', '12 L', '10 L'], tax: ['2,00,000', '3,00,000', '2,60,000'], depreciation: ['3 L', '2.5 L', '2 L'],
  financeCost: ['9 L', '8 L', '6 L'], interestTL: ['1.5 L', '', '2 L'], principalTL: ['0', '5 L', '4 L'],
} } };

describe('fictional case H: the past years from the books before the projected ones (DSCR row B)', () => {
  const { p, doc, text, lines } = build(WITH_H);
  it('the past years as their own table, said to be from the books, then the projected years', () => {
    expect(lines).toContain('Debt service coverage ratio (DSCR), 2026-27 to 2029-30, after 3 past years from the books');
    const past = lines.indexOf('Past years, from the books'), projected = lines.indexOf('Projected years');
    expect(past).toBeGreaterThan(0);
    expect(projected).toBeGreaterThan(past);
    const between = lines.slice(past, projected);
    expect(between).toContain('Rupees | 2023-24 | 2024-25 (finance cost not split) | 2025-26 (not counted) | Total (years counted)');
    expect(between).toContain('Cash available (A) | 11,40,000 | 19,50,000 | 10,50,000 | 30,90,000');
    expect(between).toContain('Debt service (B) | 6,00,000 | 13,00,000 | 1,50,000 | 19,00,000');
    expect(between).toContain('DSCR (A ÷ B) | 1.90 | 1.50 | 7.00 | 1.63');
    expect(between).toContain('From the books, 2023-24 to 2025-26: average 1.63, lowest 1.50 in 2024-25. The other figures are for the projected years, 2026-27 to 2029-30.');
    expect(between).toContain('The accounts do not split the finance cost for 2024-25: all of it is counted as interest on term loans, added back and in the debt service.');
    expect(between).toContain('Not counted: 2025-26 (no term-loan instalment).');
    // The projected statement is case A's, unchanged.
    expect(lines.slice(projected)).toContain('Rupees | 2026-27 | 2027-28 | 2028-29 | 2029-30 | Total');
  });
  it('holds no figure the page did not already show or the user did not type', () => {
    const typed = Object.values(WITH_H.past!.cells).flat().map(tidyAmount);
    expect(figuresIn(text).filter((f) => !sourcesOf(WITH_H, p, typed).includes(f))).toEqual([]);
  });
  it('the same past years in the PDF, the Excel copy (exact figures, no formula) and the Word copy', async () => {
    const pdf = (await pdfPages(pdfOf(doc, MADE))).join('\n'), word = (await docxLines(docxOf(doc, MADE))).lines.join('\n');
    for (const t of ['Past years, from the books', 'Projected years', 'lowest 1.50 in 2024-25']) {
      expect(pdf).toContain(t);
      expect(word).toContain(t);
    }
    const bytes = xlsxOf(doc, MADE), statement = sheetOf(await workbook(bytes), 'DSCR statement');
    expect(await formulaParts(bytes)).toEqual([]);
    const dscr = statement.filter((r) => r[0] === 'DSCR (A ÷ B)');
    expect(dscr).toHaveLength(2);
    // The past row first, as the engine gave it: 11,40,000 ÷ 6,00,000, 19,50,000 ÷ 13,00,000, 10,50,000 ÷ 1,50,000 and
    // the average 30,90,000 ÷ 19,00,000.
    [1.9, 1.5, 7, 30.9 / 19].forEach((x, i) => expect(dscr[0][i + 1] as number).toBeCloseTo(x, 9));
  });
});

// Case H's past years before case A's, with the benchmarks typed (PAPER1f, Rahul's points 2 and 14). By hand (case A,
// above): lowest 4,10,250… 5,83,000 ÷ 5,02,000 = 1.16 in 2027-28, below 1.25; average 1.45, below 1.50: both fall short.
describe('fictional case H then A, benchmarks typed: page 1 states the tests, the answers and the debt it can service, in every file', () => {
  const s: State = { ...WITH_H, target: { average: '1.5', minimum: '1.25' } }, { p, doc, lines } = build(s);
  const said = ['The benchmarks tested', 'How much debt it can service', 'You apply for ₹12,00,000', 'Cash available is before the stock and debtors growth ties up and worn machines replaced: no cash check of those is made. Each test is against the benchmarks set on the page.'];
  it('in the text, before the contents', () => {
    const contents = lines.indexOf('The questions this statement answers');
    for (const l of [...said, 'Any one year (lowest year, 2027-28): 1.16 ≥ 1.25 Falls short',
      'On average (total cash available ÷ total debt service; 1.23 without 2029-30, the last part year): 1.45 ≥ 1.50 Falls short',
      // DSCR8 B1, by hand from case A's cash above (21,86,500 in all): the first part year counts (Q4, D-POL-30), its averages (without 2026-27
      // 17,76,250 ÷ 11,65,000 = 1.525; without both, 11,86,500 ÷ 9,56,000 = 1.241) off the paper. Short in 2027-28: 1.25 × 5,02,000 − 5,83,000 = 44,500, PBDIT 44,500 ÷ 0.75 = 59,333,
      // 7.9% of 7,50,000. Tax: 2026-27's profit before tax 1,59,000 needs 16,000 less tax, (39,750 − 16,000) ÷ 1,59,000 = 14.9%,
      // below 2027-28's (1,17,000 − 44,500) ÷ 4,68,000 = 15.5%, so 2026-27 binds.
      'Short in 2027-28: ₹44,500 below the cash 1.25 needs', 'PBDIT must rise by: about ₹59,333 7.9% more, in 2027-28', 'Tax rate must fall to: 14.9% 2026-27 reaches 1.25 first',
      'The years ahead: ₹9,76,352']) {
      expect(lines.indexOf(l)).toBeGreaterThan(0);
      expect(lines.indexOf(l)).toBeLessThan(contents);
    }
    // The limit is case A's average without 2029-30, the last part year (D-POL-25), worked by hand in tests/dscr.test.ts:
    // ₹9,76,352, below the lowest year's ₹11,11,295. A second computation: the loan at ₹9,76,352 meets both benchmarks,
    // the average without 2029-30 at the line; ₹10,000 more does not.
    const at = (amount: string) => preview({ ...s, loan: { ...s.loan, amount } }).verdict!.rows!;
    expect(p.one!.amount).toBe(976352);
    expect(at('9,76,352').every((r) => r.ok)).toBe(true);
    expect(at('9,76,352').find((r) => r.id === 'average')?.without?.text).toBe('1.50');
    expect(at('9,86,352').some((r) => !r.ok)).toBe(true);
  });
  it('on page 1 of the PDF, in the Word copy, and in the Excel copy as exact figures with no formula', async () => {
    const first = (await pdfPages(pdfOf(doc, MADE)))[0], word = (await docxLines(docxOf(doc, MADE))).lines;
    // The closing line wraps in the PDF (DSCR8 C3 put the cash line in it): its end is read there.
    for (const t of [...said.slice(0, 3), '1.16 1.45', 'Falls short ≥ 1.25 Falls short ≥ 1.50', 'Largest loan, ₹ lakh', 'The years ahead\n9.8']) expect(first).toContain(t); // the bar in lakh (UX-43.10); the Word copy's table in rupees
    for (const t of [...said, 'Any one year, lowest year, 2027-28 | 1.16 | ≥ 1.25 | Falls short', 'The years ahead | ₹9,76,352']) expect(word).toContain(t);
    const bytes = xlsxOf(doc, MADE), glance = sheetOf(await workbook(bytes), 'At a glance');
    expect(await formulaParts(bytes)).toEqual([]);
    expect(rowOf(glance, 'Tested')).toEqual(['Tested', 'DSCR', 'Benchmark', 'Answer']);
    const one = rowOf(glance, 'Any one year, lowest year, 2027-28')!;
    expect(one[1]).toBeCloseTo(5_83_000 / 5_02_000, 9);
    expect(one.slice(2)).toEqual([1.25, 'Falls short']);
    expect(rowOf(glance, 'The years ahead')?.slice(0, 2)).toEqual(['The years ahead', 976352]);
  });
});

// Tripadi Enterprises, Rahul's model case (fictional): ₹4,22,30,000 at 9%, drawn December 2026, a 12-month holiday with its
// interest added, 108 EMIs; PBDIT ₹1 crore growing 10%, depreciation ₹10 lakh, working-capital interest ₹10 lakh growing
// 10%, tax 25.168%. Every figure below is copied from scripts/dscr8-hand.ts (its `extras` part), a script that knows only
// the loan's terms and the law and never reads the engine (rule 15), as in tests/dscr8a2.test.ts and docs/rows/DSCR8.md:
//   added in the holiday 12,81,224 + 26,80,241 = 39,61,465, so 4,61,91,465 to repay;
//   lowest 2028-29 1.345140, headroom 7,14,195.69 at 1.25; PBDIT may fall 9,54,398.77 (7.8876%); tax rate 35.042038%,
//   binding 2029-30; rate rise 2.366645 points; without 2027-28 1.824079, without 2036-37 1.745629, without both 1.680325;
//   rate +1 1.801827 / 1.298142 (2029-30), +2 1.729115 / 1.266238; all borrowings 1.698080 / 1.295102 (2029-30).
const TRIPADI: State = {
  ...ASSUMED, doc: { borrower: 'Tripadi Enterprises', lender: 'The lender', preparedBy: '' },
  loan: { amount: '4,22,30,000', ratePct: '9', disbursed: '2026-12', moratoriumMonths: '12', instalments: '108', repayment: 'emi', holidayInterest: 'added' },
  cells: { ...ASSUMED.cells, pbdit: ['1,00,00,000'], depreciation: ['10,00,000'], interestOther: ['10,00,000'], taxPct: ['25.168'] },
  modes: { ...ASSUMED.modes, interestOther: 'grow', depreciation: 'same' },
  rates: { pbdit: '10', interestOther: '10' },
};

describe('Tripadi Enterprises, a holiday with its interest added: page 1 reads the headroom, the break points and the averages (DSCR8 B1, B6, B7)', () => {
  const { p, doc, text, lines } = build(TRIPADI);
  const said = ['To repay: ₹4,61,91,465: the ₹4,22,30,000 drawn and ₹39,61,465 of interest added in the holiday',
    'Headroom in 2028-29: about ₹7.14 lakh above the cash 1.25 needs', 'Profit can fall by: about ₹9.54 lakh 7.9%, in 2028-29',
    'Interest rate can rise by: 2.37 points before a year falls to 1.25', 'Tax rate can rise to: 35.0% 2029-30 reaches 1.25 first', 'Depreciation can fall to: nil 2028-29 still 1.31',
    'On average (total cash available ÷ total debt service; 1.75 without 2036-37, the last part year): 1.88 ≥ 1.50'];
  it('in the text, before the contents, each figure the hand script\'s', () => {
    const contents = lines.indexOf('The questions this statement answers');
    for (const l of said) {
      expect(lines.indexOf(l)).toBeGreaterThan(0);
      expect(lines.indexOf(l)).toBeLessThan(contents);
    }
    const r = p.reach!;
    expect(r.loan!.n.added).toBeCloseTo(3961465, 0);
    expect(r.loan!.n.repay).toBeCloseTo(46191465, 0);
    expect(r.loan!.n.effective).toBeCloseTo(9.38, 2);
    const b = r.breaks!.n;
    expect(b.dscr).toBeCloseTo(1.345140, 5);
    expect(b.headroom).toBeCloseTo(714195.69, 1);
    expect(b.pbdit).toBeCloseTo(954398.77, 1);
    expect(b.pbditPct).toBeCloseTo(7.8876, 3);
    expect(b.tax).toBeCloseTo(35.042038, 4);
    expect(b.rate).toBeCloseTo(2.366645, 4);
    // DSCR8e, point 18: none at all leaves 2028-29 at 1.311613 (scripts/dscr8-hand.ts, `depBreak`).
    expect(b.depreciationNil).toBeCloseTo(1.311613, 5);
    expect(b.depreciation).toBeUndefined();
    const avg = (id: string) => r.averages.find((a) => a.id === id)!.n;
    expect(avg("last")).toBeCloseTo(1.745629, 5);
    // The first part year counts (Q4, D-POL-30): no average without it on the paper.
    expect(r.averages.map((a) => a.id)).toEqual(['all', 'last']);
  });
  it('chapter 2 carries the rate stress and the DSCR over all borrowings', () => {
    for (const l of ['Rate 1 point higher | 1.80 | 1.30 | 2029-30', 'Rate 2 points higher | 1.73 | 1.27 | 2029-30', 'Over all borrowings, working capital too | 1.70 | 1.30 | 2029-30']) expect(lines).toContain(l);
    const sens = rowsOf(doc, 'Sensitivity'), fig = (label: string) => sens.find((r) => r.cells[0].text === label)!.cells.slice(1, 3).map((c) => c.figure?.value);
    const near = (got: (number | undefined)[], want: number[]) => want.forEach((w, i) => expect(got[i]).toBeCloseTo(w, 5));
    near(fig('Rate 1 point higher'), [1.801827, 1.298142]);
    near(fig('Rate 2 points higher'), [1.729115, 1.266238]);
    near(fig('Over all borrowings, working capital too'), [1.698080, 1.295102]);
  });
  it('chapter 3 prints the holiday, its interest for tax and the working capital, each with its source (B4)', () => {
    expect(lines).toContain('Interest in the holiday: Charged at each month’s end and added to the loan, so it bears interest itself: 9.38% a year in effect at 9%. Source: The loan’s terms as entered; monthly rests, as a term loan’s interest is usually charged.');
    const tax = lines.find((l) => l.startsWith('Interest added, for tax: '))!;
    expect(tax).toContain('Each instalment\'s principal repays first the added interest still unpaid');
    expect(tax).toMatch(/Source: Income-tax Act 2025 s\.37\(1\) .* Income-tax Act 1961 s\.43B Explanation 3D\.$/);
    expect(lines).toContain('Interest on working capital: A cost before the cash available, neither added back nor counted in the debt service: this DSCR covers the term loans. Chapter 2 gives the DSCR over all borrowings beside it.');
    expect(lines).toContain('The tax rate: The rate entered, for every year it is entered for.');
    expect(lines).toContain('Audited years: None entered: every year is projected, so a lender will ask for the books behind this year’s figures.');
    expect(lines).toContain('Profit before interest, depreciation and tax: ₹1,00,00,000 in 2026-27, then growing 10% a year: the sales growth given, with the margin as in 2026-27');
  });
  it('chapter 3 says what the statement rests on: framework, borrower, PBDIT, depreciation, the limit and the five schedules (DSCR8e, D-12 points 15, 16, 22, 23, 40)', () => {
    const given = lines.indexOf('Taken as given');
    for (const l of [
      'Accounting framework: That of the borrower’s books, Ind AS or the Accounting Standards as its CA applies them. The cash available is worked as lenders work it, the profit after tax with the depreciation and the term loans’ interest added back, not as a cash-flow statement under either.',
      'Who the borrower is: Not entered: the tax rate entered stands for it. The constitution, PAN, CIN or registration and registered office are the borrower’s to give the lender with this statement; this site keeps none.',
      'Profit before interest, depreciation and tax: The borrower’s own figure, as entered; this statement does not build it from sales and each cost, as a project report does line by line.',
      'Depreciation: The borrower’s own figure, as entered. It moves the DSCR only through the tax: less of it means more tax and a lower DSCR; page 1 gives how far it may fall before the lowest year reaches the benchmark.',
      'The working-capital limit: Behind the interest entered: the stock, debtors, drawing power and peak use that size it are worked out in a CMA, not in this statement.',
    ]) expect(lines.indexOf(l)).toBeGreaterThan(given);
    const at = lines.indexOf('The five schedules of a full appraisal, and where each is');
    expect(at).toBeGreaterThan(given);
    expect(lines.slice(at + 1, at + 7)).toEqual(['Schedule | Where it is',
      'Operating projections: sales, each cost and the PBDIT they give | The project report; here the PBDIT is the borrower’s own figure',
      'Financial statements: profit and loss account and balance sheet | The project report, and the CMA’s operating statement and balance sheet',
      'Working capital and cash flow | The CMA’s working-capital forms, and the project report’s cash flow',
      'Debt schedules | Chapter 4 of this statement, month by month', 'DSCR | Chapter 1 of this statement']);
    expect(lines[at + 7]).toBe('4. How the loan is repaid');
  });
  it('a borrower entered: chapter 3 names it as setting the tax; no working capital: no limit line (DSCR8e)', () => {
    const company = build(withBorrower(TRIPADI, 'company')).lines;
    expect(company).toContain('Who the borrower is: The constitution entered above, which sets the tax. Its PAN, its CIN or registration and its registered office are the borrower’s to give the lender with this statement; this site keeps none.');
    const none = build({ ...TRIPADI, modes: { ...TRIPADI.modes, interestOther: 'none' } }).lines;
    expect(none.some((l) => l.startsWith('The working-capital limit: '))).toBe(false);
    const flat = build({ ...TRIPADI, modes: { ...TRIPADI.modes, depreciation: 'none' } }).lines;
    expect(flat.some((l) => l.startsWith('Depreciation: The borrower’s own figure'))).toBe(false);
    expect(flat.some((l) => l.startsWith('Depreciation can fall to'))).toBe(false);
  });
  it('no running loan, said by the user: "term loans", and cash credit set apart (DSCR8 B3, D-12 points 21, 24)', () => {
    const said = build({ ...TRIPADI, asked: [...(TRIPADI.asked ?? []), 'otherLoans'] }).lines;
    expect(said).toContain('Term loans already running: None entered: no vehicle, equipment, unsecured or related-party loan repaid in instalments. Working capital (cash credit, overdraft) is not a term loan: its interest is a cost on its own line.');
    const none = build({ ...TRIPADI, asked: [...(TRIPADI.asked ?? []), 'otherLoans'], modes: { ...TRIPADI.modes, interestOther: 'none' } }).lines;
    expect(none).toContain('Term loans already running: None entered: no vehicle, equipment, unsecured or related-party loan repaid in instalments. Working capital (cash credit, overdraft) is not a term loan: none is entered.');
  });
  it('page 1 says no cash check of working capital and capex is made (DSCR8 C3)', () => {
    expect(p.cashLine).toEqual({ text: 'Cash available is before the stock and debtors growth ties up and worn machines replaced: no cash check of those is made.', checked: false });
    const at = lines.findIndex((l) => l.startsWith(p.cashLine!.text));
    expect(at).toBeGreaterThan(0);
    expect(at).toBeLessThan(lines.indexOf('The questions this statement answers'));
  });
  it('under the answer on the page: no check made, the reason in a phone’s line and the way to make it (DSCR8 C3)', () => {
    expect(readingOf({ s: TRIPADI, mine: [] }, p).hero?.cash).toEqual({ text: W.cashLine.pageOpen, checked: false });
  });
  it('chapter 4 shows the holiday: its months marked, and the added interest by year, figures from the hand script (DSCR8 B5)', () => {
    const at = lines.indexOf('Interest added in the holiday');
    expect(at).toBeGreaterThan(0);
    expect(lines.slice(at + 1, at + 6)).toEqual([
      "Dec 2026 to Nov 2027: each month's interest is added to the loan, none paid. The instalments repay it first, earliest first, and tax deducts it only then.",
      'Year | Added to the loan | Repaid in the year | Still owed at year end',
      '2026-27 | 12,81,224 | 0 | 12,81,224', '2027-28 | 26,80,241 | 11,29,147 | 28,32,318', '2028-29 | 0 | 28,32,318 | 0']);
    const holiday = underHoliday(lines);
    expect(holiday).toHaveLength(12);
    expect(holiday[0].startsWith('Dec 2026 |  | 4,22,30,000')).toBe(true);
    expect(holiday[11].startsWith('Nov 2027 |  | ')).toBe(true);
    expect(holiday[11].endsWith('| 4,61,91,465')).toBe(true);
  });
  it('holds no figure on paper the page did not already show or the user did not type', () => {
    expect(figuresIn(text).filter((f) => !sourcesOf(TRIPADI, p, ['2026-27']).includes(f))).toEqual([]);
  });
  it('fits page 1 of the PDF, and the Word and Excel copies say the same', async () => {
    const pages = await pdfPages(pdfOf(doc, MADE)), first = pages[0];
    for (const t of ['To repay ₹4,61,91,465: the ₹4,22,30,000 drawn and ₹39,61,465 of interest added in the holiday',
      // At 10 pt (INK1) five names to a line wrap: each name's first line, then the rest; a rounded figure's "about" over it (UXR2b).
      'Headroom in Profit can fall by Interest rate can Tax rate can rise to Depreciation can', '2028-29 rise by fall to', 'about about', '₹7.14 lakh ₹9.54 lakh 2.37 points 35.0% nil', '2029-30 reaches 2028-29 still 1.31',
      'The questions this statement answers']) expect(first).toContain(t);
    expect(pages[4]).toContain('Rate 1 point higher 1.80 1.30 2029-30');
    const word = (await docxLines(docxOf(doc, MADE))).lines.join('\n');
    for (const t of ['about ₹7.14 lakh', 'about ₹9.54 lakh', '2.37 points', '35.0%', 'Depreciation can fall to', '2028-29 still 1.31', 'Rate 2 points higher | 1.73 | 1.27 | 2029-30']) expect(word).toContain(t);
    const bytes = xlsxOf(doc, MADE), book: Sheet[] = await workbook(bytes);
    expect(await formulaParts(bytes)).toEqual([]);
    const rate = rowOf(sheetOf(book, 'Sensitivity'), 'Rate 1 point higher')!;
    expect(rate[1]).toBeCloseTo(1.801827, 5);
    expect(JSON.stringify(sheetOf(book, 'At a glance'))).toContain('Headroom in 2028-29');
  });
});

// Review of #327: chapter 4 marks only the holiday asked, never every month before the first instalment; a holiday paid
// in one sum is never told as interest added to the loan. Figures by hand from Tripadi's terms (above), at 9% a year,
// 0.75% a month: the loan after a holiday whose interest is added, 4,61,91,465 (the hand script's), so a month's
// interest on it 4,61,91,465 × 0.75% = 3,46,436; on the loan as drawn, 4,22,30,000 × 0.75% = 3,16,725, twelve of them
// 38,00,700.
describe('Tripadi repaid by the quarter: the holiday is the 12 months asked, not the months before the first instalment', () => {
  const quarterly = (holidayInterest: 'added' | 'paid') => build({ ...TRIPADI, loan: { ...TRIPADI.loan, repayment: 'quarterly', instalments: '36', holidayInterest } });
  it('interest added: Dec 2026 to Nov 2027 marked; Dec 2027 and Jan 2028 pay their interest, unmarked, on the paper and the page', () => {
    const { p, lines } = quarterly('added'), months = p.schedule!.years.flatMap((y) => y.months);
    const holiday = underHoliday(lines);
    expect(holiday).toHaveLength(12);
    expect([holiday[0].split(' | ')[0], holiday[11].split(' | ')[0]]).toEqual(['Dec 2026', 'Nov 2027']);
    for (const m of ['Dec 2027', 'Jan 2028']) expect(lines).toContain(`${m} |  | 4,61,91,465 | 3,46,436 | 0 | 3,46,436 | 4,61,91,465`);
    expect(lines.find((l) => l.startsWith('Feb 2028 | 1 | 4,61,91,465 | 3,46,436 | '))).toBeDefined();
    // The page's slider reads the same marks (site/src/dscr/Schedule.tsx).
    expect(months.filter((m) => m.holiday).map((m) => m.month)).toEqual(holiday.map((l) => l.split(' | ')[0]));
    expect(lines).toContain("Dec 2026 to Nov 2027: each month's interest is added to the loan, none paid. The instalments repay it first, earliest first, and tax deducts it only then.");
  });
  it('interest paid as it falls: the same 12 months marked, the two after them paying their interest', () => {
    const { lines } = quarterly('paid'), holiday = underHoliday(lines);
    expect(holiday).toHaveLength(12);
    expect(holiday[11].startsWith('Nov 2027 |  | ')).toBe(true);
    for (const m of ['Dec 2027', 'Jan 2028']) expect(lines).toContain(`${m} |  | 4,22,30,000 | 3,16,725 | 0 | 3,16,725 | 4,22,30,000`);
    expect(lines).not.toContain('Interest added in the holiday');
  });
});

describe('Tripadi with the holiday\'s interest paid in one sum at its end: never told as added to the loan', () => {
  const { p, lines } = build({ ...TRIPADI, loan: { ...TRIPADI.loan, holidayInterest: 'lump' } });
  it('chapter 4 has no table of interest added; the loan stays as drawn and Nov 2027 pays the whole 38,00,700', () => {
    expect(p.added?.lump).toBe(true);
    expect(lines).not.toContain('Interest added in the holiday');
    // CAST3: the interest owed has its own table, so each balance casts as printed; 4 and 8 months × 3,16,725 owed by
    // year, the 12 paid in one sum in Nov 2027 (2027-28), nothing owed after.
    const at = lines.indexOf('Interest owed in the holiday');
    expect(at).toBeGreaterThan(0);
    expect(lines.slice(at + 1, at + 5)).toEqual([
      "Dec 2026 to Nov 2027: each month's interest is owed and bears none. The holiday's last month pays it all in one sum, and tax deducts it then.",
      'Year | Owed in the year | Paid in one sum | Still owed at year end',
      '2026-27 | 12,66,900 | 0 | 12,66,900', '2027-28 | 25,33,800 | 38,00,700 | 0']);
    expect(lines).toContain('In whole rupees: each balance is last year’s, plus the holiday’s interest owed in the year (the table under it), less the principal printed; ratios use the exact figures.');
    expect(lines.filter((l) => /added to the loan/.test(l))).toEqual([]);
    // Its own words: owed in the holiday, a cost then (4 and 8 months × 3,16,725 = 12,66,900 and 25,33,800), deducted
    // for tax when the one sum is paid in Nov 2027 (12 × 3,16,725 = 38,00,700).
    expect(lines.find((l) => l.startsWith('Add: holiday interest owed, paid in one sum at its end, not yet deducted for tax | 12,66,900 | 25,33,800 |'))).toBeDefined();
    expect(lines.find((l) => l.startsWith('Less: holiday interest paid in the year, deducted then | 0 | 38,00,700 |'))).toBeDefined();
    expect(lines.find((l) => l.startsWith('Add: holiday interest owed, not yet paid | 12,66,900 | 25,33,800 |'))).toBeDefined();
    expect(lines.some((l) => l.startsWith('Cash available (A) = ') && l.includes('holiday interest owed, not yet paid'))).toBe(true);
    expect(p.schedule?.lump).toBe(true);
    const nov = lines.find((l) => l.startsWith('Nov 2027 |  | '))!;
    expect(nov.endsWith('| 3,16,725 | 38,00,700 | 38,00,700 | 4,22,30,000')).toBe(true);
    expect(underHoliday(lines)).toHaveLength(12);
  });
  it('page 1 and the page give no sum to repay with interest added; chapter 1 says the one sum', () => {
    expect(p.reach && typeof p.reach !== 'string' ? p.reach.loan : undefined).toBeUndefined();
    expect(lines.filter((l) => l.startsWith('To repay'))).toEqual([]);
    expect(lines.some((l) => l.includes('12 months, interest paid in one sum at its end'))).toBe(true);
  });
});
