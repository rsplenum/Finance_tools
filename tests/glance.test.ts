/**
 * At a glance's drawing (GLANCE1, site/src/doc/glance.ts): the marks only place the engine's figures, and the hard cases
 * read right: a year whose cash falls below what is due, a year with nothing due, a loss year. The figures here are
 * made up for the geometry; no figure is worked out by the drawing.
 */
import { describe, expect, it } from 'vitest';
import { glanceMarks, glanceText, type Glance, type Mark } from '../site/src/doc/glance';

const G: Glance = {
  unit: 'Rupees',
  dscr: { title: 'DSCR, year by year', level: 1.25, names: { cash: 'Cash available (A)', due: 'Debt service (B)', ratio: 'DSCR (A ÷ B) on top', level: 'Cash needed for 1.25', tight: 'below the benchmark' },
    rows: [
      { label: '2027-28', cash: 80, due: 100, cashText: '80', dueText: '100', ratio: '0.80', tight: true },
      { label: '2028-29', cash: 300, due: 100, cashText: '300', dueText: '100', ratio: '3.00' },
      { label: '2032-33', cash: 400, due: 0, cashText: '400', dueText: '0', note: 'nothing due' },
    ] },
  pl: { title: 'Profit and loss, year by year', names: { sales: 'Sales', ebitda: 'EBITDA', variable: 'Variable', fixed: 'Fixed', finance: 'Depreciation and interest', tax: 'Tax', profit: 'Profit after tax' },
    rows: [
      // A loss: 60 + 40 + 20 = 120 of costs on 100 of sales, no tax, a loss of 20.
      { label: '2027-28', sales: 100, salesText: '100', parts: [{ seg: 'variable', value: 60 }, { seg: 'fixed', value: 40 }, { seg: 'finance', value: 20 }], ebitdaText: '0', patText: '-20', pat: -20 },
      { label: '2028-29', sales: 200, salesText: '200', parts: [{ seg: 'variable', value: 100 }, { seg: 'fixed', value: 40 }, { seg: 'finance', value: 20 }, { seg: 'tax', value: 10 }], ebitdaText: '60', patText: '30', pat: 30 },
    ] },
};
const W = 511.28, { h, marks } = glanceMarks(G, W);
const texts = (m: Mark[]) => m.filter((x): x is Extract<Mark, { k: 'text' }> => x.k === 'text');
const lines = (m: Mark[]) => m.filter((x): x is Extract<Mark, { k: 'line' }> => x.k === 'line');

describe('at a glance, drawn', () => {
  it('stays inside its width, with no mark under the print rule of 0.75 pt', () => {
    expect(h).toBeGreaterThan(200);
    for (const m of marks) {
      if (m.k === 'rect') { expect(m.x).toBeGreaterThanOrEqual(0); expect(m.x + m.w).toBeLessThanOrEqual(W + 0.01); expect(m.h).toBeGreaterThanOrEqual(0); }
      if (m.k === 'line') expect(m.w).toBeGreaterThanOrEqual(0.75);
      if (m.k === 'text') expect(m.size).toBeGreaterThanOrEqual(5.5);
    }
  });
  it('a year below the benchmark: its ratio in the colour for what falls short, no band behind it (INK1); a year with nothing due says so', () => {
    expect(texts(marks).find((t) => t.s === '0.80')?.tone).toBe('warn');
    expect(texts(marks).find((t) => t.s === '3.00')?.tone).toBe('ink');
    expect(marks.filter((m) => m.k === 'rect' && m.tone === 'tint')).toHaveLength(0); // no tinted band (INK1)
    expect(texts(marks).some((t) => t.s === 'nothing due')).toBe(true);
    // Due above the cash: a white line where the cash ends, across the band.
    expect(lines(marks).filter((l) => l.tone === 'paper' && l.x2 - l.x1 > 10).length).toBeGreaterThanOrEqual(1);
  });
  it('a loss year: the sales a red line across the costs, the loss in red; a profit year bracketed for its EBITDA', () => {
    expect(lines(marks).filter((l) => l.tone === 'bad')).toHaveLength(1);
    expect(texts(marks).find((t) => t.s === '-20')?.tone).toBe('bad');
    // The loss year's EBITDA is nil, so no bracket; the profit year's runs from the costs' top (140) to the sales (200).
    const brackets = lines(marks).filter((l) => l.tone === 'marigold' && l.x1 === l.x2 && l.y1 !== l.y2);
    expect(brackets).toHaveLength(2); // the key's and the profit year's
  });
  it('reads as text in the order drawn, for the Word copy and the checks', () => {
    expect(glanceText(G)).toEqual([
      'Rupees', 'DSCR, year by year', 'Cash available (A) | Debt service (B) | Cash needed for 1.25 | DSCR (A ÷ B) on top | below the benchmark',
      '2027-28: 0.80 | 80 | 100', '2028-29: 3.00 | 300 | 100', '2032-33: nothing due | 400 | 0',
      'Profit and loss, year by year', 'Variable | Fixed | Depreciation and interest | Tax | Profit after tax | EBITDA',
      '2027-28: 100 | 0 | -20', '2028-29: 200 | 60 | 30',
    ]);
  });
});

describe('the figures strip on the PDF (GLANCE1 review)', () => {
  it('breaks seven wide figures into rows, so no figure runs into the next', async () => {
    const { pdfOf } = await import('../site/src/doc/pdf');
    const { pdfPages } = await import('../scripts/read-doc.mjs');
    const items = ['₹29,33,403', '₹18,00,000', '0.75% per year', '2.90', '2.31', '34.34%', '58.46%'].map((value, i) => ({ label: `Figure ${i + 1}`, value }));
    const doc = { title: 'Strip', header: 'Strip', footer: 'Strip', creator: 'Test', parts: [{ name: 'One', blocks: [{ kind: 'figures', items }] }] } as unknown as Parameters<typeof pdfOf>[0];
    const text = (await pdfPages(pdfOf(doc, new Date(2026, 9, 15)))).join('\n');
    const line = text.split('\n').find((l) => l.includes('₹29,33,403')) ?? '';
    expect(line).not.toContain('58.46%');
    expect(text).toContain('58.46%');
  });
});
