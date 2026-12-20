/**
 * The CMA's carried case (B1-2, after site/src/report/carry.ts): the cash credit guide's button opens /cma/ on what the
 * reader has in front of them. Untouched, the guide is case K, so the button opens case K's whole CMA (`?example=k`), the
 * page's own worked example, kept nowhere. Changed, it carries the one figure the CMA asks first, next year's sales
 * (`?sales=`, plain digits), into the reader's own page. The guide's other figures (the net working capital, the current
 * assets and liabilities) come out of the books the CMA asks year by year, so they are not carried: the reader types the
 * books and the CMA works them out. Anything that does not read as a whole number of rupees above nil is dropped.
 */
import { inr } from '../../../engine/util';

export type CmaExampleId = 'k' | 'w';
export interface Carried { example?: CmaExampleId; sales?: string }

/** The address the guide's button opens: case K's CMA, or the reader's own with next year's sales typed in. */
export const cmaHref = (sales?: number) => (sales === undefined ? '/cma/?example=k' : `/cma/?sales=${Math.round(sales)}`);

/** What an address carries into the CMA: an example to open, or next year's sales as the page shows an amount. */
export function carriedOf(search: string): Carried {
  const q = new URLSearchParams(search), ex = q.get('example'), sales = q.get('sales');
  if (ex === 'k' || ex === 'w') return { example: ex };
  const n = sales !== null && /^\d{1,13}$/.test(sales) ? Number(sales) : 0;
  return n > 0 ? { sales: inr(n) } : {};
}
