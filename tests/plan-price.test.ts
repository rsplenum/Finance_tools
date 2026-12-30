/**
 * SUBS8: what a yearly plan costs (engine/price.ts planPriceOf, from engine/data/price.json `plans`; Rahul's prices of
 * 30-11-2026, D-BIZ-39), and what moving up a report level costs (upPriceOf, D-BIZ-45). Held to sums worked by hand,
 * outside the model (CLAUDE.md 15), each a second way:
 *   Monthly (SUBS11, D-BIZ-58): Rs. 999 for 30 days. No GST now: 999 × 100 = 99,900 paise.
 *     With GST at 18%: 18% of 1,000 is 180, less 18% of 1 (0.18) is 179.82; 999 + 179.82 = 1,178.82; again,
 *     999 × 1.18 = 1,178.82.
 *   Pro: Rs. 4,999 a year. No GST now (GST1): 4,999 × 100 = 4,99,900 paise.
 *     With GST at 18%: 4,999 × 18 / 100 = 899.82, and 4,999 + 899.82 = 5,898.82; again, 4,999 × 1.18 = 5,898.82.
 *   Enterprise: Rs. 17,999 a year. No GST: 17,99,900 paise.
 *     With GST at 18%: 18% of 18,000 is 3,240, less 18% of 1 (0.18) is 3,239.82; 17,999 + 3,239.82 = 21,238.82;
 *     again, 17,999 × 1.18 = 21,238.82.
 *   The report, Basic to Advanced: Rs. 399 − Rs. 299 = Rs. 100 (10,000 paise); with GST, 470.82 − 352.82 = 118.00,
 *     again 100 × 1.18 = 118. Basic to Professional: Rs. 200, with GST 588.82 − 352.82 = 236.00, again 200 × 1.18 = 236.
 */
import { describe, expect, it } from 'vitest';
import PRICE from '../engine/data/price.json';
import { PLAN_IDS, isPlan, periodOf, planPriceOf, priceLine, sumLine, upPriceOf } from '../engine/price';

const ON = { charged: true, pct: PRICE.gst.pct };

describe('a plan (SUBS8, D-BIZ-39; SUBS11, D-BIZ-58)', () => {
  it("reads Rahul's three plans, each with its source, cheapest first", () => {
    expect(PLAN_IDS).toEqual(['month', 'pro', 'enterprise']);
    expect(PRICE.plans.month).toMatchObject({ rupees: 999, people: 1, days: 30, reads: 30, readsBy: 'pass', remind: 7 });
    expect(PRICE.plans.month.source).toMatch(/Rahul, 14-12-2026 \(D-BIZ-58/);
    expect(PRICE.plans.pro).toMatchObject({ rupees: 4999, people: 1, days: 365, reads: 30 });
    expect(PRICE.plans.enterprise).toMatchObject({ rupees: 17999, people: 3, days: 365, reads: 30 });
    for (const p of ['pro', 'enterprise'] as const) expect(PRICE.plans[p].source).toMatch(/Rahul, 30-11-2026 \(D-BIZ-39/);
  });
  it('charges the price alone while no GST is charged, to the paisa', () => {
    expect(planPriceOf('pro')).toEqual({ plan: 'pro', what: 'Pro', for: 'One person', people: 1, days: 365, reads: 30, monthReads: 30, readsBy: 'month', remind: 30, price: 499900, charged: false, pct: 0, gst: 0, total: 499900 });
    expect(planPriceOf('enterprise')!.total).toBe(1799900);
    expect(planPriceOf('month')).toMatchObject({ what: 'Monthly', days: 30, monthReads: 30, readsBy: 'pass', price: 99900, total: 99900 });
    expect(planPriceOf('month')!.total).toBe(999 * 100);
    expect(priceLine(planPriceOf('month')!)).toBe('₹999');
    expect([periodOf(planPriceOf('month')!), periodOf(planPriceOf('pro')!), periodOf({ days: 45 })]).toEqual(['for 30 days', 'per year', 'for 45 days']);
    // Enterprise's reads are pooled: 30 a person for 3 people is 90 a month (by hand, 3 × 30).
    expect(planPriceOf('enterprise')!.monthReads).toBe(90);
    // Second route: rupees times 100, by hand.
    expect(planPriceOf('pro')!.total).toBe(4999 * 100);
    expect(priceLine(planPriceOf('pro')!)).toBe('₹4,999');
    expect(sumLine(planPriceOf('enterprise')!)).toBe('₹17,999');
  });
  it('adds GST at 18% once it is charged, worked by hand', () => {
    expect(planPriceOf('pro', ON)).toMatchObject({ price: 499900, charged: true, pct: 18, gst: 89982, total: 589882 });
    expect(planPriceOf('enterprise', ON)).toMatchObject({ price: 1799900, gst: 323982, total: 2123882 });
    expect(planPriceOf('month', ON)).toMatchObject({ price: 99900, gst: 17982, total: 117882 });
    expect(sumLine(planPriceOf('month', ON)!)).toBe('₹999 + GST at 18%, ₹179.82 = ₹1,178.82');
    expect(sumLine(planPriceOf('pro', ON)!)).toBe('₹4,999 + GST at 18%, ₹899.82 = ₹5,898.82');
    expect(sumLine(planPriceOf('enterprise', ON)!)).toBe('₹17,999 + GST at 18%, ₹3,239.82 = ₹21,238.82');
    expect(priceLine(planPriceOf('pro', ON)!)).toBe('₹4,999 + GST');
  });
  it('prices nothing the file does not name', () => {
    for (const p of ['', 'Pro', 'firm', 'monthly', 'Monthly', 'toString', 'constructor', undefined, 5]) {
      expect(isPlan(p)).toBe(false);
      expect(planPriceOf(p as string)).toBeUndefined();
    }
  });
});

describe('moving up a report level costs the difference (D-BIZ-45)', () => {
  it('charges the higher level less the lower, worked two ways', () => {
    expect(upPriceOf('report', 'basic', 'advanced')).toMatchObject({ tool: 'report', level: 'advanced', what: 'Project report, Advanced', price: 10000, total: 10000 });
    expect(upPriceOf('report', 'basic', 'professional')!.total).toBe(20000);
    expect(upPriceOf('report', 'advanced', 'professional')!.total).toBe(10000);
    expect(upPriceOf('report', 'basic', 'advanced', ON)).toMatchObject({ price: 10000, gst: 1800, total: 11800 });
    expect(upPriceOf('report', 'basic', 'professional', ON)).toMatchObject({ price: 20000, gst: 3600, total: 23600 });
    expect(sumLine(upPriceOf('report', 'advanced', 'professional', ON)!)).toBe('₹100 + GST at 18%, ₹18 = ₹118');
  });
  it('never moves down, sideways, or for a paper with one price', () => {
    expect(upPriceOf('report', 'advanced', 'basic')).toBeUndefined();
    expect(upPriceOf('report', 'basic', 'basic')).toBeUndefined();
    expect(upPriceOf('report', 'gold', 'professional')).toBeUndefined();
    expect(upPriceOf('dscr', '', 'basic')).toBeUndefined();
    expect(upPriceOf('cma', 'basic', 'advanced')).toBeUndefined();
  });
});
