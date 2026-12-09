/**
 * KIT2 (ledger UX-20.9, Rahul): "One design language should dictate and be reused across the website so it's easy to
 * change" (the mail merge: change it in one place, it changes in fifty). These hold the parts a machine can tell:
 * one number style, set once as `--num` in `site/src/global.css`, read through the `num` and `figure` utilities.
 */
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = 'site/src';
const walk = (d: string): string[] => readdirSync(d).flatMap((n) => {
  const p = join(d, n);
  return statSync(p).isDirectory() ? walk(p) : /\.(tsx?|astro|css)$/.test(n) ? [p] : [];
});
const FILES = walk(ROOT).map((p) => ({ p: p.slice(ROOT.length + 1), t: readFileSync(p, 'utf8') }));

describe('one design language (KIT2)', () => {
  it('one number style: no figure sets its own, every one reads --num', () => {
    const own = FILES.flatMap(({ p, t }) => t.split('\n').flatMap((l, i) =>
      /tabular-nums|lining-nums|proportional-nums|oldstyle-nums/.test(l) && !/^\s*--num:/.test(l) ? [`${p}:${i + 1}`] : []));
    expect(own).toEqual([]);
    const decl = FILES.flatMap(({ p, t }) => [...t.matchAll(/font-variant-numeric:\s*([^;}]+)/g)].filter((m) => m[1].trim() !== 'var(--num)').map(() => p));
    expect(decl).toEqual([]);
    const css = FILES.find((f) => f.p === 'global.css')!.t;
    expect(css.match(/^\s*--num:/gm)).toHaveLength(1);
    expect(css).toMatch(/@utility num \{ font-variant-numeric: var\(--num\); \}/);
  });
});
