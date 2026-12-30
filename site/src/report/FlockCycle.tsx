/**
 * The flock's first 24 months (SEO-TODO row 13): a row a shed, each month growing, being raised, laying or cleaned, and
 * under them the money the birds bring less what they cost, month by month (chicks, feed and vaccines; labour, power and the
 * EMI are not in the bars). Broilers pay for a batch before its sale; layers pay for five months before the first egg, which
 * is why the first flock's raising sits in the project cost. Drawn from the engine's calendar (`flockTimeline` over
 * engine/poultry.ts `flockMonths`); the farm follows the working case above (poultry-store.ts). Server-drawn at the starting
 * figures, so the picture stands before any script runs.
 */
import { monthsOf } from '../../../engine/say-guides';
import { useEffect, useState } from 'preact/hooks';
import { flockTimeline, TIMELINE_MONTHS, POULTRY_FACTS, type Run } from './poultry-page';
import { flockShown, onFlock } from './poultry-store';
import { inr } from '../../../engine/util';

const MONTHS = Array.from({ length: TIMELINE_MONTHS }, (_, i) => i + 1);
const TICKS = MONTHS.filter((m) => (m - 1) % 3 === 0);
const SPAN = (from: number, to: number) => ({ gridColumn: `${from} / ${to + 1}` });
const COLS = { gridTemplateColumns: `repeat(${TIMELINE_MONTHS}, minmax(0, 1fr))` };
const rs = (n: number) => `₹${inr(Math.round(n))}`;
const LOOK: Record<Run['state'], string> = {
  grow: 'bg-marigold',
  lay: 'bg-marigold',
  rear: 'bg-ink/25',
  clean: 'bg-ink/10',
  none: 'border border-dashed border-edge/60 bg-transparent',
};
const SAID: Record<Run['state'], string> = { grow: 'a batch growing', lay: 'laying', rear: 'raising the next flock', clean: 'cleaned, hens sold', none: 'empty' };

export default function FlockCycle() {
  const [v, setV] = useState(flockShown());
  useEffect(() => { setV(flockShown()); return onFlock(setV); }, []);
  const t = flockTimeline(v), broiler = t.kind === 'broiler';
  const short = new Set(t.net.map((n, i) => (n < 0 ? i + 1 : 0)).filter(Boolean));
  const F = POULTRY_FACTS;

  return <figure class="mt-6 max-w-4xl" data-testid="flock-cycle">
    <div class="flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-muted" aria-hidden="true">
      <span class="inline-flex items-center gap-2"><span class="h-3 w-5 rounded-sm bg-marigold"></span>{broiler ? 'A batch growing' : 'Laying'}</span>
      {!broiler && <>
        <span class="inline-flex items-center gap-2"><span class="h-3 w-5 rounded-sm bg-ink/25"></span>Raising the next flock</span>
        <span class="inline-flex items-center gap-2"><span class="h-3 w-5 rounded-sm bg-ink/10"></span>Cleaned, hens sold</span>
      </>}
      <span class="inline-flex items-center gap-2"><span class="h-3 w-2 rounded-t-sm bg-good/70"></span>Net cash in</span>
      <span class="inline-flex items-center gap-2"><span class="h-3 w-2 rounded-b-sm bg-bad/70"></span>Net cash out</span>
      <span class="inline-flex items-center gap-2"><span class="h-3 w-5 rounded-sm bg-bad-tint ring-1 ring-bad/40"></span>A month with more cash out than in</span>
    </div>

    <div class="relative mt-4">
      <div class="grid text-xs font-medium text-ink" style={COLS} aria-hidden="true">
        <span style={SPAN(1, 12)} class="border-l border-line pl-1.5">Year 1</span>
        <span style={SPAN(13, 24)} class="border-l border-ink/30 pl-1.5">Year 2</span>
      </div>
      <div class="relative mt-1">
        <div class="pointer-events-none absolute inset-0 grid" style={COLS} aria-hidden="true">
          {MONTHS.map((m) => <span key={m} class={`border-l ${m === 13 ? 'border-ink/30' : 'border-line/70'} ${short.has(m) ? 'bg-bad-tint' : ''}`}></span>)}
        </div>

        <ol class="relative space-y-3 py-2">
          {t.rows.map((row) => <li key={row.name}>
            <p class="mb-1 text-sm font-medium text-ink">{row.name}</p>
            <div class="grid h-6" style={COLS} role="img" aria-label={`${row.name}: ${row.runs.map((r) => `${monthsOf(r)} ${SAID[r.state]}`).join(', ')}.`}>
              {row.runs.map((r) => <span key={r.from} style={SPAN(r.from, r.to)} class={`mx-px rounded-sm ${LOOK[r.state]} ${r.batch !== undefined && r.batch % 2 === 0 ? 'opacity-70' : ''}`}></span>)}
            </div>
          </li>)}

          <li>
            <p class="mb-1 text-sm font-medium text-ink">Net cash each month</p>
            <div class="grid h-20" style={COLS} role="img" aria-label={`Net cash each month: ${t.net.map((n, i) => `month ${i + 1}: ${n < 0 ? 'minus ' : ''}${rs(Math.abs(n))}`).join(', ')}.`}>
              {t.net.map((n, i) => <span key={i} class="relative mx-px">
                <span class="absolute inset-x-0 top-1/2 border-t border-line"></span>
                {n !== 0 && <span class={`absolute inset-x-0 ${n > 0 ? 'bottom-1/2 rounded-t-sm bg-good/70' : 'top-1/2 rounded-b-sm bg-bad/70'}`} style={{ height: `${(Math.abs(n) / t.high) * 50}%` }}></span>}
              </span>)}
            </div>
          </li>
        </ol>
      </div>
      <div class="grid border-t border-line pt-1 text-xs text-ink-muted tabular-nums" style={COLS} aria-hidden="true">
        {TICKS.map((m) => <span key={m} style={SPAN(m, Math.min(m + 2, TIMELINE_MONTHS))} class="pl-0.5">M{m}</span>)}
      </div>
    </div>

    <figcaption class="mt-4 space-y-3 text-sm">
      <p class="text-ink-muted">The bars show chicks, feed and vaccines only; labour, power and the EMI are excluded.</p>
      {broiler
        ? <p class="inline-flex rounded-xl border border-line bg-surface px-3 py-1 font-medium text-ink">{rs(t.money.out)} spent on each batch, {rs(t.money.in)} received at its sale, about six weeks after the chicks arrive</p>
        : <p class="inline-flex rounded-xl bg-bad-tint px-3 py-1 font-medium text-bad">{rs(t.outBefore)} spent in the {t.firstSale - 1} months before the first egg</p>}
    </figcaption>
  </figure>;
}
