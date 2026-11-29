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
import { AS_TYPED, EMPTY, PENDING, applyPlan, applySolution, applyWay, answerPending, heldOf, checkKey, checkOf, assumptionsOf, boardOf, changedOf, holidayAssumed, inputOf, periodLine, planOf, preview, repaymentView, solvedOf, statusText, undoPlan, viableOf, withMode, workView, type ReportState } from '../site/src/report/model';
import { compareRepayments } from '../engine/repayment';
import { inr } from '../engine/util';
import { makePlan, withLevers } from '../engine/plan';
import { REPORT_HOME } from '../site/src/report/home-case';
import { F } from './fix.test';
import SAMPLE from './fixtures/solve-part-year.json';
import { projectReport, type Report, type ReportInput } from '../engine/report';
import { benchmarkFields, levelsOf, withBenchmark } from '../site/src/board-model';
import { sameValue } from '../site/src/amount';
import { SITE_NAME } from '../site/src/site';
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
    expect(p.needs[0]).toBe('Who the borrower is: it sets the tax');
    expect(p.needs).not.toContain('Days of stock, 0 to 365');
    expect(EMPTY.days).toEqual({ stock: '30', debtors: '30', creditors: '30' });
    expect(DATA.assumptions.map((a) => a.id)).toEqual(['simpleCost', 'simpleFunds', 'simpleDrawn', 'simpleRepaid', 'simpleMoratorium', 'simpleFixedGrowth', 'simpleWcRate', 'holidayInterest', 'days', 'wcUsed', 'runningOutside', 'drawings', 'tax', 'lossesBefore', 'utilisation', 'price',
      'guaranteeFee', 'guaranteeFirst', 'cgtmseOther', 'cgtmseRate', 'cgtmseWc', 'cgtmseHybrid', 'cgtmsePmegp']);
    // TAX1: the tax law's set-off of a loss (defaults.json `losses`, the DSCR's words) follows the tax; an expansion adds none carried in.
    // LAW1 (T6, T13): the profit the tax sees (defaults.json `taxedAsBooked`) follows them.
    expect(assumptionsOf(EMPTY).length).toBe(9);
    expect(assumptionsOf({ ...EMPTY, salesBy: 'typed' }).map((a) => a.id)).toEqual(['holidayInterest', 'days', 'wcUsed', 'drawings', 'tax', 'losses', 'taxedAsBooked']);
    expect(assumptionsOf({ ...EMPTY, salesBy: 'expansion' }).map((a) => a.id)).toContain('lossesBefore');
    expect(assumptionsOf(EMPTY).map((a) => a.id)).not.toContain('lossesBefore');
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
    expect(row(p, 'ratios', 'Current ratio')?.values[0]).toBe('2.39');
    expect(row(p, 'wc', 'Bank finance, second method (75% of current assets less creditors)')?.values[0]).toBe('5,79,452');
    expect(row(p, 'finance', 'Promoters’ contribution (33.97%)')?.values).toEqual(['12,86,301']);
  });
  it('case P as typed: the drivers, three months of sales and the PMEGP margin money', () => {
    const p = preview(P);
    expect([p.needs, p.flags, p.short]).toEqual([[], [DATA.schemes.pmegp.notice], undefined]);
    expect(p.view!.key.find((k) => k.label === 'PMEGP margin money')?.value).toBe('₹7,80,856');
    expect([row(p, 'sales', 'Pieces sold')?.values[0], row(p, 'sales', 'Total sales')?.values.slice(0, 2)]).toEqual(['4,500', ['14,40,000', '67,20,000']]);
    expect(row(p, 'pl', 'Months of sales')?.values).toEqual(['3', '12', '12', '12', '12']);
    expect(row(p, 'pl', 'Use of the capacity')?.values).toEqual(['60%', '70%', '80%', '80%', '80%']);
    expect(row(p, 'cf', 'Cash at the end of the year')?.values[0]).toBe('83,271');
  });
  it('PMEGP asks its three facts; cash running out names its first year and the amount, and keeps the document provisional', () => {
    expect(preview({ ...P, category: undefined, area: undefined, activity: undefined }).needs.length).toBe(3);
    const t = { ...P, fixed: '25 L' }, q = preview(t);
    // The first year under nil read off the cash row: the first value with a minus (D-UX-247). Each year is ₹40,479
    // above the figures before D-UX-350: the interest before the first sales, now in the project's cost, comes from the promoters.
    expect(row(q, 'cf', 'Cash at the end of the year')?.values).toEqual(['-2,41,729', '-15,10,780', '-25,82,604', '-36,72,856', '-48,67,334']);
    expect(q.short).toBe('Cash runs out in 2026-27: ₹48,67,334 short at its lowest, in 2030-31. The promoters would need that much more, or the costs or loans be changed, to keep it at nil or above.');
    expect(q.runsOut).toBe('2026-27');
    // A result, not a question (OR11's O1): out of the count, into the verdict; the file stays provisional (D-UX-49).
    expect(statusText(q)).toBe('All questions answered');
    expect(allNeeds(t, q)).toContain(q.short);
  });
});

// The download is the report factory's paper (PAPER2a): the tree (engine/report-compose.ts) printed by paper.ts.
describe('the project report to download', () => {
  const p = preview(R), doc = reportDoc(R, p, TODAY)!, text = docText(doc), lines = text.split('\n');
  it('the cover, the contents, the brief, chapters 1 to 12 and Annex A, in the tree’s order', () => {
    expect(lines.slice(3, 10)).toEqual([
      'Project report', 'Asha Packaging', 'A term loan of ₹25.00 lakh and a working-capital limit of ₹5.00 lakh, for a project costing ₹37.86 lakh',
      'Projections for 2026-27 to 2030-31', 'Date: 2 October 2026', expect.stringMatching(/^Report: No\. FS-2026-[A-HJ-NP-Z2-9]{6}, version 1$/), 'Prepared by the partners. Made using Arthaganit',
    ]);
    expect(lines.slice(10, 26)).toEqual([
      'Contents', 'The project in brief', '1. Who will run the business', '2. What it will make, and why here and now', '3. Who will buy, and at what price',
      '4. How the unit will work', '5. From the loan to the first sale', '6. What it costs and how it is paid for', '7. Sales and profit',
      '8. Can the business repay the loan?', '9. If things go worse', '10. What could go wrong, and what is done about it', '11. What the figures assume',
      '12. What is still to be done, and the declaration', 'Annex A. Financial statements', 'Annex A, continued. The loan month by month, and the rules used',
    ]);
    expect(doc.footer).toMatch(/^Report no\. FS-2026-[A-HJ-NP-Z2-9]{6}, version 1 · 2 October 2026$/);
    expect(doc.parts.map((x) => x.name).slice(0, 3)).toEqual(['Cover', 'In brief', '1 Who will run the business']);
    expect(doc.parts.map((x) => x.name).slice(-2)).toEqual(['Annex A', 'Annex A, more']);
    expect(text).not.toMatch(/this page|click/i);
    expect(docStatus(R, p)).toBe('All questions answered');
    expect(fileName(R, p, 'pdf')).toBe('Project report - Asha Packaging.pdf');
  });
  it('the page complete: no Provisional mark; the story the page does not ask yet is listed in plain words', () => {
    expect(doc.mark).toBeUndefined();
    const brief = docText({ ...doc, parts: [doc.parts[1]] }).split('\n');
    expect(brief).toContain('Still to be written by the owners');
    expect(brief).toContain('Why this business');
    expect(brief.filter((l) => /\{|\}|\.text|summary\./.test(l))).toEqual([]);
    expect(brief).toContain('The proposal, as asked');
  });
  it('the lender’s working: A and B above the DSCR that divides them, in Annex A.4', () => {
    const a4 = lines.indexOf('A.4 Debt service coverage, as the lender works it'), at = lines.findIndex((l, i) => i > a4 && l.startsWith('DSCR (A ÷ B) | '));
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
    const sources = [JSON.stringify(p), JSON.stringify(R), JSON.stringify(DATA), JSON.stringify(DEFAULTS), tree, '02-10-2026', SITE_NAME].join('\n');
    // Section and table numbers (1., A.4, Chapter 6) are the document's own, not figures; nor is a version's fingerprint
    // (310B-595A-1AF8), whatever digits it starts with.
    const figures = text.replace(/^(?:\d+\.)+\d* |^\d+ (?=[A-Z])|section \d+|Chapter \d+|^A\.\d+ |\b[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}\b/gm, '').match(/\d+(?:,\d+)*(?:\.\d+)?/g) ?? [];
    expect(figures.length).toBeGreaterThan(300);
    expect(figures.filter((f) => !sources.includes(f))).toEqual([]);
  });
  it('the PDF, the Excel copy and the Word copy read back the same', async () => {
    const pages = await pdfPages(pdfOf(doc, MADE));
    expect(pages[0]).toContain('Asha Packaging');
    expect(pages.slice(0, 2).join('\n')).toMatch(/1\. Who will run the business[ .]*\d/);
    expect(pages.join('\n')).toContain('Total assets 55,81,804');
    expect(pages.join('\n')).toContain('DSCR (A ÷ B) 2.51 2.98 3.57 4.31 5.27 3.62');
    const bytes = xlsxOf(doc, MADE), book = await workbook(bytes);
    expect(await formulaParts(bytes)).toEqual([]); // the engine's figures as numbers, never a formula (D-DOC-21)
    expect(book.map((x) => x.sheet)).toEqual(doc.parts.map((x) => x.name));
    const pat = book.find((x) => x.sheet === 'Annex A')!.data.find((r) => r[0] === 'Profit after tax')?.filter((c) => c !== null);
    expect((pat?.[1] as number).toFixed(2)).toBe('1154406.67');
    const { lines: word, messages } = await docxLines(docxOf(doc, MADE));
    expect(messages).toEqual([]);
    expect(word.some((l) => l.startsWith('Total assets | 55,81,804'))).toBe(true);
  });
  it('provisional while the business\'s address is missing, and said on the cover and every page after', async () => {
    const s = { ...R, doc: { ...R.doc, address: '' } }, d = reportDoc(s, preview(s), TODAY)!;
    expect(docStatus(s, preview(s))).toBe('1 question left, for the document');
    const pages = await pdfPages(pdfOf(d, MADE));
    expect(pages[0]).toContain('Provisional: 1 still needed');
    for (const page of pages.slice(1)) expect(page.split('\n')[0]).toBe('Asha Packaging · Project report Provisional');
  });
  it('an empty page: the draft, Provisional, with what is still needed', async () => {
    const d = reportDoc(EMPTY, preview(EMPTY), TODAY)!;
    expect(d.mark).toBe('Provisional');
    const first = docText({ ...d, parts: [d.parts[0]] });
    expect(first).toMatch(/Provisional: \d+ still needed/);
    expect((await pdfPages(pdfOf(d, MADE)))[0]).toMatch(/Provisional: \d+ still needed/);
  });
});

describe('the PMEGP report to download', () => {
  const p = preview(P), doc = reportDoc(P, p, TODAY)!, text = docText(doc);
  it('names the scheme, the drivers and the rules used, with their source and date', () => {
    expect(text).toContain('Scheme: PMEGP; general category; a village; manufacturing');
    expect(text).toContain('₹200 a piece, roasted chana; ₹200 a piece, roasted peanuts');
    expect(text).toContain('Sales by product');
    expect(text).toContain('3 months from the first draw of the loan to the first sale');
    expect(text).toContain('PMEGP: the rules used');
    expect(text).toContain('The guideline of 2023: verified at its source on 20-10-2026.');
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
    expect(p.view!.key.find((k) => k.label === 'Guarantee fee (CGFMU)')?.value).toBe('1% a year');
    expect(row(p, 'pl', 'Less: guarantee fee (CGFMU)')?.values[0]).toBe('15,000');
    expect(row(p, 'finance', 'Term loan under Mudra (Tarun Plus), with no collateral')?.values).toEqual(['12,00,000']);
    expect(assumptionsOf(M).map((a) => a.id)).toContain('guaranteeFee');
    expect(text).toContain('Scheme: Mudra; a Tarun loan taken and repaid');
    expect(text).toContain('Mudra: the rules used');
    expect(text).toContain('The guarantee fee: CGFMU');
  });
  it('says when the promoters\' most and Mudra\'s 20 lakh cannot fund the project, and stops above Tarun unticked', () => {
    expect(planOf({ ...M, promotersMost: '5 L' })?.mudraShort).toContain('leave ₹17,86,301 of the project unfunded');
    expect(planOf({ ...M, promotersMost: '30 L' })?.mudraShort).toBeUndefined();
    expect(preview({ ...M, tarunRepaid: false }).needs[0]).toMatch(/^Mudra: the loans come to ₹15,00,000, above Tarun's/);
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
    expect([f.length, f[0].byDefault, f[0].hint, f[0].error?.slice(0, 15), f.find((d) => d.id === 'dscrLowest')?.byDefault]).toEqual([8, '1.00', 'At least this.', 'Not understood.', '1.25']);
    // A box holds its default (OR4): the same figure typed back, however written, is the default.
    expect([sameValue('1.2', '1.20'), sameValue('60,70, 80', '60, 70, 80'), sameValue('', '0'), sameValue('1.3', '1.25')]).toEqual([true, true, false, false]);
  });
  it('a looser benchmark flips the verdict, says its default and warns', () => {
    const p = preview({ ...weak, benchmarks: { dscrLowest: '0.8', currentRatio: '0.9' } });
    expect(p.checks?.filter((c) => c.byDefault).map((c) => `${c.id} ${c.level} ${c.verdict} default ${c.byDefault} ${c.looser}`)).toEqual([
      'currentRatio 0.90 or more meets default 1.10 true', 'dscrLowest 0.80 or more meets default 1.25 true']);
    expect(p.misses).toBe('Misses 2 of 8 benchmarks: average DSCR and interest cover.');
    expect(p.benchmarks).toBe('Your benchmarks for current ratio and DSCR in the lowest year, in place of the defaults. Looser than the default for current ratio and DSCR in the lowest year: a pass here is one a bank may not give.');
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

describe('the lender\'s levels and make it viable, in words', () => {
  const weak = { ...R, sales: '70 L' };
  // By hand (tests/viable.test.ts): the promoters 8,75,342.47 less the year's loss of 72,083.33, 8,03,259.14, less the
  // 80,000 of preliminary expenses left, a tangible net worth of 7,23,259.14; owed 20,00,000 + 5,00,000 + 3,73,972.60.
  // TAX1 (D-POL-28), by hand: 2026-27's loss of 72,083.33 is set off in 2027-28, taxed on 1,89,916.67 less it, 1,17,833.34,
  // at a firm's 31.2%: 36,764.00, 22,490.00 less, so the average is 1.2721 (1.2649 without the set-off), its bar 42.4.
  it('each ratio against its level in its worst year, and what misses', () => {
    const p = preview(weak);
    expect([(2873972.60 / 723259.14).toFixed(2), (2000000 / 723259.14).toFixed(2)]).toEqual(['3.97', '2.77']);
    expect(p.checks?.map((c) => `${c.label} | ${c.level} | ${c.verdict} ${c.worst}`)).toEqual([
      'Current ratio | 1.10 or more | misses 0.94 in 2026-27', 'Total outside liabilities ÷ tangible net worth | 5.00 or less | meets 3.97 in 2026-27',
      'Term loan ÷ tangible net worth (debt-equity) | 4.00 or less | meets 2.77 in 2026-27', 'Average DSCR | 1.50 or more | misses 1.27 over the loan',
      'DSCR in the lowest year | 1.25 or more | misses 0.82 in 2026-27', 'Interest cover | 1.50 or more | misses 0.74 in 2026-27',
      'Fixed-asset cover | 1.20 or more | meets 1.39 in 2026-27', 'Security cover | 1.20 or more | meets 1.49 in 2026-27 on the project’s own assets',
    ]);
    expect([p.misses, p.collateralNote]).toEqual(['Misses 4 of 8 benchmarks: current ratio, average DSCR, DSCR in the lowest year and interest cover.', undefined]);
    // The bars (the level at the middle) and the rupees short, rounded up from tests/viable.test.ts's hand figures.
    expect(p.checks?.map((c) => [c.id, c.bar.toFixed(1), c.short])).toEqual([
      ['currentRatio', '42.5', 'Short by ₹1,44,139 of current assets (stock, debtors and cash) in 2026-27.'], ['tolTnw', '39.7', undefined], ['debtEquity', '34.6', undefined],
      ['dscrAverage', '42.4', expect.stringMatching(/^Short by ₹[\d,]+ of cash to pay the loan, in total over the loan\.$/)],
      ['dscrLowest', '32.7', 'Short by ₹3,13,855 of cash to pay the loan in 2026-27.'], ['interestCover', '24.8', 'Short by ₹2,13,125 of profit before interest and tax in 2026-27.'],
      ['facr', '57.9', undefined], ['securityCover', '62.2', undefined],
    ]);
  });
  it('the borrower\'s changes first, then the lender\'s, each a card with how far it moves and what it fixes', () => {
    const v = viableOf(weak);
    expect(v?.lines.map((l) => [l.by, l.text])).toEqual([
      ['borrower', 'Sales 17.3% higher in every year: ₹82,11,000 in 2026-27 instead of ₹70,00,000.'],
      ['borrower', 'A term loan of at most ₹9,35,779 (now ₹25,00,000), the promoters bringing ₹15,64,221 more.'],
      ['borrower', 'A working-capital limit of at most ₹3,80,877 (now ₹5,00,000), the promoters bringing ₹1,19,123 more as margin.'],
      ['lender', expect.stringMatching(/^A holiday of \d+ months before the first instalment \(now 0\), the whole loan within 180 months\.$/)],
      ['lender', expect.stringMatching(/^\d+ monthly instalments, .+ \(now 60\), the whole loan within 180 months\.$/)],
    ]);
    expect(v?.lines.map((l) => [l.head, l.move])).toEqual([['Higher sales', '+17.3%'], ['A smaller term loan', '₹15,64,221 less'], ['A smaller working-capital limit', '₹1,19,123 less'],
      ['A longer holiday', expect.stringMatching(/^\+\d+ months?$/)], ['A longer repayment', expect.stringMatching(/^\+\d+ instalments?$/)]]);
    expect(v?.lines[0].bars).toEqual({ now: expect.closeTo(7000000, 6), to: expect.closeTo(8211000, 6), nowText: '₹70,00,000', toText: '₹82,11,000' });
    expect([v?.lines[0].reach, v?.lines[2].fixes, v?.lines[2].still]).toEqual([undefined, ['current ratio'], ['average DSCR', 'DSCR in the lowest year', 'interest cover']]);
    expect(v?.lines[2].note).toMatch(/^Cash still runs out/);
    expect([v?.lines[3].fixes, v?.lines[3].still]).toEqual([['current ratio', 'average DSCR', 'DSCR in the lowest year'], ['interest cover', 'fixed-asset cover']]);
  });
  it('as typed, it meets and says how far sales can fall, costs rise and the rate climb (tests/viable.test.ts by hand)', () => {
    expect(preview(R).misses).toBeUndefined();
    expect(viableOf(R)?.lines.map((l) => [l.move, l.text])).toEqual([
      ['31.5%', 'To ₹82,20,000 in 2026-27 (from ₹1,20,00,000), and every ratio still meets its level.'],
      ['13.8%', 'Variable costs to 73.97% of sales (from 65%) and fixed costs to ₹20,48,400 a year (from ₹18,00,000), together, and every ratio still meets its level.'],
      ['+30.0 points or more', 'The term loan’s rate to 40% (from 10%) and the working-capital limit’s to 41% (from 11%), and every ratio still meets its level.'],
    ]);
  });
  it('the collateral typed: its values in the report, the security cover read, and the collateral it needs', () => {
    const s = { ...R, wcLimit: '20 L', collateral: '3 L' }, p = preview(s), v = viableOf(s);
    expect(p.checks?.at(-1)).toEqual({ id: 'securityCover', label: 'Security cover', level: '1.20 or more', worst: '1.17 in 2026-27', value: '1.17', verdict: 'misses', at: 'least',
      bar: expect.closeTo(48.7, 1), short: expect.stringMatching(/^Short by ₹1,22,60[34] of security in 2026-27\.$/) });
    expect(p.view?.tables.find((t) => t.id === 'collateral')?.rows.map((r) => r.values[0])).toEqual(['3,00,000', '2,70,000', '2,40,000']);
    expect(v?.lines.find((l) => l.id === 'collateral')?.text).toBe('Collateral with a market value of ₹4,36,226 (now ₹3,00,000), for the security cover.');
    expect(v?.lines.find((l) => l.id === 'wc')?.text).toBe('A working-capital limit of at most ₹18,97,831 (now ₹20,00,000), with no more margin from the promoters.');
  });
  it('reads the loan period back in all, and names one past 180 months (D-UX-174)', () => {
    // 12 months' holiday and 170 monthly instalments: 182 months, 15 years 2 months; the instalments 14 years 2 months.
    expect(periodLine({ ...R, loan: { ...R.loan, moratoriumMonths: '12', instalments: '170' } })).toEqual({
      text: 'Loan period: 15 years 2 months in all: a holiday of 12 months, then 14 years 2 months of instalments.',
      checks: [{ within: false, text: 'Longer than the 180 months lenders commonly allow a small business: a shorter holiday or repayment brings it within.' }] });
    expect(periodLine(R)?.text).toBe('Loan period: 5 years in all: no holiday, 5 years of instalments.');
    expect(periodLine({ ...R, loan: { ...R.loan, instalments: '' } })).toBeUndefined();
  });
});

// The combined plan (MV3) on case R at 70 lakh, the promoters able to bring 12 lakh in all: the levers worked by hand in
// tests/plan.test.ts (a limit 1,19,123 less, a term loan 1,23,260 less, sales 14.3% higher), here in words and written back.
// The sliders open on the figures as typed (OR11d, D-UX-182 retired); the board is read here at the engine's solved plan
// (engine/plan.ts, tests/plan.test.ts), as if each slider were moved to it.
describe('the plan on the board, in words, used and undone', () => {
  const weak: ReportState = { ...R, sales: '70 L', promotersMost: '12 L' };
  const q = planOf(weak), L = (makePlan(inputOf(weak), { promotersMost: 1200000 }) as { levers: typeof AS_TYPED }).levers, b = q && boardOf(q, L);
  it('the steps in order, the promoters within their most, the limits kept', () => {
    expect(q?.levers).toEqual(AS_TYPED);
    expect(planOf(weak, { promoters: 0 })?.levers).toEqual(AS_TYPED);
    expect(L).toEqual({ ...AS_TYPED, wc: 119123, promoters: 123260, sales: 143 });
    expect(b?.steps).toEqual([
      'A working-capital limit of ₹3,80,877 (now ₹5,00,000).',
      'A term loan of ₹23,76,740 (now ₹25,00,000), the promoters bringing the rest.',
      'Sales of ₹80,01,000 in a full first year (now ₹70,00,000), 14.3% higher.']);
    expect([b?.works, b?.verdict, b?.line]).toEqual([true, 'With these changes it meets every default benchmark ratio.', 'Meets every benchmark']);
    expect(b?.promoters).toBe('The promoters bring ₹11,99,999 in all (now ₹8,75,342), within the ₹12,00,000 they can.');
    expect(q?.limits).toMatch(/^The limits kept: the promoters bring at most ₹12,00,000 in all; sales with no limit known/);
    expect(q?.cards.map((c) => c.id)).toEqual(['wc', 'promoters', 'unsecured', 'fixed', 'sales', 'moratorium', 'instalments']);
    expect([b?.moves.sales.move, b?.moves.sales.to, b?.moves.fixed.move]).toEqual(['+14.3%', '₹80,01,000 in a full first year', 'As typed']);
  });
  it('a slider moved back: still misses, named with its shortfall; the most passed is said', () => {
    const c = q && boardOf(q, { ...L, sales: 100 });
    expect(c?.works).toBe(false);
    expect(c?.line).toBe('Misses 1: DSCR in the lowest year');
    expect(c?.still[0]).toMatch(/^DSCR in the lowest year: 1\.1\d in 2026-27, benchmark 1\.25 or more\. Short by ₹[\d,]+ of cash to pay the loan in 2026-27\.$/);
    expect(q && boardOf(q, { ...L, promoters: 200000 }).promoters).toMatch(/: ₹76,7\d\d more than the ₹12,00,000 they can\.$/);
  });
  it('"Use this plan" writes the engine\'s figures, and undo puts back only those still as written', () => {
    const { s, changes } = applyPlan(weak, L);
    expect(changes.map((c) => `${c.label}: ${c.was} → ${c.now}`)).toEqual(['Term loan: 25 L → 23,76,740', 'Working-capital limit: 5 L → 3,80,877', 'Sales: 70 L → 80,01,000']);
    expect(inputOf(s)).toEqual(withLevers(inputOf(weak), L));
    expect(undoPlan(s, changes)).toEqual(weak);
    expect(undoPlan({ ...s, wcLimit: '4 L' }, changes)).toEqual({ ...weak, wcLimit: '4 L' });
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
  ...EMPTY, borrower: 'proprietor', cost: { ...EMPTY.cost, building: '50 L', machinery: '2.5 Cr' },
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
    expect(w.notes[0]).toBe("A stepped instalment is level within each year and rises each new year by up to 10%. The last year's is held to 2 times the first year's at most, until a lender sets its own.");
  });
});

describe('Make it work on the page, used and undone (OR11d)', () => {
  it('on case F: the cause, no way that keeps the loan, and the two smaller loans of fix.ts', () => {
    // The page sends each line's unit (OR6), the piece when none is picked; a word that changes no sum.
    expect(inputOf(FS)).toEqual({ ...F, products: F.products?.map((p) => ({ ...p, unit: 'piece' })) });
    const w = workView(FS)!;
    expect(w.held.map((h) => [h.cause, h.head, h.rows.map((r) => r.id)])).toEqual([['assets', 'The assets wear out faster than the loan is repaid', ['facr']]]);
    expect([w.misses, w.cash, w.amount, w.keep, w.dscrLevel]).toEqual([1, undefined, '₹2,50,00,000', [], '1.25']);
    expect(w.keepNot.map((c) => [c.id, c.still])).toEqual([['price', ['fixed-asset cover']], ['capacity', ['fixed-asset cover']], ['growth', ['fixed-asset cover']], ['cash', ['fixed-asset cover']]]);
    // tests/fix.test.ts by hand: ₹1,11,40,000 over the typed 15 years, or ₹1,72,20,000 over 11.
    expect(w.change.map((c) => [c.head, c.text, c.notes, c.reaches])).toEqual([
      ['Borrow less', 'A term loan of ₹1,11,40,000 (now ₹2,50,00,000).', ['The promoters bring ₹1,37,52,585 more.'], true],
      ['Borrow less and repay in 11 years', 'A term loan of ₹1,72,20,000 (now ₹2,50,00,000), repaid in 11 years instead of 15 years.', ['The promoters bring ₹77,19,705 more.'], true]]);
    expect([w.changeNone, w.changeNot.map((c) => c.id)]).toEqual([undefined, ['wc']]);
  });
  it('Use this writes the way, every level then meets, and the undo gives back the figures as typed', () => {
    const w = workView(FS)!;
    for (const [k, was] of [[0, ['Term loan: 2.5 Cr → 1,11,40,000']], [1, ['Term loan: 2.5 Cr → 1,72,20,000', 'Instalments: 180 → 132']]] as const) {
      const { s, changes } = applyWay(FS, w.change[k]);
      expect(changes.map((c) => `${c.label}: ${c.was} → ${c.now}`)).toEqual(was);
      expect([preview(s).misses, preview(s).needs, workView(s)]).toEqual([undefined, [], undefined]);
      expect(undoPlan(s, changes)).toEqual(FS);
    }
  });
  it('a better margin that moves the share by less than one point is still written (Rahul\'s review of NEW2)', () => {
    // Case R at ₹70,00,000 of sales with a loan of ₹12,00,000: the DSCRs carry it, the interest cover alone misses.
    const t: ReportState = { ...REPORT_HOME, loan: { ...REPORT_HOME.loan, amount: '12,00,000' } };
    const misses = (x: ReportState) => preview(x).checks?.filter((c) => c.verdict === 'misses').map((c) => c.id);
    expect(misses(t)).toEqual(['interestCover']);
    expect(heldOf(preview(t).checks ?? []).map((h) => h.head)).toEqual(['Profit thin against the interest']);
    const margin = workView(t)!.keep.find((c) => c.id === 'variable')!;
    const { s, changes } = applyWay(t, margin);
    expect(changes.map((c) => `${c.label}: ${c.was} → ${c.now}`)).toEqual([`Variable costs (% of sales): 65 → ${margin.change.variablePct}`]);
    expect(margin.change.variablePct).toBeGreaterThan(64);
    expect(misses(s)).toEqual([]);
    expect(undoPlan(s, changes)).toEqual(t);
  });
  it('a card\'s question left open keeps the report provisional; its answer closes it, and the undo takes both back', () => {
    // Case R at ₹70,00,000 (tests/work.test.ts by hand): sales of ₹82,11,000, a plant selling ₹1,41,43,206 running full.
    const sales = workView(REPORT_HOME)!.keep[0];
    expect([sales.head, sales.text, sales.ask?.id, sales.ask?.note]).toEqual(['Sell more', 'Sales of ₹82,11,000 in a full first year (now ₹70,00,000).', 'plantSales',
      'It needs a plant that sells ₹1,41,43,206 a year running full. Use this, and you are asked what yours can sell.']);
    const { s, changes } = applyWay(REPORT_HOME, sales);
    expect(changes.map((c) => c.text ?? `${c.label}: ${c.was} → ${c.now}`)).toEqual(['Sales: 70,00,000 → 82,11,000', 'A question left: What can the plant sell in a year, running full? (₹)']);
    expect([preview(s).misses, preview(s).needs]).toEqual([undefined, [PENDING.plantSales.need]]);
    const a = answerPending(s, '1.5 Cr');
    expect([a.s.pending, a.s.plantSales, preview(a.s).needs, a.changes]).toEqual([undefined, '1.5 Cr', [], []]);
    expect(answerPending(s, 'a lot')).toEqual({ s, changes: [] });
    expect(undoPlan(s, changes)).toEqual(REPORT_HOME);
    // Typed on the card, the plant's sales say whether the way is within it.
    expect(workView({ ...REPORT_HOME, plantSales: '1.5 Cr' })!.keep[0].ask?.note).toBe('Within the plant: it needs ₹1,41,43,206 a year running full.');
  });
  it('the larger plant\'s cost goes to its machinery, beyond the building as typed', () => {
    // 3,00,00,000 for the plant, less the building's 50,00,000: machinery of 2,50,00,000.
    const t: ReportState = { ...FS, cost: { ...FS.cost, machinery: '2 Cr' }, pending: 'plantCost' }, a = answerPending(t, '3 Cr');
    expect([a.s.pending, a.s.plantCost, a.s.cost.machinery]).toEqual([undefined, '3 Cr', '2,50,00,000']);
    expect(a.changes.map((c) => `${c.label}: ${c.was} → ${c.now}`)).toEqual(['Machinery: 2 Cr → 2,50,00,000']);
    expect(undoPlan(a.s, a.changes)).toEqual({ ...t, pending: undefined, plantCost: '3 Cr' });
  });
  // TWIN2 (D-POL-24), the page's words for the way TWIN2's walk drew at 77 L (tests/work.test.ts): 84 instalments, a term
  // of 7 years, 76 beside it; 25 L × 10% ÷ 12 × (84 − 76) ÷ 2 = 83,333.33 less interest. The pair of more sales and a
  // longer repayment no longer repeats the repayment alone: ₹77,92,400 over 72.
  it('a longer repayment in whole years, the fewest beside it with its own button (case R at 77 L)', () => {
    const w = workView({ ...R, sales: '77 L' })!, c = w.change.find((k) => k.id === 'instalments')!;
    expect([c.head, c.text, c.least?.line, c.least?.use, c.least?.change]).toEqual(['A longer repayment',
      '84 instalments, a term of 7 years (now 60 instalments), if the lender agrees.',
      'Shortest that works: 76 instalments, a term of 6 years 4 months, ₹83,333 less interest. Banks write a tenure in whole years.',
      'Use 76 instalments', { instalments: 76 }]);
    expect((2500000 * 0.1 / 12) * (84 - 76) / 2).toBeCloseTo(83333.33, 2);
    expect(w.keep.find((k) => k.id === 'salesLonger')?.text).toBe('Sales of ₹77,92,400 in a full first year (now ₹77,00,000), and 72 instalments (now 60), if the lender agrees.');
  });
});

// Simple mode (D-UX-112) on case P's products, the day being 15-10-2026: sales from January 2027, so the loan is drawn
// this month with a moratorium of 3 months; 4 years to repay (48 EMIs); fixed costs 1,00,000 a month (12,00,000 a year)
// growing 5%; the limit at the loan's rate, worked out: 96,00,000 a year at full running × 60% = 57,60,000; the need
// (22.5 × 57,60,000 − 7.5 × 40,32,000) ÷ 365 = 2,72,219.18 (again: 75% × (3,31,397.26 + 4,73,424.66) − 3,31,397.26),
// below the turnover method's 11,52,000.
describe('simple and expert modes', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date('2026-10-15T10:00:00Z')); });
  afterEach(() => { vi.useRealTimers(); });
  const S: ReportState = {
    ...EMPTY, mode: 'simple', borrower: 'firm', cost: { ...EMPTY.cost, building: '6 L', machinery: '20 L' }, products: P.products, sellFrom: '2027-01',
    variablePct: '70', fixedMonth: '1 L', loan: { ...EMPTY.loan, amount: '20 L', ratePct: '10' }, years: '4', wcBy: 'worked', security: 'neither', doc: P.doc,
  };
  it('Make it work writes whole years to repay in simple mode (OR2, OR11d)', () => {
    const T: ReportState = { ...FS, mode: 'simple', sellFrom: '2026-11', fixed: '', fixedMonth: '10 L', loan: { ...EMPTY.loan, amount: '2.5 Cr', ratePct: '9.3' }, years: '15', wcBy: 'typed', security: 'neither' };
    const { s, changes } = applyWay(T, workView(T)!.change[1]);
    expect(inputOf(T).loan).toEqual(F.loan);
    expect(changes.map((c) => `${c.label}: ${c.was} → ${c.now}`)).toEqual(['Term loan: 2.5 Cr → 1,72,20,000', 'Instalments: 180 → 132']);
    expect([s.years, preview(s).misses]).toEqual(['11', undefined]);
  });
  it('simple mode fills what it assumes, and works the limit out', () => {
    const x = inputOf(S);
    expect(x.loan).toEqual({ amount: 2000000, ratePct: 10, disbursed: '2026-10', moratoriumMonths: 3, instalments: 48, frequency: 'monthly', style: 'emi' });
    expect([x.monthsToStart, x.fixedCosts, x.fixedGrowthPct, x.wcRatePct, x.collateral, x.guarantee]).toEqual([3, 1200000, 5, 10, undefined, undefined]);
    expect(x.wcLimit?.toFixed(2)).toBe('272219.18');
    expect(preview(S).view).toBeDefined();
    expect(assumptionsOf(S).map((a) => a.id).slice(0, 7)).toEqual(['simpleCost', 'simpleFunds', 'simpleDrawn', 'simpleRepaid', 'simpleMoratorium', 'simpleFixedGrowth', 'simpleWcRate']);
    expect(assumptionsOf({ ...S, mode: 'expert' }).map((a) => a.id)).not.toContain('simpleCost');
  });
  it('asks in its own words, and never assumes the backing', () => {
    const n = preview({ ...EMPTY, mode: 'simple' }).needs;
    expect(n).toEqual(expect.arrayContaining(['When you will start selling', 'Repayment period after the holiday', 'Fixed costs a month', 'The working-capital limit: worked out, your own figure, or none', 'What backs the loan besides the project\'s own assets']));
    expect(n.filter((t) => /moratorium|first drawn|limit: its interest|Fixed costs: growth/.test(t))).toEqual([]);
    expect(preview({ ...S, security: undefined }).needs).toEqual(['What backs the loan besides the project\'s own assets']);
    expect(preview({ ...S, sellFrom: '2026-08' }).needs).toEqual(['When you will start selling: the month the loan is first drawn or later']);
    expect(inputOf({ ...S, security: 'cgtmse' }).guarantee).toEqual({ cgtmse: true, concessions: 0 });
    expect(inputOf({ ...S, security: 'neither', collateral: '30 L' }).collateral).toBeUndefined();
    // Property for part, CGTMSE for the rest (OR7): the property's value asked, then both go to the engine.
    expect(preview({ ...S, security: 'hybrid' }).needs).toEqual(['The collateral: its market value, for the part CGTMSE does not guarantee']);
    const h: ReportState = { ...S, security: 'hybrid', collateral: '5 L' }, x = inputOf(h);
    expect([x.collateral, x.guarantee]).toEqual([500000, { cgtmse: true, concessions: 0 }]);
    expect(preview(h).hybrid).toMatch(/^CGTMSE guarantees ₹[\d,]+ of the loans' ₹[\d,]+; the property's ₹5,00,000 backs the rest, set against the term loan first\. Its fee is on that part only\.$/);
    expect(assumptionsOf(h).some((a) => a.id === 'cgtmseHybrid')).toBe(true);
    expect(assumptionsOf({ ...S, security: 'cgtmse' }).some((a) => a.id === 'cgtmseHybrid')).toBe(false);
    const e = withMode(h, 'expert');
    expect([e.cgtmse, e.collateral, withMode(e, 'simple').security]).toEqual([true, '5 L', 'hybrid']);
    expect(withMode({ ...e, cgtmse: false }, 'simple').security).toBe('property');
  });
  it('switching writes the answers into the expert fields and takes them back', () => {
    const e = withMode(S, 'expert');
    expect([e.loan.disbursed, e.loan.moratoriumMonths, e.loan.instalments, e.loan.repayment, e.monthsToStart, e.fixed, e.fixedGrowth, e.wcRate, e.cgtmse])
      .toEqual(['2026-10', '3', '48', 'emi', '3', '12,00,000', '5', '10', false]);
    expect(inputOf(e)).toEqual(inputOf(S));
    const back = withMode(e, 'simple');
    expect([back.sellFrom, back.years, back.fixedMonth, back.loan.disbursed, back.loan.moratoriumMonths, back.fixedGrowth, back.wcRate]).toEqual(['2027-01', '4', '1,00,000', '', '', '', '']);
    expect([inputOf(back), changedOf(back)]).toEqual([inputOf(S), []]);
    const six = withMode({ ...e, loan: { ...e.loan, moratoriumMonths: '6' }, days: { ...e.days, debtors: '45' } }, 'simple');
    expect(changedOf(six)).toEqual(['Days of debtors 45']);
    expect(assumptionsOf(six).map((a) => a.id)).not.toContain('simpleMoratorium');
    const early = withMode({ ...EMPTY, mode: 'simple', borrower: 'firm', loan: { ...EMPTY.loan, ratePct: '10' } }, 'expert');
    expect([early.loan.disbursed, early.loan.repayment, early.loan.moratoriumMonths, early.fixedGrowth, early.wcRate]).toEqual(['', undefined, '', '', '']);
  });
  it('the plan writes simple mode\'s own fields', () => {
    const l = { ...AS_TYPED, fixed: 33, instalments: 7 }, { s, changes } = applyPlan(S, l), want = withLevers(inputOf(S), l);
    expect(changes.map((c) => c.field)).toEqual(['fld-fixedMonth', 'fld-years']);
    expect(inputOf(s).loan.instalments).toBe(want.loan.instalments);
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
    expect(w.rows[1].instalments).toBe(`₹${inr(c.ways[1].first)} a month`);
    expect(w.rows[2].label).toBe('Stepped: rising 10% a year');
    expect(w.notes[0]).toMatch(/^A stepped instalment is level within each year and rises each new year by up to 10%\. The last year's is held to 2 times the first year's at most/);
    const p = w.rows.find((r) => r.proposed);
    expect(p).toBeUndefined();
    // Three ratios miss with each way (six before D-UX-350 took the interest before the first sales to the project's
    // cost and half the depreciation in a first year under 180 days): the way to repay cannot fix them, so it says so.
    expect(w.lead).toBe('3 ratios miss whichever way the loan is repaid: the ways differ in the interest and the instalments. What fixes them is under “Make it work” above.');
    expect(w.rows.every((r) => r.lines.length === 1 && /^Misses /.test(r.lines[0].text))).toBe(true);
    const st = { ...S, loan: { ...S.loan, repayment: 'stepped' as const } };
    expect([inputOf(st).loan.style, repaymentView(st)!.rows.find((r) => r.now)?.value]).toEqual(['stepped', 'stepped']);
    expect(assumptionsOf(st).map((a) => a.id)).not.toContain('simpleRepaid');
    expect(changedOf(st)).toEqual([]);
  });
});

// What a line is sold by (OR6, D-UX-203): the count, the price, the sales table and the document take its words, and the
// figures stay those of the piece; a line kept from before the unit is sold by the piece.
describe('sold by (OR6)', () => {
  it('a line sold by the kg: its words follow, its sums do not move', () => {
    const kg = { ...FS, products: FS.products.map((p) => ({ ...p, unit: 'kg' })) };
    const a = preview(FS), b = preview(kg);
    const values = (p: ReturnType<typeof preview>) => p.view!.tables.find((t) => t.id === 'sales')!.rows.map((r) => r.values);
    expect(values(b).length).toBeGreaterThan(2);
    expect(values(b)).toEqual(values(a));
    expect([row(b, 'sales', 'Kg sold')?.values[0], row(b, 'sales', 'Price a kg')?.values[0]]).toEqual([row(a, 'sales', 'Pieces sold')?.values[0], row(a, 'sales', 'Price a piece')?.values[0]]);
    expect(preview({ ...kg, products: [{ ...kg.products[0], price: '' }] }).needs).toContain('Sales, line 1: the price a kg');
    const pk = { ...P, products: P.products.map((p) => ({ ...p, unit: 'kg' })) };
    expect(docText(reportDoc(pk, preview(pk), TODAY)!)).toContain('2,500 kg a month of roasted chana; 1,500 kg a month of roasted peanuts');
    expect(docText(reportDoc(pk, preview(pk), TODAY)!)).toContain('₹200 a kg, roasted chana');
  });
  it('every unit has its words, and an unknown or missing one is the piece', () => {
    expect(SOLD_BY.map((u) => u.id)).toEqual(['piece', 'kg', 'tonne', 'litre', 'metre', 'sqft', 'hour', 'day', 'job', 'month']);
    expect([soldBy().id, soldBy('furlong').id, soldBy('hour').per]).toEqual(['piece', 'piece', 'an hour']);
  });
});

// Check and confirm (OR8, the owner's O13): what was collected, read back from the engine's input and its tables' words.
// Case P's cost and finance lines are its tables' own (nothing added up on the page); the rest as typed, the capacity
// use by year from the profit and loss (60, 70, 80 by default, the last held). Case S's worked limit is the 2,72,219.18
// worked by hand above.
describe('check and confirm (OR8)', () => {
  const S: ReportState = {
    ...EMPTY, mode: 'simple', borrower: 'firm', cost: { ...EMPTY.cost, building: '6 L', machinery: '20 L' }, products: P.products, sellFrom: '2027-01',
    variablePct: '70', fixedMonth: '1 L', loan: { ...EMPTY.loan, amount: '20 L', ratePct: '10' }, years: '4', wcBy: 'worked', security: 'neither', doc: P.doc,
  };
  const lines = (s: ReportState) => Object.fromEntries(checkOf(s, preview(s)).map((g) => [g.id, g.lines.map((l) => `${l.label}: ${l.value}`)]));
  it('reads back case P, its cost and finance from the tables', () => {
    const p = preview(P), g = lines(P), table = (id: string) => p.view!.tables.find((t) => t.id === id)!.rows.map((r) => `${r.label}: ₹${r.values[0]}`);
    expect(g.business).toEqual(['Who the borrower is: Partnership firm or LLP', 'A government scheme: PMEGP', 'What backs the loan: The project’s own assets only']);
    expect(g.cost).toEqual(table('cost'));
    expect(g.cost.at(-1)).toBe('Total cost of the project: ₹30,63,903');
    expect(g.finance).toEqual(table('finance'));
    expect(g.loan).toEqual(['Interest rate: 10% a year', 'Loan period: 4 years 6 months in all: a holiday of 6 months, then 4 years of instalments', 'How it is repaid: Equal principal every month']);
    expect(g.sales).toEqual(['Roasted chana: 2,500 pieces a month at full running, at ₹200 a piece', 'Roasted peanuts: 1,500 pieces a month at full running, at ₹200 a piece',
      'Use of the capacity: 60% in 2026-27, 70% in 2027-28, 80% from 2028-29']);
    expect(g.costs).toEqual(['Materials and other variable costs: 70% of sales', 'Fixed costs: ₹12,00,000 in a full first year', 'Fixed costs: growth a year: 5%']);
    expect(g.wc).toEqual(['The working-capital limit: ₹3,00,000, as typed', 'Its interest rate: 11% a year']);
  });
  it('reads back simple mode: the fixed costs a month, the limit worked out, what backs the loan', () => {
    const g = lines(S);
    expect(g.business[2]).toBe('What backs the loan: The project’s own assets only');
    expect(g.loan[2]).toBe('How it is repaid: EMI every month');
    expect(g.costs).toEqual(['Materials and other variable costs: 70% of sales', 'Fixed costs: ₹1,00,000 a month']);
    expect(g.wc).toEqual(['The working-capital limit: ₹2,72,219, worked out', 'Its interest rate: 10% a year']);
    expect(lines({ ...S, security: 'hybrid', collateral: '8 L' }).business.slice(2)).toEqual(['What backs the loan: Property for part, CGTMSE for the rest', 'The collateral’s market value: ₹8,00,000']);
    expect(lines({ ...S, wcBy: 'none' }).wc).toEqual(['The working-capital limit: None needed']);
    expect(lines({ ...S, scheme: 'mudra', loan: { ...S.loan, amount: '5 L' }, wcBy: 'typed', wcLimit: '1 L' }).business[2]).toBe('What backs the loan: A CGFMU guarantee, under Mudra, with no collateral');
  });
  it('reads back the first page’s facts, a needed one not given said so, one that may be left out only once typed (D-UX-216)', () => {
    expect(lines(P).document).toEqual(['Business’s name: Meera Foods', 'What the business does: Roasted snacks', 'Business’s address: Example village, Nashik']);
    expect(lines({ ...S, doc: { name: '', activity: '', address: '', lender: 'Example Bank, Pune', preparedBy: '' } }).document)
      .toEqual(['Business’s name: Not given yet', 'What the business does: Not given yet', 'Business’s address: Not given yet', 'Lender: Example Bank, Pune']);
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
  // O3: case R's loan already running (tests/dscr-running.test.ts, worked by hand: ₹6,00,000 at 12% from April 2025,
  // 36 equal monthly principal): 37,000 and 13,000 of interest, 2,00,000 of principal in each of the first two years.
  it('a loan already running, by its terms: its interest and principal named apart on the page and the paper', () => {
    const E5 = { ...E, products: [{ name: 'Boxes', units: '50,000', price: '20.8333333', unit: '' }] }, run = { ...E, products: [{ name: 'Boxes', units: '50,000', price: '20.8333333', unit: '' }], running: [{ amount: '6,00,000', rate: '12', taken: '2025-04', tenure: '36', holiday: '0', repayment: 'monthly' as const }] };
    const p = preview(run);
    expect(p.needs).toEqual([]);
    expect(row(p, 'pl', 'Less: interest on loans already running')?.values.slice(0, 3)).toEqual(['37,000', '13,000', '0']);
    expect(row(p, 'pl', 'Less: interest on the new term loan')).toBeDefined();
    expect(row(p, 'pl', 'Less: interest on the term loan')).toBeUndefined();
    expect(assumptionsOf(run).map((a) => a.id)).toContain('runningOutside');
    expect(assumptionsOf(E).map((a) => a.id)).not.toContain('runningOutside');
    // An expansion's paper lists its own earnings among the money that meets the cost (it threw before, O3).
    expect(docText(reportDoc(E5, preview(E5), TODAY)!)).toMatch(/The business’s own earnings \| /);
    const text = docText(reportDoc(run, p, TODAY)!);
    expect(text).toMatch(/Interest on loans already running \| 0\.37 \| 0\.13 /);
    expect(text).toMatch(/Instalments of loans already running \| 2\.00 \| 2\.00 /);
    expect(preview({ ...run, running: undefined }).needs).toContain('Loans already running: none, or each by its terms');
  });
});

// Fix it for me (FIX1, D-UX-351) on fictional Sample Metals (tests/fixtures/solve-part-year.json), typed as text. The
// plans are engine/solve.ts's, worked by hand in tests/solve.test.ts: Earn more is the use at 85% in every year with the
// price at ₹251.25; Balanced is a loan of ₹56,33,000, a limit of ₹17,00,000, 54 instalments and the use from 80.6%; Borrow
// less leaves interest cover short in the part first year, so it is not offered. What the promoters bring more is read
// here a second way: the project's cost less the term loan, after against before.
const SM: ReportState = {
  ...EMPTY, borrower: 'firm', cost: { ...EMPTY.cost, building: '30 L', machinery: '60 L', furniture: '5 L', preliminary: '2 L' },
  loan: { amount: '75 L', ratePct: '11', disbursed: '2026-06', moratoriumMonths: '6', instalments: '72', repayment: 'monthly' },
  products: [{ name: 'Castings', units: '10,000', price: '250' }], monthsToStart: '7', utilisation: '50, 65, 80', priceGrowth: '0',
  variablePct: '68', fixed: '36 L', fixedGrowth: '5', days: { stock: '30', debtors: '45', creditors: '30' }, wcLimit: '20 L', wcRate: '11.5',
};
describe('Fix it for me on the page (FIX1)', () => {
  const own = (s: ReportState) => { const r = projectReport(inputOf(s)) as Report; return r.projectCost - (inputOf(s).loan.amount as number); };
  it('types the fixture: the same sales, profit and cash in every year', () => {
    const fig = (x: ReportInput) => (projectReport(x) as Report).years.map((y) => [y.sales, y.pat, y.cash].map((n) => n.toFixed(2)));
    expect(fig(inputOf(SM))).toEqual(fig(SAMPLE.input as ReportInput));
    expect([preview(SM).misses, preview(SM).runsOut]).toEqual(['Misses 6 of 8 benchmarks: current ratio, total outside liabilities ÷ tangible net worth, term loan ÷ tangible net worth (debt-equity), average DSCR, DSCR in the lowest year and interest cover.', '2026-27']);
  });
  it('offers the plans that pass, each move as was → becomes', () => {
    const v = solvedOf(SM)!;
    expect(v.nearest).toBeUndefined();
    expect(v.plans.map((c) => [c.id, c.title, c.lines, c.passes, c.counts])).toEqual([
      ['earnMore', 'Earn more', ['Use of the capacity by year: 50%, 65%, 80% → 85%, 85%, 85%', 'Price: ₹250 → ₹251.25'], 'Passes all 8 checks, and cash never runs out', 'Before: 2 of 8. Now: 8 of 8.'],
      ['balanced', 'Balanced', ['Term loan: ₹75,00,000 → ₹56,33,000', 'Working-capital limit: ₹20,00,000 → ₹17,00,000', 'Instalments: 72 → 54, a term of 5 years', 'Use of the capacity by year: 50%, 65%, 80% → 80.6%, 85%, 85%'], 'Passes all 8 checks, and cash never runs out', 'Before: 2 of 8. Now: 8 of 8.']]);
    for (const c of v.plans) {
      const more = Math.ceil(own(applySolution(SM, c).s) - own(SM) - 1e-6);
      expect(c.brings).toBe(`You bring ₹${inr(more)} more.`);
    }
  });
  it('Use this plan writes the figures as typed text, every check then passes, and the undo gives back the answers', () => {
    const v = solvedOf(SM)!;
    const wrote = v.plans.map((c) => {
      const { s, changes } = applySolution(SM, c), p = preview(s);
      expect([p.misses, p.short, p.checks?.filter((k) => k.verdict !== 'meets').length]).toEqual([undefined, undefined, 0]);
      expect(undoPlan(s, changes)).toEqual(SM);
      return changes.map((k) => `${k.label}: ${k.was} → ${k.now}`);
    });
    expect(wrote).toEqual([['Use of the capacity: 50, 65, 80 → 85, 85, 85', 'Price, Castings: 250 → 251.25'],
      ['Use of the capacity: 50, 65, 80 → 80.6, 85, 85', 'Term loan: 75 L → 56,33,000', 'Instalments: 72 → 54', 'Working-capital limit: 20 L → 17,00,000']]);
  });
  it('keeps within the most the promoters can bring, and names what the nearest leaves short when none passes', () => {
    // The promoters bring ₹26,81,250 now (the cost of ₹1,01,81,250 less the loan); Earn more asks ₹11,59,555 more.
    expect(solvedOf({ ...SM, promotersMost: '40 L' })?.plans.map((c) => [c.id, c.brings])).toEqual([['earnMore', 'You bring ₹11,59,555 more.']]);
    expect(solvedOf({ ...SM, promotersMost: '35 L' })).toEqual({ plans: [], nearest: { still: [{ text: 'Interest cover stays short', field: 'fld-utilisation', box: 'Use of the capacity' }] } });
    const none = solvedOf({ ...SM, variablePct: '97' })!;
    expect(none.plans).toEqual([]);
    expect(none.nearest?.still.every((t) => /^[A-Z].* stays short$|^Cash still runs out in 20\d\d-\d\d$/.test(t.text) && t.field.startsWith('fld-') && !!t.box)).toBe(true);
    expect(none.nearest?.still.length).toBeGreaterThan(0);
  });
  it('gives none when every check already passes or the figures are not all there', () => {
    expect(solvedOf(applySolution(SM, solvedOf(SM)!.plans[0]).s)).toEqual({ plans: [], nearest: { still: [] } });
    expect(solvedOf({ ...SM, fixed: '' })).toBeUndefined();
  });
});
