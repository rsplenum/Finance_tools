/**
 * The shortcomings report's run (`npm run find`, scripts/find.mjs): reads the proving ground's study and the journeys'
 * findings, writes docs/FINDINGS.md and docs/findings.json; or, with FIND_AGAIN, takes one engine finding's case through
 * the tools again. Skipped in the usual test run.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { find, findReport, type Journeys } from '../../engine/prove/find';
import { examine } from '../../engine/prove/examine';
import { caseWords, type Open } from '../../engine/prove/report';
import type { Study } from '../../engine/prove/study';
import type { World } from '../../engine/prove/world';
import { beforeSaleOf } from '../../site/src/report/model';

const E = process.env, ROOT = process.cwd();
const say = (r: Parameters<typeof beforeSaleOf>[0]) => Object.values(beforeSaleOf(r)) as string[];
const read = <T>(p?: string): T | undefined => (p ? (JSON.parse(readFileSync(p, 'utf8')) as T) : undefined);
interface Kept { id: string; head: string; tool: string; kind: string; check: string; world: World }

describe.skipIf(!E.FIND_DATE && !E.FIND_AGAIN)('the shortcomings report', () => {
  it.skipIf(!E.FIND_DATE)('the list', () => {
    const open = read<{ open: Open[] }>(join(ROOT, 'tests/prove/open.json'))!.open;
    const study = read<Study>(E.FIND_STUDY || undefined), journeys = read<Journeys>(E.FIND_JOURNEYS || undefined);
    const f = find({ study, journeys, open });
    writeFileSync(join(ROOT, 'docs/FINDINGS.md'), findReport(f, E.FIND_DATE as string, { engine: E.FIND_ENGINE ?? '', pages: E.FIND_PAGES ?? '' }));
    // Each engine finding's case, to repeat it: the kind and the check say which hit to look for.
    const cases: Kept[] = [...f.list, ...f.judged].filter((s) => s.world).map((s) => {
      const g = study!.findings.find((h) => s.what === h.check && s.tool === h.tool && (h.least === s.world || h.fair === s.world))!;
      return { id: s.id, head: s.head, tool: s.tool, kind: g.kind, check: g.check, deep: g.deep, world: s.world! };
    });
    writeFileSync(join(ROOT, 'docs/findings.json'), `{"note":"Each engine finding of docs/FINDINGS.md and its made-up case, for npm run find -- again <id>. Written by npm run find; never edit by hand.","cases":[\n${cases.map((c) => JSON.stringify(c)).join(',\n')}\n]}\n`);
    expect(f.list.length + f.judged.length).toBeGreaterThanOrEqual(0);
  });
  it.skipIf(!E.FIND_AGAIN)('one case again', () => {
    const all = read<{ cases: (Kept & { deep: boolean })[] }>(join(ROOT, 'docs/findings.json'))!.cases, c = all.find((k) => k.id === E.FIND_AGAIN);
    const lines: string[] = [];
    if (!c) lines.push(`${E.FIND_AGAIN}: no engine finding by that id in docs/findings.json (a page finding repeats by its own command in docs/FINDINGS.md).`);
    else {
      const hits = examine(c.world, { deep: c.deep, pairs: true, only: c.tool as never, say }).hits;
      const same = hits.filter((h) => h.kind === c.kind && h.check === c.check);
      lines.push(`${c.id} (${c.head}, ${c.tool}): ${c.check}`, `The case: ${caseWords(c.world)} (seed ${c.world.seed}).`,
        same.length ? `Still shows${same[0].what ? `: ${same[0].what}` : '.'}` : 'No longer shows: mended, or it needed the run\'s other businesses.',
        '', 'Everything the tool says of this case now:', ...hits.map((h) => `  ${h.kind.padEnd(9)} ${h.check}${h.what ? ` — ${h.what.slice(0, 200)}` : ''}`));
    }
    writeFileSync(E.FIND_OUT as string, `${lines.join('\n')}\n`);
    expect(c, 'the id is in docs/findings.json').toBeDefined();
  }, 120_000);
});
