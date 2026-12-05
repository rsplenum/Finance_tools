/**
 * The proving ground's kept cases (SIM21, D-TECH-132): each finding mended keeps its least case here, and the finding
 * must never show again. A case is a made-up business (`engine/prove/world.ts`), never a real one.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { examine } from '../../engine/prove/examine';
import type { Kept } from '../../engine/prove/report';

const DIR = join(process.cwd(), 'tests/prove/kept');
const KEPT = readdirSync(DIR).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(join(DIR, f), 'utf8')) as Kept);

describe('the proving ground: what was mended stays mended', () => {
  it('keeps at least one case', () => expect(KEPT.length).toBeGreaterThan(0));
  it.each(KEPT.map((k) => [k.id, k] as const))('%s', (_id, k) => {
    const seen = examine(k.world, { deep: true, pairs: true }).hits.filter((h) => h.kind === k.kind && h.tool === k.tool && h.check === k.check);
    expect(seen, `${k.check}: back again`).toEqual([]);
  });
});
