import type { Equation } from './report-guides';
import { TURNOVER } from '../../../engine/cma';
import { inr } from '../../../engine/util';

const rs = (n: number) => `₹${inr(n)}`;
const pct = (n: number) => `${n}%`;

/** One step of a rule worked out: a short sentence, and under it the step's equation where it has one (UX-66). */
export interface Step { say: string; eq?: Equation; /** A sibling page that owns the rest, linked under the step in one line (D-UX-453). */ see?: { text: string; href: string } }

/**
 * The turnover method walked a step at a time, A to B to C to D (Rahul, UX-66: "the user need every step of the way"):
 * the round of money, why a quarter, the need, the owner's margin, the net working capital, the limit, the shortfall.
 * One copy for every guide that works it (/cma/cc-limit/, /cma/working-capital/); every figure is the engine's.
 */
export function turnoverWalk(o: {
  /** The business's own round of money, in its words: what it buys, makes or sells, and who pays it. */
  round?: string;
  /** The business, named in the steps that turn on its own figures. Left out, the steps speak of "a business" and "the
   * business", so each can be quoted as it stands (Rahul, 20-12-2026, UX-67): /cma/cc-limit/. */
  name?: string;
  sales: number; need: number; margin: number; nwc: number; limit: number; short: number;
  /** How the net working capital adds up, when the case gives its parts. */
  nwcEq?: Equation;
}): Step[] {
  const T = TURNOVER, over = o.nwc > o.margin;
  if (!o.name) return [
    { say: `A business buys stock, makes or prepares what it sells, delivers it and waits for buyers to pay. Only then does the money come back, to buy stock again.` },
    { say: `RBI assumes that one such round takes about three months, so a business completes four of them in a year.` },
    { say: `At any time, then, one round’s money is tied up: a quarter of the year’s sales. This is the working capital the business needs.`,
      eq: { name: 'Working capital needed', op: '×', terms: [pct(T.needPct), `sales ${rs(o.sales)}`], result: rs(o.need) } },
    { say: `The bank does not lend all of it. RBI asks the business to bring ${pct(T.marginPct)} of sales from its own long-term funds. This is the margin.`,
      eq: { name: 'Margin', op: '×', terms: [pct(T.marginPct), `sales ${rs(o.sales)}`], result: rs(o.margin) } },
    { say: `What the business already brings shows on its balance sheet. Take what it will turn into cash within a year: stock, debtors, cash and other current assets. Take away all it must pay within a year: suppliers, other current liabilities and existing bank borrowing.` },
    o.nwcEq
      ? { say: `What is left is paid for with long-term money: the owner’s capital and long-term loans. This is net working capital.`, eq: o.nwcEq }
      : { say: `What is left is paid for with long-term money: the owner’s capital and long-term loans. This is net working capital, ${rs(o.nwc)}.` },
    over
      ? { say: `The business has ${rs(o.nwc)}, more than the margin, so the bank deducts the larger figure, the net working capital, from the need and lends the rest. This is the limit.`,
          eq: { name: 'Limit', op: '−', terms: [`need ${rs(o.need)}`, `net working capital ${rs(o.nwc)}`], result: rs(o.limit) } }
      : { say: `The business has ${rs(o.nwc)}, which ${o.short > 0 ? `falls ${rs(o.short)} short of` : 'covers'} the ${rs(o.margin)} margin. The bank still deducts the whole margin from the need and lends the rest. This is the limit.`,
          eq: { name: 'Limit', op: '−', terms: [`need ${rs(o.need)}`, `margin ${rs(o.margin)}`], result: rs(o.limit) } },
    ...(o.short > 0 ? [{ say: 'The owner makes up the difference with fresh capital or a long-term loan.',
      eq: { name: 'Margin short', op: '−' as const, terms: [`margin ${rs(o.margin)}`, `net working capital ${rs(o.nwc)}`], result: rs(o.short) } }] : []),
  ];
  const name = o.name;
  return [
    { say: o.round ?? '' },
    { say: `RBI takes one such round to last about three months, so ${owns(name)} year holds four of them.` },
    { say: `At any time, then, one round’s money is tied up: a quarter of the year’s sales. This is the working capital ${name} needs.`,
      eq: { name: 'Working capital needed', op: '×', terms: [pct(T.needPct), `sales ${rs(o.sales)}`], result: rs(o.need) } },
    { say: `The bank does not lend all of it. RBI asks ${name} to bring ${pct(T.marginPct)} of sales from its own money. This is the margin.`,
      eq: { name: 'Margin', op: '×', terms: [pct(T.marginPct), `sales ${rs(o.sales)}`], result: rs(o.margin) } },
    { say: `What ${name} already brings shows in its balance sheet. Take what it will turn into cash within a year: stock, debtors and cash. Take away all it must pay within a year: suppliers, other dues and the bank.` },
    o.nwcEq
      ? { say: `What is left is paid for with long-term money: ${owns(name)} capital and long-term loans. This is the net working capital.`, eq: o.nwcEq }
      : { say: `What is left is paid for with long-term money: ${owns(name)} capital and long-term loans. This is the net working capital, ${rs(o.nwc)}.` },
    over
      ? { say: `${name} has ${rs(o.nwc)}, more than the margin, so the bank deducts the larger figure, the net working capital, from the need and lends the rest. This is the limit.`,
          eq: { name: 'Limit', op: '−', terms: [`need ${rs(o.need)}`, `net working capital ${rs(o.nwc)}`], result: rs(o.limit) } }
      : { say: `${name} has ${rs(o.nwc)}, which ${o.short > 0 ? `falls ${rs(o.short)} short of` : 'covers'} the ${rs(o.margin)} margin. The bank still deducts the whole margin from the need and lends the rest. This is the limit.`,
          eq: { name: 'Limit', op: '−', terms: [`need ${rs(o.need)}`, `margin ${rs(o.margin)}`], result: rs(o.limit) } },
    ...(o.short > 0 ? [{ say: `${name} makes up the difference with fresh capital or a long-term loan.`,
      eq: { name: 'Margin short', op: '−' as const, terms: [`margin ${rs(o.margin)}`, `net working capital ${rs(o.nwc)}`], result: rs(o.short) } }] : []),
  ];
}

/** A case's type opening a sentence, a heading or a caption: "a clinic" is "A clinic". */
export const sentence = (name: string) => name.charAt(0).toUpperCase() + name.slice(1);

/** A name's possessive: "Kiran Steel Furniture’s", "Asha Traders’", never "Traders’s". */
export const owns = (name: string) => (/s$/i.test(name) ? `${name}’` : `${name}’s`);
/** The same case spoken of again: "a clinic" is then "The clinic". */
export const theOf = (name: string) => name.replace(/^an? /, 'The ');
