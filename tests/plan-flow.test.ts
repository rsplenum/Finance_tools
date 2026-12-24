/**
 * SUBS8: a plan bought from the page, the site's own code (account/plan.ts, pay.ts) run against the real Worker in
 * process over the real migrations, with a passkey signed by a real key and Razorpay faked by its documented shapes
 * (an order kept as opened and read back by id; the checkout calling back with an HMAC-SHA256 of "order|payment").
 * Sums by hand (GST off until registration, GST1): Pro Rs. 4,999 = 4,99,900 paise, 30 AI reads a month for one person;
 * the project report's Basic Rs. 299 and Professional Rs. 499, so moving up costs Rs. 200 = 20,000 paise (D-BIZ-45).
 * P1d: a paper's payment is also found again from its order alone, as after a phone reloads the tab on the way back
 * from a UPI app: Razorpay's list of an order's payments is faked by its documented shape (GET /v1/orders/:id/payments).
 * UX-79.3: a payment the bank declined, and one the buyer says they cancelled, hold no gate: a new order opens at once.
 * UX-83.0 (the live payment of 23-12-2026): Razorpay's window gave up on a UPI payment and the buyer left it; the
 * document opened two seconds later because the bank had captured the payment. Here the same exit is played with each
 * state a payment can be in: only a captured one opens the document. By hand: a pass ends 30 days of 86,400,000 ms
 * after the payment's own time.
 * UX-83.2: two borrowers paid in one browser: under "Paid for A" nothing is said of B.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import PRICE from '../engine/data/price.json';
import { makeAccount, type Deps } from '../site/src/account/account';
import { post, useFetch } from '../site/src/account/api';
import { memoryMe, useMeStore } from '../site/src/account/local';
import type { MadePasskey, UsedPasskey } from '../site/src/account/passkey';
import { buyPlan, countPaper, forgetPlan, planHeld, refreshPlan } from '../site/src/account/plan';
import { memoryBackend } from '../site/src/clients/store';
import { buy, checkingFor, dueFor, failedFor, firstTake, foundHere, locked, paidSaid, paidUntil, recover, returning, waiting, waitingFor } from '../site/src/pay';
import { unmarked } from '../site/src/doc/firm';

/** The funnel's events as the page sends them (events.ts), kept here to count: pay.ts sends "paid", once an order. */
const sent = vi.hoisted(() => [] as string[]);
vi.mock('../site/src/events', async (real) => ({ ...(await real<typeof import('../site/src/events')>()), track: (_e: string, f?: string) => void sent.push(f ?? '') }));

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
/**
 * Razorpay's checkout faked: open() pays at once and calls the page's handler with a signature our Worker can check.
 * `how` plays the phone: "left" takes the payment and never calls back (the tab was reloaded in the UPI app), "slow" the
 * same with the bank not yet answering, "fails" the same with the bank declining, "shut" closes the window with nothing tried.
 * "exits" is the window giving up ("Payment could not be completed") and the buyer leaving it: shut with no callback,
 * while Razorpay holds a payment on the order in the state `ends`.
 */
let paid = 0, how: 'pays' | 'left' | 'slow' | 'fails' | 'shut' | 'exits' = 'pays', ends = 'captured';
const pays = new Map<string, { id: string; status: string; created_at: number }[]>();
class Checkout {
  constructor(private o: Record<string, any>) {}
  on() {}
  open() {
    if (how === 'shut') return void this.o.modal.ondismiss();
    const payment = `pay_${++paid}`;
    if (how === 'exits') { pays.set(this.o.order_id, [{ id: payment, status: ends, created_at: Math.floor(Date.now() / 1000) }]); return void this.o.modal.ondismiss(); }
    pays.set(this.o.order_id, [{ id: payment, status: how === 'slow' ? 'created' : how === 'fails' ? 'failed' : 'captured', created_at: Math.floor(Date.now() / 1000) }]);
    if (how !== 'pays') return;
    void hmac(`${this.o.order_id}|${payment}`).then((s) => this.o.handler({ razorpay_order_id: this.o.order_id, razorpay_payment_id: payment, razorpay_signature: s }));
  }
}
const checkout = async () => Checkout as unknown as new (o: Record<string, unknown>) => { open(): void; on(e: string, f: (r: unknown) => void): void };

let db: Db, orders: Map<string, Record<string, any>>, opened: Record<string, any>[], failDone = 0;
beforeEach(() => {
  db = d1(at('../worker/migrations-accounts'));
  orders = new Map(); opened = []; failDone = 0; how = 'pays'; pays.clear(); sent.length = 0;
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
    const list = /\/v1\/orders\/(\w+)\/payments$/.exec(u);
    if (list) { const o = orders.get(list[1]); return Response.json({ entity: 'collection', items: (pays.get(list[1]) ?? []).map((p) => ({ ...p, order_id: list[1], amount: o?.amount })) }); }
    const m = /\/v1\/orders\/(\w+)$/.exec(u);
    return m && orders.has(m[1]) ? Response.json({ ...orders.get(m[1]), status: pays.has(m[1]) ? 'attempted' : 'created' }) : new Response('{}', { status: 404 });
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
    // ORDERS1 (UX-84.1): "checkout" and "paid" are the server's to count, by the order; the page sends neither.
    expect(sent).toEqual([]);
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

  it('finds a UPI payment again after the tab was reloaded, opens the paper once and never asks to pay twice (P1d)', async () => {
    const DSCR = 'DSCR statement - Sharma Traders.pdf';
    {
      // The buyer taps Pay, the UPI app takes the screen and the bank has not answered when the tab comes back reloaded:
      // the handler never ran, and nothing but the order kept in this browser says a payment began.
      how = 'slow';
      void buy('', DSCR);
      await vi.waitFor(() => expect(opened).toHaveLength(1));
      await vi.resetModules();   // the reload: this tab's memory is gone, the browser's storage stays
      const page = await import('../site/src/pay');
      expect(page.locked('', DSCR)).toBe(true);
      expect(page.waitingFor('', DSCR)).toMatchObject({ name: 'Sharma Traders', state: 'checking', holds: true });
      await page.recover();
      expect(page.waitingFor('', DSCR)).toMatchObject({ state: 'waiting', holds: true });
      // A tap on the gate while it waits checks the order again and opens no second one.
      expect(await page.buy('', DSCR)).toBe(false);
      expect(opened).toHaveLength(1);
      // The bank confirms: the next look opens the paper, for the days from the payment itself.
      pays.get(opened[0].id)![0].status = 'captured';
      await page.recover();
      expect(page.locked('', DSCR)).toBe(false);
      expect(page.waiting('')).toEqual([]);
      expect(page.foundHere('')).toEqual([{ tool: 'dscr', name: 'Sharma Traders', paper: 'sharma traders' }]);
      const until = page.paidUntil('dscr', 'sharma traders')!;
      expect(until).toBe(pays.get(opened[0].id)![0].created_at * 1000 + PRICE.days * 86_400_000);
      // Looked for again, in this tab or after another reload: the same pass, and still one order.
      await page.recover();
      expect(page.paidUntil('dscr', 'sharma traders')).toBe(until);
      expect(opened).toHaveLength(1);
      // The first clean copy is the sale's download; a second file or a revised figure is not another.
      expect([page.firstTake('', DSCR), page.firstTake('', DSCR)]).toEqual([true, false]);
      // The page sends no "paid", however often the payment was looked for: the server counts the order (ORDERS1).
      expect(sent).toEqual([]);
    }
  });

  it('lets a buyer pay again at once after a failed payment or one they say they cancelled, and still opens one that lands late (UX-79.3)', async () => {
    const DSCR = 'DSCR statement - Sharma Traders.pdf';
    expect(returning('')).toBe(false);   // nothing begun: the page opens at its first step
    // The bank declines in the UPI app, and the tab comes back reloaded with only the order kept.
    how = 'fails';
    void buy('', DSCR);
    await vi.waitFor(() => expect(opened).toHaveLength(1));
    await vi.resetModules();
    let page = await import('../site/src/pay');
    expect(page.returning('')).toBe(true);   // a buyer coming back: the page opens at its downloads (UX-79.1a)
    expect(page.waitingFor('', DSCR)).toMatchObject({ state: 'checking', holds: true, taken: false });
    await page.recover();
    // Failed: no quarter hour of waiting. The gate says so and its pay button is back at once.
    expect(page.waiting('')).toEqual([]);
    expect(page.failed('')).toEqual([{ name: 'Sharma Traders', paper: 'sharma traders', level: undefined }]);
    expect(page.failedFor('', DSCR)).toBe(true);
    expect(page.locked('', DSCR)).toBe(true);
    // Pay again: a second order opens straight away. On this one the bank is slow, and the tab reloads again.
    how = 'slow';
    void page.buy('', DSCR);
    await vi.waitFor(() => expect(opened).toHaveLength(2));
    await vi.resetModules();
    page = await import('../site/src/pay');
    await page.recover();
    expect(page.waitingFor('', DSCR)).toMatchObject({ state: 'waiting', holds: true, taken: false });
    expect(page.failedFor('', DSCR)).toBe(false);   // a payment on its way is the newer word
    expect(await page.buy('', DSCR)).toBe(false);   // the gate holds: no third order
    expect(opened).toHaveLength(2);
    // The buyer says they cancelled it before approving: the gate lets go, and stays let go at the next look, though
    // Razorpay still lists the payment as begun.
    page.giveUp('', 'sharma traders');
    expect(page.waitingFor('', DSCR)).toBeUndefined();
    await page.recover();
    expect(page.waiting('')).toEqual([]);
    expect(page.failedFor('', DSCR)).toBe(false);
    // They may pay now: a third order opens (and is shut here with nothing tried, so it is dropped).
    how = 'shut';
    expect(await page.buy('', DSCR)).toBe(false);
    expect(opened).toHaveLength(3);
    // They had approved the second one after all, and the bank confirms late: the next tap opens the document from
    // that payment, with no fourth order and one "paid" in the funnel.
    pays.get(opened[1].id)![0].status = 'captured';
    expect(await page.buy('', DSCR)).toBe(true);
    expect(opened).toHaveLength(3);
    expect(page.locked('', DSCR)).toBe(false);
    expect(page.failed('')).toEqual([]);
    expect(sent.filter((x) => /^(paid|checkout)/.test(x))).toEqual([]);
    // Reloaded just after paying: still a buyer coming back, so the page opens at the downloads.
    await vi.resetModules();
    expect((await import('../site/src/pay')).returning('')).toBe(true);
  });

  it('opens a document left at a payment window that gave up only when the bank captured the payment (UX-83.0)', async () => {
    const file = (name: string) => `DSCR statement - ${name}.pdf`;
    // Each state a payment can be in when the buyer leaves the window, but captured: no pass, no "paid", the gate shut.
    how = 'exits';
    const NOT = ['created', 'authorized', 'failed', 'refunded'];
    for (const [i, state] of NOT.entries()) {
      ends = state;
      const f = file(`Case ${i + 1}`);
      expect(await buy('', f), state).toBe(false);
      expect(locked('', f), state).toBe(true);
      expect(paidUntil('dscr', `case ${i + 1}`), state).toBeUndefined();
    }
    expect(opened).toHaveLength(NOT.length);
    expect(localStorage.getItem('pay:dscr')).toBeNull();
    expect(foundHere('')).toEqual([]);
    expect(sent.filter((x) => /^(paid|checkout)/.test(x))).toEqual([]);
    // What each leaves at the gate: a payment begun or authorised waits, a failed one says so with its pay button back.
    expect([waitingFor('', file('Case 1'))?.state, waitingFor('', file('Case 2'))?.state, failedFor('', file('Case 3'))]).toEqual(['waiting', 'waiting', true]);
    // Looked for again, each still opens nothing.
    await recover();
    expect(localStorage.getItem('pay:dscr')).toBeNull();

    // Captured: the bank took the money though the window said it could not complete. The gate says it is checking from
    // the moment the window shuts, then the document opens from that payment, once.
    ends = 'captured';
    const F = file('Sharma Traders'), said: boolean[] = [];
    vi.stubGlobal('dispatchEvent', () => { said.push(checkingFor('', F)); return true; });
    expect(await buy('', F)).toBe(true);
    expect(said[0]).toBe(true);
    expect(said.at(-1)).toBe(false);
    expect(checkingFor('', F)).toBe(false);
    expect(locked('', F)).toBe(false);
    const order = opened.at(-1)!.id;
    expect(paidUntil('dscr', 'sharma traders')).toBe(pays.get(order)![0].created_at * 1000 + 30 * 86_400_000);
    expect(foundHere('')).toEqual([{ tool: 'dscr', name: 'Sharma Traders', paper: 'sharma traders' }]);
    expect(waiting('').map((w) => w.paper)).not.toContain('sharma traders');
    // A reload, a second look, a second file: still one payment and one "paid" in the funnel.
    await recover();
    await vi.resetModules();
    const page = await import('../site/src/pay');
    await page.recover();
    expect(page.locked('', F)).toBe(false);
    expect([page.firstTake('', F), page.firstTake('', F)]).toEqual([true, false]);
    expect(opened).toHaveLength(NOT.length + 1);
    expect(sent.filter((x) => /^(paid|checkout)/.test(x))).toEqual([]);
  });

  it('says another borrower’s payment only where this borrower’s document is unpaid (UX-83.2)', async () => {
    const A = 'DSCR statement - Sharma Traders.pdf', B = 'DSCR statement - Verma Stores.pdf';
    // One borrower paid: on another borrower's unpaid document the gate says whose payment this browser holds.
    expect(await buy('', A)).toBe(true);
    expect(paidSaid('dscr', 'verma stores')).toMatchObject({ mine: undefined, others: [{ name: 'Sharma Traders', paper: 'sharma traders' }] });
    // Both paid: each document says its own payment and nothing of the other.
    expect(await buy('', B)).toBe(true);
    expect(opened).toHaveLength(2);
    expect(paidSaid('dscr', 'sharma traders')).toMatchObject({ mine: { name: 'Sharma Traders' }, others: [] });
    expect(paidSaid('dscr', 'verma stores')).toMatchObject({ mine: { name: 'Verma Stores' }, others: [] });
    // A third borrower, unpaid: both are named, each with its own last day.
    const third = paidSaid('dscr', 'gupta dairy');
    expect(third.mine).toBeUndefined();
    expect(third.others.map((o) => o.name)).toEqual(['Sharma Traders', 'Verma Stores']);
    expect(third.others.every((o) => o.until === paidUntil('dscr', o.paper))).toBe(true);
  });

  it('drops an order nobody tried when the payment window is shut, and keeps one whose payment was taken', async () => {
    const CMA = 'CMA data - Sharma Traders.pdf';
    how = 'shut';
    expect(await buy('cma', CMA)).toBe(false);
    expect(waiting('cma')).toEqual([]);
    expect(localStorage.getItem('pay:cma:open')).toBeNull();
    // Paid in the UPI app, the tab not reloaded but the callback lost: the next look finds it by its order.
    how = 'left';
    void buy('cma', CMA);
    await vi.waitFor(() => expect(opened).toHaveLength(2));
    expect(waitingFor('cma', CMA)).toBeUndefined();   // its window is open in this tab: Razorpay answers that itself
    expect(JSON.parse(localStorage.getItem('pay:cma:open')!)).toMatchObject([{ order: opened[1].id, paper: 'sharma traders', name: 'Sharma Traders' }]);
    expect(firstTake('cma', CMA)).toBe(true);          // no payment held yet: nothing to mark
    expect(recover).toBeTypeOf('function'); expect(foundHere('cma')).toEqual([]); expect(paidUntil('cma', 'sharma traders')).toBeUndefined();
  });
});
