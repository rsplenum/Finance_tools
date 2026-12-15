/**
 * PAY1: the payment behind a paper's downloads (D-BIZ-29; prices in engine/data/price.json, Rahul's of 27-11-2026).
 * POST /pay/order {tool} opens a Razorpay order for one paid tool's paper at the engine's sum, its price plus GST
 * (engine/price.ts, worked twice), never at an amount from the browser. POST /pay/done {tool, order, payment, signature} checks Razorpay's signature (HMAC-SHA256 of
 * "order|payment" with the key secret, Razorpay's documented check) and that the order was ours for that tool, then
 * hands back a pass for that tool's paper for the file's days; which borrower's paper it opens stays on the device. The files are still made in the browser (D-TECH-31: anyone
 * reading the page's code could make them; accepted at this price). Keys are Worker secrets (RAZORPAY_KEY_ID,
 * RAZORPAY_KEY_SECRET; test keys until Rahul goes live), never in the repo. Nothing about the borrower is sent or kept:
 * the order carries the tool's name only.
 *
 * D-BIZ-45 (Rahul, 05-12-2026): a higher report level for the same paper, while its first payment still opens it, costs
 * only the difference (engine/price.ts `upPriceOf`, worked twice). The page sends the pass it holds (`from`); its
 * signature, paper, level and days are checked here, and the new pass opens the higher level until the first one ends.
 */
import PRICE from '../../engine/data/price.json';
import { priceOf, upPriceOf } from '../../engine/price';

export type PayEnv = Env & { RAZORPAY_KEY_ID?: string; RAZORPAY_KEY_SECRET?: string };
type Reply = (body: unknown, status: number, headers?: Record<string, string>) => Response;

const RZP = 'https://api.razorpay.com/v1';

export async function pay(req: Request, env: PayEnv, json: Reply, path: '/pay/order' | '/pay/done'): Promise<Response> {
  const id = env.RAZORPAY_KEY_ID, secret = env.RAZORPAY_KEY_SECRET;
  if (!id || !secret) return json({ error: 'payment is not set up' }, 503);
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
    const up = from && from.tool === body.tool && from.level && (from.until > Date.now() || path === '/pay/done') && level ? upPriceOf(body.tool as string, from.level, level) : undefined;
    // Opened only while the first pass runs; a payment taken on that order is checked even if the pass ended meanwhile.
    if (!from || !up) return json({ error: 'that document cannot move up a level' }, 400);
    charge = up;
  }
  const moved = from ? { from: from.level!, of: from.order } : {};
  const auth = { authorization: `Basic ${btoa(`${id}:${secret}`)}` };

  if (path === '/pay/order') {
    const r = await fetch(`${RZP}/orders`, {
      method: 'POST', headers: { ...auth, 'content-type': 'application/json' },
      body: JSON.stringify({ amount: charge.total, currency: PRICE.currency, receipt: `${body.tool}-${Date.now()}`, notes: { tool: body.tool, ...(price.level ? { level: price.level } : {}), ...moved } }),
    });
    if (!r.ok) return json({ error: 'the payment could not start' }, 502);
    const o = await r.json() as { id: string; amount: number; currency: string };
    return json({ order: o.id, amount: o.amount, currency: o.currency, key: id }, 200);
  }

  const { order, payment, signature } = body;
  if (![order, payment, signature].every((v) => typeof v === 'string' && /^[\w-]{1,128}$/.test(v as string))) return json({ error: 'bad payment' }, 400);
  if (!timingSafeEqual(await hmac(secret, `${order}|${payment}`), signature as string)) return json({ error: 'the payment did not check' }, 400);
  const r = await fetch(`${RZP}/orders/${order}`, { headers: auth });
  if (!r.ok) return json({ error: 'the payment could not be checked' }, 502);
  const o = await r.json() as { amount: number; notes?: { tool?: string; level?: string; from?: string; of?: string } };
  if (o.notes?.tool !== body.tool || o.notes?.level !== price.level || o.notes?.from !== from?.level || o.notes?.of !== from?.order || o.amount !== charge.total)
    return json({ error: 'the payment was for another document' }, 400);
  // A level moved up opens until the first payment's end, never longer (D-BIZ-45).
  const until = from ? from.until : Date.now() + PRICE.days * 86_400_000;
  const claim = btoa(JSON.stringify({ tool: body.tool, ...(price.level ? { level: price.level } : {}), until, order }));
  return json({ pass: `${claim}.${await hmac(secret, claim)}`, tool: body.tool, until }, 200);
}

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
