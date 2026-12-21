/**
 * The industry contract's check (D-BIZ-80; types in engine/data/industries/types.ts): an industry page's instance against
 * the contract's shape and against the dated rules, so a page cannot name a scheme the rules do not give it, nor open on a
 * figure outside its own sliders. Pure: tests/industries.test.ts runs it on every instance in INDUSTRIES.
 */
import type { IndustryPage, PmegpVerdict } from './data/industries/types';
import { DAIRY_FARM } from './data/industries/dairy-farm';
import PMEGP from './data/pmegp-list.json';
import REPORT from './data/report.json';
import { POULTRY_FARM } from './data/industries/poultry-farm';
import { RESTAURANT } from './data/industries/restaurant';
import RESTAURANT_BIZ from './data/businesses/restaurant.json';
import { HOTEL } from './data/industries/hotel';
import HOTEL_BIZ from './data/businesses/hotel.json';
import DAIRY from './data/businesses/dairy-farm.json';
import POULTRY from './data/businesses/poultry-farm.json';

/** Every industry page built on the contract. A new industry adds its instance here and its business's JSON to BUSINESSES. */
export const INDUSTRIES: IndustryPage[] = [DAIRY_FARM, POULTRY_FARM, RESTAURANT, HOTEL];
/** Each business's dated file: its `start` block is the 2026 illustrative baseline (D-DATA-34). */
const BUSINESSES: Record<string, { id: string; start: Record<string, unknown> & { date: string; sure: string } }> = { [DAIRY.id]: DAIRY, [POULTRY.id]: POULTRY, [RESTAURANT_BIZ.id]: RESTAURANT_BIZ, [HOTEL_BIZ.id]: HOTEL_BIZ };

/** pmegp-list.json's `fit` in the contract's words. */
export const VERDICT: Record<string, PmegpVerdict> = { yes: 'allowed', condition: 'conditional', ask: 'ask', no: 'not allowed' };

export function industryProblems(p: IndustryPage, businesses = BUSINESSES): string[] {
  const out: string[] = [];
  const at = `/project-report/${p.slug}/`;
  const biz = businesses[p.business];
  if (!biz) return [`${at}: no business file "${p.business}" under engine/data/businesses/`];
  if (!biz.start.date.startsWith('2026') || biz.start.sure !== 'illustrative') out.push(`${at}: the baseline must be the 2026 illustrative one (start.date ${biz.start.date}, start.sure ${biz.start.sure}) (D-DATA-34)`);
  const sets = p.kinds ? p.kinds.map((k) => ({ of: ` (${k.key})`, drivers: k.sectorDrivers })) : [{ of: '', drivers: p.sectorDrivers }];
  if (p.kinds) {
    if (p.kinds.length < 2) out.push(`${at}: ${p.kinds.length} kind; a page of kinds has at least two`);
    if (new Set(p.kinds.map((k) => k.key)).size !== p.kinds.length) out.push(`${at}: a kind named twice`);
    if (p.kinds[0] && p.kinds[0].sectorDrivers !== p.sectorDrivers) out.push(`${at}: the first kind's sliders must be the page's sectorDrivers`);
    if (!p.reportPrefill.carries.includes('kind')) out.push(`${at}: the report button does not carry the kind`);
  }
  for (const { of, drivers } of sets) {
    if (drivers.length < 3 || drivers.length > 5) out.push(`${at}: ${drivers.length} sector sliders${of}; the contract asks 3 to 5`);
    for (const d of drivers) {
      const v = (d.from ?? d.key).split('.').reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], biz.start);
      if (typeof v !== 'number') out.push(`${at}: slider ${d.key} has no starting figure in ${p.business}.json's start block`);
      else if (v < d.min || v > d.max) out.push(`${at}: slider ${d.key} opens at ${v}, outside its range ${d.min} to ${d.max}`);
      if (!(d.min < d.max) || !(d.step > 0)) out.push(`${at}: slider ${d.key} has a bad range or step`);
    }
    if (new Set(drivers.map((d) => d.key)).size !== drivers.length) out.push(`${at}: a slider named twice${of}`);
  }
  // Site-wide (Rahul, 21-12-2026): the unit is in the header, so a row's label is the figure alone.
  for (const s of p.scalePresets) if (!/^[\d,.]+$/.test(s.label)) out.push(`${at}: size label "${s.label}" repeats a unit; put it once in sizeHead ("${p.sizeHead}")`);
  if (p.scalePresets.length !== 5) out.push(`${at}: ${p.scalePresets.length} sizes in the table; the contract asks 5`);
  if (new Set(p.scalePresets.map((s) => s.key)).size !== p.scalePresets.length) out.push(`${at}: a size named twice`);
  if (!p.scalePresets.some((s) => s.key === p.opensOn)) out.push(`${at}: opens on size ${p.opensOn}, which is not in the table`);
  const pm = p.schemeFit.pmegp;
  if (pm.activity !== null) {
    const row = PMEGP.activities.find((a) => a.id === pm.activity);
    if (!row) out.push(`${at}: PMEGP activity "${pm.activity}" is not in pmegp-list.json`);
    else {
      if (VERDICT[row.fit] !== pm.verdict) out.push(`${at}: says PMEGP ${pm.verdict}, but pmegp-list.json says ${VERDICT[row.fit]} for ${row.id}`);
      if (row.para !== pm.para) out.push(`${at}: cites PMEGP para ${pm.para}, but pmegp-list.json gives para ${row.para}`);
    }
    if (!p.schemeFit.schemes.includes('pmegp') && pm.verdict !== 'not allowed') out.push(`${at}: PMEGP ${pm.verdict}, but not among the schemes the page names`);
  } else if (p.schemeFit.schemes.includes('pmegp')) out.push(`${at}: names PMEGP with no activity row in pmegp-list.json`);
  for (const s of p.schemeFit.schemes) if (!(s in REPORT.schemes)) out.push(`${at}: names scheme ${s}, which report.json does not hold`);
  for (const o of p.schemeFit.others ?? []) if (!/\b20\d\d\b/.test(o.source)) out.push(`${at}: names ${o.name} with no dated source`);
  const missing = [...new Set(sets.flatMap((x) => x.drivers.map((d) => d.key)))].filter((k) => !p.reportPrefill.carries.includes(k));
  if (missing.length) out.push(`${at}: the report button does not carry ${missing.join(', ')}`);
  return out;
}
