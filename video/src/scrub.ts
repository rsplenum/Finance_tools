import kiran from './kiran.json';
import { T } from './timing';

/**
 * The cockpit's one control. A position runs along the engine's own stops: 0 to 8 are a moratorium of 4 to 12 months on
 * ₹40 lakh, 8 to 57 a loan of ₹40 lakh to ₹2.85 crore at 12 months. Figures show only at a stop; dots and bars glide
 * between two. No React here, so the sound cues read the same motion as the picture.
 */
export const LAST = kiran.stops.length - 1, TURN = 8;
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
/** A hand's push: quick, a little past the mark, and back. */
const push = (t: number) => { const s = 1.1; return 1 + (s + 1) * (t - 1) ** 3 + s * (t - 1) ** 2; };
const even = (t: number) => t;
/* 4 to 6 months on the word, the same edit that broke the sheets; on to 12; then the loan, pushed three times and never quite still between; and home */
const KEYS: [number, number, ((t: number) => number)?][] = [
  [T.shift + 3, 0], [T.shift + 20, 2, push], [T.shiftEnd - 9, 2], [T.scale - 4, TURN, ease], [T.scale + 5, TURN],
  [T.scaleEnd + 4, 24, push], [T.stress - 6, 33, even], [T.stress + 6, 41, push], [T.all - 2, 48, even], [T.all + 18, LAST, push], [T.rebuilt - 1, LAST], [T.rebuilt + 20, 0, ease],
];
export const position = (f: number): number => {
  for (let i = 1; i < KEYS.length; i++) {
    const [f0, a] = KEYS[i - 1], [f1, b, way = ease] = KEYS[i];
    if (f < f1) return f <= f0 ? a : Math.min(LAST, Math.max(0, a + (b - a) * way((f - f0) / (f1 - f0))));
  }
  return KEYS[KEYS.length - 1][1];
};
/** Where the control turns over from the moratorium's scale to the loan's, and back: 0 to 1. */
export const roll = (f: number): number => { const s = (a: number, b: number) => ease(Math.min(1, Math.max(0, (f - a) / (b - a)))); return s(T.scale - 5, T.scale + 4) - s(T.rebuilt + 9, T.rebuilt + 15); };
/** The frames a detent is felt on: each month, each seventh stop of the loan, never two within three frames. */
export const detents: number[] = [];
for (let f = T.shift; f < T.rebuilt + 24; f++) {
  const a = position(f - 1), b = position(f), step = Math.min(a, b) >= TURN ? 7 : 1;
  if (Math.round(a / step) !== Math.round(b / step) && f - (detents.at(-1) ?? -9) >= 3) detents.push(f);
}
