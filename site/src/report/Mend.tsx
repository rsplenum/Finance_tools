/**
 * The head of Make it work (MEND1, D-UX-438; docs/design-reference/review-11/REVIEW.md, "The plan", point 2): after the
 * last answer, how many benchmarks miss, then the cause drawn: the DSCR by year against the lowest year's benchmark,
 * each failing year marked and its gap drawn from the bar to the line, and one line on what drives the weakest year.
 * Then the locks: a borrower who cannot bring more money, or will not move sales or the loan's terms, holds them, and the
 * plans and the sliders are worked again without them. Every figure is the engine's (engine/mend.ts through
 * model.ts `mendOf`); nothing is worked here.
 */
import { levelShare } from '../worked/level-scale';
import type { Bar, LockId } from '../../../engine/mend';
import type { MendView } from './model';

/** The locks in the borrower's words (engine/mend.ts LOCKS holds the moves each one stops). */
export const LOCK_WORDS: Record<LockId, string> = {
  money: 'I cannot bring more money',
  sales: 'Sales stay as typed',
  terms: 'The loan’s terms stay as asked',
};
/** The sliders each lock hides (engine/plan.ts's levers): held at the figures as typed. */
export const LOCK_LEVERS: Record<LockId, string[]> = { money: ['promoters', 'unsecured', 'wc'], sales: ['sales'], terms: ['moratorium', 'instalments'] };

export const ratio = (n: number) => (Math.floor(n * 100 + 1e-9) / 100).toFixed(2);

/** The DSCR by year as bars against the level: a light wash with an ink top, a failing year in the bad tint with its gap
 * to the line dashed. `small`: a plan card's copy, no words, the same scale rule. */
export function DscrBars({ bars, level, small = false, label }: { bars: Bar[]; level: number; small?: boolean; label: string }) {
  if (!bars.length) return null;
  const { share, line } = levelShare(level, bars.map((b) => b.dscr)), h = small ? 56 : 168;
  const top = (n: number) => `${(1 - share(n)) * 100}%`;
  return <figure class={small ? 'm-0 mt-2' : 'm-0 pt-5'} data-testid={small ? undefined : 'rep-mend-chart'}>
    <div role="img" aria-label={label} class={`relative grid items-end gap-1.5 ${small ? '' : 'sm:gap-3'}`}
      style={{ height: `${h}px`, gridTemplateColumns: `repeat(${bars.length}, minmax(0, 1fr))` }}>
      {bars.map((b) => {
        const miss = b.dscr < level;
        return <div key={b.fy} class="relative h-full">
          {miss && <div aria-hidden="true" class="absolute inset-x-0 rounded-t-[3px] border-2 border-b-0 border-dashed border-bad" style={{ top: top(level), bottom: `${share(b.dscr) * 100}%` }} />}
          <div aria-hidden="true" class={`absolute inset-x-0 bottom-0 rounded-t-[3px] border-t-2 ${miss ? 'border-bad bg-bad/10' : 'border-ink bg-ink/8'}`} style={{ height: `${share(b.dscr) * 100}%` }} />
          {!small && <span class={`absolute inset-x-0 text-center text-xs font-medium num ${miss ? 'text-bad' : 'text-ink'}`} style={{ bottom: `calc(${Math.max(share(b.dscr), miss ? line : 0) * 100}% + 4px)` }}>{ratio(b.dscr)}</span>}
        </div>;
      })}
      <div aria-hidden="true" class="pointer-events-none absolute inset-x-0 border-t border-ink" style={{ top: `${(1 - line) * 100}%` }} />
    </div>
    {!small && <div aria-hidden="true" class="mt-1 grid gap-1.5 sm:gap-3" style={{ gridTemplateColumns: `repeat(${bars.length}, minmax(0, 1fr))` }}>
      {bars.map((b) => <span key={b.fy} class={`text-center text-xs num ${b.dscr < level ? 'font-medium text-bad' : 'text-ink-muted'}`}>{b.fy.replace(/^20(\d\d)-(\d\d)$/, '’$1–$2')}{b.months < 12 ? '*' : ''}</span>)}
    </div>}
  </figure>;
}

/** The count, the chart and the cause: the first thing under Make it work's title. */
export function MendHead({ v }: { v: MendView }) {
  const misses = v.bars.filter((b) => b.dscr < v.level);
  const part = v.bars.some((b) => b.months < 12);
  const said = `DSCR by year against ${v.level.toFixed(2)}: ${v.bars.map((b) => `${b.fy} ${ratio(b.dscr)}${b.dscr < v.level ? ', below' : ''}`).join('; ')}.`;
  return <div data-testid="rep-mend" class="mt-2">
    <p data-testid="rep-mend-count" class="text-base font-medium text-ink">{v.count}</p>
    {v.bars.length > 0 && <div class="mend-chart mt-4 max-w-xl">
      <p class="mb-2 flex flex-wrap items-baseline justify-between gap-x-4 text-sm">
        <span class="font-medium text-ink">Cash for the loan, year by year</span>
        <span class="text-ink-muted"><span aria-hidden="true" class="mr-1.5 inline-block w-4 border-t border-ink align-middle" />{v.level.toFixed(2)} times the loan’s payments</span>
      </p>
      <DscrBars bars={v.bars} level={v.level} label={said} />
      {part && <p class="mt-1 text-xs text-ink-muted">* A part year of sales.</p>}
    </div>}
    {v.cause && <p data-testid="rep-mend-cause" class="mt-3 max-w-prose text-sm text-ink">
      {misses.length > 0 && <b class="font-medium text-bad">Why: </b>}{v.cause} {v.worst}</p>}
  </div>;
}

/** The locks as chips that hold down (aria-pressed): a tap holds that side, and the plans below are worked again. */
export function Locks({ on, set }: { on: LockId[]; set: (l: LockId[]) => void }) {
  return <div data-testid="rep-locks" class="mt-6">
    <p id="rep-locks-h" class="text-sm font-medium text-ink">Hold what you cannot change</p>
    <div role="group" aria-labelledby="rep-locks-h" class="mt-2 flex flex-wrap gap-2">
      {(Object.keys(LOCK_WORDS) as LockId[]).map((id) => {
        const pressed = on.includes(id);
        return <button key={id} type="button" data-testid={`rep-lock-${id}`} aria-pressed={pressed}
          class={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm ${pressed ? 'border-ink bg-ink text-canvas' : 'border-edge bg-field text-ink hover:border-ink'}`}
          onClick={() => set(pressed ? on.filter((x) => x !== id) : [...on, id])}>
          <span aria-hidden="true" class="text-xs">{pressed ? '●' : '○'}</span>{LOCK_WORDS[id]}</button>;
      })}
    </div>
  </div>;
}
