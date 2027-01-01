/**
 * Lease rental discounting (D-POL-69, `engine/lrd.ts`). The worked case came with the credit notes Rahul sent on
 * 01-01-2027: rent ₹4,00,000 less 10% TDS, 90 months left, 6 received in advance, 10%, a ₹3.5 crore property at a 30%
 * margin, 10% margin on the rent, ₹1,80,000 of dues a year. Model-worked until Rahul confirms it.
 * By hand: net rent 3,60,000; 84 months; 1.0083333^84 = 2.0079202, so ₹1 a month is worth (1 − 1/2.0079202) ÷ 0.0083333
 * = 60.236667; rent 3,60,000 × 60.236667 = 2,16,85,200, less 10% = 1,95,16,680; value 3.5 crore less 30% = 2.45 crore;
 * cover (3,60,000 − 15,000) × 60.236667 = 2,07,81,650. The rent is lowest: EMI 90% of 3,60,000 = 3,24,000.
 */
import { describe, expect, it } from 'vitest';
import { LRD_FIELDS, LRD_MOST_MONTHS, lrdLoan, type LrdInput } from '../engine/lrd';
import { lrdAgain } from '../engine/lrd-check';

const CASE: LrdInput = { netRent: 360000, duesYear: 180000, leaseMonths: 90, advanceMonths: 6, rentMarginPct: 10, marketValue: 35000000, valueMarginPct: 30, ratePct: 10 };

describe('lease rental discounting', () => {
  it('the worked case: the rent decides, ₹1,95,16,680 at an EMI of ₹3,24,000', () => {
    const r = lrdLoan(CASE);
    expect([r.months, r.ends, Math.floor(r.loan!), Math.round(r.emi!), r.sets]).toEqual([84, 'lease', 19516680, 324000, 'rent']);
    expect([Math.round(r.byValue!), Math.round(r.byCover! / 10), Math.round(r.left!)]).toEqual([24500000, 2078165, 21000]);
  });
  it('the property decides when it is worth less', () => {
    const r = lrdLoan({ ...CASE, marketValue: 20000000, valueMarginPct: 40 });
    expect([r.sets, r.loan]).toEqual(['value', 12000000]);
  });
  it('the dues decide when they take more of the rent than its margin: the rent left pays the EMI to the rupee', () => {
    // ₹6,00,000 a year is ₹50,000 a month, over the 10% margin's ₹36,000, so the EMI falls to 3,60,000 − 50,000.
    const r = lrdLoan({ ...CASE, duesYear: 600000 });
    expect([r.sets, Math.round(r.emi!), Math.round(r.left!)]).toEqual(['cover', 310000, 0]);
    expect(r.loan! / lrdLoan({ ...CASE, duesYear: 0 }).loan!).toBeCloseTo(310000 / 324000, 9);
  });
  it('advance rent cuts the tenure and never the rent', () => {
    expect([0, 6, 12].map((advanceMonths) => lrdLoan({ ...CASE, advanceMonths }).months)).toEqual([90, 84, 78]);
    const all = lrdLoan({ ...CASE, advanceMonths: 90 });
    expect([all.months, all.loan, all.emi]).toEqual([0, 0, 0]);
  });
  it('the loan never outlasts the lease, the tenure asked or the longest such a loan runs', () => {
    expect(lrdLoan({ ...CASE, askedMonths: 60 })).toMatchObject({ months: 60, ends: 'asked' });
    expect(lrdLoan({ ...CASE, askedMonths: 300 })).toMatchObject({ months: 84, ends: 'lease' });
    expect(lrdLoan({ ...CASE, leaseMonths: 240 })).toMatchObject({ months: LRD_MOST_MONTHS, ends: 'most' });
  });
  it('a missing fact is asked for, never taken as nil, and no loan shows (rule 14)', () => {
    for (const k of LRD_FIELDS) {
      const r = lrdLoan({ ...CASE, [k]: undefined });
      expect([k, r.missing, r.loan, r.emi]).toEqual([k, [k], undefined, undefined]);
    }
    expect(lrdLoan({ marketValue: 35000000, valueMarginPct: 30 })).toMatchObject({ byValue: 24500000 });
    expect(lrdLoan({}).missing).toEqual(LRD_FIELDS);
  });
  it('a fact that cannot be right is named, never worked with', () => {
    for (const [k, v] of [['netRent', NaN], ['rentMarginPct', 120], ['valueMarginPct', -1], ['ratePct', Infinity], ['askedMonths', -5]] as [keyof LrdInput, number][]) {
      const r = lrdLoan({ ...CASE, [k]: v });
      expect([k, r.wrong, r.loan]).toEqual([k, [k], undefined]);
    }
  });
  it('no interest: the rent of the months added up', () => {
    expect(lrdLoan({ ...CASE, ratePct: 0, marketValue: 1e9 }).loan).toBeCloseTo(360000 * 84 * 0.9, 4);
  });
  it('the two computations agree over thousands of cases, and the EMI never passes the rent left after the dues', () => {
    let seed = 7;
    const next = (a: number, b: number) => { seed = (seed * 48271) % 2147483647; return a + (seed / 2147483647) * (b - a); };
    const sets = new Set<string>();
    for (let k = 0; k < 5000; k++) {
      const i: LrdInput = { netRent: next(0, 3e6), duesYear: next(0, 9e6), leaseMonths: Math.round(next(1, 200)), advanceMonths: Math.round(next(0, 24)), rentMarginPct: next(0, 40), marketValue: next(0, 3e8), valueMarginPct: next(0, 60), ratePct: next(0, 30) };
      const r = lrdLoan(i);
      expect(r.disagree, JSON.stringify(i)).toBeUndefined();
      expect(r.loan!).toBeLessThanOrEqual(Math.min(r.byRent!, r.byValue!, r.byCover!) + 1e-6);
      if (r.loan! > 0) { sets.add(r.sets!); expect(r.left!).toBeGreaterThan(-0.01); }
    }
    expect([...sets].sort()).toEqual(['cover', 'rent', 'value']);
  });
  it('the check is a check: a different case does not agree', () => {
    expect(Math.abs(lrdAgain({ ...CASE, rentMarginPct: 20 } as Required<LrdInput>, 84) - lrdLoan(CASE).loan!)).toBeGreaterThan(1e6);
  });
});
