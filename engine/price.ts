/**
 * What a paper costs (PAY1, engine/data/price.json, Rahul's prices of 27-11-2026): the price shown plus GST, the GST
 * and the sum to pay, in whole paise, as Razorpay charges. Worked twice (CLAUDE.md 12, 15): the GST on the price, added;
 * and the sum as the price times (100 + rate) / 100 in one step. The two must meet to the paisa, or no price is given,
 * and the gate shows no figure rather than one the two routes disagree on. Pure: no DOM. The site shows these figures
 * and the Worker charges them; neither works one out.
 */
import PRICE from './data/price.json';
import { inr } from './util';

export type PaidTool = keyof typeof PRICE.papers;

export interface PaperPrice {
  tool: PaidTool;
  /** The paper's name, as the price list says it ("DSCR statement"). */
  what: string;
  /** The price shown, before GST, in paise. */
  price: number;
  /** GST's rate in per cent, and its amount in paise. */
  pct: number;
  gst: number;
  /** What the borrower pays: the price and the GST, in paise. */
  total: number;
}

export const isPaid = (tool: unknown): tool is PaidTool => typeof tool === 'string' && Object.hasOwn(PRICE.papers, tool);

/** The price of a paid tool's paper, or undefined for a free tool or when the two routes disagree. */
export function priceOf(tool: string): PaperPrice | undefined {
  if (!isPaid(tool)) return undefined;
  const paper = PRICE.papers[tool], pct = PRICE.gst.pct;
  if (!Number.isInteger(paper.rupees) || paper.rupees <= 0 || !(pct >= 0 && pct < 100)) return undefined;
  const price = paper.rupees * 100;
  // Route 1: the GST on the price in paise, to the nearest paisa, then added to the price.
  const gst = Math.round((price * pct) / 100), total = price + gst;
  // Route 2: the sum in one step: rupees times (100 + rate) is the sum in paise.
  const again = Math.round(paper.rupees * (100 + pct));
  return total === again ? { tool, what: paper.what, price, pct, gst, total } : undefined;
}

/** Paise as rupees for a price line: whole rupees bare ("199"), else with two places ("234.82"), Indian grouping. */
export function rupeesOf(paise: number): string {
  const r = Math.floor(paise / 100), p = paise % 100;
  return p ? `${inr(r)}.${String(p).padStart(2, '0')}` : inr(r);
}

/** "Rs. 199 + GST", the price as Rahul has it shown (never with GST in it). */
export const priceLine = (p: PaperPrice) => `Rs. ${rupeesOf(p.price)} + GST`;
/** "Rs. 199 + GST at 18%, Rs. 35.82 = Rs. 234.82": the whole sum, before the borrower pays it. */
export const sumLine = (p: PaperPrice) => `Rs. ${rupeesOf(p.price)} + GST at ${p.pct}%, Rs. ${rupeesOf(p.gst)} = Rs. ${rupeesOf(p.total)}`;
