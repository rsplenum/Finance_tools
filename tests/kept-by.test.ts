/**
 * PROVE4: the schedule and its check keep their answers by the loan's terms, so a search for the largest loan works each
 * schedule once instead of six times a run. A kept answer must be the answer: never another terms' answer, never one a
 * caller has changed. Every loan here is made up (CLAUDE.md 15).
 */
import { describe, it, expect } from 'vitest';
import { keptBy } from '../engine/util';
import { months, schedule, planOf, type LoanTerms } from '../engine/loan';
import { monthsCheck, scheduleCheck } from '../engine/dscr-check';
import { repaymentSchedule, isSchedule } from '../engine/schedule';
import { monthsOf } from '../engine/project';

const loan = (o: Partial<LoanTerms> = {}): LoanTerms => ({ amount: 3500000, ratePct: 10.5, disbursed: '2026-07', moratoriumMonths: 6, instalments: 72, frequency: 'monthly', style: 'emi', ...o });

describe('keptBy: a kept answer is the answer to these terms', () => {
  it('keeps NaN, Infinity, null and −0 apart, which JSON writes alike', () => {
    let runs = 0;
    const f = keptBy((x: { v: number | null }) => { runs++; return [{ v: x.v }]; });
    const seen = [NaN, Infinity, -Infinity, null, 0, -0].map((v) => f({ v })[0].v);
    expect(runs).toBe(6);
    expect(seen.map((v) => Object.is(v, -0) ? '-0' : String(v))).toEqual(['NaN', 'Infinity', '-Infinity', 'null', '0', '-0']);
    f({ v: NaN }); f({ v: null });
    expect(runs).toBe(6);
  });

  it('freezes what it keeps, so a caller cannot change the next caller\'s rows', () => {
    const rows = months(loan());
    expect(() => { (rows as { interest: number }[])[0].interest = 0; }).toThrow();
    expect(() => { (rows as unknown[]).push({}); }).toThrow();
    expect(Object.isFrozen(monthsOf('2026-27'))).toBe(true);
  });

  it('drops the oldest past its most, and works it again the same', () => {
    let runs = 0;
    const f = keptBy((n: number) => { runs++; return [{ n }]; }, 3);
    [1, 2, 3, 4].forEach((n) => f(n));
    expect(runs).toBe(4);
    expect(f(1)[0].n).toBe(1);
    expect(runs).toBe(5);
  });
});

describe('the schedule kept: the same rows as a fresh run of the schedule engine', () => {
  const cases: LoanTerms[] = [
    loan(),
    loan({ holidayInterest: 'added', moratoriumMonths: 12 }),
    loan({ style: 'equal-principal', frequency: 'quarterly', instalments: 20 }),
    loan({ ratePct: 36, instalments: 360, moratoriumMonths: 0 }),
    loan({ holidayInterest: 'lump', draws: [{ month: '2026-12', pct: 40 }] }),
  ];
  it.each(cases.map((t, i) => [i, t] as const))('case %i', (_i, t) => {
    const first = months(t), years = schedule(t), check = monthsCheck(t), yearsCheck = scheduleCheck(t);
    // Others in between, then the same terms again: the kept rows, unchanged.
    for (let k = 1; k <= 5; k++) { months(loan({ amount: 1000000 * k })); monthsCheck(loan({ amount: 1000000 * k })); }
    expect(months({ ...t })).toBe(first);
    expect(monthsCheck({ ...t })).toBe(check);
    // A second route: the schedule engine run afresh, not through the keeping.
    const s = repaymentSchedule(planOf(t));
    if (!isSchedule(s)) throw new Error('refused');
    expect(first.map((m) => [m.month, m.opening, m.interest, m.principal, m.closing])).toEqual(s.rows.map((m) => [m.month, m.opening, m.interest, m.principal, m.closing]));
    expect(years.reduce((a, y) => a + y.interest, 0)).toBeCloseTo(s.rows.reduce((a, m) => a + m.interest, 0), 6);
    expect(yearsCheck.reduce((a, y) => a + y.interest, 0)).toBeCloseTo(check.reduce((a, m) => a + m.interest, 0), 6);
  });

  it('a different rate is a different schedule, never the kept one', () => {
    const a = months(loan({ ratePct: 10.5 })), b = months(loan({ ratePct: 10.51 }));
    expect(a).not.toBe(b);
    expect(b[0].interest).toBeGreaterThan(a[0].interest);
  });
});
