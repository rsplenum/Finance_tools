/**
 * SUBS8: a plan bought by Razorpay for a signed-in account, run against the real migrations (worker/test/d1.ts) with a
 * passkey signed by a real key and Razorpay faked by its documented shapes. Sums by hand (GST off until registration,
 * GST1; with GST at 18% in tests/plan-price.test.ts): Pro Rs. 4,999 = 4,99,900 paise; Enterprise Rs. 17,999 =
 * 17,99,900 paise. A plan runs 365 days from its payment, a renewal from the end of the plan it renews. SUBS11 (D-BIZ-58):
 * Monthly Rs. 999 = 99,900 paise for 30 days (30 x 86,400,000 ms = 2,592,000,000 ms), its 30 AI reads counted by the
 * days each payment buys, not by the calendar month.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import worker from '../src/index';
import { b64u } from '../src/passkey';
import { NOTICE } from '../../engine/account';
import PRICE from '../../engine/data/price.json';
import { countKey, monthOf } from '../src/plan';
import { authenticator } from './authenticator';
import { d1, type FakeD1 } from './d1';

const SITE = 'https://subs8.finance-tools-9if.pages.dev', RP = 'subs8.finance-tools-9if.pages.dev', SECRET = 'test_secret';
const DAY = 86_400_000, YEAR = 365 * DAY;
const MONTH = PRICE.gst.charged ? 117_882 : 99_900, PRO = PRICE.gst.charged ? 589_882 : 499_900, ENTERPRISE = PRICE.gst.charged ? 2_123_882 : 1_799_900;
const kv = () => { const m = new Map<string, string>(); return { m, get: async (k: string) => m.get(k) ?? null, put: async (k: string, v: string) => void m.set(k, v), delete: async (k: string) => void m.delete(k) }; };
const limiter = () => ({ limit: async () => ({ success: true }) });
const envOf = (db: FakeD1, over: Record<string, unknown> = {}) => ({ READ_ORIGINS: '.finance-tools-9if.pages.dev', ACCOUNTS: db, KV: kv(),
  EVENTS_LIMIT: limiter(), ACCOUNT_LIMIT: limiter(), ACCOUNT_GUESS: limiter(), RAZORPAY_KEY_ID: 'rzp_test_x', RAZORPAY_KEY_SECRET: SECRET,
  ANTHROPIC_API_KEY: 'test-key', READ_MODEL: 'claude-opus-5-5', READ_PER_IP: '1', READ_PER_DAY: '1', ...over }) as unknown as Env;
const fresh = (over: Record<string, unknown> = {}, before?: string) => { const db = d1(new URL('../migrations-accounts', import.meta.url).pathname, before); return { db, env: envOf(db, over) }; };
async function call(env: Env, path: string, body: unknown = {}, token?: string) {
  const r = await worker.fetch(new Request(`https://api.test/api${path}`, { method: 'POST', body: JSON.stringify(body),
    headers: { 'content-type': 'application/json', origin: SITE, 'cf-connecting-ip': '203.0.113.9', ...(token ? { authorization: `Bearer ${token}` } : {}) } }) as Parameters<typeof worker.fetch>[0], env);
  return { status: r.status, body: await r.json() as Record<string, any> };
}
async function signUp(env: Env) {
  const k = await authenticator(RP, SITE), challenge = (await call(env, '/account/challenge')).body.challenge as string;
  const r = await call(env, '/account/new', { account: b64u.enc(crypto.getRandomValues(new Uint8Array(16))), passkey: await k.create(challenge), wrapped: null,
    recovery: { auth: b64u.enc(crypto.getRandomValues(new Uint8Array(32))), key: 'cmVjb3Zlcnk' }, device: 'Chrome on Android', notice: NOTICE });
  return { token: r.body.token as string, account: r.body.account as string };
}
const hmac = async (text: string) => {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(text)))].map((b) => b.toString(16).padStart(2, '0')).join('');
};
/** Razorpay faked: orders kept as opened, read back by id; the AI answers a read. */
function fakes() {
  const orders = new Map<string, Record<string, any>>(), opened: Record<string, any>[] = [];
  let n = 0, ai = 0;
  vi.stubGlobal('fetch', vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    const u = String(url);
    if (u.endsWith('/v1/orders')) {
      const o = { id: `order_${++n}`, currency: 'INR', ...JSON.parse(String(init?.body)) };
      orders.set(o.id, o); opened.push(o);
      return Response.json(o);
    }
    const m = /\/v1\/orders\/(\w+)$/.exec(u);
    if (m) return orders.has(m[1]) ? Response.json(orders.get(m[1])) : new Response('{}', { status: 404 });
    ai++;
    return Response.json({ id: 'msg_1', type: 'message', role: 'assistant', stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 },
      content: [{ type: 'text', text: JSON.stringify({ yearsAt: { page: 1, line: 1 }, unitsAt: { page: 0, line: 0 }, placements: [], totals: [] }) }] });
  }));
  return { orders, opened, calls: () => ai };
}
async function buy(env: Env, token: string, plan = 'pro', payment = `pay_${Math.random().toString(36).slice(2, 10)}`) {
  const o = await call(env, '/account/plan-order', { plan }, token);
  if (o.status !== 200) return o;
  return call(env, '/account/plan-done', { plan, order: o.body.order, payment, signature: await hmac(`${o.body.order}|${payment}`) }, token);
}
const lines = [{ page: 1, line: 1, text: 'Revenue from operations 390.00 345.00' }];
const read = async (env: Env, token?: string) => (await worker.fetch(new Request('https://api.test/api/read', { method: 'POST', body: JSON.stringify({ lines }),
  headers: { 'content-type': 'application/json', origin: SITE, 'cf-connecting-ip': '203.0.113.9', ...(token ? { authorization: `Bearer ${token}` } : {}) } }) as Parameters<typeof worker.fetch>[0], env)).status;
afterEach(() => { vi.unstubAllGlobals(); });

describe('a plan is bought for the account at the engine\'s sum', () => {
  it('opens the order at the file\'s sum, never the browser\'s, its notes the plan and the random account id only', async () => {
    const { env } = fresh(), f = fakes(), me = await signUp(env);
    const r = await call(env, '/account/plan-order', { plan: 'pro', amount: 1 }, me.token);
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ amount: PRO, currency: 'INR', key: 'rzp_test_x', plan: 'pro', what: 'Pro' });
    expect(f.opened[0]).toMatchObject({ amount: PRO, notes: { plan: 'pro', account: me.account } });
    expect(Object.keys(f.opened[0].notes)).toEqual(['plan', 'account']);
    expect((await call(env, '/account/plan-order', { plan: 'enterprise' }, me.token)).body.amount).toBe(ENTERPRISE);
  });
  it('is refused signed out, for a plan not sold, and says so without the keys', async () => {
    const { env } = fresh(); fakes();
    const me = await signUp(env);
    expect((await call(env, '/account/plan-order', { plan: 'pro' })).status).toBe(401);
    expect((await call(env, '/account/plan-order', { plan: 'gold' }, me.token)).status).toBe(400);
    const bare = fresh({ RAZORPAY_KEY_ID: undefined }), u = await signUp(bare.env);
    expect((await call(bare.env, '/account/plan-order', { plan: 'pro' }, u.token)).status).toBe(503);
  });
  it('keeps the plan only for a payment whose signature checks and whose order was this account\'s', async () => {
    const { env } = fresh(); fakes();
    const a = await signUp(env), b = await signUp(env);
    const o = await call(env, '/account/plan-order', { plan: 'pro' }, a.token);
    expect((await call(env, '/account/plan-done', { plan: 'pro', order: o.body.order, payment: 'pay_1', signature: 'f'.repeat(64) }, a.token)).status).toBe(400);
    const signature = await hmac(`${o.body.order}|pay_1`);
    // Another account cannot take this account's order, nor one plan's order for another plan.
    expect((await call(env, '/account/plan-done', { plan: 'pro', order: o.body.order, payment: 'pay_1', signature }, b.token)).status).toBe(400);
    expect((await call(env, '/account/plan-done', { plan: 'enterprise', order: o.body.order, payment: 'pay_1', signature }, a.token)).status).toBe(400);
    expect((await call(env, '/account/me', {}, a.token)).body.plan).toBeNull();
    const done = await call(env, '/account/plan-done', { plan: 'pro', order: o.body.order, payment: 'pay_1', signature }, a.token);
    expect(done.status).toBe(200);
    expect(done.body.plan).toMatchObject({ plan: 'pro', what: 'Pro', reads: 30, people: 1 });
    expect(done.body.plan.until - Date.now()).toBeGreaterThan(YEAR - 60_000);
    expect(done.body.plan.until - Date.now()).toBeLessThanOrEqual(YEAR);
    // Sent twice, the payment is kept once and its days are not added again.
    const again = await call(env, '/account/plan-done', { plan: 'pro', order: o.body.order, payment: 'pay_1', signature }, a.token);
    expect(again.body.plan.until).toBe(done.body.plan.until);
    expect((await call(env, '/account/me', {}, b.token)).body.plan).toBeNull();
  });
  it('renews from the end of the plan held, one year ahead at most; another plan waits for the end', async () => {
    const { env, db } = fresh(); fakes();
    const me = await signUp(env);
    const first = (await buy(env, me.token)).body.plan.until as number;
    expect((await buy(env, me.token, 'enterprise')).body).toMatchObject({ other: true });
    const second = (await buy(env, me.token)).body.plan.until as number;
    expect(second - first).toBe(YEAR);
    const ahead = await buy(env, me.token);
    expect(ahead.status).toBe(409);
    expect(ahead.body.ahead).toBe(true);
    const rows = db.raw.prepare('SELECT plan, paise, start, until FROM plans ORDER BY start').all() as { plan: string; paise: number; start: number; until: number }[];
    expect(rows).toHaveLength(2);
    expect(rows.map((r) => r.paise)).toEqual([PRO, PRO]);
    expect(rows[1].start).toBe(rows[0].until);
    // ACCT3: the dashboard lists each payment, the renewal first, with the sum paid and the year it bought.
    const paid = (await call(env, '/account/me', {}, me.token)).body.payments as { plan: string; what: string; paise: number; start: number; until: number; payment: string }[];
    expect(paid.map((p) => [p.plan, p.what, p.paise])).toEqual([['pro', 'Pro', PRO], ['pro', 'Pro', PRO]]);
    expect(paid.map((p) => p.start)).toEqual([rows[1].start, rows[0].start]);
    expect(paid.map((p) => p.until)).toEqual([rows[1].until, rows[0].until]);
    expect(paid.every((p) => /^pay_/.test(p.payment))).toBe(true);
  });
  it('lets another plan be bought once the plan held has ended, and gives Enterprise its people\'s reads', async () => {
    const { env, db } = fresh(); fakes();
    const me = await signUp(env);
    await buy(env, me.token);
    // The Pro plan ended yesterday.
    db.raw.prepare('UPDATE plans SET start = start - ?, until = until - ?').run(YEAR + DAY, YEAR + DAY);
    expect((await call(env, '/account/me', {}, me.token)).body.plan).toBeNull();
    const e = await buy(env, me.token, 'enterprise');
    expect(e.status).toBe(200);
    expect(e.body.plan).toMatchObject({ plan: 'enterprise', people: 3, reads: 90 });
  });
});

describe('the plan\'s counts', () => {
  it('counts papers made under the plan, loosely, and none without one', async () => {
    const { env } = fresh(); fakes();
    const me = await signUp(env);
    expect((await call(env, '/account/use', { kind: 'paper' }, me.token)).body.counted).toBe(false);
    await buy(env, me.token);
    for (let i = 0; i < 3; i++) await call(env, '/account/use', { kind: 'paper' }, me.token);
    expect((await call(env, '/account/use', { kind: 'gold' }, me.token)).status).toBe(400);
    expect((await call(env, '/account/me', {}, me.token)).body.uses).toEqual({ paper: 3, read: 0 });
  });
  it('counts AI reads strictly against the month, then the free caps, and gives one back when a read fails', async () => {
    const { env, db } = fresh(); const f = fakes();
    const me = await signUp(env);
    // No plan: the free caps (one a day here).
    expect(await read(env, me.token)).toBe(200);
    expect(await read(env, me.token)).toBe(429);
    await buy(env, me.token);
    expect(await read(env, me.token)).toBe(200);
    expect((await call(env, '/account/me', {}, me.token)).body.uses.read).toBe(1);
    db.raw.prepare("UPDATE uses SET n = 29 WHERE kind = 'read'").run();
    expect(await read(env, me.token)).toBe(200);
    const before = f.calls();
    expect(await read(env, me.token)).toBe(429);
    expect(f.calls()).toBe(before);
    expect((db.raw.prepare("SELECT n FROM uses WHERE kind = 'read'").get() as { n: number }).n).toBe(30);
    // The month used, a new day's free read still reads, off the plan's count: paying never leaves fewer reads.
    (env as unknown as { KV: unknown }).KV = kv();
    expect(await read(env, me.token)).toBe(200);
    expect((db.raw.prepare("SELECT n FROM uses WHERE kind = 'read'").get() as { n: number }).n).toBe(30);
    // A failed read is given back: the AI stops short.
    db.raw.prepare("UPDATE uses SET n = 10 WHERE kind = 'read'").run();
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ id: 'm', type: 'message', role: 'assistant', stop_reason: 'max_tokens', usage: { input_tokens: 1, output_tokens: 1 }, content: [{ type: 'text', text: '{' }] })));
    expect(await read(env, me.token)).toBe(502);
    expect((db.raw.prepare("SELECT n FROM uses WHERE kind = 'read'").get() as { n: number }).n).toBe(10);
  });
  it('counts by India\'s calendar month', () => {
    // 31-12-2026 at 19:00 in London is 01-01-2027 at 00:30 in India.
    expect(monthOf(Date.UTC(2026, 11, 31, 19, 0))).toBe('2027-01');
    expect(monthOf(Date.UTC(2026, 11, 31, 18, 0))).toBe('2026-12');
  });
});

describe('the monthly plan (SUBS11)', () => {
  it('is bought at ₹999 for 30 days, renewed one month ahead at most, and Pro waits for its end', async () => {
    const { env, db } = fresh(); const f = fakes();
    const me = await signUp(env);
    const t0 = Date.now(), first = await buy(env, me.token, 'month');
    expect(f.opened[0]).toMatchObject({ amount: MONTH, notes: { plan: 'month', account: me.account } });
    expect(first.body.plan).toMatchObject({ plan: 'month', what: 'Monthly', reads: 30, people: 1, readsBy: 'pass' });
    const until1 = first.body.plan.until as number;
    expect(until1 - t0).toBeGreaterThanOrEqual(2_592_000_000);
    expect(until1 - Date.now()).toBeLessThanOrEqual(2_592_000_000);
    expect((await buy(env, me.token, 'pro')).body).toMatchObject({ other: true });
    const second = await buy(env, me.token, 'month');
    expect(second.body.plan.until - until1).toBe(2_592_000_000);
    // Still the first month running: its start is the one counted.
    expect(second.body.plan.since).toBe(first.body.plan.since);
    const ahead = await buy(env, me.token, 'month');
    expect(ahead.status).toBe(409);
    expect(ahead.body.error).toContain('renewed in its last 30 days');
    expect((db.raw.prepare('SELECT paise FROM plans').all() as { paise: number }[]).map((r) => r.paise)).toEqual([MONTH, MONTH]);
  });
  it('counts its 30 reads by the month paid for, however the calendar falls, and a renewal starts its own 30', async () => {
    const { env, db } = fresh(); fakes();
    const me = await signUp(env);
    await buy(env, me.token, 'month');
    await buy(env, me.token, 'month');
    // The first month was paid 20 days ago, so it began in another calendar month as often as not: its reads still count.
    db.raw.prepare('UPDATE plans SET start = start - ?, until = until - ?').run(20 * DAY, 20 * DAY);
    expect(await read(env, me.token)).toBe(200);
    const m = (await call(env, '/account/me', {}, me.token)).body;
    expect(m.uses.read).toBe(1);
    const key = (db.raw.prepare("SELECT month FROM uses WHERE kind = 'read'").get() as { month: string }).month;
    expect(key).toBe(`pass-${m.plan.since}`);
    db.raw.prepare("UPDATE uses SET n = 30 WHERE kind = 'read'").run();
    (env as unknown as { KV: unknown }).KV = kv();
    expect(await read(env, me.token)).toBe(200);
    // The 30 used: the free read of the day took that one, and the next is refused.
    expect(await read(env, me.token)).toBe(429);
    expect((db.raw.prepare("SELECT n FROM uses WHERE kind = 'read'").get() as { n: number }).n).toBe(30);
    // Eleven days on, the renewal runs: its own 30 reads, the plan to its end.
    db.raw.prepare('UPDATE plans SET start = start - ?, until = until - ?').run(11 * DAY, 11 * DAY);
    const r = (await call(env, '/account/me', {}, me.token)).body;
    expect(r.uses).toEqual({ paper: 0, read: 0 });
    expect(r.plan.since).toBe(m.plan.since + 2_592_000_000 - 11 * DAY);
    expect(await read(env, me.token)).toBe(200);
    expect((await call(env, '/account/me', {}, me.token)).body.uses.read).toBe(1);
  });
  it('keys a yearly plan by the calendar month and a monthly one by its payment', () => {
    const now = Date.UTC(2026, 11, 31, 19, 0);
    expect(countKey({ since: 5, readsBy: 'month' }, now)).toBe('2027-01');
    expect(countKey({ since: 5, readsBy: 'pass' }, now)).toBe('pass-5');
  });
});

describe('the account and its plan end together; a database without 0004 still works', () => {
  it('deletes the plan\'s rows with the account', async () => {
    const { env, db } = fresh(); fakes();
    const me = await signUp(env);
    await buy(env, me.token);
    await call(env, '/account/use', { kind: 'paper' }, me.token);
    expect((await call(env, '/account/delete', {}, me.token)).status).toBe(200);
    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM plans').get()).toEqual({ n: 0 });
    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM uses').get()).toEqual({ n: 0 });
  });
  it('runs on a database without 0004: no plan, none to buy, reads on the free caps, the account deleted', async () => {
    const { env } = fresh({}, '0004'); fakes();
    const me = await signUp(env);
    const m = await call(env, '/account/me', {}, me.token);
    expect(m.status).toBe(200);
    expect(m.body.plan).toBeNull();
    expect(m.body.uses).toBeUndefined();
    expect(m.body.payments).toBeUndefined();
    expect((await call(env, '/account/plan-order', { plan: 'pro' }, me.token)).status).toBe(503);
    expect((await call(env, '/account/use', { kind: 'paper' }, me.token)).body.counted).toBe(false);
    expect(await read(env, me.token)).toBe(200);
    expect((await call(env, '/account/delete', {}, me.token)).status).toBe(200);
  });
  it('keeps no name, email or address with a plan', () => {
    const sql = readFileSync('worker/migrations-accounts/0004_plans.sql', 'utf8');
    expect(sql.replace(/--.*$/gm, '')).not.toMatch(/email|name|phone|address|gstin|pan\b/i);
  });
});
