/**
 * ORDERS1 (Rahul, 24-12-2026, UX-84.1, UX-84.5): "checkout started" and "paid" are written by the Worker, one row an
 * order in D1, from what Razorpay holds, so they need nothing from the buyer's browser. Run with the real SQL over the
 * real migrations (d1.ts) and a stand-in Razorpay that opens orders and lists their payments as its API does.
 *
 * The browser here is the one that left no row on 23-12-2026: it sends `DNT: 1` and `Sec-GPC: 1` on every call and
 * never posts to /e (its beacon is off, or blocked). The order and its payment are still counted, once each, however
 * often and by whichever door the payment is checked.
 *
 * Times by hand: the stand-in payment is taken at 1,797,000,000 s = 20,798 days and 52,800 s after 01-01-1970, which is
 * 11-12-2026 at 14:40 UTC (2026 starts on day 20,454; day 344 of the year is 11 December; 52,800 s = 14 h 40 min).
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import worker from '../src/index';
import { DAY, check, serverCounts } from '../src/event-shape';
import { KEEP_DAYS } from '../src/events';
import { d1, type FakeD1 } from './d1';

const SITE = 'https://arthaganit.com', SECRET = 'test_secret', KEY = 'a-long-private-key-for-the-counts';
const TAKEN = 1_797_000_000, TAKEN_AT = '2026-12-11T14:40';
const limiter = { limit: async () => ({ success: true }) };
const envOf = (db: unknown = d1('worker/migrations')) => ({ READ_ORIGINS: SITE, EVENTS_LIMIT: limiter, ACCOUNT_GUESS: limiter, DB: db, KV: {},
  STATS_KEY: KEY, RAZORPAY_KEY_ID: 'rzp_test_x', RAZORPAY_KEY_SECRET: SECRET }) as unknown as Env;
/** The buyer's browser asks not to be counted, on every call. */
const PRIVATE = { dnt: '1', 'sec-gpc': '1', origin: SITE };
const call = (env: Env, path: string, body: unknown) => worker.fetch(new Request(`https://api.test/api${path}`, {
  method: 'POST', headers: { 'content-type': 'application/json', ...PRIVATE }, body: JSON.stringify(body),
}) as Parameters<typeof worker.fetch>[0], env);
const get = (env: Env, path: string, key?: string) => worker.fetch(new Request(`https://api.test/api${path}`, {
  headers: { origin: SITE, ...(key ? { authorization: `Bearer ${key}` } : {}) } }) as Parameters<typeof worker.fetch>[0], env);
const hmac = async (text: string) => {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(text)))].map((b) => b.toString(16).padStart(2, '0')).join('');
};
const rows = (env: Env) => (env.DB as unknown as FakeD1).raw.prepare('SELECT * FROM orders ORDER BY rowid').all() as Record<string, unknown>[];
const minute = (ms = Date.now()) => new Date(ms).toISOString().slice(0, 16);

interface Pay { id: string; status: string; created_at?: number }
/** Razorpay: an order opened takes the next number and keeps its sum and notes; `pays` is what it lists on each order. */
function razorpay() {
  const orders = new Map<string, { amount: number; notes: Record<string, string> }>(), pays = new Map<string, Pay[]>();
  vi.stubGlobal('fetch', vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    const u = String(url), id = /orders\/([\w-]+)/.exec(u)?.[1];
    if (!id) {
      const b = JSON.parse(init!.body as string) as { amount: number; notes: Record<string, string> }, made = `order_${orders.size + 1}`;
      orders.set(made, { amount: b.amount, notes: b.notes });
      return Response.json({ id: made, amount: b.amount, currency: 'INR' });
    }
    const o = orders.get(id)!;
    return u.endsWith('/payments')
      ? Response.json({ items: (pays.get(id) ?? []).map((p) => ({ amount: o.amount, order_id: id, created_at: TAKEN, ...p })) })
      : Response.json({ id, status: pays.has(id) ? 'paid' : 'created', ...o });
  }));
  return { orders, pays };
}
const open = async (env: Env, body: Record<string, unknown> = { tool: 'dscr' }) => (await (await call(env, '/pay/order', body)).json() as { order: string }).order;
const done = async (env: Env, order: string, payment = 'pay_1', body: Record<string, unknown> = { tool: 'dscr' }) =>
  call(env, '/pay/done', { ...body, order, payment, signature: await hmac(`${order}|${payment}`) });
const status = (env: Env, order: string, body: Record<string, unknown> = { tool: 'dscr' }) => call(env, '/pay/status', { ...body, order });

afterEach(() => vi.unstubAllGlobals());

describe('an order and its payment, counted by the Worker (ORDERS1)', () => {
  it('writes "checkout started" when the order is opened, from a browser that sends DNT and GPC and no beacon', async () => {
    const env = envOf(); razorpay();
    const before = minute(), order = await open(env), after = minute();
    expect(order).toBe('order_1');
    const [row, ...more] = rows(env);
    expect(more).toEqual([]);
    // The DSCR at ₹199 is 19,900 paise (engine/data/price.json, held in worker/test/pay.test.ts).
    expect(row).toMatchObject({ order_id: 'order_1', tool: 'dscr', level: null, amount: 19900, paid: null });
    expect([before, after]).toContain(row.started);
    // Nothing of the caller is kept: the row is the order's number, the tool, the level, the sum and two times.
    expect(Object.keys(row)).toEqual(['order_id', 'tool', 'level', 'amount', 'started', 'paid']);
    // And nothing reached the counts of steps: that browser sent no event.
    expect((env.DB as unknown as FakeD1).raw.prepare('SELECT COUNT(*) n FROM events').get()).toEqual({ n: 0 });
  });

  it('writes "paid" once for a captured payment: /pay/done, /pay/status polled, a reload, and calls at the same instant leave one row', async () => {
    const env = envOf(), rz = razorpay();
    const order = await open(env), started = rows(env)[0].started;
    rz.pays.set(order, [{ id: 'pay_1', status: 'captured' }]);
    // The page's own check after Razorpay's window closes.
    expect((await done(env, order)).status).toBe(200);
    expect(rows(env)).toEqual([{ order_id: order, tool: 'dscr', level: null, amount: 19900, started, paid: TAKEN_AT }]);
    // The quiet poll, twenty times; then a reload, which asks by the order alone; then both doors at once, ten times over.
    for (let i = 0; i < 20; i++) expect(await (await status(env, order)).json()).toMatchObject({ paid: true });
    expect((await done(env, order)).status).toBe(200);
    await Promise.all(Array.from({ length: 10 }, (_, i) => (i % 2 ? done(env, order) : status(env, order))));
    // A second listing of the same payment under a later time (Razorpay never does; the row must not move if it did).
    rz.pays.set(order, [{ id: 'pay_1', status: 'captured', created_at: TAKEN + 3600 }]);
    expect((await status(env, order)).status).toBe(200);
    expect(rows(env)).toEqual([{ order_id: order, tool: 'dscr', level: null, amount: 19900, started, paid: TAKEN_AT }]);
    // /counts/ reads one checkout and one payment.
    const s = await (await get(env, '/stats?days=400', KEY)).json() as { orders: boolean; paper: Record<string, Record<string, number>> };
    expect(s.orders).toBe(true);
    expect(s.paper.dscr).toEqual({ preview: 0, checkout: 1, paid: 1, download: 0 });
  });

  it('leaves an order unpaid until Razorpay holds a captured payment on it', async () => {
    const env = envOf(), rz = razorpay(), order = await open(env);
    for (const pays of [[], [{ id: 'pay_1', status: 'created' }], [{ id: 'pay_1', status: 'authorized' }], [{ id: 'pay_1', status: 'failed' }]] as Pay[][]) {
      rz.pays.set(order, pays);
      expect(await (await status(env, order)).json()).toMatchObject({ paid: false });
      if (pays.length) expect((await done(env, order)).status, pays[0].status).not.toBe(200);
      expect(rows(env).map((r) => r.paid)).toEqual([null]);
    }
    // A signature that does not check, and an order checked as another tool's, write nothing either.
    rz.pays.set(order, [{ id: 'pay_1', status: 'captured' }]);
    expect((await call(env, '/pay/done', { tool: 'dscr', order, payment: 'pay_1', signature: await hmac(`${order}|pay_2`) })).status).toBe(400);
    expect((await status(env, order, { tool: 'cma' })).status).toBe(400);
    expect(rows(env).map((r) => r.paid)).toEqual([null]);
  });

  it('counts each order on its own: two abandoned and one paid are three checkouts and one payment', async () => {
    const env = envOf(), rz = razorpay();
    const [a, b, c] = [await open(env), await open(env), await open(env)];
    rz.pays.set(b, [{ id: 'pay_9', status: 'captured' }]);
    expect((await status(env, b)).status).toBe(200);
    expect(rows(env).map((r) => [r.order_id, r.paid])).toEqual([[a, null], [b, TAKEN_AT], [c, null]]);
    const s = await (await get(env, '/stats?days=400', KEY)).json() as { paper: Record<string, Record<string, number>> };
    expect(s.paper.dscr).toMatchObject({ checkout: 3, paid: 1 });
    expect(s.paper.report).toMatchObject({ checkout: 0, paid: 0 });
    // No order's number leaves with the counts.
    expect(JSON.stringify(s)).not.toMatch(/order_\d/);
  });

  it('keeps the project report’s level, and a move up a level as its own order at the difference', async () => {
    const env = envOf(), rz = razorpay();
    const basic = await open(env, { tool: 'report', level: 'basic' });
    rz.pays.set(basic, [{ id: 'pay_b', status: 'captured' }]);
    const from = (await (await done(env, basic, 'pay_b', { tool: 'report', level: 'basic' })).json() as { pass: string }).pass;
    // The first pass runs 30 days from the stand-in payment (11-12-2026), so it is open while this test's clock is before 10-01-2027.
    vi.useFakeTimers({ now: (TAKEN + 86_400) * 1000, toFake: ['Date'] });
    try {
      const up = await open(env, { tool: 'report', level: 'advanced', from });
      rz.pays.set(up, [{ id: 'pay_u', status: 'captured', created_at: TAKEN + 86_400 }]);
      expect((await status(env, up, { tool: 'report', level: 'advanced', from })).status).toBe(200);
      // Basic ₹299 = 29,900 paise; Advanced ₹399, so the move is ₹100 = 10,000 paise (D-BIZ-45, by hand: 399 − 299).
      expect(rows(env).map((r) => [r.tool, r.level, r.amount, r.paid])).toEqual([
        ['report', 'basic', 29900, TAKEN_AT], ['report', 'advanced', 10000, '2026-12-12T14:40'],
      ]);
    } finally { vi.useRealTimers(); }
  });

  it('writes the whole row at payment for an order it never saw opened', async () => {
    // Opened before the table was there, or the first write failed: Razorpay still holds the order.
    const env = envOf(), rz = razorpay();
    rz.orders.set('order_old', { amount: 19900, notes: { tool: 'dscr' } });
    rz.pays.set('order_old', [{ id: 'pay_1', status: 'captured' }]);
    expect((await status(env, 'order_old')).status).toBe(200);
    expect((await status(env, 'order_old')).status).toBe(200);
    expect(rows(env)).toEqual([{ order_id: 'order_old', tool: 'dscr', level: null, amount: 19900, started: TAKEN_AT, paid: TAKEN_AT }]);
  });

  it('never fails an order or a pass because the table is missing or the database is down, and says so on /health and /stats', async () => {
    const down = { prepare: () => { throw new Error('D1 is down'); }, batch: async () => { throw new Error('D1 is down'); } };
    for (const db of [d1('worker/migrations', '0002'), down]) {
      const env = envOf(db), rz = razorpay();
      const order = await open(env);
      expect(order).toBe('order_1');
      rz.pays.set(order, [{ id: 'pay_1', status: 'captured' }]);
      expect(await (await done(env, order)).json()).toMatchObject({ tool: 'dscr', until: (TAKEN + 30 * 86_400) * 1000 });
      expect(await (await status(env, order)).json()).toMatchObject({ paid: true });
      expect(await (await get(env, '/health')).json()).toMatchObject({ orders: false });
      vi.unstubAllGlobals();
    }
    // Without the table the counts still answer, with checkout and paid at 0 and the reason.
    const s = await (await get(envOf(d1('worker/migrations', '0002')), '/stats', KEY)).json() as { orders: boolean; paper: Record<string, Record<string, number>> };
    expect(s.orders).toBe(false);
    expect(s.paper.dscr).toEqual({ preview: 0, checkout: 0, paid: 0, download: 0 });
    // With it, /health says so; and the row a failed write missed is written by the next check of the same order.
    const env = envOf(), rz = razorpay();
    expect(await (await get(env, '/health')).json()).toMatchObject({ orders: true });
    rz.orders.set('order_1', { amount: 19900, notes: { tool: 'dscr' } });
    rz.pays.set('order_1', [{ id: 'pay_1', status: 'captured' }]);
    expect((await status(env, 'order_1')).status).toBe(200);
    expect(rows(env)).toHaveLength(1);
  });

  it('does not count an order twice when a page built before this still sends "checkout" and "paid"', async () => {
    const env = envOf(), rz = razorpay();
    const order = await open(env);
    rz.pays.set(order, [{ id: 'pay_1', status: 'captured' }]);
    expect((await done(env, order)).status).toBe(200);
    const send = (ev: { e: string; f?: string; t: number }[]) => worker.fetch(new Request('https://api.test/api/e', { method: 'POST',
      body: JSON.stringify({ v: 1, page: '/dscr/', from: '', w: 'phone', visit: '0a1b2c3d', ev }), headers: { 'content-type': 'text/plain', origin: SITE } }) as Parameters<typeof worker.fetch>[0], env);
    // The old page's batch is taken whole (never refused), its two order steps left out.
    expect((await send([{ e: 'open', t: 0 }, { e: 'paper', f: 'preview-dscr', t: 900 }, { e: 'paper', f: 'checkout-dscr', t: 1200 },
      { e: 'paper', f: 'paid-dscr', t: 4000 }, { e: 'paper', f: 'download-dscr', t: 4100 }])).status).toBe(204);
    // A batch of nothing but order steps stores nothing and is still answered.
    expect((await send([{ e: 'paper', f: 'checkout-dscr', t: 10 }, { e: 'paper', f: 'paid-dscr', t: 20 }])).status).toBe(204);
    const stored = (env.DB as unknown as FakeD1).raw.prepare('SELECT kind, name FROM events ORDER BY rowid').all();
    expect(stored).toEqual([{ kind: 'open', name: null }, { kind: 'paper', name: 'preview-dscr' }, { kind: 'paper', name: 'download-dscr' }]);
    const s = await (await get(env, '/stats?days=400', KEY)).json() as { paper: Record<string, Record<string, number>> };
    expect(s.paper.dscr).toEqual({ preview: 1, checkout: 1, paid: 1, download: 1 });
    expect(serverCounts({ e: 'paper', f: 'paid-cma', t: 0 })).toBe(true);
    expect(serverCounts({ e: 'paper', f: 'preview-cma', t: 0 })).toBe(false);
    expect(serverCounts({ e: 'tap', f: 'paid-cma', t: 0 })).toBe(false);
  });

  it('counts an order in the period it was opened, and deletes it at the counts’ own age', async () => {
    const env = envOf(), raw = (env.DB as unknown as FakeD1).raw;
    const ago = (days: number) => minute(Date.now() - days * 86_400_000);
    const put = raw.prepare('INSERT INTO orders (order_id, tool, level, amount, started, paid) VALUES (?, ?, ?, ?, ?, ?)');
    put.run('order_a', 'cma', null, 49900, ago(2), ago(2));
    put.run('order_b', 'cma', null, 49900, ago(20), null);
    put.run('order_c', 'cma', null, 49900, ago(KEEP_DAYS + 2), ago(KEEP_DAYS + 2));
    const paper = async (days: number) => (await (await get(env, `/stats?days=${days}`, KEY)).json() as { paper: Record<string, Record<string, number>> }).paper.cma;
    expect(await paper(7)).toMatchObject({ checkout: 1, paid: 1 });
    expect(await paper(30)).toMatchObject({ checkout: 2, paid: 1 });
    await worker.scheduled({} as ScheduledController, env);
    expect(rows(env).map((r) => r.order_id)).toEqual(['order_a', 'order_b']);
  });
});

describe('a tab left open for more than a day (UX-84.0)', () => {
  it('is refused by the Worker past a day, which is why the page never states more', () => {
    const batch = (t: number) => check({ v: 1, page: '/dscr/', from: '', w: 'phone', visit: '0a1b2c3d', ev: [{ e: 'open', t: 0 }, { e: 'leave', t }] });
    expect(DAY).toBe(86_400_000);
    expect(batch(DAY).ok).toBe(true);
    // One late event loses the whole batch, the page's open with it.
    expect(batch(DAY + 1)).toMatchObject({ ok: false });
  });
});
