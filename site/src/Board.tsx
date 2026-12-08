/**
 * The board (D-UX-51, D-UX-52), shared by the project report and the CMA: each ratio as a bar against its level, each
 * lever's card worked alone (the slider in the plan is Make it work's, site/src/MakeItWork.tsx). Test ids carry the
 * page's prefix (`rep`, `cma`).
 * Words and figures come from board-model.ts and the page's own model; none is worked out here.
 */
import type { ComponentChildren } from 'preact';
import type { BenchmarkField, CheckRow, ViableLine } from './board-model';
import { bound } from './doc/doc';
import { BUTTON, HINT, TextField } from './fields';

const MUTED = 'text-ink-muted';
const INK = { meets: 'text-good', misses: 'text-bad', wait: MUTED } as const;

/** One ratio as a bar against its level (MV2b): the track runs from nil to twice the level, so the level is the line at the
 * middle; a bar at the end of the track is drawn broken at its end, so 3.62 and 2.51 are not read as one (report finding 11),
 * the words said once in the list's key (`Checks`, REP1: "off the scale" stood under four bars of eight). Only a miss says
 * its verdict on screen; a reader is told on every row. Under it the rupees its worst year is short, from the engine; `children`, the row's own link (the report's
 * collateral). */
export function Bar({ c, pre = 'rep', plain, slim, children }: { c: CheckRow; pre?: string;
  /** Its name in plain words, said first, the banker's after (the report's Check step). */
  plain?: string;
  /** No drawn bar, the words alone: a check met beside ones that miss, so the eye goes to the misses (CHECK1). */
  slim?: boolean; children?: ComponentChildren }) {
  const off = c.verdict !== 'wait' && c.bar >= 100;
  return <li data-testid={`${pre}-check-${c.id}`} class="py-1.5">
    <p class="text-sm text-ink">{plain ?? c.label}{plain && <span class={`text-xs ${MUTED}`}> · {c.label}</span>}</p>
    {!slim && <div aria-hidden="true" class="relative mt-1 h-3 rounded-full bg-surface">
      {/* The bar in ink, the benchmark the one line (UX7, D-UX-104); a miss's gap to the line dashed, never coloured: the
          words under it say meets or misses. */}
      <div class={`h-3 rounded-full ${c.verdict === 'wait' ? 'bg-line' : 'bg-ink-muted'}`} style={{ width: `${c.verdict === 'misses' ? Math.min(Math.max(c.bar, 3), 50) : c.bar}%` }} />
      {c.verdict === 'misses' && <div data-testid={`${pre}-gap-${c.id}`} class="absolute inset-y-0 rounded-full border-2 border-dashed border-ink-muted"
        style={{ left: `${Math.min(Math.max(c.bar, 3), 50)}%`, width: `${Math.abs(Math.max(c.bar, 3) - 50)}%` }} />}
      <div class="absolute -inset-y-1 left-1/2 w-0.5 bg-ink" />
      {off && <div data-testid={`${pre}-off-${c.id}`} class="absolute inset-y-0 right-2.5 flex gap-0.5"><span class="h-3 w-0.5 skew-x-[-20deg] bg-canvas" /><span class="h-3 w-0.5 skew-x-[-20deg] bg-canvas" /></div>}
    </div>}
    <div class="mt-0.5 flex items-baseline justify-between gap-3">
      <p class="text-sm"><span class={`tabular-nums ${INK[c.verdict]}`}>{c.verdict === 'misses' ? 'Misses: ' : c.verdict === 'meets' ? <span class="sr-only">Meets: </span> : ''}{c.worst}</span>
        <span class={`text-xs ${MUTED}`}> · {targetOf(c)}{c.at === 'most' && !slim ? ', a shorter bar is better' : ''}</span>{off && <span class="sr-only">, off the scale</span>}</p>
    </div>
    {c.short && <p data-testid={`${pre}-short-${c.id}`} class="text-sm font-medium text-bad">{c.short}</p>}
    {children}
  </li>;
}

/** The bar's benchmark as a bound (RC-4, REP1): "≥ 1.25", the word "benchmark" said once in the list's key; the user's own
 * with its default (BEN1). */
export const targetOf = (c: CheckRow) =>
  c.byDefault === undefined ? bound(c.level) : `yours ${bound(c.level)} (default ${c.byDefault}${c.looser ? ', looser than a bank may accept' : ''})`;

/** The ratios as bars under one key (REP1, docs/DESIGN.md "Say it once"): what the line is, and "off the scale", said once. */
export function Checks({ checks, pre, plain }: { checks: CheckRow[]; pre: string; plain?: (c: CheckRow) => string | undefined }) {
  const judged = checks.filter((c) => c.verdict !== 'wait'), meet = judged.length > 0 && judged.every((c) => c.verdict === 'meets');
  const off = checks.some((c) => c.verdict !== 'wait' && c.bar >= 100);
  const all = meet && judged.length === checks.length ? (checks.length === 1 ? 'It meets its benchmark' : checks.length === 2 ? 'Both meet their benchmark' : `All ${checks.length} meet their benchmark`) : '';
  return <>
    <p data-testid={`${pre}-checks-key`} class={`mt-1 text-xs ${MUTED}`}>{all ? `${all}, the line across each bar` : 'The line across each bar is its benchmark'}{off ? '; a bar broken at its end runs off the scale' : ''}.</p>
    <ul class="mt-1 divide-y divide-line">{checks.map((c) => <Bar key={c.id} c={c} pre={pre} plain={plain?.(c)} />)}</ul>
  </>;
}

/** Change the benchmarks (BEN1, D-UX-101): closed under the card, never on the default path (D-UX-12), a field per ratio
 * filled with its default and tinted once changed (OR4), and Reset to defaults. */
export function Benchmarks({ fields, set, reset, pre }: { fields: BenchmarkField[]; set: (id: string, t: string) => void; reset: () => void; pre: string }) {
  const changed = fields.some((f) => f.value.trim());
  return <details id="benchmarks" data-testid={`${pre}-benchmarks`} open={changed || undefined} class="mt-3">
    <summary class="cursor-pointer text-sm font-medium text-link underline underline-offset-4">Change the benchmarks</summary>
    <p class={HINT}>Each bank sets its own: change only the ones yours sets.</p>
    <div class="mt-2 grid gap-3 sm:grid-cols-2">{fields.map((f) => <TextField key={f.id} id={`fld-bm-${f.id}`} label={f.label} hint={f.hint}
      value={f.value} byDefault={f.byDefault} keepBlank onCommit={(t) => set(f.id, t)} inputMode="decimal" said={f.error} invalid={!!f.error} />)}</div>
    {changed && <button type="button" data-testid={`${pre}-benchmarks-reset`} class={`mt-3 ${BUTTON}`} onClick={reset}>Reset to defaults</button>}
  </details>;
}

/** A lever on the board: how far it moves, now against needed, and the ratios it brings to their level. */
export function Lever({ l, pre = 'rep' }: { l: ViableLine; pre?: string }) {
  const most = l.bars ? Math.max(l.bars.now, l.bars.to, 1e-9) : 1, w = (x: number) => `${Math.max(0, (x / most) * 100)}%`;
  return <li data-testid={`${pre}-viable-${l.id}`} class="rounded-lg border border-line p-3 new:border-0 new:bg-surface">
    <div class="flex items-baseline justify-between gap-2">
      <span class="font-medium text-ink">{l.head}</span>
      {l.move && <span data-testid={`${pre}-move-${l.id}`} class="shrink-0 text-lg font-semibold tabular-nums text-ink">{l.move}</span>}
    </div>
    {l.bars && <div class="mt-1 space-y-1 text-xs tabular-nums">
      {[['Now', l.bars.now, l.bars.nowText, 'bg-ink-muted'], ['Needed', l.bars.to, l.bars.toText, 'bg-ink']].map(([k, x, t, tone]) =>
        <div key={k as string} class="flex items-center gap-2">
          <span class={`w-14 shrink-0 ${MUTED}`}>{k}</span>
          <div aria-hidden="true" class="h-2.5 flex-1 rounded-full bg-surface"><div class={`h-2.5 rounded-full ${tone}`} style={{ width: w(x as number) }} /></div>
          <span class="w-24 shrink-0 text-right text-ink">{t}</span>
        </div>)}
    </div>}
    <Said l={l} pre={pre} />
  </li>;
}

/** What MV2b's board says of a lever worked alone: within reach or not, the ratios it meets and leaves, in words. */
export function Said({ l, alone, pre = 'rep' }: { l: ViableLine; alone?: boolean; pre?: string }) {
  return <>
    {l.reach && <p data-testid={`${pre}-reach-${l.id}`} class={`mt-1.5 text-sm font-medium ${l.reach.out ? 'text-bad' : 'text-warn'}`}>{l.reach.text}</p>}
    {(l.fixes.length > 0 || l.still.length > 0) && <ul class="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs">
      {alone && <li class={`py-0.5 ${MUTED}`}>Alone:</li>}
      {l.fixes.map((f) => <li key={f} class="py-0.5 text-good">✓ {f}</li>)}
      {l.still.map((f) => <li key={f} class="py-0.5 text-bad">✗ {f}</li>)}
    </ul>}
    <p class="mt-1.5 text-sm text-ink">{alone && <span class={MUTED}>Alone: </span>}<span data-testid={`${pre}-text-${l.id}`}>{l.text}</span></p>
    {l.note && <p class={`mt-0.5 text-sm ${MUTED}`}>{l.note}</p>}
  </>;
}
