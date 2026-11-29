/** T13 (LAW1b): a firm’s partners’ three boxes as typed, read into the engine’s `Partners` (the boxes: `Partners.tsx`). */
import { parseAmount } from '../../engine/parse';
import { PARTNERS, type Partners } from '../../engine/tax';

/** The three boxes as typed. */
export interface PartnersText { pay?: string; interest?: string; rate?: string }

/** The Act's interest limit the words name: the latest Act's (12% in both; engine/data/tax.json `partners`). */
export const LIMIT_PCT = PARTNERS.acts[PARTNERS.acts.length - 1].interestPct;
export const amount = (t?: string) => (t?.trim() ? parseAmount(t) ?? NaN : undefined);
export const rate = (t?: string) => (t?.trim() ? parseAmount(t.replace(/%\s*$/, ''), false) ?? NaN : undefined);
export const wrong = (t: string | undefined, read: (t?: string) => number | undefined) => Number.isNaN(read(t));

/** The engine's `Partners` from the boxes: undefined while all are blank; a figure typed but not understood is NaN, so the
 * engine asks it again (`partnersNeeds`), never taken as nil. */
export function partnersIn(t?: PartnersText): Partners | undefined {
  if (!t) return undefined;
  const pay = amount(t.pay), interest = amount(t.interest), ratePct = rate(t.rate);
  const p: Partners = { ...(pay !== undefined ? { pay } : {}), ...(interest !== undefined ? { interest } : {}), ...(ratePct !== undefined ? { ratePct } : {}) };
  return Object.keys(p).length ? p : undefined;
}

/** Whether any of the three boxes holds text. */
export const partnersTyped = (t?: PartnersText) => !!t && [t.pay, t.interest, t.rate].some((x) => x?.trim());

