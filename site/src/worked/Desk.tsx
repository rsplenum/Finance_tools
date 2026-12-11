/**
 * The desk (POL5, UX-32 §2; FLOW2, UX-33, D-UX-426; Rahul, 08-12-2026: "the rail down the left; three fixed
 * proportions"). From 1024 px every tool sits on one desk, its left edge on the logo's, on the page's one measure (77rem,
 * MEASURE1, D-UX-430). Each column is as wide as what it holds, never a share of the screen: with a rail, on its own
 * 84rem page (`data-measure="railed"`), the rail of heads (11rem), the step (38rem) and beside it the case taking shape
 * (22rem), one 3rem gutter between, pinned under the
 * top bar while it holds one screen (`useFitsScreen`), flowing with the page once it would not. A stop with no side (Your
 * case, the answer) spans the step's and the case's columns on one measure, `MEASURE`, its tables no wider than its
 * words. Without a rail (a tool FLOW3 has not reached) the step keeps 40rem and the side 24rem, as on the eligibility.
 * Below the full measure every column gives way together and grows back to its width, never past it. Fixed, never dragged (Rahul asked
 * "adjustable, is it advisable?": proportional yes, draggable no).
 *
 * Below 1024 px there is one column and the side is not drawn: the rail runs across the top as before (its wrapper is
 * `display: contents` there, so it sticks to the page and not to its own box), and the phone keeps its answer bar
 * (D-UX-423): nothing on a phone moves.
 *
 * The side never holds the verdict page's parts (D-UX-423 stands for them: the years, the fixes and the papers live on
 * the rail's last stop). It holds `Shape`: the question, the figure as it stands with what it still leaves out, or
 * what it waits on, and the one way to the verdict page.
 */
import type { ComponentChildren } from 'preact';
import { keepYears, useFitsScreen } from '../fields';
import { Fig, type HeadState } from './answer/Headline';
import { MAIN } from './parts';

/** The one measure of a verdict page and its tables at 1440 (UX-32 §2: "no wider than about 900 px"). */
export const MEASURE = 'max-w-[56rem]';

/**
 * `head` (the mode switch, the title, its lines) keeps the questions' width on every step, the answer's page too, so the
 * title never reflows as the reader moves; `children` (the steps, the answer's page) take the desk's whole width where
 * there is no side. `rail` (the count left and the rail of heads) stands in a column of its own from 1024 px. The side
 * comes last in reading order: the questions first, the answer beside them.
 */
export function Desk(p: { head?: ComponentChildren; side?: ComponentChildren; rail?: ComponentChildren; label: string; children: ComponentChildren; testid?: string;
  /** FLOW3 (D-UX-433): the case rail on the right from 1024 px, as on the eligibility; the head above both, no side. `wide`: a
   * stop with no question (Your case, the answer) takes the room left of the rail, up to the page's measure. */
  right?: boolean; wide?: boolean;
  /** UX-43.4: the step bar (`StepBar.tsx`), the steps' index on the left from 84rem; the head and the step move one column right. */
  bar?: ComponentChildren }) {
  if (p.right) return <div data-tool-desk data-railed="right" data-barred={p.bar ? '' : undefined} data-wide={p.wide ? '' : undefined} class={`lg:grid lg:grid-rows-[auto_1fr] lg:gap-x-12 ${p.wide ? 'lg:grid-cols-[minmax(0,1fr)_minmax(20rem,24rem)]' : 'lg:grid-cols-[minmax(0,40rem)_minmax(20rem,24rem)] lg:justify-between'}`}>
    <div data-desk-head class="min-w-0 lg:col-span-2 lg:row-start-1">{p.head}</div>
    {p.bar && <div data-bar-col>{p.bar}</div>}
    {/* The rail first in reading order, so the phone's bar stands under the head; the grid sets it beside the step. Its column runs the
        step's whole height (no self-start), so the rail inside can stay pinned while the page scrolls. */}
    <div data-rail-col class="max-lg:contents lg:col-start-2 lg:row-start-2 lg:mt-8">{p.rail}</div>
    <div data-desk-main class="min-w-0 lg:col-start-1 lg:row-start-2">{p.children}</div>
  </div>;
  const on = p.side !== undefined && p.side !== null && p.side !== false, railed = p.rail !== undefined && p.rail !== null && p.rail !== false;
  const [ref, fits] = useFitsScreen<HTMLElement>(on);
  // Columns by what they hold: rail | step | case, or step | case without a rail; a stop with no side spans step and case.
  const col = railed ? { head: 'lg:col-start-2', main: on ? 'lg:col-start-2' : 'lg:col-span-2 lg:col-start-2', side: 'lg:col-start-3' }
    : { head: 'lg:col-start-1', main: on ? 'lg:col-start-1' : 'lg:col-span-2 lg:col-start-1', side: 'lg:col-start-2' };
  // Each column grows to its own width and no further, so no part is ever narrower on a wider screen.
  const grid = railed ? 'lg:grid-rows-[auto_1fr] lg:grid-cols-[9.5rem_minmax(0,38rem)_19rem] lg:justify-between lg:gap-x-8 min-[84rem]:grid-cols-[11rem_38rem_22rem] min-[84rem]:gap-x-12'
    : 'lg:grid-cols-[minmax(0,40rem)_minmax(20rem,24rem)] lg:justify-between lg:gap-x-12';
  return <div data-tool-desk data-railed={railed ? '' : undefined} class={`lg:grid ${grid}`}>
    <div class={`min-w-0 lg:row-start-1 ${col.head}`}>{p.head}</div>
    {railed && <div data-rail-col class="max-lg:contents lg:col-start-1 lg:row-span-2 lg:row-start-1">{p.rail}</div>}
    <div class={`min-w-0 lg:row-start-2 ${col.main}`}>{p.children}</div>
    {on && <aside ref={ref} data-tool-side data-testid={p.testid ?? 'desk-side'} aria-label={p.label} data-under-bar data-pinned={fits ? '' : undefined}
      class={`desk-side min-w-0 max-lg:hidden lg:row-span-2 lg:row-start-1 lg:self-start [--under-gap:1.5rem] ${col.side} ${fits ? 'lg:sticky' : ''}`}>{p.side}</aside>}
  </div>;
}
/** What a tool's answer still waits on: a word each, the tap going to its box. */
export interface Lack { text: string; to?: string; full?: string }

/**
 * The answer taking shape: the question in grey, then the figure as it stands (marked with what it leaves out while
 * any answer is missing, D-UX-358), or what it waits on; and one button to the verdict page. Every figure is the
 * engine's sentence, marked, never worked out here (rule 12).
 */
export function Shape(p: {
  q: string; state: HeadState;
  /** The large word ("Yes.", "Short"): the verdict in a word, when there is one. */
  word?: string;
  /** The sentence with the figure in it, as the tool's own answer says it. */
  a?: string;
  /** While a figure stands on part of the facts: what it leaves out, in a line. */
  mark?: string; provisional?: string;
  /** What the answer waits on before any figure. */
  waits?: { head: string; lacks: Lack[]; go: (to: string) => void };
  see?: { label: string; go: () => void };
}) {
  const bad = p.state === 'short' || p.state === 'cannot';
  return <section data-testid="desk-shape" data-state={p.state} aria-labelledby="desk-shape-h" class="desk-shape">
    <div data-ask="first" data-state={p.state} class="ans ans-fit desk-shape-ans">
      <h2 id="desk-shape-h" class="ans-qa">
        <span class="ans-q">{p.q}</span>{' '}
        {(p.word || p.a) && <span class="ans-a">{p.word && <b class={bad ? 'text-bad' : undefined}>{p.word}</b>}{p.word && p.a ? ' ' : ''}{p.a && <Fig text={p.a} />}</span>}
      </h2>
    </div>
    {p.mark && <p data-testid="desk-shape-mark" class="mt-3 text-base text-ink-muted text-pretty">
      {p.provisional && <span class="mr-1.5 inline-flex items-center rounded-full bg-warn-tint px-2 py-0.5 text-sm font-semibold text-warn">{p.provisional}</span>}{keepYears(p.mark)}</p>}
    {p.waits && p.waits.lacks.length > 0 && <div data-testid="desk-shape-waits" class="mt-4">
      <p class="text-base text-ink-muted">{p.waits.head}</p>
      <ul class="mt-2 flex flex-wrap gap-2">{p.waits.lacks.map((l) => <li key={l.full ?? l.text}>{l.to
        ? <a href={`#${l.to}`} title={l.full} onClick={(e) => { e.preventDefault(); p.waits!.go(l.to!); }}
          class="inline-flex min-h-11 items-center rounded-full border border-dashed border-edge px-3.5 text-base text-ink hover:bg-ink/6 focus-visible:outline-2 focus-visible:outline-focus">{l.text}</a>
        : <span title={l.full} class="inline-flex min-h-11 items-center rounded-full border border-dashed border-edge px-3.5 text-base text-ink-muted">{l.text}</span>}</li>)}</ul>
    </div>}
    {p.see && <button type="button" data-testid="desk-shape-see" onClick={p.see.go}
      class={`mt-6 ${MAIN}`}>{p.see.label}</button>}
  </section>;
}
