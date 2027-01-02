/**
 * The project report page's film (FILM-REPORT, "One thread"; video/src/thread). It is drawn from `video/src/thread/figures.json`, which the
 * engine wrote for the case in `video/scripts/thread-case.ts`; `video/scripts/thread-figures.mjs` works each figure a second way before it writes that file. This works the case
 * again with today's engine, so a rule that changes cannot leave an old figure in the film, and holds each figure in its words, its cover, its
 * posts and the page's own paragraph to that case. A phone plays the tall copy.
 */
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { filmFor } from '../site/src/home/films';
import { projectReport } from '../engine/report';
import rates from '../engine/data/report.json';
import { inputOf, preview } from '../site/src/report/model';
import { CASE, state } from '../video/scripts/thread-case';

const read = (f: string) => readFileSync(f, 'utf8'), F = JSON.parse(read('video/src/thread/figures.json'));
const words: string[] = JSON.parse(read('site/src/films/one-thread.json')).lines.map((l: { text: string }) => l.text), page = read('site/src/pages/project-report.astro');
const rs = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`, found = (s: string) => s.match(/₹[\d,]+\d|\d{4}-\d{2}|\d(?:[\d,]*\d)?(?:\.\d+)?%?/g) ?? [];

/** Every figure the film shows or says. */
/** How many of the report's own benchmarks a case misses, and of how many: “Misses 3 of 8 benchmarks: …”. */
const missed = (p: { misses?: string }) => (/^Misses (\d+) of (\d+) benchmarks/.exec(p.misses ?? '') ?? []).slice(1);
const first = F.before.years[0], after = F.after.years[0], short = missed({ misses: F.before.missed });
const ways = F.before.ways.map((w: { text: string }) => w.text).join(' ');
const known = new Set([
  ...[F.before.loan, F.before.promoter, F.before.total, F.before.cost.machinery, F.before.emi, F.after.emi, first.available, first.service, -first.cash, after.service].map(rs), ...found(ways),
  CASE.shirts, `₹${CASE.shirtPrice}`, first.fy, `${F.before.emis}`, `${F.after.emis}`, '12', '11', `${F.before.tenure / 12}`, `${F.after.tenure / 12}`, ...short, '14',
  `${rates.goingRate.spreadPoints}`, `${(rates.assumptions.find((a) => a.id === 'goingRate')!.value as number).toFixed(2)}%`, '6.00%',
]);

describe('FILM-REPORT: the film says what the engine says', () => {
  it('every figure it is drawn from is today’s engine’s', () => {
    for (const k of ['before', 'after'] as const) {
      const r = projectReport(inputOf(state(`${F[k].tenure}`)) as never) as unknown as { firstInstalment: number; projectCost: number; average: number; finance: { termLoan: number; promoter: number; total: number }; years: Record<string, number | string>[] }, n = Math.round;
      expect([n(r.firstInstalment), n(r.projectCost), n(r.finance.termLoan), n(r.finance.promoter), n(r.finance.total)]).toEqual([F[k].emi, F[k].total, F[k].loan, F[k].promoter, F[k].total]);
      expect(r.average).toBeCloseTo(F[k].average, 9);
      expect(r.years.map((y) => [y.fy, n(+y.sales), n(+y.pat), n(+y.available), n(+y.service), n(+y.cash)])).toEqual(F[k].years.map((y: Record<string, number>) => [y.fy, y.sales, y.pat, y.available, y.service, y.cash]));
      // “Money for 10 EMIs”: the whole EMIs that the first year’s cash pays.
      expect(Math.floor(+r.years[0]!.available! / r.firstInstalment)).toBe(F[k].emis);
    }
    const now = (k: 'before' | 'after') => missed(preview(state(`${F[k].tenure}`)) as { misses?: string });
    expect(short).toEqual(['3', '8']); expect([now('before'), now('after')]).toEqual([short, []]);
  });

  it('every figure in its words, on its cover and in the page’s paragraph is the case’s', () => {
    const said = found(words.join(' ')), para = found(/<p class="mt-2 mb-5[^>]*>([^<]*)</.exec(page)![1]!);
    expect(said.length).toBeGreaterThan(35); expect(para.length).toBe(4);
    expect([...said, ...para].filter((x) => !known.has(x))).toEqual([]);
    const posts = read('docs/rows/film-report/POSTS.md').match(/₹[\d,]+\d|\d[\d.]*%/g)!;
    expect(posts.length).toBeGreaterThan(8); expect(posts.filter((x) => !known.has(x))).toEqual([]);
    const cover = read('video/src/thread/cover.ts');
    expect(cover).toContain('paid = FIG.before.emis'); expect(cover).toContain('const DUE = 12;');
  });

  it('its files are there, small enough to stream and with sound; a phone plays the tall one', () => {
    const f = filmFor('one-thread')!, t = f.tall!;
    expect(t.height).toBeGreaterThan(t.width); expect(t.lines).toEqual(f.lines);
    for (const [v, most] of [[f, 24], [t, 15]] as const) {
      expect(statSync(`site/public${v.mp4}`).size / 1e6).toBeLessThan(most); expect(existsSync(`site/public${v.poster}`)).toBe(true); expect(v.sound).toBe(true);
      expect(readFileSync(`site/public${v.mp4}`, 'utf8').includes('mp4a')).toBe(true);
    }
    expect(page).toMatch(/filmFor\('one-thread'\)/);
  });
});
