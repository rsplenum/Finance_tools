/**
 * The project report's first year, month by month (TIERS, the Professional report): the twelve months from the first sale,
 * each with its sales, its costs, its profit before interest, depreciation and tax, the interest on the working-capital
 * limit, the guarantee fee, each term loan's interest paid and principal repaid, and what is left after the loans, with
 * the total since the first sale. Before tax (a year's figure, paid by the year) and before the stock and debtors built
 * at the start (the margin and the limit pay for them); the interest added to a loan in its holiday is not paid, so it is
 * left out of the cash.
 *
 * Worked twice (CLAUDE.md 15). The first route reads the report's own years: a month is its year's figure over the months
 * the year's figure runs (an expansion's business runs all twelve, its new line only from the first sale), and each loan
 * is read from its schedule (`amortization`). The second works the sales and the fixed costs again from the inputs (the
 * products, their use and their prices; the sales typed), the limit's interest from the limit and its rate, and each loan
 * in closed form (`monthsCheck`). The months must also add up to the year: the months of a year inside the window to its
 * share of the year's figure, and each loan's months of a year to the year's interest and principal. Any difference
 * withholds the months.
 */
import { amortization, type Blocked } from './dscr';
import { fyOf, runningLoanTerms, type LoanTerms, type RunningTerms } from './loan';
import { monthsCheck, runningCheck } from './dscr-check';
import { monthsOf } from './project';
import { costsOf, type Report, type ReportInput, type ReportYear } from './report';

export interface MonthFigures {
  month: string; fy: string;
  sales: number; variable: number; fixed: number; pbdit: number;
  wcInterest: number; guaranteeFee: number;
  /** The new term loan's interest paid in the month (the interest charged less any added to the loan) and principal repaid. */
  tlInterest: number; tlPrincipal: number;
  /** The loans already running (an expansion's, O3): their interest paid and principal repaid, together. */
  runningInterest: number; runningPrincipal: number;
  /** As the report's month table and picture read them: the costs (variable and fixed), the interest and fees (the limit's,
   *  the guarantee's and each term loan's), the principal repaid; the cash for the loans (before interest, less the limit's
   *  interest and the guarantee fee) against what falls due to the term loans (their interest and principal). */
  costs: number; finance: number; repaid: number; cash: number; due: number;
  /** What is left after the loans, before tax; `total`, since the first sale. */
  left: number; total: number;
}
export interface FirstYear {
  months: MonthFigures[];
  /** The twelve months added up, line by line. */
  sum: Omit<MonthFigures, 'month' | 'fy' | 'total'>;
  /** The month the total since the first sale is lowest, and that total. */
  lowest: { month: string; total: number };
  /** The month with the least left after the loans, and that figure. */
  least: { month: string; left: number };
  /** The months whose own figure is below nothing. */
  short: string[];
}

const LINES = ['sales', 'variable', 'fixed', 'pbdit', 'wcInterest', 'guaranteeFee', 'tlInterest', 'tlPrincipal', 'runningInterest', 'runningPrincipal', 'costs', 'finance', 'repaid', 'cash', 'due', 'left'] as const;
const close = (a: number, b: number) => Math.abs(a - b) <= 0.01 + 1e-9 * Math.max(Math.abs(a), Math.abs(b));
const blocked = (what: string): Blocked => ({ blocked: `The first year month by month: ${what} calculated two ways differ, so it is not shown.` });
const addMonths = (ym: string, k: number) => { const [y, m] = ym.split('-').map(Number), d = new Date(Date.UTC(y, m - 1 + k, 1)); return d.toISOString().slice(0, 7); };
const fyOfMonth = (ym: string) => { const [y, m] = ym.split('-').map(Number); return fyOf(y, m); };

/** A loan's interest paid and principal repaid by month, by its schedule and again in closed form. */
function loanMonths(t: LoanTerms, again: LoanTerms): { byMonth: Map<string, { interest: number; principal: number; charged: number }> } | Blocked {
  const a = amortization(t);
  if (!('months' in a)) return blocked('a loan\'s schedule');
  const b = new Map(monthsCheck(again).map((m) => [m.month, m]));
  const byMonth = new Map<string, { interest: number; principal: number; charged: number }>();
  for (const m of a.months) {
    const c = b.get(m.month), added = m.added ?? 0;
    if (!c || !close(m.interest - added, c.interest - c.added) || !close(m.principal, c.principal)) return blocked(`a loan's interest and principal in ${m.month}`);
    byMonth.set(m.month, { interest: m.interest - added, principal: m.principal, charged: m.interest });
  }
  return { byMonth };
}

/** The twelve months from the first sale (fewer when the report runs fewer), worked twice. */
export function firstYearMonthly(x: ReportInput, r: Report): FirstYear | Blocked {
  const expansion = x.salesBy === 'expansion', drivers = x.salesBy !== 'typed';
  const v = costsOf(x).variablePct as number, fixedFirst = costsOf(x).fixedCosts as number;
  const ys = r.years, fyIndex = new Map(ys.map((y, k) => [y.fy, k]));
  const window = Array.from({ length: 12 }, (_, k) => addMonths(r.start, k)).filter((ym) => fyIndex.has(fyOfMonth(ym)));
  // How many months a year's figure runs: an expansion's business all twelve, else the months of sales.
  const over = (y: ReportYear) => (expansion ? 12 : y.months);

  const tl = loanMonths(r.loanTerms as LoanTerms, r.loanTerms as LoanTerms);
  if ('blocked' in tl) return tl;
  const running = expansion ? ((x.running ?? []) as RunningTerms[]) : [];
  const runs: Map<string, { interest: number; principal: number; charged: number }>[] = [];
  const again = runningCheck(running);
  for (const [i, rt] of running.entries()) {
    const m = loanMonths(runningLoanTerms(rt), again[i]);
    if ('blocked' in m) return m;
    runs.push(m.byMonth);
  }
  const at = (m: Map<string, { interest: number; principal: number; charged: number }>, ym: string) => m.get(ym) ?? { interest: 0, principal: 0, charged: 0 };

  // The second route's sales and fixed costs a month, from the inputs alone.
  const u = x.utilisationPct ?? [], fullAt = expansion ? u.length - 1 : 0;
  const lineFull = !drivers ? 0 : x.products ? x.products.reduce((t, p) => t + 12 * (p.unitsMonth as number) * (p.price as number), 0) : (x.capacity as number) * (x.price as number);
  const salesAgain = (k: number) => {
    const today = !drivers || expansion ? (x.sales as number) * Math.pow(1 + (x.salesGrowthPct as number) / 100, k) : 0;
    const line = drivers ? (lineFull * Math.pow(1 + (x.priceGrowthPct as number) / 100, Math.max(0, k - fullAt)) * u[Math.min(k, u.length - 1)]) / 100 : 0;
    return (today + line) / 12;
  };
  const sh = x.fixedShape, fixedAgain = (k: number) => (fixedFirst * (sh ? sh[Math.min(k, sh.length - 1)] : Math.pow(1 + (x.fixedGrowthPct as number) / 100, k))) / 12;
  // CONV3: the year's own limit, which moves with the gap it funds.
  const wcAgain = (y: ReportYear) => (r.wcLimit > 0.5 ? (y.wcLoan * (x.wcRatePct as number)) / 100 / 12 : 0);

  const months: MonthFigures[] = [];
  let total = 0;
  for (const ym of window) {
    const fy = fyOfMonth(ym), k = fyIndex.get(fy) as number, y = ys[k];
    const sales = expansion ? (y.today as number) / 12 + (y.line as number) / y.months : y.sales / y.months;
    const fixed = y.fixed / over(y), wcInterest = y.wcInterest / y.months, guaranteeFee = y.guaranteeFee / over(y);
    if (!close(sales, salesAgain(k))) return blocked(`the sales in ${ym}`);
    if (!close(fixed, fixedAgain(k))) return blocked(`the fixed costs in ${ym}`);
    if (!close(wcInterest, wcAgain(y))) return blocked(`the interest on the limit in ${ym}`);
    const variable = (sales * v) / 100, pbdit = sales - variable - fixed;
    const t = at(tl.byMonth, ym), run = runs.map((m) => at(m, ym));
    const runningInterest = run.reduce((s, q) => s + q.interest, 0), runningPrincipal = run.reduce((s, q) => s + q.principal, 0);
    const left = pbdit - wcInterest - guaranteeFee - t.interest - t.principal - runningInterest - runningPrincipal;
    const costs = variable + fixed, finance = wcInterest + guaranteeFee + t.interest + runningInterest, repaid = t.principal + runningPrincipal;
    const cash = pbdit - wcInterest - guaranteeFee, due = t.interest + t.principal + runningInterest + runningPrincipal;
    // Each reading of the month must give the same left: by its lines, by the table's columns and by the picture's bars.
    if (!close(sales - costs - finance - repaid, left) || !close(cash - due, left)) return blocked(`the cash left in ${ym}`);
    total += left;
    months.push({ month: ym, fy, sales, variable, fixed, pbdit, wcInterest, guaranteeFee, tlInterest: t.interest, tlPrincipal: t.principal, runningInterest, runningPrincipal, costs, finance, repaid, cash, due, left, total });
  }

  // The months add up to the years: the window's months of a year to their share of the year's figure; every month of
  // the year (inside the window or not) of each loan to the year's own interest and principal.
  for (const fy of new Set(months.map((m) => m.fy))) {
    const y = ys[fyIndex.get(fy) as number], of = months.filter((m) => m.fy === fy), n = of.length, s = (f: (m: MonthFigures) => number) => of.reduce((t, m) => t + f(m), 0);
    const share = (whole: number, runs: number) => (whole * n) / runs;
    const sales = expansion ? share(y.today as number, 12) + share(y.line as number, y.months) : share(y.sales, y.months);
    if (!close(s((m) => m.sales), sales) || !close(s((m) => m.fixed), share(y.fixed, over(y))) || !close(s((m) => m.variable), (sales * v) / 100)) return blocked(`the months of ${fy} against its year`);
    if (!close(s((m) => m.wcInterest), share(y.wcInterest, y.months)) || !close(s((m) => m.guaranteeFee), share(y.guaranteeFee, over(y)))) return blocked(`the finance costs of ${fy} against its year`);
    const sales0 = monthsOf(fy).filter((ym) => ym >= r.start);
    const charged = sales0.reduce((t, ym) => t + at(tl.byMonth, ym).charged, 0), principal = monthsOf(fy).reduce((t, ym) => t + at(tl.byMonth, ym).principal, 0);
    if (!close(charged, y.tlInterestNew) || !close(principal, y.principal)) return blocked(`the term loan's months of ${fy} against its year`);
    if (runs.length) {
      const ri = monthsOf(fy).reduce((t, ym) => t + runs.reduce((q, m) => q + at(m, ym).charged, 0), 0), rp = monthsOf(fy).reduce((t, ym) => t + runs.reduce((q, m) => q + at(m, ym).principal, 0), 0);
      if (!close(ri, y.tlInterestRunning) || !close(rp, y.principalRunning)) return blocked(`the existing loans' months of ${fy} against its year`);
    }
  }

  const sum = Object.fromEntries(LINES.map((l) => [l, months.reduce((t, m) => t + m[l], 0)])) as FirstYear['sum'];
  const low = months.reduce((a, m) => (m.total < a.total ? m : a), months[0]), least = months.reduce((a, m) => (m.left < a.left ? m : a), months[0]);
  return { months, sum, lowest: { month: low.month, total: low.total }, least: { month: least.month, left: least.left }, short: months.filter((m) => m.left < -0.005).map((m) => m.month) };
}
