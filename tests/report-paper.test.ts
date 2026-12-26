/**
 * The project report's paper made from the report factory's tree (PAPER2a: site/src/report/paper.ts), on the page's
 * worked example (tests/report-example.test.ts works its first year by hand: sales 79,20,000, debt service 4,58,936,
 * DSCR 2.29). Its cash available is 10,52,744.03 with the limit at 75% of the working-capital requirement (D-POL-86; it
 * was 10,60,357.64 while the limit left the creditors out of the share): worked again below, by hand and by `byHand`.
 * The three files are read back by readers written by others.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { docText } from '../site/src/doc/doc';
import { answerRows } from '../site/src/report/answers';
import { docxOf } from '../site/src/doc/docx';
import { pdfOf } from '../site/src/doc/pdf';
import { xlsxOf } from '../site/src/doc/xlsx';
import { fileName, pageDoc, reportDoc, reportLevels, treeInput } from '../site/src/report/document';
import { reportExample } from '../site/src/report/example';
import { EMPTY, assumptionsOf, inputOf, preview } from '../site/src/report/model';
import { ASSUMED_SET, projectReport, type Report } from '../engine/report';
import { composeReport } from '../engine/report-compose';
import { shown, textOf } from '../site/src/report/paper';
import { SITE_NAME } from '../site/src/site';
import { lakhFigures, shortFigures } from './chart-sources';
import DATA from '../engine/data/report.json';
// The stated assumptions printed whole (DSCR8d) quote the law's own limits from the shared defaults (taxedAsBooked).
import DEFAULTS from '../engine/data/defaults.json';
import { docxLines, formulaParts, pdfPages, workbook } from '../scripts/read-doc.mjs';

const TODAY = '2026-10-15', MADE = new Date('2026-10-15T10:00:00Z');

/**
 * The worked example year by year from first principles, never through the engine (rule 15). On the fake day,
 * 15-10-2026: ₹18,00,000 at 10% drawn in October 2026, 6 months' holiday with its interest paid, then 60 EMIs from
 * April 2027; sales from April 2027, 5,000 a month × ₹220 × use 60, 70, 80, 80, 80%; variable costs 68%; fixed costs
 * 12,00,000 growing 5% a year; the working-capital limit 75% of the requirement, debtors + stock − creditors, 30 days each
 * of sales, of variable costs and of variable costs (D-POL-86): 0.75 × 6,50,958.90 = 4,88,219.18, at 10%; a firm's
 * 31.2% tax. The holiday's interest, 18,00,000 × 10% ÷ 12 × 6 = 90,000, goes into the building (6,00,000 at 10%) and
 * the machinery (20,00,000 at 15%) by their cost (D-POL-47): 6,20,769.23 and 20,69,230.77, written down from there;
 * 2027-28 is a full year, so the books and the tax charge the same. Cash available = PAT + depreciation + term-loan
 * interest.
 */
const byHand = () => {
  const q = 10 / 1200, emi = (1800000 * q) / (1 - (1 + q) ** -60), limit = 0.75 * ((7920000 * 30) / 365 + (7920000 * 0.68 * 30) / 365 - (7920000 * 0.68 * 30) / 365);
  let left = 1800000, building = 600000 + (90000 * 6) / 26, machinery = 2000000 + (90000 * 20) / 26;
  return [0.6, 0.7, 0.8, 0.8, 0.8].map((use, k) => {
    const sales = 5000 * 12 * use * 220, pbdit = sales * 0.32 - 1200000 * 1.05 ** k;
    let interest = 0;
    for (let m = 0; m < 12; m++) { const i = left * q; interest += i; left -= emi - i; }
    const dep = building * 0.1 + machinery * 0.15;
    building *= 0.9; machinery *= 0.85;
    const wc = limit * (use / 0.6) * 0.1, pbt = pbdit - dep - interest - wc, tax = pbt * 0.312;
    return { sales, pbdit, dep, interest, wc, pbt, available: pbt - tax + dep + interest, service: 12 * emi, bepPct: ((1200000 * 1.05 ** k + dep + interest + wc) / (sales * 0.32)) * 100 };
  });
};

describe('the project report’s paper, from the tree (PAPER2a)', () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-10-15T12:00:00')); });
  afterEach(() => { vi.useRealTimers(); });
  const made = () => { const s = reportExample(), p = preview(s); return { s, p, doc: reportDoc(s, p, TODAY)! }; };

  it('the worked example: complete, numbered and versioned, every chapter and Annex A in the tree’s order', () => {
    const { doc } = made(), sections = doc.parts.map((x) => x.section).filter(Boolean);
    expect(doc.mark).toBeUndefined();
    expect(doc.footer).toBe('Prepared using Arthaganit · 15-10-2026');
    // What the paper was made from, once, under "Basis of preparation" in the last chapter; never on the footer (REC1 review).
    const close = doc.parts.find((x) => x.section?.startsWith('13. '))!.blocks.map((b) => ('text' in b ? b.text : ''));
    expect(close.indexOf('Basis of preparation')).toBeGreaterThan(-1);
    expect(close[close.indexOf('Basis of preparation') + 2]).toMatch(/^Version reference: particulars [0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}; rules and wording [0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}\. /);
    expect(sections.slice(0, 3)).toEqual(['Project at a glance', 'Financial summary', '1. Promoter and enterprise']);
    expect(sections).toContain('13. Statutory approvals and declaration');
    expect(sections.filter((x) => x!.startsWith('Annexure '))).toEqual(['A · Projected statement of profit and loss', 'B · Projected balance sheet', 'C · Projected cash flow statement', 'D · Debt service coverage computation', 'E · Projected financial ratios and basis of computation', 'F · Working-capital assessment', 'G · Term loan repayment schedule', 'H · Machines and photographs'].map((x) => `Annexure ${x}`));
    const text = docText(doc);
    expect(text).not.toMatch(/undefined|NaN|\{|\}|Still to be written/);
  });

  // Rahul, 29-11-2026, listed the assumptions once, in Annex A, continued; D-DOC-36 (14-12-2026) keeps them on the page.
  it('chapter 11 keeps the owners’ own figures and marks what is assumed; no paper lists the assumptions (D-DOC-36)', () => {
    const base = reportExample();
    // The example's days and use of the capacity cleared: both are then assumed.
    const s = { ...base, days: EMPTY.days, utilisation: EMPTY.utilisation }, p = preview(s), doc = reportDoc(s, p, TODAY)!;
    const ids = assumptionsOf(s, p.taxYears).map((a) => a.id);
    expect(ids).toEqual(expect.arrayContaining(['days', 'utilisation', 'wcUsed', 'drawings', 'tax']));
    const part = (start: string) => docText({ ...doc, parts: doc.parts.filter((x) => x.section?.startsWith(start)) });
    const ch11 = part('11. '), annex = part('Annex A, continued');
    expect(ch11).toContain('The projections rest on the assumptions below, each with its value and its basis');
    expect(ch11).not.toMatch(/listed in one place|Annex A, continued|Assumed \(|Assumed: none given|Fully used|None: the profits stay|Paid in the year it falls due|A common level|rarely runs full/);
    expect(ch11.match(/\| Assumed$/gm)).toHaveLength(2);
    for (const a of assumptionsOf(s, p.taxYears)) expect(docText(doc)).not.toContain(`${a.what}: ${a.shown}.`);
    expect(annex).not.toContain('Assumed until changed');
  });

  it('holds no figure the tree, the page or the user did not give (rule 12)', () => {
    const { s, p, doc } = made(), text = docText(doc);
    const sources = [JSON.stringify(composeReport(treeInput(s, p, TODAY))), JSON.stringify(p), JSON.stringify(s), JSON.stringify(answerRows(s)), JSON.stringify(DATA), JSON.stringify(DEFAULTS), SITE_NAME, ...shortFigures(doc), ...lakhFigures(doc)].join('\n');
    const figures = text.replace(/\b[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}\b/g, '').replace(/^(?:\d+\.)+\d* |^\d+ (?=[A-Z])|Chapter \d+|^A\.\d+ /gm, '').match(/\d+(?:,\d+)*(?:\.\d+)?/g) ?? [];
    expect(figures.length).toBeGreaterThan(500);
    expect(figures.filter((f) => !sources.includes(f))).toEqual([]);
  });

  it('how far from the benchmark (DSCR8d): the break points and all borrowings, worked again by hand, in the brief and section 6', () => {
    const { s, p, doc } = made(), r = projectReport(inputOf(s)) as Report, b = p.readings!.breaks!, a = p.readings!.all!;
    // The first year by hand (as `byHand` above): PBDIT 79,20,000 × 32% − 12,00,000 = 13,34,400; depreciation 10% ×
    // 6,20,769.23 + 15% × 20,69,230.77 = 62,076.92 + 3,10,384.62 = 3,72,461.54 (no preliminary written off now: the
    // holiday's interest is in the assets); term-loan interest in the 12 EMIs 4,58,936.17 − the principal repaid,
    // 23,244.68 × ((1 + q)^12 − 1) ÷ q = 2,92,082.62, so 1,66,853.55; working-capital interest 48,821.92. PBT 7,46,262.99,
    // tax 31.2% 2,32,834.05; cash available 5,13,428.94 + 3,72,461.54 + 1,66,853.55 = 10,52,744.03; debt service
    // 4,58,936.17; the benchmark 1.25.
    // Headroom: 10,52,744.03 − 1.25 × 4,58,936.17 = 10,52,744.03 − 5,73,670.21 = 4,79,073.82.
    // PBDIT may fall by the headroom over what a rupee of PBDIT leaves after a firm's 31.2% tax, the year staying taxed:
    // 4,79,073.82 ÷ 0.688 = 6,96,328.23; 6,96,328.23 ÷ 13,34,400 = 52.2%.
    const y1 = byHand()[0];
    expect([y1.pbdit, y1.dep, y1.interest, y1.wc, y1.available, y1.service].map((v) => v.toFixed(2))).toEqual(['1334400.00', '372461.54', '166853.55', '48821.92', '1052744.03', '458936.17']);
    expect(b.fy).toBe('2027-28');
    expect(Math.abs(b.n.headroom - (1052744.03 - 1.25 * 458936.17))).toBeLessThan(0.02);
    expect(Math.abs(b.n.pbdit! - (1052744.03 - 1.25 * 458936.17) / (1 - 0.312))).toBeLessThan(0.02);
    expect([b.headroom, b.pbdit, b.rate]).toEqual(['about ₹4.79 lakh', { by: 'about ₹6.96 lakh', way: 'fall', pct: '52.2%' }, { beyond: '20.00 percentage points' }]);
    expect(b.tax).toBeUndefined(); // the report taxes by who runs it, never a flat rate (taxBy)
    // "Beyond 20 points" worked a second way (rule 15, review of #327): at 10% + 20 = 30% the EMI by its closed form,
    // L × q ÷ (1 − (1 + q)^−60) with q = 0.30 ÷ 12 = 0.025, is 58,236, so a year's 12 instalments are 6,98,834. A higher
    // rate never lowers cash available (the interest is added back; only its tax saving changes, and that only adds),
    // so each counted year's DSCR at 30% is at least its cash available today over 6,98,834: the lowest, 2027-28's
    // 10,52,744.03 ÷ 6,98,834 = 1.51, clears 1.25. The closed form is checked first on today's rate: 12 × EMI at 10% = 4,58,936.
    const emi = (rate: number) => { const q = rate / 1200; return (1800000 * q) / (1 - (1 + q) ** -60); };
    expect(Math.abs(12 * emi(10) - 458936)).toBeLessThan(1);
    expect(r.years.map((y) => y.fy)).toEqual(['2027-28', '2028-29', '2029-30', '2030-31', '2031-32']);
    expect(r.years.every((y) => Math.abs((y.service as number) - 12 * emi(10)) < 1)).toBe(true);
    expect(Math.abs(12 * emi(30) - 698834)).toBeLessThan(1);
    expect(Math.min(...r.years.map((y) => (y.available as number) / (12 * emi(30))))).toBeGreaterThan(1.25);
    // Over all borrowings: the limit's interest (₹4,88,219.18 at 10% = 48,821.92) added to both sides. The lowest year by
    // hand, (10,52,744.03 + 48,821.92) ÷ (4,58,936.17 + 48,821.92) = 11,01,565.95 ÷ 5,07,758.09 = 2.1695; the average a
    // second way, from the report's own years rather than the plan run again: their totals, the interest added to both.
    expect(Math.abs(a.n.lowest - 1101565.95 / 507758.09)).toBeLessThan(0.0001);
    const sum = (k: 'available' | 'service') => r.years.reduce((t, y) => t + (y[k] as number) + y.wcInterest, 0);
    expect(a.n.average).toBeCloseTo(sum('available') / sum('service'), 6);
    expect([a.average, a.lowest, a.lowestYear]).toEqual(['2.65', '2.17', '2027-28']);
    const lines = docText(doc).split('\n'), old = docText(pageDoc(s, p, TODAY)!).split('\n');
    // The paper in its own voice (D-UX-455); the page's paper keeps the website's words for the same figures.
    for (const [t, needs, all] of [[lines, 'above the cash required for a DSCR of 1.25', 'DSCR on all borrowings, including working capital'], [old, 'above the cash 1.25 needs', 'Over all borrowings, working capital too']] as const) {
      expect(t).toContain(`Headroom in 2027-28: about ₹4.79 lakh ${needs}`);
      expect(t).toContain('Profit can fall by: about ₹6.96 lakh 52.2%, in 2027-28');
      expect(t).toContain('Interest rate can rise by: more than 20.00 percentage points before a year falls to 1.25');
      expect(t.find((l) => l.startsWith(`${all}: average 2.65; minimum 2.17, in 2027-28. `))).toBeDefined();
    }
    expect(lines.indexOf('Against the benchmark')).toBeGreaterThan(lines.indexOf('Proposal'));
    expect(lines.indexOf('Against the benchmark')).toBeLessThan(lines.lastIndexOf('1. Promoter and enterprise'));
    expect(old[old.indexOf('6.2 How far from the benchmark') - 1]).toMatch(/^DSCR \(A ÷ B\) \| 2\.29 \| /);
  });

  // DSCR8d printed every stated assumption whole; D-DOC-36 (Rahul, 14-12-2026) keeps them on the page, in either paper.
  it('no stated assumption on either paper, and never a site instruction or a file (D-DOC-36)', () => {
    const { s, p, doc } = made();
    for (const t of [docText(doc), docText(pageDoc(s, p, TODAY)!)]) {
      expect(t).not.toContain(`Assumed until changed, as set on ${ASSUMED_SET}`);
      expect(t).not.toContain('Drawings and dividends: None: the profits stay in the business.');
      expect(t.split('\n').filter((l) => /\btype\b|expert mode|D-[A-Z]+-\d|\.json|docs\//i.test(l))).toEqual([]);
    }
  });

  it('the first year as worked by hand, in Annex A and on the chart of chapter 8', () => {
    const lines = docText(made().doc).split('\n');
    expect(lines.find((l) => l.startsWith('Sales | 79,20,000 | '))).toBeDefined();
    // 10,52,744.03 by hand (the break points' test above, and `byHand`), and 4,58,936.17. The paper prints the cast
    // (CAST2): each total the sum of its printed lines, in A.4 and A.5 alike: profit after tax 5,13,428 + depreciation
    // 3,72,462 + interest 1,66,854 = 10,52,744; principal 2,92,083 + interest 1,66,854 = 4,58,937.
    expect(byHand()[0].available.toFixed(2)).toBe('1052744.03');
    expect(lines.filter((l) => l.startsWith('Cash available (A) | 10,52,744 | '))).toHaveLength(2);
    expect(lines.filter((l) => l.startsWith('Debt service (B) | 4,58,937 | '))).toHaveLength(2);
    // From 2028-29 the limit grows with the sales it funds (CONV3): 48,821.92 of its interest × 7/6, then × 8/6, so the
    // profit after tax by hand (`byHand`: PBT less 31.2%) is 8,14,506.87, 11,10,492.36, 11,17,263.42 and 11,20,630.57.
    expect(lines).toContain('Profit after tax | 5,13,428 | 8,14,508 | 11,10,492 | 11,17,263 | 11,20,631 | 46,76,322');
    expect(lines.find((l) => l.startsWith('DSCR (A ÷ B) | 2.29 | '))).toBeDefined();
    expect(lines).toContain('2027-28: 2.29 | Benchmark 1.25');
  });

  it('at a glance (GLANCE1): a page after the cover, the DSCR and the profit and loss a bar a year, the returns, read back from all three files', async () => {
    // REV46: page 1 is the case as asked, page 2 the findings, where the glance block sits.
    const { doc } = made(), at = doc.parts.find((x) => x.section === 'Financial summary')!;
    expect(doc.parts.map((x) => x.section).indexOf('Project at a glance')).toBe(1);
    const g = at.blocks.find((b) => b.kind === 'glance');
    if (g?.kind !== 'glance') throw new Error('no glance');
    const d = g.glance.dscr!, pl = g.glance.pl!, y1 = byHand()[0];
    // By hand (`byHand`): cash available 10,52,744.03 over debt service 4,58,936.17 = 2.2939; the cast prints 10,52,744
    // and 4,58,937 (CAST2). Sales 5,000 × 12 × 60% × 220 = 79,20,000; PBDIT 79,20,000 × 32% − 12,00,000 = 13,34,400.
    expect([y1.available.toFixed(2), y1.service.toFixed(2), (y1.available / y1.service).toFixed(2)]).toEqual(['1052744.03', '458936.17', '2.29']);
    // The bars in lakh (UX-43.10): 10,52,744 and 4,58,937 are 10.53 and 4.59 lakh, two places where one would print two years alike.
    expect(d.rows[0]).toMatchObject({ label: '2027-28', cashText: '10.53', dueText: '4.59', ratio: '2.29' });
    // From 2028-29 the limit grows with the sales it funds (CONV3), its interest × 70 ÷ 60, then × 80 ÷ 60.
    expect(d.rows.map((r) => r.ratio)).toEqual(['2.29', '2.77', '3.24', '3.09', '2.94']);
    expect([y1.sales, y1.pbdit]).toEqual([7920000, 1334400]);
    // In lakh, as the largest sales (1,05,60,000) are 105.6 lakh, under ten crore (UX-43.10): 79,20,000 ÷ 1,00,000 = 79.20;
    // 13,34,400 is 13.34 and 5,13,428 is 5.13, two places as one would print two different years alike. The full rupees stay in the Word and Excel copies and in what is read aloud.
    expect(pl.rows[0]).toMatchObject({ label: '2027-28', salesText: '79.20', ebitdaText: '13.34', patText: '5.13' });
    expect(g.glance.spoken).toContain('2027-28: sales ₹79,20,000, EBITDA ₹13,34,400, profit after tax ₹5,13,428');
    // Each bar is the sales, cut whole: its parts and the profit after tax add back to the sales in every year (a
    // second route to the statement's own sum, from the parts the bar is drawn of).
    for (const r of pl.rows) expect(r.parts.reduce((a, x) => a + x.value, 0) + r.pat).toBeCloseTo(r.sales, 6);
    // The returns: net margin 5,13,428 ÷ 79,20,000 = 6.48%; operating margin 13,34,400 ÷ 79,20,000 = 16.85%; break-even 70.6% (`byHand`).
    const text = docText({ ...doc, parts: [at] }).split('\n');
    expect(text.find((l) => l.startsWith('Net profit margin | '))).toMatch(/^Net profit margin \| 6\.5 \| /);
    expect(text.find((l) => l.startsWith('Operating margin (EBITDA) | '))).toMatch(/^Operating margin \(EBITDA\) \| 16\.8 \| /);
    expect(text.find((l) => l.startsWith('Break-even, share of sales | '))).toMatch(/^Break-even, share of sales \| 70\.6 \| /);
    // Per cent is said once, in the table's head (Rahul, 22-12-2026).
    expect(text).toContain('Ratio (%) | 2027-28 | 2028-29 | 2029-30 | 2030-31 | 2031-32');
    // D-DOC-41 (Rahul, 22-12-2026): Project at a glance is the one page after the cover, the key ratios and the key
    // observations on it; the financial summary has no page of its own on paper (its drawn DSCR and profit bars are the
    // Excel copy's), and chapter 1 runs on, on the glance's spill or the next page.
    const pages = await pdfPages(pdfOf(doc, MADE)), first = pages.findIndex((x) => x.includes('\nProject at a glance\n'));
    expect(first).toBe(1);
    expect(pages[first]).toMatch(/Key ratios/);
    expect(pages[first]).toMatch(/Key observations/);
    expect(pages.join('\n')).not.toMatch(/\nFinancial summary\n/);
    expect(pages.slice(first + 1, first + 3).join('\n')).toMatch(/\n01 Promoter and enterprise\n/);
    // The screen's two charts print once each on paper (UX-96.3, D-DOC-27): the profit and loss in its chapter, the DSCR in
    // the coverage chapter, with the figures of the page's own drawing; never again on page 2.
    expect(pages[first]).not.toMatch(/year-wise ₹ lakh/);
    const all = pages.join('\n');
    for (const title of ['DSCR, year-wise', 'Profit and loss, year-wise']) expect(all.split(`\n${title}`), title).toHaveLength(2);
    const drawn = all.split('\nDSCR, year-wise')[1].slice(0, 400);
    for (const r of d.rows) expect(drawn).toContain(r.ratio!);
    expect(all).toContain(`Cash available (A) ${d.rows.map((r) => r.cashText).join(' ')}\n`);
    expect(all).toContain(`EBITDA ${pl.rows.map((r) => r.ebitdaText).join(' ')}\n`);
    // PDF-REDESIGN §3: no statement twice; the profit and loss prints once, in its annexure, not again in brief on the glance.
    expect(pages.join('\n')).not.toMatch(/Profit and loss in brief/);
    // The annual statements print in lakh to two places (D-DOC-41): 79,20,000 is 79.20, 5,13,428 is 5.13 (`byHand`:
    // 7920000 ÷ 100000 = 79.2; 513428 ÷ 100000 = 5.13428); the exact rupees are the Excel copy's.
    expect(pages.join('\n')).toMatch(/\nSales 79\.20 92\.40 105\.60 /);
    expect(pages.join('\n')).toMatch(/\nProfit after tax 5\.13 /);
    expect(pages.join('\n')).toMatch(/Annual statements are in ₹ lakh, rounded to two decimals; exact rupee totals are in the Excel\s+workbook\./);
    expect(pages.join('\n')).toMatch(/Return on capital employed \(ROCE\) /); // the returns once, with the ratios
    const { lines } = await docxLines(docxOf(doc, MADE));
    expect(lines.find((l) => l.startsWith('Profit after tax | 5.13 | '))).toBeDefined();
    const sheet = (await workbook(xlsxOf(doc, MADE))).find((x: { sheet: string }) => x.sheet === 'Financial summary');
    expect(sheet?.data.some((row: unknown[]) => row[0] === 'Sales' && row[1] === 7920000)).toBe(true);
  }, 30_000);

  it('the loan month by month in Annexure E, worked by hand; the year by year only once, as its annual summary (PAPER2a review)', () => {
    const { doc } = made(), lines = docText(doc).split('\n');
    // ₹18,00,000 at 10% over 60 months: EMI 38,244.68 (tests/report-example.test.ts); the first month's interest
    // 18,00,000 × 10% ÷ 12 = 15,000, principal 38,244.68 − 15,000 = 23,244.68, balance 17,76,755.32; the last month's
    // interest 37,928.61 × 10% ÷ 12 = 316.07, and nothing left.
    expect(lines).toContain('Monthly loan amortisation');
    expect(lines).toContain('Apr 2027 | 1 | 18,00,000 | 15,000 | 23,245 | 38,245 | 17,76,755');
    expect(lines).toContain('Mar 2032 | 60 | 37,929 | 316 | 37,929 | 38,245 | 0');
    expect(lines.filter((l) => /^Annual repayment summary$/.test(l))).toEqual(['Annual repayment summary']);
  });

  it('chapter 8 reads the whole loan against the average’s level, as the summary’s dial does', () => {
    const part = made().doc.parts.find((x) => x.section === '8. Debt service coverage and financial ratios')!;
    const chart = part.blocks.find((b) => b.kind === 'chart');
    const rows = chart?.kind === 'chart' ? chart.chart.rows.map((r) => `${r.label}: ${r.texts.join(' | ')}`) : [];
    expect(rows[0]).toBe('2027-28: 2.29 | Benchmark 1.25');
    // By hand (`byHand`): cash available 10,52,744.03 + 12,70,471.70 + 14,87,508.74 + 14,18,288.14 + 13,47,303.68 =
    // 65,76,316.29 over 5 × 4,58,936.17 = 22,94,680.83: 2.8659, the limit growing with the sales it funds (CONV3).
    const years = byHand(), over = years.reduce((t, y) => t + y.available, 0) / years.reduce((t, y) => t + y.service, 0);
    expect(years.map((y) => y.available.toFixed(2))).toEqual(['1052744.03', '1270471.70', '1487508.74', '1418288.14', '1347303.68']);
    expect(over.toFixed(4)).toBe('2.8659');
    expect(rows[rows.length - 1]).toBe('Average: 2.87 | Benchmark 1.50');
  });

  it('a borrower’s own report: no heading over an empty list or table; nothing listed as still to be written (REV46)', () => {
    const s0 = reportExample(), s = { ...s0, doc: { ...s0.doc, name: 'Asha Snacks', address: 'Plot 4, Sinnar' } }, doc = reportDoc(s, preview(s), TODAY)!;
    const text = docText(doc);
    expect(text).not.toMatch(/Still to be written/);
    expect(text).not.toMatch(/^(?:Still to be done|Documents with this report)$/m);
    for (const part of doc.parts) part.blocks.forEach((b, i) => {
      if (b.kind !== 'heading') return;
      const next = part.blocks[i + 1];
      const empty = !next || next.kind === 'title' || (next.kind === 'list' && !next.items.length) || (next.kind === 'table' && !next.table.rows.length);
      expect(empty, `${part.name}: "${b.text}" has nothing under it`).toBe(false);
    });
  });

  it('a bar is sized from the figure as printed, never worked out', () => {
    expect([shown('₹18.00 lakh'), shown('−53.86'), shown('70.2%'), shown('2,31,000'), shown('—')]).toEqual([18, -53.86, 70.2, 231000, NaN]);
    expect(textOf([{ t: 'text', s: 'Cash' }, { t: 'br' }, { t: 'fig', s: '2.31' }])).toBe('Cash · 2.31');
  });

  it('the PDF, the Excel copy and the Word copy read back the same; no formula but the checks; Annex A’s exact figures', async () => {
    const { doc } = made();
    const pages = await pdfPages(pdfOf(doc, MADE)), all = pages.join('\n');
    // D-DOC-41: the compact grammar prints the full worked example, thirteen chapters and eight annexures, in 20 pages (25
    // before it, 19 before the screen's two charts printed, UX-96.3): the annexures start a fresh page, so the declaration keeps its room to sign.
    expect(pages.length).toBeGreaterThan(12);
    expect(pages.length).toBeLessThanOrEqual(20);
    expect(pages[0]).toContain('Meera Foods');
    // The annual statements in lakh on paper, the exact rupees in the Excel copy (D-DOC-41).
    expect(all).toContain('Sales 79.20');
    expect(all).not.toContain('Sales 79,20,000');
    expect(all).toContain('DSCR (A ÷ B) 2.29');
    // The break-even chart's note keeps its figure (cut at the label column's width, it lost it: PAPER2a review).
    // Its name is said once, in the chart's unit (FLOW1), the figure beside its year.
    expect(all).toContain('beside each year, break-even, share of sales');
    // 2027-28 by hand: (12,00,000 + 3,72,461.54 + 1,66,853.55 + 48,821.92) ÷ (79,20,000 × 32%) = 17,88,137.01 ÷
    // 25,34,400 = 70.55% (70.1% while the limit left the creditors out of the bank's share, D-POL-86).
    expect(byHand()[0].bepPct.toFixed(1)).toBe('70.6');
    expect(all).toContain('70.6%');
    // The report's number and version on the cover; every page's foot is the one line all issued papers carry (D-UX-455).
    expect(pages[0]).toMatch(/No\. FS-2026-SNK-0001, version 1/);
    for (const page of pages.slice(1)) expect(page).toMatch(/Prepared using Arthaganit · 15-10-2026/);
    const bytes = xlsxOf(doc, MADE), book = await workbook(bytes);
    expect(await formulaParts(bytes)).toEqual([]);
    expect(book.map((x) => x.sheet)).toEqual(doc.parts.map((x) => x.name));
    const annex = book.find((x) => x.sheet === 'Annexure A')!.data, row = (label: string) => annex.find((r) => r[0] === label)?.filter((c) => c !== null);
    expect(row('Sales')?.[1]).toBe(7920000);
    expect(typeof row('Capacity utilisation')?.[1]).toBe('string'); // "60%" as printed, not a bare 60
    const { lines: word, messages } = await docxLines(docxOf(doc, MADE));
    expect(messages).toEqual([]);
    expect(word.some((l) => l.startsWith('Sales | 79.20'))).toBe(true);
  }, 60_000);

  // TIERS: one engine, a level choosing its chapters; the same figures at every level, each file named for its level.
  const at = (level: 'basic' | 'professional') => { const s = { ...reportExample(), level }, p = preview(s); return { s, p, doc: reportDoc(s, p, TODAY)! }; };
  const sectionsOf = (d: ReturnType<typeof made>['doc']) => d.parts.map((x) => x.section).filter(Boolean) as string[];

  it('Basic: the short report, numbered from 1 without the unit, the timeline and the cases; the same first year', () => {
    const { s, p, doc } = at('basic'), sections = sectionsOf(doc), text = docText(doc);
    expect(sections.filter((x) => /^\d+\. /.test(x)).map((x) => x.split('. ')[0])).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10']);
    expect(sections).not.toContain('4. Operations');
    expect(text).not.toMatch(/Sensitivity analysis|\bOperations\b|undefined|NaN|\{|\}/);
    for (const [, n] of text.matchAll(/Chapter (\d+)/g)) expect(Number(n)).toBeLessThanOrEqual(9);
    expect(text.split('\n').find((l) => l.startsWith('DSCR (A ÷ B) | 2.29 | '))).toBeDefined();
    expect(fileName(s, p, 'pdf')).toBe('Project report, Basic - Meera Foods.pdf');
    expect(fileName(made().s, made().p, 'pdf')).toBe('Project report - Meera Foods.pdf');
  });

  // D-DOC-41 (Rahul, 22-12-2026): twelve months that print alike, each with cash left after the loans, are not printed;
  // the worked example's are alike (the instalments begin with the sales), so its Professional report holds no months.
  // With a nine months' moratorium the first three months of sales pay interest alone, and the chapter prints.
  const dipped = () => { const s = { ...reportExample(), level: 'professional' as const, loan: { ...reportExample().loan, moratoriumMonths: '9' } }, p = preview(s); return { s, p, doc: reportDoc(s, p, TODAY)! }; };

  it('Professional: each loan and limit, the dates that matter, a better case; the first year month by month after chapter 8 only where the months differ', () => {
    const { s, p, doc } = at('professional'), sections = sectionsOf(doc), lines = docText(doc).split('\n');
    const eight = sections.indexOf('8. Debt service coverage and financial ratios');
    expect(sections.slice(eight, eight + 2)).toEqual(['8. Debt service coverage and financial ratios', '9. Sensitivity analysis']);
    expect(docText(doc)).not.toContain('First-year monthly cash flow');
    expect(lines.some((l) => l.startsWith('Favourable case · sales higher by 10%'))).toBe(true);
    expect(sections).toContain('13. Statutory approvals and declaration');
    expect(lines).toContain('Proposed term loan | 18.00 | 10% | 60 monthly instalments from April 2027, after a moratorium of six months');
    expect(lines).toContain('October 2026 | First disbursement of term loan');
    expect(fileName(s, p, 'xlsx')).toBe('Project report, Professional - Meera Foods.xlsx');
    // The months that differ: ₹18,00,000 at 10% pays 18,00,000 × 10% ÷ 12 = 15,000 of interest a month while the
    // moratorium runs (0.15 lakh, April to June 2027), then the EMI of 38,244.68 (tests/report-example.test.ts; 0.38 lakh)
    // from July 2027; the month's cash (13,34,400 − 48,821.92) ÷ 12 = 1,07,131.51, 1.07 lakh, so the least a month leaves is
    // 1,07,131.51 − 38,244.68 = 68,886.83, 0.69 lakh; the year's sales 79,20,000.
    const d = dipped(), dl = docText(d.doc).split('\n'), ds = sectionsOf(d.doc), at8 = ds.indexOf('8. Debt service coverage and financial ratios');
    expect(ds.slice(at8, at8 + 3)).toEqual(['8. Debt service coverage and financial ratios', '9. First-year monthly cash flow', '10. Sensitivity analysis']);
    expect(ds).toContain('14. Statutory approvals and declaration');
    expect((1800000 * 0.1) / 12).toBe(15000);
    expect(dl).toContain('Apr 2027: 1.07 | 0.15');
    expect(dl).toContain('Jun 2027: 1.07 | 0.15');
    expect(dl).toContain('Jul 2027: 1.07 | 0.38');
    expect(dl.find((l) => l.startsWith('Year | 79.20 | '))).toBeDefined();
    expect(dl).toContain('Proposed term loan | 18.00 | 10% | 60 monthly instalments from July 2027, after a moratorium of nine months');
    expect(dl).toContain('Cash available covers debt service in every month; the lowest monthly surplus after debt service is ₹0.69 lakh, in July 2027.');
    // Rule 12 at this level too, with the months and without: no figure the tree, the page or the user did not give.
    for (const x of [{ s, p, doc }, d]) {
      const sources = [JSON.stringify(composeReport({ ...treeInput(x.s, x.p, TODAY), level: 'professional' })), JSON.stringify(x.p), JSON.stringify(x.s), JSON.stringify(answerRows(x.s)), JSON.stringify(DATA), JSON.stringify(DEFAULTS), SITE_NAME, ...shortFigures(x.doc), ...lakhFigures(x.doc)].join('\n');
      const figures = docText(x.doc).replace(/\b[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}\b/g, '').replace(/^(?:\d+\.)+\d* |^\d+ (?=[A-Z])|Chapter \d+|^A\.\d+ /gm, '').match(/\d+(?:,\d+)*(?:\.\d+)?/g) ?? [];
      expect(figures.filter((f) => !sources.includes(f))).toEqual([]);
    }
  });

  it('the level choice names each level’s chapters, and what each adds to Advanced', () => {
    const s = reportExample(), v = reportLevels(s, preview(s), TODAY)!;
    // The example's months are alike, so Professional adds no chapter to it (D-DOC-41); where they differ it adds the months.
    expect(v.map((l) => [l.id, l.chapters.length, l.added])).toEqual([['basic', 10, []], ['advanced', 13, []], ['professional', 13, []]]);
    const d = dipped(), w = reportLevels(d.s, d.p, TODAY)!;
    expect(w.map((l) => [l.id, l.chapters.length, l.added])).toEqual([['basic', 10, []], ['advanced', 13, []], ['professional', 14, ['monthly']]]);
    expect(w.find((l) => l.id === 'professional')!.chapters.find((c) => c.id === 'monthly')).toEqual({ id: 'monthly', no: '9', title: 'The first year, month by month' });
  });

  // Rahul, 28-11-2026: an early choice rules out everything after it that it makes irrelevant. Each level walked: what it
  // leaves out is in none of its three files, nor on the page's paper, nor among the chapters the page asks to confirm.
  it('each level leaves out what it does not hold, in the PDF, Excel and Word copies and on the page', async () => {
    // 'Proposed term loan' is the facilities table's row: the proposed facilities themselves print in the cost chapter at
    // every level (D-DOC-41). The months are walked on the case whose months differ (`dipped`).
    const professionalOnly = ['First-year monthly cash flow', 'Proposed term loan', 'Key milestones', 'Favourable case'];
    const notBasic = ['Operating arrangements', 'Implementation programme', 'Sensitivity'];
    const walk = { basic: { out: [...notBasic, ...professionalOnly], holds: ['Debt service coverage'] }, advanced: { out: professionalOnly, holds: notBasic }, professional: { out: [], holds: [...notBasic.filter((t) => t !== 'Sensitivity'), 'Sensitivity analysis', ...professionalOnly] } } as const;
    const ex = reportExample(), ratios = preview(ex).view!.tables.find((t) => t.id === 'ratios')!.title;
    // Not the worked example, whose chapters are ours and need no confirming.
    const own = (level: keyof typeof walk) => ({ ...ex, level, doc: { ...ex.doc, name: 'Asha Packaging' } });
    for (const [level, { out, holds }] of Object.entries(walk) as [keyof typeof walk, (typeof walk)[keyof typeof walk]][]) {
      const s = level === 'professional' ? dipped().s : { ...ex, level }, p = preview(s), doc = reportDoc(s, p, TODAY)!, bytes = xlsxOf(doc, MADE);
      const files = { pdf: (await pdfPages(pdfOf(doc, MADE))).join('\n'), xlsx: (await workbook(bytes)).flatMap((x) => x.data.flat()).filter((c) => c !== null).join('\n'), docx: (await docxLines(docxOf(doc, MADE))).lines.join('\n') };
      for (const [kind, text] of Object.entries(files)) {
        for (const t of out) expect(text, `${level} ${kind}: ${t}`).not.toContain(t);
        for (const t of holds) expect(text, `${level} ${kind}: ${t}`).toContain(t);
        // Every level's paper states the proposed facilities, and the ratios once, in their annexure (D-DOC-27, D-DOC-41):
        // the chapter's selected ratios stay in the Excel copy, and Basic has none.
        if (kind !== 'xlsx') expect(text, `${level} ${kind}`).toContain('Proposed credit facilities');
        expect(text.includes('Selected projected financial ratios'), `${level} ${kind}: the selected ratios`).toBe(kind === 'xlsx' && level !== 'basic');
        expect(text, `${level} ${kind}`).toContain('Projected financial ratios and basis of computation');
      }
      const page = docText(pageDoc(s, p, TODAY)!);
      // The table year by year, under its section number: At a glance names its own Key ratios at every level (UX-47.5).
      const table = new RegExp(`\\n\\d+\\.\\d+ ${ratios}\\n`);
      if (level === 'basic') expect(page).not.toMatch(table); else expect(page).toMatch(table);
    }
  }, 180_000);

  it('the Professional files read back: the month table in the PDF, the Excel copy and the Word copy alike', async () => {
    const { doc } = dipped();
    const all = (await pdfPages(pdfOf(doc, MADE))).join('\n');
    expect(all).toContain('First-year monthly cash flow');
    expect(all).toContain('Proposed credit facilities');
    expect(all).toContain('Key milestones');
    const bytes = xlsxOf(doc, MADE), book = await workbook(bytes);
    expect(await formulaParts(bytes)).toEqual([]);
    expect(book.map((x) => x.sheet)).toEqual(doc.parts.map((x) => x.name));
    const months = book.flatMap((x) => x.data).find((r) => r[0] === 'Apr 2027' && r.length > 7)?.filter((c) => c !== null);
    expect(months?.slice(0, 2)).toEqual(['Apr 2027', '6.60']);
    const { lines: word, messages } = await docxLines(docxOf(doc, MADE));
    expect(messages).toEqual([]);
    expect(word.some((l) => l.startsWith('Apr 2027 | 6.60 | 5.49 | 1.11 | '))).toBe(true);
  }, 60_000);
});
