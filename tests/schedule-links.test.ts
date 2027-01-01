import { describe, it, expect } from 'vitest';
import { scheduleMisfits, evenShares, SCHEDULE_LINKS } from '../engine/schedule-links';
import { needsOf, type Plan } from '../engine/schedule';

// Hand-worked (FLOW3, the schedule's linked fields): instalments = (tenure − holiday) ÷ months each; a tenure fits when that
// is a whole number. The nearest fitting tenures are the holiday plus a whole count of instalments, below and above.
const plan = (p: Partial<Plan>): Plan => ({ amount: 2500000, ratePct: 10.5, tenureMonths: 60, holidayMonths: 0, every: 1, kind: 'emi', ...p });
const one = (p: Partial<Plan>) => scheduleMisfits(plan(p));

describe('the tenure follows the moratorium and how often', () => {
  it('monthly never misfits', () => expect(one({ tenureMonths: 61, holidayMonths: 7 })).toEqual([]));
  it('moratorium 6, quarterly, 85 months: 79 months is 26 quarters and a month; 84 or 87 fit, 84 is nearer', () => {
    const [m] = one({ tenureMonths: 85, holidayMonths: 6, every: 3 });
    expect(m.field).toBe('tenure');
    expect(m.fits).toBe('a total tenure of 84 months or 87 months, including the moratorium');
    expect(m.take).toEqual({ tenure: 84 });
  });
  it('86 months: 87 is nearer (1 against 2)', () => expect(one({ tenureMonths: 86, holidayMonths: 6, every: 3 })[0].take).toEqual({ tenure: 87 }));
  it('yearly, 18 months: 12 and 24 tie at 6; the longer is taken', () => expect(one({ tenureMonths: 18, every: 12 })[0].take).toEqual({ tenure: 24 }));
  it('yearly, 6 months: only 12 fits', () => {
    const [m] = one({ tenureMonths: 6, every: 12 });
    expect(m.fits).toBe('a total tenure of 12 months');
    expect(m.take).toEqual({ tenure: 12 });
  });
  it('a tenure within the moratorium: no tap, what fits said', () => {
    const [m] = one({ tenureMonths: 6, holidayMonths: 6 });
    expect(m.take).toBeUndefined();
    expect(m.fits).toBe('more than 6 months, or a shorter moratorium');
  });
  it('the engine waits on the same plans (fit)', () => {
    expect(needsOf(plan({ tenureMonths: 85, holidayMonths: 6, holidayInterest: 'paid', every: 3 }))).toEqual(['fit']);
    expect(needsOf(plan({ tenureMonths: 84, holidayMonths: 6, holidayInterest: 'paid', every: 3 }))).toEqual([]);
  });
});

describe('the answers that follow the count of instalments', () => {
  it('shares typed for 2 years, the loan now 5: twenty a year', () => {
    const [m] = one({ kind: 'staggered', shares: [50, 50] });
    expect(m.field).toBe('shares');
    expect(m.take).toEqual({ shares: [20, 20, 20, 20, 20] });
  });
  it('three years share 33, 33 and 34; seven years 14 six times and 16', () => {
    expect(evenShares(3)).toEqual([33, 33, 34]);
    expect(evenShares(7)).toEqual([14, 14, 14, 14, 14, 14, 16]);
    for (const y of [1, 3, 7, 9]) expect(evenShares(y).reduce((a, x) => a + x, 0)).toBe(100);
  });
  it('shares left blank are a need, never a misfit', () => expect(one({ kind: 'staggered', shares: [] })).toEqual([]));
  it('tiers of 24 and 24 against 60: the last takes 36', () => expect(one({ kind: 'tiered', tiers: [{ count: 24 }, { count: 24 }] })[0].take).toEqual({ lastCount: 36 }));
  it('tiers of 50 and 20 against 60: the last takes 10', () => expect(one({ kind: 'tiered', tiers: [{ count: 50 }, { count: 20 }] })[0].take).toEqual({ lastCount: 10 }));
  it('tiers of 70 and 10 against 60: no last fits, so the tap is the tenure that holds them (UX-128)', () => {
    const [m] = one({ kind: 'tiered', tiers: [{ count: 70 }, { count: 10 }] });
    expect(m.take).toEqual({ tenure: 80 });
    expect(m.fits).toBe('tiers that add up to 60, or a tenure of 80 months');
  });
  it('one run of 30 against 60: it takes 60', () => expect(one({ kind: 'negotiated', runs: [{ count: 30 }] })[0].take).toEqual({ lastCount: 60 }));
  it('a lump sum with the last instalment, a rate change after it', () => {
    expect(one({ prepay: [{ at: 60, amount: 100000, then: 'sooner' }] })[0].fits).toBe('with instalment 1 to 59');
    expect(one({ rates: [{ at: 61, ratePct: 9 }] })[0].fits).toBe('from instalment 1 to 60');
    expect(one({ rates: [{ at: 60, ratePct: 9 }] })).toEqual([]);
  });
  it('a balloon of the whole loan', () => {
    const [m] = one({ kind: 'balloon', balloon: 2500000 });
    expect(m.fits).toBe('more than nil and less than ₹25,00,000');
    expect(one({ kind: 'balloon', balloon: 2499999 })).toEqual([]);
  });
  it('every link the map names is a field scheduleMisfits can raise', () => {
    const raised = new Set(['tenure', 'shares', 'tiers', 'runs', 'balloon', 'prepay', 'rates']);
    for (const list of Object.values(SCHEDULE_LINKS)) for (const f of list) expect(raised.has(f)).toBe(true);
  });
});
