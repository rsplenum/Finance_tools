/**
 * What a paper costs (PAY1, engine/data/price.json, Rahul's prices of 27-11-2026): the price shown plus GST, the GST
 * and the sum to pay, in whole paise, as Razorpay charges. Worked twice (CLAUDE.md 12, 15): the GST on the price, added;
 * and the sum as the price times (100 + rate) / 100 in one step. The two must meet to the paisa, or no price is given,
 * and the gate shows no figure rather than one the two routes disagree on. Pure: no DOM. The site shows these figures
 * and the Worker charges them; neither works one out. The project report is priced by its level (Rahul, 28-11-2026,
 * PRICE2): a paper with `levels` is priced only at a level it names; a paper without them takes none. GST is charged
 * only while `gst.charged` is true (GST1, Rahul, 13-12-2026: off until the firm's GST registration is done): off, the
 * GST is 0, the sum to pay is the price alone, and every line says the price with no "+ GST".
 */
import PRICE from './data/price.json';
import { inr } from './util';

/** Whether GST is charged, and at what rate: the file's, unless a test asks another. */
export interface Gst { charged: boolean; pct: number }
const GST: Gst = { charged: PRICE.gst.charged, pct: PRICE.gst.pct };
/** Whether the file charges GST now (GST1). */
export const GST_CHARGED = GST.charged;

export type PaidTool = keyof typeof PRICE.papers;
interface Paper { what: string; rupees?: number; levels?: Record<string, { what: string; rupees: number }> }
const PAPERS = PRICE.papers as Record<PaidTool, Paper>;

export interface PaperPrice {
  tool: PaidTool;
  /** The paper's name, as the price list says it ("DSCR statement"). */
  what: string;
  /** The level priced, for a paper priced by level (the project report's "basic"); else absent. */
  level?: string;
  /** The price shown, before GST, in paise. */
  price: number;
  /** Whether GST is charged on it (GST1); when not, `pct` and `gst` are 0 and `total` is `price`. */
  charged: boolean;
  /** GST's rate in per cent, and its amount in paise. */
  pct: number;
  gst: number;
  /** What the borrower pays: the price and the GST, in paise. */
  total: number;
}

export const isPaid = (tool: unknown): tool is PaidTool => typeof tool === 'string' && Object.hasOwn(PRICE.papers, tool);

/** The levels a paper is priced by, lowest first ([] for a paper with one price). */
export const levelsOf = (tool: string): string[] => (isPaid(tool) ? Object.keys(PAPERS[tool].levels ?? {}) : []);

/**
 * The price of a paid tool's paper, at `level` for a paper priced by level (required: no level is guessed), or
 * undefined for a free tool, a level the file does not name, or when the two routes disagree.
 */
export function priceOf(tool: string, level?: string, tax: Gst = GST): PaperPrice | undefined {
  if (!isPaid(tool)) return undefined;
  const paper = PAPERS[tool], charged = tax.charged === true, pct = charged ? tax.pct : 0, byLevel = !!paper.levels;
  if (byLevel !== (typeof level === 'string') || (byLevel && !Object.hasOwn(paper.levels!, level!))) return undefined;
  const at = byLevel ? paper.levels![level!] : paper, sum = summed(at.rupees, charged, pct);
  return sum && { tool, what: at.what, ...(byLevel ? { level } : {}), ...sum };
}

type Sum = Pick<PaperPrice, 'price' | 'charged' | 'pct' | 'gst' | 'total'>;
/** A price in whole rupees with its GST and the sum, in paise, worked twice; undefined for a price that is not one or when the two routes part. */
function summed(rupees: unknown, charged: boolean, pct: number): Sum | undefined {
  if (typeof rupees !== 'number' || !Number.isInteger(rupees) || rupees <= 0 || !(pct >= 0 && pct < 100)) return undefined;
  const price = rupees * 100;
  // Route 1: the GST on the price in paise, to the nearest paisa, then added to the price.
  const gst = Math.round((price * pct) / 100), total = price + gst;
  // Route 2: the sum in one step: rupees times (100 + rate) is the sum in paise.
  const again = Math.round(rupees * (100 + pct));
  return total === again ? { price, charged, pct, gst, total } : undefined;
}

/**
 * Moving up a report level (D-BIZ-45, Rahul, 05-12-2026): for the same paper, within the days of its first payment, the
 * higher level costs the difference. Worked twice: the two levels' sums to pay, one less the other; and the difference in
 * rupees taken as a price of its own, with its GST. Undefined unless `to` is above `from` and the two routes meet.
 */
export function upPriceOf(tool: string, from: string, to: string, tax: Gst = GST): PaperPrice | undefined {
  const a = priceOf(tool, from, tax), b = priceOf(tool, to, tax), ls = levelsOf(tool);
  if (!a || !b || ls.indexOf(to) <= ls.indexOf(from)) return undefined;
  const levels = PAPERS[tool as PaidTool].levels!, sum = summed(levels[to].rupees - levels[from].rupees, a.charged, a.pct);
  return sum && sum.total === b.total - a.total && sum.price === b.price - a.price ? { ...b, ...sum } : undefined;
}

/** A plan (SUBS8, D-BIZ-39; SUBS11, D-BIZ-58): Monthly, Pro or Enterprise, from price.json `plans`. */
export type PlanId = keyof typeof PRICE.plans;
interface PlanFile { what: string; for: string; people: number; rupees: number; days: number; reads: number; readsBy: string; remind: number }
const PLANS = PRICE.plans as Record<PlanId, PlanFile>;
export interface PlanPrice extends Sum {
  plan: PlanId;
  /** Its name ("Pro") and who it is for ("One person"). */
  what: string;
  for: string;
  people: number;
  /** How long one payment runs, in days, and the AI statement reads a month for each person. */
  days: number;
  reads: number;
  /** The AI reads a month the whole plan holds: each person's reads for every person it is for (Enterprise's are shared). */
  monthReads: number;
  /**
   * What the reads are counted by: India's calendar month (`month`, a yearly plan), or the days each payment buys
   * (`pass`, the monthly plan), so 30 days paid hold 30 reads however the calendar falls.
   */
  readsBy: 'month' | 'pass';
  /** How many days before its end the plan says to renew it. */
  remind: number;
}
export const isPlan = (plan: unknown): plan is PlanId => typeof plan === 'string' && Object.hasOwn(PRICE.plans, plan);
/** The plans, cheapest first. */
export const PLAN_IDS = (Object.keys(PLANS) as PlanId[]).sort((a, b) => PLANS[a].rupees - PLANS[b].rupees);
/** What a plan costs, worked twice as a paper's price is; undefined for a plan the file does not name or when the routes part. */
export function planPriceOf(plan: string, tax: Gst = GST): PlanPrice | undefined {
  if (!isPlan(plan)) return undefined;
  const p = PLANS[plan], charged = tax.charged === true, sum = summed(p.rupees, charged, charged ? tax.pct : 0);
  const whole = (n: unknown) => typeof n === 'number' && Number.isInteger(n) && n > 0;
  const by = p.readsBy === 'month' || p.readsBy === 'pass' ? p.readsBy : undefined;
  return sum && whole(p.days) && whole(p.people) && whole(p.reads) && by && whole(p.remind) && p.remind < p.days
    ? { plan, what: p.what, for: p.for, people: p.people, days: p.days, reads: p.reads, monthReads: p.reads * p.people, readsBy: by, remind: p.remind, ...sum } : undefined;
}

/** How long a plan runs, said as its price is (`₹999 for 30 days`, `₹4,999 a year`): a year at 365 days, else the days (P2-15: 30 days is not a calendar month). */
export const periodOf = (p: { days: number }) => (p.days === 365 ? 'per year' : `for ${p.days} days`);

/** Whether a pass for `paid` opens `want`: the same level or one below it (price.json `up`); a paper with one price, always. */
export function opens(tool: string, paid: string | undefined, want: string | undefined): boolean {
  const ls = levelsOf(tool);
  if (!ls.length) return true;
  const a = ls.indexOf(paid ?? ''), b = ls.indexOf(want ?? '');
  return a >= 0 && b >= 0 && a >= b;
}

/** Paise as rupees for a price line: whole rupees bare ("199"), else with two places ("234.82"), Indian grouping. */
export function rupeesOf(paise: number): string {
  const r = Math.floor(paise / 100), p = paise % 100;
  return p ? `${inr(r)}.${String(p).padStart(2, '0')}` : inr(r);
}

/** "₹199 + GST", the price as Rahul has it shown (never with GST in it); "₹199" while no GST is charged (GST1). */
export const priceLine = (p: Sum) => `₹${rupeesOf(p.price)}${p.charged ? ' + GST' : ''}`;
/**
 * "₹199 + GST at 18%, ₹35.82 = ₹234.82": the whole sum, before the borrower pays it; "₹199" while no GST is
 * charged (GST1), the price being the sum.
 */
export const sumLine = (p: Sum) => (p.charged
  ? `₹${rupeesOf(p.price)} + GST at ${p.pct}%, ₹${rupeesOf(p.gst)} = ₹${rupeesOf(p.total)}`
  : `₹${rupeesOf(p.total)}`);
