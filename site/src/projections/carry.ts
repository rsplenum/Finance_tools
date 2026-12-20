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
