/**
 * SUBS8 (D-BIZ-39, D-BIZ-48), SUBS11 (D-BIZ-58): a plan, Monthly, Pro or Enterprise, bought by Razorpay for a signed-in account, and its pass. The
 * sum is the engine's (engine/price.ts `planPriceOf`, worked twice from engine/data/price.json `plans`), never one from
 * the browser. POST /account/plan-order {plan} opens the order, its notes the plan and the random account id (no name,
 * no email: Razorpay asks the payer's email in its own window and sends the receipt there, D-BIZ-41). POST
 * /account/plan-done {plan, order, payment, signature} checks Razorpay's signature and the order, then keeps one row a
 * payment (migration 0004): the plan runs from the payment, or from the end of the plan it renews, for the file's days.
 * POST /account/use {kind: 'paper'} counts a paper made under the plan, loosely; an AI read is counted strictly by
 * /read itself (`countRead`, read.ts), since each one costs money. While the database has no migration 0004 yet, an
 * account works as before with no plan, and buying one says it is not set up (docs/CLOUDFLARE.md §4).
 */
import PRICE from '../../engine/data/price.json';
import { isPlan, planPriceOf, type PlanId } from '../../engine/price';
import { hmac, keysReady, refused, timingSafeEqual } from './pay';

export const PLAN_PATHS = ['/account/plan-order', '/account/plan-done', '/account/use'] as const;
type Reply = (body: unknown, status: number, headers?: Record<string, string>) => Response;
const DAY = 86_400_000, RZP = 'https://api.razorpay.com/v1';
const IST = 330 * 60_000;

/**
 * A plan held: which, until when (the end of the last payment that extends it), and what it gives this account each
 * month; `since` is when the payment running now began, and `readsBy` how its reads are counted (engine/price.ts).
 */
export interface Held { plan: PlanId; what: string; until: number; reads: number; people: number; since: number; readsBy: 'month' | 'pass' }
/** The month a use is counted in: India's calendar month, "yyyy-mm". */
export const monthOf = (now: number) => new Date(now + IST).toISOString().slice(0, 7);
/**
 * The key a plan's uses are counted under (the `uses` table's `month`): India's calendar month for a yearly plan; for the
 * monthly plan (SUBS11), the payment running now, "pass-" and its start, so 30 days paid hold 30 reads, however the
 * calendar falls, and a renewal starts its own 30.
 */
export const countKey = (held: Pick<Held, 'since' | 'readsBy'>, now: number) => (held.readsBy === 'pass' ? `pass-${held.since}` : monthOf(now));

/**
 * The account's plan now: the payment that runs latest, while it runs; null with none. Undefined while the database has
 * no plans table (migration 0004 not applied), so a caller can tell "no plan" from "plans not set up".
 */
export async function planOf(db: D1Database, account: string, now: number): Promise<Held | null | undefined> {
  const rows = await db.prepare('SELECT plan, start, until FROM plans WHERE account = ? AND until > ? ORDER BY start').bind(account, now)
    .all<{ plan: string; start: number; until: number }>().catch(() => undefined);
  if (rows === undefined) return undefined;
  // The payments still running chain end to start (a renewal starts where the last ends), all of one plan: the one
  // running now is the latest to have started, and the plan lasts to the last one's end.
  const live = rows.results, run = live.filter((r) => r.start <= now).pop() ?? live[0];
  const p = run && isPlan(run.plan) ? planPriceOf(run.plan) : undefined;
  return p ? { plan: p.plan, what: p.what, until: Math.max(...live.map((r) => r.until)), reads: p.monthReads, people: p.people, since: run.start, readsBy: p.readsBy } : null;
}

/** The counts under the plan's key now (`countKey`), each kind 0 when none; undefined without migration 0004. */
export async function usesOf(db: D1Database, account: string, key: string): Promise<{ paper: number; read: number } | undefined> {
  const rows = await db.prepare('SELECT kind, n FROM uses WHERE account = ? AND month = ?').bind(account, key)
    .all<{ kind: string; n: number }>().catch(() => undefined);
  if (!rows) return undefined;
  const n = (k: string) => rows.results.find((r) => r.kind === k)?.n ?? 0;
  return { paper: n('paper'), read: n('read') };
}

/** One payment of a plan, as the dashboard lists it (ACCT3): when paid, which plan, the sum in paise as paid, the period it bought. */
export interface Paid { payment: string; plan: PlanId; what: string; paise: number; paid: number; start: number; until: number }
/** The account's plan payments, the newest first (at most 50); undefined without migration 0004. */
export async function paymentsOf(db: D1Database, account: string): Promise<Paid[] | undefined> {
  const rows = await db.prepare('SELECT payment, plan, paise, paid, start, until FROM plans WHERE account = ? ORDER BY paid DESC, start DESC LIMIT 50').bind(account)
    .all<{ payment: string; plan: string; paise: number; paid: number; start: number; until: number }>().catch(() => undefined);
  if (!rows) return undefined;
  return rows.results.flatMap((r) => { const p = isPlan(r.plan) ? planPriceOf(r.plan) : undefined; return p ? [{ ...r, plan: p.plan, what: p.what }] : []; });
}

/**
 * One AI read counted under the plan's key (`countKey`), at most `cap`, in one statement (no two reads can both take
 * the last one); false when its reads are used. `giveBack` returns one when the read failed.
 */
export async function countRead(db: D1Database, account: string, cap: number, key: string): Promise<boolean> {
  const row = await db.prepare(`INSERT INTO uses (account, month, kind, n) VALUES (?1, ?2, 'read', 1)
    ON CONFLICT (account, month, kind) DO UPDATE SET n = n + 1 WHERE uses.n < ?3 RETURNING n`).bind(account, key, cap).first<{ n: number }>();
  return !!row && row.n <= cap;
}
export async function giveBack(db: D1Database, account: string, key: string): Promise<void> {
  await db.prepare("UPDATE uses SET n = n - 1 WHERE account = ? AND month = ? AND kind = 'read' AND n > 0").bind(account, key).run();
}

/** The plans' rows go with their account (the delete sheet says so); none when the database has no migration 0004. */
export async function planRowsGone(db: D1Database, account: string): Promise<D1PreparedStatement[]> {
  const there = await db.prepare('SELECT 1 FROM plans LIMIT 1').all().then(() => true, () => false);
  return there ? ['plans', 'uses'].map((t) => db.prepare(`DELETE FROM ${t} WHERE account = ?`).bind(account)) : [];
}

const day = (t: number) => new Date(t + IST).toISOString().slice(0, 10).split('-').reverse().join('-');

export async function plan(path: typeof PLAN_PATHS[number], db: D1Database, account: string, body: Record<string, unknown>,
  env: Env & { RAZORPAY_KEY_ID?: string; RAZORPAY_KEY_SECRET?: string }, json: Reply, now: number, paused: () => Promise<boolean>): Promise<Response> {
  const held = await planOf(db, account, now);

  if (path === '/account/use') {
    if (body.kind !== 'paper') return json({ error: 'bad request' }, 400);
    // Papers are counted loosely, and only under a plan: a paper paid for by itself is not this account's to count.
    if (!held) return json({ ok: true, counted: false }, 200);
    await db.prepare(`INSERT INTO uses (account, month, kind, n) VALUES (?, ?, 'paper', 1)
      ON CONFLICT (account, month, kind) DO UPDATE SET n = n + 1`).bind(account, countKey(held, now)).run();
    return json({ ok: true, counted: true }, 200);
  }

  const id = env.RAZORPAY_KEY_ID, secret = env.RAZORPAY_KEY_SECRET;
  if (!id || !secret || !keysReady(id, secret) || held === undefined) return json({ error: 'Plans cannot be bought just yet.' }, 503);
  if (!isPlan(body.plan)) return json({ error: 'not a plan' }, 400);
  const price = planPriceOf(body.plan);
  if (!price) return json({ error: 'not a plan' }, 400);
  const auth = { authorization: `Basic ${btoa(`${id}:${secret}`)}` };

  if (path === '/account/plan-order') {
    if (await paused()) return json({ error: 'Plans cannot be bought just now. Try again later.', paused: true }, 503);
    // One plan at a time: the plan held may be renewed (its next year starts when this one ends), another waits for its end.
    if (held && held.plan !== body.plan)
      return json({ error: `Your ${held.what} plan runs until ${day(held.until)}. ${price.what} can be bought once it ends.`, other: true }, 409);
    if (held && held.until > now + price.days * DAY)
      return json({ error: `Your ${held.what} plan is paid until ${day(held.until)}. It can be renewed in its last ${price.days === 365 ? 'year' : `${price.days} days`}.`, ahead: true }, 409);
    const r = await fetch(`${RZP}/orders`, {
      method: 'POST', headers: { ...auth, 'content-type': 'application/json' },
      body: JSON.stringify({ amount: price.total, currency: PRICE.currency, receipt: `plan-${price.plan}-${now}`, notes: { plan: price.plan, account } }),
    });
    if (!r.ok) return refused(json, 'the payment could not start', r);
    const o = await r.json() as { id: string; amount: number; currency: string };
    return json({ order: o.id, amount: o.amount, currency: o.currency, key: id, plan: price.plan, what: price.what }, 200);
  }

  const { order, payment, signature } = body;
  if (![order, payment, signature].every((v) => typeof v === 'string' && /^[\w-]{1,128}$/.test(v as string))) return json({ error: 'bad payment' }, 400);
  if (!timingSafeEqual(await hmac(secret, `${order}|${payment}`), signature as string)) return json({ error: 'the payment did not check' }, 400);
  const r = await fetch(`${RZP}/orders/${order}`, { headers: auth });
  if (!r.ok) return refused(json, 'the payment could not be checked', r);
  const o = await r.json() as { amount: number; notes?: { plan?: string; account?: string } };
  if (o.notes?.plan !== price.plan || o.notes?.account !== account || o.amount !== price.total) return json({ error: 'the payment was for another plan' }, 400);
  // Kept once a payment, however often the page sends it: a renewal starts where the plan it renews ends.
  await db.prepare(`INSERT OR IGNORE INTO plans (payment, orderid, account, plan, paise, paid, start, until)
    SELECT ?1, ?2, ?3, ?4, ?5, ?6, s, s + ?7 FROM (SELECT MAX(?6, COALESCE((SELECT MAX(until) FROM plans WHERE account = ?3), 0)) AS s)`)
    .bind(payment, order, account, price.plan, price.total, now, price.days * DAY).run();
  const now2 = await planOf(db, account, now);
  if (!now2) return json({ error: 'the plan could not be kept; write to us with the payment id', payment }, 500);
  return json({ plan: now2 }, 200);
}
