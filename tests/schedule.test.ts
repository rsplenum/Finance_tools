/**
 * The repayment schedule (REPAY1) against fictional cases worked outside this code: each figure below was worked by hand
 * and again by a separate period-by-period computation in Python from the plan alone (model-worked until Rahul confirms,
 * rule 15). Then every kind is held to its closed form (engine/schedule-check.ts) over many random plans, and to
 * engine/loan.ts for the kinds the DSCR and the project report already use: one engine's figures, not two.
 */
import { describe, expect, it } from 'vitest';
import { months, type LoanTerms } from '../engine/loan';
import { againstEmi, isSchedule, repaymentSchedule, type Kind, type Plan, type Schedule } from '../engine/schedule';
import { checkSchedule } from '../engine/schedule-check';

const r2 = (x: number) => Math.round(x * 100) / 100;
const run = (p: Plan): Schedule => {
  const s = repaymentSchedule(p);
  if (!isSchedule(s)) throw new Error(`needs ${s.needs.join(', ')}`);
  expect(checkSchedule(p, s)).toEqual([]);
  return s;
};
const L10: Plan = { amount: 1000000, ratePct: 12, tenureMonths: 12, holidayMonths: 0, every: 1, kind: 'emi', exact: true };

describe('every kind against its worked case (exact, to the paisa)', () => {
  it('EMI: ₹10,00,000 at 12% for 12 months is ₹88,848.79 a month, ₹66,185.46 interest', () => {
    // 10,00,000 × 0.01 ÷ (1 − 1.01^−12) = 88,848.79; 12 × 88,848.79 − 10,00,000 = 66,185.46.
    const s = run(L10);
    expect(r2(s.first)).toBe(88848.79);
    expect(r2(s.interest)).toBe(66185.46);
  });
  it('equal principal: ₹12,00,000 at 12%, 12 months, ₹78,000 interest', () => {
    // 1% of 12, 11, …, 1 lakh = 1% × 78 lakh.
    const s = run({ ...L10, amount: 1200000, kind: 'equal-principal' });
    expect(r2(s.interest)).toBe(78000);
    expect(r2(s.first)).toBe(112000);
    expect(r2(s.last)).toBe(101000);
  });
  it('bullet: ₹5,00,000 at 10%, 24 months, quarterly: ₹12,500 a quarter, the loan at the end', () => {
    const s = run({ ...L10, amount: 500000, ratePct: 10, tenureMonths: 24, every: 3, kind: 'bullet' });
    expect(r2(s.interest)).toBe(100000);
    expect(r2(s.first)).toBe(12500);
    expect(r2(s.last)).toBe(512500);
  });
  it('balloon: ₹4,00,000 at the end leaves ₹57,309.27 a month, ₹87,711.28 interest', () => {
    const s = run({ ...L10, kind: 'balloon', balloon: 400000 });
    expect(r2(s.first)).toBe(57309.27);
    expect(r2(s.last)).toBe(r2(57309.27 + 400000));
    expect(r2(s.interest)).toBe(87711.28);
  });
  it('step: rising 10% a year over 36 months: ₹30,332.63, ₹33,365.89, ₹36,702.48', () => {
    const s = run({ ...L10, tenureMonths: 36, kind: 'step', stepPct: 10 });
    expect(s.stretches.map((x) => [x.from, x.to, r2(x.amount)])).toEqual([[1, 12, 30332.63], [13, 24, 33365.89], [25, 36, 36702.48]]);
    expect(r2(s.interest)).toBe(204811.94);
  });
  it('tiered: 12 of ₹25,000, 12 of ₹30,000, then 12 of ₹47,266.27', () => {
    const s = run({ ...L10, tenureMonths: 36, kind: 'tiered', tiers: [{ count: 12, instalment: 25000 }, { count: 12, instalment: 30000 }, { count: 12 }] });
    expect(r2(s.rows.find((x) => x.instalment === 25)!.paid)).toBe(47266.27);
    expect(r2(s.interest)).toBe(227195.22);
  });
  it('staggered: 20%, 30%, 50% a year, quarterly at 12%: ₹2,31,000 interest', () => {
    // 3% of (10 + 9.5 + 9 + 8.5) + (8 + 7.25 + 6.5 + 5.75) + (5 + 3.75 + 2.5 + 1.25) lakh = 3% of 77 lakh.
    const s = run({ ...L10, tenureMonths: 36, every: 3, kind: 'staggered', shares: [20, 30, 50] });
    expect(r2(s.interest)).toBe(231000);
    expect(r2(s.first)).toBe(80000);
  });
  it('negotiated: the agreed principal in runs, the last run what is left', () => {
    // 6 × ₹1,00,000 then 6 × ₹66,666.67 of principal, monthly at 12%: interest 1% of the opening balances.
    const s = run({ ...L10, kind: 'negotiated', runs: [{ count: 6, principal: 100000 }, { count: 6 }] });
    // Opening balances in lakh: 10, 9, 8, 7, 6, 5, then 4, 3⅓, 2⅔, 2, 1⅓, ⅔ = 45 + 14 = 59; 1% of 59 lakh.
    expect(r2(s.interest)).toBe(59000);
    expect(r2(s.rows[6].principal)).toBe(66666.67);
  });
  it('a holiday with its interest added: 6 months on ₹10,00,000 makes ₹10,61,520.15, then ₹94,314.78 a month', () => {
    const s = run({ ...L10, tenureMonths: 18, holidayMonths: 6, holidayInterest: 'added' });
    expect(r2(s.base)).toBe(1061520.15);
    expect(r2(s.first)).toBe(94314.78);
    expect(r2(s.added)).toBe(61520.15);
  });
  it('a holiday with its interest paid: ₹10,000 a month for 6 months, then the EMI', () => {
    const s = run({ ...L10, tenureMonths: 18, holidayMonths: 6, holidayInterest: 'paid' });
    expect(s.rows.slice(0, 6).map((x) => r2(x.paid))).toEqual(Array(6).fill(10000));
    expect(r2(s.first)).toBe(88848.79);
  });
  it('a part-prepayment of ₹2,00,000 with the 6th instalment, the end kept: ₹54,339.12 a month after', () => {
    const s = run({ ...L10, prepay: [{ at: 6, amount: 200000, then: 'smaller' }] });
    expect(r2(s.rows[5].closing)).toBe(314921.06);
    expect(r2(s.rows[6].paid)).toBe(54339.12);
    // 6 × 88,848.7887 + 6 × 54,339.1153 + 2,00,000 − 10,00,000 (unrounded EMIs).
    expect(r2(s.interest)).toBe(59127.42);
  });
  it('the same prepayment, the instalment kept: the loan ends sooner', () => {
    const s = run({ ...L10, prepay: [{ at: 6, amount: 200000, then: 'sooner' }] });
    expect(s.count).toBe(10);
    expect(r2(s.rows[6].paid)).toBe(88848.79);
  });
  it('the rate rising to 15% from the 7th instalment: ₹89,613.67 a month after, to the same end', () => {
    const s = run({ ...L10, rates: [{ at: 7, ratePct: 15 }] });
    expect(r2(s.rows[6].paid)).toBe(89613.67);
    expect(s.count).toBe(12);
    expect(r2(s.interest)).toBe(70774.78);
  });
});

describe('as a lender rounds it', () => {
  it('the EMI up to ₹88,849, interest to the rupee, the last instalment takes what is left', () => {
    const s = run({ ...L10, exact: false });
    expect(s.stretches[0]).toMatchObject({ from: 1, to: 11, amount: 88849 });
    expect(s.rows.every((x) => Number.isInteger(x.interest) && Number.isInteger(x.closing))).toBe(true);
    expect(s.rows[11].closing).toBe(0);
    expect(Math.abs(s.interest - 66185.46)).toBeLessThan(10);
  });
});

describe('the facts it waits for, never defaulted (rule 14)', () => {
  it('asks each missing fact', () => {
    expect(repaymentSchedule({})).toEqual({ needs: ['amount', 'rate', 'tenure', 'holiday', 'every', 'kind'] });
    expect(repaymentSchedule({ ...L10, holidayMonths: 3 })).toEqual({ needs: ['holidayInterest'] });
    expect(repaymentSchedule({ ...L10, tenureMonths: 13, every: 3 })).toEqual({ needs: ['fit'] });
    expect(repaymentSchedule({ ...L10, kind: 'staggered', tenureMonths: 36, shares: [20, 30, 40] })).toEqual({ needs: ['sharesSum'] });
    expect(repaymentSchedule({ ...L10, kind: 'tiered', tiers: [{ count: 6, instalment: 1 }, { count: 5 }] })).toEqual({ needs: ['tierCount'] });
    expect(repaymentSchedule({ ...L10, kind: 'negotiated', runs: [{ count: 6, principal: 900000 }, { count: 6 }], amount: 1000000 })).toEqual({ needs: ['runsOver'] });
  });
});

describe('the kind against an EMI', () => {
  it('equal principal pays less interest than the EMI on the same loan', () => {
    const p: Plan = { ...L10, amount: 1200000, kind: 'equal-principal' };
    expect(run(p).interest).toBeLessThan(againstEmi(p)!.interest);
  });
});

describe('one engine: engine/loan.ts gives the same months for the kinds it knows', () => {
  const cases: [LoanTerms, Plan][] = [];
  for (const [style, kind] of [['emi', 'emi'], ['equal-principal', 'equal-principal']] as const)
    for (const hi of ['paid', 'added'] as const)
      cases.push([{ amount: 1500000, ratePct: 10.5, disbursed: '2026-07', moratoriumMonths: 6, instalments: 60, frequency: 'monthly', style, holidayInterest: hi },
        { amount: 1500000, ratePct: 10.5, start: '2026-07', holidayMonths: 6, tenureMonths: 66, every: 1, kind, holidayInterest: hi, exact: true }]);
  cases.push([{ amount: 1200000, ratePct: 12, disbursed: '2026-04', moratoriumMonths: 6, instalments: 12, frequency: 'quarterly', style: 'equal-principal' },
    { amount: 1200000, ratePct: 12, start: '2026-04', holidayMonths: 6, holidayInterest: 'paid', tenureMonths: 42, every: 3, kind: 'equal-principal', interestMonthly: true, exact: true }]);
  it.each(cases.map((c, i) => [i, ...c] as const))('case %i', (_i, t, p) => {
    const a = months(t), b = run(p).rows;
    expect(b.length).toBe(a.length);
    a.forEach((m, i) => {
      expect(b[i].month).toBe(m.month);
      expect(b[i].year).toBe(m.fy);
      for (const k of ['opening', 'interest', 'principal', 'paid', 'closing'] as const) expect(b[i][k]).toBeCloseTo(m[k], 4);
    });
  });
});

describe('every kind holds to its second computation over random plans', () => {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = <T,>(xs: T[]) => xs[Math.floor(rnd() * xs.length)];
  it('400 plans, exact and rounded', () => {
    for (let t = 0; t < 400; t++) {
      const every = pick([1, 3, 6, 12] as const), n = 2 + Math.floor(rnd() * 30), H = pick([0, 0, 3, 6, 12]);
      const kind = pick<Kind>(['emi', 'equal-principal', 'step', 'tiered', 'staggered', 'balloon', 'bullet', 'negotiated']);
      const amount = Math.round(100000 + rnd() * 9900000), ratePct = pick([0, 7.5, 9.25, 12, 18]);
      const p: Plan = { amount, ratePct, every, tenureMonths: H + n * every, holidayMonths: H, kind, exact: rnd() < 0.5,
        ...(H ? { holidayInterest: pick(['paid', 'added'] as const) } : {}), interestMonthly: rnd() < 0.3 };
      if (kind === 'step') p.stepPct = pick([-5, 5, 10, 15]);
      if (kind === 'balloon') p.balloon = Math.round(amount * pick([0.1, 0.3, 0.5]));
      if (kind === 'tiered') { const a = Math.max(1, Math.floor(n / 3)); p.tiers = [{ count: a, instalment: Math.round(amount / n / 2) }, { count: n - a }]; }
      if (kind === 'staggered') { const y = Math.ceil((n * every) / 12); p.shares = Array.from({ length: y }, (_, i) => (i === y - 1 ? 100 - (100 / y) * (y - 1) : 100 / y)); }
      if (kind === 'negotiated') { const a = Math.max(1, Math.floor(n / 2)); p.runs = n > 1 ? [{ count: a, principal: Math.round(amount / n / 2) }, { count: n - a }] : [{ count: 1 }]; }
      const s = repaymentSchedule(p);
      if (!isSchedule(s)) throw new Error(`${JSON.stringify(p)} needs ${s.needs}`);
      expect([JSON.stringify(p), checkSchedule(p, s)]).toEqual([JSON.stringify(p), []]);
    }
  });
});
