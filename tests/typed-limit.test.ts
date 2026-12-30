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

// The requirement is stock and debtors less creditors, and the bank carries 75% of it (PR-01, D-POL-86): stock and creditors
// both 30 days of 1,53,00,000 cancel, so it is 30 days of 2,55,00,000 of sales, 20,95,890.41, and the limit 15,71,917.81.
const HAND = { need: 0.75 * ((153_00_000 * 30) / 365 + (255_00_000 * 30) / 365 - (153_00_000 * 30) / 365), turnover: 51_00_000 };
const paper = (s: ReportState) => { const d = reportDoc(s, preview(s), '2026-12-05'); expect(d).toBeDefined(); return docText(d as NonNullable<typeof d>); };
const chapter6 = (s: ReportState) => (plainText(composeReport(specimenInput('laundry', s)) as Composed).split('\n').find((l) => l.startsWith('A working-capital limit of')) ?? '');

describe('SIM22e: a typed working-capital limit, in the paper\'s words', () => {
  it('the limit the days would support is the engine\'s, against the hand working', () => {
    const w = workedLimit(inputOf(moradabadState()));
    expect(w?.need).toBeCloseTo(HAND.need, 2);
    expect(w?.turnover).toBeCloseTo(HAND.turnover, 2);
    expect(w?.limit).toBeCloseTo(HAND.need, 2);
  });

  it('the proposal keeps the rate of a limit typed in lakh ("50 L" read as no figure and dropped it)', () => {
    expect(paper(moradabadState())).toContain('Working-capital limit sought: ₹50,00,000 at 9% per year');
  });

  it('a simple report\'s empty rate box: the term loan\'s rate, said so; a rate typed is printed bare', () => {
    const s = { ...reportExample(), wcBy: 'typed' as const, wcLimit: '5 L', wcRate: '' };
    expect(paper(s)).toContain('Working-capital limit sought: ₹5,00,000 at 10% per year, the rate of the term loan');
    expect(paper({ ...s, wcRate: '11' })).toContain('Working-capital limit sought: ₹5,00,000 at 11% per year\n');
  });

  it('under the working-capital table, beside a typed limit, the one the site would work out and which it takes', () => {
    const line = 'From your stock, debtor and creditor days, the limit works out to ₹15,71,918, the lower of 75% of the working-capital requirement, ₹15,71,918, and 20% of a full first year\'s sales, ₹51,00,000. The limit applied for is the one typed, ₹50,00,000.';
    expect(besideLine(moradabadState())).toBe(line);
    // The paper says the same figures in its own voice (D-UX-455).
    expect(paper(moradabadState())).toContain('Computed from the holding periods, the limit works out to ₹15,71,918, the lower of 75% of the working-capital requirement, ₹15,71,918, and 20% of the sales of the first full year, ₹51,00,000. The limit sought is as stated, ₹50,00,000.');
    // A typed limit at the worked figure says so; a worked limit or none prints no such line.
    expect(besideLine({ ...moradabadState(), wcLimit: '15,71,918' })).toMatch(/The limit typed is the same\.$/);
    expect(besideLine({ ...moradabadState(), wcBy: 'worked' })).toBeUndefined();
    expect(besideLine({ ...moradabadState(), wcBy: 'none' })).toBeUndefined();
    expect(paper({ ...moradabadState(), wcBy: 'worked' })).not.toMatch(/From your stock, debtor and creditor days|Computed from the holding periods, the limit works out to/);
  });

  it('the page draws the same two bars beside a typed limit, the lower one marked', () => {
    const b = workedBars(moradabadState());
    expect(b?.unit).toBe('From your stock, debtor and creditor days, the limit is the lower of the two.');
    expect(b?.rows.map((r) => [r.text, !!r.main])).toEqual([['₹15,71,918', true], ['₹51,00,000', false]]);
  });

  it('chapter 6 says whose size the limit is: the days\' when worked out, the borrower\'s when typed', () => {
    const st = SPECIMEN_STATES.laundry, worked = workedLimit(inputOf(st))?.limit as number;
    // PR-01: the paper adds the two facilities up, the term loan and the limit.
    const lakhs = (n: number) => `₹${(n / 100000).toFixed(2)} lakh`, term = inputOf(st).loan.amount as number;
    expect(chapter6(st)).toMatch(/is sought in addition, assessed on the holding periods in Chapter 11\. /);
    expect(chapter6(st).endsWith(`The total credit exposure, term loan and working-capital limit together, is ${lakhs(term + worked)}.`), chapter6(st).slice(-160)).toBe(true);
    const typed = chapter6({ ...st, wcBy: 'typed', wcLimit: '5 L' });
    expect(typed).toContain('is sought in addition, as stated by the borrower. Assessed on the holding periods in Chapter 11, at the lower of 75% of the working-capital requirement and the turnover method, the limit works out to ₹2.37 lakh.');
    expect(typed).not.toContain('in addition, assessed on');
    // Typed at the figure the days give, the size does follow from them.
    expect(chapter6({ ...st, wcBy: 'typed', wcLimit: String(Math.round(worked)) })).toMatch(/in addition, assessed on the holding periods/);
  });
});
