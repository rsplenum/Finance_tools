/**
 * The paid papers as the policy pages say them (PAY1): each from the engine (engine/price.ts), priced plus GST as Rahul
 * has it shown, with the sum it comes to. The Terms and Refunds pages read these, never a price of their own.
 */
import PRICE from '../../engine/data/price.json';
import { priceLine, priceOf, rupeesOf, type PaperPrice } from '../../engine/price';

export const LIVE = PRICE.live, DAYS = PRICE.days, GST_PCT = PRICE.gst.pct;
export const PAPERS = Object.keys(PRICE.papers).map((t) => priceOf(t)).filter((p): p is PaperPrice => !!p);
const lower = (t: string) => (/^[A-Z]{2}/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1));
const holds = (p: PaperPrice) => (PRICE.papers[p.tool] as { holds?: string }).holds;
/** How many papers are paid, as a word ("three"). */
export const HOW_MANY = ['no', 'one', 'two', 'three', 'four', 'five'][PAPERS.length] ?? String(PAPERS.length);
/** "the DSCR statement, Rs. 199 + GST (Rs. 234.82 in all)", for each paid paper, joined as one list. */
export const PRICE_LIST = PAPERS.map((p) => `the ${lower(p.what)}${holds(p) ? `, with ${holds(p)}` : ''}, ${priceLine(p)} (Rs. ${rupeesOf(p.total)} in all)`)
  .join('; ');
