/** TAX1 (D-POL-28): losses carried in from before the first year, as typed, read by one parser into the engine's
 * `LossesBefore`, for the DSCR and the project report alike (the boxes: `Losses.tsx`). */
import { parseAmount } from '../../engine/parse';
import { BUSINESS_LOSS_YEARS } from '../../engine/dscr';
import type { LossesBefore } from '../../engine/tax';

/** Losses carried in, as typed: amounts in rupees, the year as 2024-25. `count` 'no': the user chose to set no loss off
 * (engine/data/defaults.json `losses`, changed in place). `more`: a business loss from each further year, on its own line
 * (TAX1b): each lasts eight years from its own. */
export interface LossesText { business?: string; fy?: string; more?: LossYearText[]; depreciation?: string; count?: 'no';
  /** TAX1c: of each year's profit, the rent or interest a year, which is not the business's: asked once a business loss is. */
  other?: string }
export interface LossYearText { business?: string; fy?: string }

/** The business losses typed, a line a year: the first line, then each added (blank lines included, to keep their place). */
export const lossRowsOf = (t?: LossesText): LossYearText[] => [{ business: t?.business, fy: t?.fy }, ...(t?.more ?? [])];

/** The losses carried in, read from what is typed: undefined when nothing is; an amount not understood stays NaN, so the
 * engine asks for it again (lossesBeforeNeeds), never taken as nil. */
export function lossesOfText(t?: LossesText): LossesBefore | undefined {
  const read = (x?: string) => (x?.trim() ? parseAmount(x) ?? NaN : undefined);
  if (t?.count === 'no') return { notCounted: true };
  const business = lossRowsOf(t).filter((r) => r.business?.trim()).map((r) => ({ fy: r.fy ?? '', amount: read(r.business) as number }));
  const depreciation = read(t?.depreciation);
  if (!business.length && depreciation === undefined) return undefined;
  return { ...(business.length ? { business } : {}), ...(depreciation !== undefined ? { depreciation } : {}) };
}

/** TAX1c: the rent or interest a year inside the profit, asked once a business loss is typed and set off: a business loss
 * is never set off against it. Undefined when not asked or blank; NaN when not understood, so the engine asks again. */
export function nonBusinessOf(t?: LossesText): number | undefined {
  if (t?.count === 'no' || !lossRowsOf(t).some((r) => !!r.business?.trim()) || !t?.other?.trim()) return undefined;
  return parseAmount(t.other) ?? NaN;
}

/** Whether a loss carried in is typed at all (a business loss or the depreciation). */
export const lossesTyped = (t?: LossesText) => lossRowsOf(t).some((r) => !!r.business?.trim()) || !!t?.depreciation?.trim();

/** The eight years before the first year, latest first: the years a business loss carried in may have arisen in and still
 * count (engine/data/tax.json `losses.businessYears`). */
export function lossYearsBefore(first?: string): string[] {
  const y = Number(first?.slice(0, 4));
  if (!first || !Number.isFinite(y)) return [];
  return Array.from({ length: BUSINESS_LOSS_YEARS }, (_, i) => `${y - 1 - i}-${String((y - i) % 100).padStart(2, '0')}`);
}
