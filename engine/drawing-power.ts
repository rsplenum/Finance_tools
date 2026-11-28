/**
 * CMA4: drawing power from the stock and debtor statement, what a cash-credit limit lets the borrower draw today. The
 * stock less the creditors who supplied it unpaid (the supplier funds that part), less the stock margin; the debtors
 * within the lender's age, less the debtors' margin; the two together, the drawing power, and the lower of it and the
 * limit sanctioned, what may be drawn. With the balance drawn, how far it sits under or over that.
 *
 * The margins and the age are the sanction letter's, asked, never assumed (CLAUDE.md 14): engine/data/cma.json
 * `drawingPower` holds only the public examples' figures, for the hints. The creditors come off the stock before its
 * margin, as the public worked case does; a lender may take the margin first ("Neither sequence should be declared
 * universally correct", dealplexus.com), so the order is marked for review (docs/rows/CMA4.md, For Rahul).
 * Worked again apart in drawing-power-check.ts; no figure shows unless both agree.
 */
import DATA from './data/cma.json';
import { dpCheck } from './drawing-power-check';

export const DRAWING_POWER = DATA.drawingPower;

export interface DpInput {
  /** The stock as the statement values it, paid for and not. */
  stock: number;
  /** The creditors for goods in that stock, not yet paid. */
  creditors: number;
  /** The debtors within the age the lender accepts. */
  debtors: number;
  stockMarginPct: number;
  debtorMarginPct: number;
  /** The limit sanctioned. */
  limit: number;
  /** The balance drawn today; left out when not given, and then nothing is said of it. */
  drawn?: number;
}

export interface Dp {
  paidStock: number; stockMargin: number; fromStock: number;
  debtorMargin: number; fromDebtors: number;
  /** The drawing power, and what may be drawn: the lower of it and the limit. */
  power: number; draw: number;
  /** The part of the limit the statement does not support, and the drawing power beyond the limit. */
  idle: number; spare: number;
  /** Creditors beyond the stock: set against nothing here; a lender that takes them off the debtors cuts the drawing
   *  power by `beyondCut` (the debtors' share of them after its margin, at most what the debtors give). */
  beyond: number; beyondCut: number;
  /** With `drawn`: what is left to draw, or how far the balance is over what may be drawn. */
  room?: number; over?: number;
}

const amount = (x: number) => Number.isFinite(x) && x >= 0;
const pct = (x: number) => Number.isFinite(x) && x >= 0 && x <= 100;
const same = (a: number, b: number) => Math.abs(a - b) <= 0.01;

export function drawingPower(i: DpInput): Dp | { blocked: string } {
  if (![i.stock, i.creditors, i.debtors, i.limit].every(amount) || (i.drawn !== undefined && !amount(i.drawn)))
    return { blocked: 'A figure of the stock statement is below nothing.' };
  if (![i.stockMarginPct, i.debtorMarginPct].every(pct)) return { blocked: 'A margin is outside 0% to 100%.' };
  const paidStock = Math.max(0, i.stock - i.creditors);
  const stockMargin = (paidStock * i.stockMarginPct) / 100, fromStock = paidStock - stockMargin;
  const debtorMargin = (i.debtors * i.debtorMarginPct) / 100, fromDebtors = i.debtors - debtorMargin;
  const power = fromStock + fromDebtors, draw = Math.min(power, i.limit);
  const beyond = Math.max(0, i.creditors - i.stock);
  const d: Dp = {
    paidStock, stockMargin, fromStock, debtorMargin, fromDebtors, power, draw, idle: i.limit - draw, spare: power - draw,
    beyond, beyondCut: Math.min(fromDebtors, beyond - (beyond * i.debtorMarginPct) / 100),
    ...(i.drawn === undefined ? {} : i.drawn > draw ? { over: i.drawn - draw } : { room: draw - i.drawn }),
  };
  const c = dpCheck(i);
  const pairs: [string, number, number][] = [['the drawing power', d.power, c.power], ['what may be drawn', d.draw, c.draw],
    ['the stock’s part', d.fromStock, c.fromStock], ['the debtors’ part', d.fromDebtors, c.fromDebtors],
    ['the balance against it', (d.room ?? 0) - (d.over ?? 0), c.left], ['the creditors beyond the stock', d.beyondCut, c.beyondCut]];
  const off = pairs.find(([, a, b]) => !same(a, b));
  return off ? { blocked: `The two computations of ${off[0]} disagree; no figure is shown.` } : d;
}
