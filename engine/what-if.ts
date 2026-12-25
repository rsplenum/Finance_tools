/**
 * What if (Rahul's note on the check page, 15-11-2026: "Sensitivity Analysis — Sales / Cost / ROI"): the whole report run
 * again under each case in engine/data/report.json's `whatIf`, and read by the same benchmarks. Sales move by every
 * product's price (or the typed sales), costs by the variable share and the fixed costs together, the rate by points on
 * the term loan and the working-capital limit together: the room's own moves (engine/viable.ts), so the two agree. Each
 * run is projectReport, which checks itself; the tests work one case a second way, from a state typed by hand.
 */
import DATA from './data/report.json';
import { diagnose, levelFor, type Case as Kind, type Levels, type RatioId } from './ratios';
import { allBorrowings, breakPoints, iscr, type BreakPoints, type Iscr, type Summary } from './lender';
import type { Blocked, Needs } from './dscr';
import { withHoliday } from './loan';
import { costsOf, projectReport, type Report, type ReportInput } from './report';
import { scaled } from './viable';

export const WHAT_IF = DATA.whatIf;
type Case = (typeof DATA.whatIf.cases)[number] & { salesPct?: number; costsPct?: number; ratePoints?: number };
export interface WhatIfRow {
  id: string; label: string;
  /** The Lowest DSCR and over the loan; undefined when the case cannot be read. */
  lowest?: number; lowestFy?: string; average?: number;
  /** The average without the last year counted, when it is a part year (D-POL-25): the average meets only when both do. */
  without?: { fy: string; average: number };
  /** The average without the first part year, shown only (DSCR8 A5). */
  withoutFirst?: { fy: string; average: number };
  /** The benchmarks missed under the case; `cashShort`, the first year cash runs out, if it does. */
  misses: RatioId[]; cashShort?: string;
  /** A case that moves one thing: how far it moves it (% for sales and costs, points for the rate). */
  by?: number;
  /** The engine's reason a case cannot be worked (what it needs, or why its check withholds the figures), as it gives it:
   * the case is not worked out, never read as meeting (O21's review of 3765fd9, rule 14). */
  unworked?: string;
}

/** The input moved by one case: none of its parts left out. The working-capital limit stays as asked: a stress on the
 * plan (a scenario, retyping the plan, works it again: `reportScenariosOf`, SUBS4). */
export function moved(x: ReportInput, c: { salesPct?: number; costsPct?: number; ratePoints?: number }): ReportInput {
  let y = c.salesPct ? scaled(x, 1 + c.salesPct / 100) : x;
  if (c.costsPct) {
    const cs = costsOf(y), f = 1 + c.costsPct / 100;
    y = { ...y, variablePct: (cs.variablePct as number) * f, fixedCosts: (cs.fixedCosts as number) * f };
  }
  if (c.ratePoints) {
    const wc = (y.wcLimit ?? 0) > 0 && y.wcRatePct !== undefined;
    y = { ...y, loan: { ...y.loan, ratePct: (y.loan.ratePct as number) + c.ratePoints }, ...(wc ? { wcRatePct: (y.wcRatePct as number) + c.ratePoints } : {}) };
  }
  return y;
}

/** One case, the whole report worked again on `y` and read by the same benchmarks; the loan's first instalment and its
 * interest over the loan with it when `loanToo`, for a scenario's card (SUBS4). When it cannot be worked, the label and the
 * engine's reason, unchanged. */
export function caseRow(id: string, label: string, y: ReportInput, lv?: Levels, loanToo = false): WhatIfRow & { instalment?: number; interest?: number } {
  const r = projectReport(y);
  if ('needs' in r || 'blocked' in r) return { id, label, misses: [], unworked: 'needs' in r ? r.needs.join('; ') : r.blocked };
  const d = diagnose(r, y, 'fresh', lv);
  return {
    id, label, lowest: r.lowest?.dscr, lowestFy: r.lowest?.fy, average: r.average, misses: d.misses,
    ...(r.without ? { without: { fy: r.without.fy, average: r.without.average } } : {}),
    ...(r.withoutFirst ? { withoutFirst: { fy: r.withoutFirst.fy, average: r.withoutFirst.average } } : {}),
    ...(r.cashShort ? { cashShort: r.cashShort.first } : {}),
    ...(loanToo ? { instalment: r.firstInstalment, interest: r.loanInterest } : {}),
  };
}

/** The report as typed, then each case: the lowest and average DSCR and the benchmarks missed. Undefined when the report
 * as typed cannot be worked. */
export function whatIfTable(x: ReportInput, lv?: Levels): { typed: WhatIfRow; rows: WhatIfRow[] } | undefined {
  const base = projectReport(x);
  if ('needs' in base || 'blocked' in base) return undefined;
  const row = (id: string, label: string, y: ReportInput) => caseRow(id, label, y, lv);
  const one = (c: Case) => { const m = [c.salesPct, c.costsPct, c.ratePoints].filter((n) => n); return m.length === 1 ? { by: Math.abs(m[0] as number) } : {}; };
  return { typed: row('typed', 'As planned', x), rows: (WHAT_IF.cases as Case[]).map((c) => ({ ...row(c.id, c.label, moved(x, c)), ...one(c) })) };
}

/** Each case's lowest and average DSCR and the benchmarks it misses; undefined when the report as typed cannot be worked. */
export const whatIf = (x: ReportInput, lv?: Levels): WhatIfRow[] | undefined => whatIfTable(x, lv)?.rows;

/** A case of things going worse, as the project report's Chapter 9 works it (LIB1): the volume sold moves by `volumePct`
 * (every product's units a month, or the capacity, or the typed sales; never the price), the costs that move with sales
 * by `variablePts` points of sales, the rates by `ratePts` points on the term loan and the working-capital limit
 * together, and the first sale comes `lateMonths` later, the loan's holiday moving with it, so the first instalment still
 * falls with the first sale and the last moves later. Nothing else moves; projectReport then works the whole report again,
 * the cost of the project (the interest before the first sale), the tax, the working capital and the cash included. */
export interface WorseCase { volumePct?: number; variablePts?: number; ratePts?: number; lateMonths?: number }
export function worse(x: ReportInput, c: WorseCase): ReportInput {
  let y: ReportInput = { ...x };
  if (c.volumePct) {
    const f = 1 + c.volumePct / 100;
    if (y.products) y = { ...y, products: y.products.map((p) => (p.unitsMonth === undefined ? p : { ...p, unitsMonth: p.unitsMonth * f })) };
    else if (y.capacity !== undefined) y = { ...y, capacity: y.capacity * f };
    if (y.sales !== undefined && (y.salesBy === 'typed' || y.salesBy === 'expansion')) y = { ...y, sales: y.sales * f };
  }
  if (c.variablePts) {
    const v = costsOf(y).variablePct;
    if (v !== undefined) y = { ...y, variablePct: v + c.variablePts };
  }
  if (c.ratePts) {
    const wc = (y.wcLimit ?? 0) > 0 && y.wcRatePct !== undefined;
    y = { ...y, loan: { ...y.loan, ratePct: (y.loan.ratePct as number) + c.ratePts }, ...(wc ? { wcRatePct: (y.wcRatePct as number) + c.ratePts } : {}) };
  }
  if (c.lateMonths) {
    y = { ...withHoliday(y, (y.loan.moratoriumMonths ?? 0) + c.lateMonths), monthsToStart: (y.monthsToStart ?? 0) + c.lateMonths };
  }
  return y;
}

/**
 * DSCR8 A4, A6 on the project report: the lowest year's break points against the report's own benchmark for it (the
 * headroom in rupees, the fall in its profit, the rate rise; the tax rate is n/a, the report taxing by who the borrower
 * is), and the DSCR over all borrowings, the working-capital interest added back and counted in the service. Both run on
 * the very plan the report's DSCR is (`planInput`), through engine/lender.ts; the guarantee fee stays a cost before
 * interest there, so only the working-capital interest is counted as borrowing. Never changes the verdict. ISCR2 (D-POL-75):
 * the interest service cover on the same plan, the guarantee fee a cost before interest as above, every interest charged
 * (the term loans' and the working capital's) against the cash before it; its lowest year from the first full year of
 * sales, as the report's lowest DSCR (FIND2, D-POL-58), the part year shown and in the average.
 */
export interface LenderReadings { breaks?: BreakPoints | Needs | Blocked; allBorrowings?: Summary | Needs | Blocked; iscr?: Iscr | Needs | Blocked }
export function lenderReadings(r: Report, c: Kind = 'fresh', lv?: Levels): LenderReadings {
  const { proj, loan, def, start } = r.planInput;
  const by = new Map(r.years.map((y) => [y.fy, y]));
  const wcOnly = proj.map((p) => {
    const y = by.get(p.fy);
    return y ? { ...p, pbdit: (p.pbdit as number) - y.guaranteeFee, interestOther: y.wcInterest } : p;
  });
  const breaks = breakPoints(proj, loan, def, levelFor('dscrLowest', c, lv), start, r.partFirst ? { skip: r.partFirst.fy } : {}), all = allBorrowings(wcOnly, loan, def, start);
  const ic = iscr(wcOnly, loan, def, start, r.partFirst ? { skip: r.partFirst.fy } : {});
  return { ...(breaks ? { breaks } : {}), ...(all ? { allBorrowings: all } : {}), ...(ic ? { iscr: ic } : {}) };
}
