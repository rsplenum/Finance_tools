/**
 * The DSCR's ways that work, in words for Make it work's cards (site/src/MakeItWork.tsx, TWIN2): the ready plans with
 * what they cost beside the loan as typed, and the shortest that works beside a plan over whole years (D-POL-24). Every
 * figure is the engine's (engine/dscr-linked.ts, engine/dscr.ts); this file only words them. None of it goes into the
 * downloads.
 */
import { amortization } from '../../../engine/dscr';
import { dscrOptions, linkedAt, type DscrOption, type LinkTerms, type OptionId } from '../../../engine/dscr-linked';
import type { DscrCase } from '../../../engine/dscr-plan';
import { byStrain, dscrBarsOf, dscrCauseOf, dscrPartYears, type Bar, type DscrCause } from '../../../engine/mend';
import { inr } from '../../../engine/util';
import { dscrCaseOf, withInstalments, type State } from './model';
import { rupees as rs } from '../money';

export const STEP = 10000;
const per = (c: DscrCase) => (c.loan.frequency === 'quarterly' ? 3 : 1);
export function termWords(months: number): string {
  const y = Math.floor(months / 12), m = months % 12;
  return [y && `${y} year${y === 1 ? '' : 's'}`, m && `${m} month${m === 1 ? '' : 's'}`].filter(Boolean).join(' ') || '0 months';
}
/** The whole term of `k` instalments, the holiday inside it, as the tenure is asked (D-POL-20, `instalmentsIn`). */
export const termOf = (c: DscrCase, k: number) => termWords(c.loan.moratoriumMonths + k * per(c));
const typedOf = (c: DscrCase): LinkTerms => ({ amount: c.loan.amount, instalments: c.loan.instalments, ratePct: c.loan.ratePct });

/** The instalment in words, as the answer reads it (model.ts's loan line). */
function instalment(c: DscrCase, t: LinkTerms): { level: number; text: string; interest: number } | undefined {
  const a = amortization({ ...c.loan, ...t });
  if (!('months' in a)) return undefined;
  const text = c.loan.style === 'emi' ? `EMI ${rs(a.level)} a month` : c.loan.style === 'stepped' ? `${rs(a.level)} a month in the first year`
    : `Principal ${rs(a.level)} a ${c.loan.frequency === 'quarterly' ? 'quarter' : 'month'}`;
  return { level: a.level, text, interest: a.totalInterest };
}

/** The loan as typed, for the ways to stand beside. */
export interface Setup { c: DscrCase; typed: LinkTerms; typedInterest?: number }
export function setupOf(s: State): Setup | undefined {
  const c = dscrCaseOf(s);
  if (!c) return undefined;
  const typed = typedOf(c);
  return { c, typed, typedInterest: instalment(c, typed)?.interest };
}

const TITLES: Record<OptionId, string> = { longer: 'Repay over longer', own: 'Bring your own money', mix: 'Some of both' };
/** A plan over whole years carries the shortest that works when that is not whole years (F-1 point 6): its terms and term, and a line. */
export interface Least { terms: LinkTerms; term: string; line: string }
/** `bars`: the plan's own DSCR by year against the lowest year's benchmark, for a small copy of the chart (MEND1b). */
export interface OptionView { id: OptionId; title: string; terms: LinkTerms; lines: [string, string][]; more: string; extra: string; least?: Least; bars: Bar[]; level?: number }
/** The ready plans in words: what each changes and its cost beside the plan as typed; none marked best (D-UX-229), and
 * the one that strains least first (MEND1b, as the project report's plans: engine/mend.ts `dscrStrain`). */
export function optionsOf(u: Setup, most: number): OptionView[] {
  const level = u.c.target.minimum ?? u.c.target.average;
  return byStrain(u.c, dscrOptions(u.c, { most, step: STEP })).map((o: DscrOption) => {
    const i = instalment(u.c, o.terms), d = o.interest - (u.typedInterest ?? o.interest);
    return {
      id: o.id, title: TITLES[o.id], terms: o.terms,
      lines: [
        ['Repay over', termOf(u.c, o.terms.instalments)], ['The loan', rs(o.terms.amount)], ['Your own money', o.own ? rs(o.own) : 'None'],
        ['Each instalment', i?.text.replace(/^EMI /, '') ?? '–'], ['Interest over the loan', rs(o.interest)], ['Total you pay out', rs(o.paidOut)],
      ],
      more: u.typedInterest === undefined ? '' : `${rs(Math.abs(d))} ${d >= 0 ? 'more' : 'less'} interest than the loan as you typed it.`,
      // The same in a few words, for the plans' table (POL3): its column head says against what.
      extra: u.typedInterest === undefined ? '' : Math.round(d) === 0 ? 'the same' : `${rs(Math.abs(d))} ${d > 0 ? 'more' : 'less'}`,
      ...(o.least ? { least: leastOf(u, o, o.least) } : {}),
      bars: level === undefined ? [] : dscrBarsOf(o.plan.statement, level, dscrPartYears({ ...u.c.loan, ...o.terms })), ...(level !== undefined ? { level } : {}),
    };
  });
}
/** The shortest that works beside a whole-year plan: its term, its instalment and the interest it saves; banks write whole years. */
function leastOf(u: Setup, o: DscrOption, l: NonNullable<DscrOption['least']>): Least {
  const term = termOf(u.c, l.terms.instalments), i = instalment(u.c, l.terms);
  return {
    terms: l.terms, term,
    line: `Shortest that works: ${term} at ${i?.text.replace(/^EMI /, '') ?? '–'}, ${rs(o.interest - l.interest)} less interest. Banks write a tenure in whole years.`,
  };
}

/** The loan's three answers written back, as the borrower would type them. */
export function writeTerms(s: State, t: LinkTerms): State {
  return { ...s, loan: { ...withInstalments(s.loan, String(t.instalments)), amount: inr(t.amount, Number.isInteger(t.amount) ? 0 : 2), ratePct: String(Number(t.ratePct.toFixed(2))) } };
}

/** The check's head on the DSCR (MEND1b, as the project report's MEND1): the loan as asked, its DSCR by year as bars against
 * the lowest year's benchmark, and the cause of its weakest year, from the engine (engine/mend.ts); the words in words.ts
 * `MEND`. `missed` and `read` are the lender's tests as the answer's table shows them, so the two readings agree. */
export interface DscrMend { bars: Bar[]; level: number; cause?: DscrCause }
export function dscrMendOf(s: State): DscrMend | undefined {
  const u = setupOf(s), level = u?.c.target.minimum ?? u?.c.target.average;
  if (!u || level === undefined) return undefined;
  const plan = linkedAt(u.c, u.typed);
  if (!('statement' in plan)) return undefined;
  const parts = dscrPartYears(u.c.loan), cause = dscrCauseOf(plan, level, parts);
  return { bars: dscrBarsOf(plan.statement, level, parts), level, ...(cause ? { cause } : {}) };
}
