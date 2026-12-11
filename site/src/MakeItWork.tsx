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

/** A lever as one upright column of a dock (REV43c, Rahul's third concept): how far it moves above, the slider standing
 * up, a two-word name under it; the whole head and where it takes the figure are read to a screen reader and said in the
 * dock's one line under the row while the column is in hand. The dock zoom is CSS (`.dock` in global.css): the column in
 * hand grows, its neighbours a little, none of it under reduced motion. */
export function DockLever({ id, head, short, m, value, set, pre = 'rep', on }: {
  id: string; head: string; short: string; m: BoardMove; value: number; set: (n: number) => void; pre?: string;
  /** This column is in hand: its line is the one the dock says. */
  on: (id: string) => void;
}) {
  const live = m.max > (m.min ?? 0);
  return <li data-testid={`${pre}-lever-${id}`} class="dock-item" onPointerEnter={() => on(id)} onFocusIn={() => on(id)}>
    {/* "As typed" on every column said it five times: a still column shows a dash, the words read to a screen reader. */}
    <span data-testid={`${pre}-move-${id}`} class="dock-move num">{m.move === 'As typed' ? <><span aria-hidden="true" class="text-ink-muted">–</span><span class="sr-only">{m.move}</span></> : m.move}</span>
    {live ? <input id={`${pre}-slider-${id}`} type="range" min={m.min ?? 0} max={m.max} step={1} value={value} aria-label={head} aria-valuetext={`${m.move}: ${m.to}`}
      onInput={(e) => { on(id); set(Number((e.currentTarget as HTMLInputElement).value)); }} class="dock-range accent-ink" />
      : <span aria-hidden="true" class="dock-range dock-still" />}
    <label for={`${pre}-slider-${id}`} class="dock-name">{short}</label>
    <span data-testid={`${pre}-to-${id}`} class="sr-only">{m.to}</span>
  </li>;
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
