/** The schedule's first figure and its interest against an EMI's, in the screen's words. Every amount is the engine's. */
import { peakOf, shown, type Answer } from './model';

/** The first figure in the screen's words: a bullet loan pays interest until its end, and an instalment paid once is not "per month for 1 month". */
export const heroOf = (a: Answer) => {
  const ex = Boolean(a.plan.exact), peak = peakOf(a.s, a.plan), up = peak !== undefined ? `then up to ${shown(a.s.largest, ex)} in month ${peak}, the highest` : '';
  if (a.cashMost) return { label: 'The maximum loan your cash repays is', short: 'Maximum loan', figure: shown(a.cashMost.amount, ex), per: a.cashMost.per };
  if (a.cash && a.cash.left > 0) return { label: 'Still unpaid at the end', short: 'Unpaid at the end', figure: shown(a.cash.left, ex), per: `after ${a.plan.tenureMonths} months, of a loan of ${shown(a.plan.amount as number, ex)}` };
  // Level but for the rounding in the last one: said as level, never as "falling" by a few rupees.
  const two = a.s.stretches, level = two.length === 2 && two[1].from === two[1].to && Math.abs(two[1].amount - two[0].amount) < two[0].amount * 0.001;
  if ((a.kind === 'cash' || a.kind === 'negotiated') && level) return { label: 'The instalment', short: 'The instalment', figure: shown(a.s.first, ex),
    per: `per ${a.every} for ${two[0].to - two[0].from + 1} ${a.every}s, then ${shown(a.s.last, ex)} at the last` };
  if ((a.kind === 'cash' || a.kind === 'negotiated' || a.kind === 'staggered') && a.s.stretches.length > 1) return { label: 'The first instalment', short: 'First instalment', figure: shown(a.s.first, ex),
    per: up || (Math.abs(a.s.last - a.s.first) < 1 ? 'and the same at the end, with changes between' : `${a.s.last > a.s.first ? 'rising' : 'falling'} to ${shown(a.s.last, ex)} at the last`) };
  const x = a.largest === undefined && a.kind !== 'emi' && a.kind !== 'tiered' ? a.s.stretches[0] : undefined, once = x && x.to === x.from && a.s.stretches.length > 1;
  const bullet = a.kind === 'bullet' && a.s.stretches.length > 1, many = x && !once && !bullet && a.s.stretches.length > 1;
  const next = (i: number) => shown(a.s.stretches[i].amount, Boolean(a.plan.exact));
  // At 0% there is no interest to pay: the schedule is one payment of the loan, with the last instalment.
  if (bullet && !(x!.amount > 0)) return { label: 'One payment', short: 'One payment', figure: next(a.s.stretches.length - 1), per: 'at the end of the tenure' };
  const label = bullet ? 'Interest only' : a.kind === 'emi' && a.every !== 'month' ? 'The instalment' : a.hero.label;
  // A rate change, a lump sum or a second tier: the next amount and when it starts, past the last one's rounding.
  const then = !x && a.s.stretches.length > 1 && a.s.stretches[1].to > a.s.stretches[1].from ? a.s.stretches[1] : undefined;
  const after = then ? `, then ${shown(then.amount, ex)} from instalment ${then.from}` : '';
  return { label: many ? 'The instalment' : label, short: many ? a.hero.label : label, figure: a.hero.figure,
    per: bullet ? `${a.hero.per}, then ${a.s.stretches.length === 2 ? `a last payment of ${next(1)}` : 'the loan is repaid'}` : once ? (a.kind === 'equal-principal' && a.s.last < a.s.first ? `and less every ${a.every} after it` : 'and a different amount after it') : many ? `${a.hero.per.replace(' for ', ' for the first ')}, then ${a.s.stretches.length === 2 ? (a.s.stretches[1].to > a.s.stretches[1].from ? `${next(1)} per ${a.every}` : `one payment of ${next(1)}`) : 'the amount changes'}` : a.hero.per + after };
};
/** "does not fit" for one thing, "do not fit" for several: "The number of instalments" is one. */
export const notFit = (what: string) => `${what} ${/^The number|[^s]$/.test(what) ? 'does' : 'do'} not fit`;
/** What to do about a figure that does not fit: the figure that will, or its removal where none can. */
export const fitsSaid = (fits: string) => (fits.startsWith('none') ? 'Remove the lump sum, because this loan has only one instalment.' : `This will work: ${fits}.`);
/** The interest against an EMI's, all three amounts said. */
export const vsEmiSaid = (a: Answer) => {
  const exact = Boolean(a.plan.exact), own = a.s.interest, emi = a.vsEmi!.interest, d = own - emi, same = a.plan.prepay?.length || a.plan.rates?.length ? ' with the same lump sums and rate changes' : '';
  return Math.abs(d) < 0.5 ? a.vsEmi!.text : `The total interest is ${shown(own, exact)}, ${shown(Math.abs(d), exact)} ${d < 0 ? 'less' : 'more'} than the ${shown(emi, exact)} an EMI on this loan${same} would cost.`;
};
/** ", ₹x less than with EMIs" from the engine's difference, or nothing. */
export const vsShort = (a: Answer) => { const e = a.s.interest - (a.vsEmi?.interest ?? a.s.interest); return a.s.planned === 1 ? '' : Math.abs(e) < 0.5 ? ', the same as with EMIs' : `, ${shown(Math.abs(e), Boolean(a.plan.exact))} ${e < 0 ? 'less' : 'more'} than with EMIs`; };
