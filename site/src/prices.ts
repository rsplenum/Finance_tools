/**
 * The paid papers as the policy pages say them (PAY1): each from the engine (engine/price.ts), priced plus GST as Rahul
 * has it shown, with the sum it comes to; while no GST is charged (GST1, Rahul, 13-12-2026), the price alone; and the
 * yearly plans (SUBS8, D-BIZ-39). The Terms, Refunds and Prices pages read these, never a price of their own.
 */
import PRICE from '../../engine/data/price.json';
import { GST_CHARGED, PLAN_IDS, levelsOf, planPriceOf, priceLine, priceOf, rupeesOf, type Gst, type PaperPrice, type PlanPrice } from '../../engine/price';

export const LIVE = PRICE.live, DAYS = PRICE.days, GST_PCT = PRICE.gst.pct, GST_ON = GST_CHARGED;
/** How every policy page says GST, in one sentence: added at its rate, or none charged until the registration (GST1). */
export const gstSaid = (on: boolean) => (on
  ? `Each price is shown before GST, which is added at ${GST_PCT}%.`
  : 'Each price is all you pay: no GST is charged, as we are not registered for GST yet.');
/** The bill each payment brings (GST1): a GST invoice once registered, an invoice with no GST on it until then. */
export const invoiceSaid = (on: boolean) => (on ? 'We email you a GST invoice for each payment.' : 'We email you an invoice for each payment, with no GST on it.');
export const GST_SAID = gstSaid(GST_ON), INVOICE_SAID = invoiceSaid(GST_ON);
/** The project report once for each level (PRICE2), lowest first; every other paper once; GST as the file has it, or `tax`. */
export const papersAt = (tax?: Gst) => Object.keys(PRICE.papers).flatMap((t) => (levelsOf(t).length ? levelsOf(t).map((l) => priceOf(t, l, tax)) : [priceOf(t, undefined, tax)]))
  .filter((p): p is PaperPrice => !!p);
export const PAPERS = papersAt();
const lower = (t: string) => (/^[A-Z]{2}/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1));
const holds = (p: PaperPrice) => (PRICE.papers[p.tool] as { holds?: string }).holds;
const TOOLS = [...new Set(PAPERS.map((p) => p.tool))];
/** How many tools' papers are paid, as a word ("three"). */
export const HOW_MANY = ['no', 'one', 'two', 'three', 'four', 'five'][TOOLS.length] ?? String(TOOLS.length);
const priced = (p: PaperPrice) => (p.charged ? `${priceLine(p)} (₹${rupeesOf(p.total)} in all)` : priceLine(p));
/**
 * "the DSCR statement, ₹199 + GST (₹234.82 in all)" for each paid tool, joined as one list; the project report with
 * each level's price after its name ("Basic, ₹299 + GST (₹352.82 in all)"). With no GST charged (GST1): "the DSCR
 * statement, ₹199".
 */
export const priceList = (papers: PaperPrice[]) => TOOLS.map((t) => {
  const ps = papers.filter((p) => p.tool === t), head = `the ${lower(PRICE.papers[t].what)}${holds(ps[0]) ? `, with ${holds(ps[0])}` : ''}`;
  return ps[0].level ? `${head}, by its level: ${ps.map((p) => `${p.what.split(', ').pop()}, ${priced(p)}`).join(', ')}` : `${head}, ${priced(ps[0])}`;
}).join('; ');
export const PRICE_LIST = priceList(PAPERS);

/** The yearly plans (SUBS8), cheapest first; GST as the file has it, or `tax`. */
export const plansAt = (tax?: Gst) => PLAN_IDS.map((p) => planPriceOf(p, tax)).filter((p): p is PlanPrice => !!p);
export const PLANS = plansAt();
/** "Pro, for one person, ₹4,999 a year; Enterprise, for a firm of 3 people, ₹17,999 a year", with the sum in all once GST is charged. */
export const planList = (plans: PlanPrice[]) => plans
  .map((p) => `${p.what}, for ${lower(p.for)}, ${priceLine(p)} a year${p.charged ? ` (₹${rupeesOf(p.total)} in all)` : ''}`).join('; ');
export const PLAN_LIST = planList(PLANS);
