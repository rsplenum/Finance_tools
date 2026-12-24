/**
 * The paid papers as the policy pages say them (PAY1): each from the engine (engine/price.ts), priced plus GST as Rahul
 * has it shown, with the sum it comes to; while no GST is charged (GST1, Rahul, 13-12-2026), the price alone; and the
 * plans, Monthly, Pro and Enterprise (SUBS8, SUBS11, D-BIZ-39). The Terms, Refunds and Prices pages read these, never a price of their own.
 */
import PRICE from '../../engine/data/price.json';
import { PAID_FILES, PREVIEW_OPENS } from './doc/doc';
import { GST_CHARGED, PLAN_IDS, levelsOf, periodOf, planPriceOf, priceLine, priceOf, rupeesOf, type Gst, type PaperPrice, type PlanPrice } from '../../engine/price';

export const LIVE = PRICE.live, DAYS = PRICE.days, GST_PCT = PRICE.gst.pct, GST_ON = GST_CHARGED;
/** How every policy page says GST, in one sentence: added at its rate, or none charged until the registration (GST1). */
export const gstSaid = (on: boolean) => (on
  ? `Each price is shown before GST, which is added at ${GST_PCT}%.`
  : 'Each price is all you pay: no GST is charged, as we are not registered for GST yet.');
export const GST_SAID = gstSaid(GST_ON);
/**
 * The facts the policy pages share with checkout, each said once here (VOICE1-SITE, Batch 4): Refunds, Delivery, Prices,
 * Terms and Privacy read these, never a sentence of their own, so they cannot drift from the pay box (Downloads.tsx),
 * which `tests/price.test.ts` holds them to. GST in the pay box's own short words; what is free; and the free preview,
 * in words that hold whether a preview shows the whole document or a part of it.
 */
export const gstShort = (on: boolean) => (on ? `GST added at ${GST_PCT}%` : 'No GST added');
export const GST_SHORT = gstShort(GST_ON);
export const FREE_SAID = 'Every calculator result and document preview is free, with no sign-up required.';
export { PAID_FILES };
export const PREVIEW_SAID = `Every paid document has a free preview. Review it before you pay. ${PREVIEW_OPENS}`;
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

/** The plans (SUBS8; Monthly, SUBS11), cheapest first; GST as the file has it, or `tax`. */
export const plansAt = (tax?: Gst) => PLAN_IDS.map((p) => planPriceOf(p, tax)).filter((p): p is PlanPrice => !!p);
export const PLANS = plansAt();
/** "Monthly, for one person, ₹999 for 30 days; Pro, for one person, ₹4,999 a year; …", with the sum in all once GST is charged. */
export const planList = (plans: PlanPrice[]) => plans
  .map((p) => `${p.what}, for ${lower(p.for)}, ${priceLine(p)} ${periodOf(p)}${p.charged ? ` (₹${rupeesOf(p.total)} in all)` : ''}`).join('; ');
export const PLAN_LIST = planList(PLANS);
/** How long each plan runs from its payment: "30 days for Monthly, and 365 for Pro and Enterprise". */
export const planDays = (plans: PlanPrice[]) => {
  const by = new Map<number, string[]>();
  for (const p of plans) by.set(p.days, [...(by.get(p.days) ?? []), p.what]);
  const and = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}` : xs[0] ?? '');
  return [...by].map(([d, ws], i) => `${d}${i ? '' : ' days'} for ${and(ws)}`).reduce((a, b, i, all) => (i === all.length - 1 && i ? `${a}, and ${b}` : `${a}, ${b}`));
};
export const PLAN_DAYS = planDays(PLANS);
/**
 * The AI statement reads each plan holds, as the Worker counts them (SUBS1, SUBS11, D-BIZ-60): "Monthly, 30 in its 30
 * days; Pro, 30 a calendar month; Enterprise, 90 a calendar month, shared by its one account". Until the firm seats
 * are built (SUBS10), a plan for more than one person is one account holding every person's reads.
 */
export const readsSaid = (plans: PlanPrice[]) => plans
  .map((p) => `${p.what}, ${p.monthReads} ${p.readsBy === 'pass' ? `in its ${p.days} days` : 'a calendar month'}${p.people > 1 ? ', shared by its one account' : ''}`)
  .join('; ');
export const READS_SAID = readsSaid(PLANS);
