/**
 * The figures a paper's charts write in lakh or crore (UX-43.10), for the tests that hold every printed figure to a
 * source (rule 12): a chart's figure counts as shown only when it is the very amount the chart draws, written short by
 * the shared helper (`chartFigure`). A figure the helper would not write from that amount is not returned, so the test
 * still catches it.
 */
import type { Block, Doc } from '../site/src/doc/doc';
import { limitsShort } from '../site/src/doc/doc';
import { chartFigure, chartHead, chartScale, type ChartScale } from '../site/src/money';

const UNIT: Record<number, ChartScale['unit']> = { 1000: 'thousand', 100000: 'lakh', 10000000: 'crore' };

function walk(b: Block, out: string[]) {
  if (b.kind === 'drawing' || b.kind === 'glance') { for (const x of b.plain) walk(x, out); }
  if (b.kind === 'chart' && b.chart.scale && UNIT[b.chart.scale] && b.chart.decimals !== undefined) {
    const s: ChartScale = { unit: UNIT[b.chart.scale], places: b.chart.decimals };
    for (const r of b.chart.rows) {
      r.values.forEach((v, k) => { if (chartFigure(v, s) === r.texts[k]) out.push(r.texts[k]); });
      // A figure beside the row (the schedule's balance at the year's end) is written by the same helper and scale.
      if (r.note && /^-?[\d,]+\.\d+$/.test(r.note)) out.push(r.note);
    }
  }
  if (b.kind === 'glance') {
    const keep = (s: ChartScale, pairs: [number | undefined, string][]) => { out.push(chartHead(s)); for (const [v, t] of pairs) if (chartFigure(v, s) === t) out.push(t); };
    const d = b.glance.dscr, p = b.glance.pl;
    if (d) keep(chartScale(d.rows.flatMap((r) => [r.cash, r.due])), d.rows.flatMap((r): [number, string][] => [[r.cash, r.cashText], [r.due, r.dueText]]));
    if (p) keep(chartScale(p.rows.flatMap((r) => [r.sales, r.pat, r.ebitda])), p.rows.flatMap((r): [number | undefined, string][] => [[r.sales, r.salesText], [r.ebitda, r.ebitdaText], [r.pat, r.patText]]));
  }
  if (b.kind === 'limits') { const s = limitsShort(b.limits); out.push(s.unit, ...b.limits.rows.map((r) => s.text(r.value))); }
}

export function shortFigures(d: Doc): string[] {
  const out: string[] = [];
  for (const part of d.parts) for (const b of part.blocks) walk(b, out);
  return out;
}
