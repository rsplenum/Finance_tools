import { describe, expect, it } from 'vitest';
import { cashCycle, cycleGrowth, daysOf, drawingPower, SECTORS } from '../engine/cash-cycle';
import { wcCycleGuide, cycleRows, tiedWords, CYCLE_CASE } from '../site/src/guide/wc-cycle';
import { ruleBenchProblems } from '../site/src/guide/report-guides';
import { carriedOf } from '../site/src/projections/carry';
import { termOf, spoken } from '../site/src/guide/Eq';

/**
 * Row 6a (/cma/working-capital/). The public worked example: Corporate Finance Institute, "Cash Conversion Cycle"
 * (https://corporatefinanceinstitute.com/resources/accounting/cash-conversion-cycle/, published 11-09-2019, read 20-12-2026):
 * "Company A reported a $1,000 beginning inventory and $3,000 ending inventory ... with $40,000 cost of goods sold",
 * "$4,000 in beginning accounts receivable and $6,000 in ending accounts receivable ... along with credit sales of $120,000",
 * "$1,000 in beginning accounts payable and $2,000 in ending accounts payable ... along with $40,000 in cost of goods sold",
 * and "CCC = 18.25 + 15.20 – 13.69 = 19.76". By hand, on averages and 365 days: inventory 2,000 ÷ 40,000 × 365 = 18.25;
 * receivables 5,000 ÷ 1,20,000 × 365 = 15.2083 (CFI prints 15.20, cut, not rounded); payables 1,500 ÷ 40,000 × 365 =
 * 13.6875 (13.69). The exact cycle is 19.7708; CFI's 19.76 adds its two-decimal parts. The page counts payables on cost of
 * goods sold, as the workbench does.
 */
describe('the cash cycle against the public worked example (CFI)', () => {
  const books = { sales: 120000, cost: 40000, stock: (1000 + 3000) / 2, debtors: (4000 + 6000) / 2, creditors: (1000 + 2000) / 2 };
  it('works the days from the balances as CFI does', () => {
    const d = daysOf(books)!;
    expect(d.stockDays).toBeCloseTo(18.25, 10);
    expect(d.debtorDays).toBeCloseTo(15.2083, 4);
    expect(d.creditorDays).toBeCloseTo(13.6875, 10);
    expect(d.days).toBeCloseTo(19.7708, 4);
    expect(Math.floor(d.debtorDays * 100) / 100).toBe(15.2);
    expect(Math.round(d.stockDays * 100) / 100 + Math.floor(d.debtorDays * 100) / 100 - Math.round(d.creditorDays * 100) / 100).toBeCloseTo(19.76, 10);
  });
  it('turns those days back into the same balances, the other way round', () => {
    const d = daysOf(books)!, c = cashCycle({ sales: 120000, costPct: 100 / 3, stockDays: d.stockDays, debtorDays: d.debtorDays, creditorDays: d.creditorDays })!;
    expect([c.stock, c.debtors, c.creditors, c.tied]).toEqual([2000, 5000, 1500, 5500]);
    expect(c.days).toBeCloseTo(19.7708, 4);
  });
  it('takes purchases as the creditors’ base when given (the textbook’s, Wikipedia’s formula)', () => {
    expect(daysOf({ ...books, purchases: 42000 })!.creditorDays).toBeCloseTo((1500 / 42000) * 365, 10);
  });
});

/**
 * The guide's distributor (engine/data/working-capital.json, an illustrative baseline): sales ₹2,40,00,000, cost of sales
 * 80% (₹1,92,00,000), stock 60 days, debtors 45, creditors 30. By hand:
 *   stock     1,92,00,000 × 60 ÷ 365 = 31,56,164.38 → 31,56,164
 *   debtors   2,40,00,000 × 45 ÷ 365 = 29,58,904.11 → 29,58,904
 *   creditors 1,92,00,000 × 30 ÷ 365 = 15,78,082.19 → 15,78,082
 *   tied up   31,56,164 + 29,58,904 − 15,78,082 = 45,36,986; again 52,603.0137 × 30 + 65,753.4247 × 45 = 45,36,986.30
 * At 20% more sales (₹2,88,00,000; cost ₹2,30,40,000): 37,87,397 + 35,50,685 − 18,93,699 = 54,44,383; extra 9,07,397,
 * again 45,36,986 × 20% = 9,07,397.2.
 * Drawing power with ₹2,00,000 of debtors past 90 days, margins 25% and 40%: paid stock 31,56,164 − 15,78,082 = 15,78,082;
 * × 75% = 11,83,561.50; eligible debtors 29,58,904 − 2,00,000 = 27,58,904; × 60% = 16,55,342.40; drawing power
 * 28,38,903.90, below the ₹35,00,000 limit, so it sets what the business can draw. Again: 15,78,082 − 3,94,520.50 +
 * 27,58,904 − 11,03,561.60 = 28,38,903.90. Model-worked, no public drawing-power example found (row 6a).
 */
describe('the distributor, worked by hand', () => {
  const d = SECTORS.find((s) => s.id === 'distributor')!;
  it('gives each balance on its own base and the cash tied up', () => {
    const c = cashCycle(d)!;
    expect([c.cost, c.stock, c.debtors, c.creditors, c.tied, c.days, c.covered]).toEqual([19200000, 3156164, 2958904, 1578082, 4536986, 75, false]);
  });
  it('locks more cash at once when sales grow', () => {
    const g = cycleGrowth(d, 20)!;
    expect([g.at.stock, g.at.debtors, g.at.creditors, g.at.tied, g.extra]).toEqual([3787397, 3550685, 1893699, 5444383, 907397]);
  });
  it('works the drawing power and the lower of it and the limit', () => {
    const c = cashCycle(d)!, p = drawingPower({ stock: c.stock, creditors: c.creditors, debtors: c.debtors, oldDebtors: d.oldDebtors, limit: d.limit })!;
    expect(p.paidStock).toBe(1578082);
    expect(p.eligibleDebtors).toBe(2758904);
    expect(p.stockMargin).toBeCloseTo(394520.5, 6);
    expect(p.debtorMargin).toBeCloseTo(1103561.6, 6);
    expect(p.power).toBeCloseTo(2838903.9, 6);
    expect(p.canDraw).toBeCloseTo(2838903.9, 6);
    expect(p.binds).toBe('power');
  });
});

/** The traps in the outline (docs/rows/wc-rewrite.md, "Zero or negative cycle"), by hand. */
describe('a short, nil or negative cycle', () => {
  // Sales ₹36,50,000, cost 80% (₹29,20,000): a day's cost ₹8,000, a day's sales ₹10,000.
  const base = { sales: 3650000, costPct: 80, stockDays: 30, debtorDays: 10 };
  it('at 0 days still ties up cash: debtors carry the margin, creditors do not', () => {
    const c = cashCycle({ ...base, creditorDays: 40 })!;
    // 2,40,000 + 1,00,000 − 3,20,000 = 20,000
    expect([c.days, c.stock, c.debtors, c.creditors, c.tied, c.covered]).toEqual([0, 240000, 100000, 320000, 20000, true]);
  });
  it('below 0 days can still tie up cash', () => {
    const c = cashCycle({ ...base, creditorDays: 42 })!;
    // 2,40,000 + 1,00,000 − 3,36,000 = 4,000
    expect([c.days, c.tied, c.covered]).toEqual([-2, 4000, true]);
  });
  it('frees cash when suppliers fund more than stock and debtors (the kirana)', () => {
    const k = SECTORS.find((s) => s.id === 'kirana')!, c = cashCycle(k)!;
    // cost 51,00,000: 2,79,452.05 → 2,79,452; 49,315.07 → 49,315; 3,49,315.07 → 3,49,315; 2,79,452 + 49,315 − 3,49,315 = −20,548
    expect([c.days, c.stock, c.debtors, c.creditors, c.tied]).toEqual([-2, 279452, 49315, 349315, -20548]);
    // At 10% more sales the trade frees more: cost 56,10,000 → 3,07,397 + 54,247 − 3,84,247 = −22,603; −2,055 more
    expect(cycleGrowth(k, 10)!.extra).toBe(-2055);
  });
  it('refuses what cannot be a cycle', () => {
    expect(cashCycle({ ...base, sales: 0, creditorDays: 1 })).toBeUndefined();
    expect(cashCycle({ ...base, costPct: 101, creditorDays: 1 })).toBeUndefined();
    expect(cashCycle({ ...base, creditorDays: -1 })).toBeUndefined();
  });
});

/** Drawing power where creditors run above the stock, by hand: stock 1,00,000, creditors 1,50,000, debtors 3,00,000 of
 * which 50,000 are past the age limit. Creditors off the stock alone: paid stock nil, eligible 2,50,000 × 60% = 1,50,000.
 * Netted against the debtors too: eligible 2,50,000 − 50,000 = 2,00,000 × 60% = 1,20,000. */
describe('drawing power when creditors exceed the stock', () => {
  const m = { stock: 100000, creditors: 150000, debtors: 300000, oldDebtors: 50000, limit: 500000 };
  it('stops the creditors at the stock by default', () => {
    const p = drawingPower(m)!;
    expect([p.paidStock, p.overStock, p.eligibleDebtors, p.power, p.binds]).toEqual([0, 50000, 250000, 150000, 'power']);
  });
  it('nets them against the debtors when the lender does', () => {
    expect(drawingPower({ ...m, creditorsOff: 'both' })!.power).toBe(120000);
  });
  it('lets the limit set the draw when it is lower', () => {
    const p = drawingPower({ ...m, limit: 100000 })!;
    expect([p.canDraw, p.binds]).toEqual([100000, 'limit']);
  });
  it('refuses old debtors above all the debtors', () => {
    expect(drawingPower({ ...m, oldDebtors: 300001 })).toBeUndefined();
  });
});

/** The page (/cma/working-capital/): every figure it prints is the distributor's, worked by hand above; the table's rows are
 * the engine's on each kind of business; the bench meets Archetype 2's contract; the button carries the case. */
describe('the working capital page prints the engine’s cycle', () => {
  const x = wcCycleGuide(), tile = (re: RegExp) => x.answer.find((f) => re.test(f.label))?.value;
  it('its tiles and lead are the distributor’s, by hand', () => {
    expect(tile(/^Cash cycle/)).toBe('75 days');
    expect(tile(/^Cash tied up/)).toBe('₹45,36,986');
    expect(tile(/^More at 20%/)).toBe('₹9,07,397');
    // 15,78,082 × 75% + 27,58,904 × 60% = 11,83,561.5 + 16,55,342.4 = 28,38,903.9, printed whole
    expect(tile(/^Drawing power/)).toBe('₹28,38,904');
    expect(tile(/^The business can draw/)).toBe('₹28,38,904');
    // the lead states the rule for any business: the case’s own figures stay in its tiles (Rule B)
    expect(x.lead).toContain('must fund its stock and the money customers owe it for those days');
    expect(x.lead).not.toMatch(/₹/);
  });
  it('the drawing-power sum holds as printed: 43,36,986 − 14,98,082 = 28,38,904', () => {
    const eq = x.blocks.flatMap((b) => b.equations ?? []).find((e) => e.name === 'Drawing power')!;
    expect(eq.terms).toEqual(['stock paid for and debtors ₹43,36,986', 'margins ₹14,98,082']);
    expect(eq.result).toBe('₹28,38,904');
  });
  it('every ledger on the page adds up as printed, each row with its own sign (Eq.tsx)', () => {
    // Read back from the printed text only: 31,56,164 + 29,58,904 − 15,78,082 = 45,36,986; 54,44,383 − 45,36,986 = 9,07,397;
    // 60 + 45 − 30 = 75 days; 15,78,082 + 27,58,904 − 14,98,082 = 28,38,904. Exact: a ledger never shows a rupee astray.
    const n = (t: string) => Number(t.replace(/[^\d.]/g, ''));
    const all = x.blocks.flatMap((b) => [...(b.equations ?? []), ...(b.steps ?? []).flatMap((st) => (st.eq ? [st.eq] : []))]);
    const ledgers = all.filter((e) => e.op === '+' || e.op === '−');
    expect(ledgers.map((e) => e.name)).toEqual(expect.arrayContaining(['Cash cycle', 'Cash tied up in trade', 'Extra cash needed', 'Drawing power']));
    for (const e of ledgers) {
      const sum = e.terms.map(termOf).reduce((a, t, i) => a + (i && (t.op ?? e.op) === '−' ? -1 : 1) * n(t.value), 0);
      expect(sum, e.name).toBe(n(e.result));
    }
    const tied = all.find((e) => e.name === 'Cash tied up in trade')!;
    expect(spoken(tied)).toBe('Cash tied up in trade equals Stock ₹31,56,164 plus Debtors ₹29,58,904 minus Creditors ₹15,78,082, which is ₹45,36,986');
    const draw = all.find((e) => e.name === 'The business can draw')!;
    expect([draw.op, draw.result]).toEqual(['lower', '₹28,38,904']);
  });
  it('each row of the table is the engine’s on its kind of business, the kirana freeing cash', () => {
    const rows = cycleRows();
    expect(rows.map((r) => r.snap!.key)).toEqual(SECTORS.map((s) => s.id));
    rows.forEach((r, i) => expect(r.cells[5]).toBe(tiedWords(cashCycle(SECTORS[i])!)));
    expect(rows.find((r) => r.snap!.key === 'kirana')!.cells[5]).toBe('Frees ₹20,548');
    expect(ruleBenchProblems(x.bench!)).toEqual([]);
  });
  it('the button carries the sales and the three days into the projections, and they read back', () => {
    const back = carriedOf(new URL(x.own.href, 'https://x.in').search);
    expect(CYCLE_CASE.sales).toBe(24000000);
    expect(back).toEqual({ sales: '2,40,00,000', stockDays: '60', debtorDays: '45', creditorDays: '30' });
  });
});
