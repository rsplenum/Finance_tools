/**
 * Occupancy month by month (SEO-TODO row 15): the hotel's twelve months, April first as the financial year runs, each bar
 * the share of rooms sold that month, against two lines a lender reads: the occupancy where a month's rooms pay its share of
 * the running costs, and where they pay the month's instalment too (the break-even). A bar under that line is a lean month
 * that draws on cash kept aside; the readout says how much cash the lean run needs, or what the leanest month still leaves.
 * The first year sells a share of the settled nights, so it opens there, where the lean months bite; a switch shows a
 * settled year. Every figure is the engine's (`seasonOf` over engine/hotel.ts `monthsOf`, `breakEvenOf`, `leanBufferOf`);
 * the hotel follows the working case above (hotel-store.ts). Server-drawn at the starting figures, so it stands before any
 * script runs.
 */
import { useEffect, useState } from 'preact/hooks';
import { HOTEL_FACTS, pctWords, seasonOf } from './hotel-page';
import { onHotel, hotelShown } from './hotel-store';
import { rs } from './industry-view';

const at = (n: number, top: number) => `${Math.min(100, Math.max(0, (n / top) * 100))}%`;
const FULL = { Jan: 'January', Feb: 'February', Mar: 'March', Apr: 'April', May: 'May', Jun: 'June', Jul: 'July', Aug: 'August', Sep: 'September', Oct: 'October', Nov: 'November', Dec: 'December' } as Record<string, string>;

export default function SeasonChart() {
  const [v, setV] = useState(hotelShown());
  const [first, setFirst] = useState(true);
  useEffect(() => { setV(hotelShown()); return onHotel(setV); }, []);
  const s = seasonOf(v, first), top = s.top;
  const below = (n: number) => s.withLoan !== undefined && n < s.withLoan;
  const pill = (on: boolean) => `relative inline-flex min-h-11 cursor-pointer items-center rounded-full border px-3 text-sm font-medium has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus ${on ? 'border-ink bg-ink text-canvas' : 'border-edge bg-field text-ink hover:bg-ink/6'}`;
  const year = first ? `in the first year, at ${HOTEL_FACTS.firstYearPct}% of a full year’s rooms` : 'from the second year';

  return <figure class="mt-6 max-w-3xl" data-testid="season-chart">
    <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <div class="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Year shown">
        {[true, false].map((f) => <label key={String(f)} class={pill(first === f)}>
          <input type="radio" name="season-year" value={f ? 'first' : 'settled'} class="sr-only" checked={first === f} onChange={() => setFirst(f)} />
          {f ? 'First year' : 'From the second year'}
        </label>)}
      </div>
      <div class="flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-muted" aria-hidden="true">
        <span class="inline-flex items-center gap-2"><span class="h-3 w-4 rounded-sm bg-marigold"></span>Covers the EMI</span>
        <span class="inline-flex items-center gap-2"><span class="h-3 w-4 rounded-sm bg-bad/55"></span>Short of the EMI</span>
      </div>
    </div>

    {/* The chart: a bar a month on a 0 to 100% scale, the two lines across all twelve. The bars are drawn for the eye;
        the list under each says the month, its occupancy and its cash for a screen reader. */}
    <div class="relative mt-5 h-56 border-b border-line sm:h-64">
      <div class="pointer-events-none absolute inset-x-0 border-t border-line" style={{ bottom: '50%' }} aria-hidden="true"></div>
      <span class="pointer-events-none absolute -top-0.5 right-0 text-xs text-ink-muted tabular-nums" aria-hidden="true">100%</span>
      <span class="pointer-events-none absolute right-0 text-xs text-ink-muted tabular-nums" style={{ bottom: 'calc(50% + 2px)' }} aria-hidden="true">50%</span>
      <ol class="absolute inset-0 grid grid-cols-12 items-end gap-1 pr-9 sm:gap-2">
        {s.months.map((m) => <li key={m.month} class="relative flex h-full flex-col justify-end">
          <span class="sr-only">{FULL[m.month]}: {pctWords(m.occupancyPct)} of rooms sold, {m.cash < 0 ? `${rs(-m.cash)} short` : `${rs(m.cash)} left`} after the costs and the EMI.</span>
          <span class="mb-1 text-center text-[0.6875rem] leading-none font-medium text-ink tabular-nums sm:text-xs" aria-hidden="true">{Math.round(m.occupancyPct)}</span>
          <span class={`block w-full rounded-t-sm ${below(m.occupancyPct) ? 'bg-bad/55' : 'bg-marigold'}`} style={{ height: at(m.occupancyPct, top) }} aria-hidden="true"></span>
        </li>)}
      </ol>
      {s.running !== undefined && <span class="pointer-events-none absolute left-0 right-9 border-t-2 border-dashed border-ink/45" style={{ bottom: at(s.running, top) }} aria-hidden="true"></span>}
      {s.withLoan !== undefined && <span class="pointer-events-none absolute left-0 right-9 border-t-2 border-ink" style={{ bottom: at(s.withLoan, top) }} aria-hidden="true"></span>}
    </div>
    <ol class="grid grid-cols-12 gap-1 pr-9 pt-1.5 text-center text-[0.6875rem] text-ink-muted sm:gap-2 sm:text-xs" aria-hidden="true">
      {s.months.map((m) => <li key={m.month}>{m.month}</li>)}
    </ol>

    <ul class="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm">
      {s.withLoan !== undefined && <li class="inline-flex items-center gap-2"><span class="w-5 border-t-2 border-ink" aria-hidden="true"></span><span class="text-ink-muted">Break-even, covers the costs and the EMI:</span><b class="tabular-nums text-ink">{pctWords(s.withLoan)}</b></li>}
      {s.running !== undefined && <li class="inline-flex items-center gap-2"><span class="w-5 border-t-2 border-dashed border-ink/45" aria-hidden="true"></span><span class="text-ink-muted">Covers the running costs alone:</span><b class="tabular-nums text-ink">{pctWords(s.running)}</b></li>}
    </ul>

    <dl data-season-readout class="mt-6 grid max-w-2xl gap-x-8 gap-y-4 sm:grid-cols-3">
      <div><dt class="text-sm text-ink-muted">Peak month</dt><dd class="m-0 mt-0.5 font-semibold text-ink tabular-nums">{FULL[s.peak.month]}, {pctWords(s.peak.occupancyPct)}</dd></div>
      <div><dt class="text-sm text-ink-muted">Leanest month</dt><dd class="m-0 mt-0.5 font-semibold text-ink tabular-nums">{FULL[s.lean.month]}, {pctWords(s.lean.occupancyPct)}</dd></div>
      <div>
        <dt class="text-sm text-ink-muted">Cash reserve for the lean months</dt>
        <dd class={`m-0 mt-0.5 font-semibold tabular-nums ${s.need > 0 ? 'text-bad' : 'text-ink'}`}>{s.need > 0 ? rs(s.need) : 'None'}</dd>
      </div>
    </dl>
    <p class="mt-2 max-w-prose text-sm text-ink-muted">
      {s.need > 0
        ? `${s.short} ${s.short === 1 ? 'month falls' : 'months fall'} below the break-even line, ${s.from === s.to ? FULL[s.from!] : `${FULL[s.from!]} to ${FULL[s.to!]}`}. Together they fall ${rs(s.need)} short of the costs and the EMI, so the hotel must set aside that much cash from its busy months.`
        : `No month falls short. The leanest, ${FULL[s.lean.month]}, still leaves ${rs(s.lean.cash)} after the costs and the EMI.`}
    </p>

    <figcaption class="mt-2 max-w-prose text-sm text-ink-muted">
      {s.rooms} rooms, {s.kind === 'owned' ? 'owned building' : 'leased building'}, {year}; before tax. Each month’s occupancy is the annual average multiplied by its seasonal factor.
    </figcaption>
  </figure>;
}
