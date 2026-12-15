/**
 * A part first year, done correctly (SIM1p, D-POL-47), on the Moradabad case at Rahul's slider settings of 03-12-2026:
 * a term loan of ₹1,41,58,808 at 9%, drawn December 2026 with 12 months' holiday and 108 monthly instalments; a building
 * of ₹50 lakh and plant of ₹2 crore; 100 tonnes a month at full running, used 85%, at ₹25,000 a tonne; materials 60% of
 * sales; fixed costs ₹45,24,000 in a full first year, growing 5% a year; a limit of ₹50 lakh at 9%, fully used; the first
 * sale in January 2028. The fictional firm of the site (site/src/site.ts), never a real borrower.
 *
 * `byHand` is the second computation: year by year from those inputs alone, with its own loan schedule and its own
 * written-down values, importing nothing from the engine. The figures are model-worked (CLAUDE.md 15) until an outside
 * worked case of interest during construction and a part first year is found.
 */
import { describe, expect, test } from 'vitest';
import SEEDS from './fixtures/drafts.json';
import { inputOf, preview, viableOf, type ReportState } from '../site/src/report/model';
import { projectReport, type Report } from '../engine/report';
import { diagnose } from '../engine/ratios';
import { makeViable, type Viability } from '../engine/viable';
import KEPT from './prove/kept/part-year-binds.json';
import { inputsOf, type World } from '../engine/prove/world';
import { reportPaper, type Paper } from '../engine/prove/paper';
import { ask } from '../engine/prove/questions';
import { partNote } from '../site/src/board-model';

const moradabad = (): ReportState => {
  const s = structuredClone((SEEDS as { reportExample: { s: ReportState } }).reportExample.s);
  Object.assign(s, {
    borrower: 'proprietor', drawings: '0', scheme: '', security: 'property', collateral: '2 Cr', utilisation: '85', variablePct: '60', fixedMonth: String(4524000 / 12),
    fixedGrowth: '5', wcBy: 'typed', wcLimit: '50 L', wcRate: '9', sellFrom: '2028-01', years: '9', days: { stock: '30', debtors: '30', creditors: '30' },
    products: [{ name: 'Stainless steel handicrafts', units: '100', price: '25,000', unit: '' }], doc: { name: '', activity: '', address: '', lender: '', preparedBy: '' },
  });
  Object.assign(s.cost, { building: '50 L', machinery: '2 Cr' });
  Object.assign(s.loan, { amount: '1,41,58,808', ratePct: '9', disbursed: '2026-12', moratoriumMonths: '12' });
  return s;
};

/** The case worked again, apart from the engine: each financial year's months of sales, PBT, interest and cover. */
function byHand() {
  const P = 14158808, r = 0.09 / 12, n = 108, emi = (P * r) / (1 - (1 + r) ** -n);
  // Months as an index from April 2026 (0): the draw is December 2026 (8), the first instalment December 2027 (20),
  // the first sale January 2028 (21). Interest is paid each month of the holiday; each instalment is interest first.
  const DRAW = 8, FIRST_EMI = 20, SALE = 21, interest = new Map<number, number>();
  let bal = P;
  for (let m = DRAW; bal > 0.005 && m < 300; m++) {
    const i = bal * r; interest.set(m, i);
    if (m >= FIRST_EMI) bal -= Math.min(bal, emi - i);
  }
  const idc = [...interest].filter(([m]) => m < SALE).reduce((t, [, i]) => t + i, 0);
  // Into the assets that wear out, by their cost (land none here): building 50 L, plant 2 Cr.
  const heads = [{ cost: 5000000, rate: 0.1 }, { cost: 20000000, rate: 0.15 }].map((h) => ({ ...h, basis: h.cost + (idc * h.cost) / 25000000 }));
  let books = heads.map((h) => h.basis), tax = heads.map((h) => h.basis);
  const years: { fy: string; months: number; tl: number; wc: number; dep: number; taxDep: number; pbt: number; cover: number }[] = [];
  for (let k = 0; k < 10; k++) {
    const from = 12 + 12 * k, months = k === 0 ? 3 : 12, fy = `${2027 + k}-${String(28 + k).padStart(2, '0')}`;
    const sales = 100 * 12 * 0.85 * 25000 * (months / 12), fixed = 4524000 * 1.05 ** k * (months / 12), wc = 5000000 * 0.09 * (months / 12);
    let tl = 0;
    for (let m = Math.max(from, SALE); m < from + 12; m++) tl += interest.get(m) ?? 0;
    // Books: the year's rate for the months run; tax: half the rate under 180 days (January to March is 90), each on its own WDV.
    const dep = heads.reduce((t, h, j) => t + books[j] * h.rate * (months / 12), 0), taxDep = heads.reduce((t, h, j) => t + tax[j] * h.rate * (k === 0 ? 0.5 : 1), 0);
    books = books.map((b, j) => b - b * heads[j].rate * (months / 12)); tax = tax.map((b, j) => b - b * heads[j].rate * (k === 0 ? 0.5 : 1));
    const pbt = sales * 0.4 - fixed - wc - tl - dep;
    years.push({ fy, months, tl, wc, dep, taxDep, pbt, cover: (pbt + tl + wc) / (tl + wc) });
  }
  return { emi, idc, heads, years };
}

describe('a part first year, done correctly (SIM1p): the Moradabad case at Rahul’s slider settings', () => {
  const s = moradabad(), x = inputOf(s), r = projectReport(x) as Report, h = byHand();

  test('the interest before the first sale: 13 months’, into the building and the plant by their cost', () => {
    // 1,41,58,808 × 0.75% = 1,06,191.06 a month, December 2026 to December 2027 (the first instalment's interest too):
    // × 13 = 13,80,483.8; the building takes 50/250 of it, 2,76,096.8, the plant 200/250, 11,04,387.0.
    expect(h.idc).toBeCloseTo(1380483.8, 0);
    expect(r.interestBeforeStart).toBeCloseTo(h.idc, 2);
    expect(r.idc.assets).toBeCloseTo(h.idc, 2);
    expect(h.heads[0].basis - 5000000).toBeCloseTo(276096.8, 0);
  });

  test('year by year: the books’ and the tax’s depreciation, PBT and interest cover, as worked apart from the engine', () => {
    expect(r.years.length).toBe(h.years.length);
    r.years.forEach((y, k) => {
      const w = h.years[k];
      expect(y.fy).toBe(w.fy);
      expect(y.months).toBe(w.months);
      expect(y.depreciation).toBeCloseTo(w.dep, 0);
      expect(y.taxDepreciation).toBeCloseTo(w.taxDep, 0);
      expect(y.tlInterest).toBeCloseTo(w.tl, 0);
      expect(y.pbt).toBeCloseTo(w.pbt, 0);
      expect(y.interestCover as number).toBeCloseTo(w.cover, 6);
    });
    // 2027-28, by hand: books 52,76,096.8 × 10% × 3/12 + 2,11,04,387.0 × 15% × 3/12 = 1,31,902.4 + 7,91,414.5 = 9,23,316.9;
    // the tax half a year's, 2,63,804.8 + 15,82,829.0 = 18,46,633.9. 2028-29: 5,14,419.4 + 30,46,945.9 = 35,61,365.3.
    expect(h.years[0].dep).toBeCloseTo(923316.9, 0);
    expect(h.years[0].taxDep).toBeCloseTo(1846633.9, 0);
    expect(h.years[1].dep).toBeCloseTo(3561365.3, 0);
    // 2028-29's PBT: 1,02,00,000 − 47,50,200 − 35,61,365.3 − 16,48,396 = 2,40,039; cover 18,88,435 ÷ 16,48,396 = 1.1456.
    expect(h.years[1].pbt).toBeCloseTo(240039, -1);
    expect(h.years[1].cover).toBeCloseTo(1.1456, 4);
  });

  test('interest cover is judged from 2028-29; 2027-28’s three months are shown, not tested against the benchmarks', () => {
    const ic = diagnose(r, x).checks.find((c) => c.id === 'interestCover')!;
    expect(ic.fy).toBe('2028-29');
    expect(ic.worst).toBeCloseTo(h.years[1].cover, 6);
    expect(ic.partFirst).toMatchObject({ fy: '2027-28', months: 3 });
    expect(ic.partFirst?.value).toBeCloseTo(h.years[0].cover, 6);
    // 2027-28 by hand: (68,479 + 3,14,703 + 1,12,500) ÷ 4,27,203 = 1.1603, lower than 2028-29's would not matter: not judged.
    expect(h.years[0].cover).toBeCloseTo(1.1603, 4);
    const row = (preview(s).checks ?? []).find((c) => c.id === 'interestCover')!;
    expect(row.worst).toBe('1.15 in 2028-29; 2027-28: 1.16');
    // The part year's months said once, under the table, never on each row (Say it once).
    expect(partNote(preview(s).checks ?? [])).toBe('2027-28, 3 months of sales, is shown, not tested against the benchmarks: a year counts in full from 12 months of sales.');
  });

  test('the price for 1.50 comes from 2028-29, and the suggestion says which test and year set it', () => {
    // By hand: 2028-29's PBT must reach 0.5 × 16,48,396 = 8,24,198, 5,84,159 more; at 40% kept of each rupee of sales,
    // 14,60,397.5 more sales: 2,69,60,397.5 ÷ 1,020 tonnes = ₹26,431.76 a tonne, 5.727% more. On the tenths grid, 5.7%
    // (₹26,425) falls short and 5.8% (₹26,450, sales of 2,69,79,000) meets. The old working asked ₹37,234 of 2027-28.
    const tl = h.years[1].tl + h.years[1].wc, more = (0.5 * tl - h.years[1].pbt) / 0.4, exact = (100 * 12 * 0.85 * 25000 + more) / 1020;
    expect(exact).toBeCloseTo(26431.76, 1);
    const v = makeViable(x) as Viability;
    expect(v.sales?.tenths).toBe(58);
    expect(v.sales?.price?.needed).toBeCloseTo(26450, 6);
    expect(25000 * 1.057).toBeLessThan(exact);
    expect(v.sales?.setBy).toEqual([{ id: 'interestCover', fy: '2028-29' }]);
    expect(JSON.stringify(viableOf(s))).toContain('Set by interest cover in 2028-29.');
  });

  test('the first instalment before the first sale is said, with the cash that pays it', () => {
    // December 2026 plus 12 months' holiday puts the first instalment in December 2027; the first sale is January 2028.
    expect(h.emi).toBeCloseTo(191751, 0);
    expect(preview(s).beforeSale).toBe('Your first instalment, ₹1,91,751 in December 2027, falls before your first sale in January 2028: the moratorium ends before sales start. 2027-28’s cash pays it, and the cash check counts it; a moratorium to the month of the first sale moves it after.'.replace('’s cash', '\'s cash'));
  });
});

describe('a part year whose months cannot pay their way fails on cash, never on its cover (SIM1p point 2, D-POL-47 (2))', () => {
  // One month of sales (March 2028) at 20% use, a limit of only ₹5 lakh and ₹28,000 a tonne: the first year loses money and
  // the cash runs out in it; from 2028-29 at 85% the business pays its way and its cover meets.
  const s = Object.assign(moradabad(), { sellFrom: '2028-03', utilisation: '20, 85', wcLimit: '5 L' });
  s.products = [{ ...s.products[0], price: '28,000' }];
  const x = inputOf(s), r = projectReport(x) as Report, ic = diagnose(r, x).checks.find((c) => c.id === 'interestCover')!;

  test('cash runs out in 2027-28 and is judged there; the part year’s cover, below nil, is shown and sets nothing', () => {
    expect(r.years[0].months).toBe(1);
    expect(r.years[0].pbt).toBeLessThan(0);
    expect(r.cashShort?.first).toBe('2027-28');
    expect(preview(s).runsOut).toBe('2027-28');
    expect(ic.partFirst?.fy).toBe('2027-28');
    expect(ic.partFirst?.value as number).toBeLessThan(0);
    expect(ic.fy).toBe('2028-29');
    expect(ic.meets).toBe(true);
    expect(diagnose(r, x).misses).not.toContain('interestCover');
  });
});

describe('a part year\'s balance sheet is shown and sets no suggestion (SIM22d, D-POL-49)', () => {
  // The examiner's question 1 least case (tests/prove/kept/part-year-binds.json): the usual business borrowing the whole
  // cost, sales from the middle of 2026-27. Before D-POL-49, TOL/TNW of that part year set the sales suggestion.
  const kept = KEPT as unknown as { world: World };
  const x = inputsOf(kept.world).report, r = projectReport(x) as Report, d = diagnose(r, x);
  const check = (id: string) => d.checks.find((k) => k.id === id) as (typeof d.checks)[number] & { partFirst?: { fy: string; months: number; value?: number } };

  test('TOL/TNW and debt-equity: judged from 2027-28, the part year still shown with its own figure', () => {
    expect(r.partFirst).toMatchObject({ fy: '2026-27', months: 6 });
    for (const id of ['tolTnw', 'debtEquity'] as const) {
      const k = check(id), [y0, y1] = r.years;
      // The figure read again off each year's own balance-sheet lines (the parts the ratio is worked from).
      const of = (y: typeof y0) => y.ratioParts[id].top / y.ratioParts[id].bottom;
      expect(k.fy).toBe('2027-28');
      expect(k.worst).toBeCloseTo(of(y1), 9);
      expect(k.partFirst?.fy).toBe('2026-27');
      expect(k.partFirst?.value).toBeCloseTo(of(y0), 9);
      // The part year's own figure is past the benchmark, the full year's within it: it would have set a suggestion.
      expect(k.partFirst?.value as number).toBeGreaterThan(k.level);
      expect(k.meets).toBe(true);
    }
  });

  test('the paper names the part year shown, and no suggestion is set by it; the examiner\'s question 1 is quiet', () => {
    const p = reportPaper(x, { name: 'Seed 640, the whole cost borrowed (made up)', deep: true }) as Paper;
    expect(p.tests.filter((t) => ['currentRatio', 'tolTnw', 'debtEquity', 'facr', 'interestCover'].includes(t.id)).every((t) => t.first === 'shown')).toBe(true);
    // The average DSCR counts the part year (D-POL-30); the lowest year's shows it and is judged from 2027-28 (D-POL-58, FIND2).
    expect(p.tests.find((t) => t.id === 'dscrAverage')?.first).toBe('judged');
    expect(p.tests.find((t) => t.id === 'dscrLowest')?.first).toBe('shown');
    expect(p.moves.flatMap((m) => m.named ?? []).every((n) => n.fy !== '2026-27')).toBe(true);
    expect(ask(p).filter((q) => q.id === 'binds' || q.id === 'kinds')).toEqual([]);
  });
});
