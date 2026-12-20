/**
 * /cma/cc-limit/ (row B1-2): every figure the guide quotes, worked again by hand apart from the engine (rule 15).
 * Case K's projection year (site/src/cma/example.ts, summed by hand in tests/cma.test.ts): sales 5,20,00,000; current
 * assets stock 60 L + debtors 58 L + cash 52.8 L + other 10 L = 1,80,80,000; current liabilities other than bank borrowing
 * creditors 42 L + other 12 L + term loan due in 12 months 8 L = 62,00,000; net working capital 23,80,000.
 * Turnover method (Nayak): need 25% × 5.2 Cr = 1,30,00,000; margin 5% = 26,00,000; limit 1.3 Cr − max(26 L, 23.8 L) = 1,04,00,000;
 * short 26 L − 23.8 L = 2,20,000.
 * Second method (Tandon): gap 1,80,80,000 − 62,00,000 = 1,18,80,000; margin 25% of current assets = 45,20,000;
 * limit 1.188 Cr − max(45.2 L, 23.8 L) = 73,60,000, the same as 75% of current assets less the other liabilities
 * (1,35,60,000 − 62,00,000); short 45.2 L − 23.8 L = 21,40,000.
 */
import { describe, expect, it } from 'vitest';
import { ccLimit, CC_RULES } from '../engine/guide-schemes';
import REPORT from '../engine/data/report.json';
import { ccCase, ccLimitGuide, ccRow, CC_SIZES } from '../site/src/guide/cc-limit';
import { carriedOf, cmaHref } from '../site/src/cma/carry';
import { ruleBenchProblems } from '../site/src/guide/report-guides';
import { catalog } from '../site/src/seo/catalog';

/** The two methods by hand, the second by its other route (75% of current assets less the other liabilities). */
const hand = (sales: number, nwc: number, ca: number, ocl: number) => {
  const need = sales / 4, margin = sales / 20;
  const tLimit = Math.max(0, need - Math.max(margin, nwc)), tShort = Math.max(0, margin - nwc);
  const sLimit = Math.max(0, Math.min(0.75 * ca - ocl, ca - ocl - nwc)), sShort = Math.max(0, ca / 4 - nwc);
  return { need, tLimit, tShort, gap: ca - ocl, sLimit, sShort, above: need > 50000000 };
};

describe('case K by hand', () => {
  const c = ccCase();
  it('reads the projection year the CMA works', () => {
    expect([c.sales, c.currentAssets, c.otherCl, c.nwc, c.bankWc, c.held]).toEqual([52000000, 18080000, 6200000, 2380000, 9500000, 7000000]);
    expect(6000000 + 5800000 + 5280000 + 1000000).toBe(c.currentAssets);
    expect(4200000 + 1200000 + 800000).toBe(c.otherCl);
  });
  it('gives the limits both ways, as worked above', () => {
    const l = ccLimit(c.sales, c.nwc, c.currentAssets, c.otherCl)!, h = hand(c.sales, c.nwc, c.currentAssets, c.otherCl);
    expect([l.turnover.need, l.turnover.limit, l.turnover.short]).toEqual([13000000, 10400000, 220000]);
    expect([l.second.gap, l.second.margin, l.second.limit, l.second.short]).toEqual([11880000, 4520000, 7360000, 2140000]);
    expect([h.need, h.tLimit, h.tShort, h.gap, h.sLimit, h.sShort]).toEqual([13000000, 10400000, 220000, 11880000, 7360000, 2140000]);
    expect(l.aboveLine).toBe(false);
  });
});

describe('the table, each row by hand', () => {
  const c = ccCase();
  it('scales case K and works each size apart', () => {
    for (const k of CC_SIZES) {
      const { set, l } = ccRow(c, k), h = hand(set.sales, set.nwc, set.ca, set.ocl);
      expect(set.nwc).toBe(2380000);
      expect(l.aboveLine).toBe(h.above);
      expect(l.second.limit).toBeCloseTo(h.sLimit, 6);
      expect(l.second.short).toBeCloseTo(h.sShort, 6);
      if (!h.above) { expect(l.turnover.limit).toBeCloseTo(h.tLimit, 6); expect(l.turnover.short).toBeCloseTo(h.tShort, 6); }
    }
  });
  it('quotes the quarter size and the line', () => {
    // A quarter: sales 1.3 Cr, need 32.5 L, margin 6.5 L, so 32.5 L − 23.8 L = 8,70,000; CA 45.2 L, OCL 15.5 L, 75% × 45.2 L − 15.5 L = 18.4 L,
    // gap less NWC 29.7 L − 23.8 L = 5,90,000. Four times: need 5.2 Cr, above the ₹5 Cr line.
    expect(ccRow(c, 0.25).l.turnover.limit).toBe(870000);
    expect(ccRow(c, 0.25).l.second.limit).toBe(590000);
    expect(ccRow(c, 4).l.aboveLine).toBe(true);
    const rows = ccLimitGuide().bench!.table.rows;
    expect(rows).toHaveLength(5);
    expect(rows[4].cells[1]).toBe('Not used');
    expect(rows[0].cells.slice(1, 4)).toEqual(['₹8,70,000', 'Nil', '₹5,90,000']);
  });
});

describe('the page', () => {
  const g = ccLimitGuide();
  it('passes the bench contract and opens on case K', () => {
    expect(ruleBenchProblems(g.bench!)).toEqual([]);
    expect(g.bench!.on).toBe('52000000');
    expect(g.bench!.table.rows.some((r) => r.snap?.key === g.bench!.on)).toBe(true);
  });
  it('quotes the engine’s figures in the lead, within 40 to 60 words', () => {
    for (const s of ['₹5,20,00,000', '₹1,30,00,000', '₹1,04,00,000', '₹73,60,000', '₹2,20,000']) expect(g.lead).toContain(s);
    const words = g.lead.split(/\s+/).filter(Boolean).length;
    expect(words).toBeGreaterThanOrEqual(40);
    expect(words).toBeLessThanOrEqual(60);
  });
  it('is live, not planned', () => {
    const e = catalog().filter((p) => p.path === '/cma/cc-limit/');
    expect(e.map((p) => [p.status, p.archetype])).toEqual([['live', 'rule']]);
  });
});

describe('the rules and the carry', () => {
  it('holds the second method’s margin to the project report’s share', () => {
    expect(100 - CC_RULES.second.marginPct).toBe(REPORT.workingCapital.mpbfSharePct);
    expect([CC_RULES.turnover.needPct, CC_RULES.turnover.marginPct, CC_RULES.turnover.maxLimit]).toEqual([25, 5, 50000000]);
  });
  it('refuses what is not a case', () => {
    expect(ccLimit(0, 100, 1000, 0)).toBeUndefined();
    expect(ccLimit(1000, 2000, 1000, 0)).toBeUndefined();
    expect(ccLimit(1000, 100, 1000, -1)).toBeUndefined();
  });
  it('carries case K or the sales into /cma/', () => {
    expect(cmaHref()).toBe('/cma/?example=k');
    expect(cmaHref(80000000.4)).toBe('/cma/?sales=80000000');
    expect(carriedOf('?example=k')).toEqual({ example: 'k' });
    expect(carriedOf('?sales=80000000')).toEqual({ sales: '8,00,00,000' });
    for (const s of ['?sales=0', '?sales=-5', '?sales=8e7', '?sales=abc', '']) expect(carriedOf(s)).toEqual({});
  });
});
