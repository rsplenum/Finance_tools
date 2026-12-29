/**
 * The Compact Rule Workbench's live parts (RuleWorkbench.astro; Rahul's "Archetype 2", 19-12-2026), drawn from the dairy
 * farm's "workbench first, proof below" (site/src/report/DairyCase.tsx): the controls on the left, opened on the page's
 * worked case, and the answer on the right, a large figure with its badge, one bar and the way into the full tool. Every
 * figure comes from the island's engine call; these parts only lay figures out. Shared by every workbench island
 * (ThreeBreakEvenBench.tsx, CgtmseBench.tsx), so a fix to one is a fix to all.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import { parseAmount } from '../../../engine/parse';
import { inr } from '../../../engine/util';
import { rangeFill } from '../range';
export { rangeFill };
import type { ComponentChildren } from 'preact';
import { keypad, HINT, LINK_BUTTON } from '../fields';
import { Eq } from './Eq';
import type { Equation } from './report-guides';

/** The two columns: the controls 22 rem at most, the answer beside them; one column on a phone, the controls first. */
export function Bench({ children }: { children: ComponentChildren }) {
  return <div class="grid items-start gap-8 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-12">{children}</div>;
}

/** The controls' panel: `data-calc` for scripts/thin.mjs, the case it opened on, and the way back to it. `told`: the page's own line already says any figure can change. */
export function Controls({ who, changed, told, reset, children }: { who: string; changed: boolean; told?: boolean; reset: () => void; children: ComponentChildren }) {
  return (
    <div data-calc class="rounded-xl border border-line bg-surface px-5 pt-2 pb-4">
      <p class="pt-3 text-sm text-ink-muted">{changed ? 'Your figures, in place of the example.' : `Example: ${who}.${told ? '' : ' Change any figure.'}`}</p>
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
      <input id={id} type="range" class="mt-2 h-11 w-full accent-marigold" min={log ? 0 : min} max={log ? 1000 : max} step={log ? 1 : step} value={at} style={rangeFill(at, log ? 0 : min, log ? 1000 : max)}
        aria-valuetext={spoken} onInput={(e) => { const p = Number(e.currentTarget.value); set(log ? min * Math.exp((p / 1000) * span) : p); }} />
    </Row>
  );
}

/** An amount as its box shows it at rest, in full with Indian commas (24,00,000), however it was typed or carried in (24 L):
 * two boxes side by side never read in two ways (Rahul, 28-12-2026, UX-102.5). What cannot be read stays as typed. */
export function inFull(t: string): string {
  const n = t.trim() ? parseAmount(t) : undefined;
  return n === undefined || !Number.isFinite(n) ? t : inr(n, Number.isInteger(n) ? 0 : 2);
}
/** A typed figure: rupees by default, or a unit after it (%, years). Read by the island; a bad one is marked here. */
/** `blank`: a blank box stands for a stated rule, said in its hint, so it may open empty. */
export function Typed({ id, label, value, set, unit = '₹', bad, hint, blank }: { id: string; label: string; value: string; set: (t: string) => void; unit?: string; bad?: boolean; hint?: string; blank?: boolean }) {
  const [typing, setTyping] = useState(false);
  return (
    <Row id={id} label={label} hint={hint}>
      <span class={`mt-2 flex items-center rounded-control border bg-field focus-within:border-ink ${bad ? 'border-bad' : 'border-edge'}`}>
        {unit === '₹' && <span class="pl-3 text-ink-muted" aria-hidden="true">₹</span>}
        <input id={id} data-calc-in={id} inputMode={keypad(unit, 'decimal')} class="w-full min-w-0 bg-transparent px-2 py-2.5 text-ink tabular-nums outline-none" value={unit === '₹' && !typing ? inFull(value) : value} data-blank-rule={blank || undefined}
          aria-invalid={bad || undefined} onInput={(e) => { setTyping(true); set(e.currentTarget.value); }} onBlur={() => setTyping(false)} />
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

/** The sum behind the headline, on the active case: a ledger or a strip, the same part as a guide's cards (Eq.tsx, UX-41). */
export function Sum(e: Equation) {
  return <Eq e={e} class="mt-6 text-sm" />;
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

/** The way into the full tool, the page's own button, and beside it a way to keep or send these figures: the address
 * carries them (useQuery), so the link opens the page as it stands. */
export function Go({ href, cta }: { href: string; cta: string }) {
  const [said, setSaid] = useState('');
  const timer = useRef<number>();
  const copy = async () => {
    try { await navigator.clipboard.writeText(location.href); setSaid('Link copied'); } catch { setSaid('Copy the address from the bar above'); }
    clearTimeout(timer.current); timer.current = window.setTimeout(() => setSaid(''), 3000);
  };
  return (
    <div class="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2">
      <a href={href} data-bench-go class="inline-flex min-h-11 items-center rounded-full bg-ink px-5 text-sm font-medium text-canvas">{cta}</a>
      <button type="button" data-copy-link class={LINK_BUTTON} onClick={copy}>Copy link</button>
      <span role="status" class="text-sm text-ink-muted">{said}</span>
    </div>
  );
}

/** One of a few, as pills (PMEGP's category, the place): native radios under the pills, so the arrows move between them. */
export function Choice<T extends string>({ id, label, value, items, set, hint }: { id: string; label: string; value: T; items: [T, string][]; set: (v: T) => void; hint?: string }) {
  return (
    <fieldset class="border-b border-line py-3.5 last:border-b-0">
      <legend class="float-left w-full text-base font-medium text-ink">{label}</legend>
      <div class="clear-left flex flex-wrap gap-1.5 pt-2">
        {items.map(([v, l]) => (
          <label key={v} class="relative">
            <input type="radio" name={id} value={v} checked={v === value} onChange={() => set(v)} class="peer sr-only" />
            <span class="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-edge bg-field px-3.5 py-1.5 text-sm font-medium text-ink hover:bg-ink/6 peer-checked:border-ink peer-checked:bg-ink peer-checked:text-canvas peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink">{l}</span>
          </label>
        ))}
      </div>
      {hint && <p class={HINT}>{hint}</p>}
    </fieldset>
  );
}

/** How the cost is met, to scale: the owner's share, a grant or margin money where there is one, and the loan repaid, each a
 * light wash (walk-and-space 8), named under the bar with its figure. Widths come from the engine's figures alone. */
export function MeetBar({ label, parts }: { label: string; parts: { name: string; value: number; shown: string; tone: 'own' | 'gift' | 'loan' }[] }) {
  const total = parts.reduce((a, p) => a + Math.max(0, p.value), 0) || 1;
  const wash = { own: 'bg-ink/10', gift: 'bg-good-tint', loan: 'bg-marigold/25' } as const;
  return (
    <figure class="mt-6">
      <figcaption class="text-sm text-ink-muted">{label}</figcaption>
      <div class="mt-2 flex h-6 overflow-hidden rounded-full border border-line" aria-hidden="true">
        {parts.map((p, k) => <div key={p.name} class={`h-full ${wash[p.tone]} ${k ? 'border-l-2 border-canvas' : ''}`} style={{ width: `${(Math.max(0, p.value) / total) * 100}%` }} />)}
      </div>
      <ul class="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm tabular-nums">
        {parts.map((p) => <li key={p.name} class="flex items-center gap-2"><span class={`h-3 w-3 rounded-sm border border-line ${wash[p.tone]}`} aria-hidden="true" /><span class="text-ink-muted">{p.name}</span><span class="font-medium text-ink">{p.shown}</span></li>)}
      </ul>
    </figure>
  );
}

/** A grant worked against its cap, to scale: what is paid washed green, any part the cap cuts off washed red past the mark. */
export function CapBar({ label, worked, cap, capText, paidText, cutText }: { label: string; worked: number; cap: number; capText: string; paidText: string; cutText: string }) {
  const end = Math.max(worked, cap) || 1, paid = Math.min(worked, cap), over = worked > cap;
  return (
    <figure class="mt-6">
      <figcaption class="text-sm text-ink-muted">{label}</figcaption>
      <div class="relative mt-6" aria-hidden="true">
        {/* The label runs away from the bar's nearer end, so a long one is never cut off at the edge. */}
        <span class="absolute -top-5 whitespace-nowrap text-xs text-ink-muted tabular-nums" style={cap / end >= 0.5 ? { right: `${100 - (cap / end) * 100}%` } : { left: `${(cap / end) * 100}%` }}>{capText}</span>
        <div class="flex h-6 overflow-hidden rounded-full border border-line">
          <div class="h-full bg-good-tint" style={{ width: `${(paid / end) * 100}%` }} />
          {over && <div class="h-full border-l-2 border-ink bg-bad-tint" style={{ width: `${((worked - cap) / end) * 100}%` }} />}
        </div>
        {!over && <span class="absolute -top-1 -bottom-1 w-0.5 rounded bg-ink" style={{ left: `calc(${(cap / end) * 100}% - 1px)` }} />}
      </div>
      <p class="mt-2 flex flex-wrap justify-between gap-x-4 gap-y-1 text-sm tabular-nums">
        <span class="font-medium text-good">{paidText}</span>
        {over && <span class="font-medium text-bad">{cutText}</span>}
      </p>
    </figure>
  );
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
