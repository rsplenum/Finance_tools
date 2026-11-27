/**
 * PAY1: what a paper costs (engine/price.ts from engine/data/price.json, Rahul's prices of 27-11-2026), held to sums
 * worked by hand, outside the model (CLAUDE.md 15), each a second way:
 *   DSCR statement: Rs. 199 + GST at 18%. 199 × 18 / 100 = 35.82, and 199 + 35.82 = 234.82; again, 199 × 1.18 = 234.82.
 *   Project report and CMA: Rs. 499 + GST at 18%. 499 × 18 / 100 = 89.82, and 499 + 89.82 = 588.82; again, 499 × 1.18 = 588.82.
 * Razorpay charges in paise: 23482 and 58882.
 */
import { describe, expect, it } from 'vitest';
import PRICE from '../engine/data/price.json';
import { isPaid, priceLine, priceOf, rupeesOf, sumLine } from '../engine/price';
import { locked, nameOf, paperKey, toolOf } from '../site/src/pay';

describe('the price of a paper (PAY1)', () => {
  it('works each paid paper to the hand-worked sum, in paise', () => {
    expect(priceOf('dscr')).toEqual({ tool: 'dscr', what: 'DSCR statement', price: 19900, pct: 18, gst: 3582, total: 23482 });
    expect(priceOf('report')).toEqual({ tool: 'report', what: 'Project report', price: 49900, pct: 18, gst: 8982, total: 58882 });
    expect(priceOf('cma')).toEqual({ tool: 'cma', what: 'CMA data, Forms I to VI', price: 49900, pct: 18, gst: 8982, total: 58882 });
  });
  it('says the price plus GST, never with GST in it, and the whole sum', () => {
    const d = priceOf('dscr')!, r = priceOf('report')!;
    expect(priceLine(d)).toBe('Rs. 199 + GST');
    expect(priceLine(r)).toBe('Rs. 499 + GST');
    expect(sumLine(d)).toBe('Rs. 199 + GST at 18%, Rs. 35.82 = Rs. 234.82');
    expect(sumLine(r)).toBe('Rs. 499 + GST at 18%, Rs. 89.82 = Rs. 588.82');
  });
  it('writes paise as rupees: whole rupees bare, else two places, Indian grouping', () => {
    expect([19900, 3582, 23482, 5, 123456700, 123456789].map(rupeesOf)).toEqual(['199', '35.82', '234.82', '0.05', '12,34,567', '12,34,567.89']);
  });
  it('prices no free tool, and nothing but a paper the file names', () => {
    for (const t of [...PRICE.free, 'constructor', 'toString', '', 'DSCR']) { expect(priceOf(t)).toBeUndefined(); expect(isPaid(t)).toBe(false); }
    for (const t of PRICE.free) expect(Object.keys(PRICE.papers)).not.toContain(t);
  });
  it('keeps the gate off until Rahul says go live (his answer of 27-11-2026)', () => {
    expect(PRICE.live).toBe(false);
    expect(locked('', 'DSCR statement - Ramesh Traders.pdf')).toBe(false);
  });
});

describe('a paper is its tool and the borrower named on it (PAY1)', () => {
  it("maps each Downloads' `pre` to its paid tool, and any other to none", () => {
    expect(['', 'rep', 'cma', 'est', 'pl', 'schedule', 'elig', 'toString'].map(toolOf)).toEqual(['dscr', 'report', 'cma', undefined, undefined, undefined, undefined, undefined]);
  });
  it("reads the borrower's name from each tool's file name, as its fileName() writes it", () => {
    expect(nameOf('DSCR statement - Ramesh Traders (provisional).pdf')).toBe('Ramesh Traders');
    expect(nameOf('Project report - Asha Packaging.xlsx')).toBe('Asha Packaging');
    expect(nameOf('CMA data - K Steel - Unit 2.docx')).toBe('K Steel - Unit 2');
    expect(nameOf('DSCR statement (provisional).pdf')).toBe('');
    expect(nameOf('Project report.pdf')).toBe('');
  });
  it('takes the same name in another case, spacing or stop as the same paper', () => {
    expect(paperKey('Ramesh  Traders.')).toBe(paperKey('ramesh traders'));
    expect(paperKey('Ramesh Traders')).not.toBe(paperKey('Ramesh Trader'));
    expect(paperKey('')).toBe('');
  });
  it("keeps a letter's marks, so names in an Indian script stay apart, and é typed either way is one paper (review of PAY1)", () => {
    expect(paperKey('राम ट्रेडर्स')).not.toBe(paperKey('रोम ट्रेडर्स'));
    expect(paperKey('राम  ट्रेडर्स.')).toBe(paperKey('राम ट्रेडर्स'));
    expect(paperKey('Rene\u0301e Traders')).toBe(paperKey('Renée Traders'));
    expect(paperKey('Renée Traders')).toBe('renée traders');
  });
});
