/** UX-128: the repayment designed from the cash. Rahul's own case, the principal one decides oneself, and every way of
 * taking the principal over sources that open, close, rise, stop for a season or come once. */
import { describe, expect, it } from 'vitest';
import { cashIn, TAKES, type CashPlan, type Stream, type Take } from '../engine/cash';
import { cashAgain, worthOfCash } from '../engine/cash-check';
import { cashPhases, cashWays, flatRate, ownPrincipal, withWay } from '../engine/cash-ways';
import { isSchedule, repaymentSchedule, type Plan, type Schedule } from '../engine/schedule';
import { checkSchedule } from '../engine/schedule-check';

/** ₹6.5 crore over 30 years, interest paid for five, then ₹5 lakh per month for 120 and ₹4.13 lakh for 180 (Rahul, 01-01-2027). */
const RAHUL: Plan = {
  amount: 65000000, ratePct: 7, tenureMonths: 360, holidayMonths: 60, holidayInterest: 'paid', every: 1, kind: 'cash',
  cash: { take: 'share', streams: [{ what: 'income', amount: 500000, from: 61, to: 180 }, { what: 'income', amount: 413000, from: 181 }] },
};
const run = (p: Plan): Schedule => { const s = repaymentSchedule(p); if (!isSchedule(s)) throw new Error(JSON.stringify(s)); return s; };
const take = (p: Plan, t: Take): Plan => ({ ...p, cash: { ...(p.cash as CashPlan), take: t } });
const pv = (r: number, n: number) => (1 - Math.pow(1 + r, -n)) / r;

describe('Rahul’s ₹6.5 crore over 30 years', () => {
  it('is repaid at 7%, never above the cash, every way of taking the principal', () => {
    for (const t of TAKES.filter((x) => x !== 'own')) {
      const p = take(RAHUL, t), s = run(p);
      expect(checkSchedule(p, s), t).toEqual([]);
      expect(s.cash?.left, t).toBe(0);
      for (const r of s.rows) if (r.instalment) expect(r.paid).toBeLessThanOrEqual(r.k <= 180 ? 500000 : 413000);
      expect(s.rows.slice(0, 60).every((r) => r.principal === 0 && r.paid === 379167)).toBe(true);
    }
  });
  it('pays the least interest when all the cash goes in, and the most when less is taken first', () => {
    const of = (t: Take) => run(take(RAHUL, t));
    expect(of('soonest').interest).toBeLessThan(of('even').interest);
    expect(of('soonest').count).toBeLessThan(300);
    expect(of('first').interest).toBeLessThan(of('equal').interest);
    expect(of('equal').interest).toBeLessThan(of('later').interest);
  });
  it('is not repaid at 7.85%: the cash is worth less than the loan, and each way out does repay it', () => {
    const p = { ...RAHUL, ratePct: 7.85 }, s = run(p), q = 0.0785 / 12;
    // By annuities, by hand: what the two stretches of cash are worth on the day repayment starts.
    const worth = 500000 * pv(q, 120) + 413000 * pv(q, 180) * Math.pow(1 + q, -120);
    expect(worthOfCash(p)).toBeCloseTo(worth, 2);
    expect(worth).toBeLessThan(65000000);
    expect(s.cash?.left).toBeGreaterThan(0);
    expect(Math.abs((s.cash?.left as number) - (65000000 - worth) * Math.pow(1 + q, 300))).toBeLessThan(600);
    expect(checkSchedule(p, s)).toEqual([]);
    const ways = cashWays(p);
    expect(ways.map((w) => w.id)).toEqual(['more', 'tenure', 'amount', 'lump', 'rate']);
    for (const w of ways) expect(run(withWay(p, w)).cash?.left, w.id).toBe(0);
    const amount = ways.find((w) => w.id === 'amount');
    expect(amount && 'amount' in amount && Math.abs(amount.amount - worth) < 2000).toBe(true);
    const more = ways.find((w) => w.id === 'more');
    expect(more && 'perMonth' in more && Math.abs(more.perMonth - (65000000 - worth) / pv(q, 300)) <= 101).toBe(true);
  });
});

describe('the principal one decides oneself', () => {
  const own = (months: number, principal: number, streams: Stream[] = []): Plan => ({
    amount: 65000000, ratePct: 7, tenureMonths: months, holidayMonths: 0, every: 1, kind: 'cash', runs: [{ count: months, principal }], cash: { take: 'own', streams },
  });
  it('₹1 lakh per month repays ₹2.4 crore in 20 years and ₹3.6 crore in 30, and says what is left', () => {
    for (const [months, total] of [[240, 24000000], [360, 36000000]]) {
      const p = own(months, 100000), o = ownPrincipal(p);
      expect(o).toMatchObject({ total, short: 65000000 - total, level: Math.ceil(65000000 / months) });
      expect(run(p).cash?.left).toBe(65000000 - total);
      expect(checkSchedule(p, run(p))).toEqual([]);
    }
  });
  it('is held to the cash: the interest comes first', () => {
    const p = own(240, 300000, [{ what: 'income', amount: 500000, from: 1 }]), s = run(p);
    expect(s.rows[0].interest).toBe(379167);
    expect(s.rows[0].principal).toBe(500000 - 379167);
    expect(checkSchedule(p, s)).toEqual([]);
  });
});

describe('sources that open, close, rise, stop and come once', () => {
  it('a freed EMI, a rent that rises, a harvest and a one-time sum', () => {
    const streams: Stream[] = [
      { what: 'income', amount: 60000, from: 1 }, { what: 'freed', amount: 22000, from: 19 },
      { what: 'rent', amount: 30000, from: 13, risePct: 5 }, { what: 'income', amount: 15000, from: 1, to: 30 },
      { what: 'season', amount: 90000, from: 1, months: [4, 5, 11] }, { what: 'once', amount: 400000, from: 37 },
    ];
    const p: Plan = { amount: 7000000, ratePct: 9.5, tenureMonths: 120, holidayMonths: 6, holidayInterest: 'added', every: 1, kind: 'cash', start: '2027-04', cash: { take: 'share', streams } };
    expect(cashIn(p.cash as CashPlan, 1, p.start)).toBe(165000);
    expect(cashIn(p.cash as CashPlan, 25, p.start)).toBeCloseTo(60000 + 22000 + 31500 + 15000 + 90000, 6);
    for (const t of TAKES.filter((x) => x !== 'own')) { const q = take(p, t); expect(checkSchedule(q, run(q)), t).toEqual([]); expect(run(q).prepaid).toBe(run(q).rows.length >= 37 ? 400000 : 0); }
  });
  it('a harvest loan paid once a year', () => {
    const p: Plan = { amount: 1000000, ratePct: 11, tenureMonths: 60, holidayMonths: 0, every: 12, kind: 'cash', start: '2027-06', cash: { take: 'even', streams: [{ what: 'season', amount: 150000, from: 1, months: [4, 5] }] } };
    const s = run(p);
    expect(checkSchedule(p, s)).toEqual([]);
    expect(s.count).toBe(5);
    expect(s.stretches.length).toBeLessThanOrEqual(2);
  });
  it('interest the cash cannot pay joins the loan, and is said', () => {
    const p: Plan = { amount: 1000000, ratePct: 12, tenureMonths: 60, holidayMonths: 0, every: 1, kind: 'cash', cash: { take: 'even', streams: [{ what: 'income', amount: 4000, from: 1, to: 6 }, { what: 'income', amount: 40000, from: 7 }] } };
    const s = run(p);
    expect(s.cash?.unpaid).toEqual([1, 2, 3, 4, 5, 6]);
    expect(s.rows[0].added).toBe(6000);
    expect(checkSchedule(p, s)).toEqual([]);
  });
  it('level cash over the whole loan gives the EMI itself', () => {
    const e = run({ amount: 2500000, ratePct: 9, tenureMonths: 84, holidayMonths: 0, every: 1, kind: 'emi' });
    const s = run({ amount: 2500000, ratePct: 9, tenureMonths: 84, holidayMonths: 0, every: 1, kind: 'cash', cash: { take: 'even', streams: [{ what: 'income', amount: 60000, from: 1 }] } });
    expect(s.first).toBe(e.first); expect(s.interest).toBe(e.interest);
  });
});

describe('random cash, every way, both computations', () => {
  it('agrees on 1,200 cases', () => {
    let seed = 7; const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647), pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
    let repaid = 0, notRepaid = 0;
    for (let c = 0; c < 1200; c++) {
      const every = pick([1, 1, 1, 3, 6, 12] as const), H = Math.floor(rnd() * 4) * 12, n = 12 / every * (1 + Math.floor(rnd() * 20)), months = H + n * every, amount = Math.round(1e5 + rnd() * 9e7), ratePct = Math.round(rnd() * 2400) / 100;
      const fair = (amount / (n * every)) * (1 + (ratePct * n * every) / 1800);
      const streams: Stream[] = [{ what: 'income', amount: Math.ceil(fair * (0.5 + rnd())), from: 1, ...(rnd() < 0.3 ? { to: Math.ceil(months * 0.6) } : {}) }];
      if (rnd() < 0.5) streams.push({ what: 'rent', amount: Math.ceil(fair * rnd()), from: 1 + Math.floor(rnd() * months), risePct: Math.round(rnd() * 10) });
      if (rnd() < 0.3) streams.push({ what: 'season', amount: Math.ceil(fair * 2 * rnd()), from: 1, months: [3, 4, 10] });
      if (rnd() < 0.3) streams.push({ what: 'once', amount: Math.ceil(amount * 0.2 * rnd()) + 1, from: 1 + Math.floor(rnd() * months) });
      const p: Plan = { amount, ratePct, tenureMonths: months, holidayMonths: H, holidayInterest: pick(['paid', 'added', 'lump'] as const), every, kind: 'cash', start: '2027-04', exact: rnd() < 0.3,
        cash: { take: pick(TAKES.filter((x) => x !== 'own')), streams, ...(rnd() < 0.3 ? { cover: 1.25 } : {}) }, ...(rnd() < 0.2 && n > 2 ? { rates: [{ at: 2, ratePct: 11 }] } : {}) };
      const s = run(p);
      expect(checkSchedule(p, s), JSON.stringify(p)).toEqual([]);
      for (const k of [1, H + 1, months]) expect(cashIn(p.cash as CashPlan, k, p.start)).toBeCloseTo(cashAgain(streams, k, p.start), 4);
      if (s.cash?.left) notRepaid++; else repaid++;
    }
    expect(repaid).toBeGreaterThan(200); expect(notRepaid).toBeGreaterThan(200);
  });
});

describe('the ways out, the stretches and a flat rate', () => {
  it('one’s own periods: the last one takes the rest, and every way repays the loan', () => {
    const p: Plan = { amount: 65000000, ratePct: 7, tenureMonths: 360, holidayMonths: 60, holidayInterest: 'paid', every: 1, kind: 'cash', runs: [{ count: 120, principal: 100000 }, { count: 180, principal: 150000 }], cash: { take: 'own', streams: [] } };
    const ways = cashWays(p), rest = ways.find((w) => w.id === 'rest');
    // 6.5 crore less 120 of 1 lakh is 5.3 crore, over 180.
    expect(rest).toEqual({ id: 'rest', principal: Math.ceil(53000000 / 180) });
    for (const w of ways) expect(run(withWay(p, w)).cash?.left, w.id).toBe(0);
  });
  it('each stretch of the cash, adding up to the schedule', () => {
    const ph = cashPhases(RAHUL), s = run(RAHUL);
    expect(ph.map((x) => [x.from, x.to, x.cash])).toEqual([[1, 60, 0], [61, 180, 500000], [181, 360, 413000]]);
    expect(ph.reduce((a, x) => a + x.interest, 0)).toBe(s.interest);
    expect(ph.reduce((a, x) => a + x.principal, 0)).toBe(65000000);
  });
  it('a flat 10% over 3 years is about 17.9% on the reducing balance', () => {
    const r = flatRate(100000, 10, 36, 1)!;
    expect(r.instalment).toBeCloseTo(130000 / 36, 8);
    const q = r.ratePct / 1200;
    expect(r.instalment * pv(q, 36)).toBeCloseTo(100000, 4);
    expect(r.ratePct).toBeGreaterThan(17.8); expect(r.ratePct).toBeLessThan(18);
  });
});
