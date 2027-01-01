/** The largest loan the cash repays (UX-124): held to a loan taken rupee by rupee through a hand loop, never the engine's. */
import { describe, expect, it } from 'vitest';
import { cashMost, holds, MOST_TAKES, mostMoves, applyMove } from '../engine/cash-most';
import type { Stream } from '../engine/cash';
import { checkCash } from '../engine/cash-check';
import { isSchedule, repaymentSchedule, type Plan } from '../engine/schedule';

const plan = (streams: Stream[], x: Partial<Plan> = {}): Plan => ({ kind: 'cash', ratePct: 7.85, tenureMonths: 360, holidayMonths: 60, holidayInterest: 'paid', every: 1, cash: { streams, take: 'soonest' }, ...x } as Plan);
const RAHUL = [{ what: 'income', amount: 500000, from: 61, to: 180 }, { what: 'income', amount: 413000, from: 181 }] as Stream[];

/** Does a loan keep both limits? Walked month by month here: pay all the cash, a one-time sum too, never less than the interest. */
function byHand(loan: number, cash: (k: number) => number, x: { rate: number; T: number; H: number; added?: boolean; every?: number; cover?: number; once?: Record<number, number> }): boolean {
  const e = x.every ?? 1, r = x.rate / 1200; let b = x.added ? loan * (1 + r) ** x.H : loan;
  for (let k = x.H + e; k <= x.T; k += e) {
    let c = 0, o = 0; for (let m = k - e + 1; m <= k; m++) { c += cash(m); o += x.once?.[m] ?? 0; }
    const i = b * r * e; if (b > 1 && i > c / (x.cover ?? 1) + o + 1e-6) return false;
    b = Math.max(0, b + i - c / (x.cover ?? 1) - o);
  }
  return b < 1;
}
function largest(ok: (loan: number) => boolean): number { let lo = 0, hi = 1e10; for (let t = 0; t < 80; t++) { const m = (lo + hi) / 2; if (ok(m)) lo = m; else hi = m; } return lo; }

describe('the largest loan the cash repays', () => {
  it('Rahul’s case: all the cash decides, and each source repays its own part', () => {
    const r = cashMost(plan(RAHUL))!, hand = largest((l) => byHand(l, (k) => (k <= 180 ? 500000 : 413000), { rate: 7.85, T: 360, H: 60 }));
    expect(r.limit).toEqual({ by: 'total' });
    expect(Math.abs(r.amount - hand)).toBeLessThan(1500);
    expect(r.sources.reduce((a, s) => a + s.worth, 0)).toBeCloseTo(r.total, 4);
    expect(holds(r.plan)).toBe(true);
    expect(holds({ ...r.plan, amount: r.amount + 2000 })).toBe(false);
  });
  it('random sources switched on and off: both limits, against the hand loop', () => {
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, int = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1));
    const by = { total: 0, interest: 0 } as Record<string, number>;
    for (let t = 0; t < 60; t++) {
      const every = [1, 1, 3, 12][int(0, 3)], T = 12 * int(3, 25), H = 12 * int(0, 2), rate = int(20, 60) / 4, added = rnd() < 0.5, cover = rnd() < 0.3 ? 1.25 : 1;
      const streams: Stream[] = [{ what: 'income', amount: int(10, 90) * 1000, from: rnd() < 0.8 ? 1 : int(1, T) }, ...Array.from({ length: int(1, 3) }, (): Stream => { const from = int(1, T); return { what: rnd() < 0.5 ? 'rent' : 'freed', amount: int(5, 200) * 1000, from, ...(rnd() < 0.5 ? { to: int(from, T) } : {}) }; })];
      const at = (k: number) => streams.reduce((a, s) => a + (k >= s.from && k <= (s.to ?? T) ? s.amount : 0), 0), month = int(1, T), once = rnd() < 0.3 ? int(1, 20) * 1e5 : 0;
      const p = plan([...streams, ...(once ? [{ what: 'once', amount: once, from: month } as Stream] : [])], { ratePct: rate, tenureMonths: T, holidayMonths: H, holidayInterest: added ? 'added' : 'paid', every: every as 1, exact: true, cash: { streams: [...streams, ...(once ? [{ what: 'once', amount: once, from: month } as Stream] : [])], take: 'soonest', cover } });
      const r = cashMost(p)!, slot = Math.max(H + every, Math.ceil((month - H) / every) * every + H);
      let hand = largest((l) => byHand(l, at, { rate, T, H, added, every, cover, once: { [slot]: once } }));
      // Before the first month any cash is listed for, the moratorium's interest is paid from elsewhere; from it, by the cash.
      if (!added) for (let k = Math.min(...streams.map((s) => s.from)); k <= H; k++) hand = Math.min(hand, at(k) / cover / (rate / 1200));
      by[r.limit.by] = (by[r.limit.by] ?? 0) + 1;
      expect(Math.abs(r.amount - hand), `${t}: ${JSON.stringify(p)} ${r.amount} ${hand} ${JSON.stringify(r.limit)}`).toBeLessThan(1100);
      for (const take of MOST_TAKES) expect(cashMost(p, take)!.amount, take).toBeLessThanOrEqual(r.amount);
      for (const m of mostMoves(p, r)) { const a = cashMost(applyMove(p, m))!.amount; expect(a).toBe(m.amount); expect(a).toBeGreaterThan(r.amount); }
    }
    expect(by.total).toBeGreaterThan(5); expect(by.interest).toBeGreaterThan(5);
  });
  it('a one-time sum repays a whole loan: interest first, principal from the rest', () => {
    const sum = (x: Partial<Plan>) => plan([{ what: 'once', amount: 2000000, from: 60 }], { ratePct: 10, tenureMonths: 60, holidayMonths: 59, ...x });
    // 20,00,000 ÷ (1 + 10%/12) with the interest paid on the way, ÷ (1 + 10%/12)^60 with it added; to the ₹1,000 below.
    expect(cashMost(sum({}))!.amount).toBe(Math.floor(2000000 / (1 + 0.1 / 12) / 1000) * 1000);
    expect(cashMost(sum({ holidayInterest: 'added' }))!.amount).toBe(Math.floor(2000000 / (1 + 0.1 / 12) ** 60 / 1000) * 1000);
    for (const t of MOST_TAKES) expect(cashMost(sum({}), t)!.amount, t).toBe(1983000);
    const none = cashMost(sum({ holidayMonths: 0 }))!; expect(none).toMatchObject({ amount: 0, limit: { by: 'interest', from: 1, cash: 0 } });
    expect(mostMoves(sum({ holidayMonths: 0 }), none)[0]).toMatchObject({ id: 'moratorium', months: 59, amount: 1215000 });
  });
  it('a month with no cash of its own but a one-time sum pays its interest from the sum', () => {
    const p: Plan = { ...plan([{ what: 'income', amount: 50000, from: 1, to: 11 }, { what: 'once', amount: 300000, from: 12 }, { what: 'income', amount: 50000, from: 13 }], { amount: 2000000, ratePct: 12, tenureMonths: 60, holidayMonths: 0 }) };
    const s = repaymentSchedule(p); if (!isSchedule(s)) throw new Error('no schedule');
    const r12 = s.rows[11]; expect(s.cash!.unpaid).toEqual([]); expect(r12.added ?? 0).toBe(0); expect(r12.principal).toBe(0); expect(r12.paid).toBe(r12.interest);
    expect(r12.paid + r12.prepaid!).toBe(300000); expect(r12.closing).toBe(r12.opening + r12.interest - 300000); expect(checkCash(p, s)).toEqual([]);
  });
  it('one EMI is held to the thinnest month, equal principal to its first', () => {
    const r = 7.85 / 1200, even = cashMost(plan(RAHUL), 'even')!, equal = cashMost(plan(RAHUL), 'equal')!;
    expect(Math.abs(even.amount - (413000 * (1 - (1 + r) ** -300)) / r)).toBeLessThan(1500);
    expect(Math.abs(equal.amount - 500000 / (1 / 300 + r))).toBeLessThan(1500);
  });
  it('a harvest and monthly instalments repay nothing; yearly ones do, and the move says so', () => {
    const p = plan([{ what: 'season', amount: 600000, from: 1, months: [4, 10] }], { start: '2027-05', tenureMonths: 60, holidayMonths: 0 }), r = cashMost(p)!;
    expect(r.amount).toBe(0); expect(r.limit).toMatchObject({ by: 'interest', cash: 0 });
    expect(mostMoves(p, r)[0]).toMatchObject({ id: 'every' });
  });
});
