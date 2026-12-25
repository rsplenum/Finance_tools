/**
 * The operating check (PR-22, D-POL-88): what a full first year of sales leaves after its own costs and the owner's
 * drawings, before a rupee goes to the lender, against 1.25 times the first twelve months of instalments.
 *
 *   left = sales − variable costs − fixed costs − drawings
 *
 * Below nil the business loses money before the loan: no tenure, moratorium or growth mends that, so Make it work
 * (engine/work.ts) offers the first year's own fixes alone and the mixes (engine/solve.ts) wait. It reads the figures as
 * they are typed: the state is known from the sales and the costs, before the loan is; the instalments join once the
 * loan's terms are in. Drawings are a proprietor's; not yet typed, they are left out and said so, never taken as nil.
 *
 * Every figure is worked twice: what is left line by line and again from the break-even sales; the instalments from the
 * schedule's months and again from the closed form of the way to repay. Pure, no DOM.
 */
import SOLVE from './data/solve.json';
import { loanNeeds, runningNeeds } from './dscr';
import { afterHoliday, levelInstalment, months, runningLoanTerms, ScheduleRefused, termsOf, PERIOD_MONTHS, type LoanTerms, type RunningTerms } from './loan';
import { costsOf, firstRun, type ReportInput } from './report';

export const OPERATING = SOLVE.operating;
/** `deficit`: the year loses money before the loan; `short`: it leaves something, under the times cover of the
 * instalments; `ok`: it covers them; `open`: it leaves something and the loan's terms are not in yet. */
export type OperatingState = 'deficit' | 'short' | 'ok' | 'open';
export interface Operating {
  state: OperatingState;
  sales: number; variable: number; gross: number; fixed: number;
  /** A proprietor's drawings in the year; `drawingsOpen` while they are still to be typed. */
  drawings: number; drawingsOpen?: true;
  /** What is left before the loan: below nil, the year's loss. */
  left: number;
  /** The sales a year at which nothing is lost, at these costs; none when each sale loses money or only pays for itself. */
  breakEven?: number;
  /** The first twelve months of instalments after the moratorium, the running loans' in the same months added. */
  service?: number;
  /** `times` the instalments: what the year should leave. */
  needed?: number; times: number;
  /** What is left against the instalments, as times. */
  cover?: number;
  /** The rupees a year missing: to nil in a deficit, else to `needed`. */
  short: number;
}

const EPS = 0.01;
const isNum = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);

/** The first twelve months of instalments, from the schedule's own months; and the same in closed form. */
function firstYear(t: LoanTerms): { paid: number; again: number; window: string[] } {
  const rows = months(t).slice(t.moratoriumMonths, t.moratoriumMonths + 12), every = PERIOD_MONTHS[t.frequency];
  const count = Math.min(t.instalments, 12 / every), b = afterHoliday(t), r = t.ratePct / 1200, each = levelInstalment(t);
  // Equal principal: the instalments, and each period's interest on a balance one instalment lower than the last's.
  const again = t.style === 'equal-principal' ? count * each + r * every * (count * b - (each * count * (count - 1)) / 2) : count * each;
  return { paid: rows.reduce((a, m) => a + m.paid, 0), again, window: rows.map((m) => m.month) };
}

/** The check on the report's own inputs; none while the sales or a cost is still to come, or a second working disagrees. */
export function operatingOf(x: ReportInput): Operating | undefined {
  const sales = firstRun(x), { variablePct: v, fixedCosts: fixed } = costsOf(x);
  if (!isNum(sales) || sales <= 0 || !isNum(v) || v < 0 || !isNum(fixed) || fixed < 0) return undefined;
  const owner = x.taxBy === 'proprietor', month = x.drawingsMonth, drawings = owner && isNum(month) && month >= 0 ? 12 * month : 0;
  const variable = (sales * v) / 100, gross = sales - variable, left = gross - fixed - drawings;
  // Again: each ₹100 sold beyond the break-even leaves what its materials do not take.
  const breakEven = v < 100 ? (100 * (fixed + drawings)) / (100 - v) : undefined;
  const again = breakEven !== undefined ? ((sales - breakEven) * (100 - v)) / 100 : (sales * (100 - v)) / 100 - 12 * (fixed / 12 + drawings / 12);
  if (Math.abs(left - again) > EPS + sales * 1e-9) return undefined;
  const base = { sales, variable, gross, fixed, drawings, ...(owner && !isNum(month) ? { drawingsOpen: true as const } : {}), left, ...(breakEven !== undefined ? { breakEven } : {}), times: OPERATING.coverTimes };
  const service = serviceOf(x);
  if (service === undefined) return { ...base, state: left < -EPS ? 'deficit' : 'open', short: Math.max(0, -left) };
  const needed = OPERATING.coverTimes * service, state: OperatingState = left < -EPS ? 'deficit' : left < needed - EPS ? 'short' : 'ok';
  return { ...base, service, needed, cover: left / service, state, short: state === 'deficit' ? -left : Math.max(0, needed - left) };
}

function serviceOf(x: ReportInput): number | undefined {
  const t = termsOf(x.loan), beside = x.salesBy === 'expansion' ? x.running ?? [] : [];
  if (loanNeeds(t).length || beside.some((p) => runningNeeds(p).length)) return undefined;
  try {
    const f = firstYear(t as LoanTerms);
    if (Math.abs(f.paid - f.again) > 1 + f.paid * 1e-6) return undefined;
    let total = f.paid;
    for (const p of beside) {
      const rows = months(runningLoanTerms(p as RunningTerms)).filter((m) => f.window.includes(m.month));
      const paid = rows.reduce((a, m) => a + m.paid, 0);
      const by = rows.length ? rows[0].opening - rows[rows.length - 1].closing + rows.reduce((a, m) => a + m.interest, 0) : 0;
      if (!Number.isFinite(paid) || Math.abs(paid - by) > 1 + paid * 1e-6) return undefined;
      total += paid;
    }
    return total > 0 ? total : undefined;
  } catch (e) {
    if (e instanceof ScheduleRefused) return undefined;
    throw e;
  }
}
