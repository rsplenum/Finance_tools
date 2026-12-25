/**
 * The loan eligibility's tuning (PAPER1): what each slider may reach, and what one move of a slider writes into the
 * case. Pure, whole rupees and whole years. A slider only asks the engine another question: `eligibility` answers every
 * value it is moved to, so nothing here is a figure of the answer.
 */

import { LAKH, round2 } from './util';

/** The sliders' steps and reach. `yearsReach` stands only where neither the case nor the loan's own rule gives a longest
 * tenure; the engine still answers, or refuses, each year asked. */
export const TUNE = { loanStep: 10000, loanReach: 1.2, loanRound: LAKH, rateReach: 3, rateStep: 0.05, emiStep: 500, emiRound: 1000, yearsReach: 40 } as const;

/** The existing EMIs of a case, in all, a month. */
export const emisInAll = (emis: (number | undefined)[]): number => emis.reduce<number>((t, x) => t + (x ?? 0), 0);

/**
 * Existing EMIs moved together to a new total: each loan keeps its share of the whole, to the rupee, and the last loan
 * with an EMI takes what is left, so the parts add to the total exactly. A loan with no EMI stays as it is.
 * 12,000 + 8,000 + 5,000 moved to 10,000 gives 4,800 + 3,200 + 2,000.
 */
export function spreadEmis(was: (number | undefined)[], total: number): (number | undefined)[] {
  const all = emisInAll(was), last = was.map((x) => (x ?? 0) > 0).lastIndexOf(true);
  if (!(all > 0) || last < 0) return was.slice();
  const to = Math.max(0, Math.min(all, Math.round(total)));
  let left = to;
  return was.map((x, k) => {
    if (!((x ?? 0) > 0)) return x;
    const part = k === last ? left : Math.min(left, Math.round(((x as number) * to) / all));
    left -= part;
    return part;
  });
}

/** How far the loan's slider reaches: past the larger of the loan in mind and the maximum loan, up to the next lakh. */
export const loanTop = (wanted: number | undefined, largest: number): number =>
  Math.max(2 * TUNE.loanStep, Math.ceil((Math.max(wanted ?? 0, largest) * TUNE.loanReach) / TUNE.loanRound) * TUNE.loanRound);

/** How far the tenure's slider reaches, in whole years: the engine's longest tenure for the case, else the loan's own
 * longest, else `yearsReach`. */
export const yearsTop = (longestMonths: number | undefined, ruleYears: number | undefined): number =>
  (longestMonths ?? 0) >= 12 ? Math.floor((longestMonths as number) / 12) : ruleYears ?? TUNE.yearsReach;

/** How far the affordable EMI's slider reaches: twice what was typed, or the surplus for a new EMI up to the next thousand. */
export const affordTop = (afford: number, room: number): number => Math.max(afford * 2, Math.ceil(room / TUNE.emiRound) * TUNE.emiRound);

/** A rate from the slider, to two places of a per cent. */
export const rateOf = (v: number): number => round2(v);
