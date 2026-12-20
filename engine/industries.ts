/**
 * The industry contract's check (D-BIZ-80; types in engine/data/industries/types.ts): an industry page's instance against
 * the contract's shape and against the dated rules, so a page cannot name a scheme the rules do not give it, nor open on a
 * figure outside its own sliders. Pure: tests/industries.test.ts runs it on every instance in INDUSTRIES.
 */
import type { IndustryPage, PmegpVerdict } from './data/industries/types';
import { DAIRY_FARM } from './data/industries/dairy-farm';
import PMEGP from './data/pmegp-list.json';
import REPORT from './data/report.json';
import DAIRY from './data/businesses/dairy-farm.json';

/** Every industry page built on the contract. A new industry adds its instance here and its business's JSON to BUSINESSES. */
export const INDUSTRIES: IndustryPage[] = [DAIRY_FARM];
/** Each business's dated file: its `start` block is the 2026 illustrative baseline (D-DATA-34). */
const BUSINESSES: Record<string, { id: string; start: Record<string, unknown> & { date: string; sure: string } }> = { [DAIRY.id]: DAIRY };

/** pmegp-list.json's `fit` in the contract's words. */
export const VERDICT: Record<string, PmegpVerdict> = { yes: 'allowed', condition: 'conditional', ask: 'ask', no: 'not allowed' };

export function industryProblems(p: IndustryPage, businesses = BUSINESSES): string[] {
  const out: string[] = [];
  const at = `/project-report/${p.slug}/`;
  const biz = businesses[p.business];
  if (!biz) return [`${at}: no business file "${p.business}" under engine/data/businesses/`];
  if (!biz.start.date.startsWith('2026') || biz.start.sure !== 'illustrative') out.push(`${at}: the baseline must be the 2026 illustrative one (start.date ${biz.start.date}, start.sure ${biz.start.sure}) (D-DATA-34)`);
  if (p.sectorDrivers.length < 3 || p.sectorDrivers.length > 5) out.push(`${at}: ${p.sectorDrivers.length} sector sliders; the contract asks 3 to 5`);
  for (const d of p.sectorDrivers) {
    const v = (d.from ?? d.key).split('.').reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], biz.start);
    if (typeof v !== 'number') out.push(`${at}: slider ${d.key} has no starting figure in ${p.business}.json's start block`);
    else if (v < d.min || v > d.max) out.push(`${at}: slider ${d.key} opens at ${v}, outside its range ${d.min} to ${d.max}`);
    if (!(d.min < d.max) || !(d.step > 0)) out.push(`${at}: slider ${d.key} has a bad range or step`);
  }
  if (new Set(p.sectorDrivers.map((d) => d.key)).size !== p.sectorDrivers.length) out.push(`${at}: a slider named twice`);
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
  const missing = p.sectorDrivers.map((d) => d.key).filter((k) => !p.reportPrefill.carries.includes(k));
  if (missing.length) out.push(`${at}: the report button does not carry ${missing.join(', ')}`);
  return out;
}
