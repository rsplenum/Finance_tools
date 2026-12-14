/**
 * SUBS8: a plan's Buy on the Prices page (D-BIZ-39). Shown only while payments are on (`?pay=on` on a preview, or live):
 * signed in on this device, it opens Razorpay's checkout for the plan (account/plan.ts); signed out, it says a plan
 * belongs to an account and where to make one. A plan held already is said, with its end, instead of a second Buy.
 */
import { useEffect, useState } from 'preact/hooks';
import { planPriceOf, priceLine, type PlanId } from '../../engine/price';
import { buyPlan, planHeld, refreshPlan, type PlanHeld } from './account/plan';
import { flagged } from './account/local';
import { gateOn, loadCheckout } from './pay';
import { FILLED, HINT, LINK } from './fields';

const day = (ms: number) => new Date(ms).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export function PlanBuy({ plan }: { plan: PlanId }) {
  const [on, setOn] = useState(false), [inside, setInside] = useState(false), [held, setHeld] = useState<PlanHeld>();
  const [busy, setBusy] = useState(false), [err, setErr] = useState(''), [done, setDone] = useState(false);
  useEffect(() => {
    if (!gateOn()) return;
    setOn(true); setInside(flagged()); setHeld(planHeld());
    void refreshPlan().then((h) => setHeld(h));
    const f = () => setHeld(planHeld());
    addEventListener('paid', f);
    return () => removeEventListener('paid', f);
  }, []);
  const price = planPriceOf(plan);
  if (!on || !price) return null;
  if (held) return <p data-testid={`plan-held-${plan}`} class="text-sm text-ink">{done ? 'Paid: ' : ''}Your {held.what} plan runs until {day(held.until)}.</p>;
  if (!inside) return <p data-testid={`plan-signin-${plan}`} class={HINT}>A plan belongs to an account: <a class={LINK} href="/clients/">make one or sign in on Your clients</a>, then buy it here.</p>;
  const go = () => {
    if (busy) return;
    setBusy(true); setErr('');
    buyPlan(plan, loadCheckout).then((ok) => { if (ok) { setDone(true); setHeld(planHeld()); } })
      .catch((e: Error) => setErr(e.message || 'The payment could not start. Try again.')).finally(() => setBusy(false));
  };
  return <div>
    <button type="button" data-testid={`plan-buy-${plan}`} class={FILLED} disabled={busy} aria-busy={busy || undefined} onClick={go}>
      {busy ? 'Opening the payment…' : `Buy ${price.what}, ${priceLine(price)}`}</button>
    {err && <p role="alert" class="mt-2 text-sm text-bad">{err}</p>}
  </div>;
}
