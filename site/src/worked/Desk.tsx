/**
 * The desk (POL5, UX-32 §2; Rahul, 08-12-2026: "ask on the left, the answer taking shape on the right, at most one
 * screen; the answer and its tables on one measure"). From 1024 px every tool sits on one desk, its left edge on the
 * logo's (the page's `TOOL_PAGE` box): the questions in the left seven twelfths, and beside them the answer taking
 * shape in the right five, pinned under the top bar while it holds one screen (`useFitsScreen`), flowing with the page
 * once it would not. A verdict page in heads (the DSCR's answer, the CMA's check) spans the desk on one measure,
 * `MEASURE`, its tables no wider than its words. Below 1024 px there is one column and the side is not drawn: the
 * phone keeps its rail and its answer bar (D-UX-423), so nothing on a phone moves.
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
 * title never reflows as the reader moves; `children` (the rail, the steps, the answer's page) take the desk's whole
 * width where there is no side. The side comes last in reading order: the questions first, the answer beside them.
 */
export function Desk(p: { head?: ComponentChildren; side?: ComponentChildren; label: string; children: ComponentChildren; testid?: string }) {
  const on = p.side !== undefined && p.side !== null && p.side !== false;
  const [ref, fits] = useFitsScreen<HTMLElement>(on);
  return <div data-tool-desk class="lg:grid lg:grid-cols-12 lg:gap-x-16">
    <div class="min-w-0 lg:col-span-7 lg:row-start-1">{p.head}</div>
    <div class={`min-w-0 lg:row-start-2 ${on ? 'lg:col-span-7' : 'lg:col-span-12'}`}>{p.children}</div>
    {on && <aside ref={ref} data-tool-side data-testid={p.testid ?? 'desk-side'} aria-label={p.label} data-under-bar data-pinned={fits ? '' : undefined}
      class={`desk-side min-w-0 max-lg:hidden lg:col-span-5 lg:col-start-8 lg:row-span-2 lg:row-start-1 lg:self-start [--under-gap:1.5rem] ${fits ? 'lg:sticky' : ''}`}>{p.side}</aside>}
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
