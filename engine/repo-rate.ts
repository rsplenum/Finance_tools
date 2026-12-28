/**
 * RBI's policy repo rate, from its one home (`engine/data/repo-rate.json`, row RATE-FLOOR): the floor a loan's rate is
 * read against, and the part of the going rates that moves when RBI moves it. Read it from here, never from a copy.
 */
import DATA from './data/repo-rate.json';
import { rate as RULE } from './data/ratios.json';
import { round2 } from './util';

export const REPO = DATA;
/** A rate priced over the repo rate: the repo rate plus the points banks add, % a year. */
export const overRepo = (points: number): number => round2(DATA.pct + points);
/** The repo rate in words, always at two places: `6.00%`. */
export const REPO_TEXT = `${DATA.pct.toFixed(2)}%`;
/** What is asked of a loan's rate under the repo rate, on every tool: the comparison, the reason, the one question. It never blocks. */
export const underRepo = (label: string, pct: number) => {
  const eq = `${label} ${pct}% < RBI’s repo rate ${REPO_TEXT}`, says = RULE.says, question = `Is ${pct}% right?`;
  return { eq, says, question, text: `${eq}. ${says} ${question}` };
};
