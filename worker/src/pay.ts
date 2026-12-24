/**
 * PAY1: the payment behind a paper's downloads (D-BIZ-29; prices in engine/data/price.json, Rahul's of 27-11-2026).
 * POST /pay/order {tool} opens a Razorpay order for one paid tool's paper at the engine's sum, its price plus GST
 * (engine/price.ts, worked twice), never at an amount from the browser. POST /pay/done {tool, order, payment, signature} checks Razorpay's signature (HMAC-SHA256 of
 * "order|payment" with the key secret, Razorpay's documented check) and that the order was ours for that tool, then
 * hands back a pass for that tool's paper for the file's days; which borrower's paper it opens stays on the device. The files are still made in the browser (D-TECH-31: anyone
 * reading the page's code could make them; accepted at this price). Keys are Worker secrets (RAZORPAY_KEY_ID,
 * RAZORPAY_KEY_SECRET; the live pair since 24-12-2026, with no IP whitelist, D-TECH-154), never in the repo. Nothing about the borrower is sent or kept:
 * the order carries the tool's name only.
 *
 * D-BIZ-45 (Rahul, 05-12-2026): a higher report level for the same paper, while its first payment still opens it, costs
 * only the difference (engine/price.ts `upPriceOf`, worked twice). The page sends the pass it holds (`from`); its
 * signature, paper, level and days are checked here, and the new pass opens the higher level until the first one ends.
 *
 * P1d (live keys): a pass runs from the moment Razorpay took the payment, never from the moment it is asked for, so the
 * same payment checked twice, or a hundred times, hands back the same pass and never a longer one. POST /pay/status
 * {tool, order} is the way back for a buyer whose browser reloaded while a UPI app held the screen: no signature
 * reached the page, so the order itself is read from Razorpay, and a pass is given only once Razorpay holds a captured
 * payment on our order for that tool at the engine's sum; until then it answers "waiting" or "unpaid", never an error.
 * A refunded payment opens nothing. Once price.json says `live`, only a live key takes a payment (`modeOf`): a test
 * key left in place would open a clean paper for a test card. /health says which mode the key is, never the key.
 *
 * ORDERS1 (UX-84.1): each order is written to D1 here, once when it is opened and once when a captured payment is
 * found on it, keyed by Razorpay's order number (orders.ts), so the counts of orders and payments need nothing from the
 * buyer's browser. The row holds the tool, the level, the sum and the two times; nothing of the borrower.
 */
import PRICE from '../../engine/data/price.json';
import { priceOf, upPriceOf } from '../../engine/price';
import { orderPaid, orderStarted, type OrderRow } from './orders';

export type PayEnv = Env & { RAZORPAY_KEY_ID?: string; RAZORPAY_KEY_SECRET?: string };
type Reply = (body: unknown, status: number, headers?: Record<string, string>) => Response;

const RZP = 'https://api.razorpay.com/v1';
export const PAY_PATHS = ['/pay/order', '/pay/done', '/pay/status'] as const;

/** Which Razorpay mode a key id is for, by Razorpay's own prefix; undefined for none or anything else. Never the key. */
export const modeOf = (id: string | undefined): 'live' | 'test' | undefined =>
  id?.startsWith('rzp_live_') ? 'live' : id?.startsWith('rzp_test_') ? 'test' : undefined;
/** Whether these keys may take a payment: any pair while the site is not live (a review with `?pay=on`), only a live pair once it is. */
export const keysReady = (id: string | undefined, secret: string | undefined, live: boolean = PRICE.live): boolean =>
  !!id && !!secret && (!live || modeOf(id) === 'live');

/**
 * Razorpay turned a call away: the 502, with Razorpay's own HTTP status, error code and words beside our error, so a
 * payment that cannot start says why (401: the keys are refused; 400: a bad request; 429: too many calls) to whoever asks
 * the route, with no look at the dashboard. Razorpay's error carries no key and nothing of ours is added; nothing is
 * logged (tests/privacy.test.ts: only ai.ts logs), and the page shows the reader none of it (site/src/pay.ts `payProblem`).
 */
export async function refused(json: Reply, error: string, ...answers: Response[]): Promise<Response> {
  const r = answers.find((x) => !x.ok) ?? answers[0]!;
  const e = (await r.json().catch(() => undefined) as { error?: { code?: unknown; description?: unknown } } | undefined)?.error;
  const text = (v: unknown, most: number) => (typeof v === 'string' ? v.slice(0, most) : undefined);
  return json({ error, razorpay: { status: r.status, code: text(e?.code, 60), says: text(e?.description, 200) } }, 502);
}

export async function pay(req: Request, env: PayEnv, json: Reply, path: (typeof PAY_PATHS)[number]): Promise<Response> {
  const id = env.RAZORPAY_KEY_ID, secret = env.RAZORPAY_KEY_SECRET;
  if (!id || !secret || !keysReady(id, secret)) return json({ error: 'payment is not set up' }, 503);
  if (env.EVENTS_LIMIT && !(await env.EVENTS_LIMIT.limit({ key: `pay:${req.headers.get('cf-connecting-ip') ?? 'unknown'}` })).success)
    return json({ error: 'too many tries; wait a minute' }, 429);
  const body = await req.json().catch(() => undefined) as Record<string, unknown> | undefined;
  // The project report is priced by its level (PRICE2): the level comes from the browser, its price only from the file.
  const level = body && typeof body.level === 'string' ? body.level : undefined;
  const price = body && typeof body.tool === 'string' ? priceOf(body.tool, level) : undefined;
  if (!body || !price) return json({ error: 'not a paid document' }, 400);
  let from: Claim | undefined, charge = price;
  if (body.from !== undefined) {
    from = await passOf(secret, body.from);
    const up = from && from.tool === body.tool && from.level && (from.until > Date.now() || path !== '/pay/order') && level ? upPriceOf(body.tool as string, from.level, level) : undefined;
    // Opened only while the first pass runs; a payment taken on that order is checked even if the pass ended meanwhile.
    if (!from || !up) return json({ error: 'that document cannot move up a level' }, 400);
    charge = up;
  }
  const moved = from ? { from: from.level!, of: from.order } : {};
  const auth = { authorization: `Basic ${btoa(`${id}:${secret}`)}` };
  const row: Omit<OrderRow, 'order'> = { tool: body.tool as string, ...(price.level ? { level: price.level } : {}), amount: charge.total };

  if (path === '/pay/order') {
    const r = await fetch(`${RZP}/orders`, {
      method: 'POST', headers: { ...auth, 'content-type': 'application/json' },
      body: JSON.stringify({ amount: charge.total, currency: PRICE.currency, receipt: `${body.tool}-${Date.now()}`, notes: { tool: body.tool, ...(price.level ? { level: price.level } : {}), ...moved } }),
    });
    if (!r.ok) return refused(json, 'the payment could not start', r);
    const o = await r.json() as { id: string; amount: number; currency: string };
    // Checkout started, counted here and nowhere else: one row an order, by its number.
    await orderStarted(env, { ...row, order: o.id });
    return json({ order: o.id, amount: o.amount, currency: o.currency, key: id }, 200);
  }

  const { order, payment, signature } = body, ref = (v: unknown): v is string => typeof v === 'string' && /^[\w-]{1,128}$/.test(v);
  if (!ref(order)) return json({ error: 'bad payment' }, 400);
  if (path === '/pay/done') {
    if (!ref(payment) || !ref(signature)) return json({ error: 'bad payment' }, 400);
    if (!timingSafeEqual(await hmac(secret, `${order}|${payment}`), signature)) return json({ error: 'the payment did not check' }, 400);
  }
  // The order and its payments as Razorpay holds them, read with our own keys: nothing the browser says is taken on trust.
  const [r, rp] = await Promise.all([fetch(`${RZP}/orders/${order}`, { headers: auth }), fetch(`${RZP}/orders/${order}/payments`, { headers: auth })]);
  if (!r.ok || !rp.ok) return refused(json, 'the payment could not be checked', r, rp);
  const o = await r.json() as Order, paid = (await rp.json() as { items?: Payment[] }).items ?? [];
  if (o.notes?.tool !== body.tool || o.notes?.level !== price.level || o.notes?.from !== from?.level || o.notes?.of !== from?.order || o.amount !== charge.total)
    return json({ error: 'the payment was for another document' }, 400);
  // With a signature, the payment Razorpay signed for; with none, the one it captured. Each must be on this order at its sum.
  const ours = (p: Payment) => p.order_id === order && p.amount === charge.total && Number.isFinite(p.created_at);
  const got = path === '/pay/done' ? paid.find((p) => p.id === payment && ours(p)) : paid.find((p) => p.status === 'captured' && ours(p));
  if (got?.status === 'refunded') return json({ error: 'that payment was refunded' }, 400);
  // Only a captured payment opens a paper (Razorpay: "Do not fulfil on authorized alone"): the money has then left the
  // buyer for good. A signed payment not yet captured answers 409, and the page asks again by itself.
  if (path === '/pay/done' && got?.status !== 'captured') return json({ error: 'the payment has not come through yet' }, 409);
  if (!got) {
    // Not paid yet is an answer, not a failure, and it is one of three (UX-79.3a). "waiting": a payment is in flight
    // (created or authorized: a UPI app can hold one for some minutes before the bank says), or the order was tried and
    // Razorpay lists no payment yet. "failed": every try on the order failed, none in flight, so the buyer may pay
    // again at once; the page still asks about this order quietly, since a payment the bank was silent on can come
    // through late. "unpaid": an order nobody tried, or one whose payment went back.
    const has = (...s: string[]) => paid.some((p) => s.includes(p.status));
    const state = has('created', 'authorized') ? 'waiting' : has('refunded') ? 'unpaid' : has('failed') ? 'failed'
      : o.status === 'attempted' ? 'waiting' : 'unpaid';
    return json({ paid: false, state }, 200);
  }
  // The pass runs from the payment, so checking it again never makes it longer; a level moved up opens until the first
  // payment's end, never longer (D-BIZ-45).
  const until = from ? from.until : got.created_at * 1000 + PRICE.days * 86_400_000;
  // Paid, counted here and nowhere else: set once on the order's row, at Razorpay's own time for the payment, however
  // often and by whichever door the payment is checked.
  await orderPaid(env, { ...row, order }, got.created_at);
  const claim = btoa(JSON.stringify({ tool: body.tool, ...(price.level ? { level: price.level } : {}), until, order }));
  return json({ ...(path === '/pay/status' ? { paid: true, payment: got.id } : {}), pass: `${claim}.${await hmac(secret, claim)}`, tool: body.tool, until }, 200);
}

/** Razorpay's order and payment, the parts read here (its Orders API). Times are Unix seconds. */
interface Order { amount: number; status?: 'created' | 'attempted' | 'paid'; notes?: { tool?: string; level?: string; from?: string; of?: string } }
interface Payment { id: string; order_id: string; amount: number; status: string; created_at: number }

interface Claim { tool: string; level?: string; until: number; order: string }
/** A pass this Worker handed out, its signature checked; undefined for anything else. */
async function passOf(secret: string, pass: unknown): Promise<Claim | undefined> {
  if (typeof pass !== 'string' || pass.length > 1024) return undefined;
  const [claim, sig] = pass.split('.');
  if (!claim || !sig || !timingSafeEqual(await hmac(secret, claim), sig)) return undefined;
  try {
    const c = JSON.parse(atob(claim)) as Claim;
    return typeof c.tool === 'string' && Number.isFinite(c.until) && typeof c.order === 'string' && (c.level === undefined || typeof c.level === 'string') ? c : undefined;
  } catch { return undefined; }
}

export async function hmac(secret: string, text: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(text)));
  return [...sig].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
