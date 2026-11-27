/**
 * PAY1: the gate at a paper's downloads (D-BIZ-29; Rahul's prices of 27-11-2026 in engine/data/price.json). The answer
 * on the page stays free; the PDF, Excel, Word and Print of a paid tool's paper open with one payment, for that tool on
 * this device for the file's days. The gate is shut only while the file says `live` (Rahul's "go live"), or on a
 * preview with `?pay=on` for review. Razorpay's checkout takes the payment; the Worker (worker/src/pay.ts) opens the
 * order at the file's price and checks the payment before it hands back a pass. The pass is kept in this browser only.
 */
import PRICE from '../../engine/data/price.json';

/** Each Downloads' `pre` names its tool: the DSCR has none, the report "rep", the estimates "est" and "pl". */
const TOOLS: Record<string, string> = { '': 'dscr', rep: 'report', cma: 'cma', est: 'estimate', pl: 'estimate' };
export const toolOf = (pre: string): string | undefined => TOOLS[pre];

export const PRICE_LINE = `Rs. ${PRICE.rupees}${PRICE.gstIncluded ? ', GST included' : ''}`;
export const DAYS = PRICE.days;

const API = (import.meta.env.PUBLIC_API_URL ?? '').replace(/\/+$/, '');
const KEY = (tool: string) => `pay:${tool}`;
/** Passes kept for this visit too, for a browser that refuses storage (a private window). */
const memory = new Map<string, string>();

function gateOn(): boolean {
  if (PRICE.live) return true;
  try { return new URLSearchParams(location.search).get('pay') === 'on'; } catch { return false; }
}

/** Until when this tool's paper is open on this device (ms), or undefined. */
export function paidUntil(tool: string): number | undefined {
  try {
    const pass = memory.get(tool) ?? (() => { try { return localStorage.getItem(KEY(tool)); } catch { return null; } })();
    const claim = pass && JSON.parse(atob(pass.split('.')[0])) as { tool?: string; until?: number };
    return claim && claim.tool === tool && typeof claim.until === 'number' && claim.until > Date.now() ? claim.until : undefined;
  } catch { return undefined; }
}

/** Whether the downloads behind `pre` wait for a payment now. The free tools and an unknown `pre` never do. */
export function locked(pre: string): boolean {
  const tool = toolOf(pre);
  return !!tool && (PRICE.paid as string[]).includes(tool) && gateOn() && !paidUntil(tool);
}

type Rzp = new (o: Record<string, unknown>) => { open(): void; on(e: string, f: (r: unknown) => void): void };
let checkout: Promise<Rzp> | undefined;
function loadCheckout(): Promise<Rzp> {
  return (checkout ??= new Promise<Rzp>((ok, no) => {
    const w = window as unknown as { Razorpay?: Rzp };
    if (w.Razorpay) return ok(w.Razorpay);
    const s = Object.assign(document.createElement('script'), { src: 'https://checkout.razorpay.com/v1/checkout.js', async: true });
    s.onload = () => (w.Razorpay ? ok(w.Razorpay) : no(new Error('no checkout')));
    s.onerror = () => { checkout = undefined; no(new Error('no checkout')); };
    document.head.append(s);
  }));
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const r = await fetch(`${API}/api${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({})) as T & { error?: string };
  if (!r.ok) throw new Error(j.error ?? 'The payment could not start.');
  return j;
}

/** Opens Razorpay's checkout for the tool's paper; resolves true once paid and checked, false when closed unpaid. */
export async function buy(pre: string, sheet: string): Promise<boolean> {
  const tool = toolOf(pre);
  if (!tool) return false;
  const [Razorpay, o] = await Promise.all([loadCheckout(), post<{ order: string; amount: number; currency: string; key: string }>('/pay/order', { tool })]);
  return new Promise<boolean>((done, fail) => {
    const r = new Razorpay({
      key: o.key, amount: o.amount, currency: o.currency, order_id: o.order, name: 'Arthaganit', description: sheet,
      modal: { ondismiss: () => done(false) },
      handler: (p: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
        post<{ pass: string }>('/pay/done', { tool, order: p.razorpay_order_id, payment: p.razorpay_payment_id, signature: p.razorpay_signature })
          .then(({ pass }) => { memory.set(tool, pass); try { localStorage.setItem(KEY(tool), pass); } catch { /* kept for this visit */ } done(true); })
          .catch(fail);
      },
    });
    r.on('payment.failed', () => { /* Razorpay shows the failure and lets the borrower try again */ });
    r.open();
  });
}
