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

/** The phone's answer while the sliders move (UX-69.4, UX-70.1): pinned under the site's header by --pin and as wide as
 * the screen. Its "Misses" takes the reader to why (UX-71.3); the pill is a copy of the answer below, so it is hidden from
 * a screen reader and its button stays out of the tab order. */
export function CasePill({ size, view }: { size: string; view: CaseView }) {
  if (!view.lowest) return null;
  const said = view.ok ? 'Meets all 8 checks' : view.verdict.replace(/ lender checks.*/, '');
  return <div aria-hidden="true" data-pill data-under-bar class="sticky z-10 mx-[calc(50%-50vw)] -mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-line bg-surface px-5 py-3 text-ink tabular-nums lg:hidden">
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
        {!fixes ? <p class="text-ink-muted">Working out the smallest change…</p> : <>
          {fixes.loss && <p class="text-ink">{fixes.loss}.</p>}
          {fixes.rows.length > 0 && <ul class={`grid gap-2 ${fixes.loss ? 'mt-2' : ''}`}>
            {fixes.rows.map((r) => <li key={r.key} class="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-0.5 rounded-lg bg-canvas px-3 py-2">
              <span class="text-ink">{r.label}: <span class="tabular-nums">{r.from} to <b class="font-semibold">{r.to}</b></span></span>
              <button type="button" class="row-span-2 inline-flex min-h-11 items-center rounded-full border border-edge bg-field px-3 font-medium text-ink hover:bg-ink/6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                aria-label={`Set ${r.label.toLowerCase()} to ${r.to}`} onClick={() => apply(r.key, r.value)}>Use this</button>
              <span class={r.clears ? 'text-good' : 'text-ink-muted'}>{r.effect}</span>
            </li>)}
          </ul>}
          {!fixes.loss && fixes.rows.length === 0 && <p class="text-ink-muted">No single slider within its range clears every check; try two together.</p>}
        </>}
      </div>
    </section>}
  </>;
}

/** The lender's eight checks, the DSCRs first: each figure against its level, a check that falls short marked (UX-71.4:
 * net worth below nil and a cash deficit read in words, falling short). */
export function CaseChecks({ view }: { view: CaseView }) {
  return <>
    <h3 class="mt-8 text-base font-semibold text-ink">Lender checks</h3>
    <ul class="mt-3 grid gap-2 sm:grid-cols-2">
      {view.checks.map((k) => <li key={k.id} class={`grid grid-cols-[1fr_auto] items-baseline gap-x-3 rounded-xl border px-4 py-3 ${k.meets === false ? 'border-bad/40 bg-bad-tint' : 'border-line'}`}>
        <span class="font-medium text-ink">{k.label}</span>
        <span data-fig class={`font-semibold text-ink tabular-nums ${/^[\d.-]+$/.test(k.value) ? 'text-lg' : 'text-right text-sm'}`}>{k.value}</span>
        <span class="text-sm text-ink-muted">{k.bench}{k.fy && k.meets === false ? `; ${k.fy}` : ''}</span>
        <span class={`text-right text-sm font-medium ${k.meets === false ? 'text-bad' : 'text-good'}`}>{k.meets === undefined ? '' : k.meets ? 'Meets' : 'Falls short'}</span>
      </li>)}
    </ul>
  </>;
}
