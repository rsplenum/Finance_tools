/**
 * The picture (docs/WORKED-PAGE.md §4 part 3): two amounts a year, as bars by length on one scale, each also a figure at
 * its end, the tightest year marked. No reference line crosses a figure (`docs/lessons/design.md`). Drawn from rows the
 * tool's view builder hands in; nothing worked out here but each bar's share of the longest.
 * Every size is Tailwind's spacing or type, never a fixed rem, so on a sheet (Paper.tsx) it scales with the sheet (global.css).
 */
/** `group`: the kind of year (audited, estimate), named once above its first row (REP1, say it once). */
export interface BarRow { key: string; label: string; a: number; b: number; aText: string; bText: string; tight?: boolean; note?: string; spoken: string; group?: string }

/**
 * `level` (UX-32 §5, POL6: "a year flagged below 1.25 shows its cash bar longer than its due bar, so the reader cannot see
 * why"): the due bar runs on as a thin line to where the cash must reach (the level × the due), ending in a tick, named
 * once in the key as `levelName`. The due's figure follows the tick, so the mark never crosses a figure.
 */
export function Bars(p: { title: string; aName: string; bName: string; unit: string; tightName: string; rows: BarRow[]; level?: number; levelName?: string }) {
  const lv = p.level && p.level > 0 ? p.level : undefined;
  const most = Math.max(1, ...p.rows.flatMap((r) => [r.a, r.b * (lv ?? 1)]));
  // Say it once (REP1): past three amber rows, the amber's name stands once in the key, as on paper (`tightInKey`).
  const keyed = p.rows.filter((r) => r.tight).length > 3;
  // The longest bar leaves room for its figure; a bar never shorter than a sliver, so a small amount still shows.
  const width = (n: number) => ({ width: `max(3px, calc((100% - var(--spacing) * 14) * ${Math.max(0, n) / most}))` });
  return <figure data-testid="bars" class="m-0">
    <figcaption class="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-muted">
      <span class="sr-only">{p.title}, {p.unit}.</span>
      <span aria-hidden="true" class="inline-flex items-center gap-1.5"><span class="h-2 w-4 rounded-sm bg-ink" />{p.aName}</span>
      <span aria-hidden="true" class="inline-flex items-center gap-1.5"><span class="h-2 w-4 rounded-sm bg-ink-muted/45" />{p.bName}</span>
      {lv && p.levelName && <span aria-hidden="true" data-testid="bars-level-key" class="inline-flex items-center gap-1.5"><span class="h-px w-3 bg-ink/60" /><span class="-ml-1.5 h-3 w-0.5 rounded-full bg-ink" />{p.levelName}</span>}
      {keyed && <span aria-hidden="true" class="inline-flex items-center gap-1.5 font-semibold text-warn"><span class="h-3 w-4 rounded-sm bg-warn-tint ring-1 ring-warn/40" />{p.tightName}</span>}
      <span aria-hidden="true" class="ml-auto">{p.unit}</span>
    </figcaption>
    <ul class="mt-1.5 space-y-0.5">
      {p.rows.map((r, i) => [r.group && r.group !== p.rows[i - 1]?.group ? <li key={`g-${r.group}`} aria-hidden="true" class="pt-1 pl-1.5 text-sm font-semibold text-ink">{r.group}</li> : null, <li key={r.key} data-testid={`bar-${r.key}`} aria-label={r.spoken}
        class={`grid grid-cols-[calc(var(--spacing)*19)_1fr] items-center gap-x-2 rounded-control py-px pr-1 ${r.tight ? 'bg-warn-tint' : ''}`}>
        <span aria-hidden="true" class="pl-1.5 text-sm leading-4.25 text-ink tabular-nums">{r.label}
          {((r.tight && !keyed) || r.note) && <span class={`block ${r.tight && !keyed ? 'font-semibold text-warn' : 'text-ink-muted'}`}>{r.tight && !keyed ? p.tightName : r.note}</span>}
        </span>
        <span aria-hidden="true" class="grid">
          <span class="flex h-4.25 items-center gap-1.5"><span class="h-2 rounded-sm bg-ink motion-safe:transition-[width] motion-safe:duration-300" style={width(r.a)} />
            <span class="text-sm leading-none font-semibold text-ink tabular-nums">{r.aText}</span></span>
          <span class="flex h-4.25 items-center gap-1.5">{lv
            ? <span data-testid={`bar-${r.key}-need`} class="flex h-full items-center motion-safe:transition-[width] motion-safe:duration-300" style={width(r.b * lv)}>
              <span class="h-2 shrink-0 rounded-sm bg-ink-muted/45" style={{ width: `${100 / lv}%` }} /><span class="h-px flex-1 bg-ink/60" /><span class="h-3 w-0.5 shrink-0 rounded-full bg-ink" /></span>
            : <span class="h-2 rounded-sm bg-ink-muted/45 motion-safe:transition-[width] motion-safe:duration-300" style={width(r.b)} />}
            <span class="text-sm leading-none text-ink-muted tabular-nums">{r.bText}</span></span>
        </span>
      </li>])}
    </ul>
  </figure>;
}
