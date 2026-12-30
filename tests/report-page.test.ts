/**
 * The project report page's model (site/src/report/model.ts) and its document (document.ts), on fictional case R typed
 * as text (worked by hand in tests/report.test.ts). The files are read back by readers written by others.
 */
import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import DATA from '../engine/data/report.json';
// The stated assumptions printed whole (DSCR8d) quote the law's own limits from the shared defaults (taxedAsBooked).
import DEFAULTS from '../engine/data/defaults.json';
import { docText } from '../site/src/doc/doc';
import { docxOf } from '../site/src/doc/docx';
import { pdfOf } from '../site/src/doc/pdf';
import { xlsxOf } from '../site/src/doc/xlsx';
import { allNeeds, docStatus, fileName, readAll, reportDoc, treeInput } from '../site/src/report/document';
import { composeReport } from '../engine/report-compose';
import { AS_TYPED, trialOf, EMPTY, PENDING, applyPlan, applySolution, applyWay, answerPending, heldOf, checkKey, checkOf, assumptionsOf, boardOf, changedOf, holidayAssumed, inputOf, lineNeed, lineWord, periodLine, planOf, preview, repaymentView, solvedOf, statusText, undoPlan, viableOf, withMode, withTenure, workView, type ReportState } from '../site/src/report/model';
import { compareRepayments } from '../engine/repayment';
import { inr } from '../engine/util';
import { LOSS_LINES } from '../engine/tax';
import { makePlan, withLevers } from '../engine/plan';
import { REPORT_HOME } from '../site/src/report/home-case';
import { answerRows } from '../site/src/report/answers';
import { boxOf } from '../site/src/report/Report';
import { F } from './fix.test';
import SAMPLE from './fixtures/solve-part-year.json';
import { projectReport, type Report, type ReportInput } from '../engine/report';
import { diagnose } from '../engine/ratios';
import { benchmarkFields, levelsOf, withBenchmark } from '../site/src/board-model';
import { sameValue } from '../site/src/amount';
import { SITE_NAME } from '../site/src/site';
import { lakhFigures, shortFigures } from './chart-sources';
import { SOLD_BY, soldBy } from '../engine/sold-by';
import { docxLines, formulaParts, pdfPages, workbook } from '../scripts/read-doc.mjs';

const TODAY = '2026-10-02', MADE = new Date('2026-10-02T10:00:00Z');
const R0: ReportState = {
  ...EMPTY, borrower: 'firm',
  cost: { ...EMPTY.cost, building: '10 L', machinery: '20 L', furniture: '2 L', preliminary: '1 L' },
  loan: { amount: '25 L', ratePct: '10', disbursed: '2026-04', moratoriumMonths: '0', instalments: '60', repayment: 'monthly' },
  salesBy: 'typed', monthsToStart: '0', sales: '1.2 Cr', salesGrowth: '10', variablePct: '65', fixed: '18 L', fixedGrowth: '5', wcLimit: '5 L', wcRate: '11',
  doc: { name: 'Asha Packaging', activity: 'Manufacture of corrugated boxes', address: 'Plot 4, Example MIDC, Pune', lender: '', preparedBy: '' },
};
// The owners have read and confirmed every chapter (WRITE1).
const R = readAll(R0, preview(R0));
// Case P by products (tests/report.test.ts) as typed: two lines, three months to the first sales, PMEGP.
const P: ReportState = {
  ...EMPTY, borrower: 'firm', scheme: 'pmegp', category: 'general', area: 'rural', activity: 'manufacturing', pmegpConfirmed: true,
  cost: { ...EMPTY.cost, land: '2 L', building: '6 L', machinery: '20 L', preliminary: '50,000' },
  loan: { amount: '24 L', ratePct: '10', disbursed: 'Oct 2026', moratoriumMonths: '6', instalments: '48', repayment: 'monthly' },
  products: [{ name: 'Roasted chana', units: '2,500', price: '200' }, { name: 'Roasted peanuts', units: '1,500', price: '200' }], monthsToStart: '3', variablePct: '70', fixed: '12 L', fixedGrowth: '5', wcLimit: '3 L', wcRate: '11',
  doc: { name: 'Meera Foods', activity: 'Roasted snacks', address: 'Example village, Nashik', lender: '', preparedBy: '' },
};
const row = (p: ReturnType<typeof preview>, table: string, label: string) => p.view!.tables.find((t) => t.id === table)!.rows.find((r) => r.label === label);

describe('the project report page', () => {
  it('asks who the borrower is first, then each missing fact; the days are assumed and listed', () => {
    const p = preview(EMPTY);
    expect(p.needs[0]).toBe('Type of borrower: sets the tax rate');
    expect(p.needs).not.toContain('Days of stock, 0 to 365');
    expect(EMPTY.days).toEqual({ stock: '30', debtors: '30', creditors: '30' });
    // SIM1p (D-POL-47): the interest before the first sale in the assets' cost (`beforeSales`, before the tax), and the
    // books' and the tax's depreciation each their own (`booksAndTax`, after it), stated on every report.
    expect(DATA.assumptions.map((a) => a.id)).toEqual(['goingRate', 'simpleCost', 'simpleFunds', 'simpleDrawn', 'simpleRepaid', 'simpleMoratorium', 'simpleFixedGrowth', 'simpleWcRate', 'holidayInterest', 'days', 'wcUsed', 'runningOutside', 'drawings', 'drawingsFlat', 'beforeSales', 'tax', 'booksAndTax', 'subsidyTax', 'pmegpTax', 'pmfmeTax', 'lossesBefore', 'utilisation', 'price',
      'guaranteeFee', 'guaranteeFirst', 'cgtmseOther', 'cgtmseRate', 'cgtmseWc', 'cgtmseHybrid', 'cgtmsePmegp', 'cgtmsePmfme']);
    // TAX1: the tax law's set-off of a loss (defaults.json `losses`, the DSCR's words) follows the tax; an expansion adds none carried in.
    // LAW1 (T6, T13): the profit the tax sees (defaults.json `taxedAsBooked`) follows them. 9 before SIM1p's two; an empty rate box adds the suggested rate (PR-09, D-POL-89).
    expect(assumptionsOf(EMPTY).length).toBe(12);
    expect(assumptionsOf({ ...EMPTY, loan: { ...EMPTY.loan, ratePct: '10' } }).map((a) => a.id)).not.toContain('goingRate');
    expect(assumptionsOf({ ...EMPTY, salesBy: 'typed' }).map((a) => a.id)).toEqual(['goingRate', 'holidayInterest', 'days', 'wcUsed', 'drawings', 'beforeSales', 'tax', 'losses', 'taxedAsBooked', 'booksAndTax']);
    expect(assumptionsOf({ ...EMPTY, salesBy: 'expansion' }).map((a) => a.id)).toContain('lossesBefore');
    expect(assumptionsOf(EMPTY).map((a) => a.id)).not.toContain('lossesBefore');
    // CONV1 (s. 39(1)(d)): a subsidy comes off the assets' cost for the tax, said only while there is one; PMEGP's in its own words.
    const ids = (x: ReportState) => assumptionsOf(x).map((a) => a.id).filter((id) => id === 'subsidyTax' || id === 'pmegpTax');
    expect(ids(EMPTY)).toEqual([]);
    expect(ids({ ...EMPTY, scheme: 'other', otherScheme: 'custom', subsidy: '5 L' })).toEqual(['subsidyTax']);
    // PR-04: with no scheme there is no subsidy, so nothing of one is said or counted.
    expect(ids({ ...EMPTY, subsidy: '5 L' })).toEqual([]);
    expect(ids(P)).toEqual(['pmegpTax']);
  });
  it('case R as typed: the hand-worked first year in every table', () => {
    const p = preview(R);
    expect(p.needs).toEqual([]);
    expect(p.view!.key.slice(0, 3).map((k) => k.value)).toEqual(['₹37,86,301', p.view!.key[1].value, p.view!.key[2].value]);
    // Then the project's and the promoters' returns (NPV1), worked and checked in tests/worth.test.ts.
    expect(p.view!.key.slice(3).map((k) => k.label)).toEqual(['The project’s return (IRR)', 'The promoters’ return (IRR)']);
    expect(row(p, 'pl', 'Profit after tax')?.values[0]).toBe('11,54,407');
    expect(row(p, 'bs', 'Total liabilities')?.values[0]).toBe('55,81,804');
    expect(row(p, 'bs', 'Total assets')?.values[0]).toBe('55,81,804');
    expect(row(p, 'cf', 'Cash at the end of the year')?.values[0]).toBe('10,94,407');
    expect(row(p, 'dscr', 'DSCR (A ÷ B)')?.values[0]).toBe('2.51');
    expect(row(p, 'bep', 'Break-even, as a share of sales')?.values[0]).toBe('60.05%');
    expect(row(p, 'ratios', 'Current ratio')?.values[0]).toBe('1.66'); // CONV2: the next year's principal in (tests/report.test.ts), 2.39 before
    expect(row(p, 'wc', 'Bank finance, 75% of the working-capital requirement')?.values[0]).toBe('7,39,726'); // PR-01: 75% × debtors of 30 days, 1,20,00,000 × 30 ÷ 365 = 9,86,301.37 (stock and creditors alike, 6,41,095.89); 5,79,452 by the second method
    expect(row(p, 'finance', 'Promoters’ contribution (33.97%)')?.values).toEqual(['12,86,301']);
  });
  it('case P as typed: the drivers, three months of sales and the PMEGP margin money', () => {
    const p = preview(P);
    expect([p.needs, p.flags, p.short]).toEqual([[], [DATA.schemes.pmegp.notice], undefined]);
    expect(p.view!.key.find((k) => k.label === 'PMEGP margin money')?.value).toBe('₹7,80,856');
    expect([row(p, 'sales', 'Pieces sold')?.values[0], row(p, 'sales', 'Total sales')?.values.slice(0, 2)]).toEqual(['4,500', ['14,40,000', '67,20,000']]);
    expect(row(p, 'pl', 'Months of sales')?.values).toEqual(['3', '12', '12', '12', '12']);
    expect(row(p, 'pl', 'Use of the capacity')?.values).toEqual(['60%', '70%', '80%', '80%', '80%']);
    expect(row(p, 'cf', 'Cash at the end of the year')?.values[0]).toBe('83,272'); // cast (row CAST): 83,271.x rounded alone
  });
  it('PMEGP asks its three facts; cash running out names its first year and the amount, and keeps the document provisional', () => {
    expect(preview({ ...P, category: undefined, area: undefined, activity: undefined }).needs.length).toBe(3);
    const t = { ...P, fixed: '25 L' }, q = preview(t);
    // The first year under nil read off the cash row: the first value with a minus (D-UX-247). Each year is ₹40,479
    // above the figures before D-UX-350: the interest before the first sales, now in the project's cost, comes from the promoters.
    // CONV3: from 2027-28 the 3 L limit grows with the sales it funds, × 70 ÷ 60 then × 80 ÷ 60, borrowed in the cash flow,
    // its interest at 11% more (no tax: a loss each year). By hand from the figures with the limit flat: 2027-28 gains
    // 50,000 − 5,500 = 44,500 (−15,10,780 + 44,500); 2028-29 1,00,000 − 16,500 = 83,500; then 72,500 and 61,500.
    expect(row(q, 'cf', 'Cash at the end of the year')?.values).toEqual(['-2,41,728', '-14,66,280', '-24,99,103', '-36,00,356', '-48,05,833']);
    expect([-1510780 + 50000 - 5500, -2582603 + 100000 - 16500, -3672856 + 100000 - 27500, -4867333 + 100000 - 38500]).toEqual([-1466280, -2499103, -3600356, -4805833]); // cast (row CAST): each a rupee from rounded alone at most
    // The shortfall said in words is the cash row's lowest printed figure, so the two never differ by a rupee.
    expect(q.short).toBe('Cash runs out in 2026-27: ₹48,05,833 short at its lowest, in 2030-31. The promoters would need that much more, or the costs or loans be changed, to keep it at nil or above.');
    expect(q.runsOut).toBe('2026-27');
    // A result, not a question (OR11's O1): out of the count, into the verdict; the file stays provisional (D-UX-49).
    expect(statusText(q)).toBe('All questions answered');
    expect(allNeeds(t, q)).toContain(q.short);
  });
});

// The download is the report factory's paper (PAPER2a): the tree (engine/report-compose.ts) printed by paper.ts.
describe('the project report to download', () => {
  const p = preview(R), doc = reportDoc(R, p, TODAY)!, text = docText(doc), lines = text.split('\n');
  it('the cover, the contents, Project at a glance and the financial summary, the chapters and Annexures A to G, in the tree’s order', () => {
    // Rahul, 22-12-2026 (§1, over D-UX-437): the kind of report, the name and what the business does (REV43b), three key
    // figures, then the particulars along the foot. Case R says neither its kind nor its scheme's activity: no kind printed.
    expect(lines.slice(3, 6)).toEqual(['Detailed project report', 'Asha Packaging', 'Manufacture of corrugated boxes']);
    expect(lines.slice(6, 15)).toEqual(['Project outlay', '₹37,86,301', 'Total outlay', 'Term loan', '₹25,00,000', '10% p.a.', 'Promoter contribution', '₹12,86,301', '33.97% margin']);
    // D-DOC-41 (Rahul, 22-12-2026): the contents stand on the cover itself, quietly over the particulars along its foot.
    // The financial summary joins the glance's page, so the cover does not list it; chapter 4 holds only what page 2 does
    // not (the basis of the cost and the facilities asked for); the schedule is the last of the statements.
    // UX-46.4: what it makes, who buys and what could go wrong have nothing from case R's answers, so they are not printed
    // and the rest are numbered without a gap.
    const listed = [
      'Project at a glance', '1. Promoter and enterprise',
      '2. Implementation programme', '3. Basis of cost and proposed credit facilities', '4. Projected operating performance',
      '5. Debt service coverage and financial ratios', '6. Sensitivity analysis', '7. Basis of financial projections', '8. Documents to submit with this application', '9. Statutory approvals and declaration',
      ...['A · Projected statement of profit and loss', 'B · Projected balance sheet', 'C · Projected cash flow statement', 'D · Debt service coverage computation',
        'E · Projected financial ratios and basis of computation', 'F · Working-capital assessment', 'G · Term loan repayment schedule'].map((x) => `Annexure ${x}`),
    ];
    const foot = 17 + listed.length;
    expect(lines.slice(15, foot)).toEqual(['Prepared by the partners.', 'Contents', ...listed]);
    expect(lines.slice(foot, foot + 3)).toEqual(['Projection period: 2026-27 to 2030-31', expect.stringMatching(/^Report reference: No\. FS-2026-[A-HJ-NP-Z2-9]{6}, version 1$/), 'Date: 2 October 2026']);
    // The Excel copy keeps the note and the contents as rows of its own, the financial summary's sheet among them.
    expect(lines.slice(foot + 3, foot + 7)).toEqual(['Prepared by the partners.', 'Contents', 'Project at a glance', 'Financial summary']);
    expect(doc.footer).toBe('Prepared using Arthaganit · 02-10-2026');
    expect(doc.parts.map((x) => x.name).slice(0, 4)).toEqual(['Cover', 'Project at a glance', 'Financial summary', '1 Promoter and enterprise']);
    expect(doc.parts.map((x) => x.name).slice(-3)).toEqual(['Annexure F', 'Annexure G', 'Ratio Workings']);
    expect(doc.parts.at(-1)!.sheetOnly).toBe(true); // the Excel copy's alone (D-DOC-40)
    expect(text).not.toMatch(/this page|click/i);
    expect(docStatus(R, p)).toBe('All questions answered');
    expect(fileName(R, p, 'pdf')).toBe('Project report - Asha Packaging.pdf');
  });
  // REV46 (UX-46): we write the write-up, so no list of what is still to be written; page 1 is the case, page 2 the findings.
  it('the page complete: no Provisional mark; At a glance the case as asked, then the findings, nothing still to write', () => {
    expect(doc.mark).toBeUndefined();
    const at = (name: string) => docText({ ...doc, parts: doc.parts.filter((x) => x.name === name) }).split('\n');
    const glance = at('Project at a glance'), findings = at('Financial summary');
    expect(glance).toContain('Project particulars');
    // The cost over the means of finance, one table of two columns (four split in the PDF's width).
    expect(glance.some((l) => l.startsWith('Particulars | Amount'))).toBe(true);
    expect(glance.filter((l) => /^(Cost of project|Means of finance) \| $/.test(l))).toHaveLength(2);
    // The verdict in words, from the tree's summary; the assumptions are Chapter 11's, not repeated here.
    expect(findings).toContain('Key observations');
    expect(findings).not.toContain('What is assumed');
    for (const l of [...glance, ...findings]) expect(l).not.toMatch(/\{|\}|\.text|summary\.|Still to be written/);
  });
  it('the bank’s working: A and B above the DSCR that divides them, in Annexure D', () => {
    const a4 = lines.lastIndexOf('Annexure D · Debt service coverage computation'), at = lines.findIndex((l, i) => i > a4 && l.startsWith('DSCR (A ÷ B) | '));
    expect(a4).toBeGreaterThan(0);
    const a = lines.findIndex((l, i) => i > a4 && l.startsWith('Cash available (A) | ')), b = lines.findIndex((l, i) => i > a4 && l.startsWith('Debt service (B) | '));
    expect(a4 < a && a < b && b < at).toBe(true);
    expect(lines[a]).toMatch(/^Cash available \(A\) \| 18,21,490 /);
    expect(lines[b]).toMatch(/^Debt service \(B\) \| 7,27,083 /);
    const num = (l: string) => Number(l.split(' | ')[1].replace(/,/g, ''));
    expect((num(lines[a]) / num(lines[b])).toFixed(2)).toBe(lines[at].split(' | ')[1]);
  });
  it('carries no jargon beyond the tables\' own names', () => {
    expect(text).not.toMatch(/Tandon|Nayak|MPBF/i);
  });
  it('holds no figure the tree, the page or the user did not give (rule 12)', () => {
    const tree = JSON.stringify(composeReport(treeInput(R, p, TODAY)));
    // A chart's amounts in lakh or crore count only as the amount drawn, written short (UX-43.10, `shortFigures`).
    const sources = [JSON.stringify(p), JSON.stringify(R), JSON.stringify(answerRows(R)), JSON.stringify(DATA), JSON.stringify(DEFAULTS), tree, '02-10-2026', SITE_NAME, ...shortFigures(doc), ...lakhFigures(doc)].join('\n');
    // Section and table numbers (1., A.4, Chapter 6) are the document's own, not figures; nor is a version's fingerprint
    // (310B-595A-1AF8), whatever digits it starts with.
    const figures = text.replace(/^(?:\d+\.)+\d* |^\d+ (?=[A-Z])|section \d+|Chapter \d+|^A\.\d+ |\b[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}\b/gm, '').match(/\d+(?:,\d+)*(?:\.\d+)?/g) ?? [];
    expect(figures.length).toBeGreaterThan(300);
    expect(figures.filter((f) => !sources.includes(f))).toEqual([]);
  });
  it('the PDF, the Excel copy and the Word copy read back the same', async () => {
    const pages = await pdfPages(pdfOf(doc, MADE));
    expect(pages[0]).toContain('Asha Packaging');
    // D-DOC-41: the contents on the cover in two columns, chapters beside annexures (pdf.js reads across the two), each with its page.
    expect(pages[0]).toMatch(/\nCONTENTS ANNEXURES\n/);
    expect(pages[0]).toMatch(/\n01 Promoter and enterprise \d+ B Projected balance sheet \d+\n/);
    // The annual statements in lakh on paper: 55,81,804 ÷ 1,00,000 = 55.82; the exact rupees in the Excel copy.
    expect(pages.join('\n')).toContain('Total assets 55.82');
    expect(pages.join('\n')).not.toContain('Total assets 55,81,804');
    // CONV3: the 5 L limit grows with sales 10% a year, each later year's cash lower by 0.688 × 55,000 × (1.1^k − 1), 0.0056,
    // 0.0127, 0.0217 and 0.0333 of its DSCR, the average 41,817 ÷ 31,35,416.67 = 0.0133 (2.98 3.57 4.31 5.27 3.62 before).
    expect(pages.join('\n')).toContain('DSCR (A ÷ B) 2.51 2.97 3.55 4.29 5.23 3.60');
    const bytes = xlsxOf(doc, MADE), book = await workbook(bytes);
    expect(await formulaParts(bytes)).toEqual([]); // the engine's figures as numbers, never a formula (D-DOC-21)
    expect(book.map((x) => x.sheet)).toEqual(doc.parts.map((x) => x.name));
    const pat = book.find((x) => x.sheet === 'Annexure A')!.data.find((r) => r[0] === 'Profit after tax')?.filter((c) => c !== null);
    expect(pat?.[1]).toBe(1154407); // the figure as printed, cast to the rupee (row CAST): the engine's 11,54,406.67
    const { lines: word, messages } = await docxLines(docxOf(doc, MADE));
    expect(messages).toEqual([]);
    expect(word.some((l) => l.startsWith('Total assets | 55.82'))).toBe(true);
    expect(book.find((x) => x.sheet === 'Annexure B')!.data.find((r) => r[0] === 'Total assets')?.filter((c) => c !== null)[1]).toBe(5581804);
  });
  it('provisional while the business\'s address is missing, and said on the cover and every page after', async () => {
    const s = { ...R, doc: { ...R.doc, address: '' } }, d = reportDoc(s, preview(s), TODAY)!;
    expect(docStatus(s, preview(s))).toBe('1 detail for the cover page');
    const pages = await pdfPages(pdfOf(d, MADE));
    expect(pages[0]).toContain('Provisional: 1 particular awaited');
    for (const page of pages.slice(1)) expect(page.split('\n')[0]).toMatch(/^Asha Packaging · Project report( · [^\n]+)? Provisional$/); // the chapter after the title (PDF-REDESIGN §2)
  });
  it('an empty page: the draft, Provisional, with what is still needed', async () => {
    const d = reportDoc(EMPTY, preview(EMPTY), TODAY)!;
    expect(d.mark).toBe('Provisional');
    const first = docText({ ...d, parts: [d.parts[0]] });
    expect(first).toMatch(/Provisional: \d+ particulars awaited/);
    expect((await pdfPages(pdfOf(d, MADE)))[0]).toMatch(/Provisional: \d+ particulars awaited/);
  });
});

describe('the PMEGP report to download', () => {
  const p = preview(P), doc = reportDoc(P, p, TODAY)!, text = docText(doc);
  it('names the scheme, the drivers and the rules used, with their source and date', () => {
    expect(text).toContain('Scheme: PMEGP; general category; rural area; manufacturing activity');
    expect(text).toContain('₹200 per piece, roasted chana; ₹200 per piece, roasted peanuts');
    expect(text).toContain('Sales by product');
    expect(text).toContain('3 months from first disbursement to commencement of sales');
    expect(text).toContain('PMEGP: applicable provisions');
    expect(text).toContain('The guideline of 2023.');
    expect(text).not.toContain('verified at its source');
    expect(docStatus(P, p)).toBe('All questions answered');
  });
});

// Case R on Mudra (SCH1): a term loan of 12 lakh and a limit of 3 lakh, 15 lakh in all, so Tarun Plus. CGFMU's fee in
// 2026-27, the year of the first draw (April 2026), worked by hand: 1% of 12,00,000 for 12 months, 12,000, and 1% of the
// 3,00,000 limit from the first sales, 3,000: 15,000. With the promoters' most at 5 lakh: the cost of the project is
// case R's fixed assets and preliminary, 33,00,000, and its margin for working capital, the gap of 9,86,301 (case R's
// 4,86,301 margin with its 5,00,000 limit) less this 3,00,000 limit, 6,86,301: 39,86,301. Less 5,00,000 and Mudra's
// 20,00,000 less the limit, 17,00,000, it leaves 17,86,301 unfunded.
const M: ReportState = { ...R, scheme: 'mudra', tarunRepaid: true, loan: { ...R.loan, amount: '12 L' }, wcLimit: '3 L', collateral: '10 L' };
describe('the Mudra report (SCH1)', () => {
  const p = preview(M), text = docText(reportDoc(M, p, TODAY)!);
  it('names its level, takes no collateral and carries CGFMU\'s fee as a finance cost', () => {
    expect(p.needs).toEqual([]);
    expect(inputOf(M).collateral).toBeUndefined();
    expect(p.view!.key.find((k) => k.label === 'Mudra')?.value).toBe('Tarun Plus');
    expect(p.view!.key.find((k) => k.label === 'Guarantee fee (CGFMU)')?.value).toBe('1% p.a.');
    expect(row(p, 'pl', 'Less: guarantee fee (CGFMU)')?.values[0]).toBe('15,000');
    expect(row(p, 'finance', 'Term loan under Mudra (Tarun Plus), with no collateral')?.values).toEqual(['12,00,000']);
    expect(assumptionsOf(M).map((a) => a.id)).toContain('guaranteeFee');
    expect(text).toContain('Scheme: Mudra; earlier Tarun loan availed and repaid');
    expect(text).toContain('Mudra: applicable provisions');
    expect(text).toContain('Guarantee fee: CGFMU');
  });
  it('says when the promoters\' most and Mudra\'s 20 lakh cannot fund the project, and stops above Tarun unticked', () => {
    expect(planOf({ ...M, promotersMost: '5 L' })?.mudraShort).toContain('On Mudra, ₹17,86,301 of the project is left unfunded.');
    expect(planOf({ ...M, promotersMost: '30 L' })?.mudraShort).toBeUndefined();
    expect(preview({ ...M, tarunRepaid: false }).needs[0]).toMatch(/^Mudra: the loans come to ₹15 lakh, more than ₹10 lakh, Tarun's limit/);
  });
});

// Make it viable (D-UX-50, D-UX-52): case R with sales of 70 lakh misses; the figures are worked by hand in
// tests/viable.test.ts, with the 20 lakh limit's collateral.
describe('changed benchmarks on the page (BEN1)', () => {
  const weak = { ...R, sales: '70 L' };
  it('reads a figure or "5:1", leaves a blank or a wrong one to its default, and resets to untouched', () => {
    expect(levelsOf({ tolTnw: '5:1', dscrLowest: ' 0.8 ', currentRatio: 'abc', facr: '0', interestCover: '' })).toEqual({ tolTnw: 5, dscrLowest: 0.8 });
    expect(withBenchmark(withBenchmark(undefined, 'dscrLowest', '1.1'), 'dscrLowest', ' ')).toBeUndefined();
    const f = benchmarkFields('renewal', { currentRatio: 'x' });
    expect([f.length, f[0].byDefault, f[0].hint, f[0].error, f.find((d) => d.id === 'dscrLowest')?.byDefault]).toEqual([8, '1.00', 'At least this.', 'Type the current ratio as a number above 0, for example 1.25, or Reset for the default.', '1.25']);
    // A box holds its default (OR4): the same figure typed back, however written, is the default.
    expect([sameValue('1.2', '1.20'), sameValue('60,70, 80', '60, 70, 80'), sameValue('', '0'), sameValue('1.3', '1.25')]).toEqual([true, true, false, false]);
  });
  it('a looser benchmark flips the verdict, says its default and warns', () => {
    const p = preview({ ...weak, benchmarks: { dscrLowest: '0.8', currentRatio: '0.9' } });
    expect(p.checks?.filter((c) => c.byDefault).map((c) => `${c.id} ${c.level} ${c.verdict} default ${c.byDefault} ${c.looser}`)).toEqual([
      // CONV2 (D-POL-74): the next year's principal in current liabilities, 0.5948 (tests/viable.test.ts) misses even 0.90.
      'currentRatio 0.90 or more misses default 1.10 true', 'dscrLowest 0.80 or more meets default 1.25 true']);
    expect(p.misses).toBe('Misses 3 of 8 benchmarks: current ratio, average DSCR and interest cover.');
    expect(p.benchmarks).toBe('Your benchmarks for current ratio and lowest DSCR, in place of the defaults. Looser than the default for current ratio and lowest DSCR: a bank may not accept a pass at this level.');
    expect(preview(weak).benchmarks).toBeUndefined();
  });
  it('every ratio, year by year (RATIOS): the page reads the user’s benchmarks, as the check does', () => {
    const own = preview({ ...weak, benchmarks: { dscrLowest: '0.8', currentRatio: '0.9' } }), plain = preview(weak);
    const at = (p: typeof own, id: string) => p.ratios?.find((w) => w.id === id);
    expect([at(plain, 'currentRatio')?.level, at(own, 'currentRatio')?.level, at(own, 'currentRatio')?.byDefault, at(own, 'dscr')?.level]).toEqual([1.1, 0.9, 1.1, 0.8]);
    // Readings agree: each benchmark ratio's verdict is the check's.
    for (const [cid, rid] of [['currentRatio', 'currentRatio'], ['dscrLowest', 'dscr'], ['interestCover', 'interestCover']]) {
      const c = own.checks?.find((k) => k.id === cid);
      expect([rid, at(own, rid)?.verdict]).toEqual([rid, ({ meets: 'meets', misses: 'short' } as Record<string, string>)[c?.verdict ?? '']]);
    }
    expect(own.checks?.find((k) => k.id === 'interestCover')?.verdict).toBe('misses');
  });
});

describe('the bank\'s levels and make it viable, in words', () => {
  const weak = { ...R, sales: '70 L' };
  // By hand (tests/viable.test.ts): the promoters 8,75,342.47 less the year's loss of 72,083.33, 8,03,259.14, less the
  // 80,000 of preliminary expenses left, a tangible net worth of 7,23,259.14; owed 20,00,000 + 5,00,000 + 3,73,972.60.
  // TAX1 (D-POL-28), by hand: 2026-27's loss of 72,083.33 is set off in 2027-28, taxed on 1,89,916.67 less it, 1,17,833.34,
  // at a firm's 31.2%: 36,764.00, 22,490.00 less, so the average was 1.2721 (1.2649 without the set-off). CONV3: the limit
  // grows with sales 10% a year, its interest 55,000 × 1.1^k, the cash lower by 0.688 × (5,500 + 11,550 + 18,205 +
  // 25,525.50) = 41,817 over 31,35,416.67 of debt service: 1.2588 (tests/home-story.test.ts works each year).
  // CONV2 (D-POL-74): current liabilities add the next year's principal, 5,00,000: 13,73,972.60.
  // PR-01 (D-POL-86): the project's cost holds 25% of the working-capital requirement of 5,75,342.47 (debtors of 30 days;
  // stock and creditors are 30 days each of the same costs), 1,43,835.62, where only the part past the limit, 75,342.47,
  // stood before: 68,493.15 more from the promoters, kept as cash. The tangible net worth is 7,23,259.14 + 68,493.15 =
  // 7,91,752.29; the current assets 8,17,231.74 + 68,493.15 = 8,85,724.89, short 15,11,369.86 − 8,85,724.89 = 6,25,644.98.
  // A bar is the figure ÷ its level × 50.
  it('each ratio against its level in its worst year, and what misses', () => {
    const p = preview(weak);
    const more = 0.25 * 575342.47 - (575342.47 - 500000), tnw = 723259.14 + more, assets = 817231.74 + more;
    expect([(2873972.60 / tnw).toFixed(2), (1500000 / tnw).toFixed(2), (assets / 1373972.60).toFixed(2)]).toEqual(['3.63', '1.89', '0.64']);
    expect([(assets / 1373972.60 / 1.1 * 50).toFixed(1), (2873972.60 / tnw / 5 * 50).toFixed(1), (1500000 / tnw / 4 * 50).toFixed(1), Math.ceil(1.1 * 1373972.60 - assets)]).toEqual(['29.3', '36.3', '23.7', 625645]);
    expect(p.checks?.map((c) => `${c.label} | ${c.level} | ${c.verdict} ${c.worst}`)).toEqual([
      'Current ratio | 1.10 or more | misses 0.64 in 2026-27', 'TOL/TNW | 5.00 or less | meets 3.63 in 2026-27',
      'Debt-equity | 4.00 or less | meets 1.89 in 2026-27', 'Average DSCR | 1.50 or more | misses 1.26 over the loan',
      'Lowest DSCR | 1.25 or more | misses 0.82 in 2026-27', 'Interest cover | 1.50 or more | misses 0.74 in 2026-27',
      'Fixed-asset cover | 1.20 or more | meets 1.39 in 2026-27', 'Security cover | 1.20 or more | meets 1.49 in 2026-27 on the project’s own assets',
    ]);
    expect([p.misses, p.collateralNote]).toEqual(['Misses 4 of 8 benchmarks: current ratio, average DSCR, lowest DSCR and interest cover.', undefined]);
    // The bars (the level at the middle) and the rupees short, rounded up from tests/viable.test.ts's hand figures.
    expect(p.checks?.map((c) => [c.id, c.bar.toFixed(1), c.short])).toEqual([
      ['currentRatio', '29.3', 'Short by ₹6,25,645 of current assets (stock, debtors and cash) in 2026-27.'], ['tolTnw', '36.3', undefined], ['debtEquity', '23.7', undefined],
      ['dscrAverage', '42.0', expect.stringMatching(/^Short by ₹[\d,]+ of cash to pay the loan, in total over the loan\.$/)],
      ['dscrLowest', '32.7', 'Short by ₹3,13,855 of cash to pay the loan in 2026-27.'], ['interestCover', '24.8', 'Short by ₹2,13,125 of profit before interest and tax in 2026-27.'],
      ['facr', '57.9', undefined], ['securityCover', '62.2', undefined],
    ]);
  });
  it('the borrower\'s changes first, then the bank\'s, each a card with how far it moves and what it fixes', () => {
    const v = viableOf(weak);
    // Each names what sets it (SIM1p, D-POL-47 point 6): the level that misses one step short of it, in its year. Case R
    // sells from its first month, so it has no interest before sales and no part first year: only the words are new.
    expect(v?.lines.map((l) => [l.by, l.text])).toEqual([
      // CONV2 (D-POL-74): the current ratio binds the sales now (91,21,000, tests/viable.test.ts; set by the lowest DSCR
      // year before), and no smaller limit alone meets it (3,80,877 before).
      ['borrower', 'Sales 30.3% higher in every year: ₹70,00,000 → ₹91,21,000 in 2026-27. Set by current ratio in 2026-27.'],
      ['borrower', 'Term loan: ₹25,00,000 → at most ₹9,35,779, with ₹15,64,221 more from the promoters. Set by interest cover in 2026-27.'],
      ['borrower', 'A smaller working-capital limit alone does not meet any missed benchmark.'],
      // PROVE6: cash kept over and above the margin, the current ratio's shortfall above, 6,25,644.98 in year 1.
      ['borrower', 'Additional cash buffer kept in business: ₹0 → ₹6,25,645, over and above the project margin. Set by current ratio in 2026-27.'],
      ['lender', expect.stringMatching(/^Moratorium before the first instalment: 0 → \d+ months, the total tenure within 180 months\. Set by lowest DSCR in 2028-29\.$/)],
      ['lender', expect.stringMatching(/^Monthly instalments after the moratorium: 60 → \d+, .+, the total tenure within 180 months\. Set by current ratio in 2026-27\.$/)],
    ]);
    // One step short, read from the report's own checks (never the levers' search): sales 30.2% higher, 91,14,000, below
    // the threshold 91,14,432.79, miss the current ratio in 2026-27; a term loan ₹1 larger, interest cover in 2026-27.
    const x = inputOf(weak), short = (y: ReportInput) => diagnose(projectReport(y) as Report, y, 'fresh');
    const named = (y: ReportInput, id: string) => { const d = short(y); return [d.misses.includes(id as never), d.checks.find((c) => c.id === id)?.fy]; };
    expect(named({ ...x, sales: (x.sales as number) * 1.302 }, 'currentRatio')).toEqual([true, '2026-27']);
    expect(named({ ...x, loan: { ...x.loan, amount: 935780 } }, 'interestCover')).toEqual([true, '2026-27']);
    expect([named({ ...x, sales: (x.sales as number) * 1.303 }, 'currentRatio')[0], named({ ...x, loan: { ...x.loan, amount: 935779 } }, 'interestCover')[0]]).toEqual([false, false]);
    expect(v?.lines.map((l) => [l.head, l.move])).toEqual([['Higher sales', '+30.3%'], ['A smaller term loan', '₹15,64,221 less'], ['A smaller working-capital limit', undefined],
      ['A larger cash buffer', '+₹6,25,645'], ['A longer moratorium', expect.stringMatching(/^\+\d+ months?$/)], ['A longer tenure', expect.stringMatching(/^\+\d+ instalments?$/)]]);
    expect(v?.lines[0].bars).toEqual({ now: expect.closeTo(7000000, 6), to: expect.closeTo(9121000, 6), nowText: '₹70,00,000', toText: '₹91,21,000' });
    // PR-22 (D-POL-88): 30.3% more is said for what it is, past the most a lender would accept above the plan.
    expect([v?.lines[0].reach, v?.lines[2].fixes, v?.lines[2].still]).toEqual([{ out: true, text: 'Out of reach: a bank would not accept sales more than 25% above the plan. Look at the costs and the loan first.' }, [], []]);
    expect([v?.lines[3].fixes, v?.lines[3].bars?.to]).toEqual([['current ratio'], 625645]);
    expect([v?.lines[4].fixes, v?.lines[4].still]).toEqual([['current ratio', 'average DSCR', 'lowest DSCR'], ['interest cover', 'fixed-asset cover']]);
  });
  it('as typed, it meets and says how far sales can fall, costs rise and the rate climb (tests/viable.test.ts by hand)', () => {
    expect(preview(R).misses).toBeUndefined();
    expect(viableOf(R)?.lines.map((l) => [l.move, l.text])).toEqual([
      // CONV2: the current ratio binds both (31.5% and 13.8% before); 65% × 1.137 = 73.91%, 18,00,000 × 1.137 = 20,46,600.
      ['24.0%', 'Sales in 2026-27: ₹1,20,00,000 → ₹91,20,000, and every ratio still meets its benchmark.'],
      ['13.7%', 'Variable costs: 65% → 73.91% of sales; fixed costs: ₹18,00,000 → ₹20,46,600 per year; together, and every ratio still meets its benchmark.'],
      ['+30.0 points or more', 'The term loan’s rate: 10% → 40%; the working-capital limit’s: 11% → 41%; and every ratio still meets its benchmark.'],
    ]);
  });
  it('the collateral typed: its values in the report, the security cover read, and the collateral it needs', () => {
    const s = { ...R, wcLimit: '20 L', collateral: '3 L' }, p = preview(s), v = viableOf(s);
    expect(p.checks?.at(-1)).toEqual({ id: 'securityCover', label: 'Security cover', level: '1.20 or more', worst: '1.17 in 2026-27', value: '1.17', verdict: 'misses', at: 'least',
      // Near (D-POL-66): the edge 1.20 × 0.95 = 1.14, and 1.17 is above it.
      near: true,
      bar: expect.closeTo(48.7, 1), short: expect.stringMatching(/^Short by ₹1,22,60[34] of security in 2026-27\.$/) });
    expect(p.view?.tables.find((t) => t.id === 'collateral')?.rows.map((r) => r.values[0])).toEqual(['3,00,000', '2,70,000', '2,40,000']);
    expect(v?.lines.find((l) => l.id === 'collateral')?.text).toBe('Collateral at market value: ₹3,00,000 → ₹4,36,226, for the security cover.');
    // What sets it (SIM1p): a limit ₹1 larger misses the security cover in 2026-27, read from the report's own checks.
    expect(v?.lines.find((l) => l.id === 'wc')?.text).toBe('Working-capital limit: ₹20,00,000 → at most ₹18,97,831, with no more margin from the promoters. Set by security cover in 2026-27.');
    const x = inputOf(s), d = (wcLimit: number) => diagnose(projectReport({ ...x, wcLimit }) as Report, { ...x, wcLimit }, 'fresh');
    expect([d(1897832).misses, d(1897832).checks.find((c) => c.id === 'securityCover')?.fy, d(1897831).misses]).toEqual([['securityCover'], '2026-27', []]);
  });
  it('reads the loan period back in all, and names one past 180 months (D-UX-174)', () => {
    // 12 months' holiday and 170 monthly instalments: 182 months, 15 years 2 months; the instalments 14 years 2 months.
    expect(periodLine({ ...R, loan: { ...R.loan, moratoriumMonths: '12', instalments: '170' } })).toEqual({
      text: 'Loan tenure: 15 years 2 months (a moratorium of 12 months, then 14 years 2 months of instalments).',
      checks: [{ within: false, by: 'msme', text: 'Longer than the 180 months banks commonly allow a small business. Reduce the total tenure to 180 months or less.' }] });
    expect(periodLine(R)?.text).toBe('Loan tenure: 5 years (no moratorium, 5 years of instalments).');
    expect(periodLine({ ...R, loan: { ...R.loan, instalments: '' } })).toBeUndefined();
  });
});

// The combined plan (MV3) on case R at 70 lakh, the promoters able to bring 12 lakh in all: the levers worked by hand in
// tests/plan.test.ts (a term loan 1,82,547 less, sales 13.7% higher, a moratorium of 8 months; PR-22, D-POL-88: sales
// 26.5% higher alone before, past the most the plan may now propose), here in words and written back.
// The sliders open on the figures as typed (OR11d, D-UX-182 retired); the board is read here at the engine's solved plan
// (engine/plan.ts, tests/plan.test.ts), as if each slider were moved to it.
describe('the plan on the board, in words, used and undone', () => {
  const weak: ReportState = { ...R, sales: '70 L', promotersMost: '12 L' };
  const q = planOf(weak), L = (makePlan(inputOf(weak), { promotersMost: 1200000 }) as { levers: typeof AS_TYPED }).levers, b = q && boardOf(q, L);
  it('the steps in order, the promoters within their most, the limits kept', () => {
    expect(q?.levers).toEqual(AS_TYPED);
    expect(planOf(weak, { promoters: 0 })?.levers).toEqual(AS_TYPED);
    expect(L).toEqual({ ...AS_TYPED, promoters: 182547, sales: 137, moratorium: 8 });
    expect(b?.steps).toEqual([
      'Term loan: ₹25,00,000 → ₹23,17,453, the balance from the promoters.',
      'Sales in a full first year: ₹70,00,000 → ₹79,59,000, 13.7% higher.',
      'Moratorium before the first instalment: 0 → 8 months, the total tenure 60 → 68 months, at the bank’s discretion.']);
    expect([b?.works, b?.verdict, b?.line]).toEqual([true, 'With these changes it meets every default benchmark ratio.', 'Meets every benchmark']);
    expect(trialOf(weak, applyPlan(weak, L).s)?.promoters).toBe('Promoters’ total contribution: ₹9,43,836 → ₹11,46,088, within the ₹12,00,000 they can contribute.');
    expect(q?.limits).toMatch(/^The limits kept: the promoters contribute at most ₹12,00,000 in total; sales with no limit known/);
    expect(q?.cards.map((c) => c.id)).toEqual(['wc', 'promoters', 'unsecured', 'fixed', 'sales', 'moratorium', 'instalments']);
    expect([b?.moves.sales.move, b?.moves.sales.to, b?.moves.fixed.move]).toEqual(['+13.7%', '₹79,59,000 in a full first year', 'As entered']);
  });
  it('a slider moved back: still misses, named with its shortfall; the most passed is said', () => {
    const c = q && boardOf(q, { ...L, sales: 100, moratorium: 0 });
    expect(c?.works).toBe(false);
    expect(c?.line).toBe('Misses 2: current ratio and lowest DSCR');
    expect(c?.still[0]).toMatch(/^Current ratio: 0\.8\d in 2026-27, benchmark 1\.10 or more\. Short by ₹[\d,]+ of current assets \(stock, debtors and cash\) in 2026-27\.$/);
    expect(c?.still[1]).toMatch(/^Lowest DSCR: 1\.1\d in 2026-27, benchmark 1\.25 or more\. Short by ₹[\d,]+ of cash to pay the loan in 2026-27\.$/);
    // The plan's 11,46,088.10 (tests/plan.test.ts) less its 1,82,547 plus 3,00,000: 12,63,541.10, 63,541 over.
    expect(trialOf(weak, applyPlan(weak, { ...L, promoters: 300000 }).s)?.promoters).toMatch(/, more than the ₹12,00,000 they can contribute: ₹63,541 over\.$/);
  });
  it('"Use this plan" writes the engine\'s figures, and undo puts back only those still as written', () => {
    const { s, changes } = applyPlan(weak, L);
    expect(changes.map((c) => `${c.label}: ${c.was} → ${c.now}`)).toEqual(['Term loan: 25 L → 23,17,453', 'Sales: 70 L → 79,59,000', 'Moratorium: 0 → 8', 'Total loan tenure (months): 60 → 68']);
    expect(inputOf(s)).toEqual(withLevers(inputOf(weak), L));
    // The undo writes the tenure back in its own box, 60 months, where this older case typed 60 instalments: the same loan.
    const typed = withTenure(weak, '60');
    expect(undoPlan(s, changes)).toEqual(typed);
    expect(inputOf(typed)).toEqual(inputOf(weak));
    expect(undoPlan({ ...s, fixed: '19 L' }, changes)).toEqual({ ...typed, fixed: '19 L' });
  });
  it('every lever written back is the figure the engine worked on, by the drivers too', () => {
    const all = { wc: 1000, promoters: 50000, unsecured: 25000, fixed: 33, sales: 77, collateral: 150000, moratorium: 3, instalments: 7 };
    for (const t of [{ ...weak, collateral: '2 L' }, P]) expect(inputOf(applyPlan(t, all).s)).toEqual(withLevers(inputOf(t), all));
    expect(applyPlan(P, { ...AS_TYPED, sales: 100 }).changes.map((c) => c.now)).toEqual(['66, 77, 85']);
  });
});

// The fix beside the miss (OR2) on case F as typed on the page (tests/fix.test.ts works its figures by hand): the owner's
// OR1 figures, only the fixed-asset cover missing.
const FS: ReportState = {
  ...EMPTY, borrower: 'proprietor', drawings: '0', cost: { ...EMPTY.cost, building: '50 L', machinery: '2.5 Cr' },
  loan: { amount: '2.5 Cr', ratePct: '9.3', disbursed: '2026-10', moratoriumMonths: '1', instalments: '180', repayment: 'emi' },
  products: [{ name: 'Widgets', units: '10,000', price: '1,500' }], monthsToStart: '1', utilisation: '60, 70, 80', priceGrowth: '0',
  variablePct: '60', fixed: '1.2 Cr', fixedGrowth: '5', wcLimit: '53 L', wcRate: '9.3',
};
describe('the ways to repay on a miss no way fixes (the owner, 26-10-2026)', () => {
  it('says the way to repay cannot fix it, shows only the ratio in question, and marks the least interest', () => {
    const w = repaymentView(FS)!;
    expect(w.lead).toBe('Fixed-asset cover misses whichever way the loan is repaid: the ways differ in the interest and the instalments. What fixes it is under “Make it work” above.');
    expect(w.rows.map((r) => [r.value, r.least, r.now])).toEqual([['monthly', true, false], ['emi', false, true], ['stepped', false, false]]);
    // The figures are the engine's (each way's own fixed-asset cover); only the words are checked here.
    for (const r of w.rows) {
      expect(r.lines).toHaveLength(1);
      expect(r.lines[0]).toMatchObject({ meets: false, text: expect.stringMatching(/^Fixed-asset cover \d\.\d\d in 20\d\d-\d\d: misses, benchmark 1\.20 or more\.$/) });
    }
    expect(w.notes[0]).toBe("A stepped instalment is level within each year and rises each new year by up to 10%. The last year's is held to 2 times the first year's at most, until a bank sets its own.");
  });
});

/** Case F's lowest fixed-asset cover by hand, step by step (D-POL-47), with a loan of `p` over `n` monthly EMIs at 9.3%:
 * drawn in October 2026, a month's holiday, sales from November. October's interest, p × 9.3% ÷ 12, goes to the building
 * and the plant by their cost (3,00,00,000); the books charge five months of the year's rate in 2026-27 (November to
 * March), then the rate on what is left; the loan runs month by month, five instalments by 31 March 2027, twelve a year
 * after. A year whose end finds the loan repaid is not counted. */
function facrF(p: number, n: number) {
  const i = 9.3 / 1200, emi = (p * i) / (1 - (1 + i) ** -n), up = 1 + (p * i) / 30000000;
  let building = 5000000 * up, plant = 25000000 * up, left = p, paid = 0, low = Infinity;
  for (let k = 0; paid < n; k++) {
    const share = k ? 1 : 5 / 12, due = Math.min(k ? 12 : 5, n - paid);
    building -= building * 0.1 * share;
    plant -= plant * 0.15 * share;
    for (let m = 0; m < due; m++) left = left * (1 + i) - emi;
    paid += due;
    if (paid < n) low = Math.min(low, (building + plant) / left);
  }
  return low;
}

describe('Make it work on the page, used and undone (OR11d)', () => {
  it('on case F: the cause, no way that keeps the loan, and the smaller loan of fix.ts within half (PR-22)', () => {
    // The page sends each line's unit (OR6), the piece when none is picked; a word that changes no sum.
    expect(inputOf(FS)).toEqual({ ...F, products: F.products?.map((p) => ({ ...p, unit: 'piece' })) });
    const w = workView(FS)!;
    expect(w.held.map((h) => [h.cause, h.head, h.rows.map((r) => r.id)])).toEqual([['assets', 'The assets wear out faster than the loan is repaid', ['facr']]]);
    expect([w.misses, w.cash, w.amount, w.keep, w.dscrLevel]).toEqual([1, undefined, '₹2,50,00,000', [], '1.25']);
    expect(w.keepNot.map((c) => [c.id, c.still])).toEqual([['price', ['fixed-asset cover']], ['capacity', ['fixed-asset cover']], ['growth', ['fixed-asset cover']], ['cash', ['fixed-asset cover']]]);
    // ₹1,13,10,000 over the typed 15 years, or ₹1,75,20,000 over 11 (₹1,11,40,000 and ₹1,72,20,000 before D-POL-47 put
    // October's interest in the assets and charged five months' depreciation in 2026-27, not half a year's). By hand
    // (facrF, and tests/fix.test.ts in closed form): each covers 1.20 at its lowest, and ₹10,000 more (fix.ts's step at
    // four figures) does not. The promoters bring the loan's cut less October's interest it saves, at 9.3% ÷ 12.
    expect([facrF(11310000, 180), facrF(11320000, 180), facrF(17520000, 132), facrF(17530000, 132)].map((v) => v.toFixed(5))).toEqual(['1.20105', '1.19999', '1.20028', '1.19959']);
    expect([25000000 - 11310000, 25000000 - 17520000].map((d) => (d * (1 - 9.3 / 1200)).toFixed(2))).toEqual(['13583902.50', '7422030.00']);
    expect(w.change.map((c) => [c.head, c.text, c.notes, c.reaches])).toEqual([
      ['Borrow less, over a tenure of 11 years 1 month', 'Term loan: ₹2,50,00,000 → ₹1,75,20,000; total tenure: 181 → 133 months.', ['The promoters bring ₹74,22,030 more.'], true]]);
    // PR-22 (D-POL-88): ₹1,13,10,000 meets every level too, but it is less than half the loan asked, so it is never offered.
    expect([11310000 / 25000000 < 0.5, w.change.some((c) => c.text.includes('1,13,10,000'))]).toEqual([true, false]);
    expect([w.changeNone, w.changeNot.map((c) => c.id)]).toEqual([undefined, ['fix', 'wc']]);
  });
  it('Use this writes the way, every level then meets, and the undo gives back the figures as typed', () => {
    const w = workView(FS)!;
    // The loans worked by hand above (facrF).
    for (const [k, was] of [[0, ['Term loan: 2.5 Cr → 1,75,20,000', 'Total loan tenure (months): 181 → 133']]] as const) {
      const { s, changes } = applyWay(FS, w.change[k]);
      expect(changes.map((c) => `${c.label}: ${c.was} → ${c.now}`)).toEqual(was);
      expect([preview(s).misses, preview(s).needs, workView(s)]).toEqual([undefined, [], undefined]);
      expect(undoPlan(s, changes)).toEqual(withTenure(FS, '181')); // 1 month and 180 instalments, typed as the whole tenure
    }
  });
  it('a better margin that moves the share by less than one point is still written (Rahul\'s review of NEW2)', () => {
    // Case R at ₹70,00,000 of sales with a loan of ₹10,00,000: the DSCRs carry it, the interest cover alone misses (at
    // ₹12,00,000 since CONV2 the next year's principal, 2,40,000, takes the current ratio under its level too).
    const t: ReportState = { ...REPORT_HOME, loan: { ...REPORT_HOME.loan, amount: '10,00,000' } };
    const misses = (x: ReportState) => preview(x).checks?.filter((c) => c.verdict === 'misses').map((c) => c.id);
    expect(misses(t)).toEqual(['interestCover']);
    expect(heldOf(preview(t).checks ?? []).map((h) => h.head)).toEqual(['Interest cover too low']);
    const margin = workView(t)!.keep.find((c) => c.id === 'variable')!;
    const { s, changes } = applyWay(t, margin);
    expect(changes.map((c) => `${c.label}: ${c.was} → ${c.now}`)).toEqual([`Variable costs (% of sales): 65 → ${margin.change.variablePct}`]);
    expect(margin.change.variablePct).toBeGreaterThan(64);
    expect(misses(s)).toEqual([]);
    expect(undoPlan(s, changes)).toEqual(t);
  });
  it('a card\'s question left open keeps the report provisional; its answer closes it, and the undo takes both back; annual sales typed whole ask none (PR-04)', () => {
    // Case R at ₹70,00,000 (tests/work.test.ts by hand): sales of ₹83,65,000 with fixed costs of ₹1,20,700 a month, a plant
    // selling ₹1,44,08,467 running full. PR-22: sales alone would need ₹91,21,000, 30.3% more, past the most proposed.
    const sales = workView(REPORT_HOME)!.keep[0];
    // Sales typed as one sum a year say nothing of the plant until its own sales are given (ARCH3).
    expect([sales.head, sales.text, sales.ask]).toEqual(['Several changes together', 'Sales in a full first year: ₹70,00,000 → ₹83,65,000. Monthly fixed costs: ₹1,50,000 → ₹1,20,700.', undefined]);
    const { s, changes } = applyWay(REPORT_HOME, sales);
    expect(changes.map((c) => c.text ?? `${c.label}: ${c.was} → ${c.now}`)).toEqual(['Sales: 70,00,000 → 83,65,000', 'Fixed costs: 18 L → 14,48,400']);
    expect([preview(s).misses, preview(s).needs]).toEqual([undefined, []]);
    const a = answerPending({ ...s, pending: 'plantSales' }, '1.5 Cr');
    expect([a.s.pending, a.s.plantSales, preview(a.s).needs, a.changes]).toEqual([undefined, '1.5 Cr', [], []]);
    expect(answerPending({ ...s, pending: 'plantSales' }, 'a lot')).toEqual({ s: { ...s, pending: 'plantSales' }, changes: [] });
    expect(undoPlan(s, changes)).toEqual(REPORT_HOME);
    // Typed on the card, the plant's sales say whether the way is within it.
    expect(workView({ ...REPORT_HOME, plantSales: '1.6 Cr' })!.keep[0].ask?.note).toBe('Within the plant: it needs ₹1,44,08,467 per year at full capacity.');
  });
  it('the larger plant\'s cost goes to its machinery, beyond the building as typed', () => {
    // 3,00,00,000 for the plant, less the building's 50,00,000: machinery of 2,50,00,000.
    const t: ReportState = { ...FS, cost: { ...FS.cost, machinery: '2 Cr' }, pending: 'plantCost' }, a = answerPending(t, '3 Cr');
    expect([a.s.pending, a.s.plantCost, a.s.cost.machinery]).toEqual([undefined, '3 Cr', '2,50,00,000']);
    expect(a.changes.map((c) => `${c.label}: ${c.was} → ${c.now}`)).toEqual(['Machinery: 2 Cr → 2,50,00,000']);
    expect(undoPlan(a.s, a.changes)).toEqual({ ...t, pending: undefined, plantCost: '3 Cr' });
  });
  // TWIN2 (D-POL-24), the page's words for the way TWIN2's walk drew at 77 L (tests/work.test.ts): 108 months, a tenure of
  // 9 years, 102 beside it (107 before the larger margin, PR-01); 25 L × 10% ÷ 12 × (108 − 102) ÷ 2 = 62,500 less interest.
  // The pair of more sales and a longer repayment no longer repeats the repayment alone: ₹78,46,300 over 96.
  it('a longer repayment in whole years, the fewest beside it with its own button (case R at 77 L)', () => {
    const w = workView({ ...R, sales: '77 L' })!, c = w.change.find((k) => k.id === 'instalments')!;
    expect([c.head, c.text, c.least?.line, c.least?.use, c.least?.change]).toEqual(['A longer tenure',
      'Total tenure: 60 → 108 months (108 monthly instalments), at the bank’s discretion.',
      'Shortest tenure that works: 102 months in total, ₹62,500 less interest. Banks set the tenure in whole years.',
      'Use 102 months', { instalments: 102 }]);
    expect((2500000 * 0.1 / 12) * (108 - 102) / 2).toBeCloseTo(62500, 2);
    expect(w.keep.find((k) => k.id === 'salesLonger')?.text).toBe('Sales in a full first year: ₹77,00,000 → ₹78,46,300; total tenure: 60 → 96 months, at the bank’s discretion.');
  });
});

// Simple mode (D-UX-112) on case P's products, the day being 15-10-2026: sales from January 2027, so the loan is drawn
// this month with a moratorium of 3 months; 4 years to repay (48 EMIs); fixed costs 1,00,000 a month (12,00,000 a year)
// growing 5%; the limit at the loan's rate, worked out: 96,00,000 a year at full running × 60% = 57,60,000; stock and
// creditors 30 days of its 70% each, 3,31,397.26, and debtors 30 days of it, 4,73,424.66, all of it the requirement; the
// bank's 75% of that is 3,55,068.49 (PR-01, D-POL-86; 2,72,219.18 by the second method before), below the turnover
// method's 11,52,000.
describe('simple and expert modes', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date('2026-10-15T10:00:00Z')); });
  afterEach(() => { vi.useRealTimers(); });
  const S: ReportState = {
    ...EMPTY, mode: 'simple', borrower: 'firm', cost: { ...EMPTY.cost, building: '6 L', machinery: '20 L' }, products: P.products, sellFrom: '2027-01',
    variablePct: '70', fixedMonth: '1 L', loan: { ...EMPTY.loan, amount: '20 L', ratePct: '10' }, years: '4', wcBy: 'worked', security: 'neither', doc: P.doc,
  };
  it('Make it work writes the whole tenure in simple mode (OR2, OR11d, PR-02)', () => {
    const T: ReportState = { ...FS, mode: 'simple', sellFrom: '2026-11', fixed: '', fixedMonth: '10 L', loan: { ...EMPTY.loan, amount: '2.5 Cr', ratePct: '9.3' }, years: '15', wcBy: 'typed', security: 'neither' };
    const { s, changes } = applyWay(T, workView(T)!.change[0]);
    expect(inputOf(T).loan).toEqual(F.loan);
    // ₹1,75,20,000 over 132 instalments, worked by hand in facrF (the OR11d tests above).
    expect(changes.map((c) => `${c.label}: ${c.was} → ${c.now}`)).toEqual(['Term loan: 2.5 Cr → 1,75,20,000', 'Total loan tenure (months): 181 → 133']);
    expect([s.tenure, s.years, preview(s).misses]).toEqual(['133', '', undefined]);
  });
  it('simple mode fills what it assumes, and works the limit out', () => {
    const x = inputOf(S);
    expect(x.loan).toEqual({ amount: 2000000, ratePct: 10, disbursed: '2026-10', moratoriumMonths: 3, tenureMonths: 51, frequency: 'monthly', style: 'emi' });
    expect([x.monthsToStart, x.fixedCosts, x.fixedGrowthPct, x.wcRatePct, x.collateral, x.guarantee]).toEqual([3, 1200000, 5, 10, undefined, undefined]);
    expect(x.wcLimit?.toFixed(2)).toBe('355068.49');
    expect(preview(S).view).toBeDefined();
    expect(assumptionsOf(S).map((a) => a.id).slice(0, 7)).toEqual(['simpleCost', 'simpleFunds', 'simpleDrawn', 'simpleRepaid', 'simpleMoratorium', 'simpleFixedGrowth', 'simpleWcRate']);
    expect(assumptionsOf({ ...S, mode: 'expert' }).map((a) => a.id)).not.toContain('simpleCost');
  });
  it('asks in its own words, and never assumes the backing', () => {
    const n = preview({ ...EMPTY, mode: 'simple' }).needs;
    expect(n).toEqual(expect.arrayContaining(['Sales start month', 'Total loan tenure (including moratorium)', 'Monthly fixed costs', 'Security for the loan besides the project\'s own assets']));
    // UX-96.12: the limit is worked out unless the owner chooses otherwise, so it is never the one question left at the report.
    expect(n.filter((t) => /working-capital limit/i.test(t))).toEqual([]);
    // PR-09 (D-POL-89): an empty rate box is the suggested rate, tagged on the page and listed, so it is never a need.
    expect(n.filter((t) => /interest rate|rate of interest/i.test(t))).toEqual([]);
    expect(n.filter((t) => /^Moratorium|moratorium before|first drawn|limit: its interest|Fixed costs: growth/.test(t))).toEqual([]);
    expect(preview({ ...S, security: undefined }).needs).toEqual(['Security for the loan besides the project\'s own assets']);
    expect(preview({ ...S, sellFrom: '2026-08' }).needs).toEqual(['Sales start month: the month of first disbursement or later']);
    expect(inputOf({ ...S, security: 'cgtmse' }).guarantee).toEqual({ cgtmse: true, concessions: 0 });
    expect(inputOf({ ...S, security: 'neither', collateral: '30 L' }).collateral).toBeUndefined();
    // Property for part, CGTMSE for the rest (OR7): the property's value asked, then both go to the engine.
    expect(preview({ ...S, security: 'hybrid' }).needs).toEqual(['The collateral: its market value, for the part CGTMSE does not guarantee']);
    const h: ReportState = { ...S, security: 'hybrid', collateral: '5 L' }, x = inputOf(h);
    expect([x.collateral, x.guarantee]).toEqual([500000, { cgtmse: true, concessions: 0 }]);
    expect(preview(h).hybrid).toMatch(/^CGTMSE guarantees = loans ₹[\d,]+ − the property's ₹5,00,000 = ₹[\d,]+; the property is set against the term loan first\. Its fee is on that part only\.$/);
    expect(assumptionsOf(h).some((a) => a.id === 'cgtmseHybrid')).toBe(true);
    expect(assumptionsOf({ ...S, security: 'cgtmse' }).some((a) => a.id === 'cgtmseHybrid')).toBe(false);
    const e = withMode(h, 'expert');
    expect([e.cgtmse, e.collateral, withMode(e, 'simple').security]).toEqual([true, '5 L', 'hybrid']);
    expect(withMode({ ...e, cgtmse: false }, 'simple').security).toBe('property');
  });
  it('switching writes the answers into the expert fields and takes them back', () => {
    const e = withMode(S, 'expert');
    expect([e.loan.disbursed, e.loan.moratoriumMonths, e.tenure, e.loan.repayment, e.monthsToStart, e.fixed, e.fixedGrowth, e.wcRate, e.cgtmse])
      .toEqual(['2026-10', '3', '51', 'emi', '3', '12,00,000', '5', '10', false]);
    expect(inputOf(e)).toEqual(inputOf(S));
    const back = withMode(e, 'simple');
    expect([back.sellFrom, back.tenure, back.fixedMonth, back.loan.disbursed, back.loan.moratoriumMonths, back.fixedGrowth, back.wcRate]).toEqual(['2027-01', '51', '1,00,000', '', '', '', '']);
    expect([inputOf(back), changedOf(back)]).toEqual([inputOf(S), []]);
    const six = withMode({ ...e, loan: { ...e.loan, moratoriumMonths: '6' }, days: { ...e.days, debtors: '45' } }, 'simple');
    expect(changedOf(six)).toEqual(['Days of debtors 45']);
    expect(assumptionsOf(six).map((a) => a.id)).not.toContain('simpleMoratorium');
    const early = withMode({ ...EMPTY, mode: 'simple', borrower: 'firm', loan: { ...EMPTY.loan, ratePct: '10' } }, 'expert');
    expect([early.loan.disbursed, early.loan.repayment, early.loan.moratoriumMonths, early.fixedGrowth, early.wcRate]).toEqual(['', undefined, '', '', '10']);   // the limit is worked out by default (UX-96.12), at the loan's rate
  });
  it('the plan writes simple mode\'s own fields', () => {
    const l = { ...AS_TYPED, fixed: 33, instalments: 7 }, { s, changes } = applyPlan(S, l), want = withLevers(inputOf(S), l);
    expect(changes.map((c) => c.field)).toEqual(['fld-fixedMonth', 'fld-tenure']);
    expect(inputOf(s).loan.tenureMonths).toBe(want.loan.tenureMonths);
    expect(Math.abs((inputOf(s).fixedCosts as number) - (want.fixedCosts as number))).toBeLessThan(1);
  });
  it('costs by head are named in the profit and loss, and add up to the same profit', () => {
    const H: ReportState = { ...R, variablePct: '', fixed: '', heads: { variable: { materials: '55', power: '6', otherVariable: '4' },
      fixed: { wages: '80,000', rent: '25,000', repairs: '10,000', insurance: '5,000', admin: '30,000' } } };
    const p = preview(H), labels = p.view!.tables.find((t) => t.id === 'pl')!.rows.map((r) => r.label);
    expect(labels.slice(labels.indexOf('Sales') + 1, labels.indexOf('Sales') + 9)).toEqual(['Less: materials', 'Less: power and fuel', 'Less: other variable costs',
      'Less: wages and salaries', 'Less: rent', 'Less: repairs and maintenance', 'Less: insurance', 'Less: admin and other overheads']);
    expect([row(p, 'pl', 'Less: materials')?.values[0], row(p, 'pl', 'Profit after tax')?.values[0]]).toEqual(['66,00,000', row(preview(R), 'pl', 'Profit after tax')?.values[0]]);
  });
  it('compares the ways to repay in the engine’s figures, and takes the one chosen (OR5)', () => {
    // The figures are tests/repayment.test.ts's (worked by hand); here only their words, and the holiday's default.
    const w = repaymentView(S)!, c = compareRepayments(inputOf(S))!;
    expect(holidayAssumed(S)).toBe('3');
    expect(w.rows.map((r) => [r.value, r.now])).toEqual([['monthly', false], ['emi', true], ['stepped', false]]);
    expect(w.rows.map((r) => r.interest)).toEqual(c.ways.map((k) => `₹${inr(k.interest)}`));
    expect(w.rows[1].instalments).toBe(`₹${inr(c.ways[1].first)} per month`);
    expect(w.rows[2].label).toBe('Stepped: rising 10% per year');
    expect(w.notes[0]).toMatch(/^A stepped instalment is level within each year and rises each new year by up to 10%\. The last year's is held to 2 times the first year's at most/);
    const p = w.rows.find((r) => r.proposed);
    expect(p).toBeUndefined();
    // Two ratios miss with each way (three before D-POL-47, six before D-UX-350): the way to repay cannot fix them, so it
    // says so. Interest cover dropped out: it missed only in 2026-27, three months of sales (January to March), which is
    // shown and no longer judged (SIM1p). By hand, the EMI way: 4,000 units a month at ₹200 and 60% use, 30% left after
    // variable costs; October to December's interest, 20,00,000 × 10% ÷ 12 × 3 = 50,000, in the building and machinery
    // by their cost; three months of the books' rate in 2026-27; the limit of 3,55,068.49 at 10%. 2026-27: (4,32,000 −
    // 3,00,000 − 91,730.77) ÷ (49,146.17 + 8,876.71) = 0.6940, shown; 2027-28 at 70%: (20,16,000 − 12,60,000 −
    // 3,53,927.88) ÷ (1,69,949.08 + 35,506.85 × 70 ÷ 60) = 1.9022, judged, and it meets 1.50: the limit grows with the sales
    // it funds (CONV3).
    const i = 0.1 / 12, emi = (2000000 * i) / (1 - (1 + i) ** -48), monthly: number[] = [];
    for (let m = 0, left = 2000000; m < 48; m++) { monthly.push(left * i); left = left * (1 + i) - emi; }
    const sum = (a: number[]) => a.reduce((t, v) => t + v, 0), up = 1 + 50000 / 2600000, limit = (0.75 * 5760000 * 30) / 365;
    const ic1 = (1440000 * 0.3 - 300000 - (60000 + 300000) * up * (3 / 12)) / (sum(monthly.slice(0, 3)) + (limit * 0.1 * 3) / 12);
    const ic2 = (6720000 * 0.3 - 1260000 - (600000 * up * (1 - 0.1 / 4) * 0.1 + 2000000 * up * (1 - 0.15 / 4) * 0.15)) / (sum(monthly.slice(3, 15)) + (limit * 0.1 * 70) / 60);
    expect([ic1.toFixed(4), ic2.toFixed(4)]).toEqual(['0.6940', '1.9022']);
    const ic = diagnose(projectReport(inputOf(S)) as Report, inputOf(S), 'fresh').checks.find((k) => k.id === 'interestCover');
    expect([ic?.fy, ic?.meets, ic?.partFirst?.fy, ic?.partFirst?.months]).toEqual(['2027-28', true, '2026-27', 3]);
    expect([ic?.worst, ic?.partFirst?.value]).toEqual([expect.closeTo(ic2, 9), expect.closeTo(ic1, 9)]);
    // CONV2 (D-POL-74): the current ratio misses with each way too, the next year's principal in current liabilities. By
    // hand, the EMI way's 2027-28, its first full year: stock and creditors 30 days of 67,20,000 × 70%, 3,86,630.14 each;
    // debtors 30 days of 67,20,000, 5,52,328.77; the limit grown to 70/60 of 3,55,068.49, 4,14,246.58; 2028-29's principal
    // off the EMIs above, 4,84,696.08; the year's cash read off the report: (9,38,958.91 + its cash) ÷ 12,85,572.80 = 0.7519.
    const principal: number[] = [];
    for (let m = 0, left = 2000000; m < 48; m++) { principal.push(emi - left * i); left = left * (1 + i) - emi; }
    const stock = (6720000 * 0.7 * 30) / 365, debtors = (6720000 * 30) / 365, due = sum(principal.slice(15, 27)), y2 = (projectReport(inputOf(S)) as Report).years[1];
    const cr2 = (stock + debtors + y2.cash) / ((limit * 70) / 60 + stock + due);
    expect([due.toFixed(2), cr2.toFixed(4)]).toEqual(['484696.08', '0.7519']);
    expect(y2.currentRatio).toBeCloseTo(cr2, 9);
    expect(c.ways.map((k) => k.misses)).toEqual([['currentRatio', 'dscrAverage', 'dscrLowest'], ['currentRatio', 'dscrAverage', 'dscrLowest'], ['currentRatio', 'dscrAverage', 'dscrLowest']]);
    expect(w.lead).toBe('3 ratios miss whichever way the loan is repaid: the ways differ in the interest and the instalments. What fixes them is under “Make it work” above.');
    // More than two in question read as one line of what each way misses (two read each with its figure, before CONV2).
    // The EMI way's lowest year by hand: (1,32,000 − 8,876.71 on the limit; a loss, so no tax) ÷ three EMIs of
    // 50,725.17 = 1,23,123.29 ÷ 1,52,175.50 = 0.8091.
    const dscr1 = (132000 - (limit * 0.1 * 3) / 12) / (3 * emi);
    expect([emi.toFixed(2), dscr1.toFixed(4)]).toEqual(['50725.17', '0.8091']);
    expect((projectReport(inputOf(S)) as Report).years[0].dscr).toBeCloseTo(dscr1, 9);
    expect(w.rows.map((r) => r.lines.map((l) => l.text))).toEqual([0, 1, 2].map(() => ['Misses current ratio, average DSCR and lowest DSCR.']));
    const st = { ...S, loan: { ...S.loan, repayment: 'stepped' as const } };
    expect([inputOf(st).loan.style, repaymentView(st)!.rows.find((r) => r.now)?.value]).toEqual(['stepped', 'stepped']);
    expect(assumptionsOf(st).map((a) => a.id)).not.toContain('simpleRepaid');
    expect(changedOf(st)).toEqual([]);
  });
});

// What a line is sold by (OR6, D-UX-203): the count, the price, the sales table and the document take its words, and the
// figures stay those of the piece; a line kept from before the unit is sold by the piece.
describe('a sales line with no name takes the business\'s word (UX-82.1)', () => {
  // Rahul, 24-12-2026: "Service 1" when Services is selected, "Product 1" for Manufacturing and Trading, "Item 1" when the
  // activity is unset. The need, its box, the read-back and the check's line say the same word.
  const open = (s: ReportState) => ({ ...s, products: [{ name: '', units: '10,000', price: '' }, { name: '', units: '', price: '1,500' }] });
  const words = (s: ReportState) => preview(open(s)).needs.filter((n) => /^\w+ \d+: /.test(n));
  it('the need: Services against Manufacturing', () => {
    expect(words({ ...FS, kind: 'service' })).toEqual(['Service 1: name of the service', 'Service 1: price per piece', 'Service 2: name of the service', 'Service 2: monthly capacity (pieces)']);
    expect(words({ ...FS, kind: 'making' })).toEqual(['Product 1: name of the product', 'Product 1: price per piece', 'Product 2: name of the product', 'Product 2: monthly capacity (pieces)']);
  });
  it('Trading sells products, a profession sells services, PMEGP\'s activity is read when the kind is unsaid, and neither is an item', () => {
    expect(words({ ...FS, kind: 'trading' })[0]).toBe('Product 1: name of the product');
    expect(words({ ...FS, kind: 'profession' })[0]).toBe('Service 1: name of the service');
    expect(words({ ...FS, activity: 'service' })[0]).toBe('Service 1: name of the service');
    expect(words({ ...FS, activity: 'manufacturing' })[0]).toBe('Product 1: name of the product');
    expect(words(FS)[0]).toBe('Item 1: name of the product or service');
    expect([lineWord({ kind: 'service' }), lineWord({ kind: 'making' }), lineWord({ kind: 'trading' }), lineWord({})]).toEqual(['Service', 'Product', 'Product', 'Item']);
  });
  it('each need still lands on its line\'s box', () => {
    for (const kind of ['service', 'making', undefined] as const) {
      const boxes = words({ ...FS, kind }).map((n) => boxOf(n)?.[1]);
      expect(boxes).toEqual(['fld-product-0-name', 'fld-product-0-price', 'fld-product-1-name', 'fld-product-1-units']);
    }
    expect(boxOf(lineNeed({ kind: 'service' }, 'New line, product 2: price a visit'))).toEqual(['New service 2: price a visit', 'fld-product-1-price']);
  });
  it('the read-back names an unnamed line the same way', () => {
    const labels = (s: ReportState) => Object.values(answerRows(open(s))).flat().map((r) => r[0]).filter((l) => /^(Service|Product|Item) \d$/.test(l));
    expect(labels({ ...FS, kind: 'service' })).toEqual(['Service 1', 'Service 2']);
    expect(labels({ ...FS, kind: 'making' })).toEqual(['Product 1', 'Product 2']);
    expect(labels(FS)).toEqual(['Item 1', 'Item 2']);
  });
});

describe('sold by (OR6)', () => {
  it('a line sold by the kg: its words follow, its sums do not move', () => {
    const kg = { ...FS, products: FS.products.map((p) => ({ ...p, unit: 'kg' })) };
    const a = preview(FS), b = preview(kg);
    const values = (p: ReturnType<typeof preview>) => p.view!.tables.find((t) => t.id === 'sales')!.rows.map((r) => r.values);
    expect(values(b).length).toBeGreaterThan(2);
    expect(values(b)).toEqual(values(a));
    expect([row(b, 'sales', 'Kg sold')?.values[0], row(b, 'sales', 'Price per kg')?.values[0]]).toEqual([row(a, 'sales', 'Pieces sold')?.values[0], row(a, 'sales', 'Price per piece')?.values[0]]);
    expect(preview({ ...kg, products: [{ ...kg.products[0], price: '' }] }).needs).toContain('Item 1: price per kg');
    const pk = { ...P, products: P.products.map((p) => ({ ...p, unit: 'kg' })) };
    expect(docText(reportDoc(pk, preview(pk), TODAY)!)).toContain('2,500 kg per month, roasted chana; 1,500 kg per month, roasted peanuts');
    expect(docText(reportDoc(pk, preview(pk), TODAY)!)).toContain('₹200 per kg, roasted chana');
  });
  it('every unit has its words; a word the list lacks is kept, and a missing one is the piece', () => {
    expect(SOLD_BY.map((u) => u.id)).toEqual(['piece', 'kg', 'tonne', 'litre', 'metre', 'sqft', 'hour', 'day', 'job', 'month', 'room night', 'meal', 'visit', 'appointment', 'order', 'trip']);
    expect([soldBy().id, soldBy('hour').per, soldBy('12 x').id]).toEqual(['piece', 'per hour', 'piece']);
    // A word the list lacks is kept as typed, with a regular plural (D-UX-455): a service never falls back to the piece.
    expect([soldBy('plate').many, soldBy('plate').per, soldBy('Class').many, soldBy('delivery').many]).toEqual(['plates', 'per plate', 'classes', 'deliveries']);
  });
});

// Check and confirm (OR8, the owner's O13): what was collected, read back from the engine's input and its tables' words.
// Case P's cost and finance lines are its tables' own (nothing added up on the page); the rest as typed, the capacity
// use by year from the profit and loss (60, 70, 80 by default, the last held). Case S's worked limit is the 3,55,068.49
// worked by hand above.
describe('check and confirm (OR8)', () => {
  const S: ReportState = {
    ...EMPTY, mode: 'simple', borrower: 'firm', cost: { ...EMPTY.cost, building: '6 L', machinery: '20 L' }, products: P.products, sellFrom: '2027-01',
    variablePct: '70', fixedMonth: '1 L', loan: { ...EMPTY.loan, amount: '20 L', ratePct: '10' }, years: '4', wcBy: 'worked', security: 'neither', doc: P.doc,
  };
  const lines = (s: ReportState) => Object.fromEntries(checkOf(s, preview(s)).map((g) => [g.id, g.lines.map((l) => `${l.label}: ${l.value}`)]));
  it('reads back case P, its cost and finance from the tables', () => {
    const p = preview(P), g = lines(P), table = (id: string) => p.view!.tables.find((t) => t.id === id)!.rows.map((r) => `${r.label}: ₹${r.values[0]}`);
    expect(g.business).toEqual(['Type of borrower: Partnership firm or LLP', 'Government scheme: PMEGP', 'Security for the loan: The project’s own assets only']);
    expect(g.cost).toEqual(table('cost'));
    expect(g.cost.at(-1)).toBe('Total cost of the project: ₹33,63,904'); // the sum of the lines as printed (row CAST), the ₹3,00,000 of working capital in it (PR-01: a composite loan)
    expect(g.finance).toEqual(table('finance'));
    expect(g.loan).toEqual(['Interest rate: 10% p.a.', 'Loan tenure: 4 years 6 months (a moratorium of 6 months, then 4 years of instalments)', 'Repayment method: Equal principal every month']);
    expect(g.sales).toEqual(['Roasted chana: 2,500 pieces per month at full capacity, at ₹200 per piece', 'Roasted peanuts: 1,500 pieces per month at full capacity, at ₹200 per piece',
      'Capacity utilisation: 60% in 2026-27, 70% in 2027-28, 80% from 2028-29']);
    expect(g.costs).toEqual(['Materials and other variable costs: 70% of sales', 'Fixed costs: ₹12,00,000 in a full first year', 'Annual fixed-cost growth: 5%']);
    expect(g.wc).toEqual(['Working-capital limit: ₹3,00,000, as entered', 'Interest rate on the limit: 11% p.a.']);
  });
  it('reads back simple mode: the fixed costs per month, the limit worked out, what backs the loan', () => {
    const g = lines(S);
    expect(g.business[2]).toBe('Security for the loan: The project’s own assets only');
    expect(g.loan[2]).toBe('Repayment method: EMI every month');
    expect(g.costs).toEqual(['Materials and other variable costs: 70% of sales', 'Fixed costs: ₹1,00,000 per month']);
    expect(g.wc).toEqual(['Working-capital limit: ₹3,55,068, calculated', 'Interest rate on the limit: 10% p.a.']);
    expect(lines({ ...S, security: 'hybrid', collateral: '8 L' }).business.slice(2)).toEqual(['Security for the loan: Property and CGTMSE for the rest', 'Market value of collateral: ₹8,00,000']);
    expect(lines({ ...S, wcBy: 'none' }).wc).toEqual(['Working-capital limit: None needed']);
    expect(lines({ ...S, scheme: 'mudra', loan: { ...S.loan, amount: '5 L' }, wcBy: 'typed', wcLimit: '1 L' }).business[2]).toBe('Security for the loan: A CGFMU guarantee, under Mudra, with no collateral');
  });
  it('reads back the first page’s facts, a needed one not given said so, one that may be left out only once typed (D-UX-216)', () => {
    expect(lines(P).document).toEqual(['Business name: Meera Foods', 'Business activity: Roasted snacks', 'Business address: Example village, Nashik']);
    expect(lines({ ...S, doc: { name: '', activity: '', address: '', lender: 'Example Bank, Pune', preparedBy: '' } }).document)
      .toEqual(['Business name: Not added yet', 'Business activity: Roasted chana and roasted peanuts', 'Business address: Not added yet', 'Bank: Example Bank, Pune']);
  });
  it('has nothing to read back before the report has figures', () => {
    expect(checkOf(EMPTY, preview(EMPTY))).toEqual([]);
  });
  it('asks again when a figure or a benchmark changes, not when the document’s facts or words do', () => {
    const k = checkKey(S);
    expect(checkKey({ ...S, loan: { ...S.loan, ratePct: '11' } })).not.toBe(k);
    expect(checkKey({ ...S, benchmarks: withBenchmark(S.benchmarks, 'dscrAverage', '1.6') })).not.toBe(k);
    expect(checkKey({ ...S, doc: { ...S.doc, name: 'Another name' } })).toBe(k);
    expect(checkKey({ ...S, words: { notes: { promoter: 'x', process: '', market: '' }, confirmed: true } })).toBe(k);
  });
});

// Case E (tests/expansion.test.ts) as typed on the page: case R selling 70 lakh today, beside a new line of 5,00,000
// boxes a year at ₹25 used 55%, 70%, 85%, its first sales six months after the loan (D-UX-251 (a), OR11c).
describe('today\'s sales and a new line, on the page', () => {
  const E: ReportState = { ...R, salesBy: 'expansion', sales: '70 L', monthsToStart: '6', products: [{ name: 'Boxes', units: '41,666.67', price: '25', unit: '' }], utilisation: '55, 70, 85', priceGrowth: '5', running: [] };
  it('asks both, and the tables show the sales in two', () => {
    const x = inputOf(E);
    expect([x.salesBy, x.sales, x.salesGrowthPct, x.utilisationPct]).toEqual(['expansion', 7000000, 10, [55, 70, 85]]);
    const p = preview({ ...E, products: [{ name: 'Boxes', units: '50,000', price: '20.8333333', unit: '' }] });
    expect(p.needs).toEqual([]);
    expect(row(p, 'pl', 'Months of the new line\'s sales')?.values[0]).toBe('6');
    expect(row(p, 'pl', 'The new line\'s use')?.values).toEqual(['55%', '70%', '85%', '85%', '85%']);
    expect(row(p, 'pl', 'Today\'s sales')?.values.slice(0, 2)).toEqual(['70,00,000', '77,00,000']);
    expect(row(p, 'sales', 'Today\'s sales')?.values[0]).toBe('70,00,000');
  });
  it('needs today\'s sales in the line\'s words', () => {
    expect(preview({ ...E, sales: '' }).needs.join(' ')).toContain('Today\'s sales');
  });
  // TAX1's leftover: an expansion's losses carried in, typed under Expert in the DSCR's own boxes. Case E-loss
  // (tests/report-losses.test.ts): 5,00,000 from 2023-24 and 2,00,000 of depreciation, all set off in 2026-27.
  it('takes losses carried in, says them in the profit and loss, and drops the assumption of none', () => {
    const L: ReportState = { ...E, losses: { business: '5 L', fy: '2023-24', depreciation: '2,00,000' } };
    expect(inputOf(L).lossesBefore).toEqual({ business: [{ fy: '2023-24', amount: 500000 }], depreciation: 200000 });
    expect(assumptionsOf(E).map((a) => a.id)).toContain('lossesBefore');
    expect(assumptionsOf(L).map((a) => a.id)).not.toContain('lossesBefore');
    const p = preview(L);
    expect(p.needs).toEqual([]);
    expect(row(p, 'pl', LOSS_LINES.brought)?.values[0]).toBe('7,00,000');
    expect(row(p, 'pl', LOSS_LINES.setOff)?.values[0]).toBe('7,00,000');
    // A new unit has none from before it: the boxes are not read.
    expect(inputOf({ ...L, salesBy: R.salesBy }).lossesBefore).toBeUndefined();
    // A loss with no year is asked again, never taken as any year.
    expect(preview({ ...L, losses: { business: '5 L' } }).needs.join(' ')).toContain('The year the business loss of 500000 arose');
  });
  // O3: case R's loan already running (tests/dscr-running.test.ts, worked by hand: ₹6,00,000 at 12% from April 2025,
  // 36 equal monthly principal): 37,000 and 13,000 of interest, 2,00,000 of principal in each of the first two years.
  it('an existing loan, by its terms: its interest and principal named apart on the page and the paper', () => {
    const E5 = { ...E, products: [{ name: 'Boxes', units: '50,000', price: '20.8333333', unit: '' }] }, run = { ...E, products: [{ name: 'Boxes', units: '50,000', price: '20.8333333', unit: '' }], running: [{ amount: '6,00,000', rate: '12', taken: '2025-04', tenure: '36', holiday: '0', repayment: 'monthly' as const }] };
    const p = preview(run);
    expect(p.needs).toEqual([]);
    expect(row(p, 'pl', 'Less: interest on loans already running')?.values.slice(0, 3)).toEqual(['37,000', '13,000', '0']);
    expect(row(p, 'pl', 'Less: interest on the new term loan')).toBeDefined();
    expect(row(p, 'pl', 'Less: interest on the term loan')).toBeUndefined();
    expect(assumptionsOf(run).map((a) => a.id)).toContain('runningOutside');
    expect(assumptionsOf(E).map((a) => a.id)).not.toContain('runningOutside');
    // An expansion's paper lists its own earnings among the money that meets the cost (it threw before, O3).
    expect(docText(reportDoc(E5, preview(E5), TODAY)!)).toMatch(/Internal accruals of the existing business \| /);
    const text = docText(reportDoc(run, p, TODAY)!);
    expect(text).toMatch(/^Interest on existing term loans \| 0\.37 \| 0\.13 /m);
    expect(text).toMatch(/^Principal, existing term loans \| 2\.00 \| 2\.00 /m);
    // Annexures A and D say it in the same words (D-UX-455).
    expect(text).toMatch(/^Less: interest on existing term loans \| 37,000 \| 13,000 /m);
    expect(text).not.toMatch(/loans already running|the new term loan/);
    expect(preview({ ...run, running: undefined }).needs).toContain('Existing loans: none, or the terms of each');
  });
});

// Fix it for me (FIX1, D-UX-351) on fictional Sample Metals (tests/fixtures/solve-part-year.json), typed as text. The
// plans are engine/solve.ts's, worked by hand in tests/solve.test.ts. Since D-POL-47 the three months of sales in 2026-27
// are shown and their interest cover is not judged, so Borrow less, not offered before, passes too, and every plan asks
// less. Since D-POL-49 the part year's current ratio sets nothing. Since CONV2 (D-POL-74) the next year's principal sits
// in current liabilities, so the current ratio of 2027-28 on binds most moves. Since D-POL-58 (FIND2) the part year's DSCR
// sets nothing either. Since PR-01 and PR-22 (D-POL-86, D-POL-88) the project's cost holds 25% of the working-capital
// requirement and each move is held to what a bank would credit: Balanced a loan of ₹73,12,000, ₹3,68,000 of cash kept, 90
// instalments and the use from 54.8%; Earn more a moratorium of 7, 101 instalments and the use from 57.1%; Borrow less a
// loan of ₹49,91,000 and 78 instalments. (Before PR-01: ₹10,52,000 kept and the use from 55.4%; 64.3%; the loan ₹46,000 lower). Before D-POL-58 the DSCR of 2026-27 bound the holiday: Borrow less a smaller loan
// and a holiday of 10, Earn more a holiday of 9, Balanced a larger loan and a holiday of 8. Before CONV2: Borrow less ₹46,87,000 and a holiday of 9; Earn more a holiday of 10 and 54.5%; Balanced a larger loan, a
// holiday of 9, 87 instalments and 55.3%. Before CONV3, with a flat limit, each asked less of the use and Borrow less a smaller cut. Before D-POL-49: Earn more the use at 85% and the price at ₹251.25; Balanced ₹56,33,000, a limit of
// ₹17,00,000, 54 instalments and the use from 80.6%.) What the promoters bring more is read here two more ways: the
// project's cost less the term loan, plus the money kept, after against before; and by hand (bringsByHand).
/** What a plan asks the promoters to bring beyond the ₹31,43,578.77 they bring now (the cost of ₹1,06,43,578.77 less the
 * loan of ₹75,00,000), by hand: the assets and preliminary expenses, 97,00,000; June to December's interest on the loan at 11%
 * (seven months: the first sale is in January 2027); the margin for working capital, 25% of the requirement or, where
 * more, what the limit of ₹20,00,000 leaves (PR-01), the requirement being the first year's debtors (45 days of a full
 * year's sales: 10,000 castings a month at ₹250 and the year's use), as the stock and the creditors are both 30 days of
 * variable costs; less the loan; plus the money kept in the business. */
const needByHand = (usePct: number) => (10000 * 12 * (usePct / 100) * 250 * 45) / 365;
const bringsByHand = (loan: number, usePct: number, kept: number) =>
  9700000 + (loan * 0.11 * 7) / 12 + Math.max(0.25 * needByHand(usePct), needByHand(usePct) - 2000000) - loan + kept - 3143578.77;
const SM: ReportState = {
  ...EMPTY, borrower: 'firm', cost: { ...EMPTY.cost, building: '30 L', machinery: '60 L', furniture: '5 L', preliminary: '2 L' },
  loan: { amount: '75 L', ratePct: '11', disbursed: '2026-06', moratoriumMonths: '6', instalments: '72', repayment: 'monthly' },
  products: [{ name: 'Castings', units: '10,000', price: '250' }], monthsToStart: '7', utilisation: '50, 65, 80', priceGrowth: '0',
  variablePct: '68', fixed: '36 L', fixedGrowth: '5', days: { stock: '30', debtors: '45', creditors: '30' }, wcLimit: '20 L', wcRate: '11.5',
};
describe('Fix it for me on the page (FIX1)', () => {
  const own = (s: ReportState) => { const x = inputOf(s), r = projectReport(x) as Report; return r.projectCost - (x.loan.amount as number) + (x.cashAtStart ?? 0); };
  it('types the fixture: the same sales, profit and cash in every year', () => {
    const fig = (x: ReportInput) => (projectReport(x) as Report).years.map((y) => [y.sales, y.pat, y.cash].map((n) => n.toFixed(2)));
    expect(fig(inputOf(SM))).toEqual(fig(SAMPLE.input as ReportInput));
    // Four of eight miss (six before D-POL-47): the seven months' interest before the first sale, 4,81,250, sits in the
    // assets, no longer among the preliminary expenses taken off the net worth, and the books charge three months'
    // depreciation in 2026-27, not half a year's, so both measures on the tangible net worth now meet. By hand, 2026-27:
    // 37,50,000 of sales × 32% − 9,00,000 of fixed costs − 12,50,000 × (1 + 4,81,250 ÷ 95,00,000) × 3/12 = 3,28,330.59 of
    // depreciation − 40,000 written off − January to March's interest after December's first instalment of 1,04,166.67
    // (on 73,95,833.33, 72,91,666.67 and 71,87,500 at 11% ÷ 12: 2,00,520.83) − 57,500 on the limit: a loss of 3,26,351.43.
    // The tangible net worth, 31,43,578.77 (the 25% margin on debtors of 18,49,315.07,
    // 4,62,328.77, in it: PR-01) − 3,26,351.43 − 1,60,000 of preliminary expenses left = 26,57,227.34, carries the
    // loan left beyond a year (70,83,333.33 less 2027-28's twelve instalments of 1,04,166.67, 58,33,333.33; CONV2,
    // D-POL-74) 2.20 times (2.66 before PR-01) and all owed outside (with the limit and 8,38,356.16 of
    // creditors, 30 days of 1,02,00,000 of a full year's variable costs) 3.73 times (4.52 before). Since D-POL-49 those three months are shown beside each check
    // and set nothing: both are judged from 2027-28, read again here off that year's balance sheet.
    const dep = (1250000 * (1 + 481250 / 9500000) * 3) / 12, interest = [1, 2, 3].reduce((t, k) => t + ((7500000 - (k * 7500000) / 72) * 0.11) / 12, 0);
    expect([0.25 * needByHand(50), 2681250 + 0.25 * needByHand(50)].map((n) => n.toFixed(2))).toEqual(['462328.77', '3143578.77']);
    const tnw = 3143578.77 + (3750000 * 0.32 - 900000 - dep - 40000 - interest - 57500) - 160000, left = 7500000 - (4 * 7500000) / 72;
    const outside = left + 2000000 + (15000000 * 0.68 * 30) / 365, checks = preview(SM).checks ?? [], beyond = left - (12 * 7500000) / 72;
    expect([dep.toFixed(2), interest.toFixed(2), tnw.toFixed(2)]).toEqual(['328330.59', '200520.83', '2657227.34']);
    // 2027-28's own read off its balance sheet, its term loan less 2028-29's twelve instalments, a full year of them.
    const y2 = (projectReport(inputOf(SM)) as Report).years[1], tnw2 = y2.netWorth - y2.preliminaryLeft, de2 = (y2.termLoan - (12 * 7500000) / 72) / tnw2;
    expect(['debtEquity', 'tolTnw'].map((id) => checks.find((k) => k.id === id)).map((k) => [k?.value, k?.verdict, k?.worst])).toEqual([
      [de2.toFixed(2), 'meets', `${de2.toFixed(2)} in 2027-28; 2026-27: ${(beyond / tnw).toFixed(2)}`],
      [((y2.liabilities - y2.netWorth) / tnw2).toFixed(2), 'meets', `${((y2.liabilities - y2.netWorth) / tnw2).toFixed(2)} in 2027-28; 2026-27: ${(outside / tnw).toFixed(2)}`]]);
    expect([(beyond / tnw).toFixed(2), (outside / tnw).toFixed(2)]).toEqual(['2.20', '3.73']);
    // The margin's 4,62,328.77 is cash at the start, so the cash that ran out in 2026-27 before no longer does.
    expect([preview(SM).misses, preview(SM).runsOut]).toEqual(['Misses 4 of 8 benchmarks: current ratio, average DSCR, lowest DSCR and interest cover.', undefined]);
  });
  it('offers the three plans that pass, Borrow less among them, each move as was → becomes', () => {
    const v = solvedOf(SM)!;
    expect(v.nearest).toBeUndefined();
    // The moves are tests/solve.test.ts's by hand; the use rises as many points in every year, held to 85% at most.
    // Least strain first (MEND1, D-UX-176): each move's share of its way's room, added up (engine/solve.ts `strain`).
    // Since D-POL-58 (FIND2) the part year's DSCR sets none of them. The words on the cash stand only where the case as
    // typed runs out of it, and this one no longer does.
    expect(v.plans.map((c) => [c.id, c.title, c.lines, c.passes, c.counts])).toEqual([
      ['balanced', 'Balanced', ['Term loan: ₹75,00,000 → ₹73,12,000', 'Additional cash buffer kept in business: none → ₹3,68,000', 'Total tenure: 78 → 96 months (6 months moratorium + 90 monthly instalments)', 'Capacity utilisation by year: 50%, 65%, 80% → 54.8%, 69.8%, 84.8%'],
        'Passes all 8 checks', 'Before: 4 of 8. Now: 8 of 8.'],
      ['earnMore', 'Earn more', ['Moratorium before the first instalment: 6 months → 7 months', 'Total tenure: 78 → 108 months (7 months moratorium + 101 monthly instalments)', 'Capacity utilisation by year: 50%, 65%, 80% → 57.1%, 72.1%, 85%'],
        'Passes all 8 checks', 'Before: 4 of 8. Now: 8 of 8.'],
      ['borrowLess', 'Borrow less', ['Term loan: ₹75,00,000 → ₹49,91,000', 'Total tenure: 78 → 84 months (6 months moratorium + 78 monthly instalments)'],
        'Passes all 8 checks', 'Before: 4 of 8. Now: 8 of 8.']]);
    // By hand: Balanced 1,88,000 less loan, 12,063.33 less interest on it, 3,68,000 kept and 44,383.56 more margin at 54.8%
    // (25% of 20,26,849.32): 5,88,320.23; Earn more's debtors at 57.1%, 21,11,917.81, 25% of them 5,27,979.45, 65,650.68
    // more margin (the first sale is still in January, so the interest to it is the same); Borrow less 25,09,000 less loan
    // and 1,60,994.17 less interest: 23,48,005.83. The limit grows with the sales after the first year (CONV3), drawn from the bank, never the
    // promoters, so these asks are the first year's.
    const hand = [bringsByHand(7312000, 54.8, 368000), bringsByHand(7500000, 57.1, 0), bringsByHand(4991000, 50, 0)];
    expect(hand.map((h) => h.toFixed(2))).toEqual(['588320.23', '65650.68', '2348005.83']);
    expect(188000 - (188000 * 0.11 * 7) / 12 + 368000 + (0.25 * 30000000 * 0.048 * 45) / 365).toBeCloseTo(588320.23, 2);
    v.plans.forEach((c, k) => {
      const more = Math.ceil(own(applySolution(SM, c).s) - own(SM) - 1e-6);
      expect([c.brings, more]).toEqual([more > 0 ? `You contribute ₹${inr(more)} more.` : undefined, Math.ceil(hand[k] - 1e-6)]);
    });
  });
  it('Use this plan writes the figures as typed text, every check then passes, and the undo gives back the answers', () => {
    const v = solvedOf(SM)!;
    const wrote = v.plans.map((c) => {
      const { s, changes } = applySolution(SM, c), p = preview(s);
      expect([p.misses, p.short, p.checks?.filter((k) => k.verdict !== 'meets').length]).toEqual([undefined, undefined, 0]);
      // The money kept, never typed, comes back as an empty box: the same answer (inputOf reads both as none).
      const kept = changes.some((k) => k.key === 'cashAtStart'), back = undoPlan(s, changes);
      expect(back).toEqual({ ...withTenure(SM, '78'), ...(kept ? { cashAtStart: '' } : {}) }); // 6 months and 72 instalments, as the whole tenure
      expect(inputOf(back)).toEqual(inputOf(SM));
      return changes.map((k) => `${k.label}: ${k.was} → ${k.now}`);
    });
    expect(wrote).toEqual([['Use of the capacity: 50, 65, 80 → 54.8, 69.8, 84.8', 'Additional cash buffer kept in business:  → 3,68,000', 'Term loan: 75 L → 73,12,000', 'Total loan tenure (months): 78 → 96'],
      ['Use of the capacity: 50, 65, 80 → 57.1, 72.1, 85', 'Moratorium: 6 → 7', 'Total loan tenure (months): 78 → 108'],
      ['Term loan: 75 L → 49,91,000', 'Total loan tenure (months): 78 → 84']]);
  });
  it('keeps within the most the promoters can bring, and names what the nearest leaves short when none passes', () => {
    // The promoters bring ₹31,43,578.77 now. At ₹40,00,000 they can bring 8,56,421.23 more: Borrow less's 23,48,006 above does
    // not fit; Earn more's 65,651 does, and Balanced is worked within it: a loan of ₹73,29,000 and ₹3,75,000 kept.
    expect([4000000 - 3143578.77, bringsByHand(7329000, 54.8, 375000), bringsByHand(7500000, 57.1, 0)].map((n) => n.toFixed(2))).toEqual(['856421.23', '579411.06', '65650.68']);
    expect(solvedOf({ ...SM, promotersMost: '40 L' })?.plans.map((c) => [c.id, c.brings])).toEqual([['balanced', 'You contribute ₹5,79,412 more.'], ['earnMore', 'You contribute ₹65,651 more.']]);
    // At ₹32,00,000 they can bring 56,421.23 more, less than Earn more's 65,651 above, so its rise in the use is smaller and
    // the first instalment stays where it was: 55.3%, 5.3 points at 36,986.30 of debtors a point, 25% of them margin,
    // 49,006.85. Balanced's comes partly from the price: 1,20,000 × 0.554 × 251.25 = 1,67,03,100 a year, debtors of 45 days
    // 20,59,286.30, 25% of them 5,14,821.58, 52,492.81 more; the limit asked falls to ₹18,14,000, over 75% of them all the same.
    const sales32 = 120000 * 0.554 * 251.25, more32 = (0.25 * sales32 * 45) / 365 - 462328.77;
    expect([5.3 * 36986.30 * 0.25, sales32, more32].map((n) => n.toFixed(2))).toEqual(['49006.85', '16703100.00', '52492.81']);
    expect((sales32 * 45) / 365 - 1814000).toBeLessThan((0.25 * sales32 * 45) / 365);
    expect(solvedOf({ ...SM, promotersMost: '32 L' })?.plans.map((c) => [c.id, c.lines, c.brings])).toEqual([
      ['earnMore', ['Total tenure: 78 → 108 months (6 months moratorium + 102 monthly instalments)', 'Capacity utilisation by year: 50%, 65%, 80% → 55.3%, 70.3%, 85%'], 'You contribute ₹49,007 more.'],
      ['balanced', ['Working-capital limit: ₹20,00,000 → ₹18,14,000', 'Total tenure: 78 → 108 months (6 months moratorium + 102 monthly instalments)', 'Capacity utilisation by year: 50%, 65%, 80% → 55.4%, 70.4%, 85%', 'Price: ₹250 → ₹251.25'], 'You contribute ₹52,493 more.']]);
    // At ₹27,00,000, less than they bring already, no plan passes: the nearest names what it leaves short, each with its box.
    const none = solvedOf({ ...SM, promotersMost: '27 L' })!;
    expect(none.plans).toEqual([]);
    expect(none.nearest?.still.every((t) => /^[A-Z].* stays short$|^Cash still runs out in 20\d\d-\d\d$/.test(t.text) && t.field.startsWith('fld-') && !!t.box)).toBe(true);
    expect(none.nearest?.still.length).toBeGreaterThan(0);
    // PR-22 (D-POL-88): with variable costs of 97% the business loses money before any loan, so nothing is tuned until the
    // first year's own figures are put right: 1,50,00,000 × 3% − 36,00,000.
    const loss = { ...SM, variablePct: '97' };
    expect([solvedOf(loss), preview(loss).operating?.state, 15000000 * 0.03 - 3600000]).toEqual([undefined, 'deficit', -3150000]);
  });
  it('gives none when every check already passes or the figures are not all there', () => {
    expect(solvedOf(applySolution(SM, solvedOf(SM)!.plans[0]).s)).toEqual({ plans: [], nearest: { still: [] } });
    expect(solvedOf({ ...SM, fixed: '' })).toBeUndefined();
  });
});
