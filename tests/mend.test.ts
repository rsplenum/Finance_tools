/**
 * The check that makes it work (MEND1, D-UX-438): Rahul's fictional failing cases, each solved with no lock and with
 * each lock, every plan run again through a fresh report and the benchmarks (never the solver's word), and the cause of
 * the weakest year worked a second way here from the report's own year. Sane data with no plan at all is an engine gap,
 * and this file fails on it before the row ships.
 *
 * The cases are model-worked, never from Rahul's office: case R (tests/report.test.ts; 25 L at 10% over 60 equal
 * instalments, a firm, typed sales) at 70 L, 72 L with a holiday of 6 months and 75 L of sales; Sample Metals
 * (tests/fixtures/solve-part-year.json) as typed and as its case G (tests/solve.test.ts).
 */
import { describe, expect, it } from 'vitest';
import FX from './fixtures/solve-part-year.json';
import { withEmis } from '../engine/loan';
import { diagnose } from '../engine/ratios';
import { projectReport, type Report, type ReportInput } from '../engine/report';
import { solve, type Solved } from '../engine/solve';
import { barsOf, causeOf, lockedMoves, LOCK_IDS, LOCKS, verdictOf, type LockId } from '../engine/mend';
import { CASE_R } from './report.test';

const S = FX.input as ReportInput;
const H: ReportInput = { ...S, variablePct: 60, fixedCosts: 2400000, utilisationPct: [55, 65, 75] };
const G: ReportInput = withEmis({ ...H, utilisationPct: [55, 42, 75] }, 132);
const CASES: [string, ReportInput][] = [
  ['R at 70 L', { ...CASE_R, sales: 7000000 }],
  ['R at 72 L, a moratorium of 6', { ...CASE_R, sales: 7200000, loan: { ...CASE_R.loan, moratoriumMonths: 6, tenureMonths: 66 } }],
  ['R at 75 L', { ...CASE_R, sales: 7500000 }],
  ['Sample Metals', S],
  ['Sample Metals G', G],
];
const fresh = (x: ReportInput) => { const r = projectReport(x) as Report; return { r, d: diagnose(r, x, 'fresh') }; };

describe('every failing case has a plan, and every plan passes when run again (MEND1)', () => {
  for (const [name, x] of CASES) {
    it(`${name}: fails as typed`, () => {
      const { r, d } = fresh(x);
      expect(d.misses.length > 0 || !!r.cashShort).toBe(true);
    });
    for (const ls of [[], ...LOCK_IDS.map((l) => [l])] as LockId[][]) {
      it(`${name}, ${ls.length ? `holding ${ls[0]}` : 'nothing held'}: each working plan passes again; nothing held, one at least`, () => {
        const q = solve(x, { locked: lockedMoves(ls) }) as Solved, ok = q.plans.filter((p) => p.works);
        if (!ls.length) expect(ok.length).toBeGreaterThan(0);
        for (const p of q.plans) {
          // A held side never moves.
          for (const m of p.moves) expect(lockedMoves(ls)).not.toContain(m.id);
          // The second computation: the plan's own inputs through a fresh report; a plan said to work must.
          const { r, d } = fresh(p.input);
          expect([p.id, d.misses.length === 0 && !r.cashShort]).toEqual([p.id, p.works]);
          if (p.least) { const l = fresh(p.least.input); expect([p.id, 'least', l.d.misses]).toEqual([p.id, 'least', []]); }
          expect(p.strain).toBeGreaterThan(0);
        }
      }, 30000);
    }
  }
});

describe('the locks hold the moves they say', () => {
  it('money holds the loan, the cash kept and the limit; sales the business side; terms the moratorium and instalments', () => {
    expect(LOCKS).toEqual({ money: ['loan', 'cash', 'wc'], sales: ['use', 'price', 'priceGrowth', 'sales'], terms: ['moratorium', 'instalments'] });
    expect(lockedMoves(['money', 'terms']).sort()).toEqual(['cash', 'instalments', 'loan', 'moratorium', 'wc']);
  });
});

describe('the verdict counts and the cause of the weakest year (case R at 70 L)', () => {
  const x: ReportInput = { ...CASE_R, sales: 7000000 }, { r, d } = fresh(x);
  it('counts the benchmarks met of those read, and the year cash runs out', () => {
    const v = verdictOf(r, d), read = d.checks.filter((c) => c.meets !== undefined);
    expect(v).toEqual({ works: false, met: read.filter((c) => c.meets).length, read: read.length, misses: d.misses, cashShort: r.cashShort?.first });
    expect(v.read - v.met).toBe(d.misses.length);
  });
  it('the weakest counted year, its shortfall worked again from the year itself', () => {
    const c = causeOf(r, d);
    expect(c).toBeDefined();
    if (!c) return;
    // By hand: the counted years with debt service; the lowest DSCR among them; cash short of 1.25 × the service.
    const ys = r.years.filter((y) => y.counted && y.service > 0), low = ys.reduce((a, b) => ((b.dscr as number) < (a.dscr as number) ? b : a));
    expect(c.fy).toBe(low.fy);
    expect(c.short).toBeCloseTo(1.25 * low.service - low.available, 6);
    expect(c.short).toBeCloseTo((1.25 - (low.available / low.service)) * low.service, 6);
    // Its kind by hand: a full year at one use, so heavy when its service is 15% above the average, else thin.
    const avg = ys.reduce((t, y) => t + y.service, 0) / ys.length;
    expect(c.kind).toBe(low.months < 12 ? 'part' : low.service >= avg * 1.15 ? 'heavy' : 'thin');
    expect(c.keptPer100).toBeCloseTo((low.available / low.sales) * 100, 9);
  });
  it('the bars are the counted years, a miss with its rupees short', () => {
    const b = barsOf(r, 1.25);
    expect(b.map((y) => y.fy)).toEqual(r.years.filter((y) => y.counted && y.service > 0).map((y) => y.fy));
    for (const y of b) expect(y.short > 0).toBe(y.dscr < 1.25);
  });
  it('none when both DSCRs meet: a plan used leaves no cause', () => {
    const p = (solve(x) as Solved).plans.find((q) => q.works);
    if (!p) throw new Error('no plan');
    const f = fresh(p.input);
    expect(causeOf(f.r, f.d)).toBeUndefined();
  });
});
