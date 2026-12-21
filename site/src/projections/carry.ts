/**
 * The projections' carried case (row 6a, after site/src/cma/carry.ts): the working-capital guide's button opens
 * /projections/ with the reader's figures: this year's sales expected (`?sales=`, plain digits) and the stock, debtor and
 * creditor days (`?stockDays=`, `?debtorDays=`, `?creditorDays=`), which go in as the days held in the years ahead
 * (engine/projections.ts levers). The books themselves are still the reader's to give. Anything that does not read as a
 * whole number of rupees above nil, or days from 0 to 999, is dropped.
 */
import { inr } from '../../../engine/util';

export interface Carried { sales?: string; stockDays?: string; debtorDays?: string; creditorDays?: string }
const DAY_KEYS = ['stockDays', 'debtorDays', 'creditorDays'] as const;
const dayText = (n: number) => String(Math.round(n * 100) / 100);

/** The address the guide's button opens. */
export function projHref(c: { sales: number; stockDays: number; debtorDays: number; creditorDays: number }): string {
  const q = new URLSearchParams({ sales: String(Math.round(c.sales)) });
  for (const k of DAY_KEYS) q.set(k, dayText(c[k]));
  return `/projections/?${q.toString()}`;
}

/** What an address carries into the projections, as the page shows its boxes. */
export function carriedOf(search: string): Carried {
  const q = new URLSearchParams(search), out: Carried = {}, sales = q.get('sales');
  if (sales !== null && /^\d{1,13}$/.test(sales) && Number(sales) > 0) out.sales = inr(Number(sales));
  for (const k of DAY_KEYS) {
    const v = q.get(k);
    if (v !== null && /^\d{1,3}(\.\d{1,2})?$/.test(v)) out[k] = v;
  }
  return out;
}

/**
 * The balance-sheet guide's case (row B1-6): untouched, its button opens the projections' own worked example
 * (`?example=meera-steels`); with the reader's growth, stock days, debtor days or capital brought in, those go with it and
 * the example opens with them in place. Anything that does not read as a figure in range is dropped.
 */
export interface CarriedCase { example: 'meera-steels'; growth?: string; stockDays?: string; debtorDays?: string; capitalIn?: string }
export function bsHref(c: { growth?: number; stockDays?: number; debtorDays?: number; capitalIn?: number } = {}): string {
  const q = new URLSearchParams({ example: 'meera-steels' });
  if (c.growth !== undefined) q.set('growth', String(c.growth));
  for (const k of ['stockDays', 'debtorDays'] as const) if (c[k] !== undefined) q.set(k, dayText(c[k]!));
  if (c.capitalIn !== undefined) q.set('capitalIn', String(Math.round(c.capitalIn)));
  return `/projections/?${q.toString()}`;
}
export function carriedCaseOf(search: string): CarriedCase | undefined {
  const q = new URLSearchParams(search);
  if (q.get('example') !== 'meera-steels') return undefined;
  const out: CarriedCase = { example: 'meera-steels' }, g = q.get('growth'), cap = q.get('capitalIn');
  if (g !== null && /^-?\d{1,3}(\.\d{1,2})?$/.test(g) && Math.abs(Number(g)) < 1000) out.growth = String(Number(g));
  for (const k of ['stockDays', 'debtorDays'] as const) { const v = q.get(k); if (v !== null && /^\d{1,3}(\.\d{1,2})?$/.test(v)) out[k] = v; }
  if (cap !== null && /^\d{1,13}$/.test(cap)) out.capitalIn = inr(Number(cap));
  return out;
}
