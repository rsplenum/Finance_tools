/**
 * Rahul's business sheet (SHEET1, docs/briefs/sheet/): the project report's At a glance and its right side panel. Every
 * figure on it is the engine's or the borrower's own (rule 12); each one quoted here is worked a second way (rule 15)
 * from the worked example's own figures (tests/report-example.test.ts): building 6,00,000, plant 20,00,000, the term
 * loan 18,00,000 at 10%, sales 5,000 a month × 12 × 60% × ₹220.
 */
import { describe, expect, it } from 'vitest';
import DATA from '../engine/data/report.json';
import DEFAULTS from '../engine/data/defaults.json';
import { docText } from '../site/src/doc/doc';
import { answerRows } from '../site/src/report/answers';
import { reportExample } from '../site/src/report/example';
import { EMPTY, inputOf, preview, type ReportState } from '../site/src/report/model';
import { reviewSums } from '../engine/report-review';
import { inr } from '../engine/util';
import { PARTS_IN_ORDER, sheetBlocks, sheetOf } from '../site/src/report/sheet';

const DATE = '15-10-2026';
const num = (t: string) => Number(t.replace(/[₹,]/g, ''));

describe('the business sheet (SHEET1)', () => {
  it('blank: nothing written, every part waiting, provisional', () => {
    const m = sheetOf(EMPTY, preview(EMPTY), DATE);
    expect(m.written).toEqual([]);
    expect(m.provisional).toBe(true);
    expect([m.key, m.cost.rows, m.means.rows, m.ops, m.ratios, m.notes].every((x) => x.length === 0)).toBe(true);
  });

  it('half-filled: the cost so far is the typed heads added, marked as leaving the rest out (rule 14, D-UX-358)', () => {
    const ex = reportExample(), s: ReportState = { ...EMPTY, cost: ex.cost }, m = sheetOf(s, preview(s), DATE);
    expect(m.worked).toBe(false);
    expect(m.written).toEqual(expect.arrayContaining(['key', 'money']));
    // By hand: 6,00,000 + 20,00,000 = 26,00,000.
    expect(m.cost.rows.map((r) => r.value)).toEqual(['₹6,00,000', '₹20,00,000']);
    expect(m.cost.total?.value).toBe('₹26,00,000');
    expect(m.cost.leaves).toBeTruthy();
    expect(m.key[0]).toMatchObject({ value: '₹26,00,000' });
    expect(m.ratios).toEqual([]);
  });

  it('complete: the key figures, the two tables and the ratios, each worked a second way', () => {
    const s = reportExample(), p = preview(s), m = sheetOf(s, p, DATE);
    expect(m.written).toEqual(PARTS_IN_ORDER.map(([id]) => id));
    expect(m.name).toBe('Meera Foods');
    // The cost: its lines add to its total (a second route to the table's own sum), and the means to the same total.
    const add = (rows: { n?: number }[]) => rows.reduce((a, r) => a + (r.n ?? NaN), 0);
    expect(add(m.cost.rows)).toBeCloseTo(m.cost.total!.n!, 2);
    expect(add(m.means.rows)).toBeCloseTo(m.means.total!.n!, 2);
    expect(m.cost.total!.value).toBe(m.means.total!.value);
    // Building 6,00,000 + plant 20,00,000 + the holiday's interest 60,000 + the margin 2,73,403 = 29,33,403.
    expect(num(m.cost.total!.value)).toBe(600000 + 2000000 + 60000 + 273403);
    const [cost, loan, own, wc, sales] = m.key;
    expect(cost).toMatchObject({ label: 'Cost of the project', value: '₹29,33,403' });
    // 18,00,000 ÷ 29,33,403 = 61.36%; the promoters the rest, 11,33,403 ÷ 29,33,403 = 38.64%.
    expect(loan.value).toBe('₹18,00,000');
    expect(loan.note).toContain(`${((1800000 / 2933403) * 100).toFixed(2)}%`);
    expect(loan.note).toContain('10%');
    expect(own.value).toBe(`₹${(2933403 - 1800000).toLocaleString('en-IN')}`);
    expect(own.note).toContain(`${((1133403 / 2933403) * 100).toFixed(2)}%`);
    expect(wc.label).toMatch(/Working-capital limit/);
    // 5,000 a month × 12 × 60% × ₹220 = 79,20,000 in the first full year.
    expect(sales.value).toBe(`₹${(5000 * 12 * 0.6 * 220).toLocaleString('en-IN')}`);
    expect(sales.note).toContain('60%');
    // The ratios are the check's own verdicts, figure for figure; a short one is marked.
    const checks = (p.checks ?? []).filter((c) => c.verdict !== 'wait' && c.value);
    expect(m.ratios.slice(0, checks.length).map((r) => r.value)).toEqual(checks.map((c) => c.value));
    expect(m.ratios.filter((r) => r.short).length).toBe(checks.filter((c) => c.verdict === 'misses').length);
    // The marks point at notes that exist.
    for (const r of [...m.cost.rows, ...m.means.rows]) if (r.mark) expect(m.notes.some((x) => x.n === r.mark)).toBe(true);
  });

  it('holds no figure the engine, the page or the borrower did not give (rule 12), on paper two figures to a line', () => {
    for (const s of [reportExample(), { ...EMPTY, cost: reportExample().cost }]) {
      const p = preview(s), blocks = sheetBlocks(sheetOf(s, p, DATE)), text = docText({ title: '', parts: [{ name: 'x', blocks }] } as never);
      // The sums so far are the engine's own (`reviewSums`), as the rail shows them before the report is worked.
      const sources = [JSON.stringify(p), JSON.stringify(s), JSON.stringify(answerRows(s)), JSON.stringify(reviewSums(inputOf(s)), (_, x) => (typeof x === 'number' ? inr(x) : x)), JSON.stringify(DATA), JSON.stringify(DEFAULTS), DATE].join('\n');
      const figures = text.replace(/^\d+\. /gm, '').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, '').match(/\d+(?:,\d+)*(?:\.\d+)?/g) ?? [];
      expect(figures.filter((f) => !sources.includes(f))).toEqual([]);
      const figs = blocks.find((b) => b.kind === 'figures');
      expect(figs && figs.kind === 'figures' && figs.cols).toBe(2);
    }
  });
});
