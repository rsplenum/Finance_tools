/** What the copy deck reads (scripts/copy-deck.mjs): each tool's sentences on its made-up cases, and on those cases bent
 * one field at a time, so that the extremes are said too. Nobody's figures. */
import '../day';
import { cma, type CmaInput, type YearId } from '../../engine/cma';
import type { DscrCase } from '../../engine/dscr-plan';
import type { EligInput } from '../../engine/eligibility';
import type { ReportInput } from '../../engine/report';
import type { ProjState } from '../../site/src/projections/model';
import { sweep } from '../../scripts/copy-deck.mjs';
import { PAGES, pageBent, pageCases, ready } from './pages';
import { finished, NOTE_CASES, saidOf } from './notes';
import { paperCases, paperSaid } from './paper';
import { CMA, cmaOf, DSCR, dscrOf, PROJ, projOf, REPORT, reportOf, TOOLS } from './tools';

type Said = Record<string, string[]>;
await ready();
/** What this site's sentences may not hold, over what every deck checks. */
export const options = { extra: [[/(?<![\d.,])\d{4,}(?:–\d+)? sq (?:ft|m)\b/, 'an area with no comma in its thousands']] as [RegExp, string][] };
export const title = 'Every sentence the tools say, finished with its figures';
export const cases = (): Record<string, Said> => ({ eligibility: finished(), 'eligibility-paper': paperCases(), ...Object.fromEntries(Object.entries(TOOLS).map(([k, f]) => [k, f()])), ...Object.fromEntries(Object.keys(PAGES).map((k) => [k, pageCases(k)])) });

/** A bent balance sheet no longer ties, and an untied one says nothing: the cash takes the difference. */
function tied(x: CmaInput): CmaInput {
  const r = cma(x);
  if (!('needs' in r)) return x;
  const c = structuredClone(x);
  for (const id of Object.keys(c.figures) as YearId[]) {
    const f = c.figures[id] as Record<string, number>, one = cma({ ...c, figures: c.figures }), at = Object.keys(c.figures).indexOf(id);
    const fy = `${c.startYear - 3 + at}`, said = 'needs' in one ? one.needs.find((n) => n.startsWith(fy) && n.includes('does not balance')) : undefined, m = said && /₹([\d,.]+) (more|less)/.exec(said);
    if (m) f.cash = (f.cash ?? 0) + (m[2] === 'more' ? -1 : 1) * Number(m[1].replace(/,/g, ''));
  }
  return c;
}
const bent = <T,>(from: Record<string, T>, of: (c: T) => string[], skip?: RegExp, by?: number[]): Said => {
  const out: Said = {};
  for (const [name, c] of Object.entries(from)) for (const [how, b] of sweep(c, { skip, by }) as Iterable<[string, T]>) { const l = of(b); if (l.length) out[`${name}: ${how}`] = l; }
  return out;
};
const pick = <T,>(o: Record<string, T>, ...ids: string[]) => Object.fromEntries(ids.map((k) => [k, o[k]])) as Record<string, T>;
/** Each tool's bent cases, worked only when asked: the test runs them side by side. */
export const parts: Record<string, () => Said> = {
  eligibility: () => bent<EligInput>(pick(NOTE_CASES, 'short twice', 'home gap', 'salary to 60, rent after it', 'property self-employed', 'tiers'), saidOf, /marginPct|\.who$/, [0, 0.5, 3]),
  'eligibility-paper': () => bent<EligInput>(pick(NOTE_CASES, 'short twice', 'home gap', 'home bonus', 'home books', 'tiers', 'under construction'), paperSaid, /marginPct|\.who$/, [0, 0.5, 3]),
  dscr: () => bent<DscrCase>(pick(DSCR, 'short of cash', 'a part year', 'running loans', 'a long moratorium'), dscrOf, /proj\.([4-9]|1\d)|shown/),
  cma: () => bent<CmaInput>(pick(CMA, 'as given'), (x) => cmaOf(tied(x)), /startYear|figures\.a[12]/),
  report: () => bent<[ReportInput, unknown]>(REPORT as never, reportOf as never),
  projections: () => bent<ProjState>(PROJ, projOf, /startYear/),
  ...Object.fromEntries(Object.keys(PAGES).map((k) => [k, () => pageBent(k)])),
};
export const swept = (): Record<string, Said> => Object.fromEntries(Object.entries(parts).map(([k, f]) => [k, f()]));
