/**
 * D-POL-50 (SIM22d): a working-capital limit asked above 1.5 times the gap it funds is said once on the paper
 * and on the page, with the gap beside the limit and what the unused part costs in interest; the limit asked stands.
 *
 * The case is the Moradabad handicraft maker (invented, D-BIZ-43; tests/prove/site-paper.ts). Worked by hand from its
 * typed facts, apart from the engine:
 *   sales in a full year = 100 a month × ₹25,000 × 12 × 85% = ₹2,55,00,000; materials 60% = ₹1,53,00,000; no growth.
 *   the gap = stock 30 days of materials + debtors 30 days of sales − creditors 30 days of materials
 *           = (1,53,00,000 × 30 + 2,55,00,000 × 30 − 1,53,00,000 × 30) ÷ 365 = 7,65,00,00,000 ÷ 365 = ₹20,95,890.41,
 *     the same in every year at full running; CONV3 (D-POL-72) sets the limit asked against the first year's, 2027-28 at
 *     its full rate (sales from January 2028: 2027-28 holds 3 months), and moves it with the gap, so here it stays;
 *   ₹50,00,000 ÷ 20,95,890.41 = 2.3856 times (20,95,890.41 × 2.38 = 49,88,219 and × 2.39 = 50,09,178 lie either side);
 *   the unused part = 50,00,000 − 20,95,890.41 = ₹29,04,109.59; its interest at 9% = ₹2,61,369.86 a year.
 *   The level: 1.5 × 20,95,890.41 = ₹31,43,835.62, so ₹31,43,835 is not flagged and ₹31,43,837 is.
 */
import { describe, expect, it } from 'vitest';
import { limitAboveGap, projectReport, type Report } from '../engine/report';
import DATA from '../engine/data/report.json';
import { inputOf, preview, aboveGapView, type ReportState } from '../site/src/report/model';
import { pageDoc, reportDoc } from '../site/src/report/document';
import { docText, once as paperOf, sheet as excelOf } from '../site/src/doc/doc';
import { voiceOf } from '../site/src/doc/voice';
import { reportExample } from '../site/src/report/example';
import { moradabadState } from './prove/site-paper';

const HAND = { gap: (255_00_000 * 30) / 365, limit: 50_00_000 };
const flagOf = (s: ReportState) => { const x = inputOf(s), r = projectReport(x) as Report; return limitAboveGap(r, x); };
const withLimit = (wcLimit: string, more: Partial<ReportState> = {}) => ({ ...moradabadState(), wcLimit, ...more });

describe('D-POL-50: a limit far above the gap it funds', () => {
  it('the level lives in the report\'s data with its reason and source', () => {
    const a = DATA.workingCapital.aboveGap;
    expect(a.times).toBe(1.5);
    expect(a.why).toMatch(/gap it funds in a full first year/);
    expect(a.source).toMatch(/D-POL-50/);
  });

  it('the Moradabad case: the engine\'s figures against the hand-worked ones', () => {
    const a = flagOf(moradabadState());
    expect(a).toBeDefined();
    if (!a) return;
    expect(a.gap).toBeCloseTo(HAND.gap, 2);
    expect(a.gap).toBeCloseTo(2095890.41, 2);
    expect(a.fy).toBe('2027-28');
    expect(a.limit).toBe(HAND.limit);
    expect(a.times).toBeCloseTo(HAND.limit / HAND.gap, 6);
    expect(a.unused).toBeCloseTo(2904109.59, 2);
    expect(a.interest).toBeCloseTo(261369.86, 2);
    expect(a.text).toBe('Limit asked ₹50,00,000 ÷ ₹20,95,890, the gap it funds in a full year at 2027-28\'s rate (stock and debtors less creditors) = 2.39 times. The limit moves with that gap each year, so drawn in full, as this report takes it, the part beyond what the business holds is at least ₹50,00,000 − ₹20,95,890 = ₹29,04,110 in every year; it sits as cash and costs at least ₹29,04,110 × 9% = ₹2,61,370 per year in interest. The limit asked stands, and no figure here changes.');
  });

  it('either side of 1.5 times, by a rupee', () => {
    expect(flagOf(withLimit('31,43,835'))).toBeUndefined();
    const just = flagOf(withLimit('31,43,837'));
    expect(just?.times).toBeCloseTo(3143837 / HAND.gap, 6);
    // 3143837 / 2095890.41 = 1.500001: printed to four places where two would read the level itself.
    expect(just?.text).toMatch(/= 1\.5000 times/);
    // 1.2 times, as the examiner's made-up paper had it: quiet.
    expect(flagOf(withLimit('25,15,068'))).toBeUndefined();
  });

  it('no gap in any year: the whole limit, and its whole interest', () => {
    // Creditors 90 days, stock and debtors 10: (1,53,00,000 × 10 + 2,55,00,000 × 10 − 1,53,00,000 × 90) ÷ 365 < 0.
    const a = flagOf(withLimit('50 L', { days: { stock: '10', debtors: '10', creditors: '90' } }));
    expect(a?.times).toBeUndefined();
    expect(a?.unused).toBe(50_00_000);
    expect(a?.interest).toBeCloseTo(4_50_000, 2);
    expect(a?.text).toMatch(/^No year holds a gap to fund .* costs ₹4.5 lakh per year in interest at 9%/);
  });

  it('a limit the engine works out is never above the gap, so never flagged', () => {
    expect(flagOf(withLimit('', { wcBy: 'worked' }))).toBeUndefined();
  });

  it('the limit asked stands: every figure is the same with the flag as the engine worked it', () => {
    const s = moradabadState(), p = preview(s);
    expect(p.aboveGap?.limit).toBe(HAND.limit);
    const r = projectReport(inputOf(s)) as Report;
    expect(r.wcLimit).toBe(HAND.limit);
    expect(r.years.filter((y) => y.months === 12).every((y) => y.wcLoan === HAND.limit)).toBe(true);
  });

  it('the page says it where the limit is asked: the two bars and one line, the engine\'s figures', () => {
    const p = preview(moradabadState()), v = aboveGapView(p.aboveGap as NonNullable<typeof p.aboveGap>);
    expect(v.rows.map((r) => [r.label, r.text])).toEqual([['Limit applied for', '₹50,00,000'], ['Stock and debtors less creditors, a full year at 2027-28’s rate', '₹20,95,890']]);
    expect(v.unit).toBe('The limit is 2.39 times the gap it funds in a full first year, and moves with that gap each year.');
    expect(v.line).toBe('At least ₹29,04,110 of it is more than the business holds, in every year. Drawn in full, as the report takes it, that part sits as cash and costs at least ₹2,61,370 per year in interest at 9%. Your limit stands; the report says this once.');
  });

  it('the paper says it once, beside the limit asked, and the page\'s paper once too', () => {
    const s = moradabadState(), p = preview(s), a = p.aboveGap as NonNullable<typeof p.aboveGap>;
    const once = (t: string) => t.split(a.text).length - 1;
    const d = reportDoc(s, p, '2026-12-05'), page = pageDoc(s, p, '2026-12-05');
    // The issued paper says it in its own voice; the page's paper keeps the page's sentence.
    expect(d && docText(d).split(voiceOf(a.text)).length - 1).toBe(1);
    expect(d && once(docText(d))).toBe(0);
    expect(page && once(docText(page))).toBe(1);
  });

  it('the composed paper says it once: on paper with the proposed facilities, in the Excel copy just under the limit asked', () => {
    // The worked example with a typed limit of ₹1 crore: the tree's paper (At a glance, chapters, annexes), not the page's.
    const s = { ...reportExample(), wcBy: 'typed' as const, wcLimit: '1 Cr' }, p = preview(s), a = p.aboveGap as NonNullable<typeof p.aboveGap>;
    const d = reportDoc(s, p, '2026-10-15') as NonNullable<ReturnType<typeof reportDoc>>, t = docText(d);
    expect(d.parts.some((x) => x.name === 'Project at a glance')).toBe(true);
    // D-DOC-41: the proposal's one home on paper is the cost chapter; the Excel copy keeps it on the glance's sheet.
    const paper = paperOf(d), excel = excelOf(d);
    // The paper states it in its own voice, the engine's figures as they stand: 1,00,00,000 ÷ 6,50,959 = 15.36;
    // 1,00,00,000 − 6,50,959 = 93,49,041; 93,49,041 × 10% = 9,34,904 (the page's sentence, asserted above, holds the same).
    const said = voiceOf(a.text);
    expect(said).toBe('Limit sought ₹1,00,00,000 ÷ working-capital gap ₹6,50,959 (stock and debtors less creditors, annualised at the 2027-28 level) = 15.36 times. The limit is taken to move with the gap each year and to be drawn in full: the excess over the gap is at least ₹1,00,00,000 − ₹6,50,959 = ₹93,49,041 in every year, is held as cash and bears interest of at least ₹93,49,041 × 10% = ₹9,34,904 per year. The projections take the limit as sought.');
    expect(t).not.toContain(a.text);
    expect(t.split(said).length - 1).toBe(2);
    expect(docText(paper).split(said).length - 1).toBe(1);
    expect(docText(excel).split(said).length - 1).toBe(1);
    const cost = docText({ ...paper, parts: paper.parts.filter((x) => /Basis of cost and proposed credit facilities/.test(x.section ?? '')) });
    expect(cost.indexOf(said)).toBeGreaterThan(cost.indexOf('Working-capital limit sought: ₹1,00,00,000'));
    expect(cost.indexOf('Working-capital limit sought: ₹1,00,00,000')).toBeGreaterThan(cost.indexOf('Proposed credit facilities'));
    expect(docText({ ...paper, parts: paper.parts.filter((x) => x.name === 'Project at a glance') })).not.toContain(said);
    const brief = docText({ ...excel, parts: excel.parts.filter((x) => x.name === 'Project at a glance') });
    const at = brief.indexOf('Working-capital limit sought: ₹1,00,00,000');
    expect(at).toBeGreaterThan(-1);
    expect(brief.indexOf('Working-capital limit against the working-capital gap')).toBeGreaterThan(at);
    expect(brief.indexOf(said)).toBeGreaterThan(at);
    expect(brief).toContain(`Limit sought: 1,00,00,000 (${(a.times as number).toFixed(2)} times the gap)`);
    // No gap at all: the other sentence, the same voice.
    expect(voiceOf('No year holds a gap to fund (stock and debtors no more than creditors), yet the limit asked is ₹50 lakh. Drawn in full, as this report takes it, all of it sits as cash and costs ₹4.5 lakh per year in interest at 9%. The limit asked stands, and no figure here changes.'))
      .toBe('No year shows a working-capital gap (stock and debtors do not exceed creditors); the limit sought is ₹50 lakh. The limit is taken to be drawn in full: the whole of it is held as cash and bears interest of ₹4.5 lakh per year at 9%. The projections take the limit as sought.');
  });

  it('a limit within the level says nothing on the page or the paper', () => {
    const s = withLimit('25 L'), p = preview(s), d = reportDoc(s, p, '2026-12-05');
    expect(p.aboveGap).toBeUndefined();
    expect(docText(d as NonNullable<typeof d>)).not.toMatch(/gap it funds|more than the business holds/);
  });
});
