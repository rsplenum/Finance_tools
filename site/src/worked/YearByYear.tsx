/**
 * The year by year, one part (TWIN3, docs/TWINS.md, ranked 1st): the DSCR, the project report and the CMA show each
 * year's cash against what falls due the same way. Moved whole from the DSCR's statement table (dscr/Calculator.tsx),
 * which Rahul shaped over his sixth to eighth reviews and DSCR7:
 * - a wheel of year tiles, each carrying its DSCR, that snaps one to the middle; the tile in the middle is the year shown
 *   below, with a short buzz as each lands (3 ms) where the phone can; a tap or the arrow keys bring a year there too;
 * - under it the year's card: the sum drawn as a bridge, the profit a column and each bite off it or piece added back a
 *   step from where the last ended, the cash available (A) from nought and the debt service (B) stacked from its parts,
 *   the DSCR large on top and the lines of the sum as a receipt below; a swipe on the card turns the wheel;
 * - as the wheel turns, each column grows or shrinks from where it stood in the year left behind (within one sheet) and
 *   each figure rolls in from the side the swipe came from (global.css, "Year card").
 * Only the engine's figures are shown, never one between; the columns' places alone are worked out here (rule 12).
 */
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { HINT } from '../fields';
import { useSwipe } from './swipe';

/** The part's words, in one place for every tool (WORDS1). */
export const Y = {
  sum: 'In rupees. Each total adds up the lines above it; the DSCR is cash available (A) divided by debt service (B).',
  sideBySide: 'Every year side by side',
  showSum: 'Show the sum for',
  cardCash: 'Cash', cardDue: 'Debt service', cardCashCol: 'Cash (A)', cardDueCol: 'Debt service (B)', cardBack: 'Added back',
  allYears: 'All the years together', allYearsShort: 'All years',
  swipe: 'Swipe for the years', pick: 'Pick a year, or use the arrow keys',
};
const MUTED = 'text-ink-muted';

/** A line of a year's sum: `id` marks cash available (A) and debt service (B); a `ratio` line is the DSCR. */
export interface SumLine { label: string; kind?: 'head' | 'total' | 'ratio' | 'memo'; id?: string }
/** One year of the strip: its tile, the line above its card, and its sum read through `at` (words) and `n` (rupees). */
export interface YearItem<L extends SumLine = SumLine> {
  key: string;
  tile: { r: string; name?: string; kind?: string; sub?: string };
  head?: string;
  lines: L[];
  at: (l: L) => string;
  n: (l: L) => number | undefined;
  /** Years of one sheet: a bar grows from where it stood only within one (from a past year to a projected one it is drawn afresh). */
  group?: string;
  /** `data-kind` on the card, and anything under it (the DSCR's pro forma). */
  kind?: string;
  after?: ComponentChildren;
}

/**
 * The strip: its heading and the line under it, the wheel, the card of the year shown, then `children` (the years side
 * by side, a note). It opens on `start`, else the first year. `pre` keeps each tool's test ids its own; `space` is the gap
 * above it (the report sets its tables closer).
 */
export function YearByYear<L extends SumLine>({ pre = '', title, sub, items, start, space = 'mt-8', children }: {
  pre?: string; title: string; sub?: ComponentChildren; items: YearItem<L>[]; start?: string; space?: string; children?: ComponentChildren;
}) {
  const keys = items.map((x) => x.key);
  const [at, setAt] = useState<string | undefined>(undefined);
  const shown = at && keys.includes(at) ? at : start && keys.includes(start) ? start : keys[0];
  // The year swiped from (DSCR7, point 6): each bar on the card grows or shrinks from its width that year, the figures
  // roll in the way the swipe went.
  const moved = useRef({ now: shown, was: shown });
  if (moved.current.now !== shown) moved.current = { now: shown, was: moved.current.now };
  const was = items.find((x) => x.key === moved.current.was), dir = keys.indexOf(shown) < keys.indexOf(moved.current.was) ? 'back' : 'on';
  const swipe = useSwipe((by) => { const i = keys.indexOf(shown) + by; if (i >= 0 && i < keys.length) setAt(keys[i]); });
  if (!items.length) return null;
  // A sheet lying flat: only the answer's casts the shadow (UX8, D-UX-106).
  return <div data-testid={`${pre}year-by-year`} class={`paper ${space} rounded-card p-4 sm:p-6`}>
    <h3 class="font-semibold text-ink">{title}</h3>
    {sub && <p class={`mt-1 ${HINT}`}>{sub}</p>}
    <div class="mt-3">
      {keys.length > 1 && <YearWheel pre={pre} items={items} shown={shown} pick={setAt} />}
      <div {...swipe}>
        {items.map((x) => <div key={x.key} data-testid={`${pre}card-${x.key}`} data-kind={x.kind} data-card data-dir={dir} hidden={shown !== x.key} class="mt-3">
          {x.head && <p class={`mb-1 text-sm ${MUTED}`}>{x.head}</p>}
          <YearCard lines={x.lines} at={x.at} n={x.n} was={(l) => (was && was.group === x.group ? was.n(l) : undefined)} />
          {x.after}
        </div>)}
      </div>
    </div>
    {children}
  </div>;
}

/**
 * The years side by side, as a project report sets them out: on a wide screen only, closed, for the reader who wants the
 * whole grid; the cards above are the same on every screen (Rahul's eighth review, point 1). One fold for every tool:
 * its arrow turns with its own fold only (a named group), never with a fold it sits in, such as the DSCR's working.
 */
export function SideBySide({ testid, label, children }: { testid?: string; label?: string; children: ComponentChildren }) {
  return <details data-testid={testid} class="group/side mt-4 max-sm:hidden">
    <summary class="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm font-medium text-ink [&::-webkit-details-marker]:hidden">
      <span aria-hidden="true" class="text-ink-muted transition-transform group-open/side:rotate-90">›</span>{Y.sideBySide}
    </summary>
    {label ? <div class="mt-2 overflow-x-auto" tabIndex={0} role="region" aria-label={label}>{children}</div> : children}
  </details>;
}

/**
 * The years on a phone as a wheel (Rahul, 21-11-2026, point 6: "scroll with haptics for the year and the details
 * below change"): a strip of year tiles that snaps one to the middle; the tile in the middle is the year shown below,
 * with a short buzz as each one lands where the phone can (3 ms: a notch lighter than the 4 it was, Rahul's sixth review,
 * point 5). Each tile carries its DSCR, so the strip reads at a glance. A tap, or the arrow keys, brings a year to the
 * middle too.
 */
function YearWheel<L extends SumLine>({ pre, items, shown, pick }: { pre: string; items: YearItem<L>[]; shown: string; pick: (k: string) => void }) {
  const keys = items.map((x) => x.key);
  const strip = useRef<HTMLDivElement>(null), now = useRef(shown), aim = useRef<string | undefined>(undefined), until = useRef(0), centred = useRef(shown);
  now.current = shown;
  const centre = (k: string, smooth: boolean) => {
    const el = strip.current, tile = el?.querySelector<HTMLElement>(`[data-key="${k}"]`);
    if (!el || !tile) return;
    const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({ left: tile.offsetLeft + tile.offsetWidth / 2 - el.clientWidth / 2, behavior: smooth && !still ? 'smooth' : 'auto' });
  };
  useEffect(() => {
    centre(shown, false);
    // Inside a closed fold the strip has no width, so the first centring misses and the pointer sits on the first year
    // while the card shows another (seen on the CMA): centre again whenever the strip's width changes.
    const el = strip.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    let w = el.clientWidth;
    const o = new ResizeObserver(() => { if (el.clientWidth && el.clientWidth !== w) { w = el.clientWidth; aim.current = now.current; until.current = Date.now() + 300; centre(now.current, false); } });
    o.observe(el);
    return () => o.disconnect();
  }, []);
  // A year picked from the card (a swipe on it, DSCR7 point 4) brings its tile to the middle, so the two stay in step.
  useEffect(() => {
    if (centred.current === shown) return;
    centred.current = shown; aim.current = shown; until.current = Date.now() + 900;
    centre(shown, true);
  }, [shown]);
  useEffect(() => {
    const el = strip.current;
    if (!el) return;
    let frame = 0;
    const land = () => {
      frame = 0;
      const mid = el.scrollLeft + el.clientWidth / 2;
      let best = now.current, gap = Infinity;
      el.querySelectorAll<HTMLElement>('[data-key]').forEach((t) => {
        const d = Math.abs(t.offsetLeft + t.offsetWidth / 2 - mid);
        if (d < gap) { gap = d; best = t.dataset.key ?? best; }
      });
      if (aim.current) { if (best !== aim.current && Date.now() < until.current) return; aim.current = undefined; }
      if (best !== now.current) { now.current = best; centred.current = best; pick(best); try { navigator.vibrate?.(3); } catch { /* no buzz here */ } }
    };
    const on = () => { if (!frame) frame = requestAnimationFrame(land); };
    el.addEventListener('scroll', on, { passive: true });
    return () => { el.removeEventListener('scroll', on); if (frame) cancelAnimationFrame(frame); };
  }, []);
  const go = (k: string) => {
    aim.current = k; centred.current = k;
    until.current = Date.now() + 900;
    pick(k);
    centre(k, true);
  };
  // The strip is one stop for Tab, the year shown, and the arrow keys move within it, the focus with them: with every tile
  // a stop, tabbing through scrolled the strip and the scroll picked the year in the middle, not the one with the focus.
  const step = (by: number) => {
    const i = keys.indexOf(shown) + by;
    if (i < 0 || i >= keys.length) return;
    go(keys[i]);
    strip.current?.querySelector<HTMLElement>(`[data-key="${keys[i]}"]`)?.focus({ preventScroll: true });
  };
  return <div class="relative">
    <span aria-hidden="true" class="absolute top-0 left-1/2 z-10 -translate-x-1/2 border-x-[6px] border-t-[7px] border-x-transparent border-t-ink" />
    <div ref={strip} role="group" aria-label={Y.showSum} data-testid={`${pre}year-wheel`}
      onKeyDown={(e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); step(e.key === 'ArrowRight' ? 1 : -1); } }}
      class="flex snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain px-[calc(50%-3.25rem)] pt-3 pb-1 [scrollbar-width:none] [mask-image:linear-gradient(to_right,transparent,#000_22%,#000_78%,transparent)] [&::-webkit-scrollbar]:hidden">
      {items.map(({ key: k, tile: t }, i) => {
        const on = shown === k, lead = i === 0 || items[i - 1].tile.kind !== t.kind;
        return <button key={k} type="button" data-key={k} data-testid={`${pre}year-${k}`} data-kind={t.kind} aria-pressed={on} tabIndex={on ? 0 : -1} onClick={() => go(k)}
          class={`flex w-26 shrink-0 snap-center flex-col items-center rounded-card px-2 py-2 transition-[background-color,color] ${on ? 'bg-ink text-canvas' : 'bg-ink/6 text-ink'}`}>
          <span class={`text-xs tabular-nums ${on ? 'font-semibold' : ''}`}>{t.name ?? k}</span>
          <span class={`figure mt-0.5 text-xl leading-none tabular-nums ${on ? '' : 'text-ink-muted'}`}>{t.r || '·'}</span>
          {t.kind && <span class={lead ? `mt-1 text-[0.6875rem] leading-tight ${on ? '' : 'text-ink-muted'}` : 'sr-only'}>{t.kind}</span>}
          {t.sub && <span class={`text-[0.6875rem] leading-tight tabular-nums ${on ? '' : 'text-ink-muted'}`}>{t.sub}</span>}
        </button>;
      })}
    </div>
    <p aria-hidden="true" class={`mt-1 text-center text-xs ${MUTED}`}><span class="pointer-fine:hidden">{Y.swipe}</span><span class="hidden pointer-fine:inline">{Y.pick}</span></p>
  </div>;
}

/** True on a screen 1024 px and wider, kept up to date as the window changes. */
function useWide(): boolean {
  const q = '(min-width: 1024px)';
  const [wide, setWide] = useState(() => typeof matchMedia === 'function' && matchMedia(q).matches);
  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const m = matchMedia(q), on = () => setWide(m.matches);
    on(); m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return wide;
}

/**
 * One year of the sum, drawn as a bridge (Rahul's sixth review, 22-11-2026, point 5, card a): the profit as a column,
 * each bite off it and each piece added back as a step down or up from where the last one ended, the cash available (A)
 * a column from nought, and beside it the debt service (B) stacked from its parts; the DSCR large on top, and under the
 * bridge the lines of the sum as a receipt. A wide screen sets a taller bridge beside its lines (the eighth review,
 * point 1). Section heads are left out: the subtotals close each part.
 */
function YearCard<L extends SumLine>({ lines: all, at, n, was }: { lines: L[]; at: (l: L) => string; n: (l: L) => number | undefined; was: (l: L) => number | undefined }) {
  const lines = all.filter((l) => l.kind !== 'head');
  const ai = lines.findIndex((l) => l.id === 'available'), bi = lines.findIndex((l) => l.id === 'service');
  const A = lines[ai], B = lines[bi], ratio = lines.find((l) => l.kind === 'ratio');
  const before = ai > 0 ? lines.slice(0, ai).filter((l) => !l.kind) : [], dues = bi > ai ? lines.slice(ai + 1, bi).filter((l) => !l.kind) : [];
  // Like steps share a column, so a long statement still reads on a phone: every interest one bite, depreciation and
  // the other non-cash charges one, and what is added back after the tax one column (named for its line when it is one kind).
  const sign = (l: L) => (/^Less: /.test(l.label) ? '− ' : /^Add: /.test(l.label) ? '+ ' : '');
  const name = (l: L) => {
    const w = l.label.replace(/^(Less|Add): /, '').replace(/\s*\(.*\)$/, '');
    return /^profit before interest/i.test(w) ? 'Profit' : /interest/i.test(w) ? 'Interest' : /^tax/i.test(w) ? 'Tax'
      : /non-cash|depreciation|written off/i.test(w) ? 'Non-cash' : /new asset/i.test(w) ? 'New asset' : w.charAt(0).toUpperCase() + w.slice(1);
  };
  const groups: { label: string; lines: L[]; cut: boolean; back: boolean }[] = [];
  let cutSeen = false;
  for (const l of before) {
    const label = sign(l) + name(l), cut = sign(l) === '− ', back = cutSeen && sign(l) === '+ ', last = groups[groups.length - 1];
    cutSeen ||= cut;
    if (last && last.label === label) last.lines.push(l);
    else if (last && back && last.back) { last.lines.push(l); last.label = `+ ${Y.cardBack}`; }
    else groups.push({ label, lines: [l], cut, back });
  }
  // Each column as the rupees it runs between: a plain line from nought, a "Less" down from where the last one ended,
  // an "Add" up from it; a loss takes a column below the line. The dues stack from nought.
  const cols = (f: (l: L) => number | undefined) => {
    let run = 0;
    const steps = groups.map((g) => {
      const x = g.lines.reduce((a, l) => a + (f(l) ?? 0), 0), from = sign(g.lines[0]) ? run : 0;
      run = g.cut ? from - x : from + x;
      return { from, to: run, cut: g.cut };
    });
    let d = 0;
    const parts = dues.map((l) => { const from = d; d += f(l) ?? 0; return { from, to: d }; });
    const ends = [0, ...steps.flatMap((x) => [x.from, x.to]), A ? f(A) ?? 0 : 0, ...parts.map((x) => x.to)];
    return { steps, a: A ? f(A) ?? 0 : 0, parts, lo: Math.min(...ends), hi: Math.max(...ends, 1) };
  };
  const now = cols(n), then = cols((l) => was(l) ?? n(l));
  const H = useWide() ? 240 : 150;
  const place = (from: number, to: number, c: { lo: number; hi: number }) => {
    const y = (v: number) => ((v - c.lo) / (c.hi - c.lo)) * H;
    return { b: `${y(Math.min(from, to))}px`, h: `${Math.abs(y(to) - y(from))}px` };
  };
  const bar = (key: string | number, x: { from: number; to: number }, x0: { from: number; to: number } | undefined, cls: string, i: number) => {
    const p = place(x.from, x.to, now), p0 = x0 ? place(x0.from, x0.to, then) : p;
    return <span key={key} data-vmorph class={`absolute inset-x-[3px] min-h-px ${cls}`} style={{ '--h': p.h, '--h0': p0.h, '--b': p.b, '--b0': p0.b, height: p.h, bottom: p.b, '--i': i }} />;
  };
  const col = (key: string, label: string, body: ComponentChildren, whole = false) => <div key={key} class="flex min-w-min flex-1 flex-col items-center">
    <div class="relative w-full" style={{ height: `${H}px` }}>{body}</div>
    <span class={`mt-1.5 w-full text-center text-[0.68rem] leading-tight break-words ${whole ? 'text-ink' : 'line-clamp-3 text-ink-muted'}`}>{label}</span>
  </div>;
  const roll = (t: string, i: number) => <span class="inline-flex overflow-hidden align-bottom"><span data-roll style={{ '--i': i }}>{t}</span></span>;
  const zero = `${((0 - now.lo) / (now.hi - now.lo)) * H}px`;
  const amounts = lines.filter((l) => l.kind !== 'ratio');
  return <div data-aura class="rounded-card border border-line bg-surface px-3 pt-3 pb-2 lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-x-10 lg:px-6 lg:pt-5 lg:pb-4">
    <div>
    <div class="flex items-end justify-between gap-3 px-1">
      {A && B && <p class={`text-sm leading-snug ${MUTED}`}>{Y.cardCash} <span class="text-ink tabular-nums">{roll(at(A), 1)}</span><br />{Y.cardDue} <span class="text-ink tabular-nums">{roll(at(B), 2)}</span></p>}
      {ratio && <div class="ml-auto text-right">
        <span class={`block text-xs ${MUTED}`}>DSCR</span>
        <span data-line="dscr" class="figure block text-[2.5rem] leading-none text-ink">{roll(at(ratio), 0)}</span>
      </div>}
    </div>
    {A && B && <div aria-hidden="true" class="relative mt-4 flex items-start gap-0.5 px-0.5">
      <span class="absolute inset-x-0 h-px bg-ink/25" style={{ top: `calc(${H}px - ${zero})` }} />
      {now.steps.map((x, i) => col(`s${i}`, groups[i].label, bar(i, x, then.steps[i],
        `rounded-[3px] ${x.cut ? 'bg-[repeating-linear-gradient(135deg,var(--ink)_0_1.5px,transparent_1.5px_4px)] opacity-55' : i === 0 ? 'bg-ink/45' : 'bg-ink/30'}`, i)))}
      {col('A', Y.cardCashCol, bar('A', { from: 0, to: now.a }, { from: 0, to: then.a }, 'rounded-[3px] bg-ink', now.steps.length), true)}
      {col('B', Y.cardDueCol, now.parts.map((x, i) => bar(i, x, then.parts[i],
        `${i === 0 ? 'rounded-b-[3px] bg-marigold/60' : 'bg-marigold'} ${i === now.parts.length - 1 ? 'rounded-t-[3px]' : ''}`, now.steps.length + 1 + i)), true)}
    </div>}
    </div>
    <dl class="mt-3 text-sm lg:mt-0 lg:self-end">
      {amounts.map((l, j) => <div key={j} class={`flex items-baseline justify-between gap-3 py-1 ${l.kind === 'memo' ? `pl-3 text-xs ${MUTED}` : l.kind ? 'border-t border-ink/15 font-semibold text-ink' : MUTED}`}>
        <dt class="min-w-0">{l.label}</dt>
        <dd data-line={l.id} class="whitespace-nowrap text-ink tabular-nums">{roll(at(l), j + 3)}</dd>
      </div>)}
    </dl>
  </div>;
}
