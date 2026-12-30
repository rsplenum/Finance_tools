/**
 * The industry page's answer parts, one copy for every farm (UX-71, Rahul 21-12-2026; the contract's inheritance list in
 * engine/data/industries/types.ts): the phone's pill, the verdict with why it misses and what fixes it, and the lender
 * checks. DairyCase and PoultryCase use them, and so does every industry page after them. Nothing is worked out here: the
 * words and figures are the engine's, read by industry-view.ts (`caseView`, `fixesOf`).
 */
import { useEffect, useState } from 'preact/hooks';
import type { CaseView, Fixes } from './industry-view';

export const WHY_ID = 'case-why';
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const toWhy = () => document.getElementById(WHY_ID)?.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'start' });

/**
 * The fixes for the figures in hand, worked a moment after the last move and only while a check misses (UX-71.3): the
 * search asks the engine some thirty times, so a slider dragged across its range never waits on it. The last answer stays,
 * marked as in hand, until the new one comes.
 */
export function useFixes(key: string, need: boolean, work: () => Fixes): { fixes?: Fixes; fresh: boolean } {
  const [got, setGot] = useState<{ key: string; fixes: Fixes }>();
  useEffect(() => {
    if (!need) return;
    const t = setTimeout(() => setGot({ key, fixes: work() }), 160);
    return () => clearTimeout(t);
  }, [key, need]);
  return need && got ? { fixes: got.fixes, fresh: got.key === key } : { fresh: true };
}

/** The phone's answer while the sliders move (UX-69.4, UX-70.1): pinned 8 px under the site's header by --pin, with the
 * grey panel's own edges and corners (it cancels the panel's 20 px padding and 1 px border, so its border lies on the
 * panel's), never wider than the panel (Rahul, 21-12-2026). The canvas-coloured shadow lifted above it fills that 8 px gap
 * and the corners beside its top, so the page scrolling under it never shows there. Its "Misses" takes the reader to why
 * (UX-71.3); the pill is a copy of the answer below, so it is hidden from a screen reader and its button stays out of the
 * tab order. */
export function CasePill({ size, view }: { size: string; view: CaseView }) {
  if (!view.lowest) return null;
  const said = view.ok ? `Meets all ${view.checks.length} bank benchmarks` : view.verdict.replace(/ bank benchmarks.*/, '');
  return <div aria-hidden="true" data-pill data-under-bar class="sticky z-10 -mx-[calc(1.25rem+1px)] -mt-[calc(0.5rem+1px)] flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-xl border border-line bg-surface px-[calc(1.25rem+1px)] py-3 text-ink tabular-nums shadow-[0_-0.75rem_0_0.5rem_var(--canvas)] [--under-gap:0.5rem] lg:hidden">
    <span class="whitespace-nowrap">{size}, DSCR <b class="text-xl">{view.lowest.dscr}</b></span>
    {view.ok ? <span class="whitespace-nowrap text-sm">{said}</span>
      : <button type="button" tabIndex={-1} onClick={toWhy} class="-my-2 inline-flex min-h-11 items-center gap-1 whitespace-nowrap rounded-full px-2 text-sm font-medium text-bad underline decoration-bad/50 underline-offset-4">{said}<span aria-hidden="true">↓</span></button>}
  </div>;
}

/**
 * The verdict, and under it while a check misses, why and what fixes it (UX-71.3): each missed check in a line, its
 * figure against the level; then up to two changes, each the smallest the engine found, with what it does and a button that
 * sets it. A farm that loses money before any instalment is told so first. Hidden when every check is met.
 */
export function CaseVerdict({ view, fixes, fresh, apply }: { view: CaseView; fixes?: Fixes; fresh: boolean; apply: (key: string, value: number) => void }) {
  return <>
    <p class={`mt-4 inline-flex rounded-full px-3 py-1 text-sm font-medium ${view.ok ? 'bg-good-tint text-good' : 'bg-bad-tint text-bad'}`}>{view.verdict}</p>
    {!view.ok && <section id={WHY_ID} aria-labelledby={`${WHY_ID}-head`} class="mt-3 max-w-xl scroll-mt-[calc(var(--pin,4.25rem)+4.5rem)] rounded-xl border border-line bg-surface px-4 py-3 text-sm">
      <h3 id={`${WHY_ID}-head`} class="font-semibold text-ink">Why it misses</h3>
      <ul class="mt-1.5 grid gap-1 text-ink">
        {view.why.map((w) => <li key={w} class="grid grid-cols-[0.75rem_1fr] gap-1.5"><span aria-hidden="true" class="mt-[0.45rem] size-1.5 rounded-full bg-bad" />{w}</li>)}
      </ul>
      <h3 class="mt-4 font-semibold text-ink">What fixes it</h3>
      <div aria-busy={!fresh || !fixes} class={`mt-1.5 transition-opacity ${fresh ? '' : 'opacity-60'}`}>
        {!fixes ? <p class="text-ink-muted">Calculating the smallest change…</p> : <>
          {fixes.loss && <p class="text-ink">{fixes.loss}.</p>}
          {fixes.rows.length > 0 && <ul class={`grid gap-2 ${fixes.loss ? 'mt-2' : ''}`}>
            {fixes.rows.map((r) => <li key={r.key} class="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-0.5 rounded-lg bg-canvas px-3 py-2">
              <span class="text-ink">{r.label}: <span class="tabular-nums">{r.from} to <b class="font-semibold">{r.to}</b></span></span>
              <button type="button" class="row-span-2 inline-flex min-h-11 items-center rounded-full border border-edge bg-field px-3 font-medium text-ink hover:bg-ink/6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                aria-label={`Set ${r.label.toLowerCase()} to ${r.to}`} onClick={() => apply(r.key, r.value)}>Use this</button>
              <span class={r.clears ? 'text-good' : 'text-ink-muted'}>{r.effect}</span>
            </li>)}
          </ul>}
          {!fixes.loss && fixes.rows.length === 0 && <p class="text-ink-muted">No single slider clears every benchmark within its range; try moving two together.</p>}
        </>}
      </div>
    </section>}
  </>;
}

/** The bank's eight benchmarks, the DSCRs first (Rahul, 21-12-2026, PR #682): one count beside the heading, then a tile a
 * benchmark, two across on a phone and four on a wide column. A met benchmark carries only a small tick by its figure; only
 * one that falls short says so, in a badge (say it once: never "Meets" on every tile). Net worth below nil and a cash
 * deficit read in words (UX-71.4). A screen reader still hears each tile's verdict. */
export function CaseChecks({ view }: { view: CaseView }) {
  const read = view.checks.filter((k) => k.meets !== undefined), met = read.filter((k) => k.meets).length, all = met === read.length;
  return <section aria-labelledby="case-benchmarks" class="mt-8">
    <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
      <h3 id="case-benchmarks" class="text-base font-semibold text-ink">Bank benchmarks</h3>
      <span data-bench-count class={`inline-flex rounded-full px-2.5 py-0.5 text-sm font-medium tabular-nums ${all ? 'bg-good-tint text-good' : 'bg-bad-tint text-bad'}`}>{all ? `All ${read.length} met` : `${met} of ${read.length} met`}</span>
    </div>
    <ul class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
      {view.checks.map((k) => {
        const short = k.meets === false, figure = /^[\d.-]+$/.test(k.value);
        return <li key={k.id} data-bench={k.id} class={`flex min-w-0 flex-col rounded-xl border px-3 py-2.5 ${short ? 'border-bad/40 bg-bad-tint' : 'border-line'}`}>
          <span class="text-sm leading-snug text-ink-muted">{k.label}</span>
          <span class="mt-auto flex flex-wrap items-center gap-x-1.5 gap-y-1 pt-1.5">
            <span data-fig class={`font-semibold text-ink tabular-nums ${figure ? 'text-xl leading-tight' : 'text-sm leading-snug'}`}>{k.value}</span>
            {k.meets === true && <span aria-hidden="true" class="text-sm font-semibold text-good">✓</span>}
            {short && <span class="inline-flex items-center rounded-full bg-bad px-2 text-xs leading-5 font-semibold text-canvas"><span aria-hidden="true">✕&nbsp;</span>Short</span>}
          </span>
          <span class="text-xs text-ink-muted tabular-nums">{k.bench}{k.fy && short ? `; ${k.fy}` : ''}{k.meets === true && <span class="sr-only">, met</span>}</span>
        </li>;
      })}
    </ul>
  </section>;
}

/** The years' DSCR as one compact column chart (Rahul, 21-12-2026, PR #682, in place of a long bar a year): a column a year
 * on one scale from nil, its DSCR printed above it and its year, short, under it; a dashed line at the benchmark; a year
 * under the benchmark in the warning colour, counted once above (never colour alone). The cash and the dues behind each
 * figure open under it in a small table. Every figure is the engine's (industry-view.ts `caseView`); only a column's
 * height is worked here, its place on the scale. */
export function CaseYears({ view, testid }: { view: CaseView; testid: string }) {
  const n = (r: CaseView['years'][number]) => (r.ratio === undefined ? undefined : Number(r.ratio.replace('−', '-')));
  const top = Math.max(view.level ?? 0, ...view.years.map((r) => n(r) ?? 0)) * 1.18 || 1;
  const at = (x: number) => `${Math.min(100, Math.max(0, (x / top) * 100))}%`;
  const short = (fy: string) => fy.replace(/^\d\d(\d\d)-(\d\d)$/, '$1-$2');
  const cols = { gridTemplateColumns: `repeat(${view.years.length}, minmax(0, 1fr))` };
  return <figure data-testid={testid} class="m-0 max-w-2xl">
    <figcaption class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
      <span class="text-base font-semibold text-ink">DSCR year by year</span>
      {view.levelText && <span class="inline-flex items-center gap-2 text-sm text-ink-muted"><span aria-hidden="true" class="w-5 border-t-2 border-dashed border-marigold" />Benchmark {view.levelText}</span>}
      {view.below > 0 && <span data-testid="levels-below" class="w-full text-sm font-medium text-bad"><span aria-hidden="true">↓ </span>{view.below} {view.below === 1 ? 'year falls' : 'years fall'} short of the benchmark</span>}
    </figcaption>
    <div class="relative mt-4 h-40 border-b border-line sm:h-48">
      {/* The benchmark first, so the columns’ light wash shows it through and no figure is struck by it. */}
      {view.level !== undefined && <span aria-hidden="true" class="pointer-events-none absolute inset-x-0 border-t-2 border-dashed border-marigold" style={{ bottom: at(view.level) }} />}
      <ol class="absolute inset-0 grid items-end gap-0.5 sm:gap-2" style={cols}>
        {view.years.map((r) => <li key={r.key} data-testid={`yearbar-${r.key}`} class="flex h-full flex-col items-center justify-end">
          <span class="sr-only">{r.spoken}</span>
          <span aria-hidden="true" class={`relative mb-0.5 rounded-sm bg-canvas px-0.5 py-px text-[0.6875rem] leading-none font-semibold tabular-nums sm:text-xs ${r.below ? 'text-bad' : 'text-ink'}`}>{r.ratio ?? '–'}</span>
          <span aria-hidden="true" class={`block w-full max-w-8 rounded-t-[3px] border-t-[3px] ${r.below ? 'border-bad bg-bad/25' : 'border-ink bg-ink/20'}`} style={{ height: at(n(r) ?? 0) }} />
        </li>)}
      </ol>
    </div>
    <ol aria-hidden="true" class="grid gap-0.5 pt-1.5 text-center text-[0.625rem] tracking-tight text-ink-muted tabular-nums sm:gap-2 sm:text-xs sm:tracking-normal" style={cols}>
      {view.years.map((r) => <li key={r.key} class="whitespace-nowrap">{short(r.label)}</li>)}
    </ol>
    <details class="group mt-3">
      <summary class="inline-flex min-h-11 cursor-pointer list-none items-center gap-1.5 rounded-full px-1 text-sm font-medium text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus [&::-webkit-details-marker]:hidden">
        <span aria-hidden="true" class="inline-block transition-transform group-open:rotate-90">›</span>View yearly figures
      </summary>
      <table class="mt-1 w-full max-w-md text-sm tabular-nums">
        <thead><tr class="text-left text-ink-muted">
          <th scope="col" class="py-1.5 pr-3 font-medium">Year</th><th scope="col" class="py-1.5 pr-3 text-right font-medium">Cash available</th>
          <th scope="col" class="py-1.5 pr-3 text-right font-medium">Debt service</th><th scope="col" class="py-1.5 text-right font-medium">DSCR</th>
        </tr></thead>
        <tbody>{view.years.map((r) => <tr key={r.key} class="border-t border-line">
          <th scope="row" class="py-1.5 pr-3 text-left font-normal whitespace-nowrap text-ink">{r.label}</th>
          <td class="py-1.5 pr-3 text-right whitespace-nowrap text-ink">{r.cashText}</td>
          <td class="py-1.5 pr-3 text-right whitespace-nowrap text-ink">{r.dueText}</td>
          <td class={`py-1.5 text-right font-semibold whitespace-nowrap ${r.below ? 'text-bad' : 'text-ink'}`}>{r.ratio ?? '–'}</td>
        </tr>)}</tbody>
      </table>
    </details>
  </figure>;
}
