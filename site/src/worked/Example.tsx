/**
 * Amounts set against each other, from the engine's figures (the CMA's limit, the report's working capital).
 * The first-screen example card that lived here went with EMPTY1 (27-11-2026): every tool opens empty.
 */
import { keepYears } from '../fields';
import { chartFigure, chartHead, chartScale } from '../money';
/** Amounts set against each other (the CMA's limit against today's and the borrowing planned): a short table, a row
 *  each, the figures in one column, the one that is the answer in ink and larger. No bar (GFX2, Rahul 14-12-2026: bars
 *  across the page "just filling space"): the figures side by side say which is larger as fast. `grow` is kept for its
 *  callers and draws nothing now. */
/** `said`: the figure is the reading's own, said just above in large type, so the row keeps it for a screen reader only (POL4b).
 *  `short` (UX-43.10): the rows are amounts in rupees, written in lakh or crore by the largest, the unit once over the
 *  figures; each row's `text`, the whole figure, stays for a screen reader. */
export function AmountBars(p: { unit: string; grow?: boolean; short?: boolean; rows: { key: string; label: string; n: number; text: string; main?: boolean; said?: boolean; testid?: string }[] }) {
  const s = p.short ? chartScale(p.rows.map((r) => r.n)) : undefined;
  return <figure class="m-0 max-w-md">
    {s && <p aria-hidden="true" data-testid="bars-unit" class="text-right text-xs text-ink-muted">{chartHead(s)}</p>}
    <ul class="divide-y divide-line border-y border-line">
      {p.rows.map((r) => <li key={r.key} class="flex items-baseline justify-between gap-4 py-2">
        <span class={r.main ? 'font-semibold text-ink' : 'text-sm text-ink-muted'}>{keepYears(r.label)}</span>
        <span data-testid={r.testid} class={r.said ? 'sr-only' : `figure whitespace-nowrap num ${r.main ? 'text-xl text-ink' : 'text-base text-ink-muted'}`}>
          {s && !r.said ? <><span aria-hidden="true">{chartFigure(r.n, s)}</span><span class="sr-only">{r.text}</span></> : r.text}</span>
      </li>)}
    </ul>
    {p.unit && <figcaption class="mt-2 text-sm text-ink-muted">{p.unit}</figcaption>}
  </figure>;
}
