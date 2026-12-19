/**
 * The dairy page's two islands share the herd (DAIRY2): the working case (DairyCase.tsx) sets it, the herd's 24 months
 * (HerdYear.tsx) draw it. Both import this one module, so the browser holds one copy; on the server each starts from the
 * starting figures, so the page reads whole before any script runs.
 */
import { DAIRY_START } from './dairy-page';

export interface HerdShown { herd: number; litresDay: number }
let now: HerdShown = { herd: DAIRY_START.herd, litresDay: DAIRY_START.litresDay };
const heard = new Set<(h: HerdShown) => void>();

export const herdShown = () => now;
export function showHerd(h: HerdShown) {
  if (h.herd === now.herd && h.litresDay === now.litresDay) return;
  now = h;
  heard.forEach((f) => f(h));
}
export function onHerd(f: (h: HerdShown) => void) { heard.add(f); return () => { heard.delete(f); }; }
