/**
 * Where an unbalanced year's gap may be (CMA4, D-UX-46), under the balance sheet it belongs to: the most likely slips
 * first, each with a link to its box; never a figure changed for the borrower. The words are gap.ts's, the slips the
 * engine's (engine/cma-gap.ts).
 */
import type { YearId } from '../../../engine/cma';
import { goTo } from '../fields';
import type { GapView } from './gap';

const go = (at: YearId, head: string) => {
  const id = `fld-cma-${at}-${head}`;
  return <a href={`#${id}`} onClick={goTo(id)} class="ml-1 inline-flex min-h-6 items-center whitespace-nowrap text-link">Go to it</a>;
};

/** `year`: the year's name, where more than one year shows (Professional's forms). */
export function GapHints({ v, at, year }: { v: GapView; at: YearId; year?: string }) {
  return <div data-testid={`cma-gap-${at}`} class="mt-3 rounded-control border-l-4 border-warn bg-surface p-3">
    <p data-testid="cma-gap-title" class="text-base font-semibold text-ink">{year ? `${year}: ` : ''}{v.title}</p>
    <ul class="mt-2 space-y-2 text-base text-ink">
      {v.lines.map((l, i) => <li key={i} data-testid="cma-gap-line">
        {l.text}{l.head && go(at, l.head)}
        {l.items && <ul class="mt-1 space-y-1 pl-4">{l.items.map((x) => <li key={x.head} data-testid="cma-gap-item">{x.text}{go(at, x.head)}</li>)}</ul>}
      </li>)}
    </ul>
    <p data-testid="cma-gap-sides" class="mt-2 text-sm text-ink-muted">{v.sides}</p>
  </div>;
}
