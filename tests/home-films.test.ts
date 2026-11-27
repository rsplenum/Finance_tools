/**
 * Home shows a film where its files are and the sample page where they are not (HOME3, site/src/home/films.ts): the film
 * sessions add their files tonight and later, and each must show with no change to home.
 */
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { filmFor } from '../site/src/home/films';
import { pace, sweepMask, sweepPace } from '../site/src/write';
import { MARKS } from '../site/src/home/marks';
import { INTROS } from '../site/src/home/story';

const words = { seconds: 30, width: 1920, height: 1080, lines: [{ at: 0, text: 'Four tools.' }, { at: 3, text: 'One loan.', sub: 'Free.' }] };
const dir = (...files: string[]) => {
  const d = mkdtempSync(join(tmpdir(), 'films-'));
  mkdirSync(join(d, 'film'));
  for (const f of files) writeFileSync(join(d, 'film', f), '');
  return d;
};

describe('which films home plays', () => {
  it('shows a film whose mp4, still and words are there, with its webm when there is one', () => {
    expect(filmFor('hero', dir('hero.mp4', 'hero.jpg', 'hero.webm'), words)).toEqual({
      id: 'hero', mp4: '/film/hero.mp4', webm: '/film/hero.webm', poster: '/film/hero.jpg', width: 1920, height: 1080, lines: ['Four tools.', 'One loan. Free.'],
    });
    expect(filmFor('report', dir('report.mp4', 'report.jpg'), words)?.webm).toBeUndefined();
  });
  it('shows the sample page while the film, its still or its words are missing', () => {
    expect(filmFor('cma', dir(), words)).toBeUndefined();
    expect(filmFor('cma', dir('cma.mp4'), words)).toBeUndefined();
    expect(filmFor('cma', dir('cma.jpg', 'cma.webm'), words)).toBeUndefined();
    expect(filmFor('cma', dir('cma.mp4', 'cma.jpg'), undefined)).toBeUndefined();
  });
  it("finds the DSCR's film in the repo, with its own words (site/src/home/film.json)", () => {
    const f = filmFor('dscr');
    expect(f?.mp4).toBe('/film/dscr.mp4');
    expect(f?.lines[0]).toBe('A new firm needs a ₹12 lakh loan. Can its profit repay it?');
  });
});

describe("the typing's pace, as antigravity.google's (HOME3)", () => {
  it('types a line in about two seconds at most, a short one in no less than 0.6 s', () => {
    expect(pace(51)).toBe(2100);
    expect(pace(105)).toBe(2100);
    expect(pace(8)).toBe(600);
    expect(pace(35)).toBe(1470);
  });
});

describe('small text, swept in as antigravity.google writes it (HOME4)', () => {
  it('at about 200 letters a second (three lines of 50 in about 0.7 s), never under 0.35 s nor over 1.5 s', () => {
    expect(sweepPace(150)).toBe(750);
    expect(sweepPace(20)).toBe(350);
    expect(sweepPace(600)).toBe(1500);
  });
  const lines = [{ x: 10, y: 0, w: 300, h: 20 }, { x: 40, y: 30, w: 200, h: 20 }];
  it('shows nothing before it starts, every line whole at the end, and one line at a time between', () => {
    expect(sweepMask(lines, 0, 48)).toBe('linear-gradient(transparent, transparent)');
    const done = sweepMask(lines, 1, 48);
    expect(done.match(/linear-gradient\(#000, #000\)/g)).toHaveLength(2);
    // Past the first line's run (300 + 48 of 596): the first whole, the second under its soft edge, 48 px wide.
    const mid = sweepMask(lines, 400 / 596, 48);
    expect(mid.split('), ')[0]).toContain('linear-gradient(#000, #000');
    expect(mid).toContain('linear-gradient(90deg, #000 7.0px, transparent 55.0px) 37.0px 26.0px / 206.0px 28.0px no-repeat');
  });
});

describe('each tool its own mark (HOME4)', () => {
  it('all six, drawn', () => {
    for (const t of INTROS) expect(MARKS[t.id as keyof typeof MARKS]).toMatch(/<(path|rect|circle)/);
  });
});
