/**
 * The proving ground's long run (`npm run prove`, scripts/prove.mjs): one shard of the businesses, written to a file;
 * or, with PROVE_MERGE, the shards read back as one study and the report written. Skipped in the usual test run.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { worldAt, ENDS_COUNT, type World } from '../../engine/prove/world';
import { hunt } from '../../engine/prove/hunt';
import { study, merge, type Study } from '../../engine/prove/study';
import { proveReport, type Kept, type Open } from '../../engine/prove/report';
import { beforeSaleOf } from '../../site/src/report/model';

/** The sentences the site's paper adds to a report, for the examiner's questions (SIM22). */
const say = (r: Parameters<typeof beforeSaleOf>[0]) => Object.values(beforeSaleOf(r)) as string[];

const E = process.env, N = Number(E.PROVE_N ?? 0), SHARDS = Number(E.PROVE_SHARDS ?? 1), SHARD = Number(E.PROVE_SHARD ?? 0), DIR = E.PROVE_DIR ?? '', FROM = Number(E.PROVE_FROM ?? 0);
/** A tenth of the businesses come from the hunt, in climbs of thirty moves: as many climbs as fill the tenth. */
const HERE = join(process.cwd(), 'tests/prove');
const HUNTED = Math.floor(N / 10), SHARE = Math.floor(HUNTED / SHARDS) + (SHARD < HUNTED % SHARDS ? 1 : 0);

describe.skipIf(!N || !DIR)('the proving ground, the long run', () => {
  it.skipIf(!!E.PROVE_MERGE)(`shard ${SHARD} of ${SHARDS}`, () => {
    let hunted = 0;
    const worlds = function* (): Generator<World> {
      for (let i = SHARD; i < N - HUNTED; i += SHARDS) yield worldAt(i < ENDS_COUNT ? i : i + FROM);
      for (let c = SHARD; hunted < SHARE; c += SHARDS) for (const w of hunt(FROM + c)) { if (hunted >= SHARE) break; hunted++; yield w; }
    };
    const s = study(worlds(), { deepEvery: 20, now: () => performance.now(), slowMs: 5000, say });
    writeFileSync(join(DIR, `shard-${SHARD}.json`), JSON.stringify({ study: s, hunted }));
    expect(s.worlds).toBeGreaterThan(0);
  }, 7_200_000);
  it.skipIf(!E.PROVE_MERGE)('the report', () => {
    const parts = readdirSync(DIR).filter((f) => /^shard-\d+\.json$/.test(f)).map((f) => JSON.parse(readFileSync(join(DIR, f), 'utf8')) as { study: Study; hunted: number });
    const kept = readdirSync(join(HERE, 'kept')).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(join(HERE, 'kept', f), 'utf8')) as Kept);
    const open = (JSON.parse(readFileSync(join(HERE, 'open.json'), 'utf8')) as { open: Open[] }).open;
    const all = merge(parts.map((p) => p.study));
    writeFileSync(join(DIR, 'study.json'), JSON.stringify(all));
    writeFileSync(E.PROVE_OUT as string, proveReport({ study: all, date: E.PROVE_DATE as string, ends: Math.min(ENDS_COUNT, N - HUNTED), hunted: parts.reduce((t, p) => t + p.hunted, 0), kept, open }));
    expect(parts.length, 'every shard wrote its file').toBe(SHARDS);
    expect(all.worlds, 'every business counted once').toBe(N);
  });
});
