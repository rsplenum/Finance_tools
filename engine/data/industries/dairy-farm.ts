/**
 * The dairy farm against the industry contract (types.ts, D-BIZ-80): the master template the other industry pages copy.
 * Its figures are in engine/data/businesses/dairy-farm.json (the 2026 illustrative `start` block and NABARD's structure);
 * the sliders on the page (site/src/report/dairy-page.ts) take their ranges from here.
 */
import type { IndustryPage } from './types';
import DAIRY from '../businesses/dairy-farm.json';

export const DAIRY_FARM: IndustryPage = {
  slug: 'dairy-farm',
  business: DAIRY.id,
  keyword: 'dairy farm project report',
  sectorDrivers: [
    { key: 'milkPrice', label: 'Price of milk', min: 30, max: 120, step: 1, unit: { kind: 'rupees', per: 'a litre' }, fix: { dir: 1, noun: 'milk price' } },
    { key: 'litresDay', label: 'Milk a day, a buffalo in milk', min: 5, max: 16, step: 0.5, unit: { kind: 'count', unit: 'litres' } },
    { key: 'animalCost', label: 'Cost of a buffalo', min: 50000, max: 200000, step: 5000, unit: { kind: 'rupees' } },
    { key: 'feedLactation', from: 'feedDay.lactation', label: 'Feed a day, a buffalo in milk', min: 80, max: 400, step: 5, unit: { kind: 'rupees', per: 'a day' }, fix: { dir: -1 } },
  ],
  mechanismVisual: { head: 'The herd’s year', component: 'site/src/report/HerdYear.tsx' },
  scalePresets: DAIRY.herds.sizes.map((n) => ({ key: String(n), label: String(n), set: { herd: n } })),
  sizeHead: 'Herd size (buffaloes)',
  opensOn: String(DAIRY.herds.default),
  schemeFit: {
    pmegp: { activity: 'dairy-farm', verdict: 'allowed', para: '30(iv), allowed (a)' },
    schemes: ['pmegp', 'mudra'],
    cgtmse: true,
  },
  reportPrefill: { example: 'dairy-farm', carries: ['herd', 'milkPrice', 'litresDay', 'animalCost', 'feedLactation', 'marginPct', 'ratePct', 'years'] },
};
