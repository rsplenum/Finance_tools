/**
 * The poultry page's two islands share the farm: the working case (PoultryCase.tsx) sets it, the flock's 24 months
 * (FlockCycle.tsx) draw it. Both import this one module, so the browser holds one copy; on the server each starts from the
 * starting figures, so the page reads whole before any script runs.
 */
import { POULTRY_START } from './poultry-page';
import type { PoultryInputs } from '../../../engine/poultry';

let now: PoultryInputs = { ...POULTRY_START };
const heard = new Set<(v: PoultryInputs) => void>();

export const flockShown = () => now;
export function showFlock(v: PoultryInputs) {
  if ((Object.keys(v) as (keyof PoultryInputs)[]).every((k) => v[k] === now[k])) return;
  now = { ...v };
  heard.forEach((f) => f(now));
}
export function onFlock(f: (v: PoultryInputs) => void) { heard.add(f); return () => { heard.delete(f); }; }
