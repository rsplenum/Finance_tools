/**
 * At a glance's top (REV43c, Rahul's image 2): the view, the cost and the NPV, the ratios in three groups with their years,
 * and the takeaways. Every figure is read from the engine for the site's own fictional example (Patil Grain Traders), then
 * worked a second way from the statements the report prints, never taken from the row's notes.
 */
import { describe, expect, it } from 'vitest';
import { preview, type ReportPreview } from '../site/src/report/model';
import { paperDoc } from '../site/src/report/document';
import { REPORT_EXAMPLES } from '../site/src/report/examples';
import { glanceMarks, glanceText, type Glance } from '../site/src/doc/glance';

const ex = REPORT_EXAMPLES.find((e) => /Patil/.test(JSON.stringify(e.case)))!;
const s = ex.make(new Date('2026-12-11')), p = preview(s) as ReportPreview;
const doc = paperDoc(s, p, '2026-12-11');
const glances = doc.parts.flatMap((x) => x.blocks).flatMap((b) => (b.kind === 'glance' ? [b] : []));
const top = glances.find((b) => b.glance.ratios)!.glance as Glance;
const table = (id: string) => p.view!.tables.find((t) => t.id === id)!;
const row = (id: string, label: string) => table(id).rows.find((r) => r.label === label)!;
const ratio = (label: string) => top.ratios!.groups.flatMap((g) => g.rows).find((r) => r.label === label)!;

describe('At a glance, the top (REV43c)', () => {
  it('draws the view, the ratios and the takeaways before the DSCR and the profit and loss, in two blocks', () => {
    expect(glances).toHaveLength(2);
    expect(glances[0].glance.ratios).toBeDefined();
    expect(glances[1].glance.dscr).toBeDefined();
    expect(top.ratios!.groups.map((g) => g.label)).toEqual(['Repayment capacity', 'Solvency', 'Liquidity', 'Profitability']);
  });

  it('the cost is the cost table’s own lines added again; the NPV the engine’s', () => {
    const t = table('cost'), lines = t.rows.filter((r) => !r.kind), total = t.rows.find((r) => r.kind === 'total')!;
    const byHand = lines.reduce((a, r) => a + (r.n?.[0] ?? 0), 0);
    expect(Math.round(byHand)).toBe(Math.round(total.n![0]!));
    expect(top.head!.cost.n).toBe(total.n![0]);
    expect(top.head!.cost.text).toBe(`₹${total.values[0]}`);
    expect(top.head!.npv!.text).toBe(p.worthTiles!.tiles.find((x) => x.id === 'npv')!.value);
    expect(top.head!.word).toBe('Works');
  });

  it('the DSCR’s years are the DSCR table’s cash over its debt service, year by year', () => {
    const a = row('dscr', 'Cash available (A)').n! as number[], b = row('dscr', 'Debt service (B)').n! as number[];
    const lowest = ratio(p.checks!.find((c) => c.id === 'dscrLowest')!.label);
    lowest.years.forEach((y, i) => expect(y.v!).toBeCloseTo(a[i] / b[i], 2));
    // The weakest year, the figure the row prints and the lender tests, the least of those quotients.
    const least = Math.min(...lowest.years.map((y) => y.v!));
    expect(lowest.value).toBe(least.toFixed(2));
    expect(lowest.level).toBe(1.25);
    expect(lowest.verdict).toBe('meets');
  });

  it('the average DSCR is all the cash over all the debt service, one figure against its own benchmark', () => {
    const a = row('dscr', 'Cash available (A)').n! as number[], b = row('dscr', 'Debt service (B)').n! as number[];
    const yrs = table('dscr').columns.filter((c) => c !== 'Total').length;
    const sum = (x: number[]) => x.slice(0, yrs).reduce((m, v) => m + v, 0);
    const avg = ratio(p.checks!.find((c) => c.id === 'dscrAverage')!.label);
    expect(avg.one).toBeCloseTo(sum(a) / sum(b), 2);
    expect(avg.value).toBe((sum(a) / sum(b)).toFixed(2));
    expect(avg.levelText).toBe('≥ 1.50');
  });

  it('each other ratio prints the engine’s check and draws its years from the engine’s ratio rows', () => {
    for (const c of p.checks!.filter((k) => !k.id.startsWith('dscr'))) {
      const r = ratio(c.label), rr = p.ratios!.find((x) => x.id === c.id);
      expect(r.value).toBe(c.value);
      expect(r.verdict).toBe(c.verdict);
      if (r.years.length) expect(r.years.map((y) => y.v)).toEqual(rr!.years.map((y) => y.value));
    }
  });

  it('takes away a tick for each group that meets, and words for the NPV by its sign', () => {
    expect(top.takeaways!.items.every((t) => t.ok)).toBe(true);
    expect(top.takeaways!.items.map((t) => t.text)).toContain('Earns more than its money costs, at the loan’s rate');
  });

  it('stays inside its width at the A4 line and at a phone’s, and reads aloud what it prints', () => {
    for (const w of [511, 259]) {
      const { h, marks } = glanceMarks(top, w);
      expect(h).toBeGreaterThan(0);
      for (const m of marks) if (m.k === 'rect') expect(m.x + m.w).toBeLessThanOrEqual(w + 0.01);
    }
    const said = glanceText(top).join('\n');
    expect(said).toContain('Repayment capacity: Can the business pay the loan from what it earns?');
    expect(said).not.toMatch(/Meets\n|\| Meets/);
  });
});

describe('the answer card (REV43c, Rahul’s image 1)', () => {
  it('says the largest loan, the ask and the headroom once, and the least-to-spare year as cash ÷ cover = what it pays', async () => {
    const { carryView } = await import('../site/src/report/model');
    const { carry } = await import('../engine/capacity');
    const { inputOf } = await import('../site/src/report/model');
    const cv = carryView(s)!;
    const c = carry(inputOf(s)) as Extract<ReturnType<typeof carry>, { carries: number }>;
    const digits = (t: string) => Number(t.replace(/[^\d]/g, ''));
    const [most, asked, spare] = cv.card!.figures.map((f) => f.value);
    expect(digits(most)).toBe(c.carries);
    expect(digits(asked)).toBe(c.asked);
    // The headroom a second way: the largest less the ask, and its share of the ask.
    expect(digits(spare)).toBe(c.carries - c.asked);
    expect(cv.card!.figures[2].note).toBe(`${(((c.carries - c.asked) / c.asked) * 100).toFixed(1)}% above the ask`);
    // The sum: cash ÷ cover, rounded down, is what it can pay.
    const [cash, cover, pays] = cv.sum!.parts.map((x) => x.value);
    // The cash is shown to the rupee and the engine floors what it can pay from the unrounded cash: a rupee apart at most.
    expect(Math.abs(digits(pays) - digits(cash) / Number(cover))).toBeLessThanOrEqual(1);
    expect(cv.sum!.head).toMatch(/the year with the least to spare/);
  });
});
