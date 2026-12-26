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
import RATIO_DATA from './data/ratios.json';
import { GOING_RATE } from './loan-share';
import { REPO, REPO_TEXT } from './repo-rate';
import { SENSE } from './sense';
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
  /** How far past the edge asks (our own rule, its reason in `why`): 1 at the edge, 2 at twice it. */
  far: number;
  /** The use of the capacity: only the first year of sales is asked. */
  years?: 'first';
  why: string;
  /** What the band says to a figure past it, in plain words and no figure (rule 12). */
  says: string;
  source: string;
}
export const BANDS = DATA as unknown as { date: string; reviewBy: string; sources: BandSource[]; bands: BandRow[] };

export interface BandFlag {
  id: BandRow['id'] | 'rate' | 'wcRate';
  field: string;
  /** The figure set against the band (%). */
  typed: number;
  usual: [number, number];
  /** The figure against its band as an inequality (EQN1): `First year’s use 90% > usual 74.8 to 75.5%`. */
  eq: string;
  /** The band's own words (no figure), and the one question. */
  says: string; question: string;
  /** All three, for the review line; the source is shown beside it. */
  text: string;
  /** The source, shown beside the question. */
  source: BandSource;
  /** What the borrower confirms: the band and the figure, so a change in the figure asks again. */
  key: string;
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const pct = (v: number) => `${Math.round(v * 10) / 10}%`;
/** The edge a figure must pass to ask: the band's own edge, or `far` times it. */
export const edgeOf = (b: BandRow) => (b.ask === 'above' ? b.usual[1] * b.far : b.usual[0] / b.far);
const past = (b: BandRow, v: number) => (b.ask === 'above' ? v > edgeOf(b) : v < edgeOf(b));

/** The report's best full-year margin (%), worked two ways; none until the report can be worked or when they disagree. */
export function bestMargin(x: ReportInput): { pct: number; fy: string } | undefined {
  const r = projectReport(x);
  if (!('years' in r)) return undefined;
  let best: { pct: number; fy: string } | undefined;
  r.years.forEach((y) => {
    if (y.months < 12 || !(y.sales > 0)) return;
    const a = (y.pbdit / y.sales) * 100, b = ((y.sales - y.variable - y.fixed) / y.sales) * 100;
    if (Math.abs(a - b) > 1e-6) return;
    if (!best || a > best.pct) best = { pct: a, fy: y.fy };
  });
  return best;
}

/**
 * RATE-FLOOR (D-UX-175, D-DATA-31): a loan's rate typed under RBI's repo rate asks once, whatever the business, as banks
 * price over it. The floor is the one home's (`engine/repo-rate.ts`); the band drawn runs from it to the going rate. A
 * rate the box already questions as a month's rate or a fraction (`engine/sense.ts`) is not asked twice.
 */
export const RATE_FLOOR = REPO.pct;
const REPO_SOURCE: BandSource = { id: 'repo', what: REPO.what.replace("'", '’'), where: REPO.where, date: REPO.date, quote: REPO.source, checked: REPO.sure === 'verified' };
function rateFlags(x: ReportInput): BandFlag[] {
  const rows = [['rate', 'loan.ratePct', 'Interest rate', x.loan.ratePct], ['wcRate', 'wcRatePct', 'Interest rate on the limit', x.wcRatePct]] as const;
  return rows.flatMap(([id, field, label, v]) => {
    if (!isNum(v) || v >= RATE_FLOOR || v < SENSE.monthRate.below) return [];
    const eq = `${label} ${v}% < RBI’s repo rate ${REPO_TEXT}`, says = RATIO_DATA.rate.says, question = `Is ${v}% right?`;
    return [{ id, field, typed: v, usual: [RATE_FLOOR, GOING_RATE.pct], eq, says, question, text: `${eq}. ${says} ${question}`, source: REPO_SOURCE, key: `${id}:${RATE_FLOOR}:${v}` }];
  });
}

/** The figures typed that sit past a usual band, each with its question; none for a kind no source speaks for. */
export function reportBands(x: ReportInput, kind: BandKind | undefined): BandFlag[] {
  const out: BandFlag[] = rateFlags(x);
  if (!kind) return out;
  for (const b of BANDS.bands) {
    if (!b.kinds.includes(kind)) continue;
    const source = BANDS.sources.find((s) => s.id === b.source) as BandSource;
    // The figure against its band as an inequality (EQN1), then the band's own words, then the one question.
    const flag = (label: string, typed: number, question: string) => {
      const usual = `usual ${b.usual[0]} to ${pct(b.usual[1])}`, sign = b.ask === 'above' ? '>' : '<';
      const eq = `${label} ${pct(typed)} ${sign} ${b.far === 1 ? usual : `${b.far} × ${usual}`}`;
      out.push({ id: b.id, field: b.field, typed, usual: b.usual, eq, says: b.says, question, text: `${eq}. ${b.says} ${question}`, source, key: `${b.id}:${b.usual.join('-')}:${typed}` });
    };
    if (b.id === 'use') {
      const u = (x.utilisationPct ?? []).slice(0, b.years === 'first' ? 1 : undefined);
      const k = u.findIndex((v) => isNum(v) && v >= 0 && v <= 100 && past(b, v));
      if (k >= 0) flag(k === 0 ? 'First-year utilisation' : `Year ${k + 1} utilisation`, u[k], `Is ${pct(u[k])} right?`);
    } else if (b.id === 'margin') {
      const v = costsOf(x).variablePct;
      if (!isNum(v) || v < 0 || v >= 100) continue;
      const m = bestMargin(x);
      if (m && past(b, m.pct)) flag(`Margin in ${m.fy}`, Math.round(m.pct * 10) / 10, 'Are the costs right?');
    } else {
      const v = b.id === 'price' ? x.priceGrowthPct : x.fixedShape ? undefined : x.fixedGrowthPct;
      if (isNum(v) && v > -100 && past(b, v)) flag(b.id === 'price' ? 'The price: growth a year' : 'Fixed costs: growth a year', v, `Is ${pct(v)} right?`);
    }
  }
  return out;
}
