/**
 * The explainer under each tool's walk (`site/src/guide/asks.ts`, Rahul 14-12-2026): every step the tool asks has its
 * words, no step is named that the tool no longer has, and every guide of the hub is linked inside a sentence (the
 * hub's only link to it now that the card grid is gone; `npm run thin` checks the built page too).
 */
import { describe, expect, it } from 'vitest';
import { DSCR_ASKS, REPORT_ASKS, SCHEDULE_ASKS, type Asks } from '../site/src/guide/asks';
import { STEP_IDS as DSCR_STEPS } from '../site/src/dscr/steps';
import { STEP_IDS as REPORT_STEPS } from '../site/src/report/steps';
import { SCHED_STEPS } from '../site/src/schedule/RepaySchedule';
import { dscrGuides } from '../site/src/guide/dscr-guides';
import { guidesUnder, pathOf } from '../site/src/guide/report-guides';

const covered = (a: Asks) => a.items.flatMap((x) => x.steps);
const links = (a: Asks) => a.items.flatMap((x) => x.body.flatMap((p) => (typeof p === 'string' ? [] : [p.href])));

describe('what each step asks for', () => {
  const tools: [string, Asks, readonly string[], string[]][] = [
    ['DSCR', DSCR_ASKS, DSCR_STEPS, dscrGuides().map((g) => `/dscr/${g.slug}/`)],
    ['project report', REPORT_ASKS, REPORT_STEPS, [...guidesUnder('report').map(pathOf), '/project-report/specimen/']],
    ['repayment schedule', SCHEDULE_ASKS, SCHED_STEPS, guidesUnder('schedule').map(pathOf)],
  ];
  for (const [name, asks, steps, guides] of tools) {
    it(`${name}: every step explained, none stale`, () => {
      expect(steps.filter((s) => !covered(asks).includes(s))).toEqual([]);
      expect(covered(asks).filter((s) => !steps.includes(s))).toEqual([]);
    });
    it(`${name}: every guide linked inside a sentence, once`, () => {
      expect([...links(asks)].sort()).toEqual([...guides].sort());
    });
    it(`${name}: no figure in the words (the guides carry the engine's)`, () => {
      const words = asks.items.flatMap((x) => x.body.map((p) => (typeof p === 'string' ? p : p.text))).join(' ');
      expect(words).not.toMatch(/\d/);
    });
  }
});
