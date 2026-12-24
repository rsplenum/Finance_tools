/**
 * P1d: the note of a payment on its way. In India most buyers pay from a phone by a UPI app, and the browser often
 * reloads the tab while the app holds the screen. A buyer who comes back that way lands at the downloads, the kept
 * answers restored (`usePayReturn`, UX-79.1a), where the gate says what became of the payment. This note is for
 * every other step of a paid tool: it says, in one place, whether the payment is being checked, waits for the bank,
 * failed or was received, with the document's name and one button to the downloads. The page looks again by itself
 * (pay.ts, `watchPayments`). Where the downloads are on the screen their own gate says it, so this stays away and
 * nothing is said twice.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { BUTTON, FILLED, LINK_BUTTON } from './fields';
import { downloadsOn, failed, foundHere, giveUp, recover, returning, waiting, watchPayments, type Waiting } from './pay';

/** What a payment on its way is said to be, here and in the gate at the downloads (Downloads.tsx). */
export const PAY_WAIT = {
  checking: 'Checking your payment…',
  /** On the gate's button from the moment the payment window shuts, until our server has asked Razorpay (UX-83.3a). */
  status: 'Checking payment status…',
  /** A payment found after the payment window was shut or the tab reloaded: the bank confirmed it late (UX-83.3b). */
  confirmed: 'Payment confirmed by your bank — your downloads are ready.',
  waiting: 'Your bank has not confirmed the payment yet.',
  rest: 'This page keeps checking. No need to pay again. The downloads open once the bank confirms.',
  unchecked: 'Payment not checked yet.',
  offline: 'You seem to be offline. The payment is checked as soon as the connection is back.',
  now: 'Check now',
  busy: 'Checking…',
  done: (name: string) => `Payment received for ${name}.`,
  open: 'Open downloads',
  failed: 'That payment did not go through. No payment was collected; if your bank debited you, it reverses automatically. You can try again.',
  retry: 'Try again',
  cancelled: 'I cancelled before paying',
  sure: 'Pay again only if you did not approve this payment in your UPI or bank app. A payment you approved is on its way, and a second one would be charged as well.',
  yes: 'I did not approve it',
  no: 'Keep waiting',
  back: 'Opening your downloads…',
};

/** How long a payment waits on the screen before the way out for a buyer who cancelled it shows (UX-79.3c). */
const CANCEL_AFTER_MS = 30_000;
/**
 * The way out of a payment the buyer cancelled in their UPI app (UX-79.3c), under the words of a payment that waits: a
 * quiet button after half a minute, then one question, since only the buyer knows whether they approved it. Saying
 * they did not lets them pay now (pay.ts, `giveUp`); the order is still asked about, so a payment that was approved
 * after all still opens the document. Never offered for a payment Razorpay said it took.
 */
export function Cancelled({ pre, wait, id, onLeft }: { pre: string; wait: Waiting; id: string; onLeft?: () => void }) {
  const [late, setLate] = useState(false), [asking, setAsking] = useState(false);
  useEffect(() => { const t = setTimeout(() => setLate(true), CANCEL_AFTER_MS); return () => clearTimeout(t); }, []);
  if (wait.taken || !late) return null;
  if (!asking) return <button type="button" data-testid={`${id}-cancelled`} class={`${LINK_BUTTON} mt-2`} onClick={() => setAsking(true)}>{PAY_WAIT.cancelled}</button>;
  return <div data-testid={`${id}-sure`} class="mt-2">
    <p class="text-sm text-ink">{PAY_WAIT.sure}</p>
    <div class="mt-2 flex flex-wrap gap-2">
      <button type="button" data-testid={`${id}-yes`} class={BUTTON} onClick={() => { giveUp(pre, wait.paper, wait.level); onLeft?.(); }}>{PAY_WAIT.yes}</button>
      <button type="button" data-testid={`${id}-no`} class={LINK_BUTTON} onClick={() => setAsking(false)}>{PAY_WAIT.no}</button>
    </div>
  </div>;
}

/** `onOpen` takes the reader to the tool's downloads: the last step, the gate or the files in view. */
export function PayReturn({ pre, class: cls = 'mt-3', onOpen }: { pre: string; class?: string; onOpen: () => void }) {
  // Read from this browser's storage, so only once mounted: the server's page and the first paint agree.
  const [on, setOn] = useState(false), [, seen] = useState(0), [busy, setBusy] = useState(false), [offline, setOffline] = useState(false);
  useEffect(() => {
    setOn(true); setOffline(navigator.onLine === false); watchPayments();
    const f = () => seen((n) => n + 1), net = () => setOffline(navigator.onLine === false);
    addEventListener('paid', f); addEventListener('online', net); addEventListener('offline', net);
    return () => { removeEventListener('paid', f); removeEventListener('online', net); removeEventListener('offline', net); };
  }, []);
  if (!on || downloadsOn()) return null;
  const wait = waiting(pre).filter((w) => w.holds), found = foundHere(pre), fails = failed(pre);
  if (!wait.length && !found.length && !fails.length) return null;
  const check = () => { if (busy) return; setBusy(true); void recover().finally(() => setBusy(false)); };
  const row = 'flex flex-wrap items-center justify-between gap-x-6 gap-y-3';
  return <div data-testid="pay-return" role="status" class={`${cls} max-w-[44rem] space-y-3 rounded-card border border-line bg-field px-4 py-3`}>
    {found.map((p) => <div key={p.paper} class={row}>
      <div class="flex min-w-0 items-start gap-3">
        <span aria-hidden="true" class="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-good-tint text-xs font-semibold text-good">✓</span>
        <p data-testid="pay-return-done" class="min-w-0 text-base text-ink">{PAY_WAIT.done(p.name)}</p>
      </div>
      <button type="button" data-testid="pay-return-open" class={FILLED} onClick={onOpen}>{PAY_WAIT.open}</button>
    </div>)}
    {fails.map((p) => <div key={`${p.paper}-${p.level ?? ''}`} class={row}>
      <div class="min-w-0">
        <p data-testid="pay-return-failed" class="text-base text-ink">{PAY_WAIT.failed}</p>
        <p class="mt-1 text-sm text-ink-muted">For {p.name}.</p>
      </div>
      <button type="button" data-testid="pay-return-retry" class={BUTTON} onClick={onOpen}>{PAY_WAIT.retry}</button>
    </div>)}
    {wait.map((w) => <div key={`${w.paper}-${w.level ?? ''}`} class={row}>
      <div class="flex min-w-0 items-start gap-3">
        <span aria-hidden="true" class="mt-1 size-4 shrink-0 rounded-full border-2 border-ink/20 border-t-ink motion-safe:animate-spin" />
        <div class="min-w-0">
          <p data-testid="pay-return-wait" class="text-base text-ink">{offline ? PAY_WAIT.unchecked : w.state === 'checking' ? PAY_WAIT.checking : PAY_WAIT.waiting}</p>
          <p class="mt-1 text-sm text-ink-muted">{offline ? PAY_WAIT.offline : `For ${w.name}. ${PAY_WAIT.rest}`}</p>
          <Cancelled pre={pre} wait={w} id="pay-return" onLeft={onOpen} />
        </div>
      </div>
      <button type="button" data-testid="pay-return-check" class={BUTTON} disabled={busy} aria-busy={busy || undefined} onClick={check}>{busy ? PAY_WAIT.busy : PAY_WAIT.now}</button>
    </div>)}
  </div>;
}

/**
 * Brings the tool's downloads into view once they are drawn: the gate while it stands, else the line that says the
 * document is paid for, above its files. Looked for over a few frames, since the last step draws as it opens, and set
 * again after a moment, when the charts above it have taken their height.
 */
export function toDownloads(): Promise<void> {
  return new Promise((done) => {
    const from = Date.now(), find = () => [...document.querySelectorAll<HTMLElement>('[data-pay-at]')].find((x) => x.offsetParent !== null);
    const show = () => find()?.scrollIntoView({ block: 'center', behavior: 'instant' });
    const look = () => {
      if (find()) { show(); setTimeout(() => { show(); done(); }, 250); return; }
      if (Date.now() - from > 2500) return done();
      setTimeout(look, 50);
    };
    requestAnimationFrame(() => requestAnimationFrame(look));
  });
}

/** The mark the page's first script sets on `<html>` while a buyer is coming back to a payment (PayBack.astro). */
const MARK = 'data-pay-back';
/**
 * UX-79.1a: a buyer who comes back from paying, to a tab the phone reloaded, lands at the downloads with the kept
 * answers restored, never at the first step with "Where you left off" to tap through (this sets aside "nothing fills
 * itself on opening" for that one visitor, on Rahul's word). The tool says whether answers wait on its card (`kept`),
 * puts them back (`restore`) and opens its last step (`open`); this runs them once, when the tool has read its kept
 * answers, and then lifts the cover the page's first script drew over the first step (PayBack.astro). With no payment
 * to come back to, or no kept answers, it only lifts the cover. Call it after the hooks that read the kept answers:
 * its own first effect then runs after theirs, and `kept` is true by then.
 */
export function usePayReturn(pre: string, kept: boolean, restore: () => void, open: () => void): void {
  const [read, setRead] = useState(false), done = useRef(false);
  useEffect(() => setRead(true), []);
  useLayoutEffect(() => {
    if (!read || done.current) return;
    done.current = true;
    const lift = () => document.documentElement.removeAttribute(MARK);
    if (!kept || !returning(pre)) return lift();
    restore();
    // The answers are back on the next paint: then the last step, the downloads in view, and the cover off.
    requestAnimationFrame(() => { open(); void toDownloads().then(lift); });
  }, [read]);
}
