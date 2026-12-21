import { describe, expect, it } from 'vitest';
import { balanceSheetOf } from '../engine/balance-sheet';
import { project, type Projection } from '../engine/projections';
import { bsAt, bsProjectedGuide, bsRows, BS_CASE, BS_RATES, BS_GAP_RATE } from '../site/src/guide/bs-projected';
import { guidesUnder, pathOf, ruleBenchProblems } from '../site/src/guide/report-guides';
import { bsHref, carriedCaseOf } from '../site/src/projections/carry';
import { exampleState, inputOf } from '../site/src/projections/model';
import { CASE_P } from './proj-cases';

/*
 * Row B1-6, /projections/balance-sheet-for-bank-loan/: the second computation (CLAUDE.md 15), written apart from the
 * engine from the method in the hand-worked comment of tests/projections.test.ts (case P, the projections tool's own
 * example), and run at every growth rate the page's table shows. Each line that moves with sales is the books' times the
 * cumulative growth (8% to the sales expected for 2026-27, then the rate a year), to the rupee; depreciation 15% of the
 * opening block; the term loan 4,00,000 repaid a year, interest 10% of the year's average; a proprietor's slabs with the
 * rebate to 12 L and its marginal relief, 10% surcharge above 50 L with its marginal relief (the 30% case's last year), 4%
 * cess; drawings 70% of the profit after tax; bank borrowing 35,00,000 in
 * 2026-27, after that the largest the turnover method's limit still covers (25% of sales less the larger of 5% of sales and
 * the net working capital: the owner's money and the term loan beyond 12 months, less the fixed and other non-current
 * assets), interest 10% of the year's average, found by bisection. Cash is what balances.
 *
 * By hand at 10%, 2027-28 from 2026-27 (the figures the page's steps quote): both sides 1,17,93,803 at the end of 2026-27;
 * reserves 14,85,803 + 19,38,702 − 13,57,091 = 20,67,414; fixed assets 28,90,000 − 4,33,500 = 24,56,500; term loan
 * 20,00,000 − 4,00,000 = 16,00,000; cash locked in trade: stock 3,67,200 + debtors 3,88,800 + other current assets 86,400
 * − creditors 2,37,600 − other current liabilities 43,200 = 5,61,600; bank 32,29,086, 2,70,914 less than 35,00,000; cash
 * 3,79,803 + 19,38,702 + 4,33,500 − 13,57,091 − 5,61,600 − 4,00,000 − 2,70,914 = 1,62,400; each side 1,19,85,300.
 * At 30% the cash at the end of 2029-30 is 74,552 below nil.
 */
const L = BS_CASE.past.last as Record<string, number>;
const r = (n: number) => Math.round(n);
function slabs(x: number): number {
  let t = 0;
  for (let k = 1; k <= 6; k++) { const lo = k * 400000, hi = k === 6 ? Infinity : (k + 1) * 400000; if (x > lo) t += (Math.min(x, hi) - lo) * (k * 5) / 100; }
  return x <= 1200000 ? 0 : Math.min(t, x - 1200000);
}
function slabTax(x: number): number {
  const t = slabs(x);
  return r((x > 5000000 ? Math.min(t * 1.1, slabs(5000000) + x - 5000000) : t) * 1.04);
}
interface HandYear { sales: number; bank: number; cash: number; total: number; reserves: number }
function byHand(g: number): HandYear[] {
  const out: HandYear[] = [];
  let nb = L.netBlock, tl = L.termLoans, bank = L.bankWc, res = L.reserves, k = 1;
  for (let i = 0; i < 4; i++) {
    k = i === 0 ? 1.08 : k * (1 + g / 100);
    const m = (h: string) => r(L[h] * k);
    const sales = m('sales'), dep = r(nb * 0.15), nb1 = nb - dep, tl1 = tl - 400000, tlInt = r(0.1 * (tl + tl1) / 2);
    const ops = sales + m('otherIncome') - m('materials') - m('otherDirect') - m('employees') - m('sga') - dep - tlInt;
    const at = (b: number) => { const pbt = ops - r(0.1 * (bank + b) / 2), pat = pbt - slabTax(pbt); return res + pat - r(0.7 * pat); };
    let b1 = bank;
    if (i > 0) {
      const limit = (b: number) => Math.floor(0.25 * sales - Math.max(0.05 * sales, L.capital + at(b) + L.promoterLoans + (tl1 - Math.min(400000, tl1)) - nb1 - L.nonCurrent));
      let lo = 0, hi = sales;
      while (hi - lo > 1) { const mid = Math.floor((lo + hi) / 2); if (mid <= limit(mid)) lo = mid; else hi = mid; }
      // Rounding the interest to the rupee can leave two borrowings a rupee apart that each equal their own limit
      // (37,11,849 and 37,11,850 in 2027-28 at 20%): the one nearest last year's borrowing stands.
      const fits = [lo - 3, lo - 2, lo - 1, lo].filter((b) => b === limit(b));
      b1 = bank < lo ? Math.min(...fits) : Math.max(...fits);
    }
    const res1 = at(b1);
    const owed = L.capital + res1 + L.promoterLoans + tl1 + b1 + m('creditors') + m('otherCl');
    const held = nb1 + L.nonCurrent + m('stock') + m('debtors') + m('otherCa');
    out.push({ sales, bank: b1, cash: owed - held, total: owed, reserves: res1 });
    nb = nb1; tl = tl1; bank = b1; res = res1;
  }
  return out;
}

describe('the projected balance sheet (engine/balance-sheet.ts)', () => {
  it('is the projections tool’s own example and case P', () => {
    expect(BS_CASE).toEqual(inputOf(exampleState(2026)));
    const { existingLimit, ...rest } = BS_CASE;
    expect(rest).toEqual(CASE_P);
    expect(existingLimit).toBe(L.bankWc);
  });

  it.each(BS_RATES)('agrees with the hand computation, every year, at %i%% growth', (g) => {
    const b = bsAt(g), h = byHand(g);
    expect(b.opening.owes.total).toBe(h[0].total);
    expect(b.opening.owns.cash).toBe(h[0].cash);
    b.years.forEach((y, k) => {
      const w = h[k + 1];
      expect([y.sales, y.owes.bankWc, y.owns.cash, y.owes.total, y.owes.reserves]).toEqual([w.sales, w.bank, w.cash, w.total, w.reserves]);
      expect(y.owns.total).toBe(y.owes.total);
      expect(y.difference).toBe(0);
      expect(y.gap).toBe(Math.max(0, -w.cash));
    });
  });

  it('works 2027-28 at 10% as the comment works it by hand', () => {
    const b = bsAt(10), y = b.years[0], br = y.bridge;
    expect(b.opening.owes.total).toBe(11793803);
    expect([br.opening, br.profit, br.depreciation, br.drawings, br.trade, br.repaid, br.bank, br.closing]).toEqual([379803, 1938702, 433500, 1357091, 561600, 400000, -270914, 162400]);
    expect([y.owes.reserves, y.owns.netBlock, y.owes.termLoans, y.owes.bankWc, y.owns.total]).toEqual([2067414, 2456500, 1600000, 3229086, 11985300]);
  });

  it('shows the funding gap at 30% as cash below nil, never borrowed in', () => {
    const b = bsAt(BS_GAP_RATE), z = b.years[2];
    expect(b.years.slice(0, 2).every((y) => y.gap === 0)).toBe(true);
    expect([z.fy, z.gap, z.owns.cash]).toEqual(['2029-30', 74552, -74552]);
    expect(z.owns.total).toBe(z.owes.total);
  });

  it('returns no figures when the sides or the cash bridge disagree', () => {
    const p = project({ ...BS_CASE }) as Projection;
    const y = p.years.find((x) => x.id === 'p2')!;
    y.f = { ...y.f, cash: y.f.cash + 1000 };
    expect('blocked' in balanceSheetOf(p)).toBe(true);
  });

  it('carries the case, the growth and the levers into the projections', () => {
    expect(bsHref()).toBe('/projections/?example=meera-steels');
    const h = bsHref({ growth: -5, stockDays: 60, debtorDays: 45.5, capitalIn: 500000 });
    expect(carriedCaseOf(h.slice(h.indexOf('?')))).toEqual({ example: 'meera-steels', growth: '-5', stockDays: '60', debtorDays: '45.5', capitalIn: '5,00,000' });
    expect(carriedCaseOf('?growth=10')).toBeUndefined();
    expect(carriedCaseOf('?example=meera-steels&growth=abc&stockDays=-3')).toEqual({ example: 'meera-steels' });
  });
});

describe('/projections/balance-sheet-for-bank-loan/', () => {
  const g = bsProjectedGuide(), said = g.blocks.flatMap((b) => b.steps ?? []).map((s) => [s.say, s.eq ? JSON.stringify(s.eq) : ''].join(' ')).join(' ');

  it('is the projections hub’s guide, on its own path, with a sound bench', () => {
    expect(guidesUnder('projections').map(pathOf)).toEqual(['/projections/balance-sheet-for-bank-loan/']);
    expect(ruleBenchProblems(g.bench!)).toEqual([]);
    expect(g.bench!.on).toBe('g10');
    expect(g.lead.split(/\s+/).length).toBeGreaterThanOrEqual(40);
    expect(g.lead.split(/\s+/).length).toBeLessThanOrEqual(65);
  });

  it('quotes the hand-worked figures in its steps', () => {
    for (const f of ['₹1,17,93,803', '₹19,38,702', '₹13,57,091', '₹20,67,414', '₹24,56,500', '₹4,33,500', '₹16,00,000', '₹2,37,60,000', '₹5,61,600', '₹32,29,086', '₹2,70,914', '₹1,62,400', '₹1,19,85,300', '₹74,552'])
      expect(said).toContain(f);
  });

  it('links each sibling once and opens the tool', () => {
    for (const href of ['/cma/working-capital/', '/cma/cc-limit/', '/cma/excel/']) expect(g.blocks[0].steps!.filter((s) => s.see?.href === href)).toHaveLength(1);
    expect(g.own.href).toBe(bsHref());
  });

  it('table rows are the hand computation’s 2029-30', () => {
    const rs = (n: number) => `₹${n.toLocaleString('en-IN')}`;
    bsRows().forEach((row, k) => {
      const w = byHand(BS_RATES[k])[3];
      expect(row.cells.slice(1)).toEqual([rs(w.sales), rs(w.bank), w.cash < 0 ? `Short by ${rs(-w.cash)}` : rs(w.cash), rs(w.total)]);
    });
  });
});
