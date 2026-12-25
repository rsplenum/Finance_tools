/** PR-10: the loan as a part of the cost of project, with a mark at the most banks usually lend. It warns, never blocks. */
import { HINT } from '../fields';
import type { LoanShareView } from './model';

export function LoanShare({ v }: { v: LoanShareView }) {
  return <div data-testid="rep-share" role="status" aria-live="polite" class="mt-2 max-w-sm">
    <div aria-hidden="true" class="relative h-2 rounded-sm bg-ink-muted/20">
      <span class={`absolute inset-y-0 left-0 rounded-sm motion-safe:transition-[width] motion-safe:duration-300 ${v.over ? 'bg-warn' : 'bg-ink'}`} style={{ width: `${v.width}%` }} />
      <span class="absolute -inset-y-1 w-0.5 rounded-full bg-ink" style={{ left: `calc(${v.mark}% - 1px)` }} />
    </div>
    <p data-testid="rep-share-line" class="mt-2 text-sm text-ink">{v.line}</p>
    <p class={HINT}>{v.usual}</p>
    {v.over && <p data-testid="rep-share-over" class="mt-1 text-sm text-warn">{v.over}</p>}
  </div>;
}
