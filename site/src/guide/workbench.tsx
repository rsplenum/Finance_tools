/**
 * The Compact Rule Workbench's live parts (RuleWorkbench.astro; Rahul's "Archetype 2", 19-12-2026), drawn from the dairy
 * farm's "workbench first, proof below" (site/src/report/DairyCase.tsx): the controls on the left, opened on the page's
 * worked case, and the answer on the right, a large figure with its badge, one bar and the way into the full tool. Every
 * figure comes from the island's engine call; these parts only lay figures out. Shared by every workbench island
 * (BreakEvenBench.tsx, CgtmseBench.tsx), so a fix to one is a fix to all.
 */
import { useEffect, useRef } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { keypad, HINT, LINK_BUTTON } from '../fields';

/** The two columns: the controls 22 rem at most, the answer beside them; one column on a phone, the controls first. */
export function Bench({ children }: { children: ComponentChildren }) {
  return <div class="grid items-start gap-8 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-12">{children}</div>;
}

/** The controls' panel: `data-calc` for scripts/thin.mjs, the case it opened on, and the way back to it. */
export function Controls({ who, changed, reset, children }: { who: string; changed: boolean; reset: () => void; children: ComponentChildren }) {
  return (
    <div data-calc class="rounded-xl border border-line bg-surface px-5 pt-2 pb-4">
      <p class="pt-3 text-sm text-ink-muted">{changed ? `Your figures, in place of ${who}’s.` : `The example: ${who}. Change any figure.`}</p>
      {children}
      {changed && <button type="button" data-reset class={`${LINK_BUTTON} mt-3`} onClick={reset}>Reset to example</button>}
    </div>
  );
}

/** One control's row: its name, what it is set to, and under it a hint and the control. */
function Row({ id, label, shown, hint, children }: { id: string; label: string; shown?: string; hint?: string; children: ComponentChildren }) {
  return (
    <div class="border-b border-line py-3.5 last:border-b-0">
      <div class="flex items-baseline justify-between gap-3">
        <label for={id} class="text-base font-medium text-ink">{label}</label>
        {shown !== undefined && <output for={id} class="shrink-0 font-semibold text-ink tabular-nums">{shown}</output>}
      </div>
      {hint && <p class={HINT}>{hint}</p>}
      {children}
    </div>
  );
}

/** A slider. `log`: the track moves through the range by ratio (₹10 lakh to ₹10 crore reads evenly), the value stays exact. */
export function Slider({ id, label, shown, spoken, value, min, max, step = 1, log, set, hint }: {
  id: string; label: string; shown: string; spoken: string; value: number; min: number; max: number; step?: number; log?: boolean; set: (n: number) => void; hint?: string;
}) {
  const span = Math.log(max / min), at = log ? Math.round((Math.log(Math.min(max, Math.max(min, value)) / min) / span) * 1000) : value;
  return (
    <Row id={id} label={label} shown={shown} hint={hint}>
      <input id={id} type="range" class="mt-2 h-11 w-full accent-marigold" min={log ? 0 : min} max={log ? 1000 : max} step={log ? 1 : step} value={at}
        aria-valuetext={spoken} onInput={(e) => { const p = Number(e.currentTarget.value); set(log ? min * Math.exp((p / 1000) * span) : p); }} />
    </Row>
  );
}

/** A typed figure: rupees by default, or a unit after it (%, years). Read by the island; a bad one is marked here. */
export function Typed({ id, label, value, set, unit = '₹', bad, hint }: { id: string; label: string; value: string; set: (t: string) => void; unit?: string; bad?: boolean; hint?: string }) {
  return (
    <Row id={id} label={label} hint={hint}>
      <span class={`mt-2 flex items-center rounded-control border bg-field focus-within:border-ink ${bad ? 'border-bad' : 'border-edge'}`}>
        {unit === '₹' && <span class="pl-3 text-ink-muted" aria-hidden="true">₹</span>}
        <input id={id} data-calc-in={id} inputMode={keypad(unit, 'decimal')} class="w-full min-w-0 bg-transparent px-2 py-2.5 text-ink tabular-nums outline-none" value={value}
          aria-invalid={bad || undefined} onInput={(e) => set(e.currentTarget.value)} />
        {unit !== '₹' && <span class="whitespace-nowrap pr-3 text-ink-muted" aria-hidden="true">{unit}</span>}
      </span>
    </Row>
  );
}

/** Toggles, each on or off by itself (the CGTMSE groups): a pill a choice, pressed when on. */
export function Pills({ label, items, toggle, hint }: { label: string; items: { label: string; on: boolean }[]; toggle: (k: number) => void; hint?: string }) {
  return (
    <fieldset class="border-b border-line py-3.5 last:border-b-0">
      <legend class="float-left w-full text-base font-medium text-ink">{label}</legend>
      <div class="clear-left flex flex-wrap gap-1.5 pt-2">
        {items.map((it, k) => (
          <button key={it.label} type="button" aria-pressed={it.on} onClick={() => toggle(k)}
            class={`inline-flex min-h-11 items-center rounded-full border px-3.5 py-1.5 text-left text-sm font-medium ${it.on ? 'border-ink bg-ink text-canvas' : 'border-edge bg-field text-ink hover:bg-ink/6'}`}>{it.label}</button>
        ))}
      </div>
      {hint && <p class={HINT}>{hint}</p>}
    </fieldset>
  );
}

/** The answer: its name, the figure (56 px at most, walk-and-space 7) and a badge for the verdict, tier or cap. */
export function Headline({ label, value, badge, tone }: { label: string; value: string; badge: string; tone: 'good' | 'bad' | 'plain' }) {
  const look = tone === 'good' ? 'bg-good-tint text-good' : tone === 'bad' ? 'bg-bad-tint text-bad' : 'bg-ink/6 text-ink';
  return (
    <div>
      <p class="text-sm text-ink-muted">{label}</p>
      <p data-fig class="mt-1 text-[2.75rem] leading-none font-semibold tracking-tight text-ink tabular-nums sm:text-[3.5rem]">{value}</p>
      <p class={`mt-3 inline-flex rounded-full px-3 py-1 text-sm font-medium ${look}`}>{badge}</p>
    </div>
  );
}

/** A few more of the answer's figures, in two columns under the headline. */
export function Figures({ items }: { items: [string, string][] }) {
  return (
    <dl class="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
      {items.map(([l, v]) => <div key={l}><dt class="text-sm text-ink-muted">{l}</dt><dd data-fig class="mt-0.5 text-lg font-semibold text-ink tabular-nums">{v}</dd></div>)}
    </dl>
  );
}

/** The sum behind the headline, on the active case, in equation form (UX-41). */
export function Sum({ name, terms, op, result }: { name: string; terms: string[]; op: string; result: string }) {
  return (
    <p class="mt-6 flex flex-wrap items-baseline gap-x-2 gap-y-1 rounded-card border border-line px-4 py-3 text-sm text-ink tabular-nums" role="math" aria-label={`${name} equals ${terms.join(` ${op} `)}, which is ${result}`}>
      <span class="text-ink-muted">{name} =</span>
      {terms.map((t, i) => <span key={t}>{i ? <span class="text-ink-muted" aria-hidden="true">{op} </span> : null}{t}</span>)}
      <span><span class="text-ink-muted" aria-hidden="true">= </span><strong>{result}</strong></span>
    </p>
  );
}

/** Sales on one line: the part that only pays the fixed costs, and the margin of safety beyond it; past the sales, in the
 * bad tint, what is still short of break-even. Light washes only (walk-and-space 8). */
export function SplitBar({ sales, bep, bepText, safeText, shortText }: { sales: number; bep: number; bepText: string; safeText: string; shortText: string }) {
  const end = Math.max(sales, bep), cut = (Math.min(sales, bep) / end) * 100, below = bep > sales;
  return (
    <figure class="mt-6">
      <div class="flex h-5 overflow-hidden rounded-full border border-line" aria-hidden="true">
        <div class="h-full bg-ink/10" style={{ width: `${cut}%` }} />
        <div class={`h-full border-l-2 ${below ? 'border-bad bg-bad-tint' : 'border-ink bg-good-tint'}`} style={{ width: `${100 - cut}%` }} />
      </div>
      <figcaption class="mt-2 flex flex-wrap justify-between gap-x-4 gap-y-1 text-sm tabular-nums">
        <span class="text-ink-muted">{bepText}</span>
        <span class={below ? 'font-medium text-bad' : 'font-medium text-good'}>{below ? shortText : safeText}</span>
      </figcaption>
    </figure>
  );
}

/** A ladder of slabs side by side, the one in hand washed in marigold and marked where the figure sits inside it. */
export function SlabBar({ slabs, at, label }: { slabs: { top: string; rate: string }[]; at: { slab: number; within: number }; label: string }) {
  return (
    <figure class="mt-6">
      <figcaption class="text-sm text-ink-muted">{label}</figcaption>
      <div class="mt-2 grid" style={{ gridTemplateColumns: `repeat(${slabs.length}, minmax(0, 1fr))` }} aria-hidden="true">
        {slabs.map((s, k) => (
          <div key={s.top} class="min-w-0">
            <p class={`truncate text-center text-xs tabular-nums ${k === at.slab ? 'font-semibold text-ink' : 'text-ink-muted'}`}>{s.rate}</p>
            <div class={`relative mt-1 h-5 border-y border-r border-line ${k === 0 ? 'rounded-l-full border-l' : ''} ${k === slabs.length - 1 ? 'rounded-r-full' : ''} ${k === at.slab ? 'bg-marigold/25' : ''}`}>
              {k === at.slab && <span class="absolute -top-1 -bottom-1 w-0.5 rounded bg-ink" style={{ left: `calc(${Math.min(100, Math.max(0, at.within * 100))}% - 1px)` }} />}
            </div>
            <p class="mt-1 truncate text-right text-xs text-ink-muted tabular-nums">{s.top}</p>
          </div>
        ))}
      </div>
    </figure>
  );
}

/** The way into the full tool, the page's own button. */
export function Go({ href, cta }: { href: string; cta: string }) {
  return <a href={href} data-bench-go class="mt-6 inline-flex min-h-11 items-center rounded-full bg-ink px-5 text-sm font-medium text-canvas">{cta}</a>;
}

/**
 * The table under the workbench: a tap on a row sets the workbench to that row's figures and brings it into view, and the
 * row whose key the workbench is on is marked (`data-on`, `aria-pressed`). Rows come from RuleWorkbench.astro's HTML, so
 * the table reads before any script runs. IndustryWorkbench.astro prints the same rows, and its island scrolls to `#calculator`.
 */
export function useSnap(key: string | undefined, apply: (set: Record<string, number | string>) => void, to = 'bench') {
  const fn = useRef(apply);
  fn.current = apply;
  useEffect(() => {
    const tap = (e: MouseEvent) => {
      const row = (e.target as Element | null)?.closest<HTMLElement>('[data-snap-row]');
      if (!row?.dataset.snap) return;
      fn.current(JSON.parse(row.dataset.snap));
      const top = document.getElementById(to), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      top?.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
    };
    document.addEventListener('click', tap);
    return () => document.removeEventListener('click', tap);
  }, []);
  useEffect(() => {
    document.querySelectorAll<HTMLElement>('[data-snap-row]').forEach((r) => {
      const on = r.dataset.snapRow === key;
      r.toggleAttribute('data-on', on);
      r.querySelector('button')?.setAttribute('aria-pressed', String(on));
    });
  }, [key]);
}

/**
 * The figures in the address, so a link carries them: read once after the page is drawn, then written on each change with
 * `history.replaceState` (no new history entry). The canonical stays on the clean path (Base.astro builds it from the
 * path alone). `query` is '' on the worked case, which leaves the address clean.
 */
export function useQuery(query: string, take: (q: URLSearchParams) => void) {
  const read = useRef(false);
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    read.current = true;
    if ([...q.keys()].length) take(q);
  }, []);
  useEffect(() => {
    if (!read.current) return;
    history.replaceState(history.state, '', `${location.pathname}${query ? `?${query}` : ''}${location.hash}`);
  }, [query]);
}
