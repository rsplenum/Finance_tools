/**
 * If things go worse, one ladder for every tool (SUBS4; docs/TWINS.md "If things go worse": the DSCR's bank tests and the
 * project report's What if were one block said two ways). The case as it stands on top, then each case the engine works
 * again, and the scenarios the user keeps: every one a bar of its lowest DSCR on the level scale (`levelScale`, the same
 * as the year bars), the benchmark one marigold line down every row, the lowest figure large at the end with ✓ or ✗.
 * Under the label a line says what it misses or its average, so a row reads alone; a tool adds its own slot under the bar
 * (the report's room gauge). Figures are the engine's, handed in as text; only each bar's share of the scale is worked
 * out here.
 */
import type { ComponentChildren } from 'preact';
import { Mark } from '../dscr/Pictures';
import { verdictWords } from '../verdict';
import { levelScale } from './Levels';

export interface CaseLine {
  /** The row's test id, kept from each tool's own (`lender-price`, `rep-whatif-sales`). */
  testid: string;
  label: string;
  /** The line under the label: its average, or what it misses. */
  said: ComponentChildren;
  /** The lowest DSCR the bar draws, and as shown. */
  n: number;
  text: string;
  /** Falls short: the bar, the line under the label and the figure in the warning colour. */
  short: boolean;
  /** The line under the label alone in the warning colour: a case whose bar meets but which misses another benchmark. */
  saidShort?: boolean;
  /** ✓ or ✗ beside the figure, when the case has a verdict of its own. */
  meets?: boolean;
  /** The case as it stands (the first row), in heavier ink. */
  own?: boolean;
  /** A small figure under the large one (the report's average DSCR). */
  side?: ComponentChildren;
  /** Under the bar: the tool's own slot (the report's room gauge). */
  more?: ComponentChildren;
  /** `data-verdict` for the checks: 'meets' or 'misses'. */
  verdict?: 'meets' | 'misses';
  /** Not worked out yet (a scenario with a box to fix, O17's walk): the row stays in its place, with no bar, a dash for
   * the figure and `said` naming what to fix. */
  pending?: boolean;
}

/** One bar scale for every row: the level scale when a benchmark is set, else straight from 0 to a little past the highest. */
function scaleOf(level: number | undefined, ns: number[]) {
  if (level !== undefined && Number.isFinite(level) && level > 0) {
    const s = levelScale(level, ns);
    return { at: s.at, mark: s.line };
  }
  const top = Math.max(1, ...ns.filter(Number.isFinite)) * 1.12;
  return { at: (n: number) => `${Math.min(100, (Math.max(0, n) / top) * 100)}%`, mark: undefined };
}

export function Cases({ lines, level, keyText, large = false, testid }: {
  lines: CaseLine[];
  /** The benchmark the bars stand against, when set. */
  level?: number;
  /** The line under the ladder naming the marigold line. */
  keyText?: string;
  /** The DSCR's band: more room between rows. */
  large?: boolean;
  testid?: string;
}) {
  if (!lines.length) return null;
  const { at, mark } = scaleOf(level, lines.filter((x) => !x.pending && Number.isFinite(x.n)).map((x) => x.n));
  return <>
    {/* One figure column for every row (O20's review of d7c1cd9: each row sized its own, so the track and the benchmark's
        line moved from row to row, x=257, 265, 253 at 1440): the rows share the list's columns (subgrid), the widest figure
        sets the column, and the bars compare. */}
    <ul data-testid={testid} data-settle data-grow class={`${large ? 'mt-6' : 'mt-3'} grid max-w-2xl grid-cols-[minmax(0,1fr)_auto] gap-x-4 divide-y divide-line/60`}>
      {lines.map((x, i) => <li key={x.testid} data-testid={x.testid} data-verdict={x.verdict} data-pending={x.pending ? '' : undefined} style={{ '--i': i }} class="col-span-2 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-4 py-3 supports-[grid-template-columns:subgrid]:grid-cols-subgrid">
        <div class="min-w-0">
          {/* The name on one line, an ellipsis past the room and the whole name on hover (O19's walk, 30-11-2026: a 40-letter
              name took three lines at 390); the line under it wraps. */}
          <p class={`text-base leading-tight [overflow-wrap:anywhere] ${x.own ? 'font-semibold text-ink' : 'text-ink'}`}><span data-case-label class="block truncate" title={x.label}>{x.label}</span><span class="sr-only">: </span>
            <span class={`mt-0.5 block text-sm tabular-nums ${x.short || x.saidShort || x.pending ? 'text-bad' : 'text-ink-muted'}`}>{x.said}</span></p>
          <div aria-hidden="true" class="relative mt-2 h-2.5 rounded-full bg-ink/6">
            {!x.pending && <span data-bar class={`absolute inset-y-0 left-0 rounded-full ${x.short ? 'bg-bad' : x.own ? 'bg-ink' : 'bg-ink/45'}`} style={{ width: at(x.n), '--i': i }} />}
            {level !== undefined && Number.isFinite(level) && <span data-mark class="absolute -inset-y-1.5 w-[3px] -translate-x-1/2 rounded-full bg-marigold shadow-[0_0_0_2px_var(--canvas)]" style={{ left: mark ?? at(level), '--i': lines.length + 2 }} />}
          </div>
          {x.more}
        </div>
        <span class="flex flex-col items-end leading-none">
          <span class="flex items-baseline gap-1.5 whitespace-nowrap">
            {/* Only a miss is marked (UX-32 §4, POL4): a ✓ on every row that holds said what the key under the ladder says
                once; a screen reader still hears each row's verdict. */}
            {(x.meets !== undefined || x.saidShort) && (x.meets && !x.saidShort
              ? <span class="sr-only">; {verdictWords('benchmark', 1, 0)}</span>
              : <span class="text-bad"><span class="sr-only">; </span><Mark ok={false} small /><span class="sr-only">{verdictWords('benchmark', 1, 1)}</span></span>)}
            {x.pending ? <span class="figure text-[1.75rem] text-ink-muted"><span aria-hidden="true">—</span><span class="sr-only">not worked out yet</span></span>
              : <span class={`figure text-[1.75rem] ${x.short ? 'text-bad' : 'text-ink'}`}><span class="sr-only">lowest </span>{x.text}</span>}
          </span>
          {x.side && <span class="mt-1 text-xs whitespace-nowrap text-ink-muted tabular-nums">{x.side}</span>}
        </span>
      </li>)}
    </ul>
    {keyText && level !== undefined && Number.isFinite(level) && <p class="mt-2 flex items-center gap-2 text-sm text-ink-muted"><span aria-hidden="true" class="h-3.5 w-[3px] shrink-0 rounded-full bg-marigold" />{keyText}</p>}
  </>;
}
