/**
 * P1d: the note of a payment on its way. In India most buyers pay from a phone by a UPI app, and the browser often
 * reloads the tab while the app holds the screen: the page comes back at the tool's start, with the answers kept behind
 * "Carry on" and no sign of the payment. This note sits by that card on every paid tool and says, in one place, what
 * became of the payment: being checked, waiting for the bank, or received, with the paper's name. It asks nothing: the
 * page looks again by itself (pay.ts, `watchPayments`). Where the downloads are on the screen their own gate says it, so
 * this stays away and nothing is said twice.
 */
import { useEffect, useState } from 'preact/hooks';
import { BUTTON } from './fields';
import { downloadsOn, foundHere, recover, waiting, watchPayments } from './pay';

/** What a payment on its way is said to be, here and in the gate at the downloads (Downloads.tsx). */
export const PAY_WAIT = {
  checking: 'Checking your payment…',
  waiting: 'Your bank has not confirmed the payment yet.',
  rest: 'This page keeps checking. No need to pay again. The downloads open once the bank confirms.',
  unchecked: 'Payment not checked yet.',
  offline: 'You seem to be offline. The payment is checked as soon as the connection is back.',
  now: 'Check now',
  busy: 'Checking…',
  done: (name: string) => `Payment received for ${name}.`,
  next: 'Download the PDF, Excel and Word at the end of your answers.',
};

export function PayReturn({ pre, class: cls = 'mt-3' }: { pre: string; class?: string }) {
  // Read from this browser's storage, so only once mounted: the server's page and the first paint agree.
  const [on, setOn] = useState(false), [, seen] = useState(0), [busy, setBusy] = useState(false), [offline, setOffline] = useState(false);
  useEffect(() => {
    setOn(true); setOffline(navigator.onLine === false); watchPayments();
    const f = () => seen((n) => n + 1), net = () => setOffline(navigator.onLine === false);
    addEventListener('paid', f); addEventListener('online', net); addEventListener('offline', net);
    return () => { removeEventListener('paid', f); removeEventListener('online', net); removeEventListener('offline', net); };
  }, []);
  if (!on || downloadsOn()) return null;
  const wait = waiting(pre).filter((w) => w.holds), found = foundHere(pre);
  if (!wait.length && !found.length) return null;
  const check = () => { if (busy) return; setBusy(true); void recover().finally(() => setBusy(false)); };
  return <div data-testid="pay-return" role="status" class={`${cls} max-w-[44rem] rounded-card border border-line bg-field px-4 py-3`}>
    {found.map((p) => <div key={p.paper} class="flex items-start gap-3">
      <span aria-hidden="true" class="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-good-tint text-xs font-semibold text-good">✓</span>
      <div class="min-w-0">
        <p data-testid="pay-return-done" class="text-base text-ink">{PAY_WAIT.done(p.name)}</p>
        <p class="mt-1 text-sm text-ink-muted">{PAY_WAIT.next}</p>
      </div>
    </div>)}
    {wait.map((w) => <div key={`${w.paper}-${w.level ?? ''}`} class={`flex flex-wrap items-center justify-between gap-x-6 gap-y-3${found.length ? ' mt-3' : ''}`}>
      <div class="flex min-w-0 items-start gap-3">
        <span aria-hidden="true" class="mt-1 size-4 shrink-0 rounded-full border-2 border-ink/20 border-t-ink motion-safe:animate-spin" />
        <div class="min-w-0">
          <p data-testid="pay-return-wait" class="text-base text-ink">{offline ? PAY_WAIT.unchecked : w.state === 'checking' ? PAY_WAIT.checking : PAY_WAIT.waiting}</p>
          <p class="mt-1 text-sm text-ink-muted">{offline ? PAY_WAIT.offline : `For ${w.name}. ${PAY_WAIT.rest}`}</p>
        </div>
      </div>
      <button type="button" data-testid="pay-return-check" class={BUTTON} disabled={busy} aria-busy={busy || undefined} onClick={check}>{busy ? PAY_WAIT.busy : PAY_WAIT.now}</button>
    </div>)}
  </div>;
}
