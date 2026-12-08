/**
 * The still screen's parts (ELIG8, UX1b; `docs/DESIGN.md`, "The three moments", 2): one shape for the questions in every
 * tool. `StepsLeft` is the line over the card: how many are left, a bar that fills, and "Now: X, then N more", never a
 * numbered stepper that rewraps. `Taking` is the answer taking shape beside the questions on a desktop: the figure as soon
 * as the engine has one, else what it still needs. Each tool hands in its own words and figures; nothing is worked out here.
 */
import type { ComponentChildren } from 'preact';
import { questionsLeft } from '../verdict';
import { Headline } from './answer/Headline';

/** "Now: Profit, then 8 more questions": the step in hand by its short name and how many follow it. */
export const nowLine = (now: string, more: number, unit = 'question') =>
  `Now: ${now}${more > 0 ? `, then ${more} more ${unit}${more > 1 ? 's' : ''}` : ''}`;

/**
 * The steps left: `title` over the bar (the count, "3 questions left"), the bar filled by `done` of `done + left`, and the
 * line naming the step in hand (`now`, from `nowLine`). `pre` names its test ids, as the eligibility's `elig-left` always did.
 */
export function StepsLeft({ pre, title, done, left, now }: { pre: string; title?: string; done: number; left: number; now?: string }) {
  return <div data-testid={`${pre}-left`} class="text-sm">
    <p class="font-medium text-ink">{title ?? questionsLeft(left)}</p>
    <span aria-hidden="true" class="mt-1.5 block h-1 overflow-hidden rounded-full bg-ink/8"><span data-testid={`${pre}-left-bar`}
      class="block h-full rounded-full bg-ink transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${Math.round((done / Math.max(1, done + left)) * 100)}%` }} /></span>
    {now && <p data-testid={`${pre}-left-next`} class="mt-1.5 text-ink-muted text-pretty">{now}</p>}
  </div>;
}

/**
 * The answer taking shape, on a desktop beside the questions (the still screen's right column): its figure once there is
 * one (`children`), else the line saying what it waits on and a chip for each fact still to give, each a way to its
 * question when the tool gives `go`.
 */
export function Taking({ pre, head = 'The answer', waits, needs, go, children }: {
  pre: string; head?: string; waits?: string; needs?: { label: string; id?: string }[]; go?: (id: string) => void; children?: ComponentChildren;
}) {
  const chip = 'inline-flex min-h-9 items-center rounded-full border border-ink/40 px-3 text-sm text-ink';
  return <section data-testid={`${pre}-taking`} aria-labelledby={`${pre}-taking-h`} class="rounded-panel border border-line bg-field p-6 sm:p-8">
    {/* What it still waits for is the head's answer, in the answers' headline type (UX-19.4): the head was 14 px over an
        18 px line. A tool's own answer handed in as children keeps the quiet head over it. */}
    {children !== undefined && children !== null ? <h2 id={`${pre}-taking-h`} class="text-sm text-ink-muted">{head}</h2>
      : <Headline q={head} id={`${pre}-taking-h`}>{waits}</Headline>}
    {children ?? <>
      {needs && needs.length > 0 && <ul aria-label="Still to give" class="mt-4 flex flex-wrap gap-2">{needs.map((n) => <li key={n.label}>{go && n.id
        ? <button type="button" data-testid={`${pre}-taking-need`} class={`${chip} hover:bg-ink/6`} onClick={() => go(n.id!)}>{n.label}</button>
        : <span class={chip}>{n.label}</span>}</li>)}</ul>}
    </>}
  </section>;
}
