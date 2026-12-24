/**
 * The shape of GET /stats (ANALYTICS1, stats.ts), shared by the Worker, which builds it, and the site's private counts
 * page, which draws it. Totals only: no visit tag, no row, no time of a single visit. Pure: no DOM, no Worker types.
 */
import { PAPER_STEPS, PAPER_TOOLS, SENT_STEPS, type PaperStep } from './event-shape';

export interface Day { day: string; visits: number; search: number }
export interface Landing { page: string; visits: number; search: number; phone: number }
export type Funnel = Record<PaperStep, number>;
export interface Stats {
  days: number; since: string; visits: number; search: number;
  daily: Day[]; landings: Landing[]; paper: Record<(typeof PAPER_TOOLS)[number], Funnel>;
  /** Whether the server has its orders table (ORDERS1): without it checkout and paid read 0 and the page says why. */
  orders: boolean;
}
/** A tool's orders opened in the period and how many of them are paid, from the orders table. */
export interface OrderCount { tool: string; checkout: number; paid: number }

/** The result sets as the page reads them: every tool and step present, a missing one as 0. Preview and download are
 * the pages' own events; checkout and paid are orders (`orders`, null when the table is not there), and an event a page
 * sent under either name is never counted. Pure. */
export function shape(days: number, since: string, daily: Day[], landings: Landing[], paper: { name: string; n: number }[], orders: OrderCount[] | null): Stats {
  const num = (x: unknown) => Number(x) || 0;
  const funnel = Object.fromEntries(PAPER_TOOLS.map((t) =>
    [t, Object.fromEntries(PAPER_STEPS.map((s) => [s, (SENT_STEPS as readonly string[]).includes(s)
      ? num(paper.find((p) => p.name === `${s}-${t}`)?.n)
      : num(orders?.find((o) => o.tool === t)?.[s as 'checkout' | 'paid'])]))])) as Stats['paper'];
  const d = daily.map((x) => ({ day: String(x.day), visits: num(x.visits), search: num(x.search) }));
  return {
    days, since,
    visits: d.reduce((a, x) => a + x.visits, 0), search: d.reduce((a, x) => a + x.search, 0),
    daily: d,
    landings: landings.map((x) => ({ page: String(x.page), visits: num(x.visits), search: num(x.search), phone: num(x.phone) })),
    paper: funnel, orders: orders !== null,
  };
}
