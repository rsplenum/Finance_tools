/**
 * The largest loan the cash repays (UX-128), in the screen's words: what decides it, the ways of paying set against each
 * other, what each source repays, and what would raise it. Every amount is engine/cash-most.ts's or the schedule's.
 */
import { cashMost, MOST_TAKES, mostMoves, type CashMost, type MostMove, type MostTake } from '../../../engine/cash-most';
import { count, isSchedule, repaymentSchedule, type Plan } from '../../../engine/schedule';
import { inr } from '../../../engine/util';
import { cashRow, rowSaid, streamsOf, takeWay, typedRow, WHAT_WORDS } from './cash';
import type { Facts } from './model';

/** Is the page asked for the loan itself, from the cash? */
export const findsMost = (f: Facts) => f.kind === 'cash' && f.find === 'most';
/** The way of paying the largest loan is worked for; all of the cash until another is picked. */
export const mostTake = (f: Facts): MostTake => MOST_TAKES.find((t) => t === f.take) ?? 'soonest';

export const MOST_WORDS: Record<MostTake, string> = { soonest: 'All the cash, as it comes', even: 'One equal instalment', equal: 'Equal principal' };
export interface MostSaid {
  amount: number; take: MostTake;
  /** Under the headline: how it is repaid, and by when. */
  per: string;
  /** What decides the amount, with the reader's own figures. */
  why: string;
  ranks: { take: MostTake; label: string; amount: number; why: string }[];
  sources: { label: string; what: string; worth: number }[];
  /** Said under the sources when they add up to more than the loan. */
  apart?: string;
  moves: { move: MostMove; text: string; does: string }[];
}

const money = (n: number) => `₹${inr(n)}`;
const EVERY: Record<number, [string, string]> = { 1: ['month', 'every month'], 3: ['quarter', 'every quarter'], 6: ['half year', 'every half year'], 12: ['year', 'every year'] };
const when = (x: { from: number; to: number }) => (x.from === x.to ? `month ${x.from}` : `months ${x.from} to ${x.to}`);

/** Why this much and no more: the rule and its reason, then the figures of the month or of the whole loan. */
function whyOf(p: Plan, m: CashMost, take: MostTake): string {
  const every = p.every as number, l = m.limit, [period] = EVERY[every], H = p.holidayMonths as number;
  // A cushion kept is part of the limit: a little more interest than the limit is still less than the cash shown.
  const cushion = (p.cash?.cover ?? 1) > 1, less = cushion ? ', less your cushion' : '', larger = cushion ? 'The interest on a larger loan would use up your cushion' : 'The interest on a larger loan would be more than that';
  if (l.by === 'moratorium') return `You pay the moratorium interest every month from the cash you listed for those months, so it cannot be more than that cash${less}. ${l.cash > 0 ? `You have ${money(l.cash)} in month ${l.k}. ${larger}.` : `You have no cash in month ${l.k}, so no loan can be repaid this way.`}`;
  if (l.by === 'interest') {
    const has = `You have ${l.cash > 0 ? money(l.cash) : 'no cash'} in ${when(l)}`;
    if (take === 'even') return `You pay the same instalment every ${period}, even in your weakest one, so it cannot be more than your lowest cash${less}. ${has}. The cash above that in other months is not used.`;
    if (take === 'equal') return `With equal principal the first instalments are the highest, because the interest is then charged on the full loan. None of them can be more than the cash you have for it${less}. ${has}, and that decides the loan.`;
    if (!(l.cash > 0)) return `Each ${period}’s interest must be paid from that ${period}’s cash, because unpaid interest is added to the loan and the balance grows. ${has}, so no loan can be repaid with an instalment ${EVERY[every][1]}.`;
    return `Each ${period}’s interest must be paid from that ${period}’s cash, because unpaid interest is added to the loan and the balance grows. ${has}. ${larger}, so this ${period} decides the loan, not your total cash.`;
  }
  const s = repaymentSchedule(m.plan);
  if (!isSchedule(s)) return '';
  // After the moratorium alone: the cash used, and how it splits. The three amounts add up, to the rupee.
  const after = s.rows.filter((r) => r.k > H), repaid = after.reduce((a, r) => a + r.principal + (r.prepaid ?? 0), 0), used = after.reduce((a, r) => a + r.paid + (r.prepaid ?? 0), 0);
  const added = s.base - m.amount;
  return `${after.filter((r) => r.instalment).length === 1 ? 'The one payment' : 'Every instalment'} pays the interest first, and only the rest repays the loan. ${H > 0 ? `After the moratorium your cash pays ${money(used)}` : `Your cash pays ${money(used)} in all`}${used - repaid < 0.5 ? ', and at 0% there is no interest, so all of it repays ' : `: ${money(used - repaid)} is interest and ${money(repaid)} repays `}${added >= 1 ? `the loan and the ${money(added)} of moratorium interest added to it` : 'the loan'}.`;
}

export function mostSaid(p: Plan, take: MostTake): MostSaid | undefined {
  const m = cashMost(p, take);
  if (!m) return undefined;
  // One payment in all is the same whichever way it is worked: nothing to compare.
  const ranks = (count(p) === 1 ? (['soonest'] as const) : MOST_TAKES).map((t) => { const r = t === take ? m : cashMost(p, t)!; return { take: t, label: MOST_WORDS[t], amount: r.amount, why: whyOf(r.plan, r, t) }; });
  const made = m.amount > 0 ? repaymentSchedule(m.plan) : undefined, s = made && isSchedule(made) ? made : undefined, H = p.holidayMonths as number;
  const first = s?.first ?? 0, last = s?.last ?? 0, [period] = EVERY[p.every as number];
  const per = !s ? '' : ranks.length === 1 ? `repaid by one payment of ${money(s.first)} in month ${m.ends}${H > 0 ? `, after the ${H}-month moratorium` : ''}.${H > 0 && p.holidayInterest === 'paid' && (s.rows[0]?.paid ?? 0) > 0.5 ? ' You pay the interest every month until then.' : ''}` : `repaid in ${m.ends} months${H > 0 ? `, the ${H}-month moratorium included` : ''}. The ${s.stretches.length === 1 ? `instalment is ${money(first)} per ${period}` : `first instalment is ${money(first)}${Math.abs(s.largest - first) >= 1 ? `, the highest is ${money(s.largest)}` : ''} and the last is ${money(last)}`}.`;
  const sources = m.sources.map((x, i) => { const st = p.cash!.streams[i];
    return { label: WHAT_WORDS[x.what].label, what: rowSaid({ ...cashRow(x.what), months: st.months ?? [] }, st, p.start) ?? '', worth: x.worth }; });
  const all = ranks.find((r) => r.take === 'soonest')!.amount;
  return {
    amount: m.amount, take, per, why: whyOf(m.plan, m, take), ranks, sources,
    ...(sources.length && m.total - all >= 1000 ? { apart: `In all, your cash is enough to repay ${money(Math.floor(m.total / 1000) * 1000)} with its interest. The loan is less, because in some ${period}s the cash is too little for the interest on a larger one.` } : {}),
    moves: mostMoves(p, m, take).map((move) => ({ move, ...moveWords(p, move, m.amount) })),
  };
}

/** One change that raises the loan: the button's words, and the loan after it. */
function moveWords(p: Plan, w: MostMove, now: number): { text: string; does: string } {
  const then = `The loan can then be ${money(w.amount)}${now > 0 ? `, ${money(w.amount - now)} more` : ''}.`;
  switch (w.id) {
    case 'every': return { text: `Pay one instalment ${EVERY[w.every][1]}`, does: `${then} Each instalment can then use ${w.every} months of your cash.` };
    case 'moratorium': return { text: `Start the instalments after month ${w.months}`, does: `${then} The interest until then is added to the loan, and the cash until then is not used.` };
    case 'tenure': return { text: `Repay over ${w.months} months`, does: `${then} This assumes that the last cash you listed continues for ${w.months - (p.tenureMonths as number)} more months.` };
    case 'rate': return { text: `Get the rate down to ${w.ratePct}% p.a.`, does: then };
    case 'cash': return { text: `Find ${money(w.perMonth)} more per month`, does: then };
    case 'cover': return { text: 'Keep no cushion', does: `${then} Nothing is then left for a bad month.` };
    case 'added': return { text: 'Add the moratorium interest to the loan', does: `${then} You then pay nothing until the moratorium ends.` };
  }
}

/** A change carried into the boxes, every source kept on the months it is on now. */
export function takeMove(f: Facts, p: Plan, w: MostMove): Facts {
  const rows = f.cash.filter(typedRow), H = p.holidayMonths as number, streams = streamsOf(rows, H, p.tenureMonths);
  switch (w.id) {
    case 'every': return { ...f, every: String(w.every) as Facts['every'] };
    case 'moratorium': return { ...f, holiday: String(w.months), holidayInterest: 'added', cash: rows.map((r, i) => (r.what === 'freed' || !streams[i] ? r : { ...r, from: String(streams[i]!.from) })) };
    case 'tenure': return takeWay(f, p, { id: 'tenure', months: w.months, more: w.months - (p.tenureMonths as number) });
    case 'rate': return { ...f, rate: String(w.ratePct) };
    case 'cash': return { ...f, cash: [...rows, { ...cashRow('income'), amount: inr(w.perMonth), from: String(w.from) }] };
    case 'cover': return { ...f, cover: '' };
    case 'added': return { ...f, holidayInterest: 'added' };
  }
}
