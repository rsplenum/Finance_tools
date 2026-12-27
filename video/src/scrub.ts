import kiran from './kiran.json';
import { T } from './timing';

/**
 * The cockpit's hand. A position runs along the engine's own stops (scripts/prepare-assets.mjs): 0 to 10 the loan comes
 * down, 10 to 16 the fixed costs, 16 to 24 the tenure lengthens, 24 to 36 costs and tenure move together to Kiran's own
 * case. Figures show only at a stop; dots glide between two. No React here, so the sounds read the same motion.
 */
export const LAST = kiran.stops.length - 1;
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2), soft = (t: number) => t * t * (3 - 2 * t), even = (t: number) => t;
type Key = [number, number, ((t: number) => number)?];
const along = (keys: Key[]) => (f: number): number => {
  for (let i = 1; i < keys.length; i++) { const [f0, a] = keys[i - 1], [f1, b, way = ease] = keys[i]; if (f < f1) return f <= f0 ? a : a + (b - a) * way((f - f0) / (f1 - f0)); }
  return keys[keys.length - 1][1];
};
export const position = along([[T.loan - 6, 0], [T.costs - 5, 10], [T.costs - 1, 10], [T.timelines - 4, 16], [T.timelines, 16], [T.sliders + 10, 24], [T.every + 4, 24], [T.three - 4, 27, soft], [T.sensitivity + 14, 33, even], [T.together, LAST, soft]]);
/** The DSCR benchmark the user sets, a step of 0.05 at a time. */
const level = along([[T.level + 6, 1.25], [T.requirement + 2, kiran.marks.user]]);
export const benchmark = (f: number) => Math.round(level(f) * 20) / 20;
/** The benchmark as its line glides. */
export const benchmarkLine = level;
/** The frames a detent is felt on, never two within three frames. */
export const detents: number[] = [];
for (let f = T.loan - 8; f < T.together + 4; f++) if ((Math.round(position(f - 1) / 2) !== Math.round(position(f) / 2) || benchmark(f - 1) !== benchmark(f)) && f - (detents.at(-1) ?? -9) >= 3) detents.push(f);
