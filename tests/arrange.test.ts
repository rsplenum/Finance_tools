/** REPORT37-W4 (PR-25, PR-28): an arrangement on the cockpit — a stance, a pinned version, the sliders — against the engine's own run. */
import { describe, expect, it } from 'vitest';
import { makeItWork, stanceLevers } from '../engine/officer';
import { AS_TYPED, makePlan } from '../engine/plan';
import { projectReport } from '../engine/report';
import { VERSIONS_MOST, PLANNED, figureText, isAt, ofStance, ofVersion, seatOf, versionOf, type Arranged } from '../site/src/report/arrange';
import { levelsOf } from '../site/src/board-model';
import { REPORT_EXAMPLES } from '../site/src/report/examples';
import { boardOf, inputOf, planOf, preview, trialOf, undoPlan, wcByOf, type PlanView, type ReportState } from '../site/src/report/model';

const inr = (n: number) => n.toLocaleString('en-IN');
const DAY = new Date('2026-12-26'), cases = REPORT_EXAMPLES.map((e, i) => ({ id: `example ${i + 1}`, s: e.make(DAY) }));
/** To the paisa: a limit worked out by a method is written back as the figure its box shows. */
const paise = (s: ReportState) => JSON.parse(JSON.stringify(inputOf(s), (_, v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v)));
const sameCase = (a: ReportState, b: ReportState) => expect(paise(a)).toEqual(paise(b));

describe('the cockpit’s arrangement', () => {
  it('as planned, changes nothing', () => {
    for (const { s } of cases) { const at = seatOf(s, PLANNED); expect(at.s).toBe(s); expect(at.changes).toEqual([]); }
  });
  it('a stance lands on the sliders, works there as the report reads it, and undoes to the rupee', () => {
    for (const { id, s } of cases) {
      const x = inputOf(s), q = makeItWork(x, { levels: levelsOf(s.benchmarks) });
      if (!('stances' in q)) continue;
      for (const st of q.stances) {
        const a = ofStance(s, stanceLevers(x, st, levelsOf(s.benchmarks))), at = seatOf(s, a), p = preview(at.s), says = `${id} ${st.id}`;
        // `works` also asks for the stance's cushion; what the report shows is the benchmarks as planned.
        expect(!p.misses, says).toBe(!st.still.length); if (st.works) expect(p.short, says).toBeFalsy();
        // The sliders' own count says the same as the report written with them.
        expect(boardOf(planOf(at.base) as PlanView, a.lv).works, says).toBe(!p.misses);
        sameCase(undoPlan(at.s, at.changes), s);
        // Each row moved, once, and no row is a slip of rounding.
        expect(new Set(at.changes.map((c) => c.key)).size, says).toBe(at.changes.length);
      }
    }
  }, 120000);
  it('says what the promoters put in all, the cash buffer with it, from the plan as entered, and the trial’s own interest cover', () => {
    let kept = 0, moved = 0;
    for (const { id, s } of cases) {
      const x = inputOf(s), q = makeItWork(x, { levels: levelsOf(s.benchmarks) });
      if (!('stances' in q)) continue;
      for (const st of q.stances) {
        const at = seatOf(s, ofStance(s, stanceLevers(x, st, levelsOf(s.benchmarks)))).s, says = `${id} ${st.id}`;
        if (at === s) continue;
        // Worked again here from the balance of the means of finance, not the engine's own sum.
        const all = (t: ReportState) => { const r = projectReport(inputOf(t)); if (!('finance' in r)) throw new Error(says); const f = r.finance; return Math.round(f.total - f.termLoan - f.wcLoan - f.interestAdded - f.earnings - f.subsidy - f.unsecured + (inputOf(t).cashAtStart ?? 0)); };
        const t = trialOf(s, at), has = (inputOf(at).cashAtStart ?? 0) > 0;
        expect(t?.promoters, says).toBe(`Promoters’ total contribution${has ? ', cash buffer included' : ''}: ₹${inr(all(s))} → ₹${inr(all(at))}.`);
        expect(t?.iscr, says).toEqual(preview(at).readings?.iscr);
        if (has) kept++; if (t?.iscr?.average !== preview(s).readings?.iscr?.average) moved++;
      }
    }
    expect(kept).toBeGreaterThan(0); expect(moved).toBeGreaterThan(0);
  }, 120000);
  it('a limit worked out from the days stays as it was assessed while an arrangement moves the sales; the answers alone work it out again', () => {
    const worked = cases.filter(({ s }) => wcByOf(s) === 'worked' && (planOf(s) as PlanView).cards.some((c) => c.id === 'sales'));
    expect(worked.length).toBeGreaterThan(0);
    for (const { id, s } of worked) {
      const was = inputOf(s).wcLimit, up = seatOf(s, { over: [], lv: { ...AS_TYPED, sales: 100 } }).s;
      expect(inputOf(up).wcLimit, id).toBeCloseTo(was as number, 0);
      // The slider for the limit itself still moves it.
      if ((planOf(s) as PlanView).cards.some((c) => c.id === 'wc')) expect(inputOf(seatOf(s, { over: [], lv: { ...AS_TYPED, wc: 10000 } }).s).wcLimit, id).toBeLessThan(was as number);
    }
  }, 60000);
  it('a limit repaid in full is nil, though it was assessed to the paisa and is held in whole rupees', () => {
    // The ₹1,000 tea stall of the walk: its Balanced stance repays an assessed limit of ₹44.38, held as ₹44, and the tap once raised an error.
    const e = cases[0].s, tiny: ReportState = { ...e, cost: { ...e.cost, building: '', machinery: '1,000' }, loan: { ...e.loan, amount: '500' }, fixedMonth: '10', products: [{ name: 'Tea', units: '10', price: '10', unit: '' }] };
    let repaid = 0;
    for (const { id, s } of [...cases, { id: 'tiny', s: tiny }]) {
      const x = inputOf(s), q = makeItWork(x, { levels: levelsOf(s.benchmarks) }), full = x.wcLimit ?? 0;
      if ('stances' in q) for (const st of q.stances) {
        const a = ofStance(s, stanceLevers(x, st, levelsOf(s.benchmarks))), at = seatOf(s, a);
        expect(planOf(at.base, a.lv), `${id} ${st.id}`).toBeDefined();
        if (a.lv.wc && a.lv.wc === full) { repaid++; expect(inputOf(at.s).wcLimit, `${id} ${st.id}`).toBe(0); }
      }
      if (!Number.isInteger(full)) expect(inputOf(seatOf(s, { over: [{ key: 'cashAtStart', now: '1,000' }], lv: { ...AS_TYPED, sales: 10, wc: full } }).s).wcLimit, id).toBe(0);
    }
    expect(repaid).toBeGreaterThan(0);
  }, 120000);
  it('levers that leave no report say what the report still needs, and never raise an error', () => {
    const x = inputOf(cases[0].s), q = makePlan(x, { typed: true, held: { promoters: x.loan.amount as number } });
    expect(q).toEqual({ needs: ['The term loan: its amount'] });
    expect(planOf(cases[0].s, { promoters: x.loan.amount as number })).toBeUndefined();
  });
  it('a pinned version comes back to its own figures, on the sliders where they hold them, also after the plan moved', () => {
    for (const { id, s } of cases) {
      const plan = planOf(s) as PlanView, has = (k: string) => plan.cards.some((c) => c.id === k);
      const lv = { ...AS_TYPED, ...(has('promoters') ? { promoters: 100000 } : {}), ...(has('sales') ? { sales: 37 } : {}), ...(has('fixed') ? { fixed: 21 } : {}), ...(has('moratorium') ? { moratorium: 1 } : {}) };
      const a: Arranged = { over: [{ key: 'cashAtStart', now: '1,25,000' }, { key: 'loan.repayment', now: 'stepped' }], lv }, v = versionOf(s, a, 'v1', 'With more cash');
      const back = ofVersion(s, v), at = seatOf(s, back);
      expect(isAt(at.s, v), id).toBe(true); expect(isAt(s, v), id).toBe(false);
      sameCase(at.s, seatOf(s, a).s);
      expect(back.lv, id).toEqual(lv);
      // The plan as written with it: the version is then the plan, and nothing moves.
      expect(seatOf(at.s, ofVersion(at.s, v)).changes, id).toEqual([]);
      // As planned pinned first, then the plan moved: the version is still the plan it was.
      const first = versionOf(s, PLANNED, 'v0', 'First plan');
      sameCase(seatOf(at.s, ofVersion(at.s, first)).s, s);
    }
    expect(VERSIONS_MOST).toBe(4);
  }, 60000);
  it('reads a figure with its unit', () => {
    expect(figureText('loan.amount', '17,53,000')).toBe('₹17,53,000');
    expect(figureText('utilisation', '60, 65, 70')).toBe('60%, 65%, 70%');
    expect(figureText('tenure', '84')).toBe('84 months'); expect(figureText('loan.moratoriumMonths', '1')).toBe('1 month');
    expect(figureText('loan.repayment', '')).toBe('EMI every month'); expect(figureText('loan.repayment', 'stepped')).toBe('Stepped');
    expect(figureText('collateral', '')).toBe('none');
  });
});
