/**
 * The project report's fine-tuning (PAPER1): how far each slider reaches, and the few sums the tuning screen needs
 * around the engine's own answer. Pure, no DOM. A slider only asks the engine another question: `projectReport` answers
 * every value it is moved to, so nothing here is a figure of the report itself.
 */

import { LAKH } from './util';

/** The sliders' steps and reach. Each is a choice of the screen, never a lender's rule: the rules a slider must stay
 * inside (the rate's floor, the longest moratorium, the most a plant is used) are passed in from `engine/data/`. */
export const TUNE_REPORT = {
  loan: { least: LAKH, twice: 2, reach: 1.2, round: LAKH, step: 10000 },
  limit: { reach: 1.5, round: LAKH, step: 5000 },
  sales: { from: 0.5, to: 1.6, round: 10000, step: 10000, bare: LAKH },
  fixed: { from: 0.5, to: 1.5, round: 1000, step: 1000, bare: 10000 },
  variable: { from: 5, to: 95, step: 0.5 },
  cash: { round: 5 * LAKH, step: 5000 },
  unsecured: { share: 0.5, round: LAKH, least: 5 * LAKH, step: 10000 },
  collateral: { reach: 1.5, round: LAKH, least: 5 * LAKH, step: 10000 },
  rate: { step: 0.05 },
  use: { from: 20, step: 1 },
} as const;

/** A slider's least, most and step. */
export type Reach = [min: number, max: number, step: number];

/** `x` raised to the next whole `by`: 14,40,000 by a lakh is 15,00,000. */
export const upTo = (x: number, by: number): number => Math.ceil(x / by) * by;

/** The case as it stood before any tuning, in rupees and years: what the reaches are measured from. */
export interface TuneFrom { amount: number; largest: number; years: number; limit: number; limitTyped: number; sales: number; fixed: number; cash: number; collateral: number }
/** The rules a slider stays inside, each read from `engine/data/` by the caller. */
export interface TuneRules { rate: [number, number]; holidayMost: number; yearsLongest: number; useMost: number }

/**
 * How far each slider reaches for a case.
 * A loan of 18,00,000 that could go to 24,50,000: up to 24,50,000 x 1.2 = 29,40,000, the next lakh 30,00,000.
 * The largest loan counts only up to twice the loan asked, so a slider never runs to many times the case.
 */
export function reaches(c: TuneFrom, r: TuneRules): Record<string, Reach> {
  const T = TUNE_REPORT, am = c.amount || T.loan.least;
  return {
    amount: [T.loan.least, upTo(Math.max(am, Math.min(c.largest, am * T.loan.twice)) * T.loan.reach, T.loan.round), T.loan.step],
    years: [1, Math.max(r.yearsLongest, Math.ceil(c.years || 1)), 1],
    rate: [r.rate[0], r.rate[1], T.rate.step],
    holiday: [0, r.holidayMost, 1],
    wclimit: [0, upTo(Math.max(c.limit, c.limitTyped, T.limit.round) * T.limit.reach, T.limit.round), T.limit.step],
    use: [T.use.from, r.useMost, T.use.step],
    sales: [upTo(c.sales * T.sales.from, T.sales.round), upTo(c.sales * T.sales.to || T.sales.bare, T.sales.round), T.sales.step],
    fixed: [upTo(c.fixed * T.fixed.from, T.fixed.round), upTo(c.fixed * T.fixed.to || T.fixed.bare, T.fixed.round), T.fixed.step],
    variable: [T.variable.from, T.variable.to, T.variable.step],
    cash: [0, Math.max(T.cash.round, upTo(c.cash, T.cash.round)), T.cash.step],
    unsecured: [0, Math.max(T.unsecured.least, upTo(am * T.unsecured.share, T.unsecured.round)), T.unsecured.step],
    collateral: [0, Math.max(T.collateral.least, upTo(Math.max(c.collateral, am) * T.collateral.reach, T.collateral.round)), T.collateral.step],
  };
}

/**
 * A plan's use of capacity, year by year, moved so its first year reads `first`: each later year keeps its ratio to the
 * first, held at `most` unless the plan itself already went past it. To one place of a per cent.
 * 60, 70, 80 moved to 75 with a most of 90 gives 75, 87.5, 90.
 */
export function useAt(years: number[], first: number, most: number): number[] {
  const xs = years.filter((n) => Number.isFinite(n) && n > 0);
  if (!xs.length) return [first];
  return xs.map((n) => +Math.min(Math.max(most, n), n * (first / xs[0])).toFixed(1));
}

/** How many of `total` benchmarks are met when `missed` are not. */
export const metOf = (total: number, missed: number): number => total - missed;

/** What the promoters bring beyond the most they said they can, in rupees: nil within a rupee of it. */
export const aboveMost = (brings: number, most: number | undefined): number => (most !== undefined && brings > most + 1 ? brings - most : 0);

/** The share of a bad-year case the plan withstands: it holds to `at` where the case moves by `by`. Between 0 and 1. */
export const withstands = (at: number | undefined, by: number | undefined): number => (at !== undefined && by ? Math.max(0, Math.min(1, at / by)) : 0);

/** Where a reading's mark stands on its scale, 0 to 100 from the left: a benchmark that is a maximum reads from the right. */
export const markAt = (bar: number, at: 'least' | 'most'): number => (at === 'most' ? 100 - bar : bar);

/** A slider's fill, 0 to 1, for a value within its reach. */
export const fillOf = (v: number, min: number, max: number): number => (max > min ? Math.max(0, Math.min(1, (v - min) / (max - min))) : 0);

/** A longest tenure in months as whole years. */
export const yearsIn = (months: number): number => Math.round(months / 12);
