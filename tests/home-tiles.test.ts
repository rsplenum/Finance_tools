/**
 * The seven tiles on home (HOME1, site/src/home/tiles.ts): each big figure the engine's answer for its tool's sample, and
 * each held here against the same sample worked a second way, by hand, outside the engine (CLAUDE.md 15).
 * - The DSCR: ₹12,00,000 at 1% a month over 96 EMIs from October 2026, profit before interest ₹4,50,000 a year, tax 31.2%
 *   (tests/home-samples.test.ts works it year by year): 2033-34 the weakest, 3,18,102.10 ÷ 2,34,040.92 = 1.359173, so 1.36.
 * - The project report: drawn in April 2026, so each year's flow falls 12, 24 … 60 months on and the book value left at
 *   the end at 60 too. The flows are the report's (each line of them worked by hand in tests/report*.test.ts); the rate
 *   that brings them to nil is found here again by halving, discounting whole years: 32.226% a year, shown 32.2%; at the
 *   loan's 10% they are worth ₹28,32,015 more than the ₹35,49,671 put in. CONV2 moved the sample's sales from 17.3% above 70 lakh to
 *   91,21,000 (the current ratio's, with the next year's principal in current liabilities, now binds first): by hand each
 *   flow is the old sales' plus the 9,10,000 more sales' share: put in 30 days of them more, 74,794.52; each year 9,10,000 ×
 *   35% × 1.1^k × 68.8% more profit, 2,19,128 × 1.1^k, less a tenth of that working capital grown, 74,794.52 × 1.1^(k−1)
 *   × 10%, from 2027-28; left at book value 74,794.52 × 1.1^4 more. On the old sales' flows, −34,74,876.71, 9,09,098.80,
 *   9,90,244.01, 11,05,906.21, 12,41,602.85, 13,98,985.00 and 18,52,035.62, that gives −35,49,671.23, 11,28,226.80,
 *   12,23,805.36, 13,62,823.69, 15,24,212.08, 17,09,855.15 and 19,61,542.28, the engine's to the paisa. (25.298% and
 *   ₹18,67,503 at the old sales before CONV2; 25.145% and ₹18,74,856 before CONV3.)
 * - CMA data: case W's limit by the turnover method for 2027-28: 25% of 310 lakh less the larger of 5% of it and
 *   108.3 − 102.95 lakh, so 77.5 − 15.5 = ₹62 lakh.
 * - The estimate: the flat with Basic bedrooms, ₹11,65,322 by the second computation (engine/architect-check.ts), about
 *   ₹11.7 lakh.
 * - Projections: case P (tests/proj-cases.ts), the limit for 2027-28: 25% of 2,37,60,000 = 59,40,000 less the net working
 *   capital 27,10,914 (tests/projections.test.ts), ₹32,29,086, about ₹32.3 lakh.
 * - The eligibility: case R1, room ₹1,25,000 a month for months 1 to 180 and ₹60,000 for months 181 to 300, each
 *   discounted at 8.5% a year (0.0070833 a month) and summed, 1,40,52,044.26, down to the thousand ₹1,40,52,000, about
 *   ₹1.41 crore.
 * - The schedule: ₹25,00,000 at 10.5% a year, 6 months' holiday, then 78 EMIs: 25,00,000 × r(1+r)^78 ÷ ((1+r)^78 − 1) =
 *   44,358.10, up to the rupee 44,359.
 */
import { describe, expect, it } from 'vitest';
import { architectCheck } from '../engine/architect-check';
import { inputOf } from '../site/src/estimate/plan-model';
import { SAMPLE_ESTIMATE_CASE, SAMPLE_REPORT_CASE } from '../site/src/home/samples';
import { SAMPLE_PROJ_LAST, tiles } from '../site/src/home/tiles';
import { preview as reportPreview } from '../site/src/report/model';
import { P_LAST } from './proj-cases';

const T = tiles(), tile = (id: string) => T.find((t) => t.id === id)!;
const inr = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

describe('home\'s tiles, each figure worked a second way', () => {
  it('seven tiles, the report first (Rahul, UX-4.5), each linking its tool', () => {
    expect(T.map((t) => t.id)).toEqual(['report', 'dscr', 'cma', 'estimate', 'projections', 'eligibility', 'schedule']);
    expect(T.map((t) => t.href)).toEqual(['/project-report/', '/dscr/', '/cma/', '/estimate/', '/projections/', '/eligibility/', '/repayment-schedule/']);
  });

  it('the DSCR: the weakest year 2033-34 at 1.36, by closed form', () => {
    const L = 12_00_000, r = 0.01, n = 96, g = (1 + r) ** n, emi = (L * r * g) / (g - 1);
    const B = (k: number) => L * (1 + r) ** k - (emi * ((1 + r) ** k - 1)) / r;
    let at = 0, lowest = { fy: '', dscr: Infinity };
    for (let k = 0; k < 9; k++) {
      const count = k === 0 || k === 8 ? 6 : 12, interest = count * emi - (B(at) - B(at + count));
      const pbt = 4_50_000 - interest, dscr = (pbt * (1 - 0.312) + interest) / (count * emi), fy = `${2026 + k}-${String(27 + k).padStart(2, '0')}`;
      if (dscr < lowest.dscr) lowest = { fy, dscr };
      at += count;
    }
    expect(lowest.fy).toBe('2033-34');
    expect(lowest.dscr).toBeCloseTo(1.359173, 6);
    const d = tile('dscr');
    expect([d.fig.big, d.fig.unit]).toEqual([lowest.dscr.toFixed(2), '×']);
    expect(d.fig.label).toContain(lowest.fy);
  });

  it('the project report: its return 32.2% per year, found again by halving, and its worth at the loan\'s rate', () => {
    const w = reportPreview(SAMPLE_REPORT_CASE).view!.tables.find((t) => t.id === 'worth')!;
    const flows = w.rows.slice(0, 7).map((row, k) => ({ years: Math.min(k, 5), amount: row.n![0] as number }));
    expect(SAMPLE_REPORT_CASE.loan.disbursed).toBe('2026-04');
    const pv = (r: number) => flows.reduce((t, f) => t + f.amount / (1 + r) ** f.years, 0);
    let a = 0, b = 1;
    for (let k = 0; k < 100; k++) { const m = (a + b) / 2; if (pv(m) > 0) a = m; else b = m; }
    expect(a * 100).toBeCloseTo(32.226347, 5);
    expect(inr(pv(0.1))).toBe('₹28,32,015');
    expect(inr(-flows[0].amount)).toBe('₹35,49,671');
    const r = tile('report');
    expect([r.fig.big, r.fig.unit]).toEqual([`${(a * 100).toFixed(1)}%`, 'per year']);
    expect(r.film.id === 'report' && r.film.cost).toBe('₹35,49,671');
  });

  it('CMA data: ₹62 lakh, the turnover method by hand', () => {
    const lakh = 0.25 * 310 - Math.max(0.05 * 310, 108.3 - 102.95);
    expect(lakh).toBeCloseTo(62, 9);
    const c = tile('cma');
    expect([c.fig.about, c.fig.big, c.fig.unit, c.fig.full]).toEqual([undefined, '₹62', 'lakh', inr(lakh * 1e5)]);
    expect(c.fig.label).toContain('2027-28');
  });

  it('the estimate: about ₹11.7 lakh, the second computation\'s total', () => {
    const total = architectCheck(inputOf(SAMPLE_ESTIMATE_CASE)).total;
    expect(inr(total)).toBe('₹11,65,322');
    const e = tile('estimate');
    expect([e.fig.about, e.fig.big, e.fig.unit, e.fig.full]).toEqual([true, `₹${(total / 1e5).toFixed(1)}`, 'lakh', inr(total)]);
  });

  it('projections: case P\'s limit for 2027-28, about ₹32.3 lakh', () => {
    expect(SAMPLE_PROJ_LAST).toEqual(P_LAST);
    const limit = 0.25 * 2_37_60_000 - 27_10_914;
    expect(limit).toBe(32_29_086);
    const p = tile('projections');
    expect([p.fig.about, p.fig.big, p.fig.unit, p.fig.full]).toEqual([true, `₹${(limit / 1e5).toFixed(1)}`, 'lakh', inr(limit)]);
    expect(p.fig.label).toContain('2027-28');
  });

  it('the eligibility: about ₹1.41 crore, the room each month discounted by hand', () => {
    const r = 0.085 / 12;
    let pv = 0;
    for (let m = 1; m <= 300; m++) pv += (m <= 180 ? 1_25_000 : 60_000) / (1 + r) ** m;
    expect(pv).toBeCloseTo(1_40_52_044.26, 1);
    const largest = Math.floor(pv / 1000) * 1000, g = tile('eligibility');
    expect([g.fig.about, g.fig.big, g.fig.unit, g.fig.full]).toEqual([true, `₹${(largest / 1e7).toFixed(2)}`, 'crore', inr(largest)]);
  });

  it('the schedule: ₹44,359 per month, by closed form and up to the rupee', () => {
    const L = 25_00_000, r = 0.105 / 12, g = (1 + r) ** 78, emi = (L * r * g) / (g - 1);
    expect(emi.toFixed(2)).toBe('44358.10');
    const s = tile('schedule');
    expect(s.fig.big).toBe(inr(Math.ceil(emi)));
    expect(s.fig.label).toContain('6-month moratorium');
  });

  it('every figure is the engine\'s own sample answer, never a count of pages or tools', () => {
    for (const t of T) expect(t.fig.big).toMatch(/^(₹[\d.,]+|[\d.]+%?)$/);
  });
});
