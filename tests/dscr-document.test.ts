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
import { voiceOf } from '../site/src/doc/voice';
import { printable } from '../site/src/doc/face';
import { xlsxOf } from '../site/src/doc/xlsx';
import { crc32, zip } from '../site/src/doc/zip';
import { docNeeds, docStatus, fileName, sourceForLender, statementDoc } from '../site/src/dscr/document';
import { ID_SAID, boxSaid } from '../site/src/ids';
import { ASSUMED, ASSUMED_SET, BORROWER_CHOICES, START, preview, tidyAmount, withBorrower, type Preview, type State } from '../site/src/dscr/model';
import { barsOf, exampleState, pastBarsOf, readingOf } from '../site/src/dscr/worked';
import { W } from '../site/src/dscr/words';
import { SITE_NAME } from '../site/src/site';
import { lakhCells, lakhFigures, shortFigures } from './chart-sources';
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
  ...Object.values(s.cells).flat().map(tidyAmount), '30-09-2026', SITE_NAME, ...shortFigures(statementDoc(s, p, TODAY)!), ...lakhFigures(statementDoc(s, p, TODAY)!), ...more].join('\n');
/** The one line naming a target: the assumption, printed whole in chapter 3 (DSCR8 B4). */
const TARGET_ASSUMED = 'The benchmarks: Average 1.50, lowest year 1.25. The figures lenders most often quote.';
const figuresIn = (t: string) => t.match(/\d+(?:,\d+)*(?:\.\d+)?/g) ?? [];

// The months under the holiday band (REP1: the holiday named once over its months), up to the next band or year.
const underHoliday = (lines: string[]) => lines.flatMap((l, i) => {
  if (l !== voiceOf(HOLIDAY_BAND)) return []; // the band as the issued paper words it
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
  it('opens with a cover and its contents, then DSCR at a glance: the four figures, the loan beside every borrowing, the benchmarks tested, each year against its benchmark', () => {
    const contents = ['Contents', 'DSCR at a glance', '1. Debt service coverage computation', '2. Sensitivity analysis', '3. Basis of computation and assumptions', '4. Term loan repayment schedule', '5. Documents to submit for DSCR and repayment appraisal'];
    const terms = 'Terms sought: 12% a year, repayable in 12 quarterly instalments of equal principal';
    // The cover: the loan and the two DSCRs, the average the one the benchmark tests (UX-99.8). By hand: without 2029-30, the
    // last part year, (4,00,392 + 4,22,624 + 4,45,488) ÷ (3,41,000 + 5,02,000 + 4,54,000) = 12,68,504 ÷ 12,97,000 = 0.978.
    const cover = lines.slice(3, lines.indexOf('Minimum DSCR: 0.84 Benchmark 1.25 in 2027-28'));
    expect(cover).toEqual([
      'DSCR statement', 'Asha Traders', 'Debt service coverage ratio (DSCR), 2026-27 to 2029-30', 'Lender: Example Bank, Pune branch',
      'Term loan sought', '₹12,00,000', 'Minimum DSCR', '0.84', 'Average DSCR', '0.98', ...contents, terms, 'Prepared on: 30-09-2026', ...contents, 'DSCR at a glance',
    ]);
    const glance = lines.slice(3 + cover.length, lines.lastIndexOf('1. Debt service coverage computation'));
    expect(glance).toEqual([
      // Every year's average, by hand: 17,41,576 ÷ 15,06,000 = 1.156, said under the tested one because the last part year lifts it.
      'Minimum DSCR: 0.84 Benchmark 1.25 in 2027-28', 'Average DSCR: 0.98 Benchmark 1.50 without 2029-30; 1.16 over all years',
      // By hand: 4,50,392 ÷ 1,91,000 = 2.358; 19,41,576 ÷ 5,06,000 = 3.837.
      'Minimum ISCR: 2.36 in 2026-27; average 3.84', 'Maximum eligible loan: ₹7,61,539 ₹12,00,000 sought',
      'Loan and facility summary', 'Particulars | Rupees', 'Term loan sought | 12,00,000', 'Total interest | 3,06,000', 'Cash available, all years (A) | 17,41,576', 'Debt service, all years (B) | 15,06,000',
      // By hand, ₹50,000 a year of working-capital interest on both sides: 4,72,624 ÷ 5,52,000 = 0.856; 14,18,504 ÷ 14,47,000 = 0.980 without 2029-30 (1.138 over all years).
      // At 14%: 2027-28 pays interest of 1,19,000 and tax of 31.2% × 2,31,000, so 4,27,928 ÷ 5,19,000 = 0.825; 12,83,948 ÷ 13,46,500 = 0.954 without 2029-30 (1.129 over all years).
      'Proposed loan against all borrowings', 'DSCR | Minimum | Average', 'Proposed term loan | 0.84 | 0.98', 'With working-capital interest | 0.86 | 0.98', 'Full operating years | 0.84 | 0.91', 'Rate 2 points higher | 0.82 | 0.95',
      'Each average excludes 2029-30, the last part year, where excluding it gives a lower figure.',
      'Full operating years exclude 2026-27 and 2029-30, with less than a full year’s instalments.', terms,
      // Rahul's point 2 (PAPER1f): each benchmark with its answer. By hand: lowest 0.84 < 1.25, average 0.98 < 1.50, and
      // ₹12,00,000 above the ₹7,61,539 the cash allows, so all three fall short.
      'Benchmarks', 'Beside each figure, its benchmark',
      'Minimum DSCR (year of lowest DSCR, 2027-28): 0.84 ≥ 1.25 Falls short', 'Average DSCR (without 2029-30; 1.16 over all years): 0.98 ≥ 1.50 Falls short', 'Term loan sought: ₹12,00,000 ≤ ₹7,61,539 Falls short',
      // Rahul's fifth review, point 5: each year's cash and what is due in one picture, its DSCR over it. By hand:
      // 4.00 ÷ 3.41 = 1.17, 4.23 ÷ 5.02 = 0.84, 4.45 ÷ 4.54 = 0.98, 4.73 ÷ 2.09 = 2.26.
      '₹ lakh', 'DSCR, cash available and debt service, year-wise', 'Cash available | Debt service | Cash needed for 1.25 | DSCR on top | Below the benchmark',
      '2026-27: 1.17 | 4.00 | 3.41', '2027-28: 0.84 | 4.23 | 5.02', '2028-29: 0.98 | 4.45 | 4.54', '2029-30: 2.26 | 4.73 | 2.09',
    ]);
    // Chapter 1 closes on the most the cash allows (Rahul's point 14), chapter 2 opens on how far the lowest year falls short
    // (DSCR8 B1). By hand: 1.25 × 5,02,000 − 4,22,624 = 2,04,876 short; the PBDIT to find before tax at 31.2%,
    // 2,04,876 ÷ 0.688 = 2,97,785, 54.1% of 2027-28's 5,50,000.
    const two = lines.lastIndexOf('2. Sensitivity analysis');
    expect(lines.slice(two - 5, two)).toEqual(['Maximum eligible loan', 'Maximum eligible loan, ₹', 'On projected cash flows: ₹7,61,539', 'Term loan sought: ₹12,00,000',
      'Cash available is stated before the increase in working capital and replacement capital expenditure.']);
    expect(lines.slice(two + 2, two + 4)).toEqual(['Shortfall in 2027-28: about ₹2.05 lakh below the cash required for a DSCR of 1.25', 'Required rise in PBDIT: about ₹2.98 lakh 54.1% more, in 2027-28']);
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
    expect(doc.header).toBe('DSCR statement · Asha Traders');
    expect(doc.mark).toBeUndefined();
    expect(text).not.toMatch(/provisional|still needed|particulars awaited/i);
  });
  it('gives the average and the lowest year again under the working; no verdict, and the largest loan, the fewest instalments and the target stay on the page', () => {
    const at = (l: string) => lines.lastIndexOf(l);
    expect(lines).toContain('Average DSCR, all years: 1.16 total cash available ÷ total debt service');
    expect(lines).toContain('Minimum DSCR: 0.84 in 2027-28');
    expect(at('Average DSCR, all years: 1.16 total cash available ÷ total debt service')).toBeGreaterThan(at('DSCR (A ÷ B) | 1.17 | 0.84 | 0.98 | 2.26 | 1.16'));
    expect(at('DSCR (A ÷ B) | 1.17 | 0.84 | 0.98 | 2.26 | 1.16')).toBeGreaterThan(at('1. Debt service coverage computation'));
    expect(at('For Asha Traders')).toBeGreaterThan(at('Minimum DSCR: 0.84 in 2027-28'));
    for (const t of [p.verdict?.text, p.largest?.text, p.fewest?.text]) {
      expect(t).toBeTruthy();
      expect(text).not.toContain(t);
    }
    // The target only as the assumption it is (DSCR8 B4), never as a verdict.
    expect(lines.filter((l) => /target/i.test(l))).toEqual([]);
  });
  it('shows the whole working as the page does, every line, nil lines too', () => {
    expect(text).toContain('Rupees | 2026-27 | 2027-28 | 2028-29 | 2029-30');
    expect(text).toContain('Cash available (A) | 4,00,392 | 4,22,624 | 4,45,488 | 4,73,072');
    expect(text).toContain('Debt service (B) | 3,41,000 | 5,02,000 | 4,54,000 | 2,09,000');
    expect(text).toContain('DSCR (A ÷ B) | 1.17 | 0.84 | 0.98 | 2.26');
    // The screen's and the paper's copy, in ₹ lakh (UX-99.3b): the same four years by hand, 4,00,392 ÷ 1,00,000 = 4.00 and so on.
    for (const l of ['₹ lakh | 2026-27 | 2027-28 | 2028-29 | 2029-30 | Total', 'Cash available (A) | 4.00 | 4.23 | 4.45 | 4.73 | 17.42', 'Debt service (B) | 3.41 | 5.02 | 4.54 | 2.09 | 15.06']) expect(lines).toContain(l);
    // Each line of the page, in the paper's voice (the loan rows: the proposed term loan, existing term loans).
    for (const l of p.statement!.lines) expect(lines).toContain(l.kind === 'head' ? voiceOf(l.label) : [voiceOf(l.label), ...l.values, l.total?.text].join(' | '));
    expect(lines.filter((l) => /^(Less|Add): interest on proposed term loan \| |^Principal, proposed term loan \| /.test(l))).toHaveLength(6); // three lines, in rupees for the Excel copy and in lakh for the paper
    expect(text).not.toMatch(/the new term loan|loans already running/);
    // The Total column, worked by hand: 4,00,392 + 4,22,624 + 4,45,488 + 4,73,072 = 17,41,576; 3,41,000 + 5,02,000 +
    // 4,54,000 + 2,09,000 = 15,06,000; 17,41,576 ÷ 15,06,000 = 1.1564, the average.
    expect(lines).toContain('Rupees | 2026-27 | 2027-28 | 2028-29 | 2029-30 | Total');
    expect(lines).toContain('Cash available (A) | 4,00,392 | 4,22,624 | 4,45,488 | 4,73,072 | 17,41,576');
    expect(lines).toContain('Debt service (B) | 3,41,000 | 5,02,000 | 4,54,000 | 2,09,000 | 15,06,000');
    expect(lines).toContain('DSCR (A ÷ B) | 1.17 | 0.84 | 0.98 | 2.26 | 1.16');
  });
  // D-DOC-36 (Rahul, 14-12-2026): the method in brief, its equations only; its words and its source stay on the page.
  it('states the method as its equations; not its words, its source, how far this site checked it, or the planning rules', () => {
    expect(lines).toContain('DSCR for a year = cash available for debt service ÷ debt service in that year.');
    expect(lines).toContain('Cash available (A) = profit after tax + depreciation + other non-cash charges (amortisation, amounts written off) + interest on term loans.');
    expect(lines).toContain('Debt service (B) = term-loan instalments (principal) + interest on term loans.');
    expect(lines).toContain('Average DSCR: total cash available ÷ total debt service.');
    for (const x of ['Common term-loan DSCR.', 'Years counted: years with a term-loan instalment.', 'Source: ']) expect(lines.some((l) => l.startsWith(x)), x).toBe(false);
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
  it('lists the facts entered once, and not the page\'s assumptions (D-DOC-36)', () => {
    expect(lines).toContain('Loan amount: ₹12,00,000');
    expect(lines).toContain('Mode of repayment: Equal quarterly instalments of principal');
    expect(lines).toContain('Instalments: 12 quarterly');
    expect(lines).toContain('Instalment: Principal ₹1,00,000 a quarter, and interest on the balance every month.');
    expect(lines).toContain('Profit before interest, depreciation and tax: ₹5,00,000 in 2026-27, then growing 10% a year: the sales growth given, with the margin as in 2026-27');
    expect(lines).toContain('Depreciation: ₹1,50,000 every year');
    expect(lines).toContain('Tax rate (%): 31.2% every year');
    // D-DOC-36 (Rahul, 14-12-2026) sets aside DSCR8 B4 (D-12): the twelve assumptions the page holds, and what it takes as
    // given, stay on the page; the figures entered still leave out the lines an assumption holds at None.
    expect(p.assumed).toHaveLength(12);
    for (const h of [`Assumed until changed, as set on ${ASSUMED_SET}`, 'Taken as given']) expect(lines).not.toContain(h);
    for (const a of p.assumed) expect(lines.some((l) => l.startsWith(`${a.what}: ${a.shown}.`)), a.what).toBe(false);
    expect(lines.filter((l) => /^(Extra income from the new asset|Existing term loans|(Term l|L)oans already running|Other non-cash charges[^:]*):/.test(l))).toEqual([]);
    expect(lines).not.toContain(TARGET_ASSUMED);
    for (const t of ['The figures: ', 'Tax: On the profit after all interest', 'What a DSCR leaves out: ']) expect(lines.some((l) => l.startsWith(t)), t).toBe(false);
    expect(text).not.toMatch(/docs\/|\.json|D-[A-Z]+-\d/);
  });
  it('reads alike in all three files: the cover, the glance and the chapters, each a sheet of its own (D-DOC-21)', () => {
    // DSCR8 B7: the rate stress and the DSCR over all borrowings make chapter 2 for every new loan.
    expect(doc.parts.map((x) => x.name)).toEqual(['Cover', 'DSCR at a glance', 'DSCR statement', 'Sensitivity', 'Basis', 'Repayment schedule', 'Documents to submit']);
    expect(doc.parts.map((x) => x.blocks[0].kind === 'cover' ? x.blocks[0].title : x.blocks[0].kind === 'title' && x.blocks[0].text)).toEqual(['Asha Traders', 'DSCR at a glance', '1. Debt service coverage computation', '2. Sensitivity analysis',
      '3. Basis of computation and assumptions', '4. Term loan repayment schedule', '5. Documents to submit for DSCR and repayment appraisal']);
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
  it('fictional case A′: the cover with its contents, DSCR at a glance on one page, the statement whole on the next, the chapters running on, the signature under the documents; bookmarks and links', async () => {
    const { p, doc } = build(A2), bytes = pdfOf(doc, MADE), pages = await pdfPages(bytes);
    // Two pages of front, then the compact grammar (D-DOC-41): a chapter runs on under the one before.
    expect(pages).toHaveLength(7);
    // The contents close the cover in two columns, each chapter's number hanging, its words and its page.
    expect(pages[0].split('\n')).toEqual([
      'DSCR STATEMENT', 'Asha Traders', 'Debt service coverage ratio (DSCR), 2026-27 to 2029-30', 'Lender: Example Bank, Pune branch',
      'TERM LOAN SOUGHT MINIMUM DSCR AVERAGE DSCR', '₹12,00,000 0.84 0.98',
      'CONTENTS', 'DSCR at a glance 2 03 Basis of computation and assumptions 4', '01 Debt service coverage computation 3 04 Term loan repayment schedule 5', '02 Sensitivity analysis 4 05 Documents to submit for DSCR and 6', 'repayment appraisal',
      'TERMS SOUGHT PREPARED ON', '12% a year, repayable in 12 quarterly instalments of equal principal 30-09-2026',
    ]);
    const glance = pages[1].split('\n'), after = (l: string, n: number) => glance.slice(glance.indexOf(l), glance.indexOf(l) + n);
    expect(glance.slice(0, 4)).toEqual(['DSCR statement · Asha Traders · DSCR at a glance', 'DSCR at a glance', 'Minimum DSCR Average DSCR Minimum ISCR Maximum eligible loan', '0.84 0.98 2.36 ₹7,61,539']);
    // The loan beside the DSCR on each footing, the two tables line for line.
    expect(after('Loan and facility summary Proposed loan against all borrowings', 6)).toEqual(['Loan and facility summary Proposed loan against all borrowings', 'Particulars Rupees DSCR Minimum Average',
      'Term loan sought 12,00,000 Proposed term loan 0.84 0.98', 'Total interest 3,06,000 With working-capital interest 0.86 0.98', 'Cash available, all years (A) 17,41,576 Full operating years 0.84 0.91', 'Debt service, all years (B) 15,06,000 Rate 2 points higher 0.82 0.95']);
    // Three tiles side by side, each with its answer under its benchmark.
    expect(after('Benchmarks 3 of 3 fall short of the benchmark', 3)).toEqual(['Benchmarks 3 of 3 fall short of the benchmark', 'Minimum DSCR Average DSCR Term loan sought', '0.84 ≥ 1.25 0.98 ≥ 1.50 ₹12,00,000 ≤ ₹7,61,539']);
    // The chart: a bar a year, its DSCR over it, the two amounts under it in lakh.
    expect(glance).toContain('DSCR, cash available and debt service, year-wise ₹ lakh');
    expect(after('2026-27 2027-28 2028-29 2029-30', 3)).toEqual(['2026-27 2027-28 2028-29 2029-30', 'Cash available 4.00 4.23 4.45 4.73', 'Debt service 3.41 5.02 4.54 2.09']);
    // Chapter 1 opens page 3: the loan, then the statement whole, its average and the most the cash allows, on one page.
    const third = pages[2].split('\n');
    expect(third.slice(0, 2)).toEqual(['DSCR statement · Asha Traders · 1 Debt service coverage computation', '01 Debt service coverage computation']);
    expect(third).toContain('Loan amount ₹12,00,000 Rate of interest 12% a year');
    expect(third).toContain('₹ lakh 2026-27 2027-28 2028-29 2029-30 Total');
    expect(third).toContain('Cash available (A) 4.00 4.23 4.45 4.73 17.42');
    const dscr = third.indexOf('DSCR (A ÷ B) 1.17 0.84 0.98 2.26 1.16');
    expect(third[dscr - 1]).toBe('Debt service (B) 3.41 5.02 4.54 2.09 15.06');
    // Every figure of the statement, in the order the page shows it, with its total.
    for (const l of p.statement!.lines) if (l.values.length) expect(third.some((x) => x.endsWith(lakhCells([...l.values, l.total?.text]).join(' ')))).toBe(true);
    expect(third.slice(dscr + 1, dscr + 10)).toEqual(['Annual statements are in ₹ lakh, rounded to two decimals; exact rupee totals are in the Excel workbook.', 'Average DSCR, all years Minimum DSCR', '1.16 0.84', 'total cash available ÷ in 2027-28', 'total debt service',
      'Maximum eligible loan', 'On projected cash flows Term loan sought', '₹7,61,539 ₹12,00,000', 'Cash available is stated before the increase in working capital and replacement capital expenditure.']);
    const fourth = pages[3].split('\n');
    expect(fourth[1]).toBe('02 Sensitivity analysis');
    expect(fourth).toContain('Shortfall in 2027-28 Required rise in PBDIT');
    expect(fourth).toContain('03 Basis of computation and assumptions');
    // DSCR8 B6: the borrower signs the figures; INK1: as a CA signs, the date and place at the left, the signatory at the right.
    const last = pages[6].split('\n'), sign = last.indexOf('The particulars above are furnished by the borrower; the computation is based on them.');
    expect(last.slice(sign, sign + 5)).toEqual(['The particulars above are furnished by the borrower; the computation is based on them.', 'For Asha Traders', 'Date:', 'Authorised signatory', 'Place:']);
    expect(pages.join('\n')).not.toContain('Taken as given'); // D-DOC-36: no paper prints the assumptions
    // The five schedules of a full appraisal left the issued statement (UX-77.4a): the schedule runs on under chapter 3.
    expect(pages[4].split('\n')).toContain('04 Term loan repayment schedule');
    expect(pages.join('\n')).not.toContain('The five schedules of a full appraisal');
    pages.forEach((page, i) => i && expect(page).toMatch(new RegExp(`Page ${i + 1} of ${pages.length}$`))); // the cover carries no footer
    const all = pages.join('\n');
    // The months in two sets of five columns, in newspaper order (D-DOC-41): the unit and the heads once, then a month beside the one half the loan later.
    expect(all).toContain('Amounts in rupees\nMonth No. Interest Principal Balance Month No. Interest Principal Balance');
    expect(all).toContain('Dec 2026 1 12,000 1,00,000 11,00,000 Oct 2027 8,000 0 8,00,000');
    expect(all).toContain('Sep 2029 12 1,000 1,00,000 0');
    expect(all).not.toMatch(/Provisional|target/i);
    // A bookmark for each part and a link from the cover's contents to each part after it; "₹" from the one embedded face.
    const raw = new TextDecoder('latin1').decode(bytes);
    expect(raw.match(/\/Subtype \/Link/g)).toHaveLength(6);
    expect(raw).toMatch(/\/Type \/Outlines \/First \d+ 0 R \/Last \d+ 0 R \/Count 7/);
    expect(raw).toContain('/DisplayDocTitle true');
    expect(raw.match(/\/FontFile2/g)?.length).toBeGreaterThan(0);
  });
  it('fictional case A, provisional: marked on every page, with what is still needed; the usual levels when no target is typed', async () => {
    const { doc, lines } = build(CASE_A);
    const top = lines.indexOf('Lender: Awaited');
    expect(lines.slice(top - 2, top)).toEqual(['DSCR statement', 'Debt service coverage ratio (DSCR), 2026-27 to 2029-30']);
    expect(lines).toContain('The particulars awaited are listed at the head of DSCR at a glance.');
    const box = lines.lastIndexOf('Provisional: 2 particulars awaited');
    expect(lines.slice(box + 1, box + 3)).toEqual(["The borrower's name", 'The lender']);
    // No target typed: the lender's usual levels, from engine/data/ratios.json, named as such, with no answer against them
    // (the answer is against the user's own benchmarks only) and no year marked.
    expect(lines.find((l) => l.startsWith('2027-28: 1.16 | 5.8 | 5.0'))).toBeTruthy();
    expect(lines).not.toContain('DSCR against benchmarks');
    expect(lines.join('\n')).not.toMatch(/Meets|Falls short|below the benchmark/);
    // Without 2029-30, the last part year, by hand: (4,10,250 + 5,83,000 + 6,03,500) ÷ 12,97,000 = 15,96,750 ÷ 12,97,000 = 1.23.
    expect(lines).toContain(`Minimum DSCR: 1.16 Usual level ${levelFor('dscrLowest', 'fresh').toFixed(2)} in 2027-28`);
    expect(lines).toContain(`Average DSCR: 1.23 Usual level ${levelFor('dscrAverage', 'fresh').toFixed(2)} without 2029-30; 1.45 over all years`);
    // Under the working, the strip as before, without the levels.
    expect(lines).toContain('Average DSCR, all years: 1.45 total cash available ÷ total debt service');
    expect(lines).toContain('Minimum DSCR: 1.16 in 2027-28');
    // The page still asks for a target (for its verdict); the document is complete without one.
    expect(preview(CASE_A).needs).toEqual(['A benchmark DSCR for the average, the lowest year, or both']);
    expect(docStatus(CASE_A, preview(CASE_A))).toBe('2 details for the cover page');
    expect(docStatus({ ...CASE_A, doc: FACTS }, preview({ ...CASE_A, doc: FACTS }))).toBe('All questions answered');
    expect(fileName({ ...CASE_A, doc: FACTS }, preview({ ...CASE_A, doc: FACTS }), 'docx')).toBe('DSCR statement - Asha Traders.docx');
    const pages = await pdfPages(pdfOf(doc, MADE));
    expect(pages[0].split('\n').slice(0, 2)).toEqual(['Provisional', 'DSCR STATEMENT']);
    for (const page of pages.slice(1)) expect(page.split('\n')[0]).toMatch(/^DSCR statement( · [^\n]+)? Provisional$/); // the chapter after the title (PDF-REDESIGN §2)
    expect(pages[1]).toContain("• The borrower's name");
    // Each year's cash and debt service under its bars, in lakh to one place (UX-43.10): by hand, 5.83 ÷ 5.02 = 1.16 in 2027-28.
    expect(pages[1]).toContain('Cash available 4.1 5.8 6.0 5.9\nDebt service 3.4 5.0 4.5 2.1');
    expect(pages[1]).toContain('1.16');
    // Case A by hand (tests/dscr.test.ts): cash available 4,10,250 and 5,83,000 against 3,41,000 and 5,02,000 in the
    // first two years; DSCR 1.2031, 1.1614, 1.3293 and 2.8218; average 1.45, lowest 1.16 in 2027-28.
    expect(pages[2]).toContain('Cash available (A) 4.10 5.83 6.04 5.90');
    expect(pages[2]).toContain('DSCR (A ÷ B) 1.20 1.16 1.33 2.82');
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
  it("fictional case A′: the PDF's parts as sheets, the cover on top, the engine's figures as numbers and no formula but the checks of them", async () => {
    const { p, doc } = build(A2), bytes = xlsxOf(doc, MADE), book: Sheet[] = await workbook(bytes);
    expect(book.map((x) => x.sheet)).toEqual(['Cover', 'DSCR at a glance', 'DSCR statement', 'Sensitivity', 'Basis', 'Repayment schedule', 'Documents to submit']);
    expect(await formulaParts(bytes)).toEqual([]);
    const cover = sheetOf(book, 'Cover'), glance = sheetOf(book, 'DSCR at a glance'), g = (l: string) => rowOf(glance, l);
    expect(cover.slice(1, 3).map((r) => r[0])).toEqual(['Asha Traders', 'Debt service coverage ratio (DSCR), 2026-27 to 2029-30']);
    expect(cover.map((r) => r[0])).toContain('Lender: Example Bank, Pune branch');
    expect(glance.map((r) => r.slice(0, 2))).toContainEqual(['Term loan sought', 1200000]);
    expect(g('Terms sought')).toEqual(['Terms sought', '12% a year, repayable in 12 quarterly instalments of equal principal']);
    expect(g('Status')).toBeUndefined();
    expect(doc.workbookNote).toBe('Each cell holds the exact figure, shown in whole rupees. Every formula works on figures already in this workbook: a total from its lines, a ratio from its two sides, a balance carried forward.');
    expect(cover.flat()).toContain(doc.workbookNote);
    const statement = sheetOf(book, 'DSCR statement'), row = (l: string) => rowOf(statement, l);
    expect(row('Rupees')).toEqual(['Rupees', '2026-27', '2027-28', '2028-29', '2029-30', 'Total']);
    expect(row('Cash available (A)')).toEqual(['Cash available (A)', 400392, 422624, 445488, 473072, 1741576]);
    expect(row('Debt service (B)')).toEqual(['Debt service (B)', 341000, 502000, 454000, 209000, 1506000]);
    // The DSCR as the engine gave it, not rounded: 4,00,392 ÷ 3,41,000 and so on, and the average 17,41,576 ÷ 15,06,000.
    expect(row('DSCR (A ÷ B)')).toEqual(['DSCR (A ÷ B)', 400392 / 341000, 422624 / 502000, 445488 / 454000, 473072 / 209000, 1741576 / 1506000]);
    for (const l of p.statement!.lines) if (l.n) expect(row(voiceOf(l.label))?.slice(1)).toEqual([...l.n, l.total?.n]);
    expect(sheetOf(book, 'Basis').flat()).toContain('• Debt service (B) = term-loan instalments (principal) + interest on term loans.');
    // The loan month by month: 42 months, April 2026 to September 2029; December 2026 as worked by hand above.
    const months = sheetOf(book, 'Repayment schedule');
    // The Excel copy keeps the seven columns, and beside each month the check that its balance carries forward: nil (D-DOC-40).
    expect(months.find((r) => r[0] === 'Dec 2026')?.filter((c) => c !== null)).toEqual(['Dec 2026', 1, 1200000, 12000, 100000, 112000, 1100000, 0]);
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
    expect(book.map((x) => x.sheet)).toEqual(['Cover', 'DSCR at a glance', 'DSCR statement', 'Basis', 'Documents to submit']);
    expect(await formulaParts(bytes)).toEqual([]);
    // The Total column leaves out 2026-27, not counted: 1,60,000 + 1,60,000.
    const statement = sheetOf(book, 'DSCR statement');
    expect(rowOf(statement, 'Rupees')).toEqual(['Rupees', '2026-27 (not counted)', '2027-28', '2028-29', 'Total (years counted)']);
    expect(rowOf(statement, 'Cash available (A)')).toEqual(['Cash available (A)', 150000, 160000, 160000, 320000]);
  });
  it('a stored zip that any reader opens: the checksum is the standard one', () => {
    expect(crc32(new TextEncoder().encode('123456789')).toString(16)).toBe('cbf43926');
  });
  it('the formula finder finds a formula that is not a proof, in a cell or a chart, so its empty answer above means none (D-DOC-40; tests/excel-proofs.test.ts has the rest)', async () => {
    const part = (name: string, x: string) => ({ name, data: new TextEncoder().encode(x) });
    const plain = '<sheetData><row r="1"><c r="A1"><v>1</v></c></row></sheetData><fonts count="1"/><fills count="1"/>';
    expect(await formulaParts(zip([part('xl/worksheets/sheet1.xml', plain)], MADE))).toEqual([]);
    expect(await formulaParts(zip([part('xl/worksheets/sheet1.xml', '<c r="A1"><f>B1+C1</f><v>2</v></c>'),
      part('xl/charts/chart1.xml', "<c:numRef><c:f>'Sheet'!$B$1</c:f></c:numRef>"), part('xl/styles.xml', plain)], MADE))).toEqual(['xl/worksheets/sheet1.xml A1: =B1+C1: B1 holds no number', 'xl/charts/chart1.xml']);
  });
});

describe('the Word copy, read back by mammoth', () => {
  it('fictional case A′: the same cover, glance and statement, as Word tables with heading styles; the chapters in the same order', async () => {
    const { p, doc } = build(A2), bytes = docxOf(doc, MADE), { lines, messages } = await docxLines(bytes);
    expect(messages).toEqual([]);
    // The cover with its contents (the PDF's pages: a chapter runs on, D-DOC-41), then the glance; every figure worked by hand in the text test above.
    expect(lines.slice(0, 22)).toEqual([
      'DSCR STATEMENT',
      'Asha Traders',
      'Debt service coverage ratio (DSCR), 2026-27 to 2029-30',
      'Lender: Example Bank, Pune branch',
      'Term loan sought ₹12,00,000 | Minimum DSCR 0.84 | Average DSCR 0.98',
      'CONTENTS DSCR at a glance 2 01 Debt service coverage computation 3 02 Sensitivity analysis 4 |  | 03 Basis of computation and assumptions 4 04 Term loan repayment schedule 5 05 Documents to submit for DSCR and repayment appraisal 6',
      'TERMS SOUGHT 12% a year, repayable in 12 quarterly instalments of equal principal | PREPARED ON 30-09-2026 | ',
      'DSCR at a glance',
      'Minimum DSCR 0.84 Benchmark 1.25 in 2027-28 | Average DSCR 0.98 Benchmark 1.50 without 2029-30; 1.16 over all years | Minimum ISCR 2.36 in 2026-27; average 3.84 | Maximum eligible loan ₹7,61,539 ₹12,00,000 sought',
      'Loan and facility summary |  | Proposed loan against all borrowings',
      'Particulars | Rupees |  | DSCR | Minimum | Average',
      'Term loan sought | 12,00,000 |  | Proposed term loan | 0.84 | 0.98',
      'Total interest | 3,06,000 |  | With working-capital interest | 0.86 | 0.98',
      'Cash available, all years (A) | 17,41,576 |  | Full operating years | 0.84 | 0.91',
      'Debt service, all years (B) | 15,06,000 |  | Rate 2 points higher | 0.82 | 0.95',
      'Each average excludes 2029-30, the last part year, where excluding it gives a lower figure.',
      'Full operating years exclude 2026-27 and 2029-30, with less than a full year’s instalments.',
      'Terms sought | 12% a year, repayable in 12 quarterly instalments of equal principal',
      'Benchmarks 3 of 3 fall short of the benchmark',
      'Minimum DSCR 0.84 ≥ 1.25 Falls short, year of lowest DSCR, 2027-28 | Average DSCR 0.98 ≥ 1.50 Falls short, without 2029-30; 1.16 over all years | Term loan sought ₹12,00,000 ≤ ₹7,61,539 Falls short | ',
      '1. Debt service coverage computation',
      'Terms of the term loan',
    ]);
    expect(lines).toContain('Loan amount | ₹12,00,000 | Rate of interest | 12% a year');
    expect(lines).toContain('₹ lakh | 2026-27 | 2027-28 | 2028-29 | 2029-30 | Total');
    // Past three Less:/Add: lines, each drawn as its sign (REP1, say it once; `signed` in doc.ts).
    const sign = (t: string) => t.replace(/^Less: /, '− ').replace(/^Add: /, '+ ');
    for (const l of p.statement!.lines) expect(lines).toContain(l.kind === 'head' ? voiceOf(l.label) : [sign(voiceOf(l.label)), ...lakhCells([...l.values, l.total?.text])].join(' | '));
    expect(lines).toContain('Average DSCR, all years 1.16 total cash available ÷ total debt service | Minimum DSCR 0.84 in 2027-28');
    expect(lines).toContain('3. Basis of computation and assumptions');
    expect(lines).toContain('Month | No. | Interest | Principal | Balance');
    expect(lines).toContain('Dec 2026 | 1 | 12,000 | 1,00,000 | 11,00,000');
    expect(lines.filter((l) => l.replace(/^• /, '') !== TARGET_ASSUMED).join('\n')).not.toMatch(/target|checked|Provisional/i);
    // The chart as a Word chart; the parts as headings a reader can navigate.
    expect(await zipPart(bytes, 'word/charts/chart1.xml')).toMatch(/<c:barChart>/);
    expect(await zipPart(bytes, 'word/document.xml')).toMatch(/<w:pStyle w:val="Heading1"\/>/);
    // The header and footer on every page: the borrower, and the page number as Word counts it.
    expect(await docxPart(bytes, 'word/header1.xml')).toBe('DSCR statement · Asha Traders');
    expect(await docxPart(bytes, 'word/footer1.xml')).toMatch(/^Prepared using Arthaganit · 30-09-2026\tPage \{PAGE\}1 of \{NUMPAGES\}1$/);
  });
  it('fictional case A, provisional: "Provisional" in the header of every page, and what is still needed', async () => {
    const { doc } = build(CASE_A), bytes = docxOf(doc, MADE), { lines } = await docxLines(bytes);
    expect(await docxPart(bytes, 'word/header1.xml')).toBe('DSCR statement\tProvisional');
    expect(lines).toContain("Provisional: 2 particulars awaited • The borrower's name • The lender");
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
    // The PDF hangs a chapter's number in the margin, without its point (PAPER3).
    const where = (t: string) => [pdf.includes(t.replace(/^(\d+)\. /, '$1 ')), cells.some((c) => c.includes(t)), word.includes(t)];
    for (const t of ['Asha Traders', 'Example Bank, Pune branch', 'Debt service coverage ratio (DSCR), 2026-27 to 2029-30', '12% a year, repayable in 12 quarterly instalments of equal principal'])
      expect(where(t)).toEqual([true, true, true]);
    for (const t of ['Debt service (B) = term-loan instalments (principal) + interest on term loans.', '2. Sensitivity analysis', '3. Basis of computation and assumptions', '4. Term loan repayment schedule', 'Authorised signatory']) expect(where(t)).toEqual([true, true, true]);
    const doc2: Doc = { ...doc, parts: doc.parts.slice(0, 2) };
    expect((await pdfPages(pdfOf(doc2, MADE))).join('\n')).not.toContain('Repayment schedule');
  });
  it('no formula but the checks in any Excel copy, whatever the case: every figure a number as the engine gave it (D-DOC-40)', async () => {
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
    expect(lines).toContain('Constitution of the borrower: Proprietor');
    expect(lines).toContain("Existing term loans: EMIs of ₹25,000 a month, running on; ₹15,000 a month, the last in December 2027. All of the proprietor's EMIs, business and personal: one cash flow pays them");
    expect(lines).toContain('Extra income from the new asset: ₹3,60,000 a year from October 2026');
    expect(lines).toContain('Tax rate (%): slab rates of 5% to 30% with 4% cess, nil up to ₹12,00,000 of profit, as applicable to a proprietor');
    // The figure entered names how the tax was worked out; the assumption behind it stays on the page (D-DOC-36).
    expect(lines.some((l) => l.startsWith("A proprietor's tax: The new regime's slab rates"))).toBe(false);
  });
  it('carries the new lines of the statement, with the engine\'s figures', () => {
    expect(text).toContain('Add: extra income from the new asset | 1,80,000 | 3,60,000 | 3,60,000 | 3,60,000');
    expect(text).toContain('EMIs on existing loans (interest and principal) | 4,80,000 | 4,35,000 | 3,00,000 | 3,00,000');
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
//   4,69,750: 3,16,500 ÷ 3,41,000 = 0.928 the lowest, in 2026-27; 17,40,250 ÷ 15,06,000 = 1.156 on average, 12,70,500 ÷ 12,97,000 = 0.980 without 2029-30;
// - costs 10% higher: costs 20,00,000, 22,50,000, 24,00,000, 24,00,000, so that profit less 2,00,000, 2,25,000,
//   2,40,000, 2,40,000; profit before tax -41,000 (no tax), 2,43,000, 3,46,000, 4,01,000; the loss of 41,000 is carried
//   forward and set off in 2027-28 (TAX1), which is taxed on 2,02,000; cash 2,50,000, 4,24,500, 4,23,500, 4,09,750:
//   2,50,000 ÷ 3,41,000 = 0.733 the lowest; 15,07,750 ÷ 15,06,000 = 1.001 on average (0.994 before TAX1), 10,98,000 ÷
//   12,97,000 = 0.847 without 2029-30;
// - promoters' loans repaid: 5,83,000 ÷ 6,02,000 = 0.968 the lowest, in 2027-28; 21,86,500 ÷ 17,06,000 = 1.282, 15,96,750 ÷ 14,97,000 =
//   1.067 without 2029-30;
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
  it('puts it in chapter 2, "Sensitivity", after the statement', () => {
    expect(doc.parts.map((x) => x.name)).toEqual(['Cover', 'DSCR at a glance', 'DSCR statement', 'Sensitivity', 'Basis', 'Repayment schedule', 'Documents to submit']);
    // The cover's contents, the workbook's own contents, and the chapter.
    expect(lines.filter((l) => l === '2. Sensitivity analysis')).toHaveLength(3);
    expect(lines.filter((l) => /^\d\. /.test(l)).slice(0, 4)).toEqual(['1. Debt service coverage computation', '2. Sensitivity analysis', '3. Basis of computation and assumptions', '4. Term loan repayment schedule']);
    // Without a lender's test or a new loan (own yearly figures, nothing to stress), no section; a new
    // loan always has its rate stress (DSCR8 B7).
    const own = build(OWN);
    expect(own.doc.parts.map((x) => x.name)).not.toContain('Sensitivity');
    expect(own.text).not.toMatch(/sensitivity/i);
  });
  it('shows each test as the page does, with the figures worked by hand above', () => {
    expect(lines).toContain('Stress case | Average DSCR | Minimum DSCR | Year');
    expect(lines).toContain('Sales price 5% lower | 0.98 | 0.93 | 2026-27');
    expect(lines).toContain('Costs 10% higher | 0.85 | 0.73 | 2026-27');
    expect(lines).toContain('With promoters’ loans repaid as stated, counted with the instalments | 1.07 | 0.97 | 2027-28');
    expect(lines).toContain("Promoters' loans repaid | 0 | 1,00,000 | 1,00,000 | 0");
    expect(lines).toContain("Debt service with them (B + promoters' loans) | 3,41,000 | 6,02,000 | 5,54,000 | 2,09,000");
    expect(lines).toContain('Net cash after debt service | −40,750 | −69,000 | 59,500 | 3,30,750');
    expect(lines).toContain('Cover: (A less working capital and capex) ÷ B | 0.88 | 0.86 | 1.13 | 2.58');
    expect(lines).toContain('Profit before tax | 2,10,000 | ');
    expect(lines).toContain('Cash accrual (profit after tax + depreciation) | 3,10,000 | ');
    expect(lines).toContain('Margin (that profit ÷ sales) | 20.0% | 20.0%');
    expect(lines).toContain('Sales growth into 2026-27: +13.6%.');
    expect(text).toContain('In the year of lowest DSCR, cash available does not cover the debt service: Sales price 5% lower; Costs 10% higher;');
    expect(text).toContain('The DSCR of chapter 1 under stressed assumptions. Averages exclude 2029-30, the last part year.');
    // The Excel copy's figures are the engine's, exact: the hand fractions above.
    const sens = rowsOf(doc, 'Sensitivity'), fig = (label: string) => sens.find((r) => r.cells[0].text === label)!.cells.slice(1).map((c) => c.figure?.value);
    expect(fig('Sales price 5% lower')[0]).toBeCloseTo(1270500 / 1297000, 10);
    expect(fig('Sales price 5% lower')[1]).toBeCloseTo(316500 / 341000, 10);
    expect(fig('Costs 10% higher')[0]).toBeCloseTo(1098000 / 1297000, 10);
    expect(fig('Costs 10% higher')[1]).toBeCloseTo(250000 / 341000, 10);
    expect(fig('Net cash after debt service')).toEqual([-40750, -69000, 59500, 330750]);
    expect(fig('Cover: (A less working capital and capex) ÷ B')).toEqual([300250 / 341000, 433000 / 502000, 513500 / 454000, 539750 / 209000]);
  });
  // Rahul, 29-11-2026, listed it once in chapter 3 with a pointer from chapter 2; D-DOC-36 (14-12-2026) keeps it on the page.
  it('an assumption is on neither chapter: no list in chapter 3, no pointer in chapter 2 (D-DOC-36)', () => {
    const none = build({ ...CASE_AL, assume: true, lender: { ...CASE_AL.lender!, promoters: ['', '', '', ''] } });
    expect(none.p.assumed.map((a) => a.id)).toContain('promoters');
    for (const t of [none.text, text]) {
      expect(t).not.toContain("Promoters' loans: as assumed");
      expect(t).not.toContain("Unsecured loans from promoters stay in until this loan is repaid");
      expect(t).not.toMatch(/Kept in the business until this loan is repaid \(subordinated\)/);
    }
  });
  it('holds no figure on paper the page did not already show or the user did not type (none is computed for the document)', () => {
    const sources = sourcesOf(CASE_AL, p);
    expect(figuresIn(text).filter((f) => !sources.includes(f))).toEqual([]);
  });
  it('the PDF and the Word copy: the sensitivity analysis runs on after the statement, and the signature closes the last chapter', async () => {
    const pages = await pdfPages(pdfOf(doc, MADE)), all = pages.join('\n');
    expect(pages[2]).toContain('01 Debt service coverage computation');
    expect(pages[3]).toContain('02 Sensitivity analysis');
    expect(pages.filter((x) => /Authorised signatory/.test(x))).toEqual([pages[pages.length - 1]]);
    expect(pages[3]).toContain('Sales price 5% lower 0.98 0.93 2026-27');
    // The cash check runs on to the page after, under the running head that says so (D-DOC-41).
    expect(pages[3]).toContain('\nPromoters’ loans repaid, year-wise\n');
    expect(pages[4].split('\n')[0]).toBe('DSCR statement · Asha Traders · 2 Sensitivity analysis · Continued');
    expect(pages[4]).toContain('Net cash after debt service −0.41 −0.69 0.60 3.31');
    expect(all).not.toMatch(/redone/);
    const word = (await docxLines(docxOf(doc, MADE))).lines.join('\n');
    expect(word).toContain('2. Sensitivity analysis');
    expect(word).not.toMatch(/redone/);
  });
  it('chapter 1 names the cash check made, and points to chapter 2 for it (DSCR8 C3, D-12 points 6, 25)', () => {
    const line = p.cashLine!;
    expect(line.checked).toBe(true);
    // Cover 0.88 and 0.86 in the hand working above: two years fall short.
    expect(line.short).toBe(true);
    const at = lines.findIndex((l) => l.startsWith(line.text));
    expect(at).toBeGreaterThan(lines.lastIndexOf('1. Debt service coverage computation'));
    expect(at).toBeLessThan(lines.lastIndexOf('2. Sensitivity analysis'));
    expect(lines[at]).toContain(`${line.text} Chapter 2 sets it out year-wise.`);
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
  it('the Excel copy: the Sensitivity sheet after the statement, its figures as numbers and no formula but the checks (D-DOC-40)', async () => {
    const bytes = xlsxOf(doc, MADE), book: Sheet[] = await workbook(bytes);
    expect(book.map((x) => x.sheet)).toEqual(['Cover', 'DSCR at a glance', 'DSCR statement', 'Sensitivity', 'Basis', 'Repayment schedule', 'Documents to submit']);
    expect(rowOf(sheetOf(book, 'Sensitivity'), 'Net cash after debt service')).toEqual(['Net cash after debt service', -40750, -69000, 59500, 330750]);
    expect(await formulaParts(bytes)).toEqual([]);
  });
});

describe('the address and the purpose on the cover (D2); no GSTIN (D-DOC-34)', () => {
  const MORE = { ...A2, doc: { ...FACTS, address: '12 MIDC Road, Bhosari, Pune 411026', purpose: 'A new CNC machine' } };
  const front = (x: Doc) => docText({ ...x, parts: x.parts.slice(0, 1) });
  it('printed on the cover when given; none when not given', async () => {
    const { lines, doc } = build(MORE);
    expect(lines).toContain('Address: 12 MIDC Road, Bhosari, Pune 411026');
    expect(lines).toContain('Purpose: A new CNC machine');
    expect(front(build(A2).doc)).not.toMatch(/Address|Purpose|GSTIN/);
    const page = (await pdfPages(pdfOf(doc, MADE)))[0];
    for (const t of ['PURPOSE', 'A new CNC machine', 'ADDRESS', '12 MIDC Road, Bhosari,', '411026']) expect(page).toContain(t);
  });
  it("what the business does, on the cover before the address (DSCR8d, D-12 point 34)", async () => {
    const WITH = { ...MORE, doc: { ...MORE.doc, activity: '  Makes   auto parts for car makers ' } };
    const { lines, doc } = build(WITH);
    expect(lines).toContain('Business: Makes auto parts for car makers');
    expect(build(MORE).text).not.toMatch(/Business:/);
    // Not printed when the PDF could not print it, and the document lists it as still needed.
    const hindi = build({ ...MORE, doc: { ...MORE.doc, activity: 'ऑटो पार्ट्स' } });
    expect(hindi.text).not.toMatch(/Business:/);
    expect(hindi.text).toContain("The business's work, in English letters");
    const page = (await pdfPages(pdfOf(doc, MADE)))[0];
    expect(page).toContain('Makes auto parts for car makers');
    expect(page.indexOf('BUSINESS')).toBeLessThan(page.indexOf('ADDRESS'));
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
    expect(lines).toContain('Debt service coverage ratio (DSCR), 2026-27 to 2029-30, after 3 past years as per books');
    const past = lines.indexOf('Past years, as per books'), projected = lines.indexOf('Projected years');
    expect(past).toBeGreaterThan(0);
    expect(projected).toBeGreaterThan(past);
    const between = lines.slice(past, projected);
    expect(between).toContain('Rupees | 2023-24 | 2024-25 (finance cost not split) | 2025-26 (not counted) | Total (years counted)');
    expect(between).toContain('Cash available (A) | 11,40,000 | 19,50,000 | 10,50,000 | 30,90,000');
    expect(between).toContain('Debt service (B) | 6,00,000 | 13,00,000 | 1,50,000 | 19,00,000');
    expect(between).toContain('DSCR (A ÷ B) | 1.90 | 1.50 | 7.00 | 1.63');
    expect(between).toContain('From the books, 2023-24 to 2025-26: average 1.63, minimum 1.50 in 2024-25. The other figures are for the projected years, 2026-27 to 2029-30.');
    expect(between).toContain('The accounts do not split the finance cost for 2024-25: all of it is counted as interest on term loans, added back and in the debt service.');
    expect(between).toContain('Not counted: 2025-26 (no term-loan instalment).');
    // The projected statement is case A's, unchanged.
    expect(lines.slice(projected)).toContain('Rupees | 2026-27 | 2027-28 | 2028-29 | 2029-30 | Total');
  });
  it('holds no figure the page did not already show or the user did not type', () => {
    const typed = Object.values(WITH_H.past!.cells).flat().map(tidyAmount);
    const sources = sourcesOf(WITH_H, p, typed); // read once, not once a figure: that timed out on CI (#684)
    expect(figuresIn(text).filter((f) => !sources.includes(f))).toEqual([]);
  });
  it('the same past years in the PDF, the Excel copy (exact figures, no formula but the checks) and the Word copy', async () => {
    const pdf = (await pdfPages(pdfOf(doc, MADE))).join('\n'), word = (await docxLines(docxOf(doc, MADE))).lines.join('\n');
    for (const t of ['Past years, as per books', 'Projected years', 'minimum 1.50 in 2024-25']) {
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
// above): lowest 4,10,250… 5,83,000 ÷ 5,02,000 = 1.16 in 2027-28, below 1.25; average 1.23 without 2029-30 (15,96,750 ÷ 12,97,000), below 1.50: both fall short.
describe('fictional case H then A, benchmarks typed: the glance states the tests and the answers, the chapters the debt it can service, in every file', () => {
  const s: State = { ...WITH_H, target: { average: '1.5', minimum: '1.25' } }, { p, doc, lines } = build(s);
  const said = ['Maximum eligible loan', 'Term loan sought: ₹12,00,000', 'Cash available is stated before the increase in working capital and replacement capital expenditure.'];
  it('in the text: the tests on the glance, the limit in chapter 1, the shortfall in chapter 2', () => {
    const at1 = lines.lastIndexOf('1. Debt service coverage computation'), at2 = lines.lastIndexOf('2. Sensitivity analysis'), at3 = lines.lastIndexOf('3. Basis of computation and assumptions');
    const within = (l: string, from: number, to: number) => { const at = lines.indexOf(l, from); expect(at, l).toBeGreaterThan(from); expect(at, l).toBeLessThan(to); };
    for (const l of ['Minimum DSCR (year of lowest DSCR, 2027-28): 1.16 ≥ 1.25 Falls short', 'Average DSCR (without 2029-30; 1.45 over all years): 1.23 ≥ 1.50 Falls short',
      'Average DSCR: 1.23 Benchmark 1.50 without 2029-30; 1.45 over all years', 'Maximum eligible loan: ₹9,76,352 ₹12,00,000 sought']) within(l, 0, at1);
    for (const l of [...said, 'On projected cash flows: ₹9,76,352']) within(l, at1, at2);
    for (const l of [
      // DSCR8 B1, by hand from case A's cash above. Short in 2027-28: 1.25 × 5,02,000 − 5,83,000 = 44,500, PBDIT 44,500 ÷ 0.75 = 59,333,
      // 7.9% of 7,50,000. Tax: 2026-27's profit before tax 1,59,000 needs 16,000 less tax, (39,750 − 16,000) ÷ 1,59,000 = 14.9%,
      // below 2027-28's (1,17,000 − 44,500) ÷ 4,68,000 = 15.5%, so 2026-27 binds.
      'Shortfall in 2027-28: ₹44,500 below the cash required for a DSCR of 1.25', 'Required rise in PBDIT: about ₹59,333 7.9% more, in 2027-28', 'Tax rate must fall to: 14.9% 2026-27 reaches 1.25 first']) within(l, at2, at3);
    // The limit is case A's average without 2029-30, the last part year (D-POL-25), worked by hand in tests/dscr.test.ts:
    // ₹9,76,352, below the lowest year's ₹11,11,295. A second computation: the loan at ₹9,76,352 meets both benchmarks,
    // the average without 2029-30 at the line; ₹10,000 more does not.
    const at = (amount: string) => preview({ ...s, loan: { ...s.loan, amount } }).verdict!.rows!;
    expect(p.one!.amount).toBe(976352);
    expect(at('9,76,352').every((r) => r.ok)).toBe(true);
    expect(at('9,76,352').find((r) => r.id === 'average')?.without?.text).toBe('1.50');
    expect(at('9,86,352').some((r) => !r.ok)).toBe(true);
  });
  it('on the glance of the PDF, in the Word copy, and in the Excel copy as exact figures with no formula but the checks', async () => {
    const pages = await pdfPages(pdfOf(doc, MADE)), word = (await docxLines(docxOf(doc, MADE))).lines;
    for (const t of ['Benchmarks 3 of 3 fall short of the benchmark', '1.16 ≥ 1.25 1.23 ≥ 1.50 ₹12,00,000 ≤ ₹9,76,352']) expect(pages[1]).toContain(t);
    // The largest loan, its two figures as tiles, whole on one page.
    const most = pages.find((x) => x.includes('On projected cash flows Term loan sought\n₹9,76,352 ₹12,00,000'))!;
    for (const t of ['Maximum eligible loan', 'Cash available is stated before the increase in working capital and replacement capital expenditure.']) expect(most).toContain(t);
    for (const t of [...said, 'On projected cash flows | ₹9,76,352']) expect(word).toContain(t);
    expect(word.find((l) => l.startsWith('Minimum DSCR 1.16 ≥ 1.25 Falls short, year of lowest DSCR, 2027-28'))).toBeDefined();
    const bytes = xlsxOf(doc, MADE), book: Sheet[] = await workbook(bytes), glance = sheetOf(book, 'DSCR at a glance');
    expect(await formulaParts(bytes)).toEqual([]);
    expect(rowOf(glance, 'Tested')).toEqual(['Tested', 'Figure', 'Benchmark', 'Answer']);
    const one = rowOf(glance, 'Minimum DSCR, year of lowest DSCR, 2027-28')!;
    expect(one[1]).toBeCloseTo(5_83_000 / 5_02_000, 9);
    expect(one.slice(2)).toEqual([1.25, 'Falls short']);
    expect(rowOf(sheetOf(book, 'DSCR statement'), 'On projected cash flows')?.slice(0, 2)).toEqual(['On projected cash flows', 976352]);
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

describe('Tripadi Enterprises, a moratorium with its interest added: the glance and chapter 2 read the headroom, the break points and the averages (DSCR8 B1, B6, B7)', () => {
  const { p, doc, text, lines } = build(TRIPADI);
  const said = ['Amount repayable: ₹4,61,91,465: ₹4,22,30,000 disbursed and ₹39,61,465 of interest capitalised during the moratorium',
    'Headroom in 2028-29: about ₹7.14 lakh above the cash required for a DSCR of 1.25', 'Profit can fall by: about ₹9.54 lakh 7.9%, in 2028-29',
    'Interest rate can rise by: 2.37 points before a year falls to 1.25', 'Tax rate can rise to: 35.0% 2029-30 reaches 1.25 first', 'Depreciation can fall to: nil 2028-29 still 1.31',
    'Average DSCR (without 2036-37; 1.88 over all years): 1.75 ≥ 1.50', 'Average DSCR: 1.75 Benchmark 1.50 without 2036-37; 1.88 over all years']; // 1.745629, the hand script's `last` below
  it('in the text, before the basis, each figure the hand script\'s', () => {
    const basis = lines.lastIndexOf('3. Basis of computation and assumptions');
    for (const l of said) {
      expect(lines.indexOf(l), l).toBeGreaterThan(0);
      expect(lines.indexOf(l), l).toBeLessThan(basis);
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
    // The first part year counts (Q4, D-POL-30): beside it stands only the full years' average, 1.680325 (without both part years), never one without the first alone.
    expect(p.stack!.full!.n).toBeCloseTo(1.680325, 5);
    expect(r.averages.map((a) => a.id)).toEqual(['all', 'last']);
  });
  it('chapter 2 carries the rate stress and the DSCR over all borrowings', () => {
    for (const l of ['Rate 1 point higher | 1.68 | 1.30 | 2029-30', 'Rate 2 points higher | 1.61 | 1.27 | 2029-30', 'DSCR on all borrowings, including working capital | 1.60 | 1.30 | 2029-30']) expect(lines).toContain(l);
    const sens = rowsOf(doc, 'Sensitivity'), fig = (label: string) => sens.find((r) => r.cells[0].text === label)!.cells.slice(1, 3).map((c) => c.figure?.value);
    const near = (got: (number | undefined)[], want: number[]) => want.forEach((w, i) => expect(got[i]).toBeCloseTo(w, 5));
    near(fig('Rate 1 point higher'), [1.675442, 1.298142]);
    near(fig('Rate 2 points higher'), [1.609497, 1.266238]);
    near(fig('DSCR on all borrowings, including working capital'), [1.601905, 1.295102]);
  });
  // DSCR8 B4 and DSCR8e (D-12) printed what the statement takes as given; D-DOC-36 (Rahul, 14-12-2026) keeps it on the page.
  it('chapter 3 holds the figures entered and, for the Excel copy, the five schedules; the moratorium\'s terms, the tax rule and what is taken as given stay on the page (D-DOC-36)', () => {
    expect(lines).toContain('Audited years: None furnished; every year is projected.');
    expect(lines).toContain('Profit before interest, depreciation and tax: ₹1,00,00,000 in 2026-27, then growing 10% a year: the sales growth given, with the margin as in 2026-27');
    for (const t of ['Taken as given', 'Interest during the moratorium: Charged at each month’s end', 'Interest added, for tax: ', 'Interest on working capital: A cost before', 'The tax rate: The rate entered',
      'Accounting framework: ', 'Who the borrower is: ', 'The working-capital limit: ', 'Depreciation: The borrower’s own figure'])
      expect(lines.some((l) => l.startsWith(t)), t).toBe(false);
    const at = lines.indexOf('Schedules of a full appraisal');
    expect(at).toBeGreaterThan(lines.indexOf('3. Basis of computation and assumptions', lines.indexOf('3. Basis of computation and assumptions') + 1));
    expect(lines.slice(at + 1, at + 7)).toEqual(['Schedule | Reference',
      'Operating projections: sales, each cost and the PBDIT they give | The project report; here the PBDIT is the borrower’s own figure',
      'Financial statements: profit and loss account and balance sheet | The project report, and the CMA’s operating statement and balance sheet',
      'Working capital and cash flow | The CMA’s working-capital forms, and the project report’s cash flow',
      'Debt schedules | Chapter 4 of this statement, month by month', 'DSCR | Chapter 1 of this statement']);
    expect(lines[at + 7]).toBe('4. Term loan repayment schedule');
  });
  it('a borrower entered or none, working capital or none: chapter 3 says nothing taken as given either way (D-DOC-36)', () => {
    for (const x of [withBorrower(TRIPADI, 'company'), { ...TRIPADI, modes: { ...TRIPADI.modes, interestOther: 'none' as const } }]) {
      const l = build(x).lines;
      expect(l.some((t) => /^(Who the borrower is|The working-capital limit): /.test(t))).toBe(false);
    }
    const flat = build({ ...TRIPADI, modes: { ...TRIPADI.modes, depreciation: 'none' } }).lines;
    expect(flat.some((l) => l.startsWith('Depreciation can fall to'))).toBe(false);
  });
  it('no running loan, said by the user: "term loans", and cash credit set apart (DSCR8 B3, D-12 points 21, 24)', () => {
    const said = build({ ...TRIPADI, asked: [...(TRIPADI.asked ?? []), 'otherLoans'] }).lines;
    expect(said).toContain('Existing term loans: Nil. No vehicle, equipment, unsecured or related-party loan is repayable in instalments. Interest on working capital (cash credit, overdraft) is shown separately.');
    const none = build({ ...TRIPADI, asked: [...(TRIPADI.asked ?? []), 'otherLoans'], modes: { ...TRIPADI.modes, interestOther: 'none' } }).lines;
    expect(none).toContain('Existing term loans: Nil. No vehicle, equipment, unsecured or related-party loan is repayable in instalments. No working-capital limit (cash credit, overdraft) is furnished.');
  });
  it('chapter 1 says no cash check of working capital and capex is made (DSCR8 C3)', () => {
    expect(p.cashLine).toEqual({ text: 'Cash available is counted before stock and debtors grow and machinery is replaced: no cash check is made of them.', checked: false });
    const at = lines.findIndex((l) => l.startsWith('Cash available is stated before the increase in working capital and replacement capital expenditure.'));
    expect(at).toBeGreaterThan(lines.lastIndexOf('1. Debt service coverage computation'));
    expect(at).toBeLessThan(lines.lastIndexOf('2. Sensitivity analysis'));
  });
  it('under the answer on the page: no check made, the reason in a phone’s line and the way to make it (DSCR8 C3)', () => {
    expect(readingOf({ s: TRIPADI, mine: [] }, p).hero?.cash).toEqual({ text: W.cashLine.pageOpen, checked: false });
  });
  it('chapter 4 shows the moratorium: its months marked, and the added interest by year, figures from the hand script (DSCR8 B5)', () => {
    const at = lines.indexOf('Interest capitalised during the moratorium');
    expect(at).toBeGreaterThan(0);
    expect(lines.slice(at + 1, at + 6)).toEqual([
      'Dec 2026 to Nov 2027: the interest of each month is capitalised and none is serviced. The instalments repay it first, earliest first; it is allowed as a deduction only on repayment.',
      'Year | Capitalised in the year | Repaid in the year | Outstanding at year end',
      '2026-27 | 12,81,224 | 0 | 12,81,224', '2027-28 | 26,80,241 | 11,29,147 | 28,32,318', '2028-29 | 0 | 28,32,318 | 0']);
    const holiday = underHoliday(lines);
    expect(holiday).toHaveLength(12);
    expect(holiday[0].startsWith('Dec 2026 |  | 4,22,30,000')).toBe(true);
    expect(holiday[11].startsWith('Nov 2027 |  | ')).toBe(true);
    expect(holiday[11].endsWith('| 4,61,91,465')).toBe(true);
  });
  it('holds no figure on paper the page did not already show or the user did not type', () => {
    const sources = sourcesOf(TRIPADI, p, ['2026-27']); // read once, not once a figure: that timed out on CI (#684)
    expect(figuresIn(text).filter((f) => !sources.includes(f))).toEqual([]);
  });
  it('the PDF holds the amount repayable on the glance and the break points with the stresses, and the Word and Excel copies say the same', async () => {
    const pages = await pdfPages(pdfOf(doc, MADE)), at = pages.findIndex((x, i) => i > 1 && x.includes('\n02 Sensitivity analysis'));
    expect(pages[1]).toContain('Amount repayable ₹4,61,91,465: ₹4,22,30,000 disbursed and ₹39,61,465 of interest capitalised during the\nmoratorium');
    for (const t of [
      // Four tiles to a row (PAPER3), the fifth under them; a rounded figure's "about" over it (UXR2b).
      'Headroom in 2028-29 Profit can fall by Interest rate can rise by Tax rate can rise to', 'about about', '₹7.14 lakh ₹9.54 lakh 2.37 points 35.0%',
      'Depreciation can fall to\nnil\n2028-29 still 1.31']) expect(pages[at]).toContain(t);
    expect(pages[0]).toContain('CONTENTS');
    expect(pages[at]).toContain('Rate 1 point higher 1.68 1.30 2029-30');
    const word = (await docxLines(docxOf(doc, MADE))).lines.join('\n');
    for (const t of ['about ₹7.14 lakh', 'about ₹9.54 lakh', '2.37 points', '35.0%', 'Depreciation can fall to', '2028-29 still 1.31', 'Rate 2 points higher | 1.61 | 1.27 | 2029-30']) expect(word).toContain(t);
    const bytes = xlsxOf(doc, MADE), book: Sheet[] = await workbook(bytes);
    expect(await formulaParts(bytes)).toEqual([]);
    const rate = rowOf(sheetOf(book, 'Sensitivity'), 'Rate 1 point higher')!;
    expect(rate[1]).toBeCloseTo(1.675442, 5);
    expect(JSON.stringify(sheetOf(book, 'Sensitivity'))).toContain('Headroom in 2028-29');
  });
});

// Review of #327: chapter 4 marks only the holiday asked, never every month before the first instalment; a holiday paid
// in one sum is never told as interest added to the loan. Figures by hand from Tripadi's terms (above), at 9% a year,
// 0.75% a month: the loan after a holiday whose interest is added, 4,61,91,465 (the hand script's), so a month's
// interest on it 4,61,91,465 × 0.75% = 3,46,436; on the loan as drawn, 4,22,30,000 × 0.75% = 3,16,725, twelve of them
// 38,00,700.
describe('Tripadi repaid by the quarter: the moratorium is the 12 months asked, not the months before the first instalment', () => {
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
    expect(lines).toContain('Dec 2026 to Nov 2027: the interest of each month is capitalised and none is serviced. The instalments repay it first, earliest first; it is allowed as a deduction only on repayment.');
  });
  it('interest paid as it falls: the same 12 months marked, the two after them paying their interest', () => {
    const { lines } = quarterly('paid'), holiday = underHoliday(lines);
    expect(holiday).toHaveLength(12);
    expect(holiday[11].startsWith('Nov 2027 |  | ')).toBe(true);
    for (const m of ['Dec 2027', 'Jan 2028']) expect(lines).toContain(`${m} |  | 4,22,30,000 | 3,16,725 | 0 | 3,16,725 | 4,22,30,000`);
    expect(lines).not.toContain('Interest added during the moratorium');
  });
});

describe('Tripadi with the moratorium\'s interest paid in one sum at its end: never told as added to the loan', () => {
  const { p, lines } = build({ ...TRIPADI, loan: { ...TRIPADI.loan, holidayInterest: 'lump' } });
  it('chapter 4 has no table of interest added; the loan stays as drawn and Nov 2027 pays the whole 38,00,700', () => {
    expect(p.added?.lump).toBe(true);
    expect(lines).not.toContain('Interest added during the moratorium');
    // CAST3: the interest owed has its own table, so each balance casts as printed; 4 and 8 months × 3,16,725 owed by
    // year, the 12 paid in one sum in Nov 2027 (2027-28), nothing owed after.
    const at = lines.indexOf('Interest accrued during the moratorium');
    expect(at).toBeGreaterThan(0);
    expect(lines.slice(at + 1, at + 5)).toEqual([
      'Dec 2026 to Nov 2027: the interest of each month accrues and bears no interest. It is paid in a lump sum in the last month of the moratorium and is allowed as a deduction in that year.',
      'Year | Accrued in the year | Paid in a lump sum | Outstanding at year end',
      '2026-27 | 12,66,900 | 0 | 12,66,900', '2027-28 | 25,33,800 | 38,00,700 | 0']);
    expect(lines).toContain('In whole rupees. Each closing balance is the previous year’s, plus the moratorium interest accrued in the year (the table below), less the principal shown; ratios are computed on the exact figures.');
    expect(lines.filter((l) => /added to the loan|capitalised/.test(l))).toEqual([]);
    // Its own words: owed in the holiday, a cost then (4 and 8 months × 3,16,725 = 12,66,900 and 25,33,800), deducted
    // for tax when the one sum is paid in Nov 2027 (12 × 3,16,725 = 38,00,700).
    expect(lines.find((l) => l.startsWith('Add: moratorium interest accrued, paid in a lump sum at its end, not yet allowed as a deduction | 12,66,900 | 25,33,800 |'))).toBeDefined();
    expect(lines.find((l) => l.startsWith('Less: moratorium interest paid in the year, allowed as a deduction then | 0 | 38,00,700 |'))).toBeDefined();
    expect(lines.find((l) => l.startsWith('Add: moratorium interest accrued, not yet paid | 12,66,900 | 25,33,800 |'))).toBeDefined();
    expect(lines.some((l) => l.startsWith('Cash available (A) = ') && l.includes('moratorium interest accrued, not yet paid'))).toBe(true);
    expect(p.schedule?.lump).toBe(true);
    const nov = lines.find((l) => l.startsWith('Nov 2027 |  | '))!;
    expect(nov.endsWith('| 3,16,725 | 38,00,700 | 38,00,700 | 4,22,30,000')).toBe(true);
    expect(underHoliday(lines)).toHaveLength(12);
  });
  it('page 1 and the page give no sum to repay with interest added; chapter 1 says the one sum', () => {
    expect(p.reach && typeof p.reach !== 'string' ? p.reach.loan : undefined).toBeUndefined();
    expect(lines.filter((l) => l.startsWith('Amount repayable'))).toEqual([]);
    expect(lines.some((l) => l.includes('12 months, interest paid in a lump sum at its end'))).toBe(true);
  });
});
