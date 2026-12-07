/**
 * Answers kept from a last visit wait on one card (MODE2; Rahul, 22-11-2026, point 1: nothing fills itself on opening;
 * ledger UX-20.4b: "saved to his device so that we can continue from where he left"). The DSCR drew it first; every tool
 * that keeps its answers shows this one: where you left off in a line or two, Carry on, Start fresh. The tool hands in its
 * lines from the kept answers; nothing is worked out here. Typing an answer instead is starting fresh (`useKept`).
 */
import type { Held } from '../fields';
import { QUIET } from './parts';

export const RESUME = { title: 'Where you left off', go: 'Carry on', see: 'See the answer', fresh: 'Start fresh', some: 'Your answers so far' };

export function Resume({ held, lines, done, onGo, class: cls = 'mt-6' }: {
  held: Held;
  /** What was answered, in a few words a line (the first in ink, the rest muted); none says "Your answers so far". */
  lines?: (string | undefined)[];
  /** Every answer is in: the button reads See the answer. */
  done?: boolean;
  /** After the answers are back: the place to open (the next head, the answer). */
  onGo?: () => void;
  class?: string;
}) {
  if (!held.on) return null;
  const [first, ...rest] = (lines ?? []).filter((x): x is string => !!x?.trim());
  return <div data-testid="resume" class={`${cls} max-w-[44rem] rounded-card border border-line bg-surface px-5 py-4`}>
    <p class="caps text-ink-muted">{RESUME.title}</p>
    <div class="mt-2 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div class="min-w-0">
        <p class="text-base text-ink">{first ?? RESUME.some}</p>
        {rest.map((t) => <p key={t} class="mt-1 text-base text-ink-muted">{t}</p>)}
      </div>
      <div class="flex items-center gap-1">
        <button type="button" data-testid="resume-go" class="inline-flex min-h-11 items-center rounded-full bg-ink px-5 font-semibold text-canvas hover:bg-ink/85"
          onClick={() => { held.go(); onGo?.(); }}>{done ? RESUME.see : RESUME.go}</button>
        <button type="button" data-testid="resume-fresh" class={QUIET} onClick={held.fresh}>{RESUME.fresh}</button>
      </div>
    </div>
  </div>;
}
