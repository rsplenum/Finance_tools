/**
 * SIM22e: the paper's words on a working-capital limit the borrower typed, each from the case's own facts, both ways.
 *
 * The case is the Moradabad handicraft maker (invented, D-BIZ-43; tests/prove/site-paper.ts), its limit typed "50 L" at
 * 9%. Worked by hand from its typed facts, apart from the engine (as tests/above-gap.test.ts):
 *   a full year's sales ₹2,55,00,000; materials 60% = ₹1,53,00,000; 30 days of stock, debtors and creditors.
 *   stock = 1,53,00,000 × 30 ÷ 365 = ₹12,57,534.25; debtors = 2,55,00,000 × 30 ÷ 365 = ₹20,95,890.41; creditors as stock.
 *   the second method = 75% × (12,57,534.25 + 20,95,890.41) − 12,57,534.25 = 25,15,068.49 − 12,57,534.25 = ₹12,57,534.25;
 *   by turnover = 20% × 2,55,00,000 = ₹51,00,000; the lower, the second method: ₹12,57,534 (CONVENTIONS row 33).
 */
import { describe, expect, it } from 'vitest';
import { workedLimit } from '../engine/report';
import { composeReport, plainText, type Composed } from '../engine/report-compose';
import { besideLine, inputOf, preview, workedBars, type ReportState } from '../site/src/report/model';
import { reportDoc } from '../site/src/report/document';
import { docText } from '../site/src/doc/doc';
import { reportExample } from '../site/src/report/example';
import { SPECIMEN_STATES, specimenInput } from '../site/src/report/specimen';
import { moradabadState } from './prove/site-paper';

const HAND = { need: 0.75 * ((153_00_000 * 30) / 365 + (255_00_000 * 30) / 365) - (153_00_000 * 30) / 365, turnover: 51_00_000 };
const paper = (s: ReportState) => { const d = reportDoc(s, preview(s), '2026-12-05'); expect(d).toBeDefined(); return docText(d as NonNullable<typeof d>); };
const chapter6 = (s: ReportState) => (plainText(composeReport(specimenInput('laundry', s)) as Composed).split('\n').find((l) => l.startsWith('Alongside')) ?? '');

describe('SIM22e: a typed working-capital limit, in the paper\'s words', () => {
  it('the limit the days would support is the engine\'s, against the hand working', () => {
    const w = workedLimit(inputOf(moradabadState()));
    expect(w?.need).toBeCloseTo(HAND.need, 2);
    expect(w?.turnover).toBeCloseTo(HAND.turnover, 2);
    expect(w?.limit).toBeCloseTo(HAND.need, 2);
  });

  it('the proposal keeps the rate of a limit typed in lakh ("50 L" read as no figure and dropped it)', () => {
    expect(paper(moradabadState())).toContain('Working-capital limit applied for: ₹50,00,000 at 9% a year');
  });

  it('a simple report\'s empty rate box: the term loan\'s rate, said so; a rate typed is printed bare', () => {
    const s = { ...reportExample(), wcBy: 'typed' as const, wcLimit: '5 L', wcRate: '' };
    expect(paper(s)).toContain('Working-capital limit applied for: ₹5,00,000 at 10% a year, the term loan’s rate');
    expect(paper({ ...s, wcRate: '11' })).toContain('Working-capital limit applied for: ₹5,00,000 at 11% a year\n');
  });

  it('under the working-capital table, beside a typed limit, the one the site would work out and which it takes', () => {
    const line = 'Worked out from the days, the limit would be ₹12,57,534, the lower of 75% of stock and debtors less creditors, ₹12,57,534, and 20% of a full first year\'s sales, ₹51,00,000. The limit applied for is the one typed, ₹50,00,000.';
    expect(besideLine(moradabadState())).toBe(line);
    expect(paper(moradabadState())).toContain(line);
    // A typed limit at the worked figure says so; a worked limit or none prints no such line.
    expect(besideLine({ ...moradabadState(), wcLimit: '12,57,534' })).toMatch(/The limit typed is the same\.$/);
    expect(besideLine({ ...moradabadState(), wcBy: 'worked' })).toBeUndefined();
    expect(besideLine({ ...moradabadState(), wcBy: 'none' })).toBeUndefined();
    expect(paper({ ...moradabadState(), wcBy: 'worked' })).not.toContain('Worked out from the days, the limit would be');
  });

  it('the page draws the same two bars beside a typed limit, the lower one marked', () => {
    const b = workedBars(moradabadState());
    expect(b?.unit).toBe('Worked out from the days, the limit would be the lower of the two.');
    expect(b?.rows.map((r) => [r.text, !!r.main])).toEqual([['₹12,57,534', true], ['₹51,00,000', false]]);
  });

  it('chapter 6 says whose size the limit is: the days\' when worked out, the borrower\'s when typed', () => {
    const st = SPECIMEN_STATES.laundry, worked = workedLimit(inputOf(st))?.limit as number;
    expect(chapter6(st)).toMatch(/Its size follows from the days of stock and credit in Chapter 11\.$/);
    const typed = chapter6({ ...st, wcBy: 'typed', wcLimit: '5 L' });
    expect(typed).toContain('Its size is the borrower’s own. Worked out from the days of stock and credit in Chapter 11, the lower of the second method and the turnover method, it would be ₹2.05 lakh.');
    expect(typed).not.toContain('follows from');
    // Typed at the figure the days give, the size does follow from them.
    expect(chapter6({ ...st, wcBy: 'typed', wcLimit: String(Math.round(worked)) })).toMatch(/follows from the days/);
  });
});
