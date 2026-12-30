/**
 * Guests a day to pay the loan (SEO-TODO row 14): on one line of guests a day, the two points a lender reads, where a
 * settled year's bills just pay the staff, rent, power and food, and where they pay the loan's instalments too; and against
 * them the guests the place serves in its first year and once settled. Under it, where ₹100 of the bills go. Every figure is
 * the engine's (`guestLine` over engine/restaurant.ts `breakEvenOf` and `splitOf`); the place follows the working case above
 * (restaurant-store.ts). Server-drawn at the starting figures, so the picture stands before any script runs. Red only where
 * the guests fall short of the instalments.
 */
import { useEffect, useState } from 'preact/hooks';
import { guestLine, RESTAURANT_FACTS } from './restaurant-page';
import { onPlace, placeShown } from './restaurant-store';
import { inr } from '../../../engine/util';

const one = (n: number) => { const r = Math.round(n * 10) / 10; return Number.isInteger(r) ? String(r) : r.toFixed(1); };
const at = (n: number, top: number) => `${Math.min(100, Math.max(0, (n / top) * 100))}%`;
/** Each part of the bill its own colour, every one in the legend. */
const LOOK: Record<string, string> = { food: 'bg-marigold', small: 'bg-marigold/45', staff: 'bg-ink/55', rent: 'bg-ink/35', power: 'bg-ink/18', loan: 'bg-link/70', left: 'bg-good/70' };

export default function GuestLine() {
  const [v, setV] = useState(placeShown());
  useEffect(() => { setV(placeShown()); return onPlace(setV); }, []);
  const g = guestLine(v), F = RESTAURANT_FACTS;
  const bars = [
    { key: 'first', label: `First year, ${F.firstYearPct}% of the guests`, n: g.first },
    { key: 'settled', label: 'From the second year', n: g.settled },
  ];
  const marks = [
    ...(g.running !== undefined ? [{ key: 'running', label: 'Covers the running costs', n: g.running, look: 'border-ink/50 border-dashed' }] : []),
    ...(g.withLoan !== undefined ? [{ key: 'loan', label: 'Covers the instalments too', n: g.withLoan, look: 'border-ink' }] : []),
  ];
  const short = (n: number) => g.withLoan !== undefined && n < g.withLoan;
  const parts = [...g.split, ...(g.left > 0 ? [{ key: 'left', label: 'Surplus after instalments', pct: g.left }] : [])];

  return <figure class="mt-6 max-w-3xl" data-testid="guest-line">
    <div class="flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-muted" aria-hidden="true">
      <span class="inline-flex items-center gap-2"><span class="h-3 w-5 rounded-sm bg-marigold"></span>Daily guests that cover the instalments</span>
      {bars.some((b) => short(b.n)) && <span class="inline-flex items-center gap-2"><span class="h-3 w-5 rounded-sm bg-bad/60"></span>More guests needed to cover the instalments</span>}
    </div>

    <div class="relative mt-4">
      <ol class="space-y-4">
        {bars.map((b) => <li key={b.key}>
          <p class="flex items-baseline justify-between gap-3 text-sm"><span class="text-ink">{b.label}</span><span class="font-semibold text-ink tabular-nums">{one(b.n)} per day</span></p>
          <div class="mt-1 h-5 rounded-sm bg-ink/6" role="img" aria-label={`${b.label}: ${one(b.n)} guests per day${g.withLoan !== undefined ? `, ${short(b.n) ? 'short of' : 'enough for'} the ${one(g.withLoan)} that cover the instalments` : ''}.`}>
            <div class={`h-full rounded-sm ${short(b.n) ? 'bg-bad/60' : 'bg-marigold'}`} style={{ width: at(b.n, g.top) }}></div>
          </div>
        </li>)}
      </ol>
      {/* The two break-even points cross both bars; each is named, with its figure, in the key under them. */}
      {marks.map((m) => <span key={m.key} class={`pointer-events-none absolute top-0 bottom-0 border-l-2 ${m.look}`} style={{ left: at(m.n, g.top) }} aria-hidden="true"></span>)}
    </div>
    <ul class="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
      {marks.map((m) => <li key={m.key} class="inline-flex items-center gap-2"><span class={`h-4 w-0 border-l-2 ${m.look}`} aria-hidden="true"></span><span class="text-ink-muted">{m.label}:</span><b class="tabular-nums text-ink">{one(m.n)} guests per day</b></li>)}
    </ul>

    <figcaption class="mt-2 max-w-prose text-sm text-ink-muted">
      Daily guests for {g.seats} seats, before tax; the loan’s instalments are {`₹${inr(Math.round(g.instalments))}`} per year.
    </figcaption>

    <div class="mt-8">
      <p class="text-base font-medium text-ink">Each ₹100 of sales, from the second year</p>
      <div class="mt-2 flex h-6 overflow-hidden rounded-sm" role="img" aria-label={`${parts.map((p) => `${p.label} ₹${one(p.pct)}`).join(', ')}${g.left <= 0 ? `; short by ₹${one(-g.left)} of each ₹100` : ''}.`}>
        {parts.map((p) => <span key={p.key} class={LOOK[p.key]} style={{ width: `${Math.max(0, p.pct)}%` }}></span>)}
      </div>
      <ul class="mt-3 grid grid-cols-2 gap-x-6 gap-y-1.5 text-sm sm:grid-cols-3" aria-hidden="true">
        {parts.map((p) => <li key={p.key} class="flex items-center gap-2"><span class={`h-3 w-3 shrink-0 rounded-sm ${LOOK[p.key]}`}></span><span class="text-ink-muted">{p.label}</span><span class="ml-auto font-medium text-ink tabular-nums">₹{one(p.pct)}</span></li>)}
      </ul>
      {g.left <= 0 && <p class="mt-2 text-sm font-medium text-bad">Of every ₹100 of sales, the costs and the loan instalments take ₹{one(100 - g.left)}, which is ₹{one(-g.left)} more than the sales bring in.</p>}
    </div>
  </figure>;
}
