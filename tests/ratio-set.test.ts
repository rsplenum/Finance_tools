/**
 * The ratios a lender reads, year by year (RATIOS, engine/ratio-set.ts): one part the project report and the CMA both use.
 * Hand-worked on fictional cases only (D-BIZ-02): case R (tests/report.test.ts) and case K (tests/cma.test.ts), each
 * worked there by hand; here the new ratios of K's projection, a dash for each nil bottom, and the verdicts read as
 * `diagnose` reads them, so the page's table and the check never disagree (rule 10 of loan-cash-model).
 */
import { describe, expect, it } from 'vitest';
import { GROUPS, SET_IDS, ratioFigure, ratioRows, ratioWords, verdictWord, workYear, type Books } from '../engine/ratio-set';
import { projectReport, type Report, type ReportInput } from '../engine/report';
import { diagnose } from '../engine/ratios';
import { cma, type Cma } from '../engine/cma';
import { CASE_R } from './report.test';
import { CASE_K } from './cma.test';

const L = 100000;
const book = (o: Partial<Books> = {}): Books => ({
  fy: '2027-28', sales: 100, grossProfit: 30, ebitda: 20, coverProfit: 15, interest: 5, pbt: 10, pat: 7,
  currentAssets: 40, currentLiabilities: 20, outside: 50, termDebt: 30, netWorth: 25, tangibleWorth: 25, netBlock: 45, termLoans: 30, assets: 75, capitalEmployed: 55,
  stock: 10, stockBase: 70, debtors: 12, debtorBase: 100, creditors: 8, creditorBase: 70, ...o,
});

describe('case K’s projection, 2027-28, by hand in lakh (tests/cma.test.ts)', () => {
  // Gross profit 121 on sales 520; PBIT 65 with depreciation 9: 74; net profit 42; PBT 56 with interest 9 + 3: 68.
  // Net worth 92.8, term liabilities 47: capital employed 139.8. Total assets 296.8.
  const k = cma(CASE_K) as Cma, b = k.years[4].books, w = workYear(b);
  it('margins, returns and turnover', () => {
    expect([w.grossMarginPct, w.ebitdaMarginPct, w.netMarginPct, w.roce, w.roe].map((x) => x?.value?.toFixed(6)))
      .toEqual([(121 / 520) * 100, (74 / 520) * 100, (42 / 520) * 100, (68 / 139.8) * 100, (42 / 92.8) * 100].map((x) => x.toFixed(6)));
    expect(w.assetTurnover?.value?.toFixed(6)).toBe((520 / 296.8).toFixed(6));
    expect(b.capitalEmployed).toBeCloseTo(139.8 * L, 4);
  });
  it('the CMA reads no break-even, and its audited years are shown, never read against a benchmark', () => {
    const rows = ratioRows(k.years.map((y) => y.books), 'cma');
    expect(rows.some((r) => r.group === 'breakEven')).toBe(false);
    const cr = rows.find((r) => r.id === 'currentRatio')!;
    expect(cr.years.map((y) => [y.value?.toFixed(4), y.read])).toEqual([['1.0476', false], ['1.0968', false], ['1.1167', false], ['1.1447', true], ['1.1516', true]]);
    expect([cr.level, cr.verdict, cr.shortIn]).toEqual([1.1, 'meets', []]);
    expect(rows.find((r) => r.id === 'interestCover')?.how).toMatch(/depreciation/i);
  });
});

describe('a bottom at or below nil: a dash and the reason, never a figure', () => {
  it('each ratio says why', () => {
    const w = workYear(book({ netWorth: -5, tangibleWorth: -5, interest: 0, sales: 0, capitalEmployed: 0, termLoans: 0, currentLiabilities: 0, assets: 0, stockBase: 0, creditorBase: 0, debtorBase: 0 }));
    const none = Object.fromEntries(Object.entries(w).map(([id, x]) => [id, x?.value === undefined ? x?.none : 'a figure']));
    expect(none).toEqual({
      currentRatio: 'nothing owed within the year', debtEquity: 'tangible net worth at or below nil', tolTnw: 'tangible net worth at or below nil', interestCover: 'no interest this year',
      facr: 'term loan repaid', grossMarginPct: 'no sales', ebitdaMarginPct: 'no sales', netMarginPct: 'no sales', roce: 'capital employed at or below nil',
      roe: 'net worth at or below nil', assetTurnover: 'no assets', stockDays: 'no costs to measure the stock against', debtorDays: 'no sales',
      creditorDays: 'no purchases to measure the creditors against',
    });
    expect(workYear(book({ contribution: -1, fixedAll: 10, fixedCash: 5 })).bepPct).toEqual({ top: 10, bottom: -1, none: 'sales do not cover the variable costs' });
  });
  it('tangible net worth at or below nil falls short on debt-equity and TOL/TNW; other dashes do not', () => {
    // Net worth 5 with 5 of preliminary expenses left: the tangible net worth is nil (RATIOS fix 1); ROE still reads on 5.
    const rows = ratioRows([book(), book({ fy: '2028-29', netWorth: 5, tangibleWorth: 0, interest: 0 })], 'report');
    const of = (id: string) => rows.find((r) => r.id === id)!;
    expect([of('debtEquity').verdict, of('debtEquity').shortIn, of('tolTnw').shortIn]).toEqual(['short', ['2028-29'], ['2028-29']]);
    expect([of('interestCover').years[1].none, of('interestCover').years[1].below]).toEqual(['no interest this year', false]);
    expect(of('roe').years[1].value).toBeCloseTo(140, 9);
  });
  it('TOL/TNW and debt-equity read on the tangible net worth: 50 ÷ (25 − 5) = 2.5, 30 ÷ 20 = 1.5', () => {
    const y = workYear(book({ tangibleWorth: 20 }));
    expect([y.tolTnw?.value, y.debtEquity?.value]).toEqual([2.5, 1.5]);
    expect(y.roe?.value).toBeCloseTo(28, 9);
  });
});

describe('a figure prints on the side of its level the engine reads it (RATIOS fix 2)', () => {
  it('at most 3: 3.004 misses and prints 3.004, never 3.00; at least 1.10: 1.0996 prints 1.0996', () => {
    expect(ratioFigure({ unit: 'times', level: 3, at: 'most' }, 3.004)).toBe('3.004');
    expect(ratioFigure({ unit: 'times', level: 3, at: 'most' }, 2.996)).toBe('3.00');
    expect(ratioFigure({ unit: 'times', level: 1.1, at: 'least' }, 1.0996)).toBe('1.0996');
    expect(ratioFigure({ unit: 'times', level: 1.1, at: 'least' }, 1.1004)).toBe('1.10');
    expect(ratioFigure({ unit: 'times' }, 3.004)).toBe('3.00');
  });
});

describe('a ratio without a benchmark reads its direction only', () => {
  const at = (v: number[], months?: number[]) => ratioRows(v.map((pat, k) => book({ fy: `y${k}`, pat, ...(months ? { months: months[k] } : {}) })), 'report').find((r) => r.id === 'netMarginPct')!;
  it('reads the whole run, not its ends alone (RATIOS fix 3): 30.0, 39.8, 29.0 goes up and down', () => {
    const w = at([30, 39.8, 29]);
    expect([w.verdict, verdictWord(w.verdict)]).toEqual(['varies', 'Up and down']);
    // A dip inside the band on the way up is still rising; one past it is not.
    expect([at([10, 9.6, 12]).verdict, at([10, 9.4, 12]).verdict, at([12, 12.5, 10]).verdict, at([10, 10.4, 9.7]).verdict]).toEqual(['rising', 'varies', 'falling', 'steady']);
  });
  it('steady within 5% of the first full year, else rising or falling; one figure says nothing', () => {
    expect([at([10, 10.5]).verdict, at([10, 10.6]).verdict, at([10, 9.4]).verdict, at([10]).verdict]).toEqual(['steady', 'rising', 'falling', 'one']);
    expect(at([10, 11]).level).toBeUndefined();
  });
  it('a part first year is left out when full years follow', () => {
    expect(at([2, 10, 10.2], [3, 12, 12]).verdict).toBe('steady');
  });
});

describe('the table and the check read every benchmark alike (readings agree)', () => {
  const cases: [string, ReportInput][] = [
    ['case R', CASE_R], ['case R at 70 lakh', { ...CASE_R, sales: 7000000 }], ['case R at 30 lakh, net worth gone', { ...CASE_R, sales: 3000000 }],
    ['case R with collateral', { ...CASE_R, collateral: 1000000 }],
  ];
  for (const [name, x] of cases) it(name, () => {
    const r = projectReport(x) as Report, d = diagnose(r, x), rows = ratioRows(r.years.map((y) => y.books), 'report');
    const pairs: [string, string][] = [['currentRatio', 'currentRatio'], ['debtEquity', 'debtEquity'], ['tolTnw', 'tolTnw'], ['interestCover', 'interestCover'], ['facr', 'facr'], ['dscrLowest', 'dscr']];
    if (r.collateral) pairs.push(['securityCover', 'securityCover']);
    for (const [cid, rid] of pairs) {
      const c = d.checks.find((k) => k.id === cid), row = rows.find((k) => k.id === rid);
      if (c?.meets === undefined) continue;
      expect([name, rid, row?.verdict]).toEqual([name, rid, c.meets ? 'meets' : 'short']);
      if (!c.meets && c.fy) expect(row?.shortIn).toContain(c.fy);
    }
  });
});

describe('the set’s words', () => {
  it('every ratio has a group, a line on what it means, and its formula for each tool', () => {
    for (const id of SET_IDS) for (const tool of ['report', 'cma'] as const) {
      const w = ratioWords(id, tool);
      expect([id, tool, !!w.label, w.what.length > 20, w.how.length > 5 || (tool === 'cma' && id.startsWith('bep')) || (tool === 'cma' && id === 'cashBepPct')]).toEqual([id, tool, true, true, true]);
    }
    expect(GROUPS.map((g) => g.id)).toEqual(['solvency', 'profit', 'breakEven']);
  });
  it('interest cover keeps each tool’s profit: before interest and tax on the report, depreciation too on the CMA', () => {
    expect(ratioWords('interestCover', 'report').how).not.toMatch(/depreciation/i);
    expect(ratioWords('interestCover', 'cma').how).toMatch(/depreciation/i);
  });
});

describe('the CMA before it is told fresh or renewal (CLAUDE.md 14)', () => {
  it('reads no benchmark and assumes none: every ratio reads its direction', () => {
    const r = cma(CASE_K) as Cma, books = r.years.map((y) => y.books);
    const none = ratioRows(books, 'cma', null), fresh = ratioRows(books, 'cma', 'fresh');
    expect(none.map((w) => w.id)).toEqual(fresh.map((w) => w.id));
    expect(none.every((w) => w.level === undefined && !['meets', 'short'].includes(w.verdict) && w.years.every((y) => y.below === undefined))).toBe(true);
    expect(fresh.find((w) => w.id === 'currentRatio')?.level).toBe(1.1);
    expect(none.some((w) => w.id === 'bepPct')).toBe(false);
  });
});
