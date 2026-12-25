/**
 * One reading a DSCR (Rahul, 24-12-2026: "Make the report's two lowest-DSCR readings agree"). On the project report's
 * café the chart "Cash available for the loan, year by year" and its row "DSCR (cash ÷ repayments due)" read 1.11 for
 * 2027-28 while the "Lowest DSCR" tile and the report's own chart read 1.12: one engine figure, cut to two places by
 * one printer and rounded by the other.
 *
 * The figure, by hand, from the year's own two lines (a second route, apart from the engine's ratio). The example's
 * first year moves a little with the day it is opened; on this test's day, 15-10-2026, cash available is ₹5,83,511
 * and debt service ₹5,21,819. 5,21,819 × 1.118 = 5,83,393.64; the ₹117.36 left over is 0.000225 of the debt service,
 * so the ratio is 1.1182 (on 24-12-2026, the day Rahul read it: ₹5,82,024 over ₹5,21,819 = 1.1154). Either day it is
 * 1.12 to two places: the tile was right, the chart cut it to 1.11.
 *
 * Held here for every example the page can load: each year's reading on the chart is the reading on the report's
 * table (which the report's chart prints), the lowest is the tile's, the cause row's is its year's, and each is the
 * year's cash over its debt service, divided again from the table's own figures.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { canon, mendOf, preview, ratioText } from '../site/src/report/model';
import { REPORT_EXAMPLES } from '../site/src/report/examples';
import { barsSaid, ratio } from '../site/src/worked/Mend';

const TODAY = '2026-10-15';
const rowOf = (t: { rows: { id?: string; label: string; values: string[]; n?: (number | undefined)[] }[] }, f: (r: { id?: string; label: string }) => boolean) => t.rows.find(f);

describe('a year’s DSCR reads the same on the chart, the tile and the report', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(`${TODAY}T12:00:00`)); vi.stubGlobal('location', { search: '' }); });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

  it('rounds to two places, and prints four where two would cross the benchmark', () => {
    expect(ratio(1.115376, 1.25)).toBe('1.12');
    expect(ratio(1.2496, 1.25)).toBe('1.2496');
    expect(ratio(1.25, 1.25)).toBe('1.25');
    expect(ratio(1.2449, 1.25)).toBe('1.24');
    expect(ratio(1.739990, 1.25)).toBe('1.74');
    expect(ratio(2.3)).toBe('2.30');
    expect(ratioText(1.115376, 1.25)).toBe(ratio(1.115376, 1.25));
  });

  it('the café’s 2027-28 is 1.11 everywhere, from ₹5,79,332 over ₹5,21,818', () => {
    // By hand: sales ₹67,17,600 at 60% of capacity; the limit is 75% of a month's debtors, ₹4,14,098.63, at 11% ₹45,550.85.
    // Profit before tax 67,17,600 × 60% − 33,60,000 − 2,74,300 − 2,04,308.65 − 45,550.85 = ₹1,46,400.50, taxed at 31.2%.
    const hand = (0.688 * (0.6 * 6717600 - 3360000 - 274300 - 204308.65 - 0.11 * 0.75 * (6717600 * 30) / 365) + 274300 + 204308.65) / 521818.15;
    expect(hand).toBeCloseTo(579332.19 / 521818.15, 6);
    expect(hand).toBeCloseTo(1.1102, 4);
    const e = REPORT_EXAMPLES.find((x) => x.case.id === 'cafe');
    expect(e).toBeDefined();
    const s = canon(e!.make(new Date(`${TODAY}T12:00:00`))), m = mendOf(s), p = preview(s);
    expect(m?.bars[0]).toMatchObject({ fy: '2027-28' });
    expect(m!.bars[0].dscr).toBeCloseTo(hand, 5);
    expect(m!.bars.map((b) => ratio(b.dscr, m!.level))).toEqual(['1.11', '1.72', '2.32', '2.03', '1.73']);
    expect(barsSaid(m!.bars, m!.level)).toContain('2027-28 1.11, below');
    expect(m!.cause?.rows.find((r) => r.label.startsWith('DSCR'))?.value).toBe('1.11');
    expect(p.view?.key.find((k) => k.label === 'Lowest DSCR')?.value).toBe('1.11');
  });

  for (const e of REPORT_EXAMPLES) {
    it(`${e.case.id}: the chart, the table and the tile print one reading a year`, () => {
      const s = canon(e.make(new Date(`${TODAY}T12:00:00`))), m = mendOf(s), p = preview(s);
      const t = p.view?.tables.find((x) => x.id === 'dscr');
      expect(t).toBeDefined();
      const line = rowOf(t!, (r) => r.label === 'DSCR (A ÷ B)'), cash = rowOf(t!, (r) => r.id === 'available'), due = rowOf(t!, (r) => r.id === 'service');
      expect(line && cash && due).toBeTruthy();
      const years = t!.columns.filter((c) => c !== 'Total');
      if (!m?.bars.length) return;
      const said = barsSaid(m.bars, m.level);
      for (const b of m.bars) {
        const i = years.indexOf(b.fy), onChart = ratio(b.dscr, m.level);
        expect(i, `${e.case.id} ${b.fy} is a year of the table`).toBeGreaterThanOrEqual(0);
        // The report's table, which its own chart prints, says what the Make-it-work chart says.
        expect(line!.values[i], `${e.case.id} ${b.fy}`).toBe(onChart);
        expect(said).toContain(`${b.fy} ${onChart}`);
        // The second route: the year's cash over its debt service, from the table's own two lines (whole rupees).
        const again = (cash!.n![i] as number) / (due!.n![i] as number);
        expect(Math.abs(again - b.dscr), `${e.case.id} ${b.fy} divided again`).toBeLessThan(2 / (due!.n![i] as number) * Math.max(1, b.dscr) + 1e-9);
        // Never a reading on the wrong side of its benchmark.
        expect(Number(onChart.replace(/,/g, '')) >= m.level, `${e.case.id} ${b.fy} side`).toBe(b.dscr >= m.level - 1e-9);
      }
      const tile = p.view?.key.find((k) => k.label === 'Lowest DSCR')?.value;
      if (tile !== undefined) expect(m.bars.map((b) => ratio(b.dscr, m.level))).toContain(tile);
      const cause = m.cause?.rows.find((r) => r.label.startsWith('DSCR'))?.value;
      if (cause !== undefined) expect(m.bars.map((b) => ratio(b.dscr, m.level))).toContain(cause);
    });
  }
});
