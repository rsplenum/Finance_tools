/**
 * SUBS8: a plan bought from the page, the site's own code (account/plan.ts, pay.ts) run against the real Worker in
 * process over the real migrations, with a passkey signed by a real key and Razorpay faked by its documented shapes
 * (an order kept as opened and read back by id; the checkout calling back with an HMAC-SHA256 of "order|payment").
 * Sums by hand (GST off until registration, GST1): Pro Rs. 4,999 = 4,99,900 paise, 30 AI reads a month for one person;
 * the project report's Basic Rs. 299 and Professional Rs. 499, so moving up costs Rs. 200 = 20,000 paise (D-BIZ-45).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import PRICE from '../engine/data/price.json';
import { makeAccount, type Deps } from '../site/src/account/account';
import { post, useFetch } from '../site/src/account/api';
import { memoryMe, useMeStore } from '../site/src/account/local';
import type { MadePasskey, UsedPasskey } from '../site/src/account/passkey';
import { buyPlan, countPaper, forgetPlan, planHeld, refreshPlan } from '../site/src/account/plan';
import { memoryBackend } from '../site/src/clients/store';
import { buy, dueFor, locked } from '../site/src/pay';
import { unmarked } from '../site/src/doc/firm';

interface Key { id: string; prf: Uint8Array; create(c: string): Promise<MadePasskey>; get(c: string): Promise<UsedPasskey> }
interface Db { raw: { prepare(sql: string): { all(...a: unknown[]): Record<string, unknown>[] } } }
const at = (p: string) => new URL(p, import.meta.url).pathname;
const { default: worker } = await import(/* @vite-ignore */ at('../worker/src/index.ts')) as { default: { fetch(r: Request, env: unknown): Promise<Response> } };
const { d1 } = await import(/* @vite-ignore */ at('../worker/test/d1.ts')) as { d1(dir: string): Db };
const { authenticator } = await import(/* @vite-ignore */ at('../worker/test/authenticator.ts')) as { authenticator(rp: string, origin: string): Promise<Key> };

const SITE = 'https://subs8.finance-tools-9if.pages.dev', RP = 'subs8.finance-tools-9if.pages.dev', SECRET = 'test_secret';
const PRO = PRICE.gst.charged ? 589_882 : 499_900, UP = PRICE.gst.charged ? 23_600 : 20_000;
const FILE = 'Project report - Sharma Traders.pdf';

const hmac = async (text: string) => {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(text)))].map((b) => b.toString(16).padStart(2, '0')).join('');
};
/** Razorpay's checkout faked: open() pays at once and calls the page's handler with a signature our Worker can check. */
let paid = 0;
class Checkout {
  constructor(private o: Record<string, any>) {}
  on() {}
  open() {
    const payment = `pay_${++paid}`;
    void hmac(`${this.o.order_id}|${payment}`).then((s) => this.o.handler({ razorpay_order_id: this.o.order_id, razorpay_payment_id: payment, razorpay_signature: s }));
  }
}
const checkout = async () => Checkout as unknown as new (o: Record<string, unknown>) => { open(): void; on(e: string, f: (r: unknown) => void): void };

let db: Db, orders: Map<string, Record<string, any>>, opened: Record<string, any>[], failDone = 0;
beforeEach(() => {
  db = d1(at('../worker/migrations-accounts'));
  orders = new Map(); opened = []; failDone = 0;
  const yes = { limit: async () => ({ success: true }) }, kv = new Map<string, string>();
  const env = { READ_ORIGINS: '.finance-tools-9if.pages.dev', ACCOUNTS: db, EVENTS_LIMIT: yes, ACCOUNT_LIMIT: yes, ACCOUNT_GUESS: yes,
    RAZORPAY_KEY_ID: 'rzp_test_x', RAZORPAY_KEY_SECRET: SECRET,
    KV: { get: async (k: string) => kv.get(k) ?? null, put: async (k: string, v: string) => void kv.set(k, v), delete: async (k: string) => void kv.delete(k) } };
  const toWorker = (url: string, init: RequestInit = {}) => worker.fetch(new Request(new URL(url, 'https://api.test'), { ...init,
    headers: { ...init.headers as Record<string, string>, origin: SITE, 'cf-connecting-ip': '203.0.113.9' } }), env);
  // The account's calls (account/api.ts) go to the Worker; a dropped line is a plan-done that never comes back.
  useFetch(((url: string, init: RequestInit) => (String(url).endsWith('/plan-done') && failDone-- > 0
    ? Promise.reject(new TypeError('Failed to fetch')) : toWorker(url, init))) as typeof fetch);
  // Everything else: the paper's calls (pay.ts) to the Worker, and the Worker's own to Razorpay.
  vi.stubGlobal('fetch', vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    const u = String(url);
    if (u.startsWith('/api/')) return toWorker(u, init);
    if (u.endsWith('/v1/orders')) {
      const o = { id: `order_${orders.size + 1}`, currency: 'INR', ...JSON.parse(String(init?.body)) };
      orders.set(o.id, o); opened.push(o);
      return Response.json(o);
    }
    const m = /\/v1\/orders\/(\w+)$/.exec(u);
    return m && orders.has(m[1]) ? Response.json(orders.get(m[1])) : new Response('{}', { status: 404 });
  }));
  const store = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) });
  vi.stubGlobal('location', { search: '?pay=on', hostname: RP });
  vi.stubGlobal('window', { Razorpay: Checkout });
  vi.stubGlobal('dispatchEvent', () => true);
});
afterEach(() => { vi.unstubAllGlobals(); useFetch(undefined); forgetPlan(); });

/** A person signed in on this device: an account made with a real passkey, its session kept where plan.ts reads it. */
async function signedIn() {
  const key = await authenticator(RP, SITE), me = memoryMe();
  const deps: Deps = { post, me, device: 'Chrome on Android', records: memoryBackend(),
    make: async (c) => ({ passkey: await key.create(c), prf: key.prf }), use: async (c) => ({ passkey: await key.get(c), prf: key.prf }) };
  await makeAccount(deps);
  useMeStore(me);
  localStorage.setItem('arthaganit-account', '1');
  return (await me.read())!;
}
const count = (account: string, kind: string) => (db.raw.prepare('SELECT n FROM uses WHERE account = ? AND kind = ?').all(account, kind)[0]?.n as number | undefined) ?? 0;

describe('a plan bought from the page', () => {
  it('opens every paper on this device, unmarked, counted for the month, and a dropped check is checked again unpaid', async () => {
    const me = await signedIn();
    expect(locked('rep', FILE, 'professional')).toBe(true);
    expect(planHeld()).toBeUndefined();

    failDone = 1;
    await expect(buyPlan('pro', checkout)).rejects.toThrow(/payment number pay_1/);
    expect(opened).toHaveLength(1);
    expect(opened[0]).toMatchObject({ amount: PRO, notes: { plan: 'pro', account: me.account } });
    expect(planHeld()).toBeUndefined();

    // The next tap checks the payment kept here: no second order, no second payment.
    expect(await buyPlan('pro', checkout)).toBe(true);
    expect(opened).toHaveLength(1);
    expect(paid).toBe(1);
    expect(planHeld()).toMatchObject({ plan: 'pro', what: 'Pro', reads: 30, people: 1 });
    expect(db.raw.prepare('SELECT plan, paise FROM plans').all()).toEqual([{ plan: 'pro', paise: PRO }]);

    expect(locked('rep', FILE, 'professional')).toBe(false);
    expect(locked('cma', 'CMA data - Sharma Traders.pdf')).toBe(false);
    expect(unmarked({ footer: 'Made with Arthaganit on 14-12-2026' } as Parameters<typeof unmarked>[0]).footer).toBe('Made on 14-12-2026');
    await countPaper(); await countPaper();
    expect(count(me.account, 'paper')).toBe(2);

    // Read again from the Worker, as a tool's page does once an hour: the same plan.
    expect(await refreshPlan(true)).toMatchObject({ plan: 'pro', reads: 30 });
    // Signed out here, the plan stops here at once.
    localStorage.removeItem('arthaganit-account');
    expect(planHeld()).toBeUndefined();
    expect(locked('rep', FILE, 'professional')).toBe(true);
  });

  it('asks the difference to move a paper up a report level, and opens the higher level until the first pass ends', async () => {
    expect(await buy('rep', FILE, 'basic')).toBe(true);
    expect(opened.at(-1)).toMatchObject({ amount: PRICE.gst.charged ? 35_282 : 29_900, notes: { tool: 'report', level: 'basic' } });
    expect(locked('rep', FILE, 'basic')).toBe(false);
    expect(locked('rep', FILE, 'professional')).toBe(true);
    const due = dueFor('rep', FILE, 'professional')!;
    expect(due.price.total).toBe(UP);
    expect(due.from?.level).toBe('basic');

    expect(await buy('rep', FILE, 'professional')).toBe(true);
    expect(opened.at(-1)).toMatchObject({ amount: UP, notes: { tool: 'report', level: 'professional', from: 'basic' } });
    expect(locked('rep', FILE, 'professional')).toBe(false);
    // Another borrower's paper is a new payment at the full price.
    expect(dueFor('rep', 'Project report - Mehta Foods.pdf', 'professional')!.price.total).toBe(PRICE.gst.charged ? 58_882 : 49_900);
  });
});
