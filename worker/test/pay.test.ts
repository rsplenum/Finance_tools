/**
 * PAY1: the order is opened at the engine's sum for the paper (its price plus GST at 18%), and a pass is given only for a
 * payment whose signature checks. Worked by hand: the report Rs. 499 + 18% (Rs. 89.82) = Rs. 588.82, 58882 paise; the
 * DSCR Rs. 199 + 18% (Rs. 35.82) = Rs. 234.82, 23482 paise.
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
    const f = vi.fn(async () => Response.json({ id: 'order_1', amount: 58882, currency: 'INR' }));
    vi.stubGlobal('fetch', f);
    const r = await call('/pay/order', { tool: 'report', amount: 1 });
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ order: 'order_1', amount: 58882, currency: 'INR', key: 'rzp_test_x' });
    const sent = JSON.parse((f.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect(sent.amount).toBe(58882);
    expect(sent.notes).toEqual({ tool: 'report' });
    await call('/pay/order', { tool: 'dscr' });
    expect(JSON.parse((f.mock.calls[1] as unknown as [string, RequestInit])[1].body as string).amount).toBe(23482);
  });
  it('gives a pass only for a signature that checks, on our order for that tool', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ amount: 58882, notes: { tool: 'cma' } })));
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
});
