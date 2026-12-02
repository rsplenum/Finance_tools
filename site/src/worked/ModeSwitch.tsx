/**
 * The switch between a tool's two ways in (UX-2.1, Rahul 02-12-2026: the report's choice sat under More options at the
 * foot of its first step, after the form; the DSCR, the estimate and the CMA each drew their own at the top). One part,
 * at the top of every tool past its first screen: Simple and Professional, the way in use pressed. Each tool hands in its
 * two ways' ids (its test ids stay `mode-<id>`) and what a tap does; nothing is worked out here.
 */
export function ModeSwitch<M extends string>({ ways, at, onPick, label = 'How much to ask' }: {
  ways: readonly [M, string][]; at: M; onPick: (m: M) => void; label?: string;
}) {
  return <div role="group" aria-label={label} data-mode-switch class="inline-flex rounded-full bg-ink/6 p-1">
    {ways.map(([m, name]) => <button key={m} type="button" data-testid={`mode-${m}`} aria-pressed={at === m}
      class={`min-h-11 rounded-full px-4 text-base text-ink ${at === m ? 'bg-canvas font-semibold shadow-sm' : 'font-normal text-ink-muted hover:bg-ink/6'}`}
      onClick={() => at !== m && onPick(m)}>{name}</button>)}
  </div>;
}
