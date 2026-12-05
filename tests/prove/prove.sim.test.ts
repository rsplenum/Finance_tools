/**
 * The proving ground's short run, on fixed seeds, in every pull request (SIM21, D-TECH-132): made-up businesses through
 * the five tools; nothing may break, disagree or jump unless `tests/prove/open.json` lists it as a row still open. The
 * long run is `npm run prove` (docs/PROVE.md). A check here is a relation or a second route, never a figure judged right.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { worldAt, worldOf, endsWorlds, ENDS_COUNT, KIND_LIST, FACTS, type World } from '../../engine/prove/world';
import { study } from '../../engine/prove/study';
import { hunt } from '../../engine/prove/hunt';
import type { Open } from '../../engine/prove/report';

const OPEN = (JSON.parse(readFileSync(join(process.cwd(), 'tests/prove/open.json'), 'utf8')) as { open: Open[] }).open;
const isOpen = (f: { kind: string; tool: string; check: string }) => OPEN.some((o) => o.kind === f.kind && o.tool === f.tool && o.check === f.check);

describe('the proving ground, the short run', () => {
  it('makes the same business from the same seed, and every kind', () => {
    expect(worldAt(ENDS_COUNT + 7)).toEqual(worldAt(ENDS_COUNT + 7));
    for (const k of KIND_LIST) { const w = worldOf(11, { kind: k.id }); expect(w).toEqual(worldOf(11, { kind: k.id })); expect(k.who).toContain(w.who); }
    expect([...endsWorlds()].length).toBe(ENDS_COUNT);
    expect(FACTS.length).toBeGreaterThan(10);
  });
  it('nothing breaks, disagrees or jumps beyond the rows still open', () => {
    const worlds = function* (): Generator<World> {
      for (let i = 0; i < ENDS_COUNT; i += 9) yield worldAt(i);
      for (let i = 0; i < 150; i++) yield worldAt(ENDS_COUNT + i);
      yield* hunt(1, 20);
    };
    const s = study(worlds(), { deepEvery: 30, shrink: false });
    const bad = s.findings.filter((f) => (f.kind === 'breaks' || f.kind === 'disagrees' || f.kind === 'jumps') && !isOpen(f));
    expect(bad.map((f) => `${f.kind}: ${f.check} (seed ${f.seed}, ${f.count} times)`)).toEqual([]);
    expect(s.worlds).toBeGreaterThan(400);
    // The non-business: a loan of no amount is refused in clear words by the DSCR and the report.
    const none = s.findings.filter((f) => f.kind === 'refuses' && /amount/.test(f.check));
    expect(none.map((f) => f.tool).sort()).toEqual(expect.arrayContaining(['dscr', 'report']));
  }, 180_000);
});
