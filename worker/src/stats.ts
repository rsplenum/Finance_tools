/**
 * GET /stats (ANALYTICS1, SEO11; D-TECH-37): the interaction counts read back for Rahul's private page (`/counts/` on the
 * site), as totals only: page views a day and how many came from a search, each page's views and search landings, and
 * each paid paper's funnel: free preview and downloaded in page views that reached the step, checkout started and paid
 * in orders, which the Worker counts itself (ORDERS1, orders.ts), one row an order. No
 * row, visit tag, order number or time of a single visit leaves: what is stored holds nothing that names anyone, and this hands back
 * less than that. Open only with the Worker secret STATS_KEY sent as a Bearer token (`wrangler secret put STATS_KEY`);
 * without the secret it answers 503, and tries are capped per address by the guess limiter, as signing in is.
 */
import { hmac, timingSafeEqual } from './pay';
import { shape } from './stats-shape';
import { KEEP_DAYS } from './events';

export type StatsEnv = Env & { STATS_KEY?: string };
type Reply = (body: unknown, status: number, headers?: Record<string, string>) => Response;

/** How many pages the landings list holds, the most searched first. */
export const LANDINGS = 40;

const SQL = [
  `SELECT substr(at, 1, 10) day, COUNT(*) visits, SUM(came = 'search') search FROM events WHERE at >= ?1 AND kind = 'open' GROUP BY day ORDER BY day`,
  `SELECT page, COUNT(*) visits, SUM(came = 'search') search, SUM(came = 'search' AND width = 'phone') phone FROM events
     WHERE at >= ?1 AND kind = 'open' GROUP BY page ORDER BY search DESC, visits DESC, page LIMIT ${LANDINGS}`,
  `SELECT name, COUNT(DISTINCT visit) n FROM events WHERE at >= ?1 AND kind = 'paper' GROUP BY name`,
];
/** Orders opened in the period, and how many of them are paid: each order once, by its row (ORDERS1). */
const ORDERS = 'SELECT tool, COUNT(*) checkout, COUNT(paid) paid FROM orders WHERE started >= ?1 GROUP BY tool';

/** The key as sent, checked against STATS_KEY in time that does not depend on where they differ, nor on its length. */
async function keyOk(env: StatsEnv, req: Request): Promise<boolean> {
  const sent = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!sent || !env.STATS_KEY) return false;
  const salt = 'arthaganit-stats';
  return timingSafeEqual(await hmac(salt, sent), await hmac(salt, env.STATS_KEY));
}

export async function stats(req: Request, env: StatsEnv, json: Reply): Promise<Response> {
  if (!env.STATS_KEY || !env.DB) return json({ error: 'counts are not set up: no STATS_KEY on the server' }, 503);
  if (env.ACCOUNT_GUESS && !(await env.ACCOUNT_GUESS.limit({ key: `stats:${req.headers.get('cf-connecting-ip') ?? 'unknown'}` })).success)
    return json({ error: 'too many tries; wait a minute' }, 429);
  if (!(await keyOk(env, req))) return json({ error: 'that key is not right' }, 401);
  const asked = Number(new URL(req.url).searchParams.get('days') ?? '30');
  const days = Number.isInteger(asked) && asked >= 1 && asked <= KEEP_DAYS ? asked : 30;
  // From the start of the first day counted (UTC), so "7 days" is today and the six days before it, whole.
  const since = `${new Date(Date.now() - (days - 1) * 86_400_000).toISOString().slice(0, 10)}T00:00`;
  const sets = await env.DB.batch(SQL.map((q) => env.DB.prepare(q.replace(/\s+/g, ' ')).bind(since)));
  const [daily, landings, paper] = sets.map((s) => (s.results ?? []) as never[]);
  // On its own, so a server whose orders table is not there yet (migration 0002) still answers, and says so.
  const orders = await env.DB.prepare(ORDERS).bind(since).all().then((r) => (r.results ?? []) as never[], () => null);
  return json(shape(days, since, daily, landings, paper, orders), 200);
}
