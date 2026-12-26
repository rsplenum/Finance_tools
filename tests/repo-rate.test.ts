/**
 * RATE-FLOOR (D-DATA-31 as amended): RBI's repo rate has one home, `engine/data/repo-rate.json`; every figure priced over
 * it is worked from there, no second data file holds a copy, and the words that quote it say the same figure. Each
 * expected figure is worked by hand: 6.00 + 3.36 = 9.36; 6.00 + 2.38 = 8.38.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import REPO from '../engine/data/repo-rate.json';
import RATIOS from '../engine/data/ratios.json';
import REPORT from '../engine/data/report.json';
import ELIG from '../engine/data/eligibility.json';
import { RATES } from '../engine/eligibility';
import { GOING_RATE } from '../engine/loan-share';
import { RATE_FLOOR, reportBands } from '../engine/report-bands';
import type { ReportInput } from '../engine/report';
import { bandsByBox, confirmBand } from '../site/src/report/limits';
import { EMPTY, type ReportState } from '../site/src/report/model';
import { CASE_R } from './report.test';

const files = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? files(p) : p.endsWith('.json') ? [p] : []; });

describe('the repo rate’s one home', () => {
  it('is 6.00% as of 4 December 2026, from RBI’s own statement', () => {
    expect([REPO.pct, REPO.date, REPO.sure]).toEqual([6, '2026-12-04', 'verified']);
    expect(REPO.where).toMatch(/^https:\/\/www\.rbi\.org\.in\/.*prid=64116$/);
  });
  it('no other data file holds its figure: each names the home instead', () => {
    expect(RATIOS.rate.floor).toBe('repo-rate.json');
    expect(REPORT.goingRate.repo).toBe('repo-rate.json');
    expect(ELIG.rates.home.repo).toBe('repo-rate.json');
    for (const f of files('engine/data')) if (!f.endsWith('repo-rate.json')) expect(readFileSync(f, 'utf8'), f).not.toMatch(/"(repoPct|floorPct|repo)": *\d/);
  });
  it('the words that quote it say its figure', () => {
    let seen = 0;
    for (const f of files('engine/data')) for (const m of readFileSync(f, 'utf8').matchAll(/repo rate(?: of|,|:)? (\d+\.\d+)%/g)) { seen++; expect(Number(m[1]), `${f}: ${m[0]}`).toBe(REPO.pct); }
    expect(seen).toBeGreaterThan(1);
  });
  it('the going rate and the home loan’s rate are worked over it', () => {
    expect([GOING_RATE.repoPct, GOING_RATE.pct]).toEqual([6, 9.36]);
    expect([RATES.home.repo, RATES.home.pct]).toEqual([6, 8.38]);
  });
});

describe('the floor under a loan’s rate', () => {
  const at = (pct: number, more: Partial<ReportInput> = {}) => reportBands({ ...CASE_R, wcRatePct: undefined, ...more, loan: { ...CASE_R.loan, ratePct: pct } }, undefined).map((b) => [b.id, b.eq]);
  it('is 6.00%: a rate under it asks, one at it or over it does not', () => {
    expect(RATE_FLOOR).toBe(6);
    expect(at(5.75)).toEqual([['rate', 'Interest rate 5.75% < RBI’s repo rate 6.00%']]);
    expect(at(6)).toEqual([]);
    expect(at(9.36)).toEqual([]);
  });
  it('the limit’s own rate asks too; a figure under 3% is left to the box’s own question of a month’s rate', () => {
    expect(at(10, { wcRatePct: 5.5 })).toEqual([['wcRate', 'Interest rate on the limit 5.5% < RBI’s repo rate 6.00%']]);
    expect(at(1)).toEqual([]);
  });
  it('on the page it asks once under the rate’s box, never of a rate left blank, and a Yes keeps it', () => {
    const s = (ratePct: string) => ({ ...EMPTY, mode: 'expert', loan: { ...EMPTY.loan, amount: '30 L', ratePct } }) as ReportState;
    expect([...bandsByBox(s('')).keys()]).toEqual([]);
    const five = s('5.5'), b = bandsByBox(five).get('fld-tl-rate')!;
    expect(b.confirmed).toBe(false);
    expect(bandsByBox(confirmBand(five, b)).get('fld-tl-rate')?.confirmed).toBe(true);
    expect([...bandsByBox(five).keys()]).toEqual(['fld-tl-rate']);
  });
});
