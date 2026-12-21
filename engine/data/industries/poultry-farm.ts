/**
 * The poultry farm against the industry contract (types.ts, D-BIZ-80), the second industry page after the dairy (SEO-TODO
 * row 13). One page, two kinds: broilers raised for meat in batches, or layers kept for eggs. Its figures are in
 * engine/data/businesses/poultry-farm.json (the 2026 illustrative `start` block); the sliders on the page
 * (site/src/report/poultry-page.ts) take their ranges from here.
 */
import type { IndustryPage, SectorDriver } from './types';
import POULTRY from '../businesses/poultry-farm.json';

const BROILER: SectorDriver[] = [
  { key: 'salePrice', from: 'broiler.salePrice', label: 'Sale price, live bird', min: 70, max: 160, step: 1, unit: { kind: 'rupees', per: 'a kg' }, fix: { dir: 1, noun: 'live bird price' } },
  { key: 'fcr', from: 'broiler.fcr', label: 'Feed for a kg of bird', min: 1.4, max: 2.4, step: 0.05, unit: { kind: 'count', unit: 'kg' } },
  { key: 'mortalityPct', from: 'broiler.mortalityPct', label: 'Birds lost in a batch', min: 1, max: 15, step: 0.5, unit: { kind: 'count', unit: '%' } },
  { key: 'chickPrice', from: 'broiler.chickPrice', label: 'Price of a day-old chick', min: 20, max: 70, step: 1, unit: { kind: 'rupees' } },
  { key: 'feedPrice', from: 'broiler.feedPrice', label: 'Price of feed', min: 25, max: 60, step: 0.5, unit: { kind: 'rupees', per: 'a kg' }, fix: { dir: -1 } },
];
const LAYER: SectorDriver[] = [
  { key: 'eggPrice', from: 'layer.eggPrice', label: 'Price of an egg, at the farm', min: 3, max: 9, step: 0.05, unit: { kind: 'rupees' }, fix: { dir: 1, noun: 'egg price' } },
  { key: 'feedGrams', from: 'layer.feedGrams', label: 'Feed a day, a hen', min: 90, max: 140, step: 1, unit: { kind: 'count', unit: 'grams' } },
  { key: 'mortalityPct', from: 'layer.mortalityPct', label: 'Hens lost in a flock', min: 1, max: 15, step: 0.5, unit: { kind: 'count', unit: '%' } },
  { key: 'chickPrice', from: 'layer.chickPrice', label: 'Price of a day-old chick', min: 20, max: 70, step: 1, unit: { kind: 'rupees' } },
  { key: 'feedPrice', from: 'layer.feedPrice', label: 'Price of feed', min: 15, max: 45, step: 0.5, unit: { kind: 'rupees', per: 'a kg' }, fix: { dir: -1 } },
];

export const POULTRY_FARM: IndustryPage = {
  slug: 'poultry-farm',
  business: POULTRY.id,
  keyword: 'poultry farm project report',
  sectorDrivers: LAYER,
  kinds: [
    { key: 'layer', label: 'Layer', sectorDrivers: LAYER },
    { key: 'broiler', label: 'Broiler', sectorDrivers: BROILER },
  ],
  mechanismVisual: { head: 'The flock’s cycle', component: 'site/src/report/FlockCycle.tsx' },
  scalePresets: POULTRY.birds.sizes.map((n) => ({ key: String(n), label: n.toLocaleString('en-IN'), set: { birds: n } })),
  sizeHead: 'Flock size (birds)',
  opensOn: String(POULTRY.birds.default),
  schemeFit: {
    pmegp: { activity: 'poultry-layer', verdict: 'allowed', para: '30(iv), allowed (b)' },
    schemes: ['pmegp', 'mudra'],
    cgtmse: true,
  },
  reportPrefill: { example: 'poultry-farm', carries: ['kind', 'birds', 'salePrice', 'fcr', 'eggPrice', 'feedGrams', 'mortalityPct', 'chickPrice', 'feedPrice', 'marginPct', 'ratePct', 'years'] },
};
