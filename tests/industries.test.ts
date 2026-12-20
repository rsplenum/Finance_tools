/**
 * Archetype 1 (D-BIZ-80): every industry page's instance meets the contract (engine/data/industries/types.ts) and agrees
 * with the dated rules (engine/industries.ts); the dairy farm's sliders and table are the contract's.
 */
import { describe, expect, it } from 'vitest';
import { INDUSTRIES, VERDICT, industryProblems } from '../engine/industries';
import { DAIRY_FARM } from '../engine/data/industries/dairy-farm';
import { DAIRY_SLIDERS, herdRows } from '../site/src/report/dairy-page';
import { HERD_SIZES } from '../engine/businesses';
import PMEGP from '../engine/data/pmegp-list.json';
import { catalog } from '../site/src/seo/catalog';

describe('the industry contract', () => {
  it('passes every instance, the dairy farm among them', () => {
    expect(INDUSTRIES.map((p) => p.slug)).toContain('dairy-farm');
    expect(INDUSTRIES.flatMap((p) => industryProblems(p))).toEqual([]);
  });
  it('gives each instance a page in the register, as an industry page under the project report', () => {
    const missing = INDUSTRIES.filter((p) => !catalog().some((e) => e.path === `/project-report/${p.slug}/` && e.archetype === 'industry'));
    expect(missing.map((p) => p.slug)).toEqual([]);
  });
  it('fails a page that claims PMEGP against the list, cites another paragraph, or names a scheme the rules lack', () => {
    const goat = PMEGP.activities.find((a) => a.id === 'goat-farming')!;
    expect(goat.fit).not.toBe('yes');
    const wrong = { ...DAIRY_FARM, schemeFit: { ...DAIRY_FARM.schemeFit, pmegp: { activity: 'goat-farming', verdict: 'allowed' as const, para: '9' } } };
    expect(industryProblems(wrong)).toEqual([
      `/project-report/dairy-farm/: says PMEGP allowed, but pmegp-list.json says ${VERDICT[goat.fit]} for goat-farming`,
      `/project-report/dairy-farm/: cites PMEGP para 9, but pmegp-list.json gives para ${goat.para}`,
    ]);
    expect(industryProblems({ ...DAIRY_FARM, schemeFit: { ...DAIRY_FARM.schemeFit, schemes: ['pmegp', 'cgtmse' as 'mudra'] } })).toEqual([
      '/project-report/dairy-farm/: names scheme cgtmse, which report.json does not hold']);
  });
  it('fails too few or too many sliders, a slider opening outside its range, a table not of 5 sizes, and a report button that drops a slider', () => {
    const [a, b, c, d] = DAIRY_FARM.sectorDrivers;
    expect(industryProblems({ ...DAIRY_FARM, sectorDrivers: [a, b] })).toEqual(['/project-report/dairy-farm/: 2 sector sliders; the contract asks 3 to 5']);
    expect(industryProblems({ ...DAIRY_FARM, sectorDrivers: [{ ...a, max: 40 }, b, c, d] })[0]).toMatch(/slider milkPrice opens at \d+, outside its range 30 to 40/);
    expect(industryProblems({ ...DAIRY_FARM, scalePresets: DAIRY_FARM.scalePresets.slice(0, 4) })).toEqual(['/project-report/dairy-farm/: 4 sizes in the table; the contract asks 5']);
    expect(industryProblems({ ...DAIRY_FARM, reportPrefill: { example: 'dairy-farm', carries: ['herd'] } })).toEqual([
      '/project-report/dairy-farm/: the report button does not carry milkPrice, litresDay, animalCost, feedLactation']);
  });
  it('is what the dairy page shows: its four own sliders first, then the loan\'s three, and its table of five herds', () => {
    expect(DAIRY_SLIDERS.map((s) => s.key)).toEqual(['milkPrice', 'litresDay', 'animalCost', 'feedLactation', 'marginPct', 'ratePct', 'years']);
    expect(DAIRY_SLIDERS.slice(0, 4).map(({ key, label, min, max, step }) => ({ key, label, min, max, step })))
      .toEqual(DAIRY_FARM.sectorDrivers.map(({ key, label, min, max, step }) => ({ key, label, min, max, step })));
    expect(DAIRY_FARM.scalePresets.map((s) => s.set.herd)).toEqual(HERD_SIZES);
    expect(herdRows(new Date(Date.UTC(2026, 11, 1))).map((r) => String(r.herd))).toEqual(DAIRY_FARM.scalePresets.map((s) => s.key));
  });
});
