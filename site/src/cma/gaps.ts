/**
 * What the books still lack before the limit is worked whole (Orchestrator 22's walk of cb2725c): a statement read and
 * confirmed left the Simple path at the turnover method alone, as drawings and the term-loan instalments due within a
 * year are in no check of the statement and so were never asked. Two lists, both from the state and the read, no figure:
 * the heads no check covers that the file did not give (asked beside the reading), and the blank heads of every audited
 * year holding some figures but not all (named on the report, with a box each): the engine works the CMA only once each
 * year it holds is whole, so an older year's blanks stop the reading as surely as the latest's (walk of cb2725c, again).
 */
import { statementOf, type CheckResult } from '../../../engine/read';
import type { HeadId, YearId } from '../../../engine/cma';
import { HEADS, columnsOf, type CmaState } from './model';

/** A few things in a sentence: "a", "a and b", "a, b and c". */
export const and = (xs: string[]) => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;

/** A head's name standing alone: "of which due within 12 months" needs its loan (as Form III names it). */
export const FULL: Record<string, string> = { ...Object.fromEntries(HEADS.map((h) => [h.id, h.label])), tlDue12: 'Term-loan instalments due within 12 months' };

/**
 * The heads no check of a year covers and the file did not give, while their statement is in the file: drawings (in no
 * statement here, kept with the profit and loss) and the instalments due within 12 months (a part of the term loans).
 */
export function unchecked(checks: Pick<CheckResult, 'heads' | 'none'>[], have: Set<string>): HeadId[] {
  const covered = new Set(checks.flatMap((c) => c.heads)), gone = new Set(checks.map((c) => c.none).filter(Boolean));
  return HEADS.map((h) => h.id as HeadId).filter((h) => !covered.has(h) && !have.has(h) && !gone.has(statementOf(h) ?? 'pl'));
}

export interface Gap { year: YearId; fy: string; heads: HeadId[] }

/**
 * Each audited year holding some figures but not all, the latest first (as a statement prints its columns), with its blank
 * heads: an empty list once every year with figures is whole; none while no audited year holds a figure.
 */
export function gapsOf(s: CmaState): Gap[] | undefined {
  const held = columnsOf(s.startYear).filter((c) => c.kind === 'audited' && HEADS.some((h) => s.figures[c.id][h.id]?.trim())).reverse();
  if (!held.length) return undefined;
  return held.map((c) => ({ year: c.id, fy: c.fy, heads: HEADS.filter((h) => !s.figures[c.id][h.id]?.trim()).map((h) => h.id as HeadId) })).filter((g) => g.heads.length);
}

/** The gaps in a few words: the heads named when every year lacks the same few, else how many. */
export const gapWords = (gaps: Gap[], name: (h: HeadId) => string, count: (n: number) => string) => {
  const same = gaps.every((g) => g.heads.join() === gaps[0].heads.join()), n = gaps.reduce((k, g) => k + g.heads.length, 0);
  return { years: and(gaps.map((g) => g.fy).reverse()), what: same && gaps[0].heads.length <= 3 ? and(gaps[0].heads.map(name)) : count(n), n };
};
