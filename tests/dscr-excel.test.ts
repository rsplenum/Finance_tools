// /dscr/excel/ (row B1-4, Archetype 3, D-BIZ-80): the showcase passes its contract; each formula the page shows, and each
// formula of its sheet cell by cell, holds on the figures it prints; every figure in its three tables and its prose agrees
// with a second computation done here from the typed facts alone, apart from the engine; and the workbook to download is
// the DSCR page's own, read back with its sheets, the case's figures as numbers and no formula but the checks (D-DOC-40).
//
// The second route, for Ravi Auto Spares (site/src/guide/cases.ts, model-worked until the owner confirms): a firm, its
// books for 2025-26 show profit before tax 16,00,000, depreciation 1,40,000 and interest 44,667 on a loan of ₹9 lakh at
// 10% over 48 months taken in July 2023 (its instalments 22 to 33 fall in that year). Profit before interest,
// depreciation and tax grows 6% a year from the books' year; depreciation stays 1,40,000. The new loan of ₹30 lakh at
// 10.5% over five years is drawn in November 2026 (the guides' month), 60 EMIs from then: five instalments in 2026-27,
// seven in 2031-32. Interest on both loans is a cost before tax; tax on a firm, 30% and 4% cess, 31.2%. Cash available =
// profit after tax + depreciation + interest; debt service = both loans' principal and interest; the average is total
// cash ÷ total debt service, never the mean of the ratios (tests/hand-dscr.ts).
import { describe, expect, it, vi } from 'vitest';
import { dscrExcel, DSCR_HREF, XLSX_HREF } from '../site/src/guide/dscr-excel';
import { formatProblems } from '../site/src/guide/format-showcase';
import { xlsxOf } from '../site/src/doc/xlsx';
import { within } from '../engine/cast';
import { formulaParts, workbook } from '../scripts/read-doc.mjs';
import { byHand, FIRM, schedule } from './hand-dscr';

const RUNNING = schedule(900000, 10, 2023, 7, 48), LOAN = schedule(3000000, 10.5, 2026, 11, 60);
const BASE = 1600000 + 140000 + 44667;
function secondRoute() {
  const years = [...LOAN.fy.keys()].map((fy, y) => {
    const nl = LOAN.fy.get(fy)!, old = RUNNING.fy.get(fy) ?? { i: 0, p: 0 };
    const pbdit = BASE * 1.06 ** (y + 1), pbt = pbdit - 140000 - nl.i - old.i, tax = FIRM(pbt), pat = pbt - tax;
    const cash = pat + 140000 + nl.i + old.i, service = nl.p + old.p + nl.i + old.i;
    return { fy, pbdit, newI: nl.i, oldI: old.i, pbt, tax, pat, cash, newP: nl.p, oldP: old.p, service, dscr: cash / service };
  });
  const sum = (f: (y: typeof years[0]) => number, ys = years) => ys.reduce((t, y) => t + f(y), 0);
  return { years, sum, average: sum((y) => y.cash) / sum((y) => y.service) };
}

const num = (t: string) => Number(t.replace(/[₹,]/g, ''));
const near = (printed: string, hand: number) => Math.abs(num(printed) - hand) <= within || `${printed} against ${hand.toFixed(2)}`;
const rowOf = (rows: string[][], label: string) => {
  const r = rows.find((x) => x[0].startsWith(label));
  if (!r) throw new Error(`no row ${label}`);
  return r.slice(1);
};

describe('/dscr/excel/: Ravi Auto Spares, the DSCR page’s own case', () => {
  it('passes the format showcase contract, with the profit, the cash available and the debt service', () => {
    const c = dscrExcel();
    expect(formatProblems(c.showcase)).toEqual([]);
    expect(c.showcase.preview.map((t) => t.tab)).toEqual(['Profit', 'Cash available', 'Debt service and DSCR']);
    expect(c.years).toEqual(['2026-27', '2027-28', '2028-29', '2029-30', '2030-31', '2031-32']);
    expect([c.showcase.download.href, c.showcase.generator.href]).toEqual([XLSX_HREF, DSCR_HREF]);
    expect(DSCR_HREF).toBe('/dscr/?example=guide-excel');
    expect(XLSX_HREF).toBe('/dscr/excel/dscr-statement-ravi-auto-spares.xlsx');
  });

  it('the books’ interest and principal are the running loan’s instalments 22 to 33, worked by hand', () => {
    const y = RUNNING.fy.get('2025-26')!;
    expect([Math.round(y.i), Math.round(y.p)]).toEqual([44667, 229249]);
    expect(Math.round(RUNNING.emi * 100) / 100).toBe(22826.33);
    expect(Math.abs(RUNNING.bal)).toBeLessThan(1e-6);
    expect(Math.abs(LOAN.bal)).toBeLessThan(1e-6);
  });

  it('each formula on the page holds on the figures it prints', () => {
    const all = dscrExcel().formulas.flatMap((g) => g.items);
    expect(all.length).toBe(7);
    for (const f of all) {
      expect([...f.parts, f.result].every(Number.isFinite), f.line).toBe(true);
      if (f.op === 'sum') expect(f.parts.reduce((a, b) => a + b, 0), f.line).toBe(f.result);
      if (f.op === 'less') expect(f.parts.slice(1).reduce((a, b) => a - b, f.parts[0]), f.line).toBe(f.result);
      if (f.op === 'ratio') expect(Math.abs(f.parts[0] / f.parts[1] - f.result), f.line).toBeLessThan(0.005);
      if (f.op === 'min') expect(Math.min(...f.parts), f.line).toBe(f.result);
    }
  });

  it('the sheet, worked cell by cell from its own formulas, gives the figures it prints', () => {
    const { sheet } = dscrExcel();
    const value = new Map<string, number>();
    for (const r of sheet.rows) r.cells.forEach((x, j) => { if (r.n > 1 && j > 0 && x.value !== '') value.set(`${sheet.cols[j]}${r.n}`, num(x.value)); });
    const ref = (s: string) => { const v = value.get(s); if (v === undefined) throw new Error(`no cell ${s}`); return v; };
    const range = (a: string, b: string) => {
      const [ca, ra] = [a[0], Number(a.slice(1))], [cb] = [b[0]];
      return sheet.cols.slice(sheet.cols.indexOf(ca), sheet.cols.indexOf(cb) + 1).map((c) => ref(`${c}${ra}`));
    };
    const evaluate = (f: string): number => {
      const fn = /^=(SUM|MIN)\(([A-Z]\d+):([A-Z]\d+)\)$/.exec(f);
      if (fn) { const xs = range(fn[2], fn[3]); return fn[1] === 'SUM' ? xs.reduce((a, b) => a + b, 0) : Math.min(...xs); }
      const div = /^=([A-Z]\d+)\/([A-Z]\d+)$/.exec(f);
      if (div) return ref(div[1]) / ref(div[2]);
      const terms = f.slice(1).match(/[+-]?[A-Z]\d+/g) ?? [];
      expect(terms.join('').replace(/^\+/, ''), f).toBe(f.slice(1));
      return terms.reduce((t, x) => (x.startsWith('-') ? t - ref(x.slice(1)) : t + ref(x.replace('+', ''))), 0);
    };
    let checked = 0;
    for (const r of sheet.rows) r.cells.forEach((x, j) => {
      if (!x.formula) return;
      const got = evaluate(x.formula), printed = num(x.value);
      if (r.n >= 13) expect(Math.abs(got - printed), `${sheet.cols[j]}${r.n} ${x.formula}`).toBeLessThan(0.005);
      else expect(got, `${sheet.cols[j]}${r.n} ${x.formula}`).toBe(printed);
      checked++;
    });
    expect(checked).toBe(11 + 4 * 6 + 6 + 2 + 7); // the totals of rows 2 to 12, four rows worked year by year, the DSCRs, the average, the lowest and the check row
  });

  it('every figure of the three tables agrees with the second route', () => {
    const c = dscrExcel(), h = secondRoute(), ys = h.years, [profit, cash, service] = c.showcase.preview.map((t) => t.rows);
    expect(ys.map((y) => y.fy)).toEqual(c.years);
    const check = (rows: string[][], lines: [string, (y: typeof ys[0]) => number][]) => {
      for (const [label, f] of lines) expect(rowOf(rows, label).map((x, k) => near(x, k < ys.length ? f(ys[k]) : h.sum(f))), label).toEqual(Array(7).fill(true));
    };
    check(profit, [['Profit before interest', (y) => y.pbdit], ['Less: depreciation', () => 140000], ['Less: interest on the new', (y) => y.newI],
      ['Less: interest on existing loans', (y) => y.oldI], ['Profit before tax', (y) => y.pbt], ['Less: tax', (y) => y.tax], ['Profit after tax', (y) => y.pat]]);
    check(cash, [['Profit after tax', (y) => y.pat], ['Add: depreciation', () => 140000], ['Add: interest on the new', (y) => y.newI],
      ['Add: interest on existing loans', (y) => y.oldI], ['Cash available (A)', (y) => y.cash]]);
    check(service, [['Instalments on the new', (y) => y.newP], ['Instalments on existing loans', (y) => y.oldP], ['Interest on the new', (y) => y.newI],
      ['Interest on existing loans', (y) => y.oldI], ['Debt service (B)', (y) => y.service]]);
    expect(rowOf(service, 'DSCR')).toEqual([...ys.map((y) => y.dscr.toFixed(2)), h.average.toFixed(2)]);
    expect([ys[1].dscr.toFixed(2), h.average.toFixed(2)]).toEqual(['1.79', '2.28']);
    // The shared hand route of the guides gives the same three answers.
    const g = byHand({ pbt: 1600000, depreciation: 140000, interestTL: 44667, other: 0, g: 0.06, tax: FIRM, running: [RUNNING], loan: LOAN });
    expect([g.average, g.lowest, g.lowestYear]).toEqual(['2.28', '1.79', '2027-28']);
  });

  it('its prose and its picture say the engine’s figures, the same as the second route', () => {
    const c = dscrExcel(), h = secondRoute(), ys = h.years;
    const rs = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;
    expect(c.name).toBe('Ravi Auto Spares');
    expect(c.typed).toEqual({ books: '2025-26', pbt: '₹16,00,000', amount: '30 lakh', rate: '10.5', tenure: '5', drawn: 'November 2026',
      running: { amount: '9 lakh', rate: '10', taken: 'July 2023', tenure: '48', lastFy: '2027-28' } });
    expect(RUNNING.fy.get('2027-28')!.p).toBeGreaterThan(0);
    expect(RUNNING.fy.get('2028-29')).toBeUndefined();
    const four = ys.slice(0, 5), mean = ys.reduce((t, y) => t + y.dscr, 0) / ys.length;
    const without = h.sum((y) => y.cash, four) / h.sum((y) => y.service, four);
    expect(c.totals).toEqual({ average: h.average.toFixed(2), lowest: '1.79', lowestFy: '2027-28', mean: mean.toFixed(2),
      cashTotal: rs(h.sum((y) => y.cash)), serviceTotal: rs(h.sum((y) => y.service)), without: { fy: '2031-32', average: without.toFixed(2) } });
    expect([c.totals.mean, c.totals.without?.average, c.totals.cashTotal, c.totals.serviceTotal]).toEqual(['2.41', '2.08', '₹96,18,505', '₹42,11,297']);
    expect(c.parts).toEqual([{ fy: '2026-27', text: 'part year, 5 of 12 instalments', dscr: ys[0].dscr.toFixed(2) }, { fy: '2031-32', text: 'part year, 7 of 12 instalments', dscr: ys[5].dscr.toFixed(2) }]);
    expect(c.partsLift).toBe(ys[0].dscr > h.average && ys[5].dscr > h.average);
    expect(c.partsLift).toBe(true);
    expect([...LOAN.fy.values()].map((v) => v.p > 0)).toEqual(Array(6).fill(true));
    expect(c.cover.map((y) => y.dscr)).toEqual(ys.map((y) => y.dscr.toFixed(2)));
    expect(c.cover.map((y, k) => [near(String(y.cash), ys[k].cash), near(String(y.due), ys[k].service)])).toEqual(Array(6).fill([true, true]));
    const f = c.formulas.flatMap((g) => g.items.map((x) => `${x.line} = ${x.formula} = ${x.working}`));
    expect(f).toContain('DSCR, 2027-28 = Cash available (A) ÷ Debt service (B) = ₹15,08,142 ÷ ₹8,42,259 = 1.79');
    expect(f).toContain('Average DSCR = Total cash available ÷ Total debt service = ₹96,18,505 ÷ ₹42,11,297 = 2.28');
    expect(f.join('\n')).not.toMatch(/undefined|NaN|Less:|Add:/);
  });

  it('offers the DSCR page’s own workbook of the case, marked as the example, its figures as numbers, no formula but the checks (D-DOC-40)', async () => {
    const c = dscrExcel(), h = secondRoute(), bytes = xlsxOf(c.doc, new Date(2026, 10, 15, 12));
    vi.useRealTimers();
    const book = await workbook(bytes);
    expect(book.map((x) => x.sheet)).toEqual(c.sheets);
    expect(c.sheets).toEqual(['Cover', 'DSCR at a glance', 'Borrower and loan particulars', 'DSCR statement', 'Sensitivity', 'Basis', 'Repayment schedule', 'Documents to submit']);
    const cells = book.flatMap((x) => x.data.flat());
    for (const n of [h.years[1].cash, h.years[1].service, h.years[0].pat]) expect(cells.some((v) => typeof v === 'number' && Math.abs(v - n) <= within), String(n)).toBe(true);
    expect(await formulaParts(bytes)).toEqual([]);
    const text = JSON.stringify(book);
    expect(text).toContain('Ravi Auto Spares');
    expect(text).toContain('Worked example');
    expect(c.file).toBe('Worked example - DSCR statement - Ravi Auto Spares.xlsx');
  });
});
