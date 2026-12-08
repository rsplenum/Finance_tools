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
