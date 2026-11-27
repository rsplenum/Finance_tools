/**
 * PAY1: the gate at a paper's downloads (D-BIZ-29; Rahul's prices of 27-11-2026 in engine/data/price.json, worked by
 * engine/price.ts). The answer on the page and a watermarked preview of the paper stay free; the clean paper's PDF,
 * Excel, Word and Print open with one payment, for that borrower's paper on this device for the file's days, so its
 * figures can be revised and it downloaded again. A paper is its tool and the borrower's name on it (from the file's
 * name, the one place every tool already says it); a paper for another borrower is a new payment. The gate is shut only
 * while the file says `live` (Rahul's "go live"), or on a preview with `?pay=on` for review. Razorpay's checkout takes
 * the payment; the Worker (worker/src/pay.ts) opens the order at the engine's sum and checks the payment before it hands
 * back a pass. The pass and the name it opens stay in this browser: only the tool's name goes to our server.
 */
import PRICE from '../../engine/data/price.json';
import { isPaid, priceOf, type PaidTool, type PaperPrice } from '../../engine/price';

/** Each Downloads' `pre` names its tool: the DSCR has none, the report "rep", the CMA "cma". Any other is free. */
const TOOLS: Record<string, PaidTool> = { '': 'dscr', rep: 'report', cma: 'cma' };
export const toolOf = (pre: string): PaidTool | undefined => (Object.hasOwn(TOOLS, pre) && isPaid(TOOLS[pre]) ? TOOLS[pre] : undefined);
export const priceFor = (pre: string): PaperPrice | undefined => { const t = toolOf(pre); return t && priceOf(t); };
export const DAYS = PRICE.days;
/** Rahul's "go live" (price.json): the gate shut for everyone, not only on a preview with `?pay=on`. */
export const LIVE = PRICE.live;

/**
 * The borrower's name in a paper's file name ("DSCR statement - Ramesh Traders (provisional).pdf" → "Ramesh Traders"),
 * as each tool's fileName() writes it; '' when the paper has no name yet.
 */
export function nameOf(file: string): string {
  const m = file.replace(/\.[a-z]+$/i, '').replace(/ \(provisional\)$/, '').match(/^[^-]+? - (.+)$/);
  return m ? m[1].trim() : '';
}
/** The name as a paper's key: case, spaces and marks aside, so "Ramesh  Traders." is the same paper. */
export const paperKey = (name: string) => name.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

const API = (import.meta.env.PUBLIC_API_URL ?? '').replace(/\/+$/, '');
const KEY = (tool: string) => `pay:${tool}`;
/** One paid paper on this device: the Worker's pass, and the name it opens (kept here only). */
interface Held { pass: string; paper: string; name: string }
/** Passes kept for this visit too, for a browser that refuses storage (a private window). */
const memory = new Map<string, Held[]>();

/** Whether the gate is shut at all: Rahul's "go live", or `?pay=on` on a preview. */
export function gateOn(): boolean {
  if (LIVE) return true;
  try { return new URLSearchParams(location.search).get('pay') === 'on'; } catch { return false; }
}

function held(tool: string): Held[] {
  const kept = memory.get(tool);
  if (kept) return kept;
  try {
    const list = JSON.parse(localStorage.getItem(KEY(tool)) ?? '[]') as unknown;
    return Array.isArray(list) ? list.filter((h): h is Held => !!h && typeof h.pass === 'string' && typeof h.paper === 'string') : [];
  } catch { return []; }
}
const until = (tool: string, h: Held): number | undefined => {
  try {
    const c = JSON.parse(atob(h.pass.split('.')[0])) as { tool?: string; until?: number };
    return c.tool === tool && typeof c.until === 'number' && c.until > Date.now() ? c.until : undefined;
  } catch { return undefined; }
};

/** The papers of a tool paid on this device and still open: each one's name and until when (ms). */
export function paidPapers(tool: string): { name: string; paper: string; until: number }[] {
  return held(tool).flatMap((h) => { const u = until(tool, h); return u ? [{ name: h.name, paper: h.paper, until: u }] : []; });
}
/** Until when this paper is open on this device (ms), or undefined. */
export const paidUntil = (tool: string, paper: string): number | undefined =>
  paper ? paidPapers(tool).find((p) => p.paper === paper)?.until : undefined;

/** Whether the downloads behind `pre`, for the paper named in `file`, wait for a payment now. Free tools never do. */
export function locked(pre: string, file: string): boolean {
  const tool = toolOf(pre);
  return !!tool && !!priceOf(tool) && gateOn() && !paidUntil(tool, paperKey(nameOf(file)));
}

type Rzp = new (o: Record<string, unknown>) => { open(): void; on(e: string, f: (r: unknown) => void): void };
let checkout: Promise<Rzp> | undefined;
function loadCheckout(): Promise<Rzp> {
  return (checkout ??= new Promise<Rzp>((ok, no) => {
    const w = window as unknown as { Razorpay?: Rzp };
    if (w.Razorpay) return ok(w.Razorpay);
    const s = Object.assign(document.createElement('script'), { src: 'https://checkout.razorpay.com/v1/checkout.js', async: true });
    s.onload = () => (w.Razorpay ? ok(w.Razorpay) : no(new Error('The payment window did not load. Try again.')));
    s.onerror = () => { checkout = undefined; no(new Error('The payment window did not load. Check the connection and try again.')); };
    document.head.append(s);
  }));
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const r = await fetch(`${API}/api${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({})) as T & { error?: string };
  if (!r.ok) throw new Error(j.error ? `${j.error.charAt(0).toUpperCase()}${j.error.slice(1)}.` : 'The payment could not start. Try again.');
  return j;
}

function keep(tool: string, h: Held) {
  const list = [...held(tool).filter((x) => x.paper !== h.paper && until(tool, x)), h];
  memory.set(tool, list);
  try { localStorage.setItem(KEY(tool), JSON.stringify(list)); } catch { /* kept for this visit */ }
  // The report's pages on the screen open with its paper (report/gate.ts); they listen for this.
  dispatchEvent(new Event('paid'));
}

/** Opens Razorpay's checkout for the paper named in `file`; resolves true once paid and checked, false when closed unpaid. */
export async function buy(pre: string, file: string): Promise<boolean> {
  const tool = toolOf(pre), name = nameOf(file), paper = paperKey(name), price = tool && priceOf(tool);
  if (!tool || !price || !paper) return false;
  const [Razorpay, o] = await Promise.all([loadCheckout(), post<{ order: string; amount: number; currency: string; key: string }>('/pay/order', { tool })]);
  if (o.amount !== price.total) throw new Error('The price did not match. Reload the page and try again.');
  return new Promise<boolean>((done, fail) => {
    const r = new Razorpay({
      key: o.key, amount: o.amount, currency: o.currency, order_id: o.order, name: 'Arthaganit', description: price.what,
      modal: { ondismiss: () => done(false) },
      handler: (p: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
        post<{ pass: string }>('/pay/done', { tool, order: p.razorpay_order_id, payment: p.razorpay_payment_id, signature: p.razorpay_signature })
          .then(({ pass }) => { keep(tool, { pass, paper, name }); done(true); })
          .catch(fail);
      },
    });
    r.on('payment.failed', () => { /* Razorpay shows the failure and lets the borrower try again */ });
    r.open();
  });
}
