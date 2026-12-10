/**
 * Amounts side by side on one scale, drawn from the engine's figures (the CMA's limit, the report's working capital).
 * The first-screen example card that lived here went with EMPTY1 (27-11-2026): every tool opens empty.
 */
import { keepYears } from '../fields';
import { chartFigure, chartHead, chartScale } from '../money';
/** Amounts side by side on one scale (the CMA's limit against today's and the borrowing planned): one bar each, its figure
 *  at the end, the one that is the answer in ink. Nothing worked out here but each bar's share of the longest. In an
 *  example (`grow`) the bars grow once in view, the answer last (ANIM1); the figures stand whole from the start. */
/** `said`: the figure is the reading's own, said just above in large type, so the bar keeps it for a screen reader only (POL4b).
 *  `short` (UX-43.10): the rows are amounts in rupees, written in lakh or crore by the largest, the unit once over the
 *  figures; each row's `text`, the whole figure, stays for a screen reader. */
export function AmountBars(p: { unit: string; grow?: boolean; short?: boolean; rows: { key: string; label: string; n: number; text: string; main?: boolean; said?: boolean; testid?: string }[] }) {
  const top = Math.max(1, ...p.rows.map((r) => r.n)), s = p.short ? chartScale(p.rows.map((r) => r.n)) : undefined;
  const rest = p.rows.filter((r) => !r.main).length;
  let k = 0;
  const delay = (r: { main?: boolean }) => `${(r.main ? rest + 1 : k++) * 80}ms`;
  return <figure class="m-0" data-settle={p.grow || undefined} data-grow={p.grow || undefined} style={p.grow ? { '--t': '0.7s' } : undefined}>
    {s && <p aria-hidden="true" data-testid="bars-unit" class="-mb-1 text-right text-xs text-ink-muted">{chartHead(s)}</p>}
    <ul class="space-y-3">
      {p.rows.map((r) => <li key={r.key}>
        <p class="flex items-baseline justify-between gap-3 text-sm"><span class={r.main ? 'font-semibold text-ink' : 'text-ink-muted'}>{keepYears(r.label)}</span>
          <span data-testid={r.testid} class={r.said ? 'sr-only' : `figure whitespace-nowrap ${r.main ? 'text-xl text-ink' : 'text-base text-ink-muted'}`}>
            {s && !r.said ? <><span aria-hidden="true">{chartFigure(r.n, s)}</span><span class="sr-only">{r.text}</span></> : r.text}</span></p>
        <div aria-hidden="true" class="mt-1 h-2.5 rounded-full bg-ink/6">
          <div data-bar={p.grow || undefined} class={`h-full rounded-full ${r.main ? 'bg-ink' : 'bg-ink/25'}`} style={{ width: `${Math.max(2, (r.n / top) * 100).toFixed(1)}%`, '--d': p.grow ? delay(r) : undefined }} />
        </div>
      </li>)}
    </ul>
    <figcaption class="mt-2 text-sm text-ink-muted">{p.unit}</figcaption>
  </figure>;
}
