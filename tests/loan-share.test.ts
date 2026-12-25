/**
 * PR-09, PR-10 (D-POL-89): the suggested rate, and the loan's share of the cost beside the share banks usually lend.
 * Neither blocks: the rate is typed over, the share only warns.
 */
import { describe, expect, it } from 'vitest';
import REPORT from '../engine/data/report.json';
import { GOING_RATE, isFarm, loanShare, usualShare } from '../engine/loan-share';
import { projectReport } from '../engine/report';
import { EMPTY, assumptionsOf, inputOf, loanShareView, marginAssumed, rateText, shareFor, type ReportState } from '../site/src/report/model';

const CASE = {
  ...EMPTY, mode: 'expert', borrower: 'proprietor', purpose: 'new', kind: 'making', cost: { ...EMPTY.cost, machinery: '40 L' },
  loan: { ...EMPTY.loan, amount: '30 L' }, doc: { ...EMPTY.doc, activity: 'Roasted snacks' },
} as ReportState;
const at = (o: Partial<ReportState>): ReportState => ({ ...CASE, ...o }) as ReportState;

describe('the going rate (PR-09)', () => {
  it('is RBI’s repo rate and the average spread, each dated, and the assumption quotes the same', () => {
    expect(GOING_RATE.pct).toBe(9.36); // 6.00 + 3.36
    expect(GOING_RATE.source).toMatch(/4 December 2026.*October 2026/);
    const row = REPORT.assumptions.find((a) => a.id === 'goingRate')!;
    expect(row.value).toBe(GOING_RATE.pct);
    for (const t of [row.brief, row.shown]) expect(t).toContain('9.36%');
  });
  it('fills an empty box as a stated assumption, and gives way to a typed rate', () => {
    expect(rateText(CASE)).toBe('9.36');
    expect(inputOf(CASE).loan.ratePct).toBe(9.36);
    expect(assumptionsOf(CASE).map((a) => a.id)).toContain('goingRate');
    const typed = at({ loan: { ...CASE.loan, ratePct: '11.5' } });
    expect(inputOf(typed).loan.ratePct).toBe(11.5);
    expect(assumptionsOf(typed).map((a) => a.id)).not.toContain('goingRate');
  });
  it('is the page’s alone: the engine still asks for a rate it is not given', () => {
    const x = inputOf(CASE), r = projectReport({ ...x, loan: { ...x.loan, ratePct: undefined } });
    expect(JSON.stringify(r)).toContain('interest rate');
  });
});

describe('the loan’s usual share of the cost (PR-10)', () => {
  it('a scheme’s own least contribution first, then the kind of business', () => {
    expect(usualShare('pmegp', 'general')).toEqual({ from: 90, to: 90 });
    expect(usualShare('pmegp', 'special')).toEqual({ from: 95, to: 95 });
    expect(usualShare('pmegp')).toEqual({ from: 90, to: 95 });
    expect(usualShare('pmfme')).toEqual({ from: 90, to: 90 });
    expect(usualShare('farm')).toEqual({ from: 80, to: 85 });
    expect(usualShare('msme')).toEqual({ from: 75, to: 75 });
    expect(usualShare('trading')).toEqual({ from: 70, to: 70 });
    expect(shareFor(at({ doc: { ...CASE.doc, activity: 'Dairy farm, 10 buffaloes' } }))).toBe('farm');
    expect(shareFor(at({ kind: 'trading', doc: { ...CASE.doc, activity: 'Dairy products shop' } }))).toBe('trading');
    expect(shareFor(at({ scheme: 'pmegp' }))).toBe('pmegp');
    expect(isFarm('Cowl and fairing workshop')).toBe(false);
  });
  it('is worked on the cost: ₹30 lakh of ₹40 lakh is 75%, and ₹34 lakh is ₹4 lakh above it', () => {
    expect(loanShare({ cost: 4000000, loan: 3000000, of: 'msme' })).toMatchObject({ pct: 75, usual: 3000000, over: 0 });
    expect(loanShare({ cost: 4000000, loan: 3400000, of: 'msme' })).toMatchObject({ pct: 85, over: 400000 });
    expect(loanShare({ cost: 4000000, loan: 3400000, of: 'farm' })).toMatchObject({ over: 0 });
    // The bank's own margin, 20%, takes the usual share's place: 80% of 40 is 32, so 34 is 2 above.
    expect(loanShare({ cost: 4000000, loan: 3400000, of: 'msme', marginPct: 20 })).toMatchObject({ to: 80, over: 200000 });
    expect(loanShare({ cost: 0, loan: 3400000, of: 'msme' })).toBeUndefined();
  });
  it('warns under the box and never blocks the report or changes a figure', () => {
    expect(loanShareView(CASE)).toMatchObject({ line: '75% of the cost of project so far' });
    expect(loanShareView(CASE)!.over).toBeUndefined();
    const over = at({ loan: { ...CASE.loan, amount: '34 L' } });
    expect(loanShareView(over)!.over).toContain('₹4,00,000');
    expect(marginAssumed(CASE)).toBe('25');
    expect(inputOf(at({ bankMargin: '40' }))).toEqual(inputOf(CASE));
    expect(loanShareView(at({ bankMargin: '40' }))!.over).toContain('₹6,00,000'); // 30 less 60% of 40
    expect(loanShareView(at({ loan: { ...CASE.loan, amount: '' } }))).toBeUndefined();
  });
});
