/**
 * The check that makes it work, on the projections (MEND1d, engine/mend-proj.ts): the count, the cause and its rupees,
 * the plans least change first and the locks, on case Q (Rahul's fictional firm, tests/proj-cases.ts) and case P with a
 * heavy year of term-loan repayment. Every figure is worked a second way here from the projection's own heads, never
 * typed from the engine's answer alone (money-maths-checks).
 */
import { describe, expect, it } from 'vitest';
import { project, type Projection } from '../engine/projections';
import { projMendOf, projPlansLeft, PROJ_LOCKS } from '../engine/mend-proj';
import { CASE_P, CASE_Q, P_LAST } from './proj-cases';

const run = (x: Parameters<typeof project>[0]) => { const p = project(x); if (!('years' in p)) throw new Error('no projection'); return p as Projection; };
const year = (p: Projection, fy: string) => p.years.find((y) => y.fy === fy) as Projection['years'][number];

describe('MEND1d: case Q, a ratio the cause', () => {
  const p = run(CASE_Q), m = projMendOf(CASE_Q, p)!;

  it('counts the benchmarks met of those read, and the years with funds to find', () => {
    expect(m.misses).toEqual(['currentRatio', 'tolTnw', 'funds']);
    expect([m.met, m.read]).toEqual([6, 8]);
    // Funds to find, worked again from the heads: every asset but cash less everything owed and owned.
    for (const [fy, n] of [['2027-28', 653683], ['2028-29', 313769]] as const) {
      const f = year(p, fy).f, short = f.netBlock + f.nonCurrent + f.stock + f.debtors + f.otherCa - (f.capital + f.reserves + f.promoterLoans + f.termLoans + f.bankWc + f.creditors + f.otherCl);
      expect(short).toBeCloseTo(n, 0);
      expect(m.funds.find((x) => x.fy === fy)?.n).toBeCloseTo(n, 0);
    }
  });

  it('the cause is the miss with the most rupees: TOL/TNW in 2026-27, its net worth short worked from the heads', () => {
    const c = m.cause!;
    expect(c.kind).toBe('ratio');
    if (c.kind !== 'ratio') return;
    expect([c.id, c.fy, c.level, c.at, c.of]).toEqual(['tolTnw', '2026-27', 6, 'most', 'netWorth']);
    // By hand: the outside liabilities over the net worth (no intangibles, no quasi-equity in case Q), and the net worth
    // that brings them to six times: outside ÷ 6 less the net worth.
    const f = year(p, '2026-27').f, tnw = f.capital + f.reserves, tol = f.promoterLoans + f.termLoans + f.bankWc + f.creditors + f.otherCl;
    expect(c.worst).toBeCloseTo(tol / tnw, 6);
    expect(c.worst).toBeCloseTo(9.6065, 4);
    expect(c.short).toBeCloseTo(tol / 6 - tnw, 0);
    expect(Math.ceil(c.short - 1e-6)).toBe(679510);
  });

  it('no DSCR misses, so no year is drawn as the cause; the plans least change first, and the locks', () => {
    expect(m.bars.every((b) => b.dscr >= m.level)).toBe(true);
    expect(m.plans.map((o) => o.id)).toEqual(['capitalIn']);
    // Capital brought in equal to the net worth short (rupee for rupee, engine/ratios.ts) meets TOL/TNW.
    expect(m.plans[0].needed).toBe(679510);
    expect(m.plans[0].strain).toBeGreaterThan(0);
    expect(m.plans[0].strain).toBeLessThan(1);
    expect(m.cannot).toEqual(['drawingsPct', 'bankWc', 'debtorDays', 'stockDays', 'creditorDays']);
    // "I cannot bring more money" holds the capital and the drawings: no plan is left.
    expect(projPlansLeft(m.plans, ['money'])).toEqual([]);
    expect(projPlansLeft(m.plans, ['trade']).map((o) => o.id)).toEqual(['capitalIn']);
    expect(PROJ_LOCKS.money).toEqual(['capitalIn', 'drawingsPct']);
  });

  it('the plan used meets every benchmark missed: run again, nothing left to mend', () => {
    const x = { ...CASE_Q, capitalIn: m.plans[0].needed };
    const again = projMendOf(x, run(x));
    expect(again?.misses ?? []).not.toContain('tolTnw');
  });
});

describe('MEND1d: case P with a heavy year of repayment, the DSCR the cause', () => {
  // Case P with 10,00,000 of its term loans due in the next 12 months, not its own figure: the first year ahead repays
  // far more than the average year.
  const x = { ...CASE_P, past: { last: { ...P_LAST, tlDue12: 1000000, termLoans: 2400000 } } }, p = run(x), m = projMendOf(x, p)!;

  it('misses both DSCR levels and finds funds short; the weakest year is heavy', () => {
    expect(m.misses).toEqual(['dscrAverage', 'dscrLowest', 'funds']);
    const c = m.cause!;
    expect(c.kind).toBe('heavy');
    if (c.kind === 'funds' || c.kind === 'ratio') return;
    const y = year(p, c.fy);
    expect(c.fy).toBe('2026-27');
    // By hand: the year's cash for the loan and its debt service, from the year itself.
    expect([c.available, c.service]).toEqual([y.available, y.service]);
    expect(c.available).toBeCloseTo(1192931, 0);
    expect(c.service).toBe(1190000);
    // The short twice: 1.25 × 11,90,000 − 11,92,931 = 2,94,569; and (1.25 − its DSCR) × 11,90,000.
    expect(c.short).toBeCloseTo(1.25 * 1190000 - 1192931, 0);
    expect(c.short).toBeCloseTo((1.25 - 1192931 / 1190000) * 1190000, 0);
    // Heavy: its service at least 15% above the average year ahead's (by hand from the years drawn).
    const ahead = m.bars.map((b) => year(p, b.fy).service as number), avg = ahead.reduce((a, b) => a + b, 0) / ahead.length;
    expect(c.serviceAverage).toBeCloseTo(avg, 6);
    expect(c.service).toBeGreaterThanOrEqual(avg * 1.15);
  });

  it('draws each year ahead against the level, the misses with their rupees short', () => {
    for (const b of m.bars) {
      const y = year(p, b.fy);
      expect(b.dscr).toBeCloseTo(y.available / (y.service as number), 9);
      expect(b.short).toBeCloseTo(Math.max(0, 1.25 * (y.service as number) - y.available), 6);
    }
    expect(m.bars.filter((b) => b.short > 0).map((b) => b.fy)).toEqual(['2026-27', '2027-28']);
  });
});

describe('MEND1d: a projection that meets every level has no check', () => {
  it('case P as typed', () => { expect(projMendOf(CASE_P, run(CASE_P))).toBeUndefined(); });
});
