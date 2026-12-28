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
  if (b.kind === 'drawing' || b.kind === 'glance' || b.kind === 'side') { for (const x of b.plain) walk(x, out); }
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

/**
 * The annual statements as the paper prints them in ₹ lakh (D-DOC-41), for the same tests: every amount of the Excel
 * copy's own statements (the tables marked `again`), its exact figure where the cell holds one and its printed rupees
 * where not, divided by 1,00,000 and rounded to two places here, apart from the paper's own formatter. A lakh figure
 * on paper that is none of these was worked out somewhere else, and the test still catches it.
 */
/** Rupees in ₹ lakh to two places, by whole hundredths of a lakh (₹1,000 each) and never through 0.595's float: "4,00,392" or a number. */
export function lakhOf(v: number | string): string {
  const r = typeof v === 'number' ? v : Number(v.replace(/,/g, '').replace('−', '-')), n = Math.floor((Math.abs(r) + 500) / 1000), s = String(n).padStart(3, '0');
  return `${r < 0 && n ? '−' : ''}${s.slice(0, -2)}.${s.slice(-2)}`;
}
/** A printed line's cells in ₹ lakh: a rupee figure turned, a ratio or a word left as it is. */
export const lakhCells = (cells: (string | undefined)[]) => cells.map((c) => (c && /^[−-]?[\d,]+$/.test(c) ? lakhOf(c) : c));

export function lakhFigures(d: Doc): string[] {
  const out: string[] = [], lakh = (v: number) => lakhOf(Math.abs(v));
  const walk = (b: Block) => {
    if (b.kind === 'drawing' || b.kind === 'glance' || b.kind === 'side') b.plain.forEach(walk);
    if (b.kind !== 'table' || !b.again) return;
    for (const r of b.table.rows) for (const c of r.cells.slice(1)) {
      if (c.figure?.kind === 'amount') out.push(lakh(c.figure.value));
      else if (!c.figure && /^[−-]?[\d,]+$/.test(c.text)) out.push(lakh(Number(c.text.replace(/[−,-]/g, ''))));
    }
  };
  for (const part of d.parts) part.blocks.forEach(walk);
  return out;
}

export function shortFigures(d: Doc): string[] {
  const out: string[] = [];
  for (const part of d.parts) for (const b of part.blocks) walk(b, out);
  return out;
}
