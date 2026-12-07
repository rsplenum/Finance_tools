import type { ComponentChildren } from 'preact';
/**
 * The switch between a tool's two ways in (UX-2.1, Rahul 02-12-2026: the report's choice sat under More options at the
 * foot of its first step, after the form; the DSCR, the estimate and the CMA each drew their own at the top). One part,
 * at the top of every tool past its first screen: Simple and Professional, the way in use pressed. Each tool hands in its
 * two ways' ids (its test ids stay `mode-<id>`) and what a tap does; nothing is worked out here.
 */
/** The pill's one place (MODE1, ledger UX-20.6): the first row under the top bar, at the left, on every screen of every tool. */
export const ModeRow = ({ children }: { children: ComponentChildren }) => <div data-mode-row class="mb-2 sm:mt-1 sm:mb-4">{children}</div>;

export function ModeSwitch<M extends string>({ ways, at, onPick, label = 'How much to ask', tight }: {
  ways: readonly (readonly [M, string])[]; at: M; onPick: (m: M) => void; label?: string;
  /** On a phone's question screen, where the box and Next must stay above the keyboard: a shorter pill, the same switch. */
  tight?: boolean;
}) {
  return <div role="group" aria-label={label} data-mode-switch class="inline-flex rounded-full bg-ink/6 p-1">
    {ways.map(([m, name]) => <button key={m} type="button" data-testid={`mode-${m}`} aria-pressed={at === m}
      class={`${tight ? 'min-h-9 px-3 text-sm sm:min-h-11 sm:px-4 sm:text-base' : 'min-h-11 px-4 text-base'} rounded-full text-ink ${at === m ? 'bg-canvas font-semibold shadow-sm' : 'font-normal text-ink-muted hover:bg-ink/6'}`}
      onClick={() => at !== m && onPick(m)}>{name}</button>)}
  </div>;
}
