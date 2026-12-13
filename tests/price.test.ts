/**
 * PAY1: what a paper costs (engine/price.ts from engine/data/price.json, Rahul's prices of 27-11-2026), held to sums
 * worked by hand, outside the model (CLAUDE.md 15), each a second way:
 *   DSCR statement: Rs. 199 + GST at 18%. 199 × 18 / 100 = 35.82, and 199 + 35.82 = 234.82; again, 199 × 1.18 = 234.82.
 *   Project report and CMA: Rs. 499 + GST at 18%. 499 × 18 / 100 = 89.82, and 499 + 89.82 = 588.82; again, 499 × 1.18 = 588.82.
 * Razorpay charges in paise: 23482 and 58882.
 * GST1 (Rahul, 13-12-2026): no GST until the firm's GST registration is done, so the file's `gst.charged` is false and each
 * paper costs its price alone: the DSCR Rs. 199, 19900 paise; again, 199 × (100 + 0) = 19900. The sums with GST above are
 * held by pricing with GST charged, as they come back once the flag is turned on.
 */
import { describe, expect, it } from 'vitest';
import PRICE from '../engine/data/price.json';
import { GST_CHARGED, isPaid, levelsOf, opens, priceLine, priceOf, rupeesOf, sumLine } from '../engine/price';
import LEVELS from '../engine/data/report/rules/levels.json';
import { GST_SAID, INVOICE_SAID, PRICE_LIST, gstSaid, invoiceSaid, papersAt, priceList } from '../site/src/prices';
import { locked, nameOf, paperKey, toolOf } from '../site/src/pay';

// With GST charged, as once the registration is done (the file's rate, 18%).
const ON = { charged: true, pct: PRICE.gst.pct };

describe('no GST until the registration is done (GST1, Rahul, 13-12-2026)', () => {
  it('reads the dated flag off, with its source and date', () => {
    expect(PRICE.gst.charged).toBe(false);
    expect(GST_CHARGED).toBe(false);
    expect(PRICE.gst.chargedDate).toBe('2026-12-13');
    expect(PRICE.gst.chargedSource).toMatch(/Rahul, 13-12-2026/);
  });
  it('charges each paper its price alone, to the paisa, worked a second way', () => {
    expect(priceOf('dscr')).toEqual({ tool: 'dscr', what: 'DSCR statement', price: 19900, charged: false, pct: 0, gst: 0, total: 19900 });
    expect(priceOf('report', 'basic')).toEqual({ tool: 'report', what: 'Project report, Basic', level: 'basic', price: 29900, charged: false, pct: 0, gst: 0, total: 29900 });
    expect(priceOf('cma')!.total).toBe(49900);
    // Second route: rupees times 100, by hand: 199, 299, 399, 499 and 499 rupees.
    for (const [t, l, r] of [['dscr', undefined, 199], ['report', 'basic', 299], ['report', 'advanced', 399], ['report', 'professional', 499], ['cma', undefined, 499]] as const)
      expect(priceOf(t, l)!.total).toBe(r * 100);
  });
  it('says the price with no "+ GST" and no GST line anywhere', () => {
    expect(priceLine(priceOf('dscr')!)).toBe('Rs. 199');
    expect(sumLine(priceOf('dscr')!)).toBe('Rs. 199');
    expect(PRICE_LIST).toContain('the DSCR statement, Rs. 199');
    expect(PRICE_LIST).toContain('by its level: Basic, Rs. 299, Advanced, Rs. 399, Professional, Rs. 499');
    expect(PRICE_LIST).not.toMatch(/GST|in all/);
    expect(GST_SAID).toBe('Each price is all you pay: no GST is charged, as we are not registered for GST yet.');
    expect(INVOICE_SAID).not.toMatch(/GST invoice/);
  });
  it('brings "+ GST" back when the flag is turned on, and only the flag moves it', () => {
    expect(priceLine(priceOf('dscr', undefined, ON)!)).toBe('Rs. 199 + GST');
    expect(priceOf('dscr', undefined, { charged: false, pct: 18 })!.total).toBe(19900);
  });
});

describe('the price of a paper with GST charged (PAY1)', () => {
  it('works each paid paper to the hand-worked sum, in paise', () => {
    expect(priceOf('dscr', undefined, ON)).toEqual({ tool: 'dscr', what: 'DSCR statement', price: 19900, charged: true, pct: 18, gst: 3582, total: 23482 });
    // The report by level (Rahul, 28-11-2026: "It's 299,399,499"), each worked by hand: 18% of 299 is 53.82, so 352.82;
    // of 399, 71.82, so 470.82; of 499, 89.82, so 588.82. Checked a second way below: rupees times 1.18.
    expect(priceOf('report', 'basic', ON)).toEqual({ tool: 'report', what: 'Project report, Basic', level: 'basic', price: 29900, charged: true, pct: 18, gst: 5382, total: 35282 });
    expect(priceOf('report', 'advanced', ON)).toEqual({ tool: 'report', what: 'Project report, Advanced', level: 'advanced', price: 39900, charged: true, pct: 18, gst: 7182, total: 47082 });
    expect(priceOf('report', 'professional', ON)).toEqual({ tool: 'report', what: 'Project report, Professional', level: 'professional', price: 49900, charged: true, pct: 18, gst: 8982, total: 58882 });
    expect(priceOf('cma', undefined, ON)).toEqual({ tool: 'cma', what: 'CMA data, Forms I to VI', price: 49900, charged: true, pct: 18, gst: 8982, total: 58882 });
  });
  it('says the price plus GST, never with GST in it, and the whole sum', () => {
    const d = priceOf('dscr', undefined, ON)!, r = priceOf('report', 'professional', ON)!;
    expect(priceLine(d)).toBe('Rs. 199 + GST');
    expect(priceLine(r)).toBe('Rs. 499 + GST');
    expect(sumLine(d)).toBe('Rs. 199 + GST at 18%, Rs. 35.82 = Rs. 234.82');
    expect(sumLine(r)).toBe('Rs. 499 + GST at 18%, Rs. 89.82 = Rs. 588.82');
  });
  it("prices the report only at a level, the levels being the report's own, lowest first (PRICE2)", () => {
    expect(levelsOf('report')).toEqual(LEVELS.levels.map((l) => l.id));
    for (const l of LEVELS.levels) expect(priceOf('report', l.id, ON)!.what).toBe(`Project report, ${l.label}`);
    expect(priceOf('report')).toBeUndefined();
    for (const l of ['', 'Basic', 'polished', 'toString']) expect(priceOf('report', l)).toBeUndefined();
    expect(priceOf('dscr', 'basic')).toBeUndefined();
    expect(levelsOf('dscr')).toEqual([]);
    // Second route: the sum as rupees times 1.18, rounded to the paisa, against the engine's.
    for (const [l, r] of [['basic', 299], ['advanced', 399], ['professional', 499]] as const) expect(priceOf('report', l, ON)!.total).toBe(Math.round(r * 118));
    expect(sumLine(priceOf('report', 'basic', ON)!)).toBe('Rs. 299 + GST at 18%, Rs. 53.82 = Rs. 352.82');
    expect(sumLine(priceOf('report', 'advanced', ON)!)).toBe('Rs. 399 + GST at 18%, Rs. 71.82 = Rs. 470.82');
  });
  it('lists each price on the policy pages, the report by level, with its sum', () => {
    const list = priceList(papersAt(ON));
    expect(list).toContain('the project report, with the DSCR and a CMA summary inside it, by its level: Basic, Rs. 299 + GST (Rs. 352.82 in all), Advanced, Rs. 399 + GST (Rs. 470.82 in all), Professional, Rs. 499 + GST (Rs. 588.82 in all)');
    expect(list).toContain('the DSCR statement, Rs. 199 + GST (Rs. 234.82 in all)');
    expect(gstSaid(true)).toBe('Each price is shown before GST, which is added at 18%.');
    expect(invoiceSaid(true)).toBe('We email you a GST invoice for each payment.');
  });
  it('opens with a pass the level paid and those below it, never one above', () => {
    expect(opens('report', 'advanced', 'basic')).toBe(true);
    expect(opens('report', 'advanced', 'advanced')).toBe(true);
    expect(opens('report', 'advanced', 'professional')).toBe(false);
    expect(opens('report', undefined, 'basic')).toBe(false);
    expect(opens('cma', undefined, undefined)).toBe(true);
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
