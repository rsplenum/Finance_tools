// /project-report/excel/ (row B1-3, Archetype 3, D-BIZ-80): the showcase passes its contract; each formula the page
// shows holds on the figures it prints; every figure in its three sheets and its prose agrees with a second computation
// done here from the typed facts alone, apart from the engine; and the workbook to download reads back with its sheets,
// the case's figures as numbers and no formula but the checks (D-DOC-40).
//
// The second route, for the report's worked example opened on 15-10-2026 (its hand working: tests/report-example.test.ts,
// model-worked until the owner confirms): the loan drawn in October 2026, sales from April 2027, 60 EMIs from then, so
// five full financial years, 2027-28 to 2031-32. (3,000 + 2,000) kg at ₹220 a month, at 60%, 70%, then 80% of the
// capacity; variable costs 68% of sales; fixed costs ₹1,00,000 a month, up 5% a year. Interest for the six months before
// sales, 18,00,000 × 10% × 6 ÷ 12 = 90,000, goes into the building and plant by their cost (6 : 20); depreciation on the
// written-down value, 15% on the plant, 10% on the building. Debtors 30 days of sales, stock and creditors 30 days of the
// variable costs; the limit 75% of the gap (stock and debtors less the creditors), its interest at the loan's 10%;
// the margin for working capital the other 25% of the first year's gap (D-POL-86). Tax on a firm, 30% and 4% cess, 31.2%. EMI interest month by month.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { reportExcel, REPORT_HREF, XLSX_HREF } from '../site/src/guide/report-excel';
import { formatProblems } from '../site/src/guide/format-showcase';
import { xlsxOf } from '../site/src/doc/xlsx';
import { within } from '../engine/cast';
import { formulaParts, workbook } from '../scripts/read-doc.mjs';

const DAY = new Date('2026-10-15T12:00:00');

/** The five years, worked apart from the engine. */
function secondRoute() {
  const loan = 18_00_000, r = 0.1 / 12, emi = (loan * r) / (1 - (1 + r) ** -60);
  const beforeSales = loan * 0.1 * 6 / 12;
  let plant = 20_00_000 + beforeSales * 20 / 26, building = 6_00_000 + beforeSales * 6 / 26, balance = loan;
  const years = [0.6, 0.7, 0.8, 0.8, 0.8].map((use, k) => {
    const sales = 5000 * 220 * 12 * use, variable = sales * 0.68, fixed = 12_00_000 * 1.05 ** k, pbdit = sales - variable - fixed;
    const dep = plant * 0.15 + building * 0.10;
    plant *= 0.85; building *= 0.90;
    let interest = 0;
    for (let m = 0; m < 12; m++) { const i = balance * r; interest += i; balance -= emi - i; }
    const debtors = sales * 30 / 365, stock = variable * 30 / 365, creditors = variable * 30 / 365, limit = 0.75 * (debtors + stock - creditors);
    const wcInterest = limit * 0.1, pbt = pbdit - dep - interest - wcInterest, tax = pbt * 0.312, pat = pbt - tax;
    const cash = pat + dep + interest, service = emi * 12;
    return { use, sales, variable, fixed, pbdit, dep, interest, wcInterest, pbt, tax, pat, cash, principal: service - interest, service, dscr: cash / service, gap: debtors + stock - creditors, limit };
  });
  const margin = years[0].gap - years[0].limit, cost = 6_00_000 + 20_00_000 + beforeSales + margin;
  return { years, beforeSales, margin, cost, own: cost - loan, loan, balance };
}

const near = (printed: string, hand: number) => Math.abs(Number(printed.replace(/,/g, '')) - hand) <= within || `${printed} against ${hand.toFixed(2)}`;
const rowOf = (rows: string[][], label: string) => {
  const r = rows.find((x) => x[0].startsWith(label));
  if (!r) throw new Error(`no row ${label}`);
  return r.slice(1);
};

describe('/project-report/excel/: Meera Foods, the report’s worked example', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(DAY); });
  afterEach(() => { vi.useRealTimers(); });

  it('passes the format showcase contract, with the cost and finance, the profit and loss and the DSCR', () => {
    const c = reportExcel(DAY);
    expect(formatProblems(c.showcase)).toEqual([]);
    expect(c.showcase.preview.map((t) => t.tab)).toEqual(['Cost and finance', 'Profit and loss', 'DSCR']);
    expect(c.years).toEqual(['2027-28', '2028-29', '2029-30', '2030-31', '2031-32']);
    expect([c.showcase.download.href, c.showcase.generator.href]).toEqual([XLSX_HREF, REPORT_HREF]);
    expect(REPORT_HREF).toBe('/project-report/?example=meera');
  });

  it('each formula on the page holds on the figures it prints', () => {
    const all = reportExcel(DAY).formulas.flatMap((g) => g.items);
    expect(all.length).toBe(9);
    for (const f of all) {
      expect([...f.parts, f.result].every(Number.isFinite), f.line).toBe(true);
      if (f.op === 'sum') expect(f.parts.reduce((a, b) => a + b, 0), f.line).toBe(f.result);
      if (f.op === 'less') expect(f.parts.slice(1).reduce((a, b) => a - b, f.parts[0]), f.line).toBe(f.result);
      if (f.op === 'ratio') expect(Math.abs(f.parts[0] / f.parts[1] - f.result), f.line).toBeLessThan(0.005);
    }
  });

  it('every figure of the three sheets agrees with the second route', () => {
    const c = reportExcel(DAY), h = secondRoute(), [costs, pl, dscr] = c.showcase.preview.map((t) => t.rows);
    expect(h.balance).toBeCloseTo(0, 6);
    // The cost and its finance.
    const one = (label: string) => rowOf(costs, label)[0];
    expect([one('Building'), one('Plant'), one('Interest on the term loan before'), one('Margin for working capital'), one('Total cost'),
      one('Term loan'), one('Total means'), one('Within the promoters')].map((x, j) => near(x, [6_00_000, 20_00_000, h.beforeSales, h.margin, h.cost, h.loan, h.cost, h.beforeSales][j])))
      .toEqual(Array(8).fill(true));
    const own = costs.find((r) => r[0].startsWith('Promoters’ contribution')) as string[];
    expect(near(own[1], h.own)).toBe(true);
    expect(own[0]).toBe(`Promoters’ contribution (${((h.own / h.cost) * 100).toFixed(2)}%)`);
    // The profit and loss, year by year.
    const ys = h.years;
    const lines: [string, (y: typeof ys[0]) => number][] = [
      ['Sales', (y) => y.sales], ['Less: materials', (y) => y.variable], ['Less: fixed', (y) => y.fixed], ['Profit before interest', (y) => y.pbdit],
      ['Less: depreciation', (y) => y.dep], ['Less: preliminary', () => 0], ['Less: interest on the term', (y) => y.interest], ['Less: interest on working', (y) => y.wcInterest],
      ['Profit before tax', (y) => y.pbt], ['Less: tax', (y) => y.tax], ['Profit after tax', (y) => y.pat],
    ];
    for (const [label, f] of lines) expect(rowOf(pl, label).map((x, k) => near(x, f(ys[k]))), label).toEqual(Array(5).fill(true));
    expect(rowOf(pl, 'Use of the capacity')).toEqual(ys.map((y) => `${y.use * 100}%`));
    // The DSCR, year by year and over the loan.
    const sumOf = (f: (y: typeof ys[0]) => number) => ys.reduce((t, y) => t + f(y), 0);
    const dlines: [string, (y: typeof ys[0]) => number][] = [
      ['Profit after tax', (y) => y.pat], ['Add: depreciation', (y) => y.dep], ['Add: preliminary', () => 0], ['Add: interest', (y) => y.interest],
      ['Cash available (A)', (y) => y.cash], ['Principal', (y) => y.principal], ['Interest on the term loan, paid', (y) => y.interest], ['Debt service (B)', (y) => y.service],
    ];
    for (const [label, f] of dlines) expect(rowOf(dscr, label).map((x, k) => near(x, k < 5 ? f(ys[k]) : sumOf(f))), label).toEqual(Array(6).fill(true));
    const average = sumOf((y) => y.cash) / sumOf((y) => y.service);
    expect(rowOf(dscr, 'DSCR')).toEqual([...ys.map((y) => y.dscr.toFixed(2)), average.toFixed(2)]);
    // As worked by hand in tests/report-example.test.ts: 2.29 in the first year, 2.87 over the loan.
    expect([ys[0].dscr.toFixed(2), average.toFixed(2)]).toEqual(['2.29', '2.87']);
  });

  it('its prose and its picture say the engine’s figures, the same as the second route', () => {
    const c = reportExcel(DAY), h = secondRoute();
    const rs = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;
    expect(c.typed).toEqual({ building: '₹6,00,000', machinery: '₹20,00,000', loan: '₹18,00,000', ratePct: '10', years: '5', sellFrom: 'April 2027', products: 'roasted chana and roasted peanuts' });
    expect([c.name, c.place, c.fy]).toEqual(['A snack unit', 'Nashik', '2027-28']);
    expect(c.totals).toEqual({ cost: rs(h.cost), loan: '₹18,00,000', own: rs(h.own), ownPct: `${((h.own / h.cost) * 100).toFixed(2)}%`, average: '2.87', lowest: '2.29', lowestFy: '2027-28' });
    expect(c.totals.cost).toBe('₹28,52,740');
    expect(c.cover.map((y) => y.dscr)).toEqual(h.years.map((y) => y.dscr.toFixed(2)));
    expect(c.cover.map((y, k) => [near(String(y.cash), h.years[k].cash), near(String(y.due), h.years[k].service)])).toEqual(Array(5).fill([true, true]));
    // The formulas read as their totals' names, in the figures the sheets print.
    const f = c.formulas.flatMap((g) => g.items.map((x) => `${x.line} = ${x.formula} = ${x.working}`));
    expect(f).toContain('Promoters’ contribution = Total cost of the project − Term loan = ₹28,52,740 − ₹18,00,000 = ₹10,52,740');
    expect(f).toContain('DSCR = Cash available ÷ Debt service = ₹10,52,744 ÷ ₹4,58,937 = 2.29'); // the cast's rupee: ₹2,92,083 + ₹1,66,854, 4,58,936.17 by hand
    expect(f).toContain('Average DSCR = Cash available ÷ Debt service = ₹65,76,316 ÷ ₹22,94,681 = 2.87');
    expect(f.join('\n')).not.toMatch(/undefined|NaN|Less:|Add:/);
  });

  it('offers the report’s own workbook of the case, marked as the example, its figures as numbers, no formula but the checks (D-DOC-40)', async () => {
    const c = reportExcel(DAY), h = secondRoute(), bytes = xlsxOf(c.doc, DAY);
    vi.useRealTimers(); // the readers wait on timers of their own
    const book = await workbook(bytes);
    expect(book.map((x) => x.sheet)).toEqual(c.sheets);
    expect(c.sheets.length).toBeGreaterThanOrEqual(8);
    const cells = book.flatMap((x) => x.data.flat());
    for (const n of [h.cost, h.years[0].cash, h.years[0].pat]) expect(cells.some((v) => typeof v === 'number' && Math.abs(v - n) <= within), String(n)).toBe(true);
    expect(await formulaParts(bytes)).toEqual([]);
    const text = JSON.stringify(book);
    expect(text).toContain('Meera Foods');
    expect(text).toContain('Worked example');
    expect(c.file).toBe('Project report - Meera Foods.xlsx');
  });

  it('builds whole, its formulas holding, whichever month the site is built in', () => {
    for (let m = 0; m < 24; m++) {
      const day = new Date(2026, 10 + m, 15, 12);
      vi.setSystemTime(day);
      const c = reportExcel(day);
      expect(formatProblems(c.showcase), String(m)).toEqual([]);
      for (const f of c.formulas.flatMap((g) => g.items)) {
        if (f.op === 'sum') expect(f.parts.reduce((a, b) => a + b, 0), `${m} ${f.line}`).toBe(f.result);
        if (f.op === 'less') expect(f.parts.slice(1).reduce((a, b) => a - b, f.parts[0]), `${m} ${f.line}`).toBe(f.result);
        if (f.op === 'ratio') expect(Math.abs(f.parts[0] / f.parts[1] - f.result), `${m} ${f.line}`).toBeLessThan(0.005);
      }
    }
  });
});
