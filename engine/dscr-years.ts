/**
 * The average DSCR and the lowest year's (AIO3), from each year's cash available and debt service as a reader types them:
 * the average is total cash ÷ total debt service; the mean of the yearly ratios is worked beside it, since a spreadsheet's
 * =AVERAGE() gives that one. A year with no debt service is not counted. Worked twice: the average again as the yearly
 * ratios weighted by each year's debt service. `dueByYear` gives a term loan's debt service year by year from the
 * repayment schedule, checked by the annuity formula. Pure, no DOM; before any tax the reader has not taken off.
 */
import { repaymentSchedule, isSchedule } from './schedule';
import { emi, outstandingAfter } from './util';

export interface CashYear { cash: number; due: number }
export interface DscrYears {
  /** Each year's DSCR; undefined for a year with no debt service. */
  years: (number | undefined)[];
  cash: number; due: number;
  average: number; mean: number; lowest: number;
  /** Which year is lowest, from 0; and what lifts it to the level asked: more cash that year, or debt service this much lower (%). */
  at: number; moreCash: number; cutPct: number;
  /** The lowest year's cash above what the level needs; below nil when it falls short. */ spare: number;
}

export function dscrOver(rows: CashYear[], level: number): DscrYears | undefined {
  if (!rows.length || !(level > 0) || rows.some((y) => !Number.isFinite(y.cash) || !Number.isFinite(y.due) || y.due < 0)) return undefined;
  const years = rows.map((y) => (y.due > 0 ? y.cash / y.due : undefined)), paid = rows.filter((y) => y.due > 0);
  if (!paid.length) return undefined;
  const cash = paid.reduce((t, y) => t + y.cash, 0), due = paid.reduce((t, y) => t + y.due, 0), average = cash / due;
  const got = years.filter((x): x is number => x !== undefined), mean = got.reduce((t, x) => t + x, 0) / got.length, lowest = Math.min(...got), at = years.indexOf(lowest);
  const weighted = rows.reduce((t, y, i) => t + ((years[i] ?? 0) * y.due) / due, 0);
  if (Math.abs(weighted - average) > 1e-9 * Math.max(1, Math.abs(average))) return undefined;
  const spare = rows[at].cash - level * rows[at].due, moreCash = Math.max(0, -spare), cutPct = lowest >= level ? 0 : (1 - Math.max(0, lowest) / level) * 100;
  return { years, cash, due, average, mean, lowest, at, moreCash, cutPct, spare };
}

/** Principal and interest due in each year of a term loan on an EMI, `holiday` months of interest only first (inside the
 * tenure); undefined when the schedule and the annuity formula part by more than a rupee an instalment. */
export function dueByYear(amount: number, ratePct: number, years: number, holiday: number, start: string): number[] | undefined {
  const n = Math.round(years * 12), m = n - holiday, r = ratePct / 1200;
  if (!(amount > 0) || !(ratePct > 0) || !(holiday >= 0) || !(m > 0)) return undefined;
  const s = repaymentSchedule({ amount, ratePct, tenureMonths: n, holidayMonths: holiday, ...(holiday ? { holidayInterest: 'paid' as const } : {}), every: 1, kind: 'emi', start });
  if (!isSchedule(s)) return undefined;
  const e = emi(amount, ratePct, m), last = outstandingAfter(amount, ratePct, m, m - 1, e) * (1 + r), out: number[] = [];
  for (let y = 0; y < Math.ceil(n / 12); y++) {
    const one = s.rows.filter((x) => x.k > y * 12 && x.k <= (y + 1) * 12).reduce((t, x) => t + x.paid, 0);
    let two = 0;
    for (let k = y * 12 + 1; k <= Math.min(n, (y + 1) * 12); k++) two += k <= holiday ? amount * r : k < n ? e : last;
    if (Math.abs(one - two) > 12) return undefined;
    out.push(one);
  }
  return out;
}
