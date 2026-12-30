/**
 * The herd's first 24 months (DAIRY2): a row a batch, each month in milk, dry or not yet bought, and under them the milk a
 * day the whole herd gives. Two pills set the batches six months apart (the case's own buying) or all bought together, to
 * show the months a herd bought at once gives no milk while the EMI is still due. Drawn from the engine's calendar
 * (`herdTimeline` over engine/businesses.ts `herdMonths`); the herd and the milk a day follow the working case above
 * (dairy-store.ts). Server-drawn at the starting figures, so the picture stands before any script runs.
 */
import { monthsOf } from '../../../engine/say-guides';
import { useEffect, useState } from 'preact/hooks';
import { herdTimeline, DAIRY_CYCLE, TIMELINE_MONTHS, type Run } from './dairy-page';
import type { HerdMode } from '../../../engine/businesses';
import { herdShown, onHerd } from './dairy-store';

const MONTHS = Array.from({ length: TIMELINE_MONTHS }, (_, i) => i + 1);
const TICKS = MONTHS.filter((m) => (m - 1) % 3 === 0);
const SPAN = (from: number, to: number) => ({ gridColumn: `${from} / ${to + 1}` });
const COLS = { gridTemplateColumns: `repeat(${TIMELINE_MONTHS}, minmax(0, 1fr))` };
const months = (n: number) => `${n} ${n === 1 ? 'month' : 'months'}`;
const LOOK: Record<Run['state'], string> = {
  milk: 'bg-marigold',
  dry: 'bg-ink/15',
  none: 'border border-dashed border-edge/60 bg-transparent',
};
const allOf = (n: number) => (n === 1 ? 'One' : n === 2 ? 'Both' : `All ${n}`);
const SAID: Record<Run['state'], string> = { milk: 'in milk', dry: 'dry', none: 'not yet bought' };

export default function HerdYear() {
  const [h, setH] = useState(herdShown());
  const [mode, setMode] = useState<HerdMode>('staggered');
  useEffect(() => { setH(herdShown()); return onHerd(setH); }, []);
  const t = herdTimeline(h.herd, h.litresDay, mode), apart = herdTimeline(h.herd, h.litresDay, 'staggered');
  const two = apart.batches.length > 1, together = mode === 'together' || !two;
  const gap = new Set(t.dryMonths);
  // Bought together, the batches calve as one: one row for the whole herd.
  const rows = t.staggered ? t.batches : [{ ...t.batches[0], animals: t.batches.reduce((a, b) => a + b.animals, 0) }];
  // The first run of months with no milk: its length is the cycle's months dry when the whole herd calves together.
  let firstGap = 0;
  while (gap.has(t.dryMonths[0] + firstGap)) firstGap++;
  const wait = two ? apart.batches[1].from - 1 : 0;
  const L = (n: number) => `${Number.isInteger(n) ? n : n.toFixed(1)} L/day`;
  const flow = t.dryMonths.length
    ? `${L(t.high)} while the herd is in milk, then 0 L/day for ${months(firstGap)}`
    : t.low === t.high ? `${L(t.high)} every month` : `${L(t.low)}, rising to ${L(t.high)} in the months both batches are in milk`;

  return <figure class="mt-6 max-w-4xl" data-testid="herd-year">
    {two && <div role="group" aria-label="Buying the herd" class="flex flex-col gap-1 rounded-2xl border border-line bg-surface p-1 sm:inline-flex sm:flex-row sm:rounded-full">
      {(['staggered', 'together'] as HerdMode[]).map((k) => <button key={k} type="button" aria-pressed={mode === k} onClick={() => setMode(k)}
        class={`min-h-11 rounded-xl px-4 text-left text-sm font-medium sm:rounded-full sm:text-center ${mode === k ? 'bg-ink text-canvas' : 'text-ink hover:bg-ink/6'}`}>
        {k === 'staggered' ? `2 batches (${DAIRY_CYCLE.stagger} months apart)` : `${allOf(h.herd)} bought together`}
      </button>)}
    </div>}

    <div class="mt-5 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-muted" aria-hidden="true">
      <span class="inline-flex items-center gap-2"><span class="h-3 w-5 rounded-sm bg-marigold"></span>In milk</span>
      <span class="inline-flex items-center gap-2"><span class="h-3 w-5 rounded-sm bg-ink/15"></span>Dry</span>
      {t.staggered && <span class="inline-flex items-center gap-2"><span class="h-3 w-5 rounded-sm border border-dashed border-edge/60"></span>Not yet bought</span>}
      {t.dryMonths.length > 0 && <span class="inline-flex items-center gap-2"><span class="h-3 w-5 rounded-sm bg-bad-tint ring-1 ring-bad/40"></span>No milk, EMI still due</span>}
    </div>

    <div class="relative mt-4">
      {/* The months: a hairline each, Year 1 and Year 2 over them, the no-milk months washed across every row. */}
      <div class="grid text-xs font-medium text-ink" style={COLS} aria-hidden="true">
        <span style={SPAN(1, 12)} class="border-l border-line pl-1.5">Year 1</span>
        <span style={SPAN(13, 24)} class="border-l border-ink/30 pl-1.5">Year 2</span>
      </div>
      <div class="relative mt-1">
        <div class="pointer-events-none absolute inset-0 grid" style={COLS} aria-hidden="true">
          {MONTHS.map((m) => <span key={m} class={`border-l ${m === 13 ? 'border-ink/30' : 'border-line/70'} ${gap.has(m) ? 'bg-bad-tint' : ''}`}></span>)}
        </div>

        <ol class="relative space-y-3 py-2">
          {rows.map((b, k) => {
            const name = t.staggered ? `Batch ${k + 1} (${b.animals} buffaloes${k === 1 ? `, bought M${b.from}` : ''})` : `${allOf(b.animals)} buffaloes`;
            return <li key={k}>
              <p class="mb-1 text-sm font-medium text-ink">{name}</p>
              <div class="grid h-6 gap-y-0" style={COLS} role="img" aria-label={`${name}: ${b.runs.map((r) => `${monthsOf(r)} ${SAID[r.state]}`).join(', ')}.`}>
                {b.runs.map((r) => <span key={r.from} style={SPAN(r.from, r.to)} class={`mx-px rounded-sm ${LOOK[r.state]}`}>
                  {r.state === 'none' && <span class="hidden h-full items-center px-1.5 text-xs text-ink-muted sm:flex">Not yet bought</span>}
                </span>)}
              </div>
            </li>;
          })}

          <li>
            <p class="mb-1 text-sm font-medium text-ink">Daily milk, whole herd</p>
            <div class="grid h-12 items-end" style={COLS} role="img" aria-label={`Daily milk, month by month: ${t.litres.map((l, i) => `month ${i + 1}: ${L(l)}`).join(', ')}.`}>
              {t.litres.map((l, i) => <span key={i} class={`mx-px rounded-t-sm ${l ? 'bg-marigold/60' : 'h-px bg-bad'}`} style={l ? { height: `${(l / t.high) * 100}%` } : undefined}></span>)}
            </div>
          </li>
        </ol>
      </div>
      <div class="grid border-t border-line pt-1 text-xs text-ink-muted tabular-nums" style={COLS} aria-hidden="true">
        {TICKS.map((m) => <span key={m} style={SPAN(m, Math.min(m + 2, TIMELINE_MONTHS))} class="pl-0.5">M{m}</span>)}
      </div>
    </div>

    <figcaption class="mt-4 space-y-3 text-sm">
      <p class="text-ink-muted">{flow}.</p>
      {together && t.dryMonths.length > 0
        ? <p class="inline-flex rounded-xl bg-bad-tint px-3 py-1 font-medium text-bad">0 L/day · {firstGap} dry {firstGap === 1 ? 'month' : 'months'} with EMI still due</p>
        : t.dryAfterBought === 0 && <p class="inline-flex rounded-xl bg-good-tint px-3 py-1 font-medium text-good">Milk sales every month after Month {wait}</p>}
    </figcaption>
  </figure>;
}
