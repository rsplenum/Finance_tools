/**
 * The DSCR page's film (FILM-DSCR; video/src/dots/films/dscr.ts): it is drawn from `video/src/dscr-case.json`, which the engine
 * wrote. This works the case again with today's engine, so a rule that changes cannot leave an old figure in the film, and
 * holds every figure in its words for a screen reader to that case. The film's own check (`cd video && npm test`) works the
 * case a second time by hand. It is never given subtitles, and no button stands on the picture (Rahul, 01-01-2027).
 */
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dscrMakeItWork, dscrMethods, dscrOfficerQueries, runSeat, seatRead } from '../engine/dscr-officer';
import { cashShort } from '../engine/dscr-plan';
import { PRESS, running } from '../site/src/dscr/examples';
import { dscrCaseOf } from '../site/src/dscr/model';
import { filmFor } from '../site/src/home/films';

const read = (f: string) => readFileSync(f, 'utf8');
const film = JSON.parse(read('video/src/dscr-case.json'));
const words: string[] = JSON.parse(read('site/src/films/dscr-bridge.json')).lines.map((l: { text: string }) => l.text);
const c = dscrCaseOf(running(PRESS, '2026-12').s)!, plan = dscrMakeItWork(c).find((s) => s.id === 'balanced')!;
const two = (n: number) => n.toFixed(2), rs = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

describe('FILM-DSCR: the film says what the engine says', () => {
  it('every figure it is drawn from is today’s engine’s', () => {
    const was = runSeat(c)!, end = runSeat(c, plan.seat)!;
    expect(film.typed).toMatchObject({ loan: seatRead(c).amount, rate: seatRead(c).ratePct, tenure: seatRead(c).tenure, growth: seatRead(c).growth });
    expect(film.plan).toEqual({ name: plan.label, tenure: plan.seat.tenure });
    expect(film.short).toBe(Math.round(cashShort(was.statement, c.target, c.def)!.lowest!.amount));
    // The average is the one its statement prints: all the cash over all the instalments of the years in its table (Rahul, UX-133).
    for (const [run, t] of [[was, film.tenures[0]], [end, film.tenures.at(-1)], [runSeat(c, plan.seat, { ratePoints: 2 })!, film.rates.at(-1)], [runSeat(c, plan.seat, { profitPct: 10 })!, film.profits.at(-1)]] as const) {
      expect(t.low).toBeCloseTo(run.statement.minimum!.dscr, 9); expect(t.average).toBeCloseTo(run.statement.average!, 9); expect(t.average).toBeCloseTo(t.rows.reduce((n: number, r: number[]) => n + r[0], 0) / t.rows.reduce((n: number, r: number[]) => n + r[1], 0), 5);
      expect(t.rows).toEqual(run.statement.rows.map((y) => [Math.round(y.available), Math.round(y.service)]));
    }
    expect(film.methods.map((m: { style: string; interest: number; meets: boolean }) => [m.style, m.interest, m.meets])).toEqual(dscrMethods(c, plan.seat).map((m) => [m.style, Math.round(m.interest), m.meets]));
    expect(film.asks[0].question).toBe(dscrOfficerQueries(end.c, { statement: end.statement, years: end.plan.years, profit: end.plan.profit })[0].question);
  });

  it('every figure in its words is the case’s', () => {
    const all = [film.tenures[0], film.tenures.at(-1), film.rates.at(-1), film.profits.at(-1), ...film.methods].flatMap((r: { low: number; average?: number }) => [r.low, r.average ?? r.low]).map(two);
    const spare = [film.tenures.at(-1), film.rates.at(-1), film.profits.at(-1)].map((r: { rows: number[][] }) => r.rows[1][0] - film.target.minimum * r.rows[1][1]);
    const known = new Set([...all, two(film.target.minimum), two(film.target.average), ...[film.typed.profit, film.typed.loan, film.short, ...spare, ...film.methods.map((m: { interest: number }) => m.interest)].map(rs),
      `${film.typed.growth}%`, `${film.typed.rate}%`, `${film.rates.at(-1).by}`, `${film.profits.at(-1).by}%`, `${Math.round(film.target.minimum * 100 - 100)}%`, `${film.typed.tenure / 12}`, `${film.plan.tenure / 12}`, film.tenures[0].year]);
    const said = words.join(' ').match(/₹[\d,]+\d|\d{4}-\d{2}|\d+(?:\.\d+)?%?/g)!;
    expect(said.length).toBeGreaterThan(20);
    expect(said.filter((x) => !known.has(x))).toEqual([]);
    expect(words.join(' ')).toContain(film.asks[0].question);
  });

  it('its files are there, small enough to stream, and the page plays it with no subtitles and nothing over the picture', () => {
    const f = filmFor('dscr-bridge')!;
    expect(f).toBeDefined();
    for (const [file, most] of [[f.mp4, 15], [f.small!, 8]] as const) expect(statSync(`site/public${file}`).size / 1e6).toBeLessThan(most);
    expect(existsSync(`site/public${f.poster}`)).toBe(true);
    for (const file of [f.mp4, f.small!]) expect(readFileSync(`site/public${file}`, 'utf8').includes('mp4a'), `${file} has sound, as its words say`).toBe(f.sound);
    const part = read('site/src/home/Film.astro');
    expect(part).toContain('muted={!film.sound}');
    expect(part).not.toMatch(/<track|class="[^"]*absolute/);
    expect(read('site/src/pages/dscr.astro')).toMatch(/filmFor\('dscr-bridge'\)/);
  });
});
