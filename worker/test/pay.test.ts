/**
 * PAY1: the order is opened at the engine's sum for the paper, and a pass is given only for a payment whose signature
 * checks. GST1 (Rahul, 13-12-2026): no GST until the firm is registered, so the sum is the price alone, as the page shows:
 * the report at Professional Rs. 499, 49900 paise, at Basic Rs. 299, 29900 paise (PRICE2); the DSCR Rs. 199, 19900 paise.
 * With GST on (18%) they were 49900, 29900 and 19900 (tests/price.test.ts holds those).
 * D-BIZ-45: moving up from Basic (Rs. 299) to Advanced (Rs. 399) costs Rs. 100, 10000 paise; to Professional Rs. 200,
 * 20000 paise (by hand: 399 - 299, 499 - 299).
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import worker from '../src/index';

const SECRET = 'test_secret';
const env = { DB: {}, KV: {}, RAZORPAY_KEY_ID: 'rzp_test_x', RAZORPAY_KEY_SECRET: SECRET } as unknown as Env;
const call = (path: string, body: unknown, e = env) => worker.fetch(new Request(`https://api.test/api${path}`, {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
}) as Parameters<typeof worker.fetch>[0], e);
const hmac = async (text: string) => {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(text)))].map((b) => b.toString(16).padStart(2, '0')).join('');
};
const sign = (o: string, p: string) => hmac(`${o}|${p}`);

afterEach(() => vi.unstubAllGlobals());

describe('pay', () => {
  it('answers 503 with no keys, and 400 for a free or unknown tool', async () => {
    expect((await call('/pay/order', { tool: 'dscr' }, { DB: {}, KV: {} } as unknown as Env)).status).toBe(503);
    expect((await call('/pay/order', { tool: 'eligibility' })).status).toBe(400);
    expect((await call('/pay/order', { tool: 'estimate' })).status).toBe(400);
    expect((await call('/pay/order', { tool: 'nope' })).status).toBe(400);
  });
  it('opens an order at the engine\'s sum, never the browser\'s', async () => {
    const f = vi.fn(async () => Response.json({ id: 'order_1', amount: 49900, currency: 'INR' }));
    vi.stubGlobal('fetch', f);
    const r = await call('/pay/order', { tool: 'report', level: 'professional', amount: 1 });
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ order: 'order_1', amount: 49900, currency: 'INR', key: 'rzp_test_x' });
    const sent = JSON.parse((f.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect(sent.amount).toBe(49900);
    expect(sent.notes).toEqual({ tool: 'report', level: 'professional' });
    await call('/pay/order', { tool: 'report', level: 'basic' });
    expect(JSON.parse((f.mock.calls[1] as unknown as [string, RequestInit])[1].body as string).amount).toBe(29900);
    // No level, or one the file does not name, is no price: the report is never charged at a guessed level.
    expect((await call('/pay/order', { tool: 'report' })).status).toBe(400);
    expect((await call('/pay/order', { tool: 'report', level: 'gold' })).status).toBe(400);
    await call('/pay/order', { tool: 'dscr' });
    expect(JSON.parse((f.mock.calls[2] as unknown as [string, RequestInit])[1].body as string).amount).toBe(19900);
  });
  it('gives a pass only for a signature that checks, on our order for that tool', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ amount: 49900, notes: { tool: 'cma' } })));
    const bad = await call('/pay/done', { tool: 'cma', order: 'order_1', payment: 'pay_1', signature: await sign('order_1', 'pay_2') });
    expect(bad.status).toBe(400);
    const other = await call('/pay/done', { tool: 'dscr', order: 'order_1', payment: 'pay_1', signature: await sign('order_1', 'pay_1') });
    expect(other.status).toBe(400);
    const ok = await call('/pay/done', { tool: 'cma', order: 'order_1', payment: 'pay_1', signature: await sign('order_1', 'pay_1') });
    expect(ok.status).toBe(200);
    const { pass, until } = await ok.json() as { pass: string; until: number };
    const [claim, mac] = pass.split('.');
    expect(JSON.parse(atob(claim))).toMatchObject({ tool: 'cma', order: 'order_1' });
    expect(mac).toBe(await hmac(claim));
    expect(Math.round((until - Date.now()) / 86_400_000)).toBe(30);
  });
  it('gives a report pass for the level paid, and none for a level the order was not', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ amount: 29900, notes: { tool: 'report', level: 'basic' } })));
    const s = await sign('order_2', 'pay_2');
    expect((await call('/pay/done', { tool: 'report', level: 'professional', order: 'order_2', payment: 'pay_2', signature: s })).status).toBe(400);
    const ok = await call('/pay/done', { tool: 'report', level: 'basic', order: 'order_2', payment: 'pay_2', signature: s });
    expect(ok.status).toBe(200);
    expect(JSON.parse(atob(((await ok.json()) as { pass: string }).pass.split('.')[0]))).toMatchObject({ tool: 'report', level: 'basic' });
  });
  it('moves a report up a level for the difference, until the first pass ends, never longer (D-BIZ-45)', async () => {
    // The Basic pass held: paid 10 days ago, 20 days left.
    const until = Date.now() + 20 * 86_400_000, claim = btoa(JSON.stringify({ tool: 'report', level: 'basic', until, order: 'order_b' }));
    const from = `${claim}.${await hmac(claim)}`;
    const f = vi.fn(async () => Response.json({ id: 'order_u', amount: 10000, currency: 'INR' }));
    vi.stubGlobal('fetch', f);
    expect((await call('/pay/order', { tool: 'report', level: 'advanced', from })).status).toBe(200);
    const sent = JSON.parse((f.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect(sent.amount).toBe(10000);
    expect(sent.notes).toEqual({ tool: 'report', level: 'advanced', from: 'basic', of: 'order_b' });
    await call('/pay/order', { tool: 'report', level: 'professional', from });
    expect(JSON.parse((f.mock.calls[1] as unknown as [string, RequestInit])[1].body as string).amount).toBe(20000);
    // Never down, never sideways, never another paper, never a forged or ended pass.
    expect((await call('/pay/order', { tool: 'report', level: 'basic', from })).status).toBe(400);
    expect((await call('/pay/order', { tool: 'cma', from })).status).toBe(400);
    expect((await call('/pay/order', { tool: 'report', level: 'advanced', from: `${claim}.${'f'.repeat(64)}` })).status).toBe(400);
    const old = btoa(JSON.stringify({ tool: 'report', level: 'basic', until: Date.now() - 1, order: 'order_b' }));
    expect((await call('/pay/order', { tool: 'report', level: 'advanced', from: `${old}.${await hmac(old)}` })).status).toBe(400);

    // Paid: the pass opens Advanced until the Basic pass ends.
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ amount: 10000, notes: { tool: 'report', level: 'advanced', from: 'basic', of: 'order_b' } })));
    const s2 = await sign('order_u', 'pay_u');
    const ok = await call('/pay/done', { tool: 'report', level: 'advanced', from, order: 'order_u', payment: 'pay_u', signature: s2 });
    expect(ok.status).toBe(200);
    const got = await ok.json() as { pass: string; until: number };
    expect(got.until).toBe(until);
    expect(JSON.parse(atob(got.pass.split('.')[0]))).toMatchObject({ tool: 'report', level: 'advanced', until });
    // The difference's order never opens a full pass on its own.
    expect((await call('/pay/done', { tool: 'report', level: 'advanced', order: 'order_u', payment: 'pay_u', signature: s2 })).status).toBe(400);
  });
});
