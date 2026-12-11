/**
 * RANGE1 (D-UX-438): the usual bands by trade, on the project report's data review.
 *
 * A hard limit (`report-review.ts`) is what cannot be; a band is what is usual. A figure past a band's edge, on the side
 * that flatters the case, asks to be confirmed and never blocks: the borrower may know their business is unusual. Every
 * band is a dated, sourced value in `engine/data/report/bands.json` (CLAUDE.md 13); a kind of business with no sourced
 * band is never asked (where the data is silent, flag nothing). A band is never a lender's norm.
 *
 * The figure set against a band is the one typed, or, for the margin, the engine's own: profit before interest,
 * depreciation and tax over sales, in the report's best full year, worked twice (pbdit ÷ sales, and sales less variable
 * and fixed costs over sales) and left out when the two disagree (money-maths-checks).
 */
import DATA from './data/report/bands.json';
import { costsOf, projectReport, type ReportInput } from './report';

/** The kind of business, as the report asks it right after who borrows. */
export type BandKind = 'making' | 'service' | 'trading' | 'profession';
export interface BandSource { id: string; what: string; where: string; date: string; quote: string; checked: boolean }
export interface BandRow {
  id: 'use' | 'margin' | 'price' | 'fixed';
  /** The report's input field the figure is typed in (as `reportLimits`' fields). */
  field: string;
  /** The kinds of business the source speaks for; any other kind is never asked. */
  kinds: BandKind[];
  /** The usual band, low to high, in % (a use, a margin or a growth a year). */
  usual: [number, number];
  /** The side that flatters the case: a figure past this edge asks to be confirmed. */
  ask: 'above' | 'below';
  /** Who the band is usual for, in a few plain words. */
  who: string;
  source: string;
}
export const BANDS = DATA as unknown as { date: string; reviewBy: string; sources: BandSource[]; bands: BandRow[] };

export interface BandFlag {
  id: BandRow['id'];
  field: string;
  /** The figure set against the band (%), and the year it is in where it is a year's. */
  typed: number; year?: number;
  usual: [number, number];
  /** What it says under the box and on the review line: the figure, the band and who it is usual for, and the question;
   * the source is shown beside it, a tap away. */
  text: string;
  /** The source, shown beside the question. */
  source: BandSource;
  /** What the borrower confirms: the band and the figure, so a change in the figure asks again. */
  key: string;
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const pct = (v: number) => `${Math.round(v * 10) / 10}%`;
const past = (b: BandRow, v: number) => (b.ask === 'above' ? v > b.usual[1] : v < b.usual[0]);

/** The report's best full-year margin (%), worked two ways; none until the report can be worked or when they disagree. */
export function bestMargin(x: ReportInput): { pct: number; year: number } | undefined {
  const r = projectReport(x);
  if (!('years' in r)) return undefined;
  let best: { pct: number; year: number } | undefined;
  r.years.forEach((y, k) => {
    if (y.months < 12 || !(y.sales > 0)) return;
    const a = (y.pbdit / y.sales) * 100, b = ((y.sales - y.variable - y.fixed) / y.sales) * 100;
    if (Math.abs(a - b) > 1e-6) return;
    if (!best || a > best.pct) best = { pct: a, year: k + 1 };
  });
  return best;
}

/** The figures typed that sit past a usual band, each with its question; none for a kind no source speaks for. */
export function reportBands(x: ReportInput, kind: BandKind | undefined): BandFlag[] {
  if (!kind) return [];
  const out: BandFlag[] = [];
  for (const b of BANDS.bands) {
    if (!b.kinds.includes(kind)) continue;
    const source = BANDS.sources.find((s) => s.id === b.source) as BandSource;
    const flag = (typed: number, text: string, year?: number) =>
      out.push({ id: b.id, field: b.field, typed, ...(year ? { year } : {}), usual: b.usual, text, source, key: `${b.id}:${b.usual.join('-')}:${typed}` });
    const band = `${b.usual[0] === b.usual[1] ? pct(b.usual[0]) : `${b.usual[0]} to ${pct(b.usual[1])}`}`;
    if (b.id === 'use') {
      const u = x.utilisationPct ?? [];
      const k = u.findIndex((v) => isNum(v) && v >= 0 && v <= 100 && past(b, v));
      if (k >= 0) flag(u[k], `Year ${k + 1} at ${pct(u[k])} is above the usual: ${b.who} used ${band} of their capacity. Is ${pct(u[k])} right?`, k + 1);
    } else if (b.id === 'margin') {
      const v = costsOf(x).variablePct;
      if (!isNum(v) || v < 0 || v >= 100) continue;
      const m = bestMargin(x);
      if (m && past(b, m.pct)) flag(Math.round(m.pct * 10) / 10, `A margin of ${pct(m.pct)} in year ${m.year} is above the usual: ${b.who} kept ${band} of sales before interest, depreciation and tax. Are the costs right?`, m.year);
    } else {
      const v = b.id === 'price' ? x.priceGrowthPct : x.fixedGrowthPct;
      if (isNum(v) && v > -100 && past(b, v)) flag(v, b.ask === 'above'
        ? `${pct(v)} a year is above the usual: ${b.who} is ${band} a year. Is ${pct(v)} right?`
        : `${pct(v)} a year is below the usual: ${b.who} is ${band} a year. Is ${pct(v)} right?`);
    }
  }
  return out;
}
