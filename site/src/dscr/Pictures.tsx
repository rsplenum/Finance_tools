/**
 * The pictures beside the answer (PIC1, Rahul, 13-11-2026: "A picture or graphics speaks a thousand words"): a mark for
 * met or missed, and the room to move with its grid of instalments. In ink and grey: a hue only where a target is met or
 * missed (PIC2). Every figure is the engine's, as `model.ts` hands it in; nothing is worked out here.
 */
import { useEffect, useState } from 'preact/hooks';
import { rs } from '../../../engine/util';
import { keepYears } from '../fields';
import { chartFigure, chartHead, chartScale } from '../money';
import { QUIET } from '../worked/parts';
import type { Preview } from './model';
import { N } from './words';

const P = N.pic;
/** Met or missed, as a mark in the colour that says so; the words beside it always say it too. */
export const Mark = ({ ok, small }: { ok: boolean; small?: boolean }) => <svg aria-hidden="true" viewBox="0 0 20 20" class={`${small ? 'h-4 w-4' : 'h-5 w-5'} shrink-0 ${ok ? 'text-good' : 'text-bad'}`}>
  <circle cx="10" cy="10" r="9" fill="currentColor" opacity="0.16" />
  <path d={ok ? 'M6 10.5l2.6 2.6L14 7.6' : 'M7 7l6 6M13 7l-6 6'} fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
</svg>;

/**
 * Room to move, beside the ways that work (Rahul, 21-11-2026: "no repetitive communication and no confusing turn of
 * phrase"): what sets the most the figures carry, with that amount a tap away, unless the limits picture above already
 * shows it; and, where the ways that work do not already offer a longer term, the repayment as one line you can drag
 * (PAPER1e, point 11: "a lot of space is wasted … effective two way communication").
 */
export function Room({ p, longer, onAmount, onFewest, at, part }: {
  p: Preview; longer: boolean;
  /** One half alone (ANSWER2a): `amount`, only the tap that borrows the most, set under a sentence that already says it;
   * `repay`, only the repayment line. Neither: both, under their heading. */
  part?: 'amount' | 'repay'; onAmount: (n: number) => void; onFewest: (n: number) => void;
  /** The lowest DSCR and the verdict at a number of instalments, worked by the engine for the line you drag. */
  at: (n: number) => { lowest?: string; meets: boolean } | undefined;
}) {
  const l = p.largest, f = longer ? undefined : p.fewest, shown = (p.one?.limits.length ?? 0) > 1;
  const most = p.one?.amount ?? l?.most, asked = p.one?.asked ?? l?.asked;
  const less = most !== undefined && asked !== undefined && asked > most;
  const amount = !shown && l && (most !== asked || l.most === undefined), turns = f && (f.instalments !== undefined || f.fewest === undefined);
  // The shortest repayment reads only the years ahead: when the audited years or the security set the loan below the
  // amount asked, a shorter repayment would not make it work, so it is not offered.
  if (shown && p.one && asked !== undefined && p.one.amount < asked) return null;
  if (!amount && !turns) return null;
  const whole = !part;
  const borrow = amount && most !== undefined && most !== asked && (whole || most > 0) && <button type="button" data-testid="use-amount" class={`${QUIET}`} onClick={() => onAmount(most)}>{P.useAmount(rs(most))}</button>;
  if (part === 'amount') return borrow ? <p data-testid="room-amount" class="mt-2">{borrow}</p> : null;
  if (part === 'repay' && !turns) return null;
  return <section data-testid="room" aria-labelledby="dscr-room" class="mb-6 max-w-xl">
    <h3 id="dscr-room" class="text-sub font-semibold text-ink">{whole && amount ? (less ? P.less : P.room) : P.repay}</h3>
    {whole && l && amount && (most !== undefined
      ? <p data-testid="dscr-largest" class="mt-2 text-base text-ink">{keepYears(P.most(l.limit))}</p>
      : <p data-testid="dscr-largest" class="mt-2 text-base text-ink">{keepYears(l.text)}</p>)}
    {whole && borrow}
    {f && turns && (f.fewest !== undefined && f.tenure !== undefined ? <Repay f={f as Required<typeof f>} at={at} onUse={onFewest} />
      : <p data-testid="dscr-fewest" class="mt-4 text-base text-ink">{keepYears(f.text)}</p>)}
  </section>;
}

/**
 * The repayment as one line (point 11): the holiday hatched, the instalments needed in ink, the rest of your term outlined.
 * Drag the handle: the engine works the lowest year's DSCR at that many instalments, said beside the benchmark, and one
 * tap uses it. Every figure is the engine's.
 */
function Repay({ f, at, onUse }: { f: { fewest: number; now: number; per: number; tenure: number }; at: (n: number) => { lowest?: string; meets: boolean } | undefined; onUse: (n: number) => void }) {
  const step = 12 / f.per, hol = Math.max(0, f.tenure - f.fewest * step);
  const hi = Math.max(f.now, f.fewest, Math.ceil(f.fewest * 1.25)), lo = Math.max(1, Math.min(f.now, Math.floor(f.fewest * 0.6)));
  const [n, setN] = useState(f.fewest);
  useEffect(() => setN(f.fewest), [f.fewest]);
  const span = hol + hi * step, x = (m: number) => `${(m / span) * 100}%`, r = at(n), months = hol + n * step;
  const ok = r?.meets ?? n >= f.fewest;
  return <div data-testid="repay" class="mt-4">
    <p data-testid="dscr-fewest" class="text-base text-ink">{P.fewest(f.fewest, f.per, f.tenure)}</p>
    <div aria-hidden="true" class="relative mt-4 h-5 text-xs">
      <span class="absolute font-semibold whitespace-nowrap text-ink" style={{ left: x(hol + f.fewest * step), transform: `translateX(-${Math.min(100, Math.max(0, ((hol + f.fewest * step) / span) * 100))}%)` }}>{P.line.needed}</span>
    </div>
    <div aria-hidden="true" class="relative h-10">
      {hol > 0 && <span class="absolute inset-y-2 left-0 rounded-l-md border border-line bg-[repeating-linear-gradient(135deg,var(--color-line)_0_2px,transparent_2px_7px)]" style={{ width: x(hol) }} />}
      <span class="absolute inset-y-2 rounded-r-md border border-ink-muted" style={{ left: x(hol), width: x(f.now * step) }} />
      <span class={`absolute inset-y-2 rounded-r-md transition-[width] duration-150 motion-reduce:transition-none ${ok ? 'bg-ink' : 'bg-bad'}`} style={{ left: x(hol), width: x(n * step) }} />
      <span class="absolute inset-y-0 w-0.5 bg-marigold" style={{ left: x(hol + f.fewest * step) }} />
    </div>
    <div aria-hidden="true" class="relative h-5 text-xs text-ink-muted">
      {hol > 0 && <span class="absolute left-0">{P.line.holiday(hol)}</span>}
      <span class="absolute right-0">{P.line.months(span)}</span>
    </div>
    <label class="mt-2 block">
      <span class="sr-only">{P.line.drag}</span>
      <input type="range" data-testid="repay-drag" min={lo} max={hi} step={1} value={n} class="w-full accent-[var(--color-ink)]"
        onInput={(e) => setN(Number((e.currentTarget as HTMLInputElement).value))} />
    </label>
    <p data-testid="repay-at" aria-live="polite" class="mt-1 flex flex-wrap items-center gap-x-2 text-base text-ink num">
      <Mark ok={ok} small /><span>{P.line.at(n, f.per, months)}</span>{r?.lowest && <span class="text-ink-muted">{P.line.lowest(r.lowest)}</span>}
    </p>
    {n !== f.now && ok && <button type="button" data-testid="use-instalments" class={`${QUIET}`} onClick={() => onUse(n)}>{P.useFewest(months)}</button>}
  </div>;
}

/**
 * One largest loan, never two (the owner, 22-11-2026): each limit the lender reads as a bar on one scale, the lowest in
 * ink and marked as setting the loan, the amount you apply for a line across them; then, when the audited years are
 * read, each of them with this loan's EMI at the amount you apply for, a year named only when it falls below.
 */
export function Limits({ p, onAmount }: { p: Preview; onAmount: (n: number) => void }) {
  const o = p.one, v = p.sizing;
  if (!o || o.limits.length < 2 || p.blocked) return null;
  const top = Math.max(...o.limits.map((l) => l.amount), o.asked ?? 0) * 1.08 || 1, x = (n: number) => `${(n / top) * 100}%`;
  const fails = (v?.atAsked ?? []).filter((y) => !y.meets);
  // The bars in lakh or crore, the unit said once in the head (UX-43.10); a screen reader hears the full rupees.
  const s = chartScale(o.limits.map((l) => l.amount));
  return <section data-testid="limits" aria-labelledby="limits-h" class="mt-8">
    <h2 id="limits-h" class="flex items-baseline justify-between gap-x-3 text-base text-ink-muted">{P.limits.title}<span aria-hidden="true" class="shrink-0 text-xs">{chartHead(s)}</span></h2>
    <ul class="mt-3 space-y-3">
      {o.limits.map((l) => <li key={l.by} data-testid={`limit-${l.by}`} data-sets={l.by === o.by ? '' : undefined}>
        <div class="flex items-baseline justify-between gap-x-3 text-base">
          <span class={l.by === o.by ? 'font-semibold text-ink' : 'text-ink-muted'}>{P.limits.by[l.by](v?.ltv ?? '')}</span>
          <span class={`shrink-0 num ${l.by === o.by ? 'font-semibold text-ink' : 'text-ink-muted'}`}><span aria-hidden="true">{chartFigure(l.amount, s)}</span><span class="sr-only">{rs(l.amount)}</span></span>
        </div>
        <div aria-hidden="true" class="relative mt-1 h-2.5 rounded-full bg-ink/6">
          <span class={`absolute inset-y-0 left-0 rounded-full ${l.by === o.by ? 'bg-ink' : 'bg-ink/25'}`} style={{ width: x(l.amount) }} />
          {o.asked !== undefined && <span class="absolute -inset-y-1 w-0.5 bg-marigold" style={{ left: x(o.asked) }} />}
        </div>
        {l.by === o.by && <span class="mt-1 inline-block rounded-full bg-marigold/30 px-2 py-0.5 text-sm text-ink">{P.limits.sets}</span>}
      </li>)}
    </ul>
    {o.asked !== undefined && <p class="mt-3 flex items-center gap-2 text-sm text-ink-muted"><span aria-hidden="true" class="inline-block h-3 w-0.5 bg-marigold" />{P.limits.asked(rs(o.asked))}</p>}
    {o.asked !== undefined && o.amount > 0 && o.amount !== o.asked && <button type="button" data-testid="use-amount" class={`${QUIET}`} onClick={() => onAmount(o.amount)}>{P.useAmount(rs(o.amount))}</button>}
    {v?.atAsked && o.asked !== undefined && <div data-testid="at-asked" class="mt-6">
      <h3 class="text-base text-ink-muted">{P.limits.years(rs(o.asked))}</h3>
      <ul class="mt-2 grid grid-cols-3 gap-2">
        {v.atAsked.map((y) => <li key={y.fy} class={`rounded-card px-3 py-2 ${y.meets ? 'bg-surface' : 'bg-bad/10'}`}>
          <span class="block text-sm text-ink-muted">{y.fy}</span>
          <span class="flex items-center gap-1.5 text-xl font-semibold text-ink num">{y.dscr}<Mark ok={y.meets} small /></span>
        </li>)}
      </ul>
      <p class="mt-2 text-sm text-ink-muted">{fails.length ? P.limits.below(fails.map((y) => `FY ${y.fy}`), v.minimum) : P.limits.all(v.minimum)}</p>
    </div>}
    {v && <p class="mt-3 text-sm text-ink-muted">{N.size.source}</p>}
  </section>;
}
