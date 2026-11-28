/**
 * The completeness meter on Forms I to VI (CMA4, step 4): counts of boxes, worked by hand from the heads (11 in Form
 * II, 14 in Form III, engine/data/cma.json) and the years the engine asks for (an audited year left wholly empty before
 * the first given is left out, engine/cma.ts `yearsGiven`).
 */
import { describe, expect, it } from 'vitest';
import { HEADS, YEARS, type HeadId, type YearId } from '../engine/cma';
import { emptyState, exampleState, preview, type CmaState } from '../site/src/cma/model';
import { meterOf, meterOpen } from '../site/src/cma/meter';

const blank = () => emptyState(2025);
const set = (s: CmaState, y: YearId, h: HeadId, v: string): CmaState => ({ ...s, figures: { ...s.figures, [y]: { ...s.figures[y], [h]: v } } });
const form = (s: CmaState, id: 'II' | 'III', p?: (y: YearId, h: HeadId) => boolean) => meterOf(s, p).forms.find((f) => f.id === id)!;

describe('the meter on Forms I to VI', () => {
  it('on an empty page asks for the limit and the two years ahead only: 2 × 11 and 2 × 14 boxes', () => {
    const m = meterOf(blank());
    expect(m.limit).toEqual({ done: false, bad: false, to: 'fld-cma-existing' });
    expect(form(blank(), 'II')).toMatchObject({ filled: 0, total: 22, bad: 0, checks: 0 });
    expect(form(blank(), 'III')).toMatchObject({ filled: 0, total: 28, bad: 0, checks: 0 });
    expect(form(blank(), 'II').years.map((y) => y.given)).toEqual([false, false, false, true, true]);
    // The first box left: the estimate's net sales, Form II's first head.
    expect(form(blank(), 'II').years[3].to).toBe('fld-cma-est-sales');
    expect(meterOpen(m)).toBe(true);
  });

  it('counts an audited year from the first one typed: a2 typed, so a2, a3 and the years ahead, 4 × 11', () => {
    const s = set(blank(), 'a2', 'sales', '40 L');
    const f = form(s, 'II');
    expect(f.years.map((y) => y.given)).toEqual([false, true, true, true, true]);
    expect(f).toMatchObject({ filled: 1, total: 44 });
    expect(f.years[1]).toMatchObject({ typed: 1, empty: 10, total: 11, to: 'fld-cma-a2-otherIncome' });
  });

  it('marks a box not understood, and a negative where none may be, and goes to it before an empty one', () => {
    let s = set(blank(), 'est', 'sales', 'forty');
    s = set(s, 'est', 'materials', '-5');
    s = set(s, 'est', 'otherIncome', '-2'); // other income may be less than 0 (`negative` in the data)
    const y = form(s, 'II').years[3];
    expect(y).toMatchObject({ typed: 1, bad: 2, empty: 8, total: 11, to: 'fld-cma-est-sales' });
    expect(form(s, 'II').bad).toBe(2);
  });

  it('the example (case K) is whole: 5 × 11 and 5 × 14, nothing open, and the status agrees', () => {
    const s = exampleState(blank());
    const m = meterOf(s);
    expect(m.limit.done).toBe(true);
    expect(form(s, 'II')).toMatchObject({ filled: 55, total: 55, bad: 0, checks: 0 });
    expect(form(s, 'III')).toMatchObject({ filled: 70, total: 70, bad: 0, checks: 0 });
    expect(meterOpen(m)).toBe(false);
    expect(preview(s).needs).toEqual([]);
  });

  it('a balance sheet whole that does not balance is a check, its year’s first box the way in; the status says it too', () => {
    const k = exampleState(blank());
    const s = set(k, 'a3', 'cash', `${Number(k.figures.a3.cash.replace(/,/g, '')) + 100000}`);
    const f = form(s, 'III');
    expect(f.checks).toBe(1);
    expect(f.years[2]).toMatchObject({ check: 'does not balance', to: 'fld-cma-a3-capital', bad: 0, empty: 0 });
    expect(meterOpen(meterOf(s))).toBe(true);
    expect(preview(s).needs.some((n) => /does not balance/.test(n))).toBe(true);
  });

  it('term loans due within 12 months above those outstanding: the engine’s own words, once the year is whole', () => {
    const k = exampleState(blank());
    const s = set(k, 'est', 'tlDue12', `${Number(k.figures.est.termLoans.replace(/,/g, '')) * 2 + 1}`);
    const y = form(s, 'III').years[3];
    expect(y.check).toMatch(/due within 12 months are more than the term loans outstanding/);
  });

  it('counts pencilled boxes as in, apart from those typed', () => {
    const s = exampleState(blank());
    const pen = (y: YearId, h: HeadId) => y === 'proj' && HEADS.find((x) => x.id === h)?.form === 'II';
    const f = form(s, 'II', pen);
    expect(f).toMatchObject({ filled: 55, pencil: 11, total: 55 });
    expect(f.years[4]).toMatchObject({ typed: 0, pencil: 11 });
  });

  it('each year’s boxes add up: typed, pencilled, not understood and empty make its total, every year and form', () => {
    let s = blank();
    YEARS.forEach((y, i) => HEADS.slice(0, i * 5).forEach((h, j) => { s = set(s, y.id, h.id, j % 7 === 3 ? 'x' : `${j}`); }));
    for (const f of meterOf(s).forms) for (const y of f.years) expect(y.typed + y.pencil + y.bad + y.empty).toBe(y.total);
  });

  it('the limit: typed and understood, typed and not, and 0 for none', () => {
    expect(meterOf({ ...blank(), existingLimit: '60 L' }).limit.done).toBe(true);
    expect(meterOf({ ...blank(), existingLimit: 'sixty' }).limit).toMatchObject({ done: false, bad: true });
    expect(meterOf({ ...blank(), existingLimit: '0' }).limit.done).toBe(true);
  });
});
