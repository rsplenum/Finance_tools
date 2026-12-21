/**
 * The hotel page's two islands share the hotel: the working case (HotelCase.tsx) sets it, the season chart
 * (SeasonChart.tsx) draws it. Both import this one module, so the browser holds one copy; on the server each starts from
 * the starting figures, so the page reads whole before any script runs.
 */
import { HOTEL_START } from './hotel-page';
import type { HotelInputs } from '../../../engine/hotel';

let now: HotelInputs = { ...HOTEL_START };
const heard = new Set<(v: HotelInputs) => void>();

export const hotelShown = () => now;
export function showHotel(v: HotelInputs) {
  if ((Object.keys(v) as (keyof HotelInputs)[]).every((k) => v[k] === now[k])) return;
  now = { ...v };
  heard.forEach((f) => f(now));
}
export function onHotel(f: (v: HotelInputs) => void) { heard.add(f); return () => { heard.delete(f); }; }
