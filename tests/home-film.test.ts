/**
 * The explainer film on home (POLISH1): it only starts once large and mostly on screen, never flickers at the edge, and
 * says its words as text beside it, with no subtitle file, and carries a real poster; and the name's Devanagari word never widens its box (the gap Safari showed).
 */
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { grown, runs, smallest } from '../site/src/home/explainer';

const read = (p: string) => readFileSync(p, 'utf8');

describe('the film grows with the scroll', () => {
  for (const [name, vh, h] of [['desktop', 900, 513], ['short laptop', 680, 440], ['phone', 844, 197], ['small phone', 640, 180]] as const) {
    it(`${name}: small at the screen's foot, full by the middle, and never smaller further on`, () => {
      expect(grown(vh, h, vh)).toBe(0);
      expect(grown((vh - h) / 2, h, vh)).toBe(1);
      let last = -1;
      for (let top = vh; top > -h; top -= 5) { const p = grown(top, h, vh); expect(p).toBeGreaterThanOrEqual(last); last = p; }
      // At its full size in the middle of the screen it is all in view, so it plays.
      expect(runs(false, grown((vh - h) / 2, h, vh), 1)).toBe(true);
    });
  }
  it('starts later than it stops, so a small scroll at the edge never flickers it', () => {
    expect(runs(false, 0.7, 1)).toBe(false);
    expect(runs(true, 0.7, 1)).toBe(true);
    expect(runs(true, 0.5, 1)).toBe(false);
    expect(runs(true, 1, 0.2)).toBe(false);
  });
  it('is never larger than its place', () => { for (const w of [320, 390, 912]) expect(smallest(w)).toBeLessThan(1); });
});

describe('the film’s files', () => {
  const page = read('site/src/home/Explainer.astro');
  it('every version kept is whole, the one shown among them, each file within the host’s 25 MiB', () => {
    const shown = page.match(/VERSION = '(v\d+)'/)![1], kept = readdirSync('site/public/film').filter((d) => /^v\d+$/.test(d));
    expect(kept).toContain(shown);
    const files = [...kept.flatMap((v) => ['.mp4', '-small.mp4', '.webp'].map((e) => `/film/${v}/arthaganit${e}`))];
    for (const f of files) expect(statSync(`site/public${f}`).size).toBeLessThan(25 * 1024 * 1024);
  });
  it('waits to load, plays inline and muted, gives the player no subtitles, and says its words in order as text', () => {
    expect(page).toMatch(/preload="none" muted playsinline/);
    // A phone whose own settings turn captions on draws any subtitle file over the picture (Rahul, 01-01-2027).
    for (const f of ['site/src/home/Explainer.astro', 'site/src/home/Film.astro']) expect(read(f)).not.toMatch(/<track|\.vtt"/);
    expect(page).toMatch(/aria-describedby="explainer-words"/);
    // The page's lead stands just above and is the film's opening word for word: the hidden text goes on from there, never twice.
    expect(page).toMatch(/few simple questions/);
    expect(page).toMatch(/\{rest\.map\(/);
    expect(page).not.toMatch(/autoplay/);
    const s = (t: string) => t.split(':').reduce((a, x) => a * 60 + Number(x), 0);
    const cues = [...read('site/src/films/arthaganit.vtt').matchAll(/(\S+) --> (\S+)/g)].map((m) => [s(m[1]), s(m[2])]);
    expect(cues.length).toBeGreaterThan(15);
    cues.forEach(([a, b], i) => { expect(b).toBeGreaterThan(a); if (i) expect(a).toBeGreaterThanOrEqual(cues[i - 1][1]); });
    expect(cues[cues.length - 1][1]).toBeLessThan(65);
  });
});

it('the name: अर्थ adds no width of its own, whatever its font measures, so no gap opens before "ganit"', () => {
  const rule = read('site/src/global.css').match(/\.logo-a > \[lang='hi'\] \{[^}]*\}/)?.[0] ?? '';
  expect(rule).toMatch(/justify-self: end/);
  expect(rule).toMatch(/margin-inline-start: -\d+em/);
});
