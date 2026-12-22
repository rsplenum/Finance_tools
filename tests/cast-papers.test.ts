/**
 * Row CAST2 (docs/rows/SIM.md): the DSCR's statement and schedule, and the CMA's forms, printed in whole rupees that add up
 * as printed (`engine/cast-dscr.ts`, `engine/cast-cma.ts`), by the project report's two rules (`engine/cast.ts`).
 *
 * The schedule's rule worked by hand, apart from the engine: a loan of ₹1,000 repaid 300.40, 300.40 and 399.20, with
 * interest 50.40, 30.40 and 10.40. Each rounded alone prints principal 300, 300 and 399 (₹999 for a loan of ₹1,000) and
 * balances 700 and 399, though 700 less 300 is 400. Cast, the principal is the running total rounded less the last
 * (300.40 → 300, 600.80 → 601, 1,000 → 1,000: 300, 301, 399), the interest likewise (50.40 → 50, 80.80 → 81, 91.20 → 91:
 * 50, 31, 10), and each balance last year's less the principal printed: 1,000 − 300 = 700, 700 − 301 = 399, 399 − 399 = 0.
 *
 * Then a lender's pencil (`engine/prove/footing.ts`), a second reading apart from the cast, over the papers themselves: the
 * DSCR examples in four variants, the CMA example, the CMA's figures made odd to the paise (no fallback to rounding alone),
 * and the projections for a renewal; and a figure tampered by a rupee is caught.
 */
import { describe, expect, it } from 'vitest';
import { castSchedule } from '../engine/cast-dscr';
import { castCma } from '../engine/cast-cma';
import { cma } from '../engine/cma';
import { footings } from '../engine/prove/footing';
import { docText } from '../site/src/doc/doc';
import { statementDoc } from '../site/src/dscr/document';
import { previewOf } from '../site/src/dscr/worked';
import { DSCR_EXAMPLES } from '../site/src/dscr/examples';
import { cmaDoc } from '../site/src/cma/document';
import { emptyState, exampleState, inputOf, preview } from '../site/src/cma/model';
import { projDoc } from '../site/src/projections/document';
import * as PM from '../site/src/projections/model';
import { P_LAST, Q_BEFORE, Q_LAST } from './proj-cases';

describe('the schedule as printed, worked by hand', () => {
  const years = [
    { fy: '2026-27', interest: 50.4, principal: 300.4, closing: 699.6 },
    { fy: '2027-28', interest: 30.4, principal: 300.4, closing: 399.2 },
    { fy: '2028-29', interest: 10.4, principal: 399.2, closing: 0 },
  ];
  it('each balance is last year\'s less the principal printed, and the principal adds to the loan', () => {
    const c = castSchedule(years);
    expect(c.map((y) => y.principal)).toEqual([300, 301, 399]);
    expect(c.map((y) => y.interest)).toEqual([50, 31, 10]);
    expect(c.map((y) => y.closing)).toEqual([700, 399, 0]);
    expect(years.map((y) => Math.round(y.principal)).reduce((a, b) => a + b)).toBe(999); // rounded alone: a rupee short
    expect(years[0].principal).toBe(300.4); // the engine's figures untouched
  });
});

type Variant = (s: any) => boolean; // eslint-disable-line @typescript-eslint/no-explicit-any
const VARIANTS: Record<string, Variant> = {
  as: () => true,
  'a year\'s moratorium, interest added': (s) => { s.loan.moratoriumMonths = '12'; s.loan.holidayInterest = 'added'; return true; },
  // CAST3: each balance in the holiday holds the interest owed until the one sum pays it; its own table says how much.
  'a moratorium paid in one sum at its end': (s) => { if (!Number(s.loan.moratoriumMonths)) s.loan.moratoriumMonths = '6'; s.loan.holidayInterest = 'lump'; return true; },
  'losses carried in': (s) => { s.losses = { business: '30 L', fy: '2024-25', depreciation: '5 L' }; return true; },
  'a proprietor\'s drawings': (s) => { if (s.source !== 'plan') return false; s.borrower = 'proprietor'; s.drawings = '40,000'; return true; },
};
const dscrPaper = (e: (typeof DSCR_EXAMPLES)[number], v: Variant) => {
  const s = structuredClone(e.make('2026-11').s);
  if (!v(s)) return undefined;
  const d = statementDoc(s, previewOf(s), '2026-12-04');
  return d ? docText(d) : undefined;
};

describe('the DSCR papers add up as printed', () => {
  for (const e of DSCR_EXAMPLES) for (const [name, v] of Object.entries(VARIANTS)) {
    it(`${e.case.id}, ${name}: a lender casting every table finds no miss`, () => {
      const t = dscrPaper(e, v);
      if (t === undefined) return;
      expect(t).toMatch(/Debt service \(B\)/);
      expect(footings(t)).toEqual([]);
    });
  }
  // CAST3, by hand: Tarang Consulting LLP's ₹20,00,000 at 11% bears 20,00,000 × 11% ÷ 12 = 18,333.33 a month from
  // November 2026. Paid in one sum at the sixth month's end (April 2027): 5 months owed by March, 91,666.67, so the
  // balance 20,91,667; April's 18,333 owed, then the one sum 6 × 18,333.33 = 1,10,000 paid, inside 2027-28's principal
  // of 4,41,607: 20,91,667 + 18,333 − 4,41,607 = 16,68,393, which the pencil once could not reach.
  it('the LLP, a moratorium paid in one sum: 16,68,393 reached from the interest owed, and a rupee moved there caught', () => {
    const t = dscrPaper(DSCR_EXAMPLES.find((e) => e.case.id === 'llp')!, VARIANTS['a moratorium paid in one sum at its end'])!;
    for (const l of ['2026-27 | 91,667 | 0 | 20,91,667', '2027-28 | 2,05,078 | 4,41,607 | 16,68,393',
      'Year | Owed in the year | Paid in one sum | Still owed at year end', '2026-27 | 91,667 | 0 | 91,667', '2027-28 | 18,333 | 1,10,000 | 0']) expect(t.split('\n')).toContain(l);
    expect(footings(t)).toEqual([]);
    expect(footings(t.replace('2027-28 | 18,333 | 1,10,000 | 0', '2027-28 | 18,334 | 1,10,000 | 0')).length).toBeGreaterThan(0);
  });
  it('a figure moved by a rupee is caught', () => {
    const t = dscrPaper(DSCR_EXAMPLES[0], VARIANTS.as)!;
    const row = t.split('\n').find((l) => /^Debt service \(B\) \|/.test(l))!;
    const first = row.split(' | ')[1], moved = (Number(first.replace(/,/g, '')) + 1).toLocaleString('en-IN');
    expect(footings(t.replace(row, row.replace(` | ${first} |`, ` | ${moved} |`))).length).toBeGreaterThan(0);
  });
});

const inr = (n: number) => {
  const [w, d] = Math.abs(n).toFixed(2).split('.'), rest = w.slice(0, -3);
  return (n < 0 ? '-' : '') + (rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' : '') + w.slice(-3) + (d === '00' ? '' : '.' + d);
};
const LIAB = ['bankWc', 'creditors', 'otherCl', 'termLoans', 'promoterLoans', 'capital', 'reserves'], ASSET = ['stock', 'debtors', 'otherCa', 'netBlock', 'nonCurrent'];
const cmaExample = () => ({ ...exampleState(emptyState(2026)), doc: { name: 'K Steel Furniture Pvt Ltd', preparedBy: '' } });

describe('the CMA papers add up as printed', () => {
  it('the example: every form foots, and a rupee moved in Forms II, III, V or VI is caught', () => {
    const s = cmaExample(), t = docText(cmaDoc(s, preview(s), '2026-10-11')!);
    expect(footings(t)).toEqual([]);
    for (const [from, to] of [
      ['Gross profit | 69,00,000', 'Gross profit | 69,00,001'],
      ['Total current liabilities | 84,00,000', 'Total current liabilities | 84,00,100'],
      ['The limit: the lower of the two | 89,00,000', 'The limit: the lower of the two | 89,00,100'],
      ['Total long-term sources | 32,20,000', 'Total long-term sources | 32,20,100'],
    ]) {
      expect(t).toContain(from);
      expect(footings(t.replace(from, to)).length).toBeGreaterThan(0);
    }
  });
  // Every figure of the example × an odd factor, to the paise, the cash balancing each sheet.
  for (const fac of [1.0371, 0.9137, 1.23457, 3.33333]) {
    it(`figures to the paise (× ${fac}): cast without falling back, and every form foots`, () => {
      const s = cmaExample();
      const figures = Object.fromEntries(Object.entries(s.figures).map(([y, row]) => {
        const n: Record<string, number> = Object.fromEntries(Object.entries(row).map(([h, v]) => [h, Math.round(Number(String(v).replace(/,/g, '')) * fac * 100)]));
        n.cash = LIAB.reduce((a, h) => a + n[h], 0) - ASSET.reduce((a, h) => a + n[h], 0);
        return [y, Object.fromEntries(Object.entries(n).map(([h, v]) => [h, inr(v / 100)]))];
      }));
      const sf = { ...s, figures: figures as typeof s.figures, existingLimit: inr(7012345.67) }, p = preview(sf);
      expect(p.view).toBeTruthy();
      const r = cma(inputOf(sf));
      if ('needs' in r && !('limit' in r)) throw new Error('the CMA did not run');
      expect(castCma(r as never, !!sf.quasi)).not.toBe(r);
      expect(footings(docText(cmaDoc(sf, p, '2026-10-11')!))).toEqual([]);
    });
  }
  it('the projections for a renewal, audited and not: every form foots', () => {
    const text = (rows: Record<string, number>) => Object.fromEntries(Object.entries(rows).map(([k, v]) => [k, String(v)]));
    const base = PM.emptyState(2026), doc = { name: 'Sample Metals', lender: '', preparedBy: '' };
    const P = { ...base, audited: 'yes', borrower: 'proprietor', books: { ...base.books, last: text(P_LAST as never) }, estSales: '2.16 Cr', growth: '10.37', doc } as PM.ProjState;
    const Q = { ...base, audited: 'no', borrower: 'firm', books: { before: text(Q_BEFORE as never), last: text(Q_LAST as never) }, growth: '7.77', doc } as PM.ProjState;
    for (const st of [P, Q]) {
      const d = projDoc(st, PM.preview(st), '2026-10-11');
      expect(d).toBeTruthy();
      const t = docText(d!);
      expect(t).toMatch(/Form VI — /);
      expect(footings(t)).toEqual([]);
    }
  });
});
