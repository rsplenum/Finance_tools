/**
 * The guides' calculators' sentences that set one amount against another (SAY-ALL): each is given the facts, works out
 * the need, the sum and the gap here, and says all of them, so the reader can see where a shortfall comes from.
 */
type Show = (n: number) => string;

/** The lowest year of a loan against a DSCR level: what the level asks for, what the year has, and the gap. */
export function lowestYear({ year, cash, due, level, show }: { year: number; cash: number; due: number; level: number; show: Show }): string {
  const need = level * due, gap = need - cash, at = level.toFixed(2);
  if (gap <= 0) return `Year ${year} has the lowest DSCR. A DSCR of ${at} needs ${show(need)} of cash, and the year has ${show(cash)}, so ${gap === 0 ? 'it has exactly enough' : `${show(-gap)} is to spare`}.`;
  const cut = cash > 0 ? `, or reduce its debt service of ${show(due)} by ${((1 - cash / need) * 100).toFixed(1)}%` : '';
  return `Year ${year} has ${cash > 0 ? show(cash) : 'no cash'}${cash > 0 ? ' of cash' : ''}, but a DSCR of ${at} needs ${show(need)}, so it is ${show(gap)} short. Increase the year’s cash by that much${cut}.`;
}

/** A month's surplus against what must be paid from it. */
export function monthLeft({ surplus, emi, fee, drawings, show }: { surplus: number; emi: number; fee: number; drawings: number; show: Show }): string {
  const out = Math.round(emi + fee + drawings), left = surplus - out, takes = `The EMI, the fee${drawings ? ' and the drawings' : ''}`.replace(/^The EMI, the fee$/, 'The EMI and the fee');
  if (left < 0) return `${takes} take ${show(out)} per month, but the surplus is ${surplus ? show(surplus) : 'nil'}, so the business is short by ${surplus ? show(-left) : `the full ${show(out)}`} every month. ${surplus > fee + drawings ? 'Borrow less, or take a longer tenure to lower the EMI.' : 'It must earn more before it can pay an EMI.'}`;
  return `${takes} take ${show(out)} per month out of the surplus of ${show(surplus)}, so ${left ? `${show(left)} is` : 'nothing is'} left.`;
}

/** A year's sales after the variable costs, the fixed cash costs and the loan's instalments. */
export function yearLeft({ contribution, fixed, instalments, show }: { contribution: number; fixed: number; instalments: number; show: Show }): string {
  const cash = contribution - fixed, left = cash - instalments, tail = 'Tax and drawings are not counted.';
  if (cash < 0) return `Today’s sales leave ${contribution > 0 ? show(contribution) : 'nothing'} per year after the variable costs, but the fixed cash costs are ${show(fixed)}, so the business is ${contribution > 0 ? show(-cash) : 'that much'} short${instalments ? `, and the loan instalments of ${show(instalments)} are still to be paid` : ''}. ${tail}`;
  if (!instalments) return `Today’s sales leave ${show(cash)} per year after the fixed cash costs. There are no loan instalments. ${tail}`;
  if (left < 0) return `Today’s sales leave ${cash ? show(cash) : 'nothing'} per year after the fixed cash costs, but the loan instalments are ${show(instalments)}, so the business is short by ${cash ? show(-left) : `the full ${show(instalments)}`}. ${tail}`;
  return `Today’s sales leave ${show(cash)} per year after the fixed cash costs. The loan instalments take ${show(instalments)}, so ${left ? `${show(left)} is` : 'nothing is'} left. ${tail}`;
}

/** The months a hotel falls below its break-even line, and the cash they need. `year` is the whole year's cash after the costs
 * and the EMI: a year that ends short has no busy months that can cover the lean ones. */
export function leanMonths({ short, first, last, need, year, show }: { short: number; first: string; last: string; need: number; year: number; show: Show }): string {
  const loss = `Over the whole year the costs and the EMI are ${show(-year)} more than the sales`, own = 'The owner must bring in that much, fill more rooms or raise the tariff.';
  if (short >= 12) return `Every month falls below the break-even line. ${loss}. ${own}`;
  const when = short === 1 ? `${first} falls` : `${short} months fall`, which = short === 1 ? '' : short === 2 ? `, ${first} and ${last}` : `, ${first} to ${last}`;
  if (year < 0) return `${when} below the break-even line${which}. ${loss}, so the other months do not earn enough to cover ${short === 1 ? 'it' : 'them'}. ${own}`;
  return `${when} below the break-even line${which}. ${short === 1 ? 'It leaves' : 'Together they leave'} ${show(need)} of the costs and the EMI unpaid, so the hotel must set aside that much cash from its busy months.`;
}

/** A run of months: "month 24" alone, "months 1 to 10" for more. */
export const monthsOf = ({ from, to }: { from: number; to: number }): string => (from === to ? `month ${from}` : `months ${from} to ${to}`);
