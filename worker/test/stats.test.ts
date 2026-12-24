/** GET /stats (ANALYTICS1): the counts as totals for Rahul's private page, read with the real SQL from the real migration
 * over batches that went through POST /e; shut without the STATS_KEY secret, refused without the right key, and never a
 * visit's tag or a single row in the answer. The paper funnel's steps are accepted by the event shape, and nothing else
 * under that kind. */
import { describe, it, expect } from 'vitest';
import worker from '../src/index';
import { check } from '../src/event-shape';
import { d1, type FakeD1 } from './d1';

const SITE = 'https://arthaganit.com', KEY = 'a-long-private-key-for-the-counts';
const limiter = { limit: async () => ({ success: true }) };
function envOf(extra: Record<string, unknown> = {}) {
  return { READ_ORIGINS: SITE, EVENTS_LIMIT: limiter, ACCOUNT_GUESS: limiter, DB: d1('worker/migrations'), STATS_KEY: KEY, ...extra } as unknown as Env;
}
const send = (env: Env, b: unknown) => worker.fetch(new Request('https://api.test/api/e', { method: 'POST', body: JSON.stringify(b),
  headers: { 'content-type': 'text/plain', origin: SITE } }) as Parameters<typeof worker.fetch>[0], env);
const read = (env: Env, key?: string, q = '') => worker.fetch(new Request(`https://api.test/api/stats${q}`, {
  headers: { origin: SITE, ...(key ? { authorization: `Bearer ${key}` } : {}) } }) as Parameters<typeof worker.fetch>[0], env);
const batch = (visit: string, page: string, from: string, w: string, ev: { e: string; f?: string; t: number }[]) => ({ v: 1, page, from, w, visit, ev });

describe('GET /stats', () => {
  it('is shut without the secret, and refuses a missing or wrong key', async () => {
    expect((await read(envOf({ STATS_KEY: undefined }), KEY)).status).toBe(503);
    expect((await read(envOf())).status).toBe(401);
    expect((await read(envOf(), 'a-long-private-key-for-the-countz')).status).toBe(401);
    expect((await read(envOf(), 'short')).status).toBe(401);
    const busy = envOf({ ACCOUNT_GUESS: { limit: async () => ({ success: false }) } });
    expect((await read(busy, KEY)).status).toBe(429);
  });

  it('answers the preflight from the site with the Authorization header allowed', async () => {
    const r = await worker.fetch(new Request('https://api.test/api/stats', { method: 'OPTIONS', headers: { origin: SITE } }) as Parameters<typeof worker.fetch>[0], envOf());
    expect(r.status).toBe(204);
    expect(r.headers.get('access-control-allow-origin')).toBe(SITE);
    expect(r.headers.get('access-control-allow-headers')).toBe('authorization');
  });

  it('counts search landings, previews and downloads by page views, from what POST /e stored, and never a page’s own "checkout" or "paid"', async () => {
    const env = envOf();
    // Three views of a DSCR guide from a search (two on phones), one from elsewhere; a tool page reached from the guide,
    // whose visit previews, starts checkout and pays; another that previews only; a CMA download under a plan.
    const sent = [
      batch('00000001', '/dscr/what-is-dscr/', 'search', 'phone', [{ e: 'open', t: 0 }]),
      batch('00000002', '/dscr/what-is-dscr/', 'search', 'phone', [{ e: 'open', t: 0 }]),
      batch('00000003', '/dscr/what-is-dscr/', 'search', 'desktop', [{ e: 'open', t: 0 }]),
      batch('00000004', '/dscr/what-is-dscr/', 'other', 'desktop', [{ e: 'open', t: 0 }]),
      batch('00000005', '/dscr/', '/dscr/what-is-dscr/', 'desktop', [{ e: 'open', t: 0 }, { e: 'paper', f: 'preview-dscr', t: 9000 },
        { e: 'paper', f: 'preview-dscr', t: 9500 }, { e: 'paper', f: 'checkout-dscr', t: 12000 }, { e: 'paper', f: 'paid-dscr', t: 40000 },
        { e: 'paper', f: 'download-dscr', t: 41000 }]),
      batch('00000006', '/dscr/', 'search', 'phone', [{ e: 'open', t: 0 }, { e: 'paper', f: 'preview-dscr', t: 5000 }]),
      batch('00000007', '/cma/', '', 'tablet', [{ e: 'open', t: 0 }, { e: 'paper', f: 'download-cma', t: 3000 }]),
    ];
    for (const b of sent) expect((await send(env, b)).status).toBe(204);
    const r = await read(env, KEY, '?days=7');
    expect(r.status).toBe(200);
    expect(r.headers.get('cache-control')).toBe('no-store');
    const s = await r.json() as Record<string, unknown>;
    // Worked by hand from the seven batches above: 7 views, 4 from a search (3 on the guide, 1 on the tool).
    expect(s.days).toBe(7);
    expect(s.visits).toBe(7);
    expect(s.search).toBe(4);
    expect((s.daily as unknown[]).length).toBe(1);
    expect(s.landings).toEqual([
      { page: '/dscr/what-is-dscr/', visits: 4, search: 3, phone: 2 },
      { page: '/dscr/', visits: 2, search: 1, phone: 1 },
      { page: '/cma/', visits: 1, search: 0, phone: 0 },
    ]);
    // The second preview in one view counts once. ORDERS1: the "checkout" and "paid" that visit 5's page sent (a page
    // built before the server counted orders) are not stored, so with no order opened both read 0.
    expect(s.orders).toBe(true);
    expect((env.DB as unknown as FakeD1).raw.prepare(`SELECT name FROM events WHERE kind = 'paper' ORDER BY rowid`).all().map((r) => (r as { name: string }).name))
      .toEqual(['preview-dscr', 'preview-dscr', 'download-dscr', 'preview-dscr', 'download-cma']);
    expect(s.paper).toEqual({
      dscr: { preview: 2, checkout: 0, paid: 0, download: 1 },
      report: { preview: 0, checkout: 0, paid: 0, download: 0 },
      cma: { preview: 0, checkout: 0, paid: 0, download: 1 },
    });
    expect(JSON.stringify(s)).not.toMatch(/0000000\d/);
    // An out-of-range period falls back to 30 days.
    expect(((await (await read(env, KEY, '?days=9999')).json()) as { days: number }).days).toBe(30);
  });

  it('accepts only the paper steps of the paid tools under the paper kind', () => {
    const b = (f?: string) => check(batch('0a1b2c3d', '/dscr/', '', 'phone', [{ e: 'paper', ...(f === undefined ? {} : { f }), t: 10 }]));
    for (const f of ['preview-dscr', 'checkout-report', 'paid-cma', 'download-report']) expect(b(f).ok).toBe(true);
    for (const f of [undefined, 'paid-estimate', 'bought-dscr', 'paid-dscr-x', 'pdf']) expect(b(f).ok).toBe(false);
  });
});
