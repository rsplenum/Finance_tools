import { describe, expect, it } from 'vitest';
import { BLANK_DP, dpView, type DpText } from '../site/src/cma/dp';

/*
 * CMA4: the drawing-power card's words and bars (site/src/cma/dp.ts) over the engine's figures. The figures are the public
 * worked case of tests/drawing-power.test.ts (dealplexus.com, "entirely illustrative"): a limit of ₹50 lakh, stock ₹40
 * lakh, ₹10 lakh owed to suppliers, debtors ₹20 lakh, margins 25% and 30%: 22.5 L + 14 L = 36.5 L; ₹30 lakh drawn
 * leaves 6.5 L. By hand, the scale: the longest bar is the limit's, 50 L.
 */
const K: DpText = { stock: '40 L', creditors: '10 L', debtors: '20 L', stockMargin: '25', debtorMargin: '30', drawn: '30 L' };

describe('the drawing-power card', () => {
  it('asks the five boxes and the limit, and shows nothing before them', () => {
    const v = dpView(BLANK_DP, '');
    expect(v.needs.map((n) => n.id)).toEqual(['stock', 'creditors', 'debtors', 'stockMargin', 'debtorMargin', 'limit']);
    expect(v.result).toBeUndefined();
  });
  it('never takes a blank for nothing: creditors left blank are still needed', () => {
    const v = dpView({ ...K, creditors: '' }, '50 L');
    expect(v.needs.map((n) => n.id)).toEqual(['creditors']);
    expect(v.result).toBeUndefined();
  });
  it('says the drawing power, what may be drawn and the room left', () => {
    const r = dpView(K, '50,00,000').result!;
    expect(r.headline).toBe('You may draw ₹36,50,000');
    expect(r.sub).toBe('Of your limit of ₹50,00,000: the statement does not support the other ₹13,50,000.');
    expect(r.drawn).toBe('Drawn ₹30,00,000: ₹6,50,000 left to draw.');
    expect(r.bars.map((b) => b.under)).toEqual([
      'less ₹10,00,000 owed to suppliers and the 25% margin, ₹7,50,000: ₹22,50,000',
      'less the 30% margin, ₹6,00,000: ₹14,00,000',
      'drawing power ₹36,50,000, ₹22,50,000 from the stock and ₹14,00,000 from the debtors']);
    expect(r.top).toBe(50 * 1e5);
    expect(r.beyond).toBeUndefined();
  });
  it('says when more is drawn than the statement supports', () => {
    const r = dpView({ ...K, drawn: '40 L' }, '50 L').result!;
    expect(r.drawn).toBe('Drawn ₹40,00,000: ₹3,50,000 over what you may draw. The bank will ask you to bring it in, or show more stock.');
    expect(r.bars[2].tick).toEqual({ n: 40 * 1e5, over: true });
  });
  it('shows the power before the limit is typed, and says what it leaves out', () => {
    const v = dpView(K, '');
    expect(v.needs.map((n) => n.id)).toEqual(['limit']);
    expect(v.result?.headline).toBe('Your statement supports ₹36,50,000');
    expect(v.result?.drawn).toBeUndefined();
  });
  it('flags creditors beyond the stock', () => {
    const r = dpView({ stock: '5 L', creditors: '8 L', debtors: '10 L', stockMargin: '25', debtorMargin: '40', drawn: '' }, '20 L').result!;
    expect(r.headline).toBe('You may draw ₹6,00,000');
    expect(r.beyond).toBe('You owe suppliers ₹3,00,000 more than the stock is worth. A lender that takes the rest off your debtors would lower this by ₹1,80,000.');
  });
  it('marks a margin outside 0% to 100% and a figure not understood', () => {
    expect(dpView({ ...K, stockMargin: '120', drawn: 'abc' }, '50 L').bad).toEqual(['stockMargin', 'drawn']);
  });
});
