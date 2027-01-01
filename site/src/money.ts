/**
 * Money on screen (POL3, UX-32 §5): the one formatter every tool's screen writes a rupee figure with. It works nothing
 * out: each figure is the engine's, written here in whole rupees or in the unit its headline set.
 *
 * - Whole rupees, never paise: ₹12,34,567 (`rupees`). Paise belong only on a paper whose form asks for them (`doc/`).
 * - The headline sets the unit and the precision (`scaleOf`), and every card in its view follows it (`inScale`), so
 *   "about ₹77.8 lakh" never stands beside 77.77, nor a crore headline beside a card in lakh.
 * - A table of amounts is in whole rupees with "In rupees" once in its head (`IN_RUPEES`), never ₹ on every cell, and
 *   ends in a ruled total (the engine's sum, `castWithTotal` in `engine/cast.ts`).
 * Lakh and crore stay for headings, verdicts and the cards under them (NUM1); a sum a reader redoes keeps whole rupees.
 */
import { parseAmount } from '../../engine/parse';
import { CRORE, LAKH, inr } from '../../engine/util';

const ok = (n?: number): n is number => n !== undefined && n !== null && Number.isFinite(n);

/** A figure in whole rupees with its sign: ₹12,34,567. Never paise. */
export const rupees = (n?: number) => (ok(n) ? `${n < 0 && Math.round(n) !== 0 ? '-' : ''}₹${inr(Math.abs(n))}` : '—');
/** The same without the ₹, for a table whose head says "In rupees" once. */
export const whole = (n?: number) => (ok(n) ? inr(Math.round(n) === 0 ? 0 : n) : '—');
/** The head of a table of amounts, said once. */
export const IN_RUPEES = 'In rupees';

/** The unit and the places a view's figures are written in, as its headline set them. */
export interface Scale { unit: 'rupee' | 'lakh' | 'crore'; places: number }
/** The headline's scale, by `lakhCrore`'s rule: under a lakh whole rupees, then lakh to `places`, from a crore (after
 * rounding) crore to two places, as `lakhCrore` writes it. */
export function scaleOf(headline: number, places = 2): Scale {
  const a = Math.abs(headline);
  if (!Number.isFinite(a) || Math.round(a) < LAKH) return { unit: 'rupee', places: 0 };
  return +(a / LAKH).toFixed(places) >= 100 ? { unit: 'crore', places: 2 } : { unit: 'lakh', places };
}
const UNIT = { rupee: 1, lakh: LAKH, crore: CRORE } as const;
/** The figure alone in the view's unit and places, trailing zeros kept so a column's figures line up: 77.80. */
export function figureIn(n: number, s: Scale): string {
  if (s.unit === 'rupee') return whole(n);
  return inr(n / UNIT[s.unit], s.places);
}
/** The figure with its rupee sign and unit, in the view's scale: ₹77.80 lakh; ₹12,345 under a lakh's scale. */
export function inScale(n: number, s: Scale): string {
  if (!ok(n)) return '—';
  if (s.unit === 'rupee') return rupees(n);
  const t = figureIn(Math.abs(n), s);
  return `${n < 0 && +t !== 0 ? '-' : ''}₹${t} ${s.unit}`;
}
/** The unit's word for a head ("₹ lakh"), or "₹" for whole rupees. */
export const unitHead = (s: Scale) => (s.unit === 'rupee' ? '₹' : `₹ ${s.unit}`);

/**
 * A chart's figures in the Indian short form (Rahul, review 10-12-2026, UX-43.10: "we can do figures in lakhs to save
 * space or in crores"): the labels on the bars, axes and keys of every chart, page and papers alike. One unit a chart,
 * from its largest figure: crore from a crore (after rounding), else lakh, thousand only when the whole chart is under a
 * lakh; said once in the chart's head (`chartHead`), never on each bar. One place (crore two), or two where one would
 * print two different amounts alike (never more: amounts a thousand rupees apart in lakh are the same bar). Tables, headlines and statements keep their forms above; screen-reader text
 * keeps the whole rupee figure (`rupees`). It works nothing out: each figure is the engine's, written shorter.
 */
export interface ChartScale { unit: 'thousand' | 'lakh' | 'crore'; places: number }
const PER = { thousand: 1000, lakh: LAKH, crore: CRORE } as const;
/** What one of the chart's units is in rupees (100000 for lakh): the Word and Excel charts divide by it. */
export const chartPer = (s: ChartScale) => PER[s.unit];
/** The chart's figure alone in its unit: 12.3; a minus only where the figure printed is not nought. */
export function chartFigure(n: number | undefined, s: ChartScale): string {
  if (!ok(n)) return '—';
  const t = inr(Math.abs(n) / PER[s.unit], s.places);
  return `${n < 0 && /[1-9]/.test(t) ? '-' : ''}${t}`;
}
/** The unit and places for a chart that prints `values` (every figure it shows, all its series). */
export function chartScale(values: readonly (number | undefined)[]): ChartScale {
  const fine = values.filter(ok), most = Math.max(0, ...fine.map(Math.abs));
  // Crore only from ten crore: below it a bar of profit would read 0.05, too small to say anything (lakh to 999.9).
  const unit = +(most / LAKH).toFixed(1) >= 1000 ? 'crore' : +(most / 1000).toFixed(1) >= 100 ? 'lakh' : 'thousand';
  // Apart in whole rupees, never alike in print where two places can tell them apart: Rahul's "1 or 2 decimals".
  const apart = [...new Set(fine.map((n) => Math.round(n)))];
  // Crore to two, as the headline writes it (`scaleOf`): a tenth of a crore is ten lakh, too coarse for a bar's figure.
  let places = unit === 'crore' ? 2 : 1;
  while (places < 2 && new Set(apart.map((n) => chartFigure(n, { unit, places }))).size < apart.length) places++;
  return { unit, places };
}
/** The chart's unit, said once in its head: "₹ lakh". */
export const chartHead = (s: ChartScale) => `₹ ${s.unit}`;
/** A figure with its unit, where a chart's figure must stand alone in a line: "₹12.3 lakh". */
export const chartAmount = (n: number | undefined, s: ChartScale) => (ok(n) ? `${n < 0 && chartFigure(n, s).startsWith('-') ? '-' : ''}₹${chartFigure(Math.abs(n), s)} ${s.unit}` : '—');

/** An amount typed any way ("7.7 Cr", "770000") as its rupees with their commas, put in the box once it is left. */
export const tidyAmount = (t: string) => { const n = t.trim() ? parseAmount(t) : undefined; return n === undefined ? t : inr(n, Number.isInteger(n) ? 0 : 2); };
