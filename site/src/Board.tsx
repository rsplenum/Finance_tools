/**
 * The board (D-UX-51, D-UX-52), shared by the project report and the CMA: each ratio a row against its level, each
 * lever's card worked alone (the slider in the plan is Make it work's, site/src/MakeItWork.tsx). Test ids carry the
 * page's prefix (`rep`, `cma`).
 * Words and figures come from board-model.ts and the page's own model; none is worked out here.
 */
import type { ComponentChildren } from 'preact';
import { partNote, type BenchmarkField, type CheckRow, type ViableLine } from './board-model';
import { bound } from './doc/doc';
import { BUTTON, HINT, TextField, yearsIn } from './fields';

const MUTED = 'text-ink-muted';
const INK = { meets: 'text-good', misses: 'text-bad', wait: MUTED } as const;

/** One ratio as a row of the benchmark table: its name and benchmark on the left, its worst year on the right (GFX1: eight
 * bars, five of them off the scale with their benchmark lines all at the middle, told less than the figures beside them).
 * Only a miss says its verdict on screen; a reader is told on every row. Under it the rupees its worst year is short, from
 * the engine; `children`, the row's own link. */
export function Bar({ c, pre = 'rep', plain, children }: { c: CheckRow; pre?: string;
  /** Its name in plain words, said first, the banker's after. */
  plain?: string; slim?: boolean; children?: ComponentChildren }) {
  return <li data-testid={`${pre}-check-${c.id}`} class="py-2">
    <div class="flex items-baseline justify-between gap-4">
      <p class="min-w-0 text-sm text-ink">{plain ?? c.label}{plain && <span class={`text-xs ${MUTED}`}> · {c.label}</span>}
        <span class={`block text-xs num ${MUTED}`}>{targetOf(c)}</span></p>
      <p class={`max-w-[55%] text-right text-sm num text-balance ${c.near ? 'text-warn' : INK[c.verdict]}`}>{c.verdict === 'misses' ? (c.near ? 'Near: ' : 'Misses: ') : c.verdict === 'meets' ? <span class="sr-only">Meets: </span> : ''}{c.worst}</p>
    </div>
    {c.short && <p data-testid={`${pre}-short-${c.id}`} class="text-sm font-medium text-bad">{c.short}</p>}
    {children}
  </li>;
}

/** The ratio's benchmark as a bound (RC-4, REP1): "≥ 1.25"; the user's own with its default (BEN1). */
export const targetOf = (c: CheckRow) =>
  c.byDefault === undefined ? bound(c.level) : `yours ${bound(c.level)} (default ${c.byDefault}${c.looser ? ', looser than a bank may accept' : ''})`;

/** The ratios as one table under a head the rows line up under (docs/DESIGN.md "Say it once"). How many meet is the verdict's to say, above it (CUT1). */
export function Checks({ checks, pre, plain }: { checks: CheckRow[]; pre: string; plain?: (c: CheckRow) => string | undefined }) {
  return <>
    <div aria-hidden="true" class={`mt-3 flex justify-between gap-3 border-b border-line pb-1.5 text-xs font-medium ${MUTED}`}><span>Ratio, against its benchmark</span><span>Worst year</span></div>
    <ul data-testid={`${pre}-checks`} class="divide-y divide-line border-b border-line">{checks.map((c) => <Bar key={c.id} c={c} pre={pre} plain={plain?.(c)} />)}</ul>
    {partNote(checks) && <p data-testid={`${pre}-checks-key`} class={`mt-1 text-xs ${MUTED}`}>{partNote(checks)}</p>}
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
  return <li data-testid={`${pre}-viable-${l.id}`} class="rounded-lg border border-line p-3 new:bg-field">
    <div class="flex items-baseline justify-between gap-2">
      <span class="font-medium text-ink">{l.head}</span>
      {l.move && <span data-testid={`${pre}-move-${l.id}`} class="shrink-0 text-lg font-semibold num text-ink">{l.move}</span>}
    </div>
    {l.bars && <div class="mt-1 space-y-1 text-xs num">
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
    <p class="mt-1.5 text-sm text-ink">{alone && <span class={MUTED}>Alone: </span>}<span data-testid={`${pre}-text-${l.id}`}>{yearsIn(l.text)}</span></p>
    {l.note && <p class={`mt-0.5 text-sm ${MUTED}`}>{l.note}</p>}
  </>;
}
