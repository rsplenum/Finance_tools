/**
 * What a credit officer reads first on the CMA's paper and in the notepad's At a glance: the limit assessed by both methods
 * against the one sought, the working capital behind it, every benchmark, and two charts. Drawn once, here, so the screen
 * and page 2 of the PDF are the same block (`glancePart`). Every figure is the engine's, printed in whole rupees.
 */
import { TURNOVER, type Cma } from '../../../engine/cma';
import { assessed, secondPrinted, secondYears } from '../../../engine/cma-officer';
import { inr, lakhCrore } from '../../../engine/util';
import type { Block, Cell, Table, Test } from '../doc/doc';
import type { Glance, GlanceDscr, GlancePl, Seg } from '../doc/glance';
import { chartFigure, chartHead, chartScale } from '../money';
import { ratio } from '../worked/Mend';
import type { CheckRow } from '../board-model';
import { yearName } from '../../../engine/cma';

const rs = (n: number) => `${n < 0 ? '−' : ''}₹${inr(Math.abs(n))}`, plain = (n: number) => `${n < 0 ? '−' : ''}${inr(Math.abs(n))}`;
const bare = (fy: string) => fy;
type Line = [label: string, n: number, shown?: number, total?: true];
const rows = (head: string, lines: Line[]): Table => ({ columns: [{ label: head }, { label: 'Rupees' }],
  rows: lines.map(([label, n, shown = n, total]) => ({ ...(total ? { kind: 'total' as const } : {}), cells: [{ text: label }, { text: plain(shown), figure: { value: n, kind: 'amount', decimals: 0 } } as Cell] })) });

/** The limit by both methods beside the working capital it rests on, two short tables on one line. */
export function assessedSide(r: Cma, printed: Cma): Block[] {
  const a = assessed(r), p = assessed(printed), sp = secondPrinted(printed).at(-1), y = r.years.at(-1) as Cma['years'][number], q = printed.years.at(-1) as Cma['years'][number];
  const by = a.by === 'second' ? 'second method' : 'turnover method';
  return [
    { kind: 'side', split: 2, level: true, plain: [
      { kind: 'heading', text: `Assessment of the limit, ${a.fy}` },
      { kind: 'table', table: rows('Method', [
        ['MPBF by the turnover method', a.turnover, p.turnover], ['MPBF by the second method', a.second, sp?.limit ?? p.second],
        ['Limit sought', a.sought, p.sought], [a.over > 0 ? 'Excess over the assessed MPBF' : 'Assessed MPBF', a.over > 0 ? a.over : a.limit, a.over > 0 ? p.over : p.limit, true]]) },
      { kind: 'heading', text: `Net working capital, ${a.fy}` },
      { kind: 'table', table: rows('Particulars', [
        ['Total current assets', y.currentAssets, q.currentAssets], ['Other current liabilities', a.otherCl, p.otherCl],
        ['Bank borrowing for working capital', a.sought, p.sought], ['Net working capital', y.nwc, q.nwc, true]]) },
    ] },
    { kind: 'text', small: true, text: a.by === 'second'
      ? `The turnover method’s working-capital limit exceeds ${lakhCrore(TURNOVER.maxLimit)}, so the ${by} governs.`
      : `The working-capital limit is within ${lakhCrore(TURNOVER.maxLimit)}, so the ${by} governs.` },
  ];
}

/** Every benchmark on one grid: the rupee checks first, then the ratios, each with its year. */
export function testsBlock(checks: CheckRow[]): Block[] {
  const items: Test[] = checks.filter((c) => c.verdict !== 'wait' && (c.value || c.verdict === 'misses')).map((c) => {
    const said = c.value ? c.worst.slice(c.value.length).trim().replace(/^in /, '') : c.worst.match(/\d{4}-\d{2}/)?.[0] ?? '', n = Number(c.value);
    return { label: c.label, ...(said ? { sub: said } : {}), value: c.value ?? 'Not defined', ...(c.value && Number.isFinite(n) ? { n } : {}), target: c.level, ok: c.verdict === 'meets', word: c.verdict === 'meets' ? 'Meets' : c.near ? 'Near' : 'Falls short' };
  });
  return items.length ? [{ kind: 'tests', rows: true, title: 'Benchmarks', figureName: 'Figure', targetName: 'Benchmark', items }] : [];
}

/** The gap each year, the bank's part inside it and the assessed limit as a mark; and the sales with what they become. */
export function chartsOf(r: Cma): { limit: GlanceDscr; pl: GlancePl } {
  const mpbf = new Map(r.turnover.map((t, i) => [t.fy, r.aboveLine ? (secondYears(r)[i]?.limit ?? 0) : t.limit]));
  const gaps = r.years.map((y) => ({ y, gap: y.currentAssets - y.currentLiabilities + y.f.bankWc, cap: mpbf.get(y.fy) }));
  const sg = chartScale(gaps.flatMap((g) => [g.gap, g.y.f.bankWc, g.cap])), title = 'Working-capital gap and MPBF';
  const limit: GlanceDscr = {
    title, unit: chartHead(sg), names: { cash: 'WC gap', due: 'Bank borrowing', ratio: 'Current ratio on top', level: 'Assessed MPBF', tight: 'Borrowing above the MPBF' },
    rows: gaps.map(({ y, gap, cap }) => ({ label: bare(y.fy), cash: gap, due: y.f.bankWc, cashText: chartFigure(gap, sg), dueText: chartFigure(y.f.bankWc, sg),
      ...(y.currentRatio !== undefined ? { ratio: ratio(y.currentRatio) } : {}), ...(cap !== undefined ? { mark: cap, markText: chartFigure(cap, sg), ...(y.f.bankWc > cap + 1 ? { tight: true } : {}) } : {}) })),
  };
  limit.spoken = [title, ...gaps.map(({ y, gap, cap }) => `${yearName(y.fy, y.kind)}: working-capital gap ${rs(gap)}, bank borrowing ${rs(y.f.bankWc)}${cap !== undefined ? `, assessed MPBF ${rs(cap)}` : ''}`)].join('. ');
  // The bar is the sales: other income, outside them, comes off what the depreciation and interest take.
  const other = r.years.some((y) => y.f.otherIncome > 0);
  const seg = (s: Seg, value: number) => ({ seg: s, value: Math.max(0, value) });
  const ps = chartScale(r.years.flatMap((y) => [y.f.sales, y.pbdit, y.netProfit]));
  const pl: GlancePl = {
    title: 'Sales, EBITDA and profit', unit: chartHead(ps),
    names: { sales: 'Sales', ebitda: 'EBITDA', variable: 'Materials and direct costs', fixed: 'Employees and overheads', finance: other ? 'Depreciation and interest, net of other income' : 'Depreciation and interest', tax: 'Tax', profit: 'Profit after tax' },
    rows: r.years.map((y) => ({ label: bare(y.fy), sales: y.f.sales, salesText: chartFigure(y.f.sales, ps), ebitda: y.pbdit, ebitdaText: chartFigure(y.pbdit, ps), pat: y.netProfit, patText: chartFigure(y.netProfit, ps),
      parts: [seg('variable', y.f.materials + y.f.otherDirect), seg('fixed', y.f.employees + y.f.sga), seg('finance', y.f.depreciation + y.f.wcInterest + y.f.tlInterest - y.f.otherIncome), seg('tax', y.f.tax)] })),
  };
  pl.spoken = [pl.title, ...r.years.map((y) => `${yearName(y.fy, y.kind)}: sales ${rs(y.f.sales)}, EBITDA ${rs(y.pbdit)}, profit after tax ${rs(y.netProfit)}`)].join('. ');
  return { limit, pl };
}
/** Both charts as one block: drawn in every copy, the figures under each bar. */
export function glanceCharts(r: Cma): Block {
  const { limit, pl } = chartsOf(r);
  const g: Glance = { unit: 'Rupees', dscr: limit, pl, beside: true, slim: { 'Bank borrowing': 'Borrowing', 'Assessed MPBF': 'MPBF', 'Profit after tax': 'Profit' }, spoken: [limit.spoken, pl.spoken].join('. ') };
  return { kind: 'glance', glance: g, plain: [], drawn: true };
}

