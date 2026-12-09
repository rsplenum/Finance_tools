/**
 * Continue's words on every tool asked in steps (FLOW3; walk-and-space, repeat 2): the first press names the boxes still
 * empty, one tap to each; a second carries on, the empty boxes kept for later. One copy for the DSCR and the report.
 */
export const GO = {
  next: 'Continue', anyway: 'Carry on anyway', back: 'Back',
  empty: (n: number) => (n === 1 ? 'One box is still empty:' : `${n} boxes are still empty:`),
  later: 'Fill it now, or carry on and come back to it.', laterMany: 'Fill them now, or carry on and come back to them.',
};

const CHIP = 'inline-flex min-h-11 items-center rounded-full border border-dashed border-edge px-3.5 text-base text-ink hover:bg-ink/6';

/** After the first Continue: the boxes still empty, a tap to each. */
export function Empties({ list, onGo, testid }: { list: { label: string; to: string }[]; onGo: (to: string) => void; testid: string }) {
  if (!list.length) return null;
  return <div data-testid={testid} role="status" class="mb-4 rounded-card border border-line bg-field px-4 py-3">
    <p class="text-base text-ink">{GO.empty(list.length)}</p>
    <ul class="mt-2 flex flex-wrap gap-2">{list.map((e) => <li key={e.to}><button type="button" class={CHIP} onClick={() => onGo(e.to)}>{e.label}</button></li>)}</ul>
    <p class="mt-2 text-sm text-ink-muted">{list.length === 1 ? GO.later : GO.laterMany}</p>
  </div>;
}
