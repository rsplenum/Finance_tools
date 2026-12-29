/**
 * The restaurant against the industry contract (types.ts, D-BIZ-80), the third industry page after the dairy and the poultry
 * farm (SEO-TODO row 14). Its figures are in engine/data/businesses/restaurant.json (the 2026 illustrative `start` block);
 * the sliders on the page (site/src/report/restaurant-page.ts) take their ranges from here.
 */
import type { IndustryPage, SectorDriver } from './types';
import RESTAURANT_BIZ from '../businesses/restaurant.json';

const DRIVERS: SectorDriver[] = [
  { key: 'turns', label: 'Daily guests per seat', min: 0.5, max: 4, step: 0.1, unit: { kind: 'count', unit: 'guests' }, fix: { dir: 1, noun: 'guests a day' } },
  { key: 'bill', label: 'Average bill per guest', min: 100, max: 1500, step: 10, unit: { kind: 'rupees' }, fix: { dir: 1, noun: 'average bill' } },
  { key: 'foodPct', label: 'Food cost, share of sales', min: 20, max: 55, step: 1, unit: { kind: 'count', unit: '%' }, fix: { dir: -1, noun: 'food cost' } },
  { key: 'rentSqft', label: 'Monthly rent per sq ft', min: 30, max: 300, step: 5, unit: { kind: 'rupees', per: 'a sq ft' }, fix: { dir: -1, noun: 'rent' } },
];

export const RESTAURANT: IndustryPage = {
  slug: 'restaurant',
  business: RESTAURANT_BIZ.id,
  keyword: 'restaurant project report for bank loan',
  sectorDrivers: DRIVERS,
  mechanismVisual: { head: 'Daily guests needed to cover the instalments', component: 'site/src/report/GuestLine.tsx' },
  scalePresets: RESTAURANT_BIZ.seats.sizes.map((n) => ({ key: String(n), label: String(n), set: { seats: n } })),
  sizeHead: 'Seats',
  opensOn: String(RESTAURANT_BIZ.seats.default),
  schemeFit: {
    pmegp: { activity: 'restaurant', verdict: 'conditional', para: '30(i) and (i)(a)' },
    schemes: ['pmegp', 'mudra'],
    cgtmse: true,
  },
  reportPrefill: { example: 'restaurant', carries: ['seats', 'turns', 'bill', 'foodPct', 'rentSqft', 'marginPct', 'ratePct', 'years'] },
};
