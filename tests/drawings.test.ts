/**
 * Row DRAW (D-POL-52, D-POL-54): a proprietor's drawings, asked. Fictional case R (tests/report.test.ts) run by its owner,
 * the loan drawn in April 2026 and the first sale nine months on, in January 2027: three months of sales in 2026-27, then
 * full years. The owner takes ₹40,000 a month to live on, from the first month of sales. By hand:
 *   2026-27: 3 × 40,000 = 1,20,000; each later year 12 × 40,000 = 4,80,000.
 * Drawings are out of the cash and the capital account, never a cost: the profit and the tax do not move. So, beside the
 * same business with none taken, a second route to every figure:
 *   cash available (A) less the year's drawings; debt service (B) the same; the DSCR (A − drawings) ÷ B;
 *   net worth and the cash each less the drawings to date (1,20,000, 6,00,000, 10,80,000, ...);
 *   the project's return the same (its flows add the drawings back), the promoters' the same too: what the owner takes
 *   is money back to them, and the cash the year leaves, which they already counted, is less by as much.
 * An expansion's owner draws all twelve months: today's business pays them from the first.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DRAWINGS_NEED, projectReport, reportNeeds, type Report, type ReportInput } from '../engine/report';
import { worthOf } from '../engine/worth';
import { CASE_R } from './report.test';
import { ask } from '../engine/prove/questions';
import { moradabadState, sitePaper, MORADABAD_FACTS } from './prove/site-paper';
import { preview } from '../site/src/report/model';
import { REPORT_EXAMPLES } from '../site/src/report/examples';

const OWNER: ReportInput = { ...CASE_R, taxBy: 'proprietor', loan: { ...CASE_R.loan, moratoriumMonths: 9, tenureMonths: 69 }, monthsToStart: 9 };
const at = (d: number) => projectReport({ ...OWNER, drawingsMonth: d }) as Report;
const none = at(0), drew = at(40000);
const byHand = none.years.map((_, k) => (k === 0 ? 3 : 12) * 40000);
const sofar = byHand.map((_, k) => byHand.slice(0, k + 1).reduce((t, v) => t + v, 0));
const near = (a: number, b: number) => Math.abs(a - b) < 0.005;

describe('a proprietor\'s drawings, asked (DRAW, D-POL-52)', () => {
  it('is asked of a proprietor only, and none is an answer', () => {
    expect(reportNeeds({ ...OWNER })).toContain(DRAWINGS_NEED);
    expect(reportNeeds({ ...OWNER, drawingsMonth: 0 })).not.toContain(DRAWINGS_NEED);
    expect(reportNeeds({ ...CASE_R })).not.toContain(DRAWINGS_NEED);
    // A firm's partners are T13's, never drawings: a figure given for a firm moves nothing.
    expect((projectReport({ ...CASE_R, drawingsMonth: 40000 }) as Report).years.map((y) => y.available)).toEqual((projectReport(CASE_R) as Report).years.map((y) => y.available));
  });

  it('takes them from the first month of sales, flat as typed: 1,20,000 in three months of 2026-27, then 4,80,000', () => {
    expect(drew.years.map((y) => y.months)).toEqual(none.years.map((_, k) => (k === 0 ? 3 : 12)));
    expect(drew.years.map((y) => y.flow.drawings)).toEqual(byHand);
    expect(drew.years.map((y) => y.drawnToDate)).toEqual(sofar);
  });

  it('never touches the profit or the tax', () => {
    for (const k of ['pbdit', 'pbt', 'taxProfit', 'tax', 'pat'] as const) expect(drew.years.map((y) => y[k])).toEqual(none.years.map((y) => y[k]));
  });

  it('comes out of the cash for the loan, a line of its own (D-POL-54): the DSCR lower, the debt service the same', () => {
    drew.years.forEach((y, k) => {
      const o = none.years[k];
      expect([k, near(y.available, o.available - byHand[k]), near(y.service, o.service)]).toEqual([k, true, true]);
      if (o.dscr !== undefined) expect([k, y.dscr]).toEqual([k, expect.closeTo((o.available - byHand[k]) / o.service, 9)]);
    });
  });

  it('out of the capital account and the cash: net worth and cash each less the drawings to date, the balance sheet still balancing', () => {
    drew.years.forEach((y, k) => {
      const o = none.years[k];
      expect([k, near(y.netWorth, o.netWorth - sofar[k]), near(y.cash, o.cash - sofar[k]), near(y.assets, y.liabilities)]).toEqual([k, true, true, true]);
    });
  });

  it('leaves the project\'s return and the promoters\' where they were', () => {
    const a = worthOf(none, { ...OWNER, drawingsMonth: 0 }), b = worthOf(drew, { ...OWNER, drawingsMonth: 40000 });
    if (!('project' in a) || !('project' in b)) throw new Error('no worth');
    expect(b.project.flows.map((f) => Math.round(f.amount))).toEqual(a.project.flows.map((f) => Math.round(f.amount)));
    expect(b.promoters.flows.map((f) => Math.round(f.amount))).toEqual(a.promoters.flows.map((f) => Math.round(f.amount)));
    expect(b.promoters.flows.filter((f) => /proprietor’s drawings/.test(f.label))).toHaveLength(drew.years.length);
  });

  it('an expansion\'s owner draws all twelve months, today\'s business paying from the first', () => {
    const line: ReportInput = { ...OWNER, salesBy: 'expansion', sales: 7000000, salesGrowthPct: 10, capacity: 500000, price: 25, utilisationPct: [55, 70, 85], priceGrowthPct: 5, monthsToStart: 6, running: [], drawingsMonth: 40000 };
    const e = projectReport(line) as Report;
    expect(e.years.map((y) => y.flow.drawings)).toEqual(e.years.map(() => 480000));
  });
});

describe('on the page and the paper', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date('2026-10-15T12:00:00')); });
  afterEach(() => { vi.useRealTimers(); });

  it('Kavya\'s salon: the line in the DSCR, the cash flow and the balance sheet, and its stated assumption', () => {
    const s = REPORT_EXAMPLES.find((e) => e.case.id === 'salon')!.make(new Date()), p = preview(s);
    const row = (t: string, label: string) => p.view!.tables.find((x) => x.id === t)!.rows.find((r) => r.label === label);
    // 10,000 a month, sales from April 2027: 1,20,000 in every year of the five.
    expect(row('dscr', 'Less: the owner\'s drawings')?.values.slice(0, 2)).toEqual(['1,20,000', '1,20,000']);
    expect(row('cf', 'The owner\'s drawings')?.values.slice(0, 2)).toEqual(['1,20,000', '1,20,000']);
    expect(row('bs', 'Less: the owner\'s drawings to date')?.values.slice(0, 2)).toEqual(['1,20,000', '2,40,000']);
  });

  it('the paper says what was typed: the examiner\'s questions 4, 8 and 14 are quiet on a download with drawings', () => {
    const s = { ...moradabadState(), drawings: '25,000' }, p = sitePaper(s, 'Moradabad', MORADABAD_FACTS);
    if ('refused' in p) throw new Error(p.refused);
    expect(p.text).toMatch(/^Proprietor’s drawings: ₹25,000 per month, as entered$/m);
    expect(ask(p).filter((q) => [4, 8, 14].includes(q.n))).toEqual([]);
  });
});
