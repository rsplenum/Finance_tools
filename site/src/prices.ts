/**
 * The paid papers as the policy pages say them (PAY1): each from the engine (engine/price.ts), priced plus GST as Rahul
 * has it shown, with the sum it comes to. The Terms and Refunds pages read these, never a price of their own.
 */
import PRICE from '../../engine/data/price.json';
import { levelsOf, priceLine, priceOf, rupeesOf, type PaperPrice } from '../../engine/price';

export const LIVE = PRICE.live, DAYS = PRICE.days, GST_PCT = PRICE.gst.pct;
// The project report once for each level (PRICE2), lowest first; every other paper once.
export const PAPERS = Object.keys(PRICE.papers).flatMap((t) => (levelsOf(t).length ? levelsOf(t).map((l) => priceOf(t, l)) : [priceOf(t)]))
  .filter((p): p is PaperPrice => !!p);
const lower = (t: string) => (/^[A-Z]{2}/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1));
const holds = (p: PaperPrice) => (PRICE.papers[p.tool] as { holds?: string }).holds;
const TOOLS = [...new Set(PAPERS.map((p) => p.tool))];
/** How many tools' papers are paid, as a word ("three"). */
export const HOW_MANY = ['no', 'one', 'two', 'three', 'four', 'five'][TOOLS.length] ?? String(TOOLS.length);
const priced = (p: PaperPrice) => `${priceLine(p)} (Rs. ${rupeesOf(p.total)} in all)`;
/**
 * "the DSCR statement, Rs. 199 + GST (Rs. 234.82 in all)" for each paid tool, joined as one list; the project report with
 * each level's price after its name ("Basic, Rs. 299 + GST (Rs. 352.82 in all)").
 */
export const PRICE_LIST = TOOLS.map((t) => {
  const ps = PAPERS.filter((p) => p.tool === t), head = `the ${lower(PRICE.papers[t].what)}${holds(ps[0]) ? `, with ${holds(ps[0])}` : ''}`;
  return ps[0].level ? `${head}, by its level: ${ps.map((p) => `${p.what.split(', ').pop()}, ${priced(p)}`).join(', ')}` : `${head}, ${priced(ps[0])}`;
}).join('; ');
