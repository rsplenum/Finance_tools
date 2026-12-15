import { describe, expect, it } from 'vitest';
import { parseAmount } from '../engine/parse';
import { amountTyped, answerOf, blank, mostOf, presetFacts, slideTier, type Answer, type Facts } from '../site/src/schedule/model';

/**
 * Rahul's notes on the tiers (UX-21, 06-12-2026): the loan and the tiers' EMIs follow each other, and the most the surplus
 * repays is always beside the loan. The small case of tests/schedule.test.ts (model-worked): two tiers of 12 monthly
 * instalments at 12% a year, surpluses ₹10,000 and ₹20,000. Worked apart from the engine by a separate script, with
 * a(12) = (1 − 1.01^−12) ÷ 0.01 = 11.2550775 and v = 1.01^−12 = 0.8874492:
 * - The most: 10,000 × a(12) + 20,000 × a(12) × v = 3,12,316.97, so ₹3,12,316.
 * - Tier 1 slid to ₹8,000 with tier 2 at ₹13,762: 8,000 × a(12) + 13,762 × a(12) × v = 2,27,499.74; month by month,
 *   interest to the rupee, 2,27,499 leaves ₹2 after the last instalment, so the loan is a few rupees under that.
 * - The least interest for ₹3,00,000: tier 2 (3,00,000 − 10,000 × a(12)) ÷ (a(12) × v) = 18,766.86, up to ₹18,767.
 */
const S: Facts = { ...blank(), rate: '12', tenure: '24', holiday: '0', every: '1', kind: 'tiered', tierSet: 'own',
  tiers: [{ count: '12', amount: '', surplus: '10,000' }, { count: '12', amount: '', surplus: '20,000' }] };
const ok = (f: Facts): Answer => { const a = answerOf(f); if ('needs' in a) throw new Error(`needs ${a.needs}`); expect(a.blocked).toEqual([]); return a; };
const emis = (a: Answer) => a.s.tiers!.map((t) => t.instalment);

describe('the loan left empty names what is wrong (UX-25.6, Rahul’s video of 07-12-2026)', () => {
  it('tiers that miss the instalments after the moratorium are told so, not asked the loan amount', () => {
    // 360 months with a 36-month holiday leaves 324 monthly instalments; the tiers typed 120 + 240 = 360.
    const f: Facts = { ...S, tenure: '360', holiday: '36', holidayInterest: 'paid', tiers: [{ count: '120', amount: '', surplus: '1,00,000' }, { count: '240', amount: '', surplus: '50,000' }] };
    const a = answerOf(f);
    expect('needs' in a && a.needs).toEqual(['tierCount']);
    // 120 + 204 = 324: the largest loan is worked.
    expect(ok({ ...f, tiers: [f.tiers[0], { ...f.tiers[1], count: '204' }] }).largest).toBeGreaterThan(0);
  });
  it('a surplus wanting keeps the loan’s words', () => {
    const a = answerOf({ ...S, tiers: [S.tiers[0], { ...S.tiers[1], surplus: '' }] });
    expect('needs' in a && a.needs).toContain('amount');
  });
});

describe('the tiers and the loan follow each other (UX-21.4, 21.5)', () => {
  it('the most the surplus repays, beside any loan', () => {
    expect(mostOf(S)!.amount).toBe(312316);
    expect(ok({ ...S, amount: '2,50,000' }).most).toBe(312316);
    // Whatever EMIs are set, the most is every tier at its whole surplus.
    expect(ok({ ...S, amount: '2,50,000', tiers: S.tiers.map((t, i) => (i === 0 ? { ...t, amount: '5,000' } : t)) }).most).toBe(312316);
  });
  it('a slider moves the loan: tier 1 at ₹8,000, tier 2 kept at its ₹13,762', () => {
    const f = { ...S, amount: '2,50,000', ...presetFacts({ ...S, amount: '2,50,000' }, 'leastInterest') } as Facts;
    expect(emis(ok(f))).toEqual([10000, 13762]);
    const g = { ...f, ...slideTier(f, 0, 8000, emis(ok(f))) } as Facts;
    const loan = parseAmount(g.amount) as number;
    expect(loan).toBeLessThanOrEqual(227499.74);
    expect(loan).toBeGreaterThan(227499.74 - 6);
    const a = ok(g);
    expect(emis(a)[0]).toBe(8000);
    expect(emis(a)[1]).toBeLessThanOrEqual(13762);
    expect(emis(a)[1]).toBeGreaterThan(13760);
    expect(g.aim).toBe('');
  });
  it('the last tier slid holds it, and the first is worked out', () => {
    const f = { ...S, amount: '2,50,000', ...presetFacts({ ...S, amount: '2,50,000' }, 'leastInterest') } as Facts;
    const g = { ...f, ...slideTier(f, 1, 15000, emis(ok(f))) } as Facts;
    expect(g.tiers.map((t) => t.amount)).toEqual(['', '15,000']);
    // 10,000 × a(12) + 15,000 × a(12) × v = 2,62,375.42: the first tier, worked out, comes to its ₹10,000 or a rupee under.
    expect(parseAmount(g.amount)).toBeLessThanOrEqual(262375.42);
    expect(parseAmount(g.amount)).toBeGreaterThan(262375.42 - 12);
    expect(emis(ok(g))).toEqual([expect.any(Number), 15000]);
    expect(emis(ok(g))[0]).toBeLessThanOrEqual(10000);
  });
  it('a loan amount typed works the tiers again: the preset kept, else shared by the surplus; empty, the largest loan', () => {
    const f = { ...S, amount: '2,50,000', ...presetFacts({ ...S, amount: '2,50,000' }, 'leastInterest') } as Facts;
    const g = { ...f, ...amountTyped(f, '3,00,000') } as Facts;
    expect(emis(ok(g))).toEqual([10000, 18767]);
    const shared = { ...f, aim: '', tiers: f.tiers.map((t, i) => ({ ...t, amount: i === 0 ? '9,000' : '' })) } as Facts;
    const h = { ...shared, ...amountTyped(shared, '3,00,000') } as Facts;
    expect(h.tiers.map((t) => t.amount)).toEqual(['', '']);
    // Shared by the surplus: each tier takes the same share of its own, 3,00,000 ÷ 3,12,316.97 = 96.06%.
    const [a, b] = emis(ok(h));
    expect(Math.abs(a / 10000 - b / 20000)).toBeLessThan(0.0002);
    const e = { ...f, ...amountTyped(f, '') } as Facts;
    expect(e.aim).toBe('largest');
    expect(ok(e).largest).toBe(312316);
    // EMIs set by hand stand: every tier but the last, as typed.
    const hand = { ...S, tierSet: 'every', amount: '2,50,000', tiers: S.tiers.map((t, i) => (i === 0 ? { ...t, amount: '9,000' } : t)) } as Facts;
    expect(amountTyped(hand, '3,00,000')).toEqual({ amount: '3,00,000' });
  });
});
