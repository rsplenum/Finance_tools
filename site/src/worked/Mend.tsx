/**
 * The head of Make it work, shared by every tool that checks a DSCR (MEND1 on the project report, MEND1b on the DSCR;
 * D-UX-438, docs/design-reference/review-11/REVIEW.md "The plan" point 2): after the last answer, how many benchmarks
 * miss, then the cause drawn (the DSCR by year against the lowest year's benchmark, each failing year marked and its gap
 * drawn from the bar to the line) and one line on what drives the weakest year. Then the locks: chips a borrower holds
 * down for what they cannot change, and the plans below are worked again without them. Every figure is the engine's
 * (engine/mend.ts, read through each tool's model); nothing is worked here.
 */
import type { ComponentChildren } from 'preact';
import { levelShare } from './level-scale';
import type { Bar } from '../../../engine/mend';
import { groupRatio } from './scenarios';

/** A ratio as every tile and report prints it: two places, or four where two would put it on the wrong side of the level
 * (1.2496 against 1.25 reads 1.2496). One reading a figure: the chart once cut where the tile rounded, and a year of
 * 1.1154 read 1.11 on the chart and 1.12 on the tile and the report (Rahul, 24-12-2026). */
export const ratio = (n: number, level?: number) => { const t = n.toFixed(2); return groupRatio(level === undefined || (+t >= level) === (n >= level - 1e-9) ? t : n.toFixed(4)); };

/** The DSCR by year as bars against the level: a light wash with an ink top, a failing year in the bad tint with its gap
 * to the line dashed. `small`: a plan's copy, no words, the same scale rule. */
export interface BarCol { key: string; spoken: string; group?: string; past?: boolean }
const runOf = (cols: BarCol[], i: number) => { let k = i; while (k + 1 < cols.length && cols[k + 1].group === cols[i].group) k++; return k - i + 1; };
export function DscrBars({ bars, level, small = false, label, testid, cols, text = (n) => ratio(n, level) }: { bars: Bar[]; level: number; small?: boolean; label: string; testid?: string; cols?: BarCol[]; text?: (n: number) => string }) {
  if (!bars.length) return null;
  const { share, line } = levelShare(level, bars.map((b) => b.dscr)), h = small ? 56 : 168;
  const top = (n: number) => `${(1 - share(n)) * 100}%`, grid = { gridTemplateColumns: `repeat(${bars.length}, minmax(0, 1fr))` };
  const said = cols?.length === bars.length ? cols : undefined;
  return <figure class={small ? 'm-0 mt-2' : 'm-0 pt-5'} data-testid={testid}>
    {said?.some((c) => c.group) && <div aria-hidden="true" class="mb-3 grid gap-1.5 sm:gap-3" style={grid}>
      {said.map((c, i) => c.group && c.group !== said[i - 1]?.group
        ? <span key={c.key} data-testid="yeargroup" class="border-b border-line pb-0.5 text-xs text-ink-muted" style={{ gridColumn: `span ${runOf(said, i)}` }}>{c.group.split(':')[0]}</span> : null)}
    </div>}
    <div role="img" aria-label={said ? said.map((c) => c.spoken).join('; ') : label} class={`relative grid items-end ${small ? 'gap-1.5' : 'gap-1.5 sm:gap-3'}`}
      style={{ height: `${h}px`, ...grid }}>
      {bars.map((b, i) => {
        const miss = b.dscr < level, c = said?.[i];
        return <div key={c?.key ?? b.fy} class="relative h-full" data-testid={c ? `yearbar-${c.key}` : undefined} data-spoken={c?.spoken} data-past={c?.past || undefined}>
          {miss && <div aria-hidden="true" class="absolute inset-x-0 border-2 border-b-0 border-dashed border-bad" style={{ top: top(level), bottom: `${share(b.dscr) * 100}%` }} />}
          <div aria-hidden="true" class={`absolute inset-x-0 bottom-0 border-t-2 ${miss ? 'border-bad bg-bad/10' : c?.past ? 'border-ink-muted bg-ink/4' : 'border-ink bg-ink/8'}`} style={{ height: `${share(b.dscr) * 100}%` }} />
          {!small && <span class={`absolute inset-x-0 text-center text-xs font-medium num ${miss ? 'text-bad' : 'text-ink'}`} style={{ bottom: `calc(${Math.max(share(b.dscr), miss ? line : 0) * 100}% + 4px)` }}>{text(b.dscr)}</span>}
        </div>;
      })}
      <div aria-hidden="true" class="pointer-events-none absolute inset-x-0 border-t border-ink" style={{ top: `${(1 - line) * 100}%` }} />
    </div>
    {!small && <div aria-hidden="true" class="mt-1 grid gap-1.5 sm:gap-3" style={{ gridTemplateColumns: `repeat(${bars.length}, minmax(0, 1fr))` }}>
      {bars.map((b) => <span key={b.fy} class={`text-center text-xs num ${b.dscr < level ? 'font-medium text-bad' : 'text-ink-muted'}`}>{b.fy.replace(/^20(\d\d)-(\d\d)$/, '’$1–$2')}{b.months < 12 ? '*' : ''}</span>)}
    </div>}
  </figure>;
}

/** The words a chart is read aloud by: each year's ratio, the failing ones marked. */
export const barsSaid = (bars: Bar[], level: number, text: (n: number) => string = (n) => ratio(n, level)) =>
  `DSCR by year against ${level.toFixed(2)}: ${bars.map((b) => `${b.fy} ${text(b.dscr)}${b.dscr < level ? ', below' : ''}`).join('; ')}.`;

/** `cols`, when given, one per bar: the year's key and words, and its kind said once above its run (the books' years
 * as if the loan had run, then the years ahead), so one chart holds every year the answer weighs (MEND1c). */
export interface MendHeadView { count: string; bars: Bar[]; level: number; cause?: CauseView; cols?: BarCol[]; /** The tool's own printing of a ratio, where it keeps more than the level's side (the DSCR's near edge, D-POL-66). */ text?: (n: number) => string }

/** The cause of the weakest year or stretch (Rahul, 10-12-2026, UX-41: "never write equations in paragraph form"): its
 * name in a few words, then each figure weighed on its own row, the label at the left and the figure at the right edge,
 * and what falls short under a rule; `note` says what the short is, `why` the reason in words, never two figures. */
export interface CauseRow { label: string; value: string; bad?: boolean }
export interface CauseView { head: string; rows: CauseRow[]; short?: { label: string; value: string }; note?: string; why?: string }

/** `plain`: the ledger of a figure that passes (the report's largest loan), its head without the red "Why". */
export function Cause({ c, id, plain }: { c: CauseView; id: string; plain?: boolean }) {
  const row = 'flex items-baseline justify-between gap-6 py-2';
  return <div data-testid={`${id}-mend-cause`} class="mt-5 max-w-xl text-sm">
    <p class="font-medium text-ink">{!plain && <span class="text-bad">Why: </span>}{c.head}</p>
    <dl class="mt-1">
      {c.rows.map((r) => <div key={r.label} class={`${row} border-b border-line`}>
        <dt class="text-ink-muted">{r.label}</dt><dd class={`num shrink-0 text-right ${r.bad ? 'font-medium text-bad' : 'text-ink'}`}>{r.value}</dd></div>)}
      {/* UXR1 A6: the sum is what the cash can pay, a figure, never a fault: ink, not red; red stays on a row that is short. */}
      {c.short && <div data-testid={`${id}-mend-short`} class={`${row} border-t border-ink`}>
        <dt class="font-medium text-ink">{c.short.label}</dt><dd class="num shrink-0 text-right text-base font-semibold text-ink">{c.short.value}</dd></div>}
    </dl>
    {c.note && <p class="text-xs text-ink-muted">{c.note}</p>}
    {c.why && <p class="mt-2 max-w-prose text-ink">{c.why}</p>}
  </div>;
}

/** The count, the chart and the cause: the first thing under Make it work's title. `id` prefixes the test ids
 * (`rep` on the report, `dscr` on the DSCR); `part` names what a starred year is short of. `tests`: which benchmarks
 * miss, under the count; `notes`: what the chart's years are (books, drawn, a holiday), under the cause. Said here, they
 * are said nowhere else on the answer (MEND1c: the DSCR's "Why not?" went, as it drew the same years again). */
export function MendHead({ v, id, part, tests, notes }: { v: MendHeadView; id: string; part: string; tests?: ComponentChildren; notes?: ComponentChildren }) {
  const starred = v.bars.some((b) => b.months < 12);
  return <div data-testid={`${id}-mend`} class="mt-2">
    {v.count && <p data-testid={`${id}-mend-count`} class="text-base font-medium text-ink">{v.count}</p>}
    {tests && <div class="max-w-xl">{tests}</div>}
    {v.bars.length > 0 && <div class="mend-chart mt-4 max-w-xl">
      <p class="mb-2 flex flex-wrap items-baseline justify-between gap-x-4 text-sm">
        <span class="font-medium text-ink">Cash available for the loan, year by year</span>
        <span class="text-ink-muted"><span aria-hidden="true" class="mr-1.5 inline-block w-4 border-t border-ink align-middle" />{v.level.toFixed(2)} times the loan’s payments</span>
      </p>
      <DscrBars bars={v.bars} level={v.level} label={barsSaid(v.bars, v.level, v.text)} testid={`${id}-mend-chart`} cols={v.cols} text={v.text} />
      {starred && <p class="mt-1 text-xs text-ink-muted">* {part}</p>}
    </div>}
    {v.cause && <Cause c={v.cause} id={id} />}
    {notes && <div class="ans-note mt-2 max-w-prose space-y-1">{notes}</div>}
  </div>;
}

/** The locks as rows of one width (UX-41.3, symmetry): the words at the left, a switch at the right edge, parted by
 * hairlines as the plans' table under them is; a tap holds that side (aria-pressed), and the plans are worked again. */
export function Locks<L extends string>({ id, words, on, set }: { id: string; words: Record<L, string>; on: L[]; set: (l: L[]) => void }) {
  return <div data-testid={`${id}-locks`} class="mt-6">
    <p id={`${id}-locks-h`} class="text-sm font-medium text-ink">Keep these fixed</p>
    <div role="group" aria-labelledby={`${id}-locks-h`} class="mt-2 max-w-xl border-t border-line">
      {(Object.keys(words) as L[]).map((l) => {
        const pressed = on.includes(l);
        return <button key={l} type="button" data-testid={`${id}-lock-${l}`} aria-pressed={pressed}
          class="group flex min-h-12 w-full items-center justify-between gap-6 border-b border-line py-2 text-left text-sm text-ink"
          onClick={() => set(pressed ? on.filter((x) => x !== l) : [...on, l])}>
          <span>{words[l]}</span>
          <span aria-hidden="true" class={`relative h-6 w-10 shrink-0 rounded-full border transition-colors motion-reduce:transition-none ${pressed ? 'border-ink bg-ink' : 'border-edge bg-field group-hover:border-ink'}`}>
            <span class={`absolute top-0.5 size-4 rounded-full transition-[left] motion-reduce:transition-none ${pressed ? 'left-[1.125rem] bg-canvas' : 'left-0.5 bg-ink-muted'}`} /></span></button>;
      })}
    </div>
  </div>;
}
