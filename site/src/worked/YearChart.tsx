/**
 * The years in one picture (Rahul's fifth review, 22-11-2026, point 5: "integrate cash available and repayments due in
 * to year by year dscr bar chart and do away with the separate bar chart"). One row a year, on one rupee scale:
 * - the cash for the loan as a long light bar from 0;
 * - what is due that year drawn solid inside it from 0, so the bar shows how many times the dues fit in the cash, which
 *   is the DSCR, set large at the row's end;
 * - a marigold mark where the cash must reach for the benchmark (benchmark × due): cash past the mark clears it.
 * A year short of the mark: its cash bar in the warning colour, a ↓ by its figure, and the count said once above (never
 * colour alone). With motion allowed the chart acts out its answer once as it comes into view (ANIM1, D-UX-388): each
 * year's cash rises from the base, then its dues, then the marigold mark; a year short of the mark takes its colour last.
 * About a second in all, at rest by 1.5 s; the figures stand whole from the start (global.css, Grow).
 * Drawn from the engine's amounts and figures as handed in; nothing worked out here but each mark's place on the scale.
 */
export interface YearRow {
  key: string; label: string; cash: number; due: number; cashText: string; dueText: string;
  ratio?: string; below?: boolean; note?: string; spoken: string;
  /** A part year (F-1 point 7): its ratio set muted, never read as a full year's; `partLine` says why once. */
  part?: boolean;
  /** The kind of year, said once above the first row of its kind (FLOW1: never in every row); `spoken` still says it. */
  group?: string;
}

/** `noRatio` (ELIG3): rows that are not years of a ratio (the eligibility's tiers: the room against the EMI that fills
 * it), drawn on the same scale without the figure at the row's end; `testid` names the figure for a page that has two. */
export function YearChart(p: { level?: number; levelText?: string; names: { cash: string; due: string; mark: (t: string) => string; unit: string }; belowLine?: string; partLine?: string; rows: YearRow[]; noRatio?: boolean; testid?: string;
  /** A live workbench's chart (UX-69.4): drawn at once, never waiting to come into view. Its results column is sticky and
   * changes with every slider, so a grow that waits on the view can leave the bars at nil on the first paint. */
  still?: boolean }) {
  const lv = p.level !== undefined && Number.isFinite(p.level) ? p.level : undefined;
  const top = Math.max(1, ...p.rows.map((r) => Math.max(r.cash, lv !== undefined ? lv * r.due : 0))) * 1.02;
  const at = (n: number) => `${Math.min(100, (Math.max(0, n) / top) * 100)}%`;
  const swatch = 'inline-block h-2.5 w-5 shrink-0 rounded-sm';
  // The act's timing: rows 80 ms apart (closer for many years, so it ends by 1.5 s), dues 150 ms after the cash, the
  // marks 450 ms after, and a year below its level takes its colour once every mark is in.
  const step = Math.min(80, Math.round(400 / Math.max(1, p.rows.length)));
  const late = `${450 + p.rows.length * step + 100}ms`;
  const at0 = (ms: number) => `${ms}ms`;
  return <figure data-testid={p.testid ?? 'years-chart'} data-settle={p.still ? undefined : true} data-grow={p.still ? undefined : true} class="m-0" style={{ '--t': '0.6s' }}>
    <figcaption class="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-base text-ink-muted">
      <span class="inline-flex items-center gap-2"><span aria-hidden="true" class={`${swatch} bg-ink/30`} />{p.names.cash}</span>
      <span class="inline-flex items-center gap-2"><span aria-hidden="true" class={`${swatch} bg-ink`} />{p.names.due}</span>
      {lv !== undefined && p.levelText && <span class="inline-flex items-center gap-2"><span aria-hidden="true" class="h-4 w-[3px] shrink-0 rounded-full bg-marigold" />{p.names.mark(p.levelText)}</span>}
      <span class="w-full text-sm">{p.names.unit}</span>
      {p.belowLine && <span data-testid="levels-below" class="w-full font-medium text-bad"><span aria-hidden="true">↓ </span>{p.belowLine}</span>}
      {p.partLine && <span data-testid="part-line" class="w-full text-sm">{p.partLine}</span>}
    </figcaption>
    <ul class="mt-6 divide-y divide-line/60">
      {p.rows.flatMap((r, i) => [...(r.group && r.group !== p.rows[i - 1]?.group ? [<li key={`group-${r.key}`} aria-hidden="true" data-testid="yeargroup"
        class="pt-4 pb-1 text-sm font-medium text-ink-muted">{r.group}</li>] : []), <li key={r.key} data-testid={`yearbar-${r.key}`} aria-label={r.spoken} title={r.spoken} style={{ '--i': i }}
        class={`grid items-end gap-x-4 py-3 ${p.noRatio ? 'grid-cols-1' : 'grid-cols-[minmax(0,1fr)_auto]'}`}>
        <div aria-hidden="true" class="min-w-0">
          <div class="flex flex-wrap items-baseline justify-between gap-x-2 text-base leading-tight">
            <span class="min-w-0 text-ink num">{r.label}{r.note && <span class="ml-2 text-sm text-ink-muted">{r.note}</span>}</span>
            <span class="ml-auto whitespace-nowrap text-sm text-ink-muted num">{r.cashText}<span class="mx-1 opacity-60">/</span><span class="text-ink">{r.dueText}</span></span>
          </div>
          <div class="relative mt-2 h-3.5">
            <span data-bar data-late={r.below || undefined} class={`absolute inset-y-0 left-0 rounded-full ${r.below ? 'bg-bad/45' : 'bg-ink/30'}`} style={{ width: at(r.cash), '--d': at0(i * step), '--late': r.below ? late : undefined }} />
            <span data-bar data-late={r.below || undefined} data-solid class={`absolute inset-y-0 left-0 min-w-[3px] rounded-full ${r.below ? 'bg-bad' : 'bg-ink'}`} style={{ width: at(r.due), '--d': at0(150 + i * step), '--late': r.below ? late : undefined }} />
            {lv !== undefined && r.due > 0 && <span data-mark class="absolute -inset-y-1.5 w-[3px] -translate-x-1/2 rounded-full bg-marigold shadow-[0_0_0_2px_var(--canvas)]" style={{ left: at(lv * r.due), '--d': r.below ? late : at0(450 + i * step) }} />}
          </div>
        </div>
        {!p.noRatio && <span aria-hidden="true" class="min-w-[3.5rem] text-right leading-none whitespace-nowrap">
          {r.below && <span class="mr-1 text-base font-semibold text-bad">↓</span>}
          <span data-part={r.part || undefined} class={`figure ${r.part && !r.below ? 'text-[1.25rem] text-ink-muted' : 'text-[1.75rem]'} ${r.below ? 'text-bad' : r.part ? '' : 'text-ink'}`}>{r.ratio ?? '–'}</span>
        </span>}
      </li>])}
    </ul>
  </figure>;
}
