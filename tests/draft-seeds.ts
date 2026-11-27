/**
 * EMPTY1 (27-11-2026): every tool opens empty, so the site check puts a worked case on the page the way a user's saved
 * draft comes back, from tests/fixtures/drafts.json. This builds that file from the cases themselves; tests/drafts.test.ts
 * holds the file to it, so a case that moves reaches the check with it.
 */
import { REPORT_HOME } from '../site/src/report/home-case';
import { reportExample } from '../site/src/report/example';
import { EMPTY } from '../site/src/report/model';
import { ESTIMATE_HOME } from '../site/src/estimate/home-case';
import { EMPTY_PLAN } from '../site/src/estimate/plan-state';
import { CMA_HOME } from '../site/src/cma/home-case';
import { emptyState, exampleState } from '../site/src/cma/model';
import { blank as scheduleBlank, example as scheduleExample } from '../site/src/schedule/model';

/** The keys of a state, nested, as one line: as site/src/fields.tsx's useKept matches a draft to its tool's blank. */
export const shapeOf = (x: unknown): string => Array.isArray(x) ? '[]'
  : x && typeof x === 'object' ? `{${Object.keys(x).sort().map((k) => `${k}:${shapeOf((x as Record<string, unknown>)[k])}`).join(',')}}` : '';
const draft = <T>(blank: T, s: T) => ({ shape: shapeOf(blank), s });
/** The site check's fixed day (scripts/design-checks.mjs's FIXED_AT): the report example's first sale follows it. */
export const SEED_DAY = new Date('2026-10-02T10:00:00+05:30');

export const draftSeeds = () => {
  const cma = emptyState(2026);
  return {
    /** Home's case R, 70 lakh of sales, every question answered (tests/viable.test.ts). */
    reportHome: draft({ ...EMPTY, mode: undefined }, { ...EMPTY, ...REPORT_HOME }),
    /** The report's worked example, which passes every check (D-UX-342). */
    reportExample: draft({ ...EMPTY, mode: 'simple' as const }, reportExample(SEED_DAY)),
    /** Home's Pune flat. */
    estimateHome: draft(EMPTY_PLAN, ESTIMATE_HOME),
    /** Home's case W (tests/home-story.test.ts). */
    cmaHome: draft(cma, { ...cma, ...CMA_HOME, doc: { ...cma.doc, ...CMA_HOME.doc } }),
    /** Case K (tests/cma.test.ts). */
    cmaK: draft(cma, exampleState(cma)),
    /** The repayment schedule's worked case: ₹25 L at 10.5% over 84 months, a 6-month holiday, interest paid. */
    scheduleExample: draft(scheduleBlank(), scheduleExample()),
  };
};
