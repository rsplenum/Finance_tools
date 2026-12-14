/**
 * SUBS8: the account's plan on this device (D-BIZ-39; Monthly, SUBS11). The Worker holds the plan (worker/src/plan.ts); this browser
 * keeps a copy of it in localStorage (`arthaganit:plan`: which plan, until when, for which account, read when), so a
 * page can tell at once, with no call and no database, that a paper opens without a payment, that its footer drops "Made
 * with Arthaganit" (D-BIZ-40) and that a guide shows no advert (AdSlot.astro reads the same key). The copy counts only
 * while this device is signed in (local.ts's flag): signing out ends it here at once. It is read again from the Worker
 * when the account sheet opens, after a payment, and on a tool's page once an hour.
 *
 * A plan is bought in Razorpay's checkout, as a paper is (pay.ts): the Worker opens the order at the engine's sum
 * (engine/price.ts `planPriceOf`, worked twice there), the page checks it is the sum shown, and the Worker checks the
 * payment before it keeps the plan. A payment taken whose check did not come back keeps its ids here and is checked
 * again on the next tap or read, never paid twice.
 */
import { isPlan, planPriceOf, type PlanId } from '../../../engine/price';
import { AccountError, post } from './api';
import { flagged, meStore } from './local';

export interface PlanHeld { plan: string; what: string; until: number; reads: number; people: number }
export interface PlanUses { paper: number; read: number }
interface Kept { account: string; at: number; held?: PlanHeld }
const KEY = 'arthaganit:plan', OWED = 'arthaganit:plan:owed', HOUR = 3_600_000;
// This tab's copy once storage refuses (a private window, a full disk), so a plan bought here still opens papers.
let memory: Kept | undefined, refused = false;

function kept(): Kept | undefined {
  if (!refused) {
    try {
      const k = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Kept | null;
      return k && typeof k.account === 'string' && typeof k.at === 'number' ? k : undefined;
    } catch { refused = true; }
  }
  return memory;
}
function keep(k: Kept | undefined) {
  memory = k;
  if (!refused) try { if (k) localStorage.setItem(KEY, JSON.stringify({ ...k, ...(k.held ? { until: k.held.until } : {}) })); else localStorage.removeItem(KEY); } catch { refused = true; }
  if (typeof dispatchEvent === 'function') dispatchEvent(new Event('paid'));
}

/** The plan this device holds now: signed in, and the plan's end still ahead. */
export function planHeld(now = Date.now()): PlanHeld | undefined {
  const h = flagged() ? kept()?.held : undefined;
  return h && typeof h.until === 'number' && h.until > now && typeof h.what === 'string' ? h : undefined;
}

const session = async () => { const me = flagged() ? await (await meStore()).read() : undefined; return me && { account: me.account, token: me.token }; };

/** Keeps what the Worker said of the plan (from /account/me, or a payment), for the account signed in here. */
export function notePlan(account: string, held: PlanHeld | null | undefined, now = Date.now()) {
  keep({ account, at: now, ...(held ? { held } : {}) });
}
/** Forgets the plan here (signed out, or the account deleted). */
export const forgetPlan = () => keep(undefined);

/**
 * Reads the plan again from the Worker, when this device is signed in and its copy is older than an hour or another
 * account's (`force` reads it at once). A payment whose check did not come back is checked first. Quiet on failure.
 */
export async function refreshPlan(force = false, now = Date.now()): Promise<PlanHeld | undefined> {
  const s = await session().catch(() => undefined);
  if (!s) return undefined;
  const k = kept();
  if (!force && k && k.account === s.account && now - k.at < HOUR) return planHeld(now);
  try {
    await checkOwed(s);
    const r = await post<{ plan?: PlanHeld | null; uses?: PlanUses }>('me', {}, s.token);
    notePlan(s.account, r.plan, now);
  } catch { /* kept as it was: tried again on the next page */ }
  return planHeld(now);
}

/** A paper downloaded under a plan, counted for the account's month (loosely: a lost count costs nothing). */
export async function countPaper(): Promise<void> {
  if (!planHeld()) return;
  const s = await session().catch(() => undefined);
  if (s) await post('use', { kind: 'paper' }, s.token).catch(() => undefined);
}

/** The session's bearer header, for the statement reader (a plan's reads are counted against its account). */
export async function bearer(): Promise<Record<string, string>> {
  const s = await session().catch(() => undefined);
  return s ? { authorization: `Bearer ${s.token}` } : {};
}

interface Owed { account: string; plan: PlanId; order: string; payment: string; signature: string }
const owedOf = (account: string): Owed | undefined => {
  try { const o = JSON.parse(localStorage.getItem(OWED) ?? 'null') as Owed | null; return o && o.account === account && isPlan(o.plan) ? o : undefined; } catch { return undefined; }
};
const owe = (o: Owed | undefined) => { try { if (o) localStorage.setItem(OWED, JSON.stringify(o)); else localStorage.removeItem(OWED); } catch { /* the payment number is said instead */ } };
async function done(s: { account: string; token: string }, o: Owed) {
  const r = await post<{ plan?: PlanHeld | null }>('plan-done', { plan: o.plan, order: o.order, payment: o.payment, signature: o.signature }, s.token);
  owe(undefined);
  notePlan(s.account, r.plan);
}
async function checkOwed(s: { account: string; token: string }) {
  const o = owedOf(s.account);
  if (o) await done(s, o).catch(() => undefined);
}

/**
 * Buys `plan` for the account signed in here: Razorpay's checkout at the engine's sum; resolves true once paid and
 * checked, false when closed unpaid. `checkout` loads Razorpay's window (pay.ts's loader).
 */
export async function buyPlan(plan: PlanId, checkout: () => Promise<new (o: Record<string, unknown>) => { open(): void; on(e: string, f: (r: unknown) => void): void }>): Promise<boolean> {
  const s = await session();
  if (!s) throw new AccountError(401, 'Sign in first: a plan belongs to an account.');
  const price = planPriceOf(plan), due = owedOf(s.account);
  if (!price) return false;
  if (due) return done(s, due).then(() => true, () => { throw new Error(`Your payment went through, but we could not check it yet. Tap again to check it: you will not be charged again. If it still does not open, write to us with the payment number ${due.payment}.`); });
  const [Razorpay, o] = await Promise.all([checkout(), post<{ order: string; amount: number; currency: string; key: string }>('plan-order', { plan }, s.token)]);
  if (o.amount !== price.total) throw new Error('The price did not match. Reload the page and try again.');
  return new Promise<boolean>((ok, fail) => {
    const r = new Razorpay({
      key: o.key, amount: o.amount, currency: o.currency, order_id: o.order, name: 'Arthaganit', description: `${price.what} plan, ${price.days === 365 ? 'one year' : `${price.days} days`}`,
      modal: { ondismiss: () => ok(false) },
      handler: (p: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
        const due: Owed = { account: s.account, plan, order: p.razorpay_order_id, payment: p.razorpay_payment_id, signature: p.razorpay_signature };
        owe(due);
        done(s, due).then(() => ok(true), () => fail(new Error(`Your payment went through, but we could not check it yet. Tap again to check it: you will not be charged again. If it still does not open, write to us with the payment number ${due.payment}.`)));
      },
    });
    r.on('payment.failed', () => { /* Razorpay shows the failure and lets the payer try again */ });
    r.open();
  });
}
