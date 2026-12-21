/**
 * The restaurant page's two islands share the place: the working case (RestaurantCase.tsx) sets it, the guests-a-day line
 * (GuestLine.tsx) draws it. Both import this one module, so the browser holds one copy; on the server each starts from the
 * starting figures, so the page reads whole before any script runs.
 */
import { RESTAURANT_START } from './restaurant-page';
import type { RestaurantInputs } from '../../../engine/restaurant';

let now: RestaurantInputs = { ...RESTAURANT_START };
const heard = new Set<(v: RestaurantInputs) => void>();

export const placeShown = () => now;
export function showPlace(v: RestaurantInputs) {
  if ((Object.keys(v) as (keyof RestaurantInputs)[]).every((k) => v[k] === now[k])) return;
  now = { ...v };
  heard.forEach((f) => f(now));
}
export function onPlace(f: (v: RestaurantInputs) => void) { heard.add(f); return () => { heard.delete(f); }; }
