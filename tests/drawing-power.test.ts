import { describe, expect, it } from 'vitest';
import { drawingPower, type Dp, type DpInput } from '../engine/drawing-power';

/*
 * CMA4: drawing power from the stock and debtor statement (engine/drawing-power.ts). Each figure worked by hand here and
 * again by a separate exact-fraction script (scratch, not kept), apart from the engine.
 *
 * 1. The public worked case: terra-insight.com, "What is drawing power in a cash credit account" (read 28-11-2026): a
 *    distributor with a limit of ₹20,00,000; "Paid stock ₹14,00,000", "Debtors under 90 days ₹9,00,000", "Total eligible
 *    ₹23,00,000", "Less 25 percent margin ₹5,75,000", "Drawing power ₹17,25,000"; "₹18,40,000 is drawn. ₹18,40,000 −
 *    ₹17,25,000 = ₹1,15,000 over drawing power"; a month before, ₹16,00,000 of stock: "(₹16,00,000 + ₹9,00,000) × 75 ÷ 100
 *    = ₹18,75,000". By hand, each part on its own: stock 14,00,000 − 25% (3,50,000) = 10,50,000; debtors 9,00,000 − 25%
 *    (2,25,000) = 6,75,000; together 17,25,000, below the limit; 2,75,000 of the limit unsupported.
 * 2. The public worked case: dealplexus.com, "Cash credit drawing power" (read 28-11-2026), "entirely illustrative": a
 *    sanction of Rs. 50 lakh; stock Rs. 40 lakh with unpaid creditors of Rs. 10 lakh taken off before the margin; "(Rs. 40
 *    lakh minus Rs. 10 lakh) multiplied by 75%, or Rs. 22.5 lakh"; receivables "Rs. 20 lakh multiplied by 70%, or Rs. 14
 *    lakh"; "Combined illustrative drawing power is Rs. 36.5 lakh"; "With Rs. 30 lakh already outstanding, simplified
 *    headroom is Rs. 6.5 lakh". By hand: margins 7.5 L and 6 L; 13.5 L of the limit unsupported.
 * 3. Fictional, the cap: stock 1,00,00,000, no creditors, debtors 50,00,000, both margins 25%: 75,00,000 + 37,50,000 =
 *    1,12,50,000 of drawing power against a limit of 80,00,000: 80,00,000 may be drawn, 32,50,000 beyond the limit; with
 *    70,00,000 drawn, 10,00,000 left.
 * 4. Fictional, creditors beyond the stock: stock 5,00,000, unpaid creditors 8,00,000, debtors 10,00,000, margins 25% and
 *    40%: the stock gives nothing; the debtors 10,00,000 − 4,00,000 = 6,00,000. The 3,00,000 beyond the stock, if a
 *    lender takes it off the debtors after their margin, is 3,00,000 × 60% = 1,80,000 off: 4,20,000.
 */
const L = 100000;
const dp = (i: DpInput) => drawingPower(i) as Dp;
const near = (a: number | undefined, b: number) => expect(a).toBeCloseTo(b, 2);

describe('drawing power, the public worked case (terra-insight.com)', () => {
  const base: DpInput = { stock: 14 * L, creditors: 0, debtors: 9 * L, stockMarginPct: 25, debtorMarginPct: 25, limit: 20 * L, drawn: 18.4 * L };
  const d = dp(base);
  it('takes 25% off each part: ₹17,25,000', () => {
    near(d.paidStock, 14 * L); near(d.stockMargin, 3.5 * L); near(d.fromStock, 10.5 * L);
    near(d.debtorMargin, 2.25 * L); near(d.fromDebtors, 6.75 * L); near(d.power, 17.25 * L); near(d.draw, 17.25 * L);
    near(d.idle, 2.75 * L); expect(d.spare).toBe(0);
  });
  it('finds ₹18,40,000 drawn ₹1,15,000 over it, within the limit', () => {
    near(d.over, 1.15 * L); expect(d.room).toBeUndefined();
  });
  it('was ₹18,75,000 with ₹16,00,000 of stock a month before', () => {
    near(dp({ ...base, stock: 16 * L }).power, 18.75 * L);
  });
});

describe('drawing power, the public worked case (dealplexus.com)', () => {
  const d = dp({ stock: 40 * L, creditors: 10 * L, debtors: 20 * L, stockMarginPct: 25, debtorMarginPct: 30, limit: 50 * L, drawn: 30 * L });
  it('takes the unpaid creditors off the stock before its margin: ₹36.5 lakh', () => {
    near(d.paidStock, 30 * L); near(d.stockMargin, 7.5 * L); near(d.fromStock, 22.5 * L);
    near(d.debtorMargin, 6 * L); near(d.fromDebtors, 14 * L); near(d.power, 36.5 * L); near(d.draw, 36.5 * L); near(d.idle, 13.5 * L);
  });
  it('leaves ₹6.5 lakh to draw with ₹30 lakh outstanding', () => {
    near(d.room, 6.5 * L); expect(d.over).toBeUndefined();
  });
});

describe('drawing power, the edges', () => {
  it('lends no more than the limit', () => {
    const d = dp({ stock: 100 * L, creditors: 0, debtors: 50 * L, stockMarginPct: 25, debtorMarginPct: 25, limit: 80 * L, drawn: 70 * L });
    near(d.power, 112.5 * L); near(d.draw, 80 * L); near(d.spare, 32.5 * L); expect(d.idle).toBe(0); near(d.room, 10 * L);
  });
  it('says nothing of the balance when it is not given', () => {
    const d = dp({ stock: 100 * L, creditors: 0, debtors: 50 * L, stockMarginPct: 25, debtorMarginPct: 25, limit: 80 * L });
    expect([d.room, d.over]).toEqual([undefined, undefined]);
  });
  it('gives nothing for stock its creditors more than fund, and says what the rest would cut', () => {
    const d = dp({ stock: 5 * L, creditors: 8 * L, debtors: 10 * L, stockMarginPct: 25, debtorMarginPct: 40, limit: 20 * L });
    expect([d.paidStock, d.fromStock]).toEqual([0, 0]); near(d.fromDebtors, 6 * L); near(d.power, 6 * L);
    near(d.beyond, 3 * L); near(d.beyondCut, 1.8 * L);
  });
  it('never cuts more than the debtors give', () => {
    const d = dp({ stock: 0, creditors: 50 * L, debtors: 10 * L, stockMarginPct: 25, debtorMarginPct: 40, limit: 20 * L });
    near(d.beyondCut, 6 * L);
  });
  it('refuses a margin over 100% or a figure below nothing', () => {
    expect(drawingPower({ stock: L, creditors: 0, debtors: L, stockMarginPct: 120, debtorMarginPct: 25, limit: L })).toHaveProperty('blocked');
    expect(drawingPower({ stock: -L, creditors: 0, debtors: L, stockMarginPct: 25, debtorMarginPct: 25, limit: L })).toHaveProperty('blocked');
  });
});
