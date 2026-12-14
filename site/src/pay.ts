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
import { isPaid, levelsOf, opens, priceOf, upPriceOf, type PaidTool, type PaperPrice } from '../../engine/price';
import { planHeld } from './account/plan';

/** Each Downloads' `pre` names its tool: the DSCR has none, the report "rep", the CMA "cma". Any other is free. */
const TOOLS: Record<string, PaidTool> = { '': 'dscr', rep: 'report', cma: 'cma' };
export const toolOf = (pre: string): PaidTool | undefined => (Object.hasOwn(TOOLS, pre) && isPaid(TOOLS[pre]) ? TOOLS[pre] : undefined);
/** The price of the paper behind `pre`, at `level` for the project report (priced by level, PRICE2). */
export const priceFor = (pre: string, level?: string): PaperPrice | undefined => { const t = toolOf(pre); return t && priceOf(t, level); };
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
/**
 * The name as a paper's key: case, spacing and stops aside, so "Ramesh  Traders." is the same paper. Letters keep their
 * marks: an Indian script's vowel signs tell names apart (राम, रोम), and é typed either way is one é (NFKC).
 */
export const paperKey = (name: string) => name.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();

const API = (import.meta.env.PUBLIC_API_URL ?? '').replace(/\/+$/, '');
const KEY = (tool: string) => `pay:${tool}`;
/** One paid paper on this device: the Worker's pass, and the name it opens (kept here only). */
interface Held { pass: string; paper: string; name: string }
/**
 * A payment Razorpay took whose check has not come back (the line dropped, or our server or Razorpay erred): its ids, kept
 * before the check, so the next tap checks it again and never opens a second payment (the review of PAY1).
 */
interface Owed { order: string; payment: string; signature: string; paper: string; name: string; level?: string; from?: string }
const OWED = (tool: string) => `pay:${tool}:owed`;

// The browser's storage, which every tab shares, read afresh each time; this tab's own copy only once storage refuses
// (a private window, a full disk), so a pass paid for here still opens the paper for this visit.
const memory = new Map<string, unknown[]>(), refused = new Set<string>();
function read(key: string): unknown[] {
  if (!refused.has(key)) {
    try { const list = JSON.parse(localStorage.getItem(key) ?? '[]') as unknown; return Array.isArray(list) ? list : []; } catch { refused.add(key); }
  }
  return memory.get(key) ?? [];
}
function write(key: string, list: unknown[]) {
  memory.set(key, list);
  if (refused.has(key)) return;
  try { if (list.length) localStorage.setItem(key, JSON.stringify(list)); else localStorage.removeItem(key); } catch { refused.add(key); }
}

/** Whether the gate is shut at all: Rahul's "go live", or `?pay=on` on a preview. */
export function gateOn(): boolean {
  if (LIVE) return true;
  try { return new URLSearchParams(location.search).get('pay') === 'on'; } catch { return false; }
}

const held = (tool: string): Held[] =>
  read(KEY(tool)).filter((h): h is Held => !!h && typeof (h as Held).pass === 'string' && typeof (h as Held).paper === 'string');
const owedOf = (tool: string): Owed[] =>
  read(OWED(tool)).filter((o): o is Owed => !!o && ['order', 'payment', 'signature', 'paper'].every((k) => typeof (o as Record<string, unknown>)[k] === 'string'));
/** Whether this paper was paid for but its check has not come back: the next tap checks it again and charges nothing. */
export const owed = (tool: string, paper: string, level?: string): boolean => !!paper && owedOf(tool).some((o) => o.paper === paper && o.level === level);
const claim = (h: Held): { tool?: string; level?: string; until?: number } => {
  try { return JSON.parse(atob(h.pass.split('.')[0])) as { tool?: string; level?: string; until?: number }; } catch { return {}; }
};
const until = (tool: string, h: Held): number | undefined => {
  const c = claim(h);
  return c.tool === tool && typeof c.until === 'number' && c.until > Date.now() ? c.until : undefined;
};

/** The papers of a tool paid on this device and still open: each one's name and until when (ms). */
export function paidPapers(tool: string): { name: string; paper: string; until: number; level?: string }[] {
  return held(tool).flatMap((h) => { const u = until(tool, h); return u ? [{ name: h.name, paper: h.paper, until: u, level: claim(h).level }] : []; });
}
/**
 * Until when this paper is open on this device (ms), or undefined. For the report, at `level`: a pass opens the level paid
 * and those below it (price.json `up`); with no level asked (its pages on the screen, report/gate.ts), any level paid.
 */
export const paidUntil = (tool: string, paper: string, level?: string): number | undefined =>
  paper ? paidPapers(tool).find((p) => p.paper === paper && (level === undefined || opens(tool, p.level, level)))?.until : undefined;

/**
 * Whether the downloads behind `pre`, for the paper named in `file`, wait for a payment now. Free tools never do, nor
 * any paper while this device holds a plan, Monthly, Pro or Enterprise (SUBS8, SUBS11, account/plan.ts).
 */
export function locked(pre: string, file: string, level?: string): boolean {
  const tool = toolOf(pre);
  return !!tool && !!priceOf(tool, level) && gateOn() && !paidUntil(tool, paperKey(nameOf(file)), level) && !planHeld();
}

/**
 * Moving up a report level (D-BIZ-45): the highest lower level of this paper paid on this device and still open, whose
 * pass the Worker takes for the difference; undefined when there is none. The pass it buys ends when that one does.
 */
function lowerHeld(tool: PaidTool, paper: string, level?: string): Held | undefined {
  const ls = levelsOf(tool), want = level ? ls.indexOf(level) : -1, rank = (h: Held) => ls.indexOf(claim(h).level ?? '');
  if (want < 1 || !paper) return undefined;
  return held(tool).filter((h) => h.paper === paper && until(tool, h) && rank(h) >= 0 && rank(h) < want).sort((a, b) => rank(b) - rank(a))[0];
}
/** What this paper costs now: the difference when a lower level of it is paid and open (D-BIZ-45), else its price. */
export function dueFor(pre: string, file: string, level?: string): { price: PaperPrice; from?: { level: string; until: number } } | undefined {
  const tool = toolOf(pre), price = tool && priceOf(tool, level);
  if (!tool || !price) return undefined;
  const h = lowerHeld(tool, paperKey(nameOf(file)), level), from = h && claim(h).level, up = from && level ? upPriceOf(tool, from, level) : undefined;
  return up && from ? { price: up, from: { level: from, until: until(tool, h)! } } : { price };
}

type Rzp = new (o: Record<string, unknown>) => { open(): void; on(e: string, f: (r: unknown) => void): void };
let checkout: Promise<Rzp> | undefined;
/** Razorpay's checkout, loaded once a page: for a paper here, and for a plan (account/plan.ts). */
export function loadCheckout(): Promise<Rzp> {
  return (checkout ??= new Promise<Rzp>((ok, no) => {
    const w = window as unknown as { Razorpay?: Rzp };
    if (w.Razorpay) return ok(w.Razorpay);
    const s = Object.assign(document.createElement('script'), { src: 'https://checkout.razorpay.com/v1/checkout.js', async: true });
    s.onload = () => (w.Razorpay ? ok(w.Razorpay) : no(new Error('The payment window did not load. Try again.')));
    s.onerror = () => { checkout = undefined; no(new Error('The payment window did not load. Check the connection and try again.')); };
    document.head.append(s);
  }));
}

/** A payment's failure as the reader is told it (COPY6): our own sentences pass; the server's bare codes never show. */
export function payProblem(e: unknown): string {
  const status = (e as { status?: unknown } | undefined)?.status, m = e instanceof Error ? e.message : '';
  if (status === 0 || (e instanceof TypeError && /fetch|network|load/i.test(m))) return 'You seem to be offline. Check the connection and try again.';
  if (/^[A-Z]/.test(m)) return m;
  if (status === 401) return 'Sign in again on your account, then buy it here.';
  if (status === 429) return 'Too many tries at once. Wait a minute and try again.';
  if (status === 503) return 'Payments are not open just now. Try again later.';
  return 'The payment could not start. Try again; nothing has been charged.';
}

async function post<T>(path: string, body: unknown): Promise<T> {
  let r: Response;
  try {
    r = await fetch(`${API}/api${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  } catch { throw Object.assign(new Error('offline'), { status: 0 }); }
  const j = await r.json().catch(() => ({})) as T & { error?: string };
  if (!r.ok) throw Object.assign(new Error(j.error ?? 'refused'), { status: r.status });
  return j;
}

function keep(tool: string, h: Held) {
  // A pass for a higher level stands in for a lower one of the same paper; a lower one never drops a higher.
  const ls = levelsOf(tool), rank = (x: Held) => ls.indexOf(claim(x).level ?? '');
  write(KEY(tool), [...held(tool).filter((x) => until(tool, x) && (x.paper !== h.paper || rank(x) > rank(h))), h]);
  // The report's pages on the screen open with its paper (report/gate.ts); they listen for this.
  dispatchEvent(new Event('paid'));
}

/** Has our server check a payment Razorpay took, and keeps its pass; on failure the ids stay for the next tap. */
async function check(tool: PaidTool, o: Owed): Promise<true> {
  let pass: string;
  try {
    ({ pass } = await post<{ pass: string }>('/pay/done', { tool, level: o.level, order: o.order, payment: o.payment, signature: o.signature, ...(o.from ? { from: o.from } : {}) }));
    if (typeof pass !== 'string' || !pass) throw new Error('no pass');
  } catch {
    throw new Error(`Your payment went through, but we could not check it yet. Tap “Open what you paid for” to check it again: you will not be charged again. If it still does not open, write to us with the payment number ${o.payment}.`);
  }
  write(OWED(tool), owedOf(tool).filter((x) => x.payment !== o.payment));
  keep(tool, { pass, paper: o.paper, name: o.name });
  return true;
}

/**
 * Opens Razorpay's checkout for the paper named in `file`; resolves true once paid and checked, false when closed unpaid.
 * A payment for this paper already taken but not yet checked is checked again instead, with no new payment.
 */
export async function buy(pre: string, file: string, level?: string): Promise<boolean> {
  const tool = toolOf(pre), name = nameOf(file), paper = paperKey(name), full = tool && priceOf(tool, level);
  if (!tool || !full || !paper) return false;
  const due = owedOf(tool).find((x) => x.paper === paper && x.level === level);
  if (due) return check(tool, due);
  // A lower level of this paper paid and open: its pass goes with the order, which the Worker opens for the difference.
  const lower = lowerHeld(tool, paper, level), from = lower?.pass, price = (from && dueFor(pre, file, level)?.price) || full;
  const [Razorpay, o] = await Promise.all([loadCheckout(), post<{ order: string; amount: number; currency: string; key: string }>('/pay/order', { tool, level, ...(from ? { from } : {}) })]);
  if (o.amount !== price.total) throw new Error('The price did not match. Reload the page and try again.');
  return new Promise<boolean>((done, fail) => {
    const r = new Razorpay({
      key: o.key, amount: o.amount, currency: o.currency, order_id: o.order, name: 'Arthaganit', description: price.what,
      modal: { ondismiss: () => done(false) },
      handler: (p: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
        // Razorpay has the money now: its ids are kept before the check, so a check that fails never costs a second payment.
        const due: Owed = { order: p.razorpay_order_id, payment: p.razorpay_payment_id, signature: p.razorpay_signature, paper, name, ...(level ? { level } : {}), ...(from ? { from } : {}) };
        write(OWED(tool), [...owedOf(tool).filter((x) => x.payment !== due.payment), due]);
        check(tool, due).then(done, fail);
      },
    });
    r.on('payment.failed', () => { /* Razorpay shows the failure and lets the borrower try again */ });
    r.open();
  });
}
