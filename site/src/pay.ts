/**
 * PAY1: the gate at a paper's downloads (D-BIZ-29; Rahul's prices of 27-11-2026 in engine/data/price.json, worked by
 * engine/price.ts). The answer on the page and a watermarked preview of the paper stay free; the clean paper's PDF,
 * Excel and Word (and the print, which is the PDF's) open with one payment, for that borrower's paper on this device for the file's days, so its
 * figures can be revised and it downloaded again. A paper is its tool and the borrower's name on it (from the file's
 * name, the one place every tool already says it); a paper for another borrower is a new payment. The gate is shut only
 * while the file says `live` (Rahul's "go live"), or on a preview with `?pay=on` for review. Razorpay's checkout takes
 * the payment; the Worker (worker/src/pay.ts) opens the order at the engine's sum and checks the payment before it hands
 * back a pass. The pass and the name it opens stay in this browser: only the tool's name goes to our server.
 *
 * P1d, the way back from a UPI app: on a phone the buyer leaves this tab to pay, and the browser often reloads it on the
 * way back, so Razorpay's answer never reaches the page. The order is therefore kept here before Razorpay opens
 * (`Open`), and `recover()` asks the Worker about it by its order alone (/pay/status) when the page opens, comes back
 * into view or comes back online, and again after a growing pause while a payment waits. A payment found this way opens
 * the same pass; nobody is asked to pay twice for one paper. The funnel's "paid" is counted here, once an order.
 */
import PRICE from '../../engine/data/price.json';
import { isPaid, levelsOf, opens, priceOf, upPriceOf, type PaidTool, type PaperPrice } from '../../engine/price';
import { planHeld } from './account/plan';
import { track } from './events';
import { paperName } from '../../worker/src/event-shape';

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
/**
 * One paid paper on this device: the Worker's pass, and the name it opens (kept here only); `got` once its clean copy was
 * first taken; `at`, when the pass was first kept here, so a tab reloaded just after paying opens at its downloads.
 */
interface Held { pass: string; paper: string; name: string; got?: boolean; at?: number }
/**
 * A payment Razorpay took whose check has not come back (the line dropped, or our server or Razorpay erred): its ids, kept
 * before the check, so the next tap checks it again and never opens a second payment (the review of PAY1).
 */
interface Owed { order: string; payment: string; signature: string; paper: string; name: string; level?: string; from?: string }
const OWED = (tool: string) => `pay:${tool}:owed`;
/**
 * An order opened at Razorpay whose answer has not reached this page (P1d): kept before Razorpay opens, so a tab the
 * phone reloaded on the way back from a UPI app still knows what to ask about. `seen` is what Razorpay last said of it:
 * "waiting" (a payment was tried and the bank has not said), "failed" (every try failed), "unpaid" (nobody tried); none
 * while it has not been asked. `left`: the buyer said they cancelled it before approving (UX-79.3c). A failed or a left
 * order holds no gate and shows as no payment on its way, but is still asked about when the page opens and before a new
 * payment, since a bank can confirm late: its payment then opens the document all the same.
 */
interface Open { order: string; paper: string; name: string; at: number; level?: string; from?: string; seen?: 'waiting' | 'unpaid' | 'failed'; left?: true }
/** An order asked about quietly: it failed, or the buyer said they cancelled it. */
const quiet = (o: Open) => o.seen === 'failed' || !!o.left;
const OPEN = (tool: string) => `pay:${tool}:open`;
/** How long an order is asked about: a payment that was tried, for a day (a bank can be that late); one nobody tried, a quarter hour. */
const TRIED_MS = 24 * 3_600_000, UNTRIED_MS = 15 * 60_000;
/** How long after an order was opened, or a pass first kept, a reloaded tab opens at the downloads again (UX-79.1a). */
const FRESH_MS = 30 * 60_000;
/** Orders whose payment window is open in this tab now: Razorpay answers those itself. */
const here = new Set<string>();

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
const opensOf = (tool: string): Open[] =>
  read(OPEN(tool)).filter((o): o is Open => !!o && ['order', 'paper', 'name'].every((k) => typeof (o as Record<string, unknown>)[k] === 'string') && Number.isFinite((o as Open).at)
    && Date.now() - (o as Open).at < ((o as Open).seen === 'unpaid' ? UNTRIED_MS : TRIED_MS));
const setOpen = (tool: string, order: string, next?: Open) => write(OPEN(tool), [...opensOf(tool).filter((x) => x.order !== order), ...(next ? [next] : [])]);

/** A payment made, or perhaps made, that this page is still finding: whose paper, and whether Razorpay has been asked yet. */
export interface Waiting { tool: PaidTool; name: string; paper: string; level?: string; state: 'checking' | 'waiting';
  /** True for the first quarter hour, while the gate holds its button back; after it the buyer may pay again, and the order is still asked about. */
  holds: boolean;
  /** Razorpay said it took this payment, and only our check of it is missing: the buyer cannot call it cancelled. */
  taken: boolean }
/**
 * The payments still being found for a tool's papers: one Razorpay took whose check has not come back, and an order the
 * buyer left for a UPI app. An order nobody tried is not one, nor one whose payment window is open in this tab, nor one
 * that failed or that the buyer said they cancelled.
 */
export function waiting(pre: string): Waiting[] {
  const tool = toolOf(pre);
  if (!tool) return [];
  const paid = (paper: string, level?: string) => !!paidUntil(tool, paper, level);
  return [
    ...owedOf(tool).map((o) => ({ tool, name: o.name, paper: o.paper, level: o.level, state: 'checking' as const, holds: true, taken: true })),
    ...opensOf(tool).filter((o) => !here.has(o.order) && o.seen !== 'unpaid' && !quiet(o)).map((o) => ({ tool, name: o.name, paper: o.paper, level: o.level, state: o.seen ? 'waiting' as const : 'checking' as const, holds: Date.now() - o.at < UNTRIED_MS, taken: false })),
  ].filter((w) => !paid(w.paper, w.level));
}
/** Whether a payment for this paper is still being found, so the gate waits for it and opens no second one. */
export const waitingFor = (pre: string, file: string, level?: string): Waiting | undefined => {
  const paper = paperKey(nameOf(file));
  return paper ? waiting(pre).find((w) => w.paper === paper && w.level === level) : undefined;
};
/**
 * The papers whose last payment failed (UX-79.3b): the newest order of each is one Razorpay says failed, nothing for it
 * is on its way and it is not paid. The gate says so and shows its pay button at once; a new payment ends it.
 */
export function failed(pre: string): { name: string; paper: string; level?: string }[] {
  const tool = toolOf(pre);
  if (!tool) return [];
  const newest = new Map<string, Open>(), id = (o: { paper: string; level?: string }) => `${o.paper}|${o.level ?? ''}`;
  for (const o of opensOf(tool)) if ((newest.get(id(o))?.at ?? 0) <= o.at) newest.set(id(o), o);
  const busy = new Set([...owedOf(tool), ...waiting(pre)].map(id));
  return [...newest.values()].filter((o) => o.seen === 'failed' && !o.left && !busy.has(id(o)) && !paidUntil(tool, o.paper, o.level)).map((o) => ({ name: o.name, paper: o.paper, level: o.level }));
}
/** Whether this paper's last payment failed, so the gate says so beside its pay button. */
export const failedFor = (pre: string, file: string, level?: string): boolean => {
  const paper = paperKey(nameOf(file));
  return !!paper && failed(pre).some((f) => f.paper === paper && f.level === level);
};
/**
 * The buyer says they cancelled this paper's payment before approving it (UX-79.3c): its orders stop holding the gate,
 * so they can pay now. Each is still asked about, and a payment that comes through after all opens the document. A
 * payment Razorpay said it took is never let go this way.
 */
export function giveUp(pre: string, paper: string, level?: string) {
  const tool = toolOf(pre);
  if (!tool) return;
  write(OPEN(tool), opensOf(tool).map((o) => (o.paper === paper && o.level === level && !here.has(o.order) && o.seen !== 'unpaid' ? { ...o, left: true as const } : o)));
  changed();
}
/**
 * Whether a buyer is coming back to a payment for this tool (UX-79.1a): one Razorpay took and we have not checked, an
 * order opened in the last half hour, or a pass first kept in it. The page then opens at its downloads, the kept answers
 * restored, in place of its first step.
 */
export function returning(pre: string): boolean {
  const tool = toolOf(pre), fresh = (at?: number) => typeof at === 'number' && Date.now() - at < FRESH_MS;
  return !!tool && gateOn() && (owedOf(tool).length > 0 || opensOf(tool).some((o) => fresh(o.at)) || held(tool).some((h) => fresh(h.at) && until(tool, h)));
}

/** Whether this paper was paid for but its check has not come back: the next tap checks it again and charges nothing. */
export const owed = (tool: string, paper: string, level?: string): boolean => !!paper && owedOf(tool).some((o) => o.paper === paper && o.level === level);
const claim = (h: Held): { tool?: string; level?: string; until?: number; order?: string } => {
  try { return JSON.parse(atob(h.pass.split('.')[0])) as { tool?: string; level?: string; until?: number; order?: string }; } catch { return {}; }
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
/**
 * What the downloads say of the payments held in this browser for a tool (UX-83.2): this borrower's own, or, only while
 * this borrower's document is unpaid, the other borrowers'. Under "Paid for A" a line on B answers nothing.
 */
export function paidSaid(tool: string, paper: string): { mine?: ReturnType<typeof paidPapers>[number]; others: ReturnType<typeof paidPapers> } {
  const held = paidPapers(tool), mine = held.find((h) => h.paper === paper);
  return { mine, others: mine ? [] : held.filter((h) => h.paper !== paper) };
}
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

/** Tells the page a payment's state changed: the gate, the note of a payment on its way, the report's pages (report/gate.ts). */
const changed = () => { try { dispatchEvent(new Event('paid')); } catch { /* no window: a test */ } };
function keep(tool: string, h: Held) {
  // One order is one payment (ANALYTICS1): its pass handed back again, after a reload or a second check, is not a second.
  const order = claim(h).order, again = held(tool).find((x) => claim(x).order === order);
  if (!again) track('paper', paperName('paid', tool));
  // A pass for a higher level stands in for a lower one of the same paper; a lower one never drops a higher.
  const ls = levelsOf(tool), rank = (x: Held) => ls.indexOf(claim(x).level ?? '');
  write(KEY(tool), [...held(tool).filter((x) => until(tool, x) && claim(x).order !== order && (x.paper !== h.paper || rank(x) > rank(h))), { ...h, ...(again?.got ? { got: true } : {}), at: again?.at ?? Date.now() }]);
  changed();
}
/**
 * Whether this is the first clean copy taken of a paid paper: the funnel's "downloaded" is counted once a payment, so a
 * second file, a revised figure or a reload is not a second sale. True too when no payment opened it (a plan, no gate).
 */
export function firstTake(pre: string, file: string, level?: string): boolean {
  const tool = toolOf(pre), paper = paperKey(nameOf(file));
  const mine = tool && held(tool).find((h) => h.paper === paper && until(tool, h) && (level === undefined || opens(tool, claim(h).level, level)));
  if (!tool || !mine) return true;
  if (mine.got) return false;
  write(KEY(tool), held(tool).map((h) => (h === mine || h.pass === mine.pass ? { ...h, got: true } : h)));
  return true;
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
 * Asks our server what became of an order left open (P1d): true once Razorpay holds its payment, and the pass is kept.
 * `closed`: the buyer shut the payment window in this tab, so an order nobody tried is dropped at once.
 */
async function ask(tool: PaidTool, o: Open, closed = false): Promise<boolean> {
  let r: { paid?: boolean; pass?: string; state?: 'waiting' | 'unpaid' | 'failed' };
  try {
    r = await post<typeof r>('/pay/status', { tool, level: o.level, order: o.order, ...(o.from ? { from: o.from } : {}) });
  } catch (e) {
    // An order our server will never open (another paper's, a level that cannot move up) is not asked about again.
    if ((e as { status?: number }).status === 400) { setOpen(tool, o.order); changed(); }
    return false;
  }
  if (r.paid && typeof r.pass === 'string' && r.pass) {
    setOpen(tool, o.order);
    keep(tool, { pass: r.pass, paper: o.paper, name: o.name });
    return true;
  }
  const seen = r.state === 'waiting' || r.state === 'failed' ? r.state : 'unpaid';
  setOpen(tool, o.order, closed && seen === 'unpaid' ? undefined : { ...o, seen });
  changed();
  return false;
}

/**
 * Payments found again in this page view, after the tab was reloaded, the line dropped or the payment window was shut
 * before the bank answered (UX-83.3b): the note by "Carry on" names them, and the downloads say the bank confirmed.
 */
const found: { tool: PaidTool; name: string; paper: string }[] = [];
export const foundHere = (pre: string) => found.filter((p) => p.tool === toolOf(pre));
const find = (tool: PaidTool, o: { name: string; paper: string }) => { if (!found.some((p) => p.tool === tool && p.paper === o.paper)) found.push({ tool, name: o.name, paper: o.paper }); changed(); };
/** Papers whose payment window was just shut in this tab, while our server is asked what became of the order (UX-83.3a). */
const closing = new Set<string>();
const closeKey = (tool: string, paper: string, level?: string) => `${tool}|${paper}|${level ?? ''}`;
/** Whether this paper's payment window was shut a moment ago and its order is being asked about: the gate says so. */
export const checkingFor = (pre: string, file: string, level?: string): boolean => {
  const tool = toolOf(pre), paper = paperKey(nameOf(file));
  return !!tool && !!paper && closing.has(closeKey(tool, paper, level));
};
let shown = 0;
/** The downloads say a payment's state themselves while they are on the screen; the note elsewhere then stays away. */
export const atDownloads = (n: 1 | -1) => { shown += n; changed(); };
export const downloadsOn = () => shown > 0;

let finding: Promise<void> | undefined;
/**
 * Finds every payment this browser is waiting on: a signed one is checked again, an open order asked about. One run at a
 * time in this tab, and across tabs where the browser has locks, so a payment is never checked by two at once.
 */
export function recover(): Promise<void> {
  const run = async () => {
    for (const tool of new Set(Object.values(TOOLS))) {
      const got = (o: { name: string; paper: string }) => find(tool, o);
      for (const o of owedOf(tool)) if (await check(tool, o).catch(() => false)) got(o);
      for (const o of opensOf(tool)) if (!here.has(o.order) && await ask(tool, o)) got(o);
    }
  };
  const locks = typeof navigator !== 'undefined' ? navigator.locks : undefined;
  return (finding ??= (locks ? locks.request('pay-recover', run) as Promise<void> : run()).catch(() => {}).finally(() => { finding = undefined; }));
}
/**
 * Whether a payment is on its way, so the page keeps looking after each pause. With `all`: whether any order is left to
 * ask about at all, a failed or a cancelled one too, which is asked only when the page opens or comes back into view.
 */
const anyWaiting = (all = false) => [...new Set(Object.values(TOOLS))].some((t) => owedOf(t).length > 0 || opensOf(t).some((o) => !here.has(o.order) && (all || (o.seen !== 'unpaid' && !quiet(o)))));

let watching = false, again: ReturnType<typeof setTimeout> | undefined, tries = 0;
/** Seconds between looks while a payment waits: quick at first, when a UPI payment usually lands, then every half minute. */
const PAUSES = [3, 5, 8, 13, 21, 30];
/**
 * Keeps looking for a payment on its way, from any page of a paid tool: now, whenever the tab comes back into view (the
 * way back from a UPI app), is shown again from the browser's memory or comes back online, and after a pause while one
 * still waits and the tab is in view. Safe to call from every part that shows a payment's state.
 */
export function watchPayments() {
  if (watching || typeof document === 'undefined') return;
  watching = true;
  const look = (fresh: boolean) => {
    clearTimeout(again);
    if (fresh) tries = 0;
    if (!anyWaiting(fresh)) return;
    void recover().then(() => {
      if (anyWaiting() && document.visibilityState === 'visible') again = setTimeout(() => look(false), PAUSES[Math.min(tries++, PAUSES.length - 1)] * 1000);
    });
  };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') look(true); });
  addEventListener('pageshow', () => look(true));
  addEventListener('online', () => look(true));
  // A payment begun in this tab that did not finish here starts the looking.
  addEventListener('paid', () => { if (!again && anyWaiting()) look(true); });
  look(true);
}

/**
 * Opens Razorpay's checkout for the paper named in `file`; resolves true once paid and checked, false when closed unpaid.
 * A payment for this paper already taken but not yet checked is checked again instead, with no new payment; so is an
 * order left for a UPI app, which is asked about first: only an order nobody tried, one that failed, or one the buyer
 * said they cancelled gives way to a new one, and each of those is asked about once more before it does.
 */
export async function buy(pre: string, file: string, level?: string): Promise<boolean> {
  const tool = toolOf(pre), name = nameOf(file), paper = paperKey(name), full = tool && priceOf(tool, level);
  if (!tool || !full || !paper) return false;
  const due = owedOf(tool).find((x) => x.paper === paper && x.level === level);
  if (due) return check(tool, due);
  for (const left of opensOf(tool).filter((x) => x.paper === paper && x.level === level && !here.has(x.order))) {
    if (await ask(tool, left)) return true;
    if (waitingFor(pre, file, level)?.holds) return false;
  }
  // A lower level of this paper paid and open: its pass goes with the order, which the Worker opens for the difference.
  const lower = lowerHeld(tool, paper, level), from = lower?.pass, price = (from && dueFor(pre, file, level)?.price) || full;
  const [Razorpay, o] = await Promise.all([loadCheckout(), post<{ order: string; amount: number; currency: string; key: string }>('/pay/order', { tool, level, ...(from ? { from } : {}) })]);
  if (o.amount !== price.total) throw new Error('The price did not match. Reload the page and try again.');
  // The order is kept before Razorpay opens: if the phone reloads this tab on the way back from a UPI app, the page still
  // knows which order to ask about (P1d). Only its id and the paper's name, here in this browser.
  const left: Open = { order: o.order, paper, name, at: Date.now(), ...(level ? { level } : {}), ...(from ? { from } : {}) };
  here.add(left.order);
  setOpen(tool, left.order, left);
  return new Promise<boolean>((done, fail) => {
    let answered = false;
    const r = new Razorpay({
      key: o.key, amount: o.amount, currency: o.currency, order_id: o.order, name: 'Arthaganit', description: price.what,
      // Shut without Razorpay's answer: the order is asked about once, since a UPI payment can land after the window
      // shuts. The gate says it is checking from the moment the window shuts (UX-83.3a); a payment found this way is
      // one the bank confirmed after the window gave up, and the downloads say so (UX-83.3b).
      modal: { ondismiss: () => {
        if (answered) return;
        const k = closeKey(tool, paper, level);
        closing.add(k); changed();
        void ask(tool, left, true).catch(() => false).then((ok) => { here.delete(left.order); closing.delete(k); if (ok) find(tool, left); else changed(); done(ok); });
      } },
      handler: (p: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
        answered = true;
        // Razorpay has the money now: its ids are kept before the check, so a check that fails never costs a second payment.
        const due: Owed = { order: p.razorpay_order_id, payment: p.razorpay_payment_id, signature: p.razorpay_signature, paper, name, ...(level ? { level } : {}), ...(from ? { from } : {}) };
        write(OWED(tool), [...owedOf(tool).filter((x) => x.payment !== due.payment), due]);
        here.delete(left.order); setOpen(tool, left.order);
        check(tool, due).then(done, (e) => { changed(); fail(e); });
      },
    });
    r.on('payment.failed', () => { /* Razorpay shows the failure and lets the borrower try again */ });
    r.open();
  });
}
