/**
 * The hotel against the industry contract (types.ts, D-BIZ-80), SEO-TODO row 15: a small hotel with a restaurant that
 * serves no liquor, in its own building or a leased one. One page, two kinds that share the four sliders: the premises
 * change the project cost, the rent and the loan's years, never what a room sells. Its figures are in
 * engine/data/businesses/hotel.json (the 2026 illustrative `start` block); the page (site/src/report/hotel-page.ts) takes
 * its ranges from here.
 */
import type { IndustryPage, SectorDriver } from './types';
import HOTEL_BIZ from '../businesses/hotel.json';

const DRIVERS: SectorDriver[] = [
  { key: 'occupancyPct', label: 'Average occupancy', min: 30, max: 90, step: 1, unit: { kind: 'count', unit: '%' }, fix: { dir: 1, noun: 'occupancy' } },
  { key: 'adr', label: 'Average room tariff per night', min: 1000, max: 10000, step: 100, unit: { kind: 'rupees' }, fix: { dir: 1, noun: 'room tariff' } },
  { key: 'fbPct', label: 'Restaurant sales, share of room sales', min: 0, max: 80, step: 1, unit: { kind: 'count', unit: '%' } },
  { key: 'staffRoom', label: 'Monthly staff cost per room', min: 4000, max: 25000, step: 500, unit: { kind: 'rupees' }, fix: { dir: -1, noun: 'staff cost' } },
];

export const HOTEL: IndustryPage = {
  slug: 'hotel',
  business: HOTEL_BIZ.id,
  keyword: 'hotel project report for bank loan',
  sectorDrivers: DRIVERS,
  kinds: [
    { key: 'owned', label: 'Owned building', sectorDrivers: DRIVERS },
    { key: 'leased', label: 'Leased / rented', sectorDrivers: DRIVERS },
  ],
  mechanismVisual: { head: 'Occupancy month by month', component: 'site/src/report/SeasonChart.tsx' },
  scalePresets: HOTEL_BIZ.rooms.sizes.map((n) => ({ key: String(n), label: String(n), set: { rooms: n } })),
  sizeHead: 'Rooms',
  opensOn: String(HOTEL_BIZ.rooms.default),
  schemeFit: {
    pmegp: { activity: 'small-hotel', verdict: 'conditional', para: '30(i) and (i)(a)' },
    schemes: ['pmegp', 'mudra'],
    cgtmse: true,
  },
  reportPrefill: { example: 'small-hotel', carries: ['kind', 'rooms', 'occupancyPct', 'adr', 'fbPct', 'staffRoom', 'marginPct', 'ratePct', 'years'] },
};
