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
import { ruleBenchProblems, guidesUnder } from '../site/src/guide/report-guides';
import { owns, turnoverWalk } from '../site/src/guide/walk';
import { turnoverLimit, secondLimit } from '../engine/cma';
import { catalog } from '../site/src/seo/catalog';

/** The two methods by hand, the second by its other route (75% of current assets less the other liabilities). */
const hand = (sales: number, nwc: number, ca: number, ocl: number) => {
  const need = sales / 4, margin = sales / 20;
  const tLimit = Math.max(0, need - Math.max(margin, nwc)), tShort = Math.max(0, margin - nwc);
  const sLimit = Math.max(0, Math.min(0.75 * ca - ocl, ca - ocl - nwc)), sShort = Math.max(0, ca / 4 - nwc);
  return { need, tLimit, tShort, gap: ca - ocl, sLimit, sShort, above: tLimit > 50000000 };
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
  it('quotes the quarter size and the ceiling', () => {
    // A quarter: sales 1.3 Cr, need 32.5 L, margin 6.5 L, so 32.5 L − 23.8 L = 8,70,000; CA 45.2 L, OCL 15.5 L, 75% × 45.2 L − 15.5 L = 18.4 L,
    // gap less NWC 29.7 L − 23.8 L = 5,90,000. Five times: sales 26 Cr, need 6.5 Cr, limit 6.5 − 1.3 = 5.2 Cr, above
    // the ₹5 Cr ceiling; four times gives 4.16 Cr, within it though its need is 5.2 Cr (D-POL-95).
    expect(ccRow(c, 0.25).l.turnover.limit).toBe(870000);
    expect(ccRow(c, 0.25).l.second.limit).toBe(590000);
    expect([ccRow(c, 5).l.turnover.limit, ccRow(c, 5).l.aboveLine]).toEqual([52000000, true]);
    expect([ccRow(c, 4).l.turnover.limit, ccRow(c, 4).l.aboveLine]).toEqual([41600000, false]);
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
  it('opens on the rule and not on case K, in 45 to 80 words, and works case K in its steps', () => {
    for (const s of ['25% of a year’s sales', '20%', '25% of current assets']) expect(g.lead).toContain(s);
    expect(g.lead).not.toMatch(/₹/);
    // The 5% margin short is drawn in the workbench and said under the turnover method, where it is worked.
    const walk = g.blocks[0].steps!, last = walk.at(-1)!.eq!;
    expect([last.name, last.terms.join(' '), last.result]).toEqual(['Margin short', 'margin ₹26,00,000 net working capital ₹23,80,000', '₹2,20,000']);
    const words = g.lead.split(/\s+/).filter(Boolean).length;
    expect(words).toBeGreaterThanOrEqual(45);
    expect(words).toBeLessThanOrEqual(80);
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

// RBI's own worked case and rules, read 20-12-2026 in the Master Circular on Management of Advances of 4 August 2004
// (docs/inbox/rbi-mc-management-of-advances-2004-08-04.pdf; Rahul's review UX-65): para 2.5, "annual turnover of a
// borrower is projected at Rs. 60.00 lakh, the working capital requirement will be computed at Rs. 15.00 lakh (i.e. 25%)
// of which Rs. 12 lakh (i.e. 20%) may be provided by the banking system, while Rs. 3.00 lakh (i.e. 5 %) should be
// borrower's contribution towards margin money"; Annexure I (iv), net working capital above 5% of turnover is deducted.
describe('every step of the way (UX-66)', () => {
  const g = guidesUnder('cma').find((x) => x.slug === 'cc-limit')!;
  const [tw, sw] = [g.blocks[0].steps!, g.blocks[1].steps!];
  it('walks the turnover method in eight steps and the second in six, each a short sentence', () => {
    expect([tw.length, sw.length]).toEqual([8, 6]);
    for (const st of [...tw, ...sw]) expect(st.say.split(/\s+/).length).toBeLessThanOrEqual(45);
  });
  it('adds up each step by hand: the quarter, the margin, the net working capital, the limit', () => {
    const eq = (n: string) => tw.find((x) => x.eq?.name === n)!.eq!.result;
    // 5,20,00,000 ÷ 4 = 1,30,00,000; × 5% = 26,00,000; 1,80,80,000 − 62,00,000 − 95,00,000 = 23,80,000; 1,30,00,000 − 26,00,000 = 1,04,00,000
    expect([eq('Working capital needed'), eq('Margin'), eq('Net working capital'), eq('Limit')]).toEqual(['₹1,30,00,000', '₹26,00,000', '₹23,80,000', '₹1,04,00,000']);
    expect(tw[1].say).toContain('three months');
    expect(tw[2].say).toContain('a quarter of the year’s sales');
  });
});

describe('RBI’s own case', () => {
  it('para 2.5: ₹60 lakh of turnover needs ₹15 lakh, the bank ₹12 lakh, the borrower ₹3 lakh', () => {
    const t = turnoverLimit(6_000_000, 0);
    expect(t.need).toBe(1_500_000);
    expect(t.limit).toBe(1_200_000);
    expect(t.margin).toBe(300_000);
    expect(t.short).toBe(300_000);
  });
  it('Annexure I (iv): own working capital of ₹4 lakh, above the 5%, is deducted instead: ₹15 lakh − ₹4 lakh = ₹11 lakh', () => {
    expect(turnoverLimit(6_000_000, 400_000).limit).toBe(1_100_000);
  });
  it('para 3.1.2: a current ratio of 1.33 is the owner funding 25% of the current assets (1 ÷ (1 − 0.25))', () => {
    expect(1 / (1 - CC_RULES.second.marginPct / 100)).toBeCloseTo(1.33, 2);
  });
  it('both rules read and cited, never left marked unchecked', () => {
    for (const r of [CC_RULES.turnover, CC_RULES.second]) {
      expect(r.sure).toBe('verified');
      expect(r.source).toMatch(/Master Circular on Management of Advances/);
    }
    for (const g of guidesUnder('cma')) {
      const words = [g.lead, g.who.line, g.source, ...g.notes].join(' ');
      expect(words, g.slug).not.toMatch(/illustrative|example case|\bsample\b|a part the owner/i);
    }
    const g = ccLimitGuide();
    expect(g.cite?.href).toBe('https://rbi.org.in/Scripts/BS_CircularIndexDisplay.aspx?Id=2430');
    expect(g.lead).toMatch(/25% of a year’s sales: the owner brings 5%, the bank lends 20%/);
  });
});

describe('the edges (UX-66 checks)', () => {
  it('when net working capital is above the margin, the bank deducts it, and no shortfall is drawn', () => {
    // Sales 1,00,00,000: need 25,00,000, margin 5,00,000; net working capital 8,00,000 > 5,00,000, so 25,00,000 − 8,00,000 = 17,00,000.
    const t = turnoverLimit(10_000_000, 800_000);
    expect([t.need, t.margin, t.limit, t.short]).toEqual([2_500_000, 500_000, 1_700_000, 0]);
    const w = turnoverWalk({ round: 'A round.', name: 'Asha Traders', sales: 10_000_000, need: t.need, margin: t.margin, nwc: 800_000, limit: t.limit, short: t.short });
    const limit = w.find((x) => x.eq?.name === 'Limit')!;
    expect(limit.eq!.terms).toEqual(['need ₹25,00,000', 'net working capital ₹8,00,000']);
    expect(limit.eq!.result).toBe('₹17,00,000');
    expect(w.some((x) => x.eq?.name === 'Margin short')).toBe(false);
    // The second method: current assets 1,00,00,000, other current liabilities 20,00,000, net working capital 30,00,000 > 25%,
    // so the gap 80,00,000 less 30,00,000 = 50,00,000, never less than the owner already brings.
    const s = secondLimit(10_000_000, 2_000_000, 3_000_000);
    expect([s.gap, s.margin, s.limit, s.short]).toEqual([8_000_000, 2_500_000, 5_000_000, 0]);
  });
  it('the steps on /cma/cc-limit/ speak of "a business", never the firm, and quote as they stand (UX-67)', () => {
    const steps = ccLimitGuide().blocks.flatMap((b) => b.steps ?? []);
    expect(steps.length).toBe(14);
    for (const st of steps) expect(st.say).not.toMatch(/Kiran|steel|furniture/i);
    // The explanations around the steps too: the name stays in the business card, the facts and the Form table only (D-UX-453).
    const g = ccLimitGuide();
    const prose = [g.lead, g.source, g.own?.text ?? '', g.bench?.text ?? '', ...g.blocks.flatMap((b) => b.text ?? [])].join(' ');
    expect(prose).not.toMatch(/Kiran/);
    expect(g.who.name).toBe('a steel furniture manufacturer');
    expect(steps[0].say).toBe('A business buys stock, makes or prepares what it sells, delivers it and waits for buyers to pay. Only then does the money come back, to buy stock again.');
    expect(steps[6].say).toBe('The business has ₹23,80,000, which falls ₹2,20,000 short of the ₹26,00,000 margin. The bank still takes the whole margin off the need and lends the rest. This is the limit.');
    expect(steps[11].say).toMatch(/^Banks ask the owner/);
    // The generic walk over a surplus: 25,00,000 − 8,00,000 = 17,00,000, the net working capital taken off, no short step.
    const t = turnoverLimit(10_000_000, 800_000);
    const w = turnoverWalk({ sales: 10_000_000, need: t.need, margin: t.margin, nwc: 800_000, limit: t.limit, short: t.short });
    expect(w.find((x) => x.eq?.name === 'Limit')!.eq!.terms).toEqual(['need ₹25,00,000', 'net working capital ₹8,00,000']);
    expect(w.some((x) => x.eq?.name === 'Margin short')).toBe(false);
    expect(w.length).toBe(7);
  });
  it('a name ending in s takes a bare apostrophe', () => {
    expect([owns('Asha Traders'), owns('Kiran Steel Furniture')]).toEqual(['Asha Traders’', 'Kiran Steel Furniture’s']);
  });
});
