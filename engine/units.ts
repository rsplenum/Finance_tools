/** Exact conversions from 1 ft = 0.3048 m, apart from the library so the rules alone can use them (UXR7); library.ts re-exports them. */
export const SQFT_PER_SQM = 1 / (0.3048 * 0.3048);
export const FT_PER_M = 1 / 0.3048;
export const CFT_PER_CUM = 1 / (0.3048 * 0.3048 * 0.3048);
/** Square metres as whole square feet: a walk's area in sq m for a paper that reads sq ft (UX-39.4). */
export const sqftOf = (sqm: number) => Math.round(sqm * SQFT_PER_SQM);
