/** The bars of the rule calculators (Gate 2): amounts on one scale, a ratio against its level, and a limit split into the
 * bank's part and the owner's. Light washes, the words beside them, so nothing is cut off on a phone. */
import { rs } from './calc-parts';

const whole = (n: number) => rs(Math.round(n));
const HATCH = 'repeating-linear-gradient(135deg,transparent 0 5px,color-mix(in srgb,var(--color-bad) 35%,transparent) 5px 6px)';
const WASH = { cash: 'bg-good-tint', interest: 'bg-accent/20', principal: 'bg-marigold/30', plain: 'bg-ink/10' } as const;
export type Wash = keyof typeof WASH;
export interface Part { name: string; value: number; wash: Wash }

/** One amount, or a stack of them, drawn on a shared scale with its name and total above. */
export function AmountBar({ name, parts, scale }: { name: string; parts: Part[]; scale: number }) {
  const total = parts.reduce((a, p) => a + Math.max(0, p.value), 0);
  return (
    <div>
      <p class="flex flex-wrap items-baseline justify-between gap-x-4 text-sm"><span class="text-ink-muted">{name}</span><span class="font-medium text-ink tabular-nums">{whole(total)}</span></p>
      <div class="mt-1 flex h-5" aria-hidden="true">
        {parts.map((p, i) => <div key={p.name} class={`h-full border-y border-r border-ink/25 ${i === 0 ? 'rounded-l-md border-l' : ''} ${i === parts.length - 1 ? 'rounded-r-md' : ''} ${WASH[p.wash]}`} style={{ width: `${(Math.max(0, p.value) / (scale || 1)) * 100}%` }} />)}
      </div>
      {parts.length > 1 && <p class="mt-1 flex flex-wrap gap-x-4 text-xs text-ink-muted tabular-nums">{parts.map((p) => (
        <span key={p.name} class="inline-flex items-center gap-1.5"><span class={`h-2.5 w-2.5 rounded-sm border border-ink/25 ${WASH[p.wash]}`} aria-hidden="true" />{p.name} {whole(p.value)}</span>
      ))}</p>}
    </div>
  );
}

/** One ratio against its level: the bar, a mark where the level stands, red where it falls short. */
export function RatioBar({ name, said, shown, value, level, scale }: { name: string; said?: string; shown: string; value: number; level: number; scale: number }) {
  const w = (n: number) => `${Math.min(100, (Math.max(0, n) / scale) * 100)}%`, short = value < level - 1e-9;
  return (
    <div>
      <p class="flex items-baseline justify-between gap-x-4 text-sm">
        <span class="text-ink">{name}{said && <span class="text-ink-muted tabular-nums"> {said}</span>}</span>
        <span class={`font-semibold tabular-nums ${short ? 'text-bad' : 'text-ink'}`}>{shown}</span>
      </p>
      <div class="relative mt-1 h-5" aria-hidden="true">
        <div class={`h-full rounded-md border ${short ? 'border-bad/60 bg-bad-tint' : 'border-ink/25 bg-good-tint'}`} style={{ width: w(value) }} />
        <div class="absolute -inset-y-1 border-l-2 border-dashed border-ink/60" style={{ left: w(level) }} />
      </div>
    </div>
  );
}

/** One way to size a limit, to scale: what it starts from (the need or the gap), split into what the bank lends and the
 * owner's part; inside the owner's part, the net working capital and, hatched, what it falls short of the margin. */
export function MethodBar({ title, base, limit, own, nwc, short, scale, note }: { title: string; base: number; limit: number; own: number; nwc: number; short: number; scale: number; note?: string }) {
  const w = (n: number) => `${(Math.max(0, n) / scale) * 100}%`, hatched = Math.min(short, own), covered = own - hatched;
  return (
    <figure class="mt-5">
      <figcaption class="flex flex-wrap items-baseline justify-between gap-x-4 text-sm">
        <span class="font-medium text-ink">{title}</span>
        <span class="text-ink-muted tabular-nums">{note ?? whole(base)}</span>
      </figcaption>
      <div class={`mt-2 flex h-6 overflow-hidden rounded-full border border-line ${note ? 'opacity-50' : ''}`} aria-hidden="true">
        <div class="h-full bg-accent/15" style={{ width: w(limit) }} />
        <div class="h-full border-l-2 border-canvas bg-marigold/30" style={{ width: w(covered) }} />
        {hatched > 0 && <div class="h-full border-l border-bad bg-bad-tint" style={{ width: w(hatched), backgroundImage: HATCH }} />}
      </div>
      <p class="mt-1.5 flex flex-wrap gap-x-5 gap-y-1 text-sm tabular-nums">
        <span><span class="text-ink-muted">Bank finance </span><span class="font-medium text-ink">{whole(limit)}</span></span>
        <span><span class="text-ink-muted">Margin money </span><span class="font-medium text-ink">{whole(own)}</span></span>
        {short > 0 && <span class="font-medium text-bad">{hatched < own ? `${whole(hatched)} of it not covered by net working capital` : 'none of it covered by net working capital'}</span>}
        {short <= 0 && nwc > 0 && <span class="text-ink-muted">covered by net working capital</span>}
      </p>
    </figure>
  );
}
