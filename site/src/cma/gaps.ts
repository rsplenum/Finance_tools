/**
 * What the books still lack before the limit is worked whole (Orchestrator 22's walk of cb2725c): a statement read and
 * confirmed left the Simple path at the turnover method alone, as drawings and the term-loan instalments due within a
 * year are in no check of the statement and so were never asked. Two lists, both from the state and the read, no figure:
 * the heads no check covers that the file did not give (asked beside the reading), and the blank heads of every audited
 * year holding some figures but not all (named on the report, with a box each): the engine works the CMA only once each
 * year it holds is whole, so an older year's blanks stop the reading as surely as the latest's (walk of cb2725c, again).
 * A figure typed that the engine refuses stays a gap, with why at its box, and the years asked are the engine's own
 * (Orchestrator 24's review of 48932ab: "-600000" left the gaps, and a wholly empty year between two was never listed).
 */
import { READ, statementOf, type CheckResult } from '../../../engine/read';
import { refuses, yearsGiven, type HeadId, type YearId } from '../../../engine/cma';
import { parseAmount } from '../../../engine/parse';
import { inr } from '../../../engine/util';
import { HEADS, amountOf, columnsOf, inputOf, type CmaState } from './model';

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

/** Why a head typed is still asked: `unread`, not read as a figure; `below`, under nil where it is never below nil. */
export type Why = 'unread' | 'below';
export interface Gap { year: YearId; fy: string; heads: HeadId[]; why: Partial<Record<HeadId, Why>> }

const HEAD = Object.fromEntries(HEADS.map((h) => [h.id, h])) as Record<HeadId, (typeof HEADS)[number]>;
/** Why the engine refuses what is typed for a head (by its own rule, `refuses`); none for a blank or a figure it takes. */
export function whyOf(h: HeadId, text: string | undefined): Why | undefined {
  if (!text?.trim()) return undefined;
  const v = amountOf(text);
  return v === undefined ? 'unread' : refuses(HEAD[h], v) ? 'below' : undefined;
}

/**
 * Each audited year the engine works from (`yearsGiven`: from the oldest holding a figure, a wholly empty year after it
 * included), the latest first (as a statement prints its columns), with its heads blank or refused: an empty list once
 * every such year is whole; none while no audited year holds a figure.
 */
export function gapsOf(s: CmaState): Gap[] | undefined {
  const given = new Set(yearsGiven(inputOf(s)));
  const held = columnsOf(s.startYear).filter((c) => c.kind === 'audited' && given.has(c.id)).reverse();
  if (!held.length) return undefined;
  return held.map((c) => {
    const row = s.figures[c.id], why: Gap['why'] = {};
    for (const h of HEADS) { const w = whyOf(h.id as HeadId, row[h.id]); if (w) why[h.id as HeadId] = w; }
    return { year: c.id, fy: c.fy, heads: HEADS.filter((h) => !row[h.id]?.trim() || why[h.id as HeadId]).map((h) => h.id as HeadId), why };
  }).filter((g) => g.heads.length);
}

const WORDS = Object.fromEntries(READ.unitChoices.map((u) => [u.mult, u.word])) as Record<number, string>;
/** The short forms the boxes read (engine/parse.ts): 18 L is 18 lakh. */
export const SHORT: Record<number, string> = { 1e3: 'K', 1e5: 'L', 1e7: 'Cr' };
/** A statement's unit in words ("lakh"), none for rupees. */
export const unitWord = (unit?: number) => (unit && unit > 1 ? WORDS[unit] : undefined);

/**
 * A figure typed bare beside a statement read in a larger unit, below one of that unit: said back in rupees, with how to
 * type it in the statement's unit (Orchestrator 24's review of 48932ab: 18 typed beside a statement in lakh stored ₹18).
 * Only the borrower's own figure, said back as typed; none for nil, a figure with its unit, or a statement in rupees.
 */
export function typedNote(text: string, unit?: number): string | undefined {
  const v = parseAmount(text, false), word = unitWord(unit);
  if (v === undefined || !word || !(v > 0 && v < unit!)) return undefined;
  const t = text.trim();
  return `₹${inr(v, Number.isInteger(v) ? 0 : 2)} as entered. The statement is in ${word}: for ${t} ${word}, type ${SHORT[unit!] ? `${t} ${SHORT[unit!]}` : `it in rupees`}.`;
}

/** The gaps in a few words: the heads named when every year lacks the same few, else how many. */
export const gapWords = (gaps: Gap[], name: (h: HeadId) => string, count: (n: number) => string) => {
  const same = gaps.every((g) => g.heads.join() === gaps[0].heads.join()), n = gaps.reduce((k, g) => k + g.heads.length, 0);
  return { years: and(gaps.map((g) => g.fy).reverse()), what: same && gaps[0].heads.length <= 3 ? and(gaps[0].heads.map(name)) : count(n), n };
};
