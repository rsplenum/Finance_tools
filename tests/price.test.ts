/**
 * PAY1: what a paper costs (engine/price.ts from engine/data/price.json, Rahul's prices of 27-11-2026), held to sums
 * worked by hand, outside the model (CLAUDE.md 15), each a second way:
 *   DSCR statement: Rs. 199 + GST at 18%. 199 × 18 / 100 = 35.82, and 199 + 35.82 = 234.82; again, 199 × 1.18 = 234.82.
 *   Project report and CMA: Rs. 499 + GST at 18%. 499 × 18 / 100 = 89.82, and 499 + 89.82 = 588.82; again, 499 × 1.18 = 588.82.
 * Razorpay charges in paise: 23482 and 58882.
 */
import { describe, expect, it } from 'vitest';
import PRICE from '../engine/data/price.json';
import { isPaid, levelsOf, opens, priceLine, priceOf, rupeesOf, sumLine } from '../engine/price';
import LEVELS from '../engine/data/report/rules/levels.json';
import { PRICE_LIST } from '../site/src/prices';
import { locked, nameOf, paperKey, toolOf } from '../site/src/pay';

describe('the price of a paper (PAY1)', () => {
  it('works each paid paper to the hand-worked sum, in paise', () => {
    expect(priceOf('dscr')).toEqual({ tool: 'dscr', what: 'DSCR statement', price: 19900, pct: 18, gst: 3582, total: 23482 });
    // The report by level (Rahul, 28-11-2026: "It's 299,399,499"), each worked by hand: 18% of 299 is 53.82, so 352.82;
    // of 399, 71.82, so 470.82; of 499, 89.82, so 588.82. Checked a second way below: rupees times 1.18.
    expect(priceOf('report', 'basic')).toEqual({ tool: 'report', what: 'Project report, Basic', level: 'basic', price: 29900, pct: 18, gst: 5382, total: 35282 });
    expect(priceOf('report', 'advanced')).toEqual({ tool: 'report', what: 'Project report, Advanced', level: 'advanced', price: 39900, pct: 18, gst: 7182, total: 47082 });
    expect(priceOf('report', 'professional')).toEqual({ tool: 'report', what: 'Project report, Professional', level: 'professional', price: 49900, pct: 18, gst: 8982, total: 58882 });
    expect(priceOf('cma')).toEqual({ tool: 'cma', what: 'CMA data, Forms I to VI', price: 49900, pct: 18, gst: 8982, total: 58882 });
  });
  it('says the price plus GST, never with GST in it, and the whole sum', () => {
    const d = priceOf('dscr')!, r = priceOf('report', 'professional')!;
    expect(priceLine(d)).toBe('Rs. 199 + GST');
    expect(priceLine(r)).toBe('Rs. 499 + GST');
    expect(sumLine(d)).toBe('Rs. 199 + GST at 18%, Rs. 35.82 = Rs. 234.82');
    expect(sumLine(r)).toBe('Rs. 499 + GST at 18%, Rs. 89.82 = Rs. 588.82');
  });
  it("prices the report only at a level, the levels being the report's own, lowest first (PRICE2)", () => {
    expect(levelsOf('report')).toEqual(LEVELS.levels.map((l) => l.id));
    for (const l of LEVELS.levels) expect(priceOf('report', l.id)!.what).toBe(`Project report, ${l.label}`);
    expect(priceOf('report')).toBeUndefined();
    for (const l of ['', 'Basic', 'polished', 'toString']) expect(priceOf('report', l)).toBeUndefined();
    expect(priceOf('dscr', 'basic')).toBeUndefined();
    expect(levelsOf('dscr')).toEqual([]);
    // Second route: the sum as rupees times 1.18, rounded to the paisa, against the engine's.
    for (const [l, r] of [['basic', 299], ['advanced', 399], ['professional', 499]] as const) expect(priceOf('report', l)!.total).toBe(Math.round(r * 118));
    expect(sumLine(priceOf('report', 'basic')!)).toBe('Rs. 299 + GST at 18%, Rs. 53.82 = Rs. 352.82');
    expect(sumLine(priceOf('report', 'advanced')!)).toBe('Rs. 399 + GST at 18%, Rs. 71.82 = Rs. 470.82');
  });
  it('opens with a pass the level paid and those below it, never one above', () => {
    expect(opens('report', 'advanced', 'basic')).toBe(true);
    expect(opens('report', 'advanced', 'advanced')).toBe(true);
    expect(opens('report', 'advanced', 'professional')).toBe(false);
    expect(opens('report', undefined, 'basic')).toBe(false);
    expect(opens('cma', undefined, undefined)).toBe(true);
  });
  it('lists each price on the policy pages, the report by level', () => {
    expect(PRICE_LIST).toContain('the project report, with the DSCR and a CMA summary inside it, by its level: Basic, Rs. 299 + GST (Rs. 352.82 in all), Advanced, Rs. 399 + GST (Rs. 470.82 in all), Professional, Rs. 499 + GST (Rs. 588.82 in all)');
    expect(PRICE_LIST).toContain('the DSCR statement, Rs. 199 + GST (Rs. 234.82 in all)');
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
