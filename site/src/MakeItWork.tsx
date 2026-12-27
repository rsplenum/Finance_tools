/**
 * Make it work, one part for every tool (TWIN2, D-UX-346, D-POL-24), in its two modes. The ready ways: each a card of
 * what it changes, as "was → becomes" rows or as lines, the notes it carries, what the promoters bring and the checks it
 * passes, with one "Use this"; when its repayment was taken to whole years, the fewest that work sits beside it with its
 * own button. By hand: each lever as a slider, its move and the figure it gives (`PlanLever`). The DSCR's ways, the
 * project report's ways, mixes and sliders, and the CMA's plan all draw here. Each tool hands in its engine's figures as
 * words and the part works out none (rule 12). Test ids come from the tool (`tid`), so each keeps its own.
 */
import type { ComponentChildren } from 'preact';
import { RATIO_SHORT, type BoardMove, type CheckRow } from './board-model';
import { useRef, useState } from 'preact/hooks';
import { bound } from './doc/doc';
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
  /** The lever lowers the figure the knob shows. */ down?: boolean; /** One key press, in the lever's own unit. */ step?: number;
  /** Kept as entered: it stands on the desk at its figure and does not move. */ held?: boolean;
  /** It stands off the figure entered. */ moved?: boolean }

function Fader({ x, pre }: { x: DeskLever; pre: string }) {
  const { id, head, short, m, value, set, down = false, step = 1, held = false } = x;
  const lo = m.min ?? 0, hi = m.max, room = hi > lo, live = room && !held, rail = useRef<HTMLDivElement>(null);
  const clamp = (n: number) => Math.min(hi, Math.max(lo, n));
  // Where the knob stands, 0 at the foot of the track and 1 at its top; and back, to a whole step.
  const t = room ? (down ? (hi - value) / (hi - lo) : (value - lo) / (hi - lo)) : 1;
  const of = (k: number) => { const r = Math.min(1, Math.max(0, k)), raw = down ? hi - r * (hi - lo) : lo + r * (hi - lo); return clamp(lo + Math.round((raw - lo) / step) * step); };
  const at = (e: PointerEvent) => {
    const el = rail.current!, r = el.getBoundingClientRect(), pad = parseFloat(getComputedStyle(el).getPropertyValue('--pad')) || 0;
    set(of((r.bottom - pad - e.clientY) / (r.height - 2 * pad)));
  };
  const by = (k: number) => set(clamp(value + (down ? -k : k)));
  const page = Math.max(step, Math.round((hi - lo) / 10 / step) * step);
  const keys: Record<string, () => void> = { ArrowUp: () => by(step), ArrowRight: () => by(step), ArrowDown: () => by(-step), ArrowLeft: () => by(-step),
    PageUp: () => by(page), PageDown: () => by(-page), Home: () => set(down ? hi : lo), End: () => set(down ? lo : hi) };
  return <div role="listitem" data-testid={`${pre}-lever-${id}`} data-held={held || undefined} data-moved={x.moved || undefined} class="fader">
    <span aria-hidden="true" class="fader-val num">{m.fig?.n.startsWith('₹') ? <><i>₹</i>{m.fig.n.slice(1)}</> : m.fig?.n ?? m.move}<small>{m.fig?.unit ?? ' '}</small></span>
    <div ref={rail} id={`${pre}-slider-${id}`} class="fader-rail" role="slider" aria-orientation="vertical" aria-label={head}
      aria-valuemin={lo} aria-valuemax={hi} aria-valuenow={down ? hi + lo - value : value} aria-valuetext={`${held ? 'Kept as entered' : m.move}: ${m.to}`}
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

/** The desk: every lever side by side in one framed panel, in equal columns (on a phone in the report's cockpit, a long
 * name such as Moratorium takes a wider one, `--cols`, so no word is cut), all in one phone screen (Rahul's seven
 * sliders), each group named over its own columns; one line in its head says which way is more. */
export function Desk({ groups, pre = 'rep', testid, head }: {
  groups: { id: string; name: string; levers: DeskLever[] }[]; pre?: string; testid?: string; head?: string;
}) {
  const live = groups.filter((g) => g.levers.length > 0), n = live.reduce((k, g) => k + g.levers.length, 0);
  return <div data-testid={testid} class="fader-desk" data-n={n} style={{ '--n': n, '--cols': live.flatMap((g) => g.levers).map((x) => { const w = Math.max(...x.short.split(' ').map((k) => k.length)); return `minmax(0, ${w > 8 ? 'var(--long, 1.75fr)' : w > 7 ? 'var(--mid, 1.25fr)' : '1fr'})`; }).join(' ') }}>
    {head && <p class="fader-head">{head}</p>}
    {live.map((g) => <div key={g.id} role="list" aria-labelledby={`${pre}-desk-${g.id}`} data-testid={`${testid}-${g.id}`} class="fader-group">
      <p id={`${pre}-desk-${g.id}`} class="fader-group-name" style={{ gridRow: head ? 2 : 1, gridColumn: `span ${g.levers.length}` }}>{g.name}</p>
      {g.levers.map((x) => <Fader key={x.id} x={x} pre={pre} />)}
    </div>)}
  </div>;
}

/** The score under a desk (REV43e, Rahul's UX-43d.2: "the sliders and ratios" on every tool, one part): pinned above the
 * page's bottom bar while the desk is on the screen, the count in a few words first (the only line read out as it
 * changes), then every benchmark, its level and its figure at the sliders, ✓ or ✗. Every figure is the engine's, in
 * words (`CheckRow`); the part works out none. One copy for the report, the CMA, the DSCR and the projections. */
export function Score({ checks, line, ok, pre, lineId, bottom = 'var(--builder-bar-h, 0px)', pin, names = RATIO_SHORT }: {
  checks?: CheckRow[]; line: string; ok: boolean; pre: string;
  /** The count line's test id, where a tool's checks already read it (the report's `rep-plan-count`, the CMA's `cma-plan-verdict`). */
  lineId?: string;
  /** How far above the window's foot it pins: above the tool's own bottom bar. */
  bottom?: string;
  /** Or the pin as classes, where it changes with the width (the CMA: above its bar on a phone, at the foot from 1024 px). */
  pin?: string;
  names?: Record<string, string>;
}) {
  const mark = (c: CheckRow) => (c.verdict === 'meets' ? ['✓', 'Meets', 'text-good'] : c.near ? ['≈', 'Near', 'text-warn'] : c.verdict === 'misses' ? ['✗', 'Misses', 'text-bad'] : ['–', 'Not read yet', 'text-ink-muted']);
  return <div data-testid={`${pre}-plan-line`} data-pinned-score class={`score @container sticky z-[5] mt-3 border-y border-line bg-canvas py-2 ${pin ?? ''}`} style={pin ? undefined : { bottom }}>
    <p data-testid={lineId ?? `${pre}-plan-count`} aria-live="polite" class={`text-sm font-medium ${ok ? 'text-good' : 'text-bad'}`}>With these changes: {line}</p>
    {checks && checks.length > 0 && <table class="plan-table mt-1 w-full border-collapse text-xs">
      <thead class="sr-only"><tr><th scope="col">Ratio</th><th scope="col">Benchmark</th><th scope="col">With these changes</th></tr></thead>
      <tbody class="grid grid-cols-1 gap-x-6 @lg:grid-cols-2">{checks.map((c) => {
        const [sign, said, ink] = mark(c);
        return <tr key={c.id} data-testid={`${pre}-plan-chip-${c.id}`} class="flex items-baseline gap-2">
          <th scope="row" class="min-w-0 flex-1 truncate text-left font-normal text-ink-muted">{names[c.id] ?? c.label}</th>
          <td class="shrink-0 num text-ink-muted">{bound(c.level)}</td>
          <td class={`w-14 shrink-0 text-right font-medium num ${ink}`}><span class="sr-only">{said}: </span>{c.value ?? '—'}</td>
          <td aria-hidden="true" class={`w-4 shrink-0 text-center ${ink}`}>{sign}</td>
        </tr>;
      })}</tbody>
    </table>}
  </div>;
}

/** The desk's fold (REV43e), as the report's Fine-tune row: one closed row, its title and what it does under it; the
 * desk, its score and its buttons inside. Nothing opens by itself (smooth-flow 1). */
export function DeskFold({ title, sub, testid, open, onToggle, children }: {
  title: string; sub: string; testid: string; open?: boolean; onToggle?: (open: boolean) => void; children?: ComponentChildren;
}) {
  return <ul class="tune-list mt-6"><li><details data-testid={testid} class="tune-item" open={open}
    onToggle={onToggle ? (e) => onToggle((e.currentTarget as HTMLDetailsElement).open) : undefined}>
    <summary data-testid={`${testid}-open`} class="tune-row"><span class="min-w-0 flex-1">
      <span class="block font-medium text-ink">{title}</span><span class="block text-sm text-ink-muted">{sub}</span>
    </span></summary>
    {open !== false && <div class="tune-body">{children}</div>}
  </details></li></ul>;
}
