/**
 * ORDERS1 (Rahul, 24-12-2026, UX-84.1): an order and its payment are counted by the Worker itself, from what Razorpay
 * holds, never by a beacon from the buyer's browser, which Do Not Track, Global Privacy Control, a content blocker or
 * the switch to a UPI app can drop. `orderStarted` writes the row when the order is opened ("checkout started");
 * `orderPaid` sets its `paid` once a captured payment stands on it. Razorpay's order number is the primary key and
 * `paid` is set only while it is empty, so /pay/done, /pay/status asked a hundred times, a reload and two calls at
 * once leave one row with one payment. A row holds the order's number, the tool, the report's level, the sum and two
 * times: no name, nothing typed, no address, and no visit tag, so it ties to no page view.
 *
 * A failure here never stops a payment or its pass: it is swallowed, and the next check of the same order writes the
 * row again (every answer that hands out a pass tries). /health says whether the table is there (`orders`).
 */
export interface OrderRow { order: string; tool: string; level?: string; amount: number }

/** UTC to the minute, as `events.at`. */
const minute = (ms: number) => new Date(ms).toISOString().slice(0, 16);

const STARTED = 'INSERT INTO orders (order_id, tool, level, amount, started) VALUES (?, ?, ?, ?, ?) ON CONFLICT(order_id) DO NOTHING';
// An order paid with no row yet (opened before this table, or its first write failed) starts when it was paid.
const PAID = 'INSERT INTO orders (order_id, tool, level, amount, started, paid) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(order_id) DO UPDATE SET paid = excluded.paid WHERE orders.paid IS NULL';

/** Checkout started: the order as Razorpay opened it. */
export async function orderStarted(env: Env, o: OrderRow, now = Date.now()): Promise<void> {
  try { await env.DB.prepare(STARTED).bind(o.order, o.tool, o.level ?? null, o.amount, minute(now)).run(); } catch { /* never the payment's failure */ }
}

/** Paid: Razorpay holds a captured payment on the order, taken at `takenAt` (its Unix seconds). Once an order, for good. */
export async function orderPaid(env: Env, o: OrderRow, takenAt: number): Promise<void> {
  const at = minute(takenAt * 1000);
  try { await env.DB.prepare(PAID).bind(o.order, o.tool, o.level ?? null, o.amount, at, at).run(); } catch { /* never the payment's failure */ }
}

/** Whether the orders table is there to write to (migration 0002 applied): /health and /stats say so, never silently. */
export async function ordersReady(env: Env): Promise<boolean> {
  try { await env.DB.prepare('SELECT 1 FROM orders LIMIT 1').all(); return true; } catch { return false; }
}

/** The nightly cron: orders opened more than `days` ago are deleted, as the counts are. */
export async function pruneOrders(env: Env, days: number): Promise<void> {
  try { await env.DB.prepare('DELETE FROM orders WHERE started < ?').bind(minute(Date.now() - days * 86_400_000)).run(); } catch { /* no table yet */ }
}
