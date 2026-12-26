/**
 * The machinery and equipment quotations (REPORT37-W3, PR-14): each line's quantity times its price, the total, and how it
 * stands against the machinery's cost in the project. Pure, no DOM; the total is worked twice, in rupees and in paise.
 */
import { inPaise, money } from './util';

export interface Quote { item: string; vendor?: string; qty: number; price: number; ref?: string }
export interface QuotedLine extends Quote { amount: number }
export interface Quoted {
  lines: QuotedLine[]; total: number;
  /** The quotations' total less the machinery's cost typed: 0 when they agree to the rupee; undefined with no cost typed. */
  over?: number;
}
export function quoted(rows: Quote[], machinery?: number): Quoted | undefined {
  const ok = rows.filter((q) => Number.isFinite(q.qty) && q.qty > 0 && Number.isFinite(q.price) && q.price > 0);
  if (!ok.length) return undefined;
  const lines = ok.map((q) => ({ ...q, amount: q.qty * q.price })), total = lines.reduce((t, l) => t + l.amount, 0);
  if (!money(total, inPaise(lines.map((l) => l.qty * l.price)))) return undefined;
  const gap = machinery === undefined ? undefined : total - machinery;
  return { lines, total, ...(gap === undefined ? {} : { over: Math.abs(gap) < 0.5 ? 0 : gap }) };
}
