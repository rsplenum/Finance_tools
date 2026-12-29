/**
 * An arrangement on the cockpit (REPORT37-W4, PR-25 and PR-28): the figures no slider holds, and the eight sliders over them.
 * A stance, a pinned version, a way to repay and a slider all become one, so the ratios, the cushion and "Use these changes"
 * read one thing. Nothing here works out a figure: the engine sets a stance on the sliders (engine/officer.ts), and a figure
 * is written as the answers hold it (model.ts `put`), read back by the same.
 */
import { AS_TYPED, salesByPrice, type Levers } from '../../../engine/plan';
import { PERIOD_MONTHS, emisOf } from '../../../engine/loan';
import type { OnLevers } from '../../../engine/officer';
import type { Change } from '../../../engine/work';
import { brief } from '../desk/inputs';
import { rupees } from '../money';
import { MONEY_KEYS, REPAYMENT_CHOICES, WRITES, amountOf, applyPlan, applyWay, get, inputOf, productKey, put, same, usesOf, wcByOf, type Key, type PlanChange, type ReportState } from './model';

export interface Write { key: Key; now: string }
export interface Arranged { over: Write[]; lv: Levers }
/** A pinned arrangement: every figure the cockpit can set, as the answers held it, so it reads the same after the plan moves. */
export interface Version { id: string; name: string; sets: Write[] }
export const VERSIONS_MOST = 4, VERSION_NAME_MOST = 24;

export const PLANNED: Arranged = { over: [], lv: AS_TYPED };
const atRest = (l: Levers) => Object.values(l).every((n) => !n);

const LABELS: Partial<Record<Key, [field: string, label: string]>> = {
  ...Object.fromEntries(WRITES.map((w) => [w.key, [w.field, w.label]])),
  sales: ['fld-sales', 'Sales in a full first year'], utilisation: ['fld-utilisation', 'Capacity utilisation'], tenure: ['fld-tenure', 'Total loan tenure'],
  cashAtStart: ['fld-cashAtStart', 'Additional cash buffer kept in business'], priceGrowth: ['fld-priceGrowth', 'Annual price growth'], 'loan.repayment': ['fld-repayment', 'Repayment'],
};
const labelOf = (s: ReportState, k: Key): [string, string] => {
  const p = productKey(k);
  return p ? [`fld-product-${p.i}-price`, `Price, ${s.products[p.i]?.name.trim() || `line ${p.i + 1}`}`] : LABELS[k] ?? ['', k];
};
/** Every figure the cockpit can set in this case, in the order the changes read. */
const keysOf = (s: ReportState): Key[] => [
  'loan.amount', 'unsecured', 'wcLimit', 'loan.moratoriumMonths', 'tenure', 'loan.repayment', ...(s.salesBy === 'typed' ? ['sales' as const] : s.salesBy === 'expansion' ? ['sales' as const, 'utilisation' as const] : ['utilisation' as const]),
  ...s.products.map((_, i) => `product.${i}.price` as const), 'priceGrowth', 'fixed', 'cashAtStart', 'collateral',
];

/** The repayment left as typed is the EMI, so a stance on it is no change. */
const held = (k: Key, t: string) => (k === 'loan.repayment' ? t || 'emi' : t);
/** The case with the arrangement's own writes (`base`, what the sliders stand on), the case as arranged, and each figure it moved. */
export interface Seat { base: ReportState; s: ReportState; changes: PlanChange[] }
export function seatOf(s: ReportState, a: Arranged): Seat {
  // A worked-out working-capital limit stays as it was assessed while an arrangement moves the sales: every stance and slider is
  // checked on that limit, so the report must stand on it too, or the plan used is not the plan shown.
  const wc = wcByOf(s) === 'worked' && !a.over.some((w) => w.key === 'wcLimit') ? get(s, 'wcLimit') : undefined;
  const hold = (t: ReportState) => (wc !== undefined && t !== s && !same(get(t, 'wcLimit'), wc, 'wcLimit') ? put(t, 'wcLimit', wc) : t);
  const base = hold(a.over.reduce((t, w) => put(t, w.key, w.now), s)), at = atRest(a.lv) ? base : a.lv.wc ? applyPlan(base, a.lv).s : hold(applyPlan(base, a.lv).s);
  const changes = at === s ? [] : keysOf(s).map((key) => { const [field, label] = labelOf(s, key); return { key, field, label, was: get(s, key), now: get(at, key) }; }).filter((c) => !same(held(c.key, c.was), held(c.key, c.now), c.key));
  return { base, s: at, changes };
}

/** A figure as the changes' rows read it. */
export function figureText(k: Key, t: string): string {
  if (k === 'loan.repayment') return (REPAYMENT_CHOICES.find((c) => c.value === (t || 'emi'))?.label ?? t).replace(/:.*/, '');
  if (!t.trim()) return 'none';
  if (productKey(k)) return `₹${t}`;
  // The same amount reads the same way whether it was typed (20 L) or worked out: rupees in full, no paise.
  if (MONEY_KEYS.has(k)) { const n = amountOf(t); return n === undefined || !Number.isFinite(n) ? `₹${t}` : rupees(n); }
  if (k === 'utilisation') return usesOf(t.split(',').map(Number));
  if (k === 'priceGrowth') return `${t}%`;
  return k === 'tenure' || k === 'loan.moratoriumMonths' ? `${t} month${t.trim() === '1' ? '' : 's'}` : t;
}

/** The same move on the trial line: a short name, rupees in lakh and months as "60 → 84m". */
const SHORT_NAME: Partial<Record<string, string>> = { 'loan.amount': 'Loan', tenure: 'Tenure', 'loan.moratoriumMonths': 'Moratorium', wcLimit: 'WC limit', cashAtStart: 'Cash buffer', drawings: 'Drawings', 'loan.repayment': 'Repayment' };
export function briefMove({ key, label, was, now }: PlanChange): string {
  const name = SHORT_NAME[key] ?? label, n = (t: string) => (t.trim() ? amountOf(t) : undefined);
  if (key === 'tenure' || key === 'loan.moratoriumMonths') return `${name} ${was.trim() || 'none'} → ${now}m`;
  const short = (t: string) => { const v = MONEY_KEYS.has(key) ? n(t) : undefined; return v !== undefined && Number.isFinite(v) ? brief(v) : figureText(key, t); };
  return `${name} ${short(was)} → ${short(now)}`;
}

/** A stance the engine set on the sliders, its other figures written as the answers hold them. */
export function ofStance(s: ReportState, on: OnLevers): Arranged {
  const b = on.base, has = (id: string) => on.beyond.some((m) => m.id === id);
  const change: Change = {
    ...(has('cash') ? { cashAtStart: b.cashAtStart } : {}), ...(has('use') ? { utilisationPct: b.utilisationPct } : {}), ...(has('sales') ? { sales: b.sales } : {}),
    ...(has('priceGrowth') ? { priceGrowthPct: b.priceGrowthPct } : {}), ...(has('moratorium') ? { moratoriumMonths: b.loan.moratoriumMonths } : {}),
    ...(has('price') ? { products: (b.products ?? []).map((q) => ({ unitsMonth: q.unitsMonth as number, price: q.price as number })) } : {}),
  };
  return { over: applyWay(s, { change }).changes.map(({ key, now }) => ({ key, now })), lv: on.levers };
}

export const versionOf = (s: ReportState, a: Arranged, id: string, name: string): Version => { const at = seatOf(s, a).s; return { id, name, sets: keysOf(s).map((key) => ({ key, now: get(at, key) })) }; };
/** Whether the case stands exactly where a version was pinned. */
export const isAt = (at: ReportState, v: Version): boolean => v.sets.every((w) => same(held(w.key, get(at, w.key)), held(w.key, w.now), w.key));

/** A pinned version back on the sliders: each figure a slider can hold moves its slider; the rest are written under them. */
export function ofVersion(s: ReportState, v: Version): Arranged {
  const x = inputOf(s), to = new Map(v.sets.map((w) => [w.key, w.now])), n = (k: Key) => amountOf(to.get(k) ?? '');
  const lv: Levers = { ...AS_TYPED }, up = (d: number | undefined) => (d !== undefined && d > 0 ? d : 0), by = (a?: number, b?: number) => (a === undefined || b === undefined ? undefined : a - b);
  const share = (a?: number, b?: number) => (a === undefined || !b ? undefined : Math.round((a / b - 1) * 1000));
  const each = PERIOD_MONTHS[x.loan.frequency ?? 'monthly'], hold = n('loan.moratoriumMonths'), term = n('tenure');
  lv.unsecured = up(by(n('unsecured') ?? 0, x.unsecured ?? 0));
  lv.promoters = up(by(by(x.loan.amount, n('loan.amount')), lv.unsecured));
  lv.wc = up(by(x.wcLimit, n('wcLimit')));
  lv.fixed = up(-(share(n('fixed'), x.fixedCosts) ?? 0));
  // A price was rounded up to its paisa, so the slider is the least rise that reaches every price.
  const rise = (q: { price?: number }, i: number) => { const to = n(`product.${i}.price`); return !q.price || to === undefined || to <= q.price ? 0 : Math.floor(((to - 0.01) / q.price - 1) * 1000 + 1e-6) + 1; };
  lv.sales = up(salesByPrice(x) ? Math.max(0, ...(x.products ?? []).map(rise)) : s.salesBy === 'typed' ? share(n('sales'), x.sales) : share(amountOf((to.get('utilisation') ?? '').split(',')[0]), x.utilisationPct?.[0]));
  lv.collateral = up(by(n('collateral') ?? 0, x.collateral ?? 0));
  lv.moratorium = up(by(hold, x.loan.moratoriumMonths));
  if (hold !== undefined && term !== undefined) lv.instalments = Math.round((term - hold) / each) - (emisOf(x.loan) ?? 0);
  // A slider that does not land on the version's own figure gives way to the figure itself.
  const off = (l: Levers) => { const at = seatOf(s, { over: [], lv: l }).s; return v.sets.filter((w) => !same(get(at, w.key), w.now, w.key)); };
  let bad = off(lv);
  for (let i = 0; i < WRITES.length; i++) {
    const ids = WRITES.filter((w) => bad.some((b) => b.key === w.key)).flatMap((w) => w.by).filter((id) => lv[id]);
    if (!ids.length) break;
    for (const id of ids) lv[id] = 0;
    bad = off(lv);
  }
  const a: Arranged = { over: bad, lv };
  return isAt(seatOf(s, a).s, v) ? a : { over: v.sets.filter((w) => !same(get(s, w.key), w.now, w.key)), lv: AS_TYPED };
}
