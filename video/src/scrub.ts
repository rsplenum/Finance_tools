import kiran from './kiran.json';

/**
 * The cockpit's one control. A position runs along the engine's own stops: 0 to 8 are a moratorium of 4 to 12 months on
 * ₹40 lakh, 8 to 57 a loan of ₹40 lakh to ₹2.85 crore at 12 months. Figures show only at a stop; dots and bars glide
 * between two. No React here, so the sound cues read the same motion as the picture.
 */
export const LAST = kiran.stops.length - 1, TURN = 8;
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const KEYS = [[16, 0], [44, 4], [52, 4], [80, TURN], [98, TURN], [170, LAST], [196, LAST], [222, 0]] as const;
export const position = (f: number): number => {
  for (let i = 1; i < KEYS.length; i++) {
    const [f0, a] = KEYS[i - 1], [f1, b] = KEYS[i];
    if (f < f1) return f <= f0 ? a : a + (b - a) * ease((f - f0) / (f1 - f0));
  }
  return KEYS[KEYS.length - 1][1];
};
/** Where the control turns over from the moratorium's scale to the loan's, and back: 0 to 1. */
export const roll = (f: number): number => { const s = (a: number, b: number) => ease(Math.min(1, Math.max(0, (f - a) / (b - a)))); return s(84, 96) - s(215, 221); };
/** The frames a detent is felt on: each month, each seventh stop of the loan, never two within three frames. */
export const detents: number[] = [];
for (let f = 1; f < 224; f++) {
  const a = position(f - 1), b = position(f), step = Math.min(a, b) >= TURN ? 7 : 1;
  if (Math.round(a / step) !== Math.round(b / step) && f - (detents.at(-1) ?? -9) >= 3) detents.push(f);
}
