import type { Equation } from './report-guides';
import { TURNOVER } from '../../../engine/cma';
import { inr } from '../../../engine/util';

const rs = (n: number) => `₹${inr(n)}`;
const pct = (n: number) => `${n}%`;

/** One step of a rule worked out: a short sentence, and under it the step's equation where it has one (UX-66). */
export interface Step { say: string; eq?: Equation }

/**
 * The turnover method walked a step at a time, A to B to C to D (Rahul, UX-66: "the user need every step of the way"):
 * the round of money, why a quarter, the need, the owner's margin, the net working capital, the limit, the shortfall.
 * One copy for every guide that works it (/cma/cc-limit/, /cma/working-capital/); every figure is the engine's.
 */
export function turnoverWalk(o: {
  /** The business's own round of money, in its words: what it buys, makes or sells, and who pays it. */
  round: string;
  /** The business, named in the steps that turn on its own figures. */
  name: string;
  sales: number; need: number; margin: number; nwc: number; limit: number; short: number;
  /** How the net working capital adds up, when the case gives its parts. */
  nwcEq?: Equation;
}): Step[] {
  const T = TURNOVER, over = o.nwc > o.margin;
  return [
    { say: o.round },
    { say: `RBI takes one such round to last about three months, so ${owns(o.name)} year holds four of them.` },
    { say: `At any time, then, one round’s money is tied up: a quarter of the year’s sales. This is the working capital ${o.name} needs.`,
      eq: { name: 'Working capital needed', op: '×', terms: [pct(T.needPct), `sales ${rs(o.sales)}`], result: rs(o.need) } },
    { say: `The bank does not lend all of it. RBI asks ${o.name} to bring ${pct(T.marginPct)} of sales from its own money. This is the margin.`,
      eq: { name: 'Margin', op: '×', terms: [pct(T.marginPct), `sales ${rs(o.sales)}`], result: rs(o.margin) } },
    { say: `What ${o.name} already brings shows in its balance sheet. Take what it will turn into cash within a year: stock, debtors and cash. Take away all it must pay within a year: suppliers, other dues and the bank.` },
    o.nwcEq
      ? { say: `What is left is paid for with long-term money: ${owns(o.name)} capital and long-term loans. This is the net working capital.`, eq: o.nwcEq }
      : { say: `What is left is paid for with long-term money: ${owns(o.name)} capital and long-term loans. This is the net working capital, ${rs(o.nwc)}.` },
    over
      ? { say: `${o.name} has ${rs(o.nwc)}, more than the margin, so the bank takes the larger figure, the net working capital, off the need and lends the rest. This is the limit.`,
          eq: { name: 'Limit', op: '−', terms: [`need ${rs(o.need)}`, `net working capital ${rs(o.nwc)}`], result: rs(o.limit) } }
      : { say: `${o.name} has ${rs(o.nwc)}, which ${o.short > 0 ? `falls ${rs(o.short)} short of` : 'covers'} the ${rs(o.margin)} margin. The bank still takes the whole margin off the need and lends the rest. This is the limit.`,
          eq: { name: 'Limit', op: '−', terms: [`need ${rs(o.need)}`, `margin ${rs(o.margin)}`], result: rs(o.limit) } },
    ...(o.short > 0 ? [{ say: `${o.name} makes up the difference with fresh capital or a long-term loan.`,
      eq: { name: 'Margin short', op: '−' as const, terms: [`margin ${rs(o.margin)}`, `net working capital ${rs(o.nwc)}`], result: rs(o.short) } }] : []),
  ];
}

/** A name's possessive: "Kiran Steel Furniture’s", "Asha Traders’", never "Traders’s". */
export const owns = (name: string) => (/s$/i.test(name) ? `${name}’` : `${name}’s`);
