/**
 * PAY1: the order is opened at the engine's sum for the paper, and a pass is given only for a payment whose signature
 * checks. GST1 (Rahul, 13-12-2026): no GST until the firm is registered, so the sum is the price alone, as the page shows:
 * the report at Professional Rs. 499, 49900 paise, at Basic Rs. 299, 29900 paise (PRICE2); the DSCR Rs. 199, 19900 paise.
 * With GST on (18%) they were 49900, 29900 and 19900 (tests/price.test.ts holds those).
 * D-BIZ-45: moving up from Basic (Rs. 299) to Advanced (Rs. 399) costs Rs. 100, 10000 paise; to Professional Rs. 200,
 * 20000 paise (by hand: 399 - 299, 499 - 299).
 * P1d: a pass runs 30 days from the payment's own time at Razorpay (by hand: 1,797,000,000 s + 30 x 86,400 s =
 * 1,799,592,000 s), so the same payment checked again gives the same pass; an order alone (no signature, after a reload
 * in a UPI app) gives it only once Razorpay holds a captured payment on it.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import worker from '../src/index';
import { keysReady, modeOf } from '../src/pay';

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

/** When the stand-in payment was taken, Unix seconds, and when its pass ends (by hand: + 30 days of 86,400 s), in ms. */
const TAKEN = 1_797_000_000, ENDS = 1_799_592_000_000;
interface Pay { id: string; status: string; amount?: number; order_id?: string; created_at?: number }
/** Razorpay as the Worker reads it: one order and the payments made on it. */
const razorpay = (order: { amount: number; status?: string; notes: Record<string, string> }, pays: Pay[] = [{ id: 'pay_1', status: 'captured' }]) => {
  const f = vi.fn(async (url: string | URL | Request) => {
    const u = String(url), id = /orders\/([\w-]+)/.exec(u)?.[1] ?? '';
    return u.endsWith('/payments')
      ? Response.json({ entity: 'collection', count: pays.length, items: pays.map((p) => ({ amount: order.amount, order_id: id, created_at: TAKEN, ...p })) })
      : Response.json({ id, status: 'paid', ...order });
  });
  vi.stubGlobal('fetch', f);
  return f;
};

describe('pay', () => {
  it('answers 503 with no keys, and 400 for a free or unknown tool', async () => {
    expect((await call('/pay/order', { tool: 'dscr' }, { DB: {}, KV: {} } as unknown as Env)).status).toBe(503);
    expect((await call('/pay/order', { tool: 'eligibility' })).status).toBe(400);
    expect((await call('/pay/order', { tool: 'estimate' })).status).toBe(400);
    expect((await call('/pay/order', { tool: 'nope' })).status).toBe(400);
  });
  it('says why Razorpay turned an order away: its status, code and words, and no key', async () => {
    // Razorpay's own answer to a key it does not know (read from api.razorpay.com on 23-12-2026 with no key: 401, BAD_REQUEST_ERROR).
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ error: { code: 'BAD_REQUEST_ERROR', description: 'Authentication failed' } }, { status: 401 })));
    const r = await call('/pay/order', { tool: 'dscr' }), text = await r.text();
    expect(r.status).toBe(502);
    expect(JSON.parse(text)).toEqual({ error: 'the payment could not start', razorpay: { status: 401, code: 'BAD_REQUEST_ERROR', says: 'Authentication failed' } });
    expect(text).not.toContain(SECRET);
    expect(text).not.toContain('rzp_test_x');
    // An answer that is not Razorpay's JSON (a gateway's page) still says its status.
    vi.stubGlobal('fetch', vi.fn(async () => new Response('<html>', { status: 503 })));
    expect(await (await call('/pay/order', { tool: 'dscr' })).json()).toEqual({ error: 'the payment could not start', razorpay: { status: 503 } });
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
    razorpay({ amount: 49900, notes: { tool: 'cma' } });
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
    expect(until).toBe(ENDS);
  });
  it('gives a report pass for the level paid, and none for a level the order was not', async () => {
    razorpay({ amount: 29900, notes: { tool: 'report', level: 'basic' } }, [{ id: 'pay_2', status: 'captured' }]);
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
    razorpay({ amount: 10000, notes: { tool: 'report', level: 'advanced', from: 'basic', of: 'order_b' } }, [{ id: 'pay_u', status: 'captured' }]);
    const s2 = await sign('order_u', 'pay_u');
    const ok = await call('/pay/done', { tool: 'report', level: 'advanced', from, order: 'order_u', payment: 'pay_u', signature: s2 });
    expect(ok.status).toBe(200);
    const got = await ok.json() as { pass: string; until: number };
    expect(got.until).toBe(until);
    expect(JSON.parse(atob(got.pass.split('.')[0]))).toMatchObject({ tool: 'report', level: 'advanced', until });
    // The difference's order never opens a full pass on its own.
    expect((await call('/pay/done', { tool: 'report', level: 'advanced', order: 'order_u', payment: 'pay_u', signature: s2 })).status).toBe(400);
  });
  it('gives the same pass however often one payment is checked, never a longer one (P1d)', async () => {
    razorpay({ amount: 19900, notes: { tool: 'dscr' } });
    const body = { tool: 'dscr', order: 'order_1', payment: 'pay_1', signature: await sign('order_1', 'pay_1') };
    const first = await (await call('/pay/done', body)).json() as { pass: string; until: number };
    vi.useFakeTimers({ now: Date.now() + 9 * 86_400_000, toFake: ['Date'] });
    try {
      const again = await (await call('/pay/done', body)).json() as { pass: string; until: number };
      const byOrder = await (await call('/pay/status', { tool: 'dscr', order: 'order_1' })).json() as { pass: string; until: number; paid: boolean; payment: string };
      expect(again).toEqual(first);
      expect(first.until).toBe(ENDS);
      expect(byOrder).toEqual({ paid: true, payment: 'pay_1', pass: first.pass, tool: 'dscr', until: ENDS });
    } finally { vi.useRealTimers(); }
  });
  it('opens a paper only on a captured payment: not an authorised one, a refunded one, or one on another order', async () => {
    const body = { tool: 'dscr', order: 'order_1', payment: 'pay_1', signature: await sign('order_1', 'pay_1') };
    razorpay({ amount: 19900, notes: { tool: 'dscr' } }, [{ id: 'pay_1', status: 'authorized' }]);
    expect((await call('/pay/done', body)).status).toBe(409);
    razorpay({ amount: 19900, notes: { tool: 'dscr' } }, [{ id: 'pay_1', status: 'refunded' }]);
    expect((await call('/pay/done', body)).status).toBe(400);
    razorpay({ amount: 19900, notes: { tool: 'dscr' } }, [{ id: 'pay_1', status: 'captured', order_id: 'order_9' }]);
    expect((await call('/pay/done', body)).status).toBe(409);
    razorpay({ amount: 19900, notes: { tool: 'dscr' } }, [{ id: 'pay_1', status: 'captured', amount: 100 }]);
    expect((await call('/pay/done', body)).status).toBe(409);
    razorpay({ amount: 19900, notes: { tool: 'dscr' } }, []);
    expect((await call('/pay/done', body)).status).toBe(409);
  });
  it('finds a payment again from its order alone, and says waiting, failed or unpaid until Razorpay has captured it (P1d, UX-79.3a)', async () => {
    const ask = async (tool = 'dscr') => { const r = await call('/pay/status', { tool, order: 'order_1' }); return { status: r.status, ...(await r.json() as object) }; };
    // Nobody tried: the buyer closed the payment screen.
    razorpay({ amount: 19900, status: 'created', notes: { tool: 'dscr' } }, []);
    expect(await ask()).toEqual({ status: 200, paid: false, state: 'unpaid' });
    // The UPI app has it, or the bank has not said yet, or the order was tried and Razorpay lists no payment yet.
    razorpay({ amount: 19900, status: 'attempted', notes: { tool: 'dscr' } }, [{ id: 'pay_1', status: 'created' }]);
    expect(await ask()).toEqual({ status: 200, paid: false, state: 'waiting' });
    razorpay({ amount: 19900, status: 'attempted', notes: { tool: 'dscr' } }, [{ id: 'pay_1', status: 'authorized' }]);
    expect(await ask()).toEqual({ status: 200, paid: false, state: 'waiting' });
    razorpay({ amount: 19900, status: 'attempted', notes: { tool: 'dscr' } }, []);
    expect(await ask()).toEqual({ status: 200, paid: false, state: 'waiting' });
    // Failed (UX-79.3a): every try failed and none is in flight, so the buyer may pay again at once. One still in
    // flight beside a failed one is waiting, never failed: a second window there would be a second debit.
    razorpay({ amount: 19900, status: 'attempted', notes: { tool: 'dscr' } }, [{ id: 'pay_1', status: 'failed' }]);
    expect(await ask()).toEqual({ status: 200, paid: false, state: 'failed' });
    razorpay({ amount: 19900, status: 'attempted', notes: { tool: 'dscr' } }, [{ id: 'pay_0', status: 'failed' }, { id: 'pay_1', status: 'failed' }]);
    expect(await ask()).toEqual({ status: 200, paid: false, state: 'failed' });
    razorpay({ amount: 19900, status: 'attempted', notes: { tool: 'dscr' } }, [{ id: 'pay_0', status: 'failed' }, { id: 'pay_1', status: 'created' }]);
    expect(await ask()).toEqual({ status: 200, paid: false, state: 'waiting' });
    razorpay({ amount: 19900, status: 'attempted', notes: { tool: 'dscr' } }, [{ id: 'pay_0', status: 'failed' }, { id: 'pay_1', status: 'authorized' }]);
    expect(await ask()).toEqual({ status: 200, paid: false, state: 'waiting' });
    // A second try went through after a failed first: the captured one is the payment.
    razorpay({ amount: 19900, notes: { tool: 'dscr' } }, [{ id: 'pay_0', status: 'failed' }, { id: 'pay_1', status: 'captured' }]);
    expect(await ask()).toMatchObject({ status: 200, paid: true, payment: 'pay_1', until: ENDS });
    // Money that went back opens nothing; nor does an order for another paper, or an order id that is not one.
    razorpay({ amount: 19900, notes: { tool: 'dscr' } }, [{ id: 'pay_1', status: 'refunded' }]);
    expect(await ask()).toEqual({ status: 200, paid: false, state: 'unpaid' });
    razorpay({ amount: 19900, notes: { tool: 'dscr' } });
    expect((await ask('cma')).status).toBe(400);
    expect((await call('/pay/status', { tool: 'dscr', order: 'order 1; drop' })).status).toBe(400);
    expect((await call('/pay/status', { tool: 'dscr' })).status).toBe(400);
  });
  it('mints no pass for an order whose payment is not captured, by either door, in any state (UX-83.0)', async () => {
    // The live payment of 23-12-2026 opened its document after Razorpay's window said "Payment could not be completed":
    // Razorpay held a captured payment. Every other state of the order and of its payment must open nothing.
    const signed = { tool: 'dscr', order: 'order_1', payment: 'pay_1', signature: await sign('order_1', 'pay_1') };
    const orders = ['created', 'attempted', 'paid'], payments = ['created', 'authorized', 'failed', 'refunded'], minted: string[] = [];
    for (const o of orders) for (const pays of [[], ...payments.map((p) => [{ id: 'pay_1', status: p }]), [{ id: 'pay_0', status: 'failed' }, { id: 'pay_1', status: 'authorized' }]]) {
      razorpay({ amount: 19900, status: o, notes: { tool: 'dscr' } }, pays);
      for (const [door, body] of [['/pay/done', signed], ['/pay/status', { tool: 'dscr', order: 'order_1' }]] as const) {
        const r = await call(door, body), j = await r.json() as Record<string, unknown>;
        if (j.pass !== undefined || j.until !== undefined || j.paid === true) minted.push(`${door} order ${o}, payments ${pays.map((p) => p.status).join('+') || 'none'}`);
      }
    }
    expect(minted).toEqual([]);
    // The same order with a captured payment is the one case that opens, so the cases above test the right thing.
    razorpay({ amount: 19900, status: 'attempted', notes: { tool: 'dscr' } }, [{ id: 'pay_0', status: 'failed' }, { id: 'pay_1', status: 'captured' }]);
    expect(await (await call('/pay/status', { tool: 'dscr', order: 'order_1' })).json()).toMatchObject({ paid: true, payment: 'pay_1', until: ENDS });
    expect(await (await call('/pay/done', signed)).json()).toMatchObject({ until: ENDS });
  });
  it('takes a payment on a test key only while the site is not live, and says the mode, never the key (P1d)', async () => {
    expect([modeOf('rzp_live_abc'), modeOf('rzp_test_abc'), modeOf('abc'), modeOf(undefined)]).toEqual(['live', 'test', undefined, undefined]);
    expect(keysReady('rzp_test_x', SECRET, false)).toBe(true);
    expect(keysReady('rzp_test_x', SECRET, true)).toBe(false);
    expect(keysReady('rzp_live_x', SECRET, true)).toBe(true);
    expect(keysReady('rzp_live_x', undefined, true)).toBe(false);
    const health = async (e: unknown) => (await worker.fetch(new Request('https://api.test/health') as Parameters<typeof worker.fetch>[0], e as Env)).text();
    const seen = await health({ ...env, RAZORPAY_KEY_ID: 'rzp_live_Abc123', RAZORPAY_KEY_SECRET: 'the_secret_value' });
    expect(JSON.parse(seen)).toMatchObject({ pay: 'live', payReady: true });
    expect(seen).not.toMatch(/Abc123|the_secret_value/);
    expect(JSON.parse(await health(env))).toMatchObject({ pay: 'test' });
    expect(JSON.parse(await health({ DB: {}, KV: {} }))).toMatchObject({ pay: null, payReady: false });
  });
});
