/**
 * Rahul's review of 27-12-2026 (ledger UX-98): the promoters' loans first and the existing limit kept, the officer reading
 * the arrangement on the sliders, the borrower's own changes first, and one set of benchmarks wherever a case is read.
 * Cases K, D and E are tests/cma-officer.test.ts's, worked by hand there: ₹70 lakh held, ₹95 lakh, ₹1.25 crore and
 * ₹1.55 crore sought, ₹15 lakh of promoters' loans in the books.
 */
import { describe, expect, it } from 'vitest';
import type { Figures } from '../engine/cma';
import { cmaMakeItWork, type CmaStance } from '../engine/cma-officer';
import { seatRun } from '../engine/cma-seat';
import { cmaAsks } from '../site/src/cma/officer-notes';
import { leverMoves, stanceNotes } from '../site/src/cma/Cockpit';
import { cmaDoc } from '../site/src/cma/document';
import { applyCmaSeat, effectsOf } from '../site/src/cma/seat';
import { benchmarksOf, levelsOf, readingOf, undoCmaPlan } from '../site/src/cma/levers';
import { emptyState, exampleState, inputOf, preview, renewalState, type CmaState } from '../site/src/cma/model';
import { glancePart } from '../site/src/desk/pages';
import { bound } from '../site/src/doc/doc';

const L = 1e5, K0 = exampleState(emptyState(2026));
const with_ = (over: Record<string, string>): CmaState => ({ ...K0, loanCase: '', figures: { ...K0.figures, proj: { ...K0.figures.proj, ...over } } });
const K = with_({}), D = with_({ netBlock: '1,40,00,000', bankWc: '1,25,00,000' }), E = with_({ netBlock: '1,70,00,000', bankWc: '1,55,00,000' });
const plans = (s: CmaState) => Object.fromEntries(cmaMakeItWork(inputOf(s), { locked: ['months'] }).map((v) => [v.id, v])) as Record<string, CmaStance>;
const proj = (v: CmaStance) => v.run.input.figures.proj as Figures;
/** Current assets less current liabilities of a year, off the raw figures. */
const nwc = (r: CmaStance['run']['r'], i: number) => r.years[i].currentAssets - r.years[i].currentLiabilities;

describe('the promoters’ loans first, the existing limit kept (UX-98.1)', () => {
  for (const [name, s] of [['K', K], ['D', D]] as const) it(`case ${name}: every plan subordinates the ₹15 lakh and keeps ₹70 lakh or more`, () => {
    for (const v of Object.values(plans(s))) {
      expect([v.works, v.seat.quasi, v.below], v.id).toEqual([true, true, undefined]);
      expect(proj(v).promoterLoans).toBe(15 * L);
      expect(proj(v).bankWc).toBeGreaterThanOrEqual(70 * L);
      // By the turnover method, off the year itself: 25% of sales, less 5% of sales or the net working capital if more.
      const S = proj(v).sales;
      expect(proj(v).bankWc).toBeLessThanOrEqual(0.25 * S - Math.max(0.05 * S, nwc(v.run.r, 4)) + 1);
    }
  });
  it('says what the plan in hand does first, and only what it does', () => {
    const f = (v: CmaStance) => ({ id: v.id, works: v.works, meets: v.works, asIs: false, seat: v.seat, below: v.below });
    expect(stanceNotes(D, f(plans(D).balanced))).toEqual({ first: 'It subordinates the promoters’ loans of ₹15 lakh first and keeps the existing limit of ₹70 lakh.' });
    expect(stanceNotes({ ...D, quasi: true }, f(plans(D).aggressive)).first).toBe('It keeps the limit above the existing ₹70 lakh.');
    expect(stanceNotes({ ...D, existingLimit: '' }, f(plans(D).balanced)).first).toBe('It subordinates the promoters’ loans of ₹15 lakh first.');
    expect(stanceNotes(D, undefined)).toEqual({});
  });
  it('case E: nothing within the promoters’ means clears it, and no plan cuts the ₹70 lakh for an arrangement that still fails', () => {
    for (const v of Object.values(plans(E))) {
      expect([v.works, proj(v).bankWc, v.below], v.id).toEqual([false, 70 * L, undefined]);
      // Short of long-term funds still: the fall in net working capital over the projected year or the estimate's.
      expect(Math.max(nwc(v.run.r, 3) - nwc(v.run.r, 4), nwc(v.run.r, 2) - nwc(v.run.r, 3))).toBeGreaterThan(0);
    }
  });
  // ₹1.2 crore held: 25% of the sales of ₹5.2 crore is ₹1.3 crore, less the 5% margin of ₹26 lakh: ₹1.04 crore at the most.
  const DX = { ...D, existingLimit: '1,20,00,000' }, EX = { ...E, existingLimit: '1,20,00,000' };
  it('an existing limit past the assessment comes down only as far as the figures make it, and says by how much it is over', () => {
    const p = plans(DX), at = (id: string) => proj(p[id]).bankWc;
    expect(at('conservative')).toBeGreaterThan(70 * L); expect(at('balanced')).toBeGreaterThan(at('conservative')); expect(at('aggressive')).toBeGreaterThan(at('balanced'));
    for (const v of Object.values(p)) {
      expect([v.works, v.held, v.below!.existing, v.below!.limit, v.below!.fails!.id], v.id).toEqual([true, true, 120 * L, at(v.id), 'mpbf']);
      // The same arrangement at ₹1.2 crore, off its own year: 25% of sales less the greater of 5% of sales and the net working capital.
      const y = seatRun(inputOf(DX), { ...v.seat, limit: 120 * L })!.r, S = proj(v).sales;
      expect(v.below!.fails!.short!).toBeCloseTo(120 * L - (0.25 * S - Math.max(0.05 * S, nwc(y, 4))), -1);
      const said = stanceNotes(DX, { id: v.id, works: true, meets: true, asIs: false, seat: v.seat, below: v.below });
      expect(said.first).toBe('It subordinates the promoters’ loans of ₹15 lakh first.');
      expect(said.below).toMatch(/^The figures support a limit of ₹[\d.]+ lakh, less than the existing ₹1\.2 crore\. At the existing limit, the limit is ₹[\d.]+ lakh above the assessed MPBF\.$/);
    }
  });
  it('where nothing clears it either, the limit comes down to the most the assessment carries', () => {
    const p = plans(EX);
    for (const id of ['balanced', 'aggressive']) expect([p[id].works, proj(p[id]).bankWc, p[id].below!.fails!.short]).toEqual([false, 104 * L, 16 * L]);
  });
});

describe('the officer reads the arrangement being tried (UX-98.2)', () => {
  it('case D: four queries as entered; the plan clears the limit and the diversion', () => {
    const v = plans(D).balanced, t = applyCmaSeat(D, v.seat).s, before = cmaAsks(D).map((q) => q.id), after = cmaAsks(t, v.run.short).map((q) => q.id);
    for (const id of ['mpbf', 'fund']) { expect(before).toContain(id); expect(after).not.toContain(id); }
    expect(after.length).toBeLessThan(before.length);
  });
});

describe('the borrower’s own changes first, the effects apart (UX-98.3)', () => {
  it('lists the limit, the capital and the loans, then the days, growth, margin and drawings', () => {
    const seat = { ...plans(D).balanced.seat, stockDays: 40, growth: 120 }, got = leverMoves(D, seat), order = ['limit', 'own', 'quasi', 'stockDays', 'debtorDays', 'creditorDays', 'growth', 'margin', 'drawings'];
    expect(got.map((m) => m.key)).toEqual(order.filter((k) => got.some((m) => m.key === k)));
    expect(got.slice(0, 3).map((m) => m.label)).toEqual(['CC limit', 'Own capital infused', 'Promoters’ loans subordinated']);
    expect([got[0].now, got[2].was, got[2].now]).toEqual(['₹70 lakh', 'Nil', '₹15 lakh']);
    const effects = effectsOf(applyCmaSeat(D, seat).changes);
    expect(effects.length).toBeGreaterThan(0);
    for (const e of effects) expect(['proj.bankWc', 'quasi', 'proj.drawings', 'case']).not.toContain(e.key);
  });
  it('says nothing for a slider put back where it stood', () => expect(leverMoves(K, { limit: 95 * L, quasi: false })).toEqual([]));
});

describe('one set of benchmarks wherever a case is read (UX-98.4)', () => {
  const signs = (s: CmaState) => {
    const part = glancePart(cmaDoc(s, preview(s), '2026-12-27')!)!, tests = part.blocks.find((b) => b.kind === 'tests');
    return Object.fromEntries((tests && tests.kind === 'tests' ? tests.items : []).map((t) => [t.label, bound(t.target)]));
  };
  const cockpit = (s: CmaState, seat = {}) => { const r = seatRun(inputOf(s), seat)!;
    return { fields: Object.fromEntries(benchmarksOf(s, r.input).map((f) => [f.label, `${f.hint.startsWith('At least') ? '≥' : '≤'} ${f.byDefault}`])), rows: Object.fromEntries(readingOf(r, s).checks.map((c) => [c.label, bound(c.level)])) }; };
  const same = (s: CmaState, tol: string, cover: string) => {
    const paper = signs(s), { fields, rows } = cockpit(s);
    expect([paper['TOL/TNW'], paper['Interest coverage'] ?? paper['Interest cover']]).toEqual([tol, cover]);
    for (const [k, v] of Object.entries(paper)) { if (rows[k]) expect(rows[k], k).toBe(v); if (fields[k]) expect(fields[k], k).toBe(v); }
    expect(Object.values(paper).join()).not.toMatch(/or (more|less)/);
  };
  it('an increase: 5.00 and 1.50', () => { same(K, '≤ 5.00', '≥ 1.50'); same(D, '≤ 5.00', '≥ 1.50'); });
  it('a renewal: 6.00 and 1.25', () => same(renewalState(emptyState(2026)), '≤ 6.00', '≥ 1.25'));
  it('an increase cut back to the limit held keeps an increase’s, tried and used; undone, nothing is left behind', () => {
    const v = plans(D).balanced, r = applyCmaSeat(D, v.seat);
    expect(proj(v).bankWc).toBe(70 * L);
    expect(cockpit(D, v.seat).fields).toEqual(cockpit(r.s).fields);
    same(r.s, '≤ 5.00', '≥ 1.50');
    expect(levelsOf(r.s)!.stands).toBe(true);
    expect(undoCmaPlan(r.s, r.changes)).toEqual(D);
  });
  it('a renewal raised past the limit held is read as an increase, never by the easier levels', () => {
    const R = { ...renewalState(emptyState(2026)), loanCase: '' as const }, up = inputOf(R).existingLimit! + 5 * L;
    expect(cockpit(R).fields['TOL/TNW']).toBe('≤ 6.00');
    expect(cockpit(R, { limit: up }).fields['TOL/TNW']).toBe('≤ 5.00');
    expect(cockpit(applyCmaSeat(R, { limit: up }).s).fields['TOL/TNW']).toBe('≤ 5.00');
  });
});
