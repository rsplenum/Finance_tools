// REV6 DEMO ONLY: never committed. Variants behind ?sch=a|b|c and ?card=a|b|c for Rahul to pick from.
import type { Line, ScheduleView, StatementView } from './model';
import { W } from './words';

export const DEMO = typeof location === 'object' ? new URLSearchParams(location.search) : undefined;

const MUTED = 'text-ink-muted';
const roll = (t: string, i: number, cls = '') => <span class="inline-flex overflow-hidden align-bottom"><span data-roll class={cls} style={{ '--i': i }}>{t}</span></span>;
const CSS = `
@media (prefers-reduced-motion: no-preference) {
  [data-card]:not([hidden]) [data-vmorph] { animation: vmorph .7s cubic-bezier(.22,1,.36,1) both; animation-delay: calc(var(--i,0)*30ms); }
  [data-card]:not([hidden]) [data-slide] { animation: slide .6s cubic-bezier(.22,1,.36,1) both; }
  [data-card]:not([hidden]) [data-pop] { animation: pop .5s cubic-bezier(.2,.9,.25,1.2) both; animation-delay: .25s; }
}
@keyframes vmorph { from { height: var(--h0); bottom: var(--b0, 0); } to { height: var(--h); bottom: var(--b, 0); } }
@keyframes slide { from { left: var(--x0); } to { left: var(--x); } }
@keyframes pop { from { transform: scale(.4); opacity: 0; } }
`;

/* ---------------- Schedule (point 4) ---------------- */
export function ScheduleDemo({ sch, v }: { sch: ScheduleView; v: string }) {
  const open = (y: ScheduleView['years'][number]) => y.months[0]?.n.opening ?? y.n.closing + y.n.principal;
  const loan = Math.max(1, open(sch.years[0]));
  const swatch = 'inline-block h-2.5 w-5 shrink-0 rounded-sm';
  const legend = <p aria-hidden="true" class="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-ink-muted">
    <span class="inline-flex items-center gap-2"><span class={`${swatch} bg-ink`} />{W.sched.repaid}</span>
    <span class="inline-flex items-center gap-2"><span class={`${swatch} bg-marigold`} />{W.sched.interest}</span>
    {v !== 'b' && <span class="inline-flex items-center gap-2"><span class={`${swatch} bg-ink/15`} />{W.sched.owed}</span>}
  </p>;
  const head = (y: ScheduleView['years'][number]) => <span class="flex items-baseline justify-between gap-3 text-base">
    <span class="font-medium tabular-nums"><span aria-hidden="true" class="mr-1.5 inline-block text-ink-muted">›</span>{y.fy}</span>
    <span class="text-sm text-ink-muted tabular-nums">{W.sched.left} <span class="figure text-lg text-ink">{y.closing}</span></span>
  </span>;
  let body;
  if (v === 'a') {
    // Each year's payments only, on their own scale; what is still owed shrinks on a hairline under them.
    const top = Math.max(1, ...sch.years.map((y) => y.n.principal + y.n.interest));
    const pc = (n: number) => `${(Math.max(0, n) / top) * 100}%`;
    body = sch.years.map((y) => <div key={y.fy} class="py-3 text-ink">
      {head(y)}
      <span aria-hidden="true" class="mt-2 flex h-4 overflow-hidden rounded-full">
        <span class="h-full bg-ink" style={{ width: pc(y.n.principal) }} />
        <span class="h-full bg-marigold" style={{ width: pc(y.n.interest) }} />
      </span>
      <span aria-hidden="true" class="mt-1.5 block h-[3px] rounded-full bg-ink/8"><span class="block h-full rounded-full bg-ink/30" style={{ width: `${(y.n.closing / loan) * 100}%` }} /></span>
      <span class="mt-1.5 flex flex-wrap gap-x-4 text-sm text-ink-muted tabular-nums">
        <span><span class="text-ink">{y.principal}</span> {W.sched.repaidShort}</span>
        <span><span class="text-ink">{y.interest}</span> {W.sched.interestShort}</span>
      </span>
    </div>);
  } else if (v === 'b') {
    // Face to face: what is repaid grows left of the line, the interest right, on one scale.
    const top = Math.max(1, ...sch.years.map((y) => Math.max(y.n.principal, y.n.interest)));
    const pc = (n: number) => `${(Math.max(0, n) / top) * 100}%`;
    body = <>
      <p aria-hidden="true" class="mt-3 grid grid-cols-2 text-xs text-ink-muted"><span class="pr-2 text-right">← {W.sched.repaid}</span><span class="pl-2">{W.sched.interest} →</span></p>
      {sch.years.map((y) => <div key={y.fy} class="relative py-2.5 text-ink">
        <span class="flex items-baseline justify-between text-sm"><span class="font-medium tabular-nums">{y.fy}</span><span class="text-ink-muted tabular-nums">{W.sched.left} <span class="figure text-base text-ink">{y.closing}</span></span></span>
        <span class="mt-1.5 grid grid-cols-2 items-center">
          <span class="flex h-5 justify-end border-r-2 border-ink/70"><span class="h-full rounded-l-md bg-ink" style={{ width: pc(y.n.principal) }} /></span>
          <span class="flex h-5"><span class="h-full rounded-r-md bg-marigold" style={{ width: pc(y.n.interest) }} /></span>
        </span>
        <span class="mt-1 grid grid-cols-2 text-sm tabular-nums"><span class="pr-2 text-right">{y.principal}</span><span class="pl-2">{y.interest}</span></span>
      </div>)}
    </>;
  } else {
    // Log scale: each figure its own thin bar, a step on the scale for each ten times more.
    const lo = 4, hi = Math.ceil(Math.log10(Math.max(10_001, ...sch.years.map((y) => Math.max(y.n.closing, open(y))))) * 10) / 10;
    const pc = (n: number) => `${Math.max(1.5, ((Math.log10(Math.max(10_000, n)) - lo) / (hi - lo)) * 100)}%`;
    const grid = [4, 5, 6, 7].filter((g) => g <= hi);
    const glabel: Record<number, string> = { 4: '10 thousand', 5: '1 lakh', 6: '10 lakh', 7: '1 crore' };
    body = <>
      <div aria-hidden="true" class="relative mt-4 h-4 text-[0.7rem] text-ink-muted">{grid.map((g) => <span key={g} class="absolute -translate-x-1/2 whitespace-nowrap first:translate-x-0" style={{ left: `${((g - lo) / (hi - lo)) * 100}%` }}>{glabel[g]}</span>)}</div>
      {sch.years.map((y) => <div key={y.fy} class="relative py-3 text-ink">
        {grid.map((g) => <span key={g} aria-hidden="true" class="absolute top-0 bottom-0 w-px bg-ink/10" style={{ left: `${((g - lo) / (hi - lo)) * 100}%` }} />)}
        {head(y)}
        <span aria-hidden="true" class="relative mt-2 flex flex-col gap-1">
          <span class="h-1.5 rounded-full bg-ink/20" style={{ width: pc(y.n.closing) }} />
          <span class="h-1.5 rounded-full bg-ink" style={{ width: pc(y.n.principal) }} />
          <span class="h-1.5 rounded-full bg-marigold" style={{ width: pc(y.n.interest) }} />
        </span>
        <span class="mt-1.5 flex flex-wrap gap-x-4 text-sm text-ink-muted tabular-nums">
          <span><span class="text-ink">{y.principal}</span> {W.sched.repaidShort}</span>
          <span><span class="text-ink">{y.interest}</span> {W.sched.interestShort}</span>
        </span>
      </div>)}
    </>;
  }
  return <div data-testid="schedule" class="mt-10">
    <h3 class="font-semibold text-ink">{W.schedule}</h3>
    <p class={`mt-1 text-sm ${MUTED}`}>{sch.level}</p>
    {legend}
    <div class={`mt-2 ${v === 'b' ? '' : 'divide-y divide-line/60'}`}>{body}</div>
  </div>;
}

/* ---------------- Year card (point 5) ---------------- */
type CardProps = { v: string; st: StatementView; at: (l: Line) => string; n: (l: Line) => number | undefined; was: (l: Line) => number | undefined; idx: number; idx0: number; bench?: string };
const nil: Line = { label: '', values: [] };

export function CardDemo(p: CardProps) {
  return <>{p.v === 'a' ? <Waterfall {...p} /> : p.v === 'b' ? <Coverage {...p} /> : <Glance {...p} />}<style>{CSS}</style></>;
}

/** Receipt: the lines of the sum, quiet, each figure rolling in. */
function Receipt({ st, at, start = 0 }: { st: StatementView; at: (l: Line) => string; start?: number }) {
  const amounts = st.lines.filter((l) => l.kind !== 'ratio' && l.kind !== 'head');
  return <dl class="mt-3 text-sm">
    {amounts.map((l, j) => <div key={j} class={`flex items-baseline justify-between gap-3 py-1 ${l.kind ? 'border-t border-ink/15 font-semibold text-ink' : 'text-ink-muted'}`}>
      <dt class="min-w-0">{l.label}</dt><dd class="whitespace-nowrap text-ink tabular-nums">{roll(at(l), start + j)}</dd>
    </div>)}
  </dl>;
}

/** A: the sum as a waterfall: the profit, each bite off it, what is added back, the cash (A) and the dues (B) beside it. */
function Waterfall({ st, at, n, was }: CardProps) {
  const ai = st.lines.findIndex((l) => l.id === 'available'), bi = st.lines.findIndex((l) => l.id === 'service');
  const before = st.lines.slice(0, ai).filter((l) => !l.kind), dues = st.lines.slice(ai + 1, bi).filter((l) => !l.kind);
  const A = st.lines[ai], B = st.lines[bi], ratio = st.lines.find((l) => l.kind === 'ratio');
  const steps = (f: (l: Line) => number | undefined) => {
    let run = 0;
    const s = before.map((l) => {
      const x = Math.abs(f(l) ?? 0);
      if (/^Less: /.test(l.label)) { run = Math.max(0, run - x); return { b: run, h: x, cut: true }; }
      const b = run; run += x; return { b, h: x, cut: false };
    });
    let d = 0;
    const parts = dues.map((l) => { const x = Math.abs(f(l) ?? 0), b = d; d += x; return { b, h: x }; });
    return { s, a: Math.abs(f(A) ?? 0), parts, peak: Math.max(1, ...s.map((x) => x.b + x.h), Math.abs(f(A) ?? 0), d) };
  };
  const now = steps(n), then = steps((l) => was(l) ?? n(l));
  const H = 150, top = now.peak, top0 = then.peak;
  const px = (x: number, of: number) => `${(x / of) * H}px`;
  const short = (l: Line) => { const sign = /^Less: /.test(l.label) ? '− ' : /^Add: /.test(l.label) ? '+ ' : ''; const w = l.label.replace(/^(Less|Add): /, '');
    return sign + (/^Profit before interest/.test(w) ? 'Profit' : /interest/i.test(w) ? 'Interest' : /^tax/i.test(w) ? 'Tax' : w); };
  const col = (key: string, label: string, s: { b: number; h: number }, s0: { b: number; h: number }, cls: string, i: number) => <div key={key} class="flex min-w-0 flex-1 flex-col items-center">
    <div class="relative w-full" style={{ height: `${H}px` }}>
      <span data-vmorph class={`absolute inset-x-1 rounded-[3px] ${cls}`} style={{ '--h': px(s.h, top), '--h0': px(s0.h, top0), '--b': px(s.b, top), '--b0': px(s0.b, top0), height: px(s.h, top), bottom: px(s.b, top), '--i': i }} />
    </div>
    <span class="mt-1.5 w-full truncate text-center text-[0.68rem] leading-tight text-ink-muted">{label}</span>
  </div>;
  return <div class="rounded-card bg-ink/4 px-3 pt-3 pb-2">
    <div class="flex items-end justify-between gap-3 px-1">
      <p class="text-sm text-ink-muted">Cash <span class="text-ink tabular-nums">{roll(at(A), 0)}</span><br />to pay <span class="text-ink tabular-nums">{roll(at(B), 1)}</span></p>
      <div class="text-right"><span class={`block text-xs ${MUTED}`}>DSCR</span><span class="figure block text-[2.5rem] leading-none text-ink">{ratio && roll(at(ratio), 2)}</span></div>
    </div>
    <div aria-hidden="true" class="relative mt-4 flex items-end gap-0.5 border-b border-ink/25 px-0.5">
      {now.s.map((s, i) => col(`s${i}`, short(before[i]), s, then.s[i], now.s[i].cut ? 'bg-[repeating-linear-gradient(135deg,var(--ink)_0_1.5px,transparent_1.5px_4px)] opacity-55' : i === 0 ? 'bg-ink/45' : 'bg-ink/30', i))}
      {col('A', 'Cash (A)', { b: 0, h: now.a }, { b: 0, h: then.a }, 'bg-ink', now.s.length)}
      <div class="flex min-w-0 flex-1 flex-col items-center">
        <div class="relative w-full" style={{ height: `${H}px` }}>
          {now.parts.map((s, i) => <span key={i} data-vmorph class={`absolute inset-x-1 ${i ? 'rounded-t-[3px] bg-marigold' : 'rounded-b-[3px] bg-marigold/60'}`} style={{ '--h': px(s.h, top), '--h0': px(then.parts[i]?.h ?? s.h, top0), '--b': px(s.b, top), '--b0': px(then.parts[i]?.b ?? s.b, top0), height: px(s.h, top), bottom: px(s.b, top), '--i': now.s.length + 1 + i }} />)}
        </div>
        <span class="mt-1.5 text-center text-[0.68rem] leading-tight text-ink-muted">Due (B)</span>
      </div>
    </div>
    <Receipt st={st} at={at} start={3} />
  </div>;
}

/** B: the cash (A) laid out as a ruler in units of what is due (B): how many times it covers, and the benchmark's mark. */
function Coverage({ st, at, n, was, idx, bench }: CardProps) {
  const A = st.lines.find((l) => l.id === 'available') ?? nil, B = st.lines.find((l) => l.id === 'service') ?? nil, ratio = st.lines.find((l) => l.kind === 'ratio');
  const geo = (f: (l: Line) => number | undefined) => { const a = Math.abs(f(A) ?? 0), b = Math.max(1, Math.abs(f(B) ?? 0)); return { a, b, k: a / b }; };
  const g = geo(n), g0 = geo((l) => was(l) ?? n(l)), bm = Number(bench ?? NaN);
  const span = Math.max(2.2, Math.ceil(Math.max(g.k, g0.k, Number.isFinite(bm) ? bm : 0) * 1.1 * 2) / 2);
  const pc = (k: number) => `${(k / span) * 100}%`;
  const units = Array.from({ length: Math.floor(span) }, (_, i) => i + 1);
  const ok = Number.isFinite(bm) ? g.k >= bm : true;
  return <div class="rounded-card bg-ink/4 px-4 pt-4 pb-3">
    <div class="flex items-baseline gap-3">
      <span class="figure text-[3.25rem] leading-none text-ink">{ratio && roll(at(ratio), 0)}</span>
      <span class="text-sm leading-snug text-ink-muted">times over, the cash<br />covers what is due{Number.isFinite(bm) && <><br />Banks look for <span class="text-ink">{bench}</span></>}</span>
    </div>
    <div aria-hidden="true" class="relative mt-6 h-9">
      <div class="absolute inset-y-2 left-0 right-0 rounded-full bg-ink/6" />
      <span data-morph class={`absolute inset-y-2 left-0 rounded-full ${ok ? 'bg-ink' : 'bg-[#c0392b]'}`} style={{ '--w': pc(g.k), '--w0': pc(g0.k), width: pc(g.k), '--i': 1 }} />
      {units.map((u) => <span key={u} class="absolute inset-y-1 w-0.5 -translate-x-1/2 rounded bg-canvas" style={{ left: pc(u) }} />)}
      {units.map((u) => <span key={`t${u}`} class="absolute -top-4 -translate-x-1/2 text-[0.68rem] text-ink-muted" style={{ left: pc(u) }}>{u}×</span>)}
      {Number.isFinite(bm) && <span class="absolute -inset-y-1 w-[3px] -translate-x-1/2 rounded bg-marigold" style={{ left: pc(bm) }} />}
      {Number.isFinite(bm) && <span class="absolute top-full mt-0.5 -translate-x-1/2 whitespace-nowrap text-[0.68rem] font-medium text-ink" style={{ left: pc(bm) }}>benchmark {bench}</span>}
    </div>
    <div class="mt-7 grid grid-cols-2 gap-3">
      <div class="rounded-xl bg-canvas px-3 py-2.5"><span class={`block text-xs ${MUTED}`}>Cash available (A)</span><span class="figure block text-xl text-ink">{roll(at(A), 1)}</span></div>
      <div class="rounded-xl bg-canvas px-3 py-2.5"><span class={`block text-xs ${MUTED}`}>Debt service (B)</span><span class="figure block text-xl text-ink">{roll(at(B), 2)}</span></div>
    </div>
    <Receipt st={st} at={at} start={3} />
    <span class="hidden">{idx}</span>
  </div>;
}

/** C: every year's DSCR at a glance, the year shown lit and its marker sliding to it; under it the year's sum. */
function Glance({ st, at, n, idx, idx0, bench }: CardProps) {
  const ratio = st.lines.find((l) => l.kind === 'ratio'), A = st.lines.find((l) => l.id === 'available') ?? nil, B = st.lines.find((l) => l.id === 'service') ?? nil;
  const ys = (ratio?.n ?? []).map((x) => x ?? 0), bm = Number(bench ?? NaN);
  const top = Math.max(2, ...ys, Number.isFinite(bm) ? bm : 0) * 1.15, H = 92;
  const x = (i: number) => `${((i + 0.5) / ys.length) * 100}%`;
  const all = idx < 0, avg = ratio?.total?.n;
  return <div class="rounded-card bg-ink/4 px-3 pt-3 pb-2">
    <div aria-hidden="true" class="relative mt-1 mr-1 ml-7" style={{ height: `${H + 18}px` }}>
      {Number.isFinite(bm) && <><span class="absolute inset-x-0 border-t border-dashed border-marigold" style={{ bottom: `${(bm / top) * H + 18}px` }} />
        <span class="absolute -left-1 -translate-x-full translate-y-1/2 text-[0.65rem] text-ink-muted" style={{ bottom: `${(bm / top) * H + 18}px` }}>{bench}</span></>}
      {all && avg !== undefined && <span class="absolute inset-x-0 border-t border-ink" style={{ bottom: `${(avg / top) * H + 18}px` }} />}
      {ys.map((y, i) => { const on = all || i === idx; return <span key={i} class="absolute bottom-[18px] w-0 -translate-x-1/2" style={{ left: x(i) }}>
        <span class={`absolute bottom-0 left-1/2 w-[3px] -translate-x-1/2 rounded-full ${on ? 'bg-ink' : 'bg-ink/15'}`} style={{ height: `${(y / top) * H}px` }} />
        <span class={`absolute left-1/2 h-2.5 w-2.5 -translate-x-1/2 translate-y-1/2 rounded-full ${on ? 'bg-ink' : 'bg-ink/20'}`} style={{ bottom: `${(y / top) * H}px` }} />
        <span class={`absolute top-1 left-1/2 -translate-x-1/2 text-[0.65rem] whitespace-nowrap tabular-nums ${on ? 'font-semibold text-ink' : 'text-ink-muted'}`}>{st.years[i].slice(2)}</span>
      </span>; })}
      {!all && <span data-slide class="absolute bottom-[18px] -ml-[18px] h-full w-9 rounded-lg bg-ink/6" style={{ '--x': x(idx), '--x0': x(idx0 < 0 ? idx : idx0), left: x(idx) }} />}
    </div>
    <div class="mt-3 flex items-end justify-between gap-3 px-1">
      <p class="text-sm leading-snug text-ink-muted">{all ? 'All the years' : st.years[idx]}: cash <span class="text-ink tabular-nums">{roll(at(A), 1)}</span><br />against dues of <span class="text-ink tabular-nums">{roll(at(B), 2)}</span></p>
      <span class="figure text-[2.75rem] leading-none text-ink">{ratio && roll(at(ratio), 0)}</span>
    </div>
    <Receipt st={st} at={at} start={3} />
  </div>;
}
