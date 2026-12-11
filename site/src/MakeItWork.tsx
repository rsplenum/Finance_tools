/**
 * Make it work, one part for every tool (TWIN2, D-UX-346, D-POL-24), in its two modes. The ready ways: each a card of
 * what it changes, as "was → becomes" rows or as lines, the notes it carries, what the promoters bring and the checks it
 * passes, with one "Use this"; when its repayment was taken to whole years, the fewest that work sits beside it with its
 * own button. By hand: each lever as a slider, its move and the figure it gives (`PlanLever`). The DSCR's ways, the
 * project report's ways, mixes and sliders, and the CMA's plan all draw here. Each tool hands in its engine's figures as
 * words and the part works out none (rule 12). Test ids come from the tool (`tid`), so each keeps its own.
 */
import type { ComponentChildren } from 'preact';
import type { BoardMove, ViableLine } from './board-model';
import { useRef, useState } from 'preact/hooks';
import { Said } from './Board';
import { BUTTON, LINK_BUTTON } from './fields';

/** A line of a way: what moves, from what it was to what it becomes; `was` left out, a fact that stays. */
export interface WayRow { label: string; was?: string; now: string }
export interface Way {
  id: string; title: string;
  /** What it changes, as rows (the DSCR's), lines (the report's mixes) or one sentence (the report's ways). */
  rows?: WayRow[]; lines?: string[]; text?: string;
  notes?: string[];
  /** A question the way leaves open, said in a line (the report's plant). */
  ask?: string;
  brings?: string; passes?: string;
  /** The fewest that work, beside a way taken to whole years (D-POL-24): its line and its button's words. */
  least?: { line: string; use: string };
  /** A small picture of what the way gives, under its title (the report's plans: their DSCR by year, MEND1). */
  art?: ComponentChildren;
}
/** The parts of a card a test reads, each given its id by the tool. */
export type WayPart = 'card' | 'rows' | 'text' | 'lines' | 'ask' | 'brings' | 'passes' | 'use' | 'least' | 'use-least';

// An action, so a soft pill, never an underlined link (Rahul's repeat 4; MEND1).
const LEAST = LINK_BUTTON;

export function WayCard({ w, tid, use, onUse, onLeast, h }: {
  w: Way; tid: (part: WayPart, id: string) => string | undefined; use: string; onUse: () => void; onLeast?: () => void;
  /** The title's heading level where the page's outline wants one (the DSCR's ways sit under its h2); else a line. */
  h?: 'h3' | 'h4' | 'h5';
}) {
  const t = (p: WayPart) => tid(p, w.id), Title = h ?? 'p';
  return <li data-testid={t('card')} class="rounded-card border border-line bg-field px-4 py-3">
    <Title class="font-semibold text-ink">{w.title}</Title>
    {w.art}
    {w.rows && <dl data-testid={t('rows')} class="mt-2 space-y-1 text-sm">{w.rows.map((x) => <div key={x.label} class="flex flex-wrap justify-between gap-x-3">
      <dt class="text-ink-muted">{x.label}</dt>
      <dd class="text-right num text-ink">{x.was && <><span class="text-ink-muted line-through decoration-1">{x.was}</span><span aria-hidden="true" class="mx-1.5 text-ink-muted">→</span><span class="sr-only"> becomes </span></>}
        <span class={x.was ? 'font-semibold' : ''}>{x.now}</span></dd>
    </div>)}</dl>}
    {w.text && <p data-testid={t('text')} class="mt-1 text-sm text-ink">{w.text}</p>}
    {w.lines && <ul data-testid={t('lines')} class="mt-1 space-y-0.5 text-sm num text-ink">{w.lines.map((x) => <li key={x}>{x}</li>)}</ul>}
    {w.notes?.map((x) => <p key={x} class="mt-1 text-sm text-ink-muted">{x}</p>)}
    {w.ask && <p data-testid={t('ask')} class="mt-1 text-sm text-ink-muted">{w.ask}</p>}
    {w.brings && <p data-testid={t('brings')} class="mt-1 text-sm text-ink">{w.brings}</p>}
    {w.passes && <p data-testid={t('passes')} class="mt-1 text-sm text-good">{w.passes}</p>}
    {w.least && <p data-testid={t('least')} class="mt-2 text-sm text-ink-muted">{w.least.line}</p>}
    <div class="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
      <button type="button" data-testid={t('use')} aria-label={`${use}: ${w.title}`} class={BUTTON} onClick={onUse}>{use}</button>
      {w.least && onLeast && <button type="button" data-testid={t('use-least')} class={LEAST} onClick={onLeast}>{w.least.use}</button>}
    </div>
  </li>;
}

/** The ways as one list; `children`, a card of the tool's own at the end. */
export function Ways<W extends Way>({ ways, tid, use, onUse, onLeast, h, testid, class: c = '', children }: {
  ways: W[]; tid: (part: WayPart, id: string) => string | undefined; use: string; onUse: (w: W) => void; onLeast?: (w: W) => void;
  h?: 'h3' | 'h4' | 'h5'; testid?: string; class?: string; children?: ComponentChildren;
}) {
  return <ul data-testid={testid} class={`${c.includes('grid') ? '' : 'space-y-2 '}${c}`}>
    {ways.map((w) => <WayCard key={w.id} w={w} tid={tid} use={use} {...(h ? { h } : {})} onUse={() => onUse(w)} {...(onLeast ? { onLeast: () => onLeast(w) } : {})} />)}
    {children}
  </ul>;
}

/** One lever of the desk (UX-43c, Rahul's seven sliders, `docs/design-reference/ux43-demos/seven-sliders.html`): the
 * figure it sets above (in lakh for money), a short upright track with a square knob, the name below. The knob stands
 * as high as the figure: a lever that lowers a figure (`down`: the limit, the term loan, the fixed costs) starts at the
 * top. Its whole head and where it takes the figure are its accessible name and value. */
export interface DeskLever { id: string; head: string; short: string; m: BoardMove; value: number; set: (n: number) => void;
  /** The lever lowers the figure the knob shows. */ down?: boolean; /** One key press, in the lever's own unit. */ step?: number }

function Fader({ x, pre }: { x: DeskLever; pre: string }) {
  const { id, head, short, m, value, set, down = false, step = 1 } = x;
  const lo = m.min ?? 0, hi = m.max, live = hi > lo, rail = useRef<HTMLDivElement>(null);
  const clamp = (n: number) => Math.min(hi, Math.max(lo, n));
  // Where the knob stands, 0 at the foot of the track and 1 at its top; and back, to a whole step.
  const t = live ? (down ? (hi - value) / (hi - lo) : (value - lo) / (hi - lo)) : 1;
  const of = (k: number) => { const r = Math.min(1, Math.max(0, k)), raw = down ? hi - r * (hi - lo) : lo + r * (hi - lo); return clamp(lo + Math.round((raw - lo) / step) * step); };
  const at = (e: PointerEvent) => {
    const el = rail.current!, r = el.getBoundingClientRect(), pad = parseFloat(getComputedStyle(el).getPropertyValue('--pad')) || 0;
    set(of((r.bottom - pad - e.clientY) / (r.height - 2 * pad)));
  };
  const by = (k: number) => set(clamp(value + (down ? -k : k)));
  const page = Math.max(step, Math.round((hi - lo) / 10 / step) * step);
  const keys: Record<string, () => void> = { ArrowUp: () => by(step), ArrowRight: () => by(step), ArrowDown: () => by(-step), ArrowLeft: () => by(-step),
    PageUp: () => by(page), PageDown: () => by(-page), Home: () => set(down ? hi : lo), End: () => set(down ? lo : hi) };
  return <div role="listitem" data-testid={`${pre}-lever-${id}`} class="fader">
    <span aria-hidden="true" class="fader-val num">{m.fig?.n ?? m.move}<small>{m.fig?.unit ?? ' '}</small></span>
    <div ref={rail} id={`${pre}-slider-${id}`} class="fader-rail" role="slider" aria-orientation="vertical" aria-label={head}
      aria-valuemin={lo} aria-valuemax={hi} aria-valuenow={down ? hi + lo - value : value} aria-valuetext={`${m.move}: ${m.to}`}
      {...(live ? { tabIndex: 0 } : { 'aria-disabled': 'true' })}
      onPointerDown={live ? (e) => { rail.current!.setPointerCapture(e.pointerId); at(e); } : undefined}
      onPointerMove={live ? (e) => { if (rail.current!.hasPointerCapture(e.pointerId)) at(e); } : undefined}
      onKeyDown={live ? (e) => { const k = keys[e.key]; if (k) { e.preventDefault(); k(); } } : undefined}>
      <span class="fader-knob" style={{ bottom: `calc(var(--pad) + ${t} * (100% - 2 * var(--pad)))` }} />
    </div>
    <span aria-hidden="true" class="fader-name">{short}</span>
    <span data-testid={`${pre}-move-${id}`} class="sr-only">{m.move}</span>
    <span data-testid={`${pre}-to-${id}`} class="sr-only">{m.to}</span>
  </div>;
}

/** The desk: every lever side by side in equal columns in one framed panel, all in one phone screen (Rahul's seven
 * sliders), each group named over its own columns; one line in its head says which way is more. */
export function Desk({ groups, pre = 'rep', testid, head }: {
  groups: { id: string; name: string; levers: DeskLever[] }[]; pre?: string; testid?: string; head?: string;
}) {
  const live = groups.filter((g) => g.levers.length > 0), n = live.reduce((k, g) => k + g.levers.length, 0);
  return <div data-testid={testid} class="fader-desk" style={{ '--n': n }}>
    {head && <p class="fader-head">{head}</p>}
    {live.map((g) => <div key={g.id} role="list" aria-labelledby={`${pre}-desk-${g.id}`} data-testid={`${testid}-${g.id}`} class="fader-group">
      <p id={`${pre}-desk-${g.id}`} class="fader-group-name" style={{ gridRow: head ? 2 : 1, gridColumn: `span ${g.levers.length}` }}>{g.name}</p>
      {g.levers.map((x) => <Fader key={x.id} x={x} pre={pre} />)}
    </div>)}
  </div>;
}

/** A lever by hand (MV3): its slider, set where the plan puts it; how far it moves and the figure it gives, live; what
 * it does alone (MV2b); and, when the plan took it to whole years, the fewest that work with their own button
 * (D-POL-24). A lever that is on or off (`toggle`) is a checkbox. */
export function PlanLever({ id, head, m, value, alone, set, pre = 'rep', toggle, least }: {
  id: string; head: string; m: BoardMove; value: number; alone?: ViableLine; set: (n: number) => void; pre?: string; toggle?: boolean;
  least?: { line: string; use: string; value: number };
}) {
  return <li data-testid={`${pre}-lever-${id}`} class="rounded-card border border-line bg-field px-4 py-3">
    <div class="flex items-baseline justify-between gap-2">
      {toggle
        ? <label class="flex items-start gap-2 font-medium text-ink"><input id={`${pre}-slider-${id}`} type="checkbox" class="mt-1" checked={value > 0}
          onChange={(e) => set((e.currentTarget as HTMLInputElement).checked ? 1 : 0)} />{head}</label>
        : <label for={`${pre}-slider-${id}`} class="font-medium text-ink">{head}</label>}
      <span data-testid={`${pre}-move-${id}`} class="shrink-0 text-lg font-semibold num text-ink">{m.move}</span>
    </div>
    {!toggle && m.max > (m.min ?? 0) && <input id={`${pre}-slider-${id}`} type="range" min={m.min ?? 0} max={m.max} step={1} value={value} aria-valuetext={`${m.move}: ${m.to}`}
      onInput={(e) => set(Number((e.currentTarget as HTMLInputElement).value))} class="mt-2 h-6 w-full accent-ink" />}
    <p data-testid={`${pre}-to-${id}`} class="text-sm num text-ink">{m.to}</p>
    {least && <div class="mt-1 flex flex-wrap items-center gap-x-3">
      <p data-testid={`${pre}-least-${id}`} class="text-sm text-ink-muted">{least.line}</p>
      <button type="button" data-testid={`${pre}-use-least-${id}`} class={LEAST} onClick={() => set(least.value)}>{least.use}</button>
    </div>}
    {/* With the fewest beside the slider, the line alone drops its own copy of it (TWIN2's walk: the CMA said it twice). */}
    {alone && <Said l={least ? { ...alone, note: undefined } : alone} alone pre={pre} />}
  </li>;
}
