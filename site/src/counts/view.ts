/**
 * The private counts page (ANALYTICS1, `/counts/`): what it draws from the Worker's GET /stats, as plain data. Pure, no
 * DOM. Counts only, never money: page views for a preview and a download, orders for checkout and paid (ORDERS1).
 */
import { PAPER_STEPS, type PaperStep } from '../../../worker/src/event-shape';
import type { Funnel, Stats } from '../../../worker/src/stats-shape';

export type { Stats };
export const PERIODS = [7, 30, 90] as const;

/** A whole-number share, or undefined when there is nothing to share out of. */
export const share = (n: number, of: number): number | undefined => (of > 0 ? Math.round((100 * n) / of) : undefined);

export const STEP_WORDS: Record<PaperStep, string> = { preview: 'Free preview', checkout: 'Checkout started', paid: 'Paid', download: 'Downloaded' };
/** The step a share is taken of: checkout of previews, paid of checkouts. Downloads count plans and free papers too, so none. */
const OF: Partial<Record<PaperStep, { step: PaperStep; words: string }>> = { checkout: { step: 'preview', words: 'of previews' }, paid: { step: 'checkout', words: 'of checkouts' } };

export interface StepRow { step: PaperStep; words: string; n: number; rate?: string }
export function funnelRows(f: Funnel): StepRow[] {
  return PAPER_STEPS.map((step) => {
    // A share is said only of a larger count: a buyer whose browser sends no page view still has an order, so
    // checkouts can pass the previews counted, and that is no share of them.
    const of = OF[step], s = of && f[step] <= f[of.step] ? share(f[step], f[of.step]) : undefined;
    return { step, words: STEP_WORDS[step], n: f[step], ...(of && s !== undefined ? { rate: `${s}% ${of.words}` } : {}) };
  });
}

/** The largest count among every tool's steps: one scale for all three funnels, so their bars compare. */
export const funnelTop = (s: Stats) => Math.max(1, ...Object.values(s.paper).flatMap((f) => Object.values(f)));

/** A day as "20 Dec". */
export const dayWords = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
export const num = (n: number) => n.toLocaleString('en-IN');

/** Every day of the period, a day with no views as 0, so the columns stand on a true time axis. */
export function filledDays(s: Stats, today = new Date()): Stats['daily'] {
  const by = new Map(s.daily.map((d) => [d.day, d]));
  const end = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  return Array.from({ length: s.days }, (_, i) => {
    const day = new Date(end - (s.days - 1 - i) * 86_400_000).toISOString().slice(0, 10);
    return by.get(day) ?? { day, visits: 0, search: 0 };
  });
}
