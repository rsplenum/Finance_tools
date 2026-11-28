/**
 * CMA4: drawing power from the stock and debtor statement, as the page shows it: the boxes as typed, what is still
 * needed, and the engine's figures in words and bars (engine/drawing-power.ts). No figure is worked here.
 */
import { drawingPower, DRAWING_POWER, type Dp } from '../../../engine/drawing-power';
import { inr } from '../../../engine/util';
import { amountOf } from './model';

export interface DpText { stock: string; creditors: string; debtors: string; stockMargin: string; debtorMargin: string; drawn: string }
export const BLANK_DP: DpText = { stock: '', creditors: '', debtors: '', stockMargin: '', debtorMargin: '', drawn: '' };
type Box = keyof DpText;

const [lo, hi] = DRAWING_POWER.debtorMarginPct;
/** The boxes in the order asked, the hints from the public examples only (engine/data/cma.json `drawingPower`). */
export const DP_BOXES: { id: Box; label: string; hint: string; unit: '₹' | '%'; optional?: boolean }[] = [
  { id: 'stock', label: 'Stock, as your statement values it', hint: 'Raw material, work in progress and finished goods, paid for or not.', unit: '₹' },
  { id: 'creditors', label: 'Owed to suppliers for that stock (0 if none)', hint: 'The supplier funds what is not yet paid for, so it comes off the stock.', unit: '₹' },
  { id: 'debtors', label: `Debtors under ${DRAWING_POWER.ageDays} days, or your bank’s age`, hint: 'Leave out debts older than your sanction letter allows.', unit: '₹' },
  { id: 'stockMargin', label: 'Margin on stock', hint: `From your sanction letter; often ${DRAWING_POWER.stockMarginPct}%.`, unit: '%' },
  { id: 'debtorMargin', label: 'Margin on debtors', hint: `From your sanction letter; often ${lo}% to ${hi}%.`, unit: '%' },
  { id: 'drawn', label: 'Drawn today (if you want to see the room left)', hint: 'The balance your account shows as used.', unit: '₹', optional: true },
];

const pct = (t: string) => { const c = t.replace(/%/g, '').trim(); if (!c) return undefined; const n = Number(c); return Number.isFinite(n) ? n : NaN; };
const num = (t: string) => (t.trim() ? amountOf(t) ?? NaN : undefined);
const rs = (n: number) => `₹${inr(n)}`;

export interface DpBar { key: 'stock' | 'debtors' | 'draw'; label: string; whole: number; text: string;
  /** Left to right, each on the one scale. */ parts: { key: 'unpaid' | 'margin' | 'kept' | 'idle'; n: number }[];
  under: string; tick?: { n: number; over: boolean } }
export interface DpView {
  needs: { id: Box | 'limit'; label: string }[];
  bad: Box[];
  blocked?: string;
  result?: { dp: Dp; headline: string; sub: string; bars: DpBar[]; top: number; drawn?: string; beyond?: string };
}

/** `limitText`: the limit you have today, as the page holds it (never asked again here). */
export function dpView(t: DpText, limitText: string): DpView {
  const v = { stock: num(t.stock), creditors: num(t.creditors), debtors: num(t.debtors), stockMargin: pct(t.stockMargin), debtorMargin: pct(t.debtorMargin), drawn: num(t.drawn) };
  const bad = (Object.keys(v) as Box[]).filter((k) => Number.isNaN(v[k]) || (v[k] ?? 0) < 0 || ((k === 'stockMargin' || k === 'debtorMargin') && (v[k] ?? 0) > 100));
  const typedLimit = limitText.trim() ? amountOf(limitText) : undefined, limit = typedLimit !== undefined && typedLimit >= 0 ? typedLimit : undefined;
  const boxes = DP_BOXES.filter((b) => !b.optional && v[b.id] === undefined).map((b) => ({ id: b.id, label: b.label }));
  // The power stands on the statement alone; the limit only says how much of it may be drawn (rule 14: marked with what it leaves out).
  const needs = [...boxes, ...(limit === undefined ? [{ id: 'limit' as const, label: 'The limit you have today' }] : [])];
  if (boxes.length || bad.length) return { needs, bad };
  const none = !limit, drawnN = v.drawn;
  const dp = drawingPower({ stock: v.stock!, creditors: v.creditors!, debtors: v.debtors!, stockMarginPct: v.stockMargin!, debtorMarginPct: v.debtorMargin!,
    limit: limit ?? 0, ...(drawnN !== undefined && !none ? { drawn: drawnN } : {}) });
  if ('blocked' in dp) return { needs, bad, blocked: dp.blocked };
  const headline = none ? `Your statement supports ${rs(dp.power)}` : `You may draw ${rs(dp.draw)}`;
  const sub = limit === undefined ? 'Give the limit you have today, at the top of the forms, to see how much of it you may draw.'
    : none ? 'You have no limit today: this is what a limit could let you draw.'
    : dp.spare > 0 ? `Your whole limit of ${rs(limit!)}: the statement supports ${rs(dp.spare)} more than it.`
    : dp.idle > 0 ? `Of your limit of ${rs(limit!)}: the statement does not support the other ${rs(dp.idle)}.` : `Your whole limit of ${rs(limit!)}.`;
  const stockN = v.stock!, unpaid = Math.min(v.creditors!, stockN);
  const bars: DpBar[] = [
    { key: 'stock', label: 'Stock', whole: stockN, text: rs(stockN), parts: [{ key: 'unpaid', n: unpaid }, { key: 'margin', n: dp.stockMargin }, { key: 'kept', n: dp.fromStock }],
      under: `${unpaid > 0 ? `less ${rs(unpaid)} owed to suppliers and` : 'less'} the ${v.stockMargin}% margin, ${rs(dp.stockMargin)}: ${rs(dp.fromStock)}` },
    { key: 'debtors', label: 'Debtors', whole: v.debtors!, text: rs(v.debtors!), parts: [{ key: 'margin', n: dp.debtorMargin }, { key: 'kept', n: dp.fromDebtors }],
      under: `less the ${v.debtorMargin}% margin, ${rs(dp.debtorMargin)}: ${rs(dp.fromDebtors)}` },
    { key: 'draw', label: none ? 'Drawing power' : 'Your limit', whole: none ? dp.power : limit!, text: none ? rs(dp.power) : rs(limit!),
      parts: none ? [{ key: 'kept', n: dp.power }] : [{ key: 'kept', n: dp.draw }, { key: 'idle', n: dp.idle }],
      under: none ? `${rs(dp.fromStock)} from the stock and ${rs(dp.fromDebtors)} from the debtors`
        : `drawing power ${rs(dp.power)}, ${rs(dp.fromStock)} from the stock and ${rs(dp.fromDebtors)} from the debtors`,
      ...(drawnN !== undefined && !none ? { tick: { n: drawnN, over: (dp.over ?? 0) > 0 } } : {}) },
  ];
  const drawn = drawnN === undefined || none ? undefined
    : dp.over ? `Drawn ${rs(drawnN)}: ${rs(dp.over)} over what you may draw. The bank will ask you to bring it in, or show more stock.`
    : `Drawn ${rs(drawnN)}: ${rs(dp.room ?? 0)} left to draw.`;
  const beyond = dp.beyond > 0 ? `You owe suppliers ${rs(dp.beyond)} more than the stock is worth. A lender that takes the rest off your debtors would lower this by ${rs(dp.beyondCut)}.` : undefined;
  const top = Math.max(1, stockN, v.debtors!, none ? dp.power : limit!, none ? 0 : drawnN ?? 0);
  return { needs, bad, result: { dp, headline, sub, bars, top, ...(drawn ? { drawn } : {}), ...(beyond ? { beyond } : {}) } };
}
