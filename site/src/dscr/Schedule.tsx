/**
 * The repayment schedule as the loan's life (Rahul's eighth review, 23-11-2026, point 3: "a new overhaul, an audacious and
 * innovative way"; again after D-3, 5, D-5, 7 and D-6, 4). One picture from the first month to the last:
 * - what it costs, at the top: the loan and the whole interest as one bar, the share in interest seen at a glance;
 * - the balance falling as a landscape, and under it every month's payment split into loan repaid (ink) and interest
 *   (marigold), so the interest's share is seen shrinking month by month;
 * - a line to move along it (drag on a phone, the pointer on a desktop, the arrow keys anywhere): the month it rests on
 *   reads out above, a light buzz as it crosses into a new year;
 * - the months the life turns on as chips (first instalment, repaying more than interest, half repaid, last), each moving
 *   the line there;
 * - the years under it, each opening to its months (a short first or last year keeps its mark but not its name).
 * The same on every screen; a wide screen gives the picture more height and sets the cost beside the reading. Figures:
 * the engine's (`ScheduleView`); only the shapes' sizes and places are worked out here.
 */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ScheduleView } from './model';
import { W } from './words';
import { IN_RUPEES } from '../money';
import { shortRs } from '../../../engine/util';

const MUTED = 'text-ink-muted';
const HINT = 'mt-1 text-sm text-ink-muted';
const UP = 62, GAP = 6, LOW = 100 - UP - GAP; // the chart's two bands, as shares of its height

/** The year rows' columns, shared by their header so each figure sits under its word, at 390 px and on a desktop. */
const YEAR_COLS = 'grid-cols-[4.6rem_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.25fr)] sm:grid-cols-[8rem_1fr_1fr_1fr]';
/** With what the year paid beside them (the schedule tool's): a phone keeps four columns, the year's own no wider than its number. */
const PAID_COLS = (fy: boolean) => (fy ? 'grid-cols-[4.25rem_repeat(3,minmax(0,1fr))] sm:grid-cols-[6rem_repeat(4,minmax(0,1fr))]' : 'grid-cols-[2.25rem_repeat(3,minmax(0,1fr))] sm:grid-cols-[3.5rem_repeat(4,minmax(0,1fr))]');

type LifeMonth = ScheduleView['years'][number]['months'][number];
/** The balance's height in the chart, against its highest. */
const balanceAt = (months: LifeMonth[]) => { const top = Math.max(1, ...months.map((x) => Math.max(x.n.opening, x.n.closing))); return (v: number) => UP - (Math.max(0, v) / top) * (UP - 4); };
/**
 * The loan's life drawn: the balance falling, and under it what is paid, loan repaid and interest. A bar a month, or with
 * `yearly` a bar a year in light washes, as wide as its months. It fills the box it is put in.
 */
export function LifeBands({ sch, months, at, yearly }: { sch: ScheduleView; months: LifeMonth[]; at?: number; yearly?: true }) {
  const N = Math.max(1, months.length), yBal = balanceAt(months);
  // Interest added to the loan is owed, not paid: drawn hollow, so a moratorium's bars never read as money paid.
  const added = (ms: LifeMonth[]) => ms.reduce((a, x) => a + (x.instalment || x.n.paid > 0 ? 0 : x.n.interest), 0);
  const line = useMemo(() => months.length ? `M0 ${yBal(months[0].n.opening)}${months.map((x, k) => ` L${k + 1} ${yBal(x.n.closing)}`).join('')}` : '', [months]);
  // Each payment against the largest, on the lower band.
  let from = 0;
  const bars = yearly ? sch.years.map((y) => { const x = from, wide = y.months.length; from += wide; return { id: y.fy, x, wide, n: y.n, hollow: added(y.months), on: at !== undefined && at >= x && at < x + wide }; })
    : months.map((m, k) => ({ id: m.ym, x: k, wide: 1, n: m.n, hollow: added([m]), on: k === at }));
  const most = Math.max(1, ...bars.map((b) => Math.max(0, b.n.principal) + Math.max(0, b.n.interest)));
  return <svg aria-hidden="true" viewBox={`0 0 ${N} 100`} preserveAspectRatio="none" class="absolute inset-0 size-full overflow-visible">
    <g class="life-land">
      <path d={line && `${line.replace('M0', `M0 ${UP} L0`)} L${N} ${UP} Z`} class="fill-ink/10" />
      <path d={line} fill="none" class="stroke-ink" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round" />
    </g>
    <g class="life-pay">
      {bars.map((b) => {
        const h = LOW - 2, p = (Math.max(0, b.n.principal) / most) * h, q = (Math.max(0, b.n.interest - b.hollow) / most) * h, o = (b.hollow / most) * h, w = yearly ? b.wide - Math.min(2.4, b.wide * 0.3) : N > 120 ? 1 : 0.72, x = b.x + (b.wide - w) / 2;
        return <g key={b.id} opacity={b.on ? 1 : 0.85}>
          <rect x={x} y={100 - p} width={w} height={p} class={yearly ? 'fill-ink/60' : 'fill-ink'} />
          <rect x={x} y={100 - p - q} width={w} height={q} class="fill-marigold" />
          {o > 0 && <rect x={x} y={100 - p - q - o} width={w} height={o} class="fill-marigold/15 stroke-marigold" stroke-width="1" vector-effect="non-scaling-stroke" />}
        </g>;
      })}
    </g>
  </svg>;
}

/** `yearly`: under a headline that already gives the instalment (the schedule tool's), a bar a year, and the instalment not said again. */
export function Schedule({ sch, yearly }: { sch: ScheduleView; yearly?: true }) {
  const months = useMemo(() => sch.years.flatMap((y) => y.months.map((m) => ({ ...m, fy: y.fy }))), [sch]);
  const N = Math.max(1, months.length);
  const startAt = Math.max(0, months.findIndex((m) => m.ym === sch.marks[0]?.ym));
  const [at, setAt] = useState(startAt);
  const i = Math.min(at, N - 1), m = months[i];
  // The holiday's months as the loan asked them; any other month with no instalment (paid by the quarter, the months after
  // the holiday before the first quarter falls due) pays its interest only.
  const off = m && !m.instalment ? (m.holiday ? W.life.holiday : W.life.between) : '';
  const area = useRef<HTMLDivElement>(null), drag = useRef(false), fy = useRef(m?.fy);

  // The balance against its highest: a loan whose holiday interest is added grows before it falls.
  const yBal = balanceAt(months);

  const go = (k: number) => {
    const n = Math.max(0, Math.min(N - 1, k));
    setAt(n);
    const f = months[n]?.fy;
    if (f && f !== fy.current) { fy.current = f; try { navigator.vibrate?.(3); } catch { /* no buzz here */ } }
  };
  const fromX = (clientX: number) => {
    const r = area.current?.getBoundingClientRect();
    if (r && r.width) go(Math.floor(((clientX - r.left) / r.width) * N));
  };
  const byYear = (dir: 1 | -1) => {
    const ys = sch.years.map((y) => y.fy), k = ys.indexOf(m.fy) + dir;
    if (k < 0 || k >= ys.length) return go(dir < 0 ? 0 : N - 1);
    go(months.findIndex((x) => x.fy === ys[k]));
  };
  useEffect(() => { fy.current = m?.fy; }, []);

  if (!m) return null;
  const reading = m.instalment
    ? `${m.month}, ${W.life.instalment(m.instalment, sch.count)}: ${W.life.paid} ${m.paid}, ${m.principal} ${W.life.loanPart} ${W.life.and} ${m.interest} ${W.life.interestPart}; ${W.life.owed.toLowerCase()} ${m.closing}`
    : `${m.month}, ${off}: ${m.n.paid > 0 ? `${W.life.interestPaid} ${m.paid}` : `${(sch.lump ? W.life.interestOwed : W.life.interestAdded)} ${m.interest}`}; ${W.life.owed.toLowerCase()} ${m.closing}`;
  const pct = (k: number) => `${(k / N) * 100}%`;
  const step = Math.max(1, Math.ceil(sch.years.length / 6));
  // The scale in words, once on each band: the highest balance, and the most paid in a year.
  const short = (v: number) => shortRs(v) ?? `₹${Math.round(v).toLocaleString('en-IN')}`;
  const highest = Math.max(1, ...months.map((x) => Math.max(x.n.opening, x.n.closing))), heavy = Math.max(1, ...sch.years.map((y) => y.n.principal + y.n.interest));
  const numbered = sch.years.every((y) => /^Year \d+$/.test(y.fy)), cols = yearly ? PAID_COLS(!numbered) : YEAR_COLS, hollow = months.some((x) => !x.instalment && !(x.n.paid > 0) && x.n.interest > 0);

  return <div data-testid="schedule" class={yearly ? 'mt-8' : 'mt-10'}>
    <h3 class="font-semibold text-ink">{yearly ? W.life.yearly : W.schedule}</h3>
    {!yearly && <p data-testid="schedule-level" class={HINT}>{sch.level}</p>}

    <div class={yearly ? 'mt-3' : 'mt-6 lg:grid lg:grid-cols-2 lg:items-end lg:gap-10'}>
      {/* What it costs: the loan and the whole interest, one bar. */}
      <div data-testid="life-cost" data-settle data-grow>
        <p class={`flex flex-wrap items-baseline gap-x-6 gap-y-1 text-sm text-ink-muted ${yearly ? '' : 'justify-between'}`}>
          <span>{W.life.borrow} <span data-life="loan" class="figure text-xl text-ink num">₹{sch.loan}</span></span>
          <span>{W.life.interestAll} <span data-life="interest" class="figure text-xl text-ink num">₹{sch.interest}</span></span>
        </p>
        {!yearly && <p class={`mt-1.5 text-sm ${MUTED}`}>{W.life.count(sch.count)}</p>}
      </div>
      {/* The month the line rests on. */}
      <div data-testid="life-reading" aria-live="polite" class={`rounded-card border border-line bg-field px-4 py-3 ${yearly ? 'mt-4' : 'mt-6 lg:mt-0'}`}>
        <p class="flex flex-col gap-0.5 text-sm text-ink-muted sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
          <span><span data-life="month" class="font-semibold text-ink">{m.month}</span>{m.instalment ? ` · ${W.life.instalment(m.instalment, sch.count)}` : ` · ${off}`}</span>
          <span>{W.life.owed} <span data-life="owed" class="figure text-lg text-ink num">₹{m.closing}</span></span>
        </p>
        <p class="mt-1 flex flex-wrap items-baseline gap-x-4 text-sm text-ink-muted num">
          {m.instalment ? <>
            {!yearly && <span>{W.life.paid} <span data-life="paid" class="text-ink">₹{m.paid}</span></span>}
            <span class="inline-flex items-center gap-1.5"><span aria-hidden="true" class={`inline-block size-2.5 rounded-sm ${yearly ? 'bg-ink/60' : 'bg-ink'}`} /><span data-life="principal" class="text-ink">₹{m.principal}</span> {W.life.loanPart}</span>
            <span class="inline-flex items-center gap-1.5"><span aria-hidden="true" class="inline-block size-2.5 rounded-sm bg-marigold" /><span data-life="interest-m" class="text-ink">₹{m.interest}</span> {W.life.interestPart}</span>
          </> : <span>{m.n.paid > 0 ? W.life.interestPaid : (sch.lump ? W.life.interestOwed : W.life.interestAdded)} <span class="text-ink">₹{m.n.paid > 0 ? m.paid : m.interest}</span></span>}
        </p>
      </div>
    </div>

    {/* The loan's life: drag along it, or the arrow keys (a month), Page Up and Page Down (a year), Home and End. */}
    <div ref={area} data-testid="life" data-settle data-grow role="slider" tabIndex={0}
      aria-label={W.life.label} aria-valuemin={1} aria-valuemax={N} aria-valuenow={i + 1} aria-valuetext={reading}
      onKeyDown={(e) => {
        const k = e.key, by: Record<string, () => void> = {
          ArrowRight: () => go(i + 1), ArrowUp: () => go(i + 1), ArrowLeft: () => go(i - 1), ArrowDown: () => go(i - 1),
          PageDown: () => byYear(1), PageUp: () => byYear(-1), Home: () => go(0), End: () => go(N - 1),
        };
        if (by[k]) { e.preventDefault(); by[k](); }
      }}
      onPointerDown={(e) => { drag.current = true; fromX(e.clientX); }}
      onPointerMove={(e) => { if (drag.current || e.pointerType === 'mouse') fromX(e.clientX); }}
      onPointerUp={() => { drag.current = false; }} onPointerCancel={() => { drag.current = false; }} onPointerLeave={() => { drag.current = false; }}
      class={`life relative h-56 cursor-ew-resize touch-pan-y rounded-card outline-offset-4 select-none ${yearly ? 'mt-4' : 'mt-6 lg:h-80'}`}>
      {/* The two bands' names, on a little of the page's own ground so the moving line never cuts through them. */}
      <span aria-hidden="true" class={`absolute top-0 right-0 z-10 rounded bg-canvas/85 px-1 text-xs ${MUTED}`}>{W.life.owed}{yearly && `, up to ${short(highest)}`}</span>
      <span aria-hidden="true" class={`absolute right-0 z-10 rounded bg-canvas/85 px-1 text-xs ${MUTED}`} style={{ top: `${UP + 1}%` }}>{yearly ? `${W.life.eachYear}, up to ${short(heavy)}` : W.life.each}</span>
      <LifeBands sch={sch} months={months} at={i} yearly={yearly} />
      {sch.marks.map((k, j) => {
        const n = months.findIndex((x) => x.ym === k.ym);
        return <span key={k.kind} aria-hidden="true" data-mark class="absolute size-2 -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-[2px] bg-marigold ring-2 ring-canvas"
          style={{ left: pct(n + 0.5), top: `${yBal(months[n]?.n.closing ?? 0)}%`, '--i': j + 4 }} />;
      })}
      {/* The line and its dot on the balance. */}
      <span aria-hidden="true" class="pointer-events-none absolute inset-y-0 w-px bg-ink transition-[left] duration-100 ease-out" style={{ left: pct(i + 0.5) }} />
      <span aria-hidden="true" class="pointer-events-none absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-canvas bg-ink transition-[left,top] duration-100 ease-out"
        style={{ left: pct(i + 0.5), top: `${yBal(m.n.closing)}%` }} />
    </div>
    {/* The years along the bottom. A label shows whole or not at all (F-1 point 1): one wider than its year (a part year
        on a phone) drops to a second line, which the slot's one-line height hides; a zero-width lead a line tall keeps it off line one. */}
    {yearly ? <div aria-hidden="true" class="relative mt-1 h-6 border-t border-line text-xs text-ink-muted num">
      {sch.years.map((y, k) => { const x = months.findIndex((z) => z.fy === y.fy) / N; return k % step === 0 && x < 0.9
        ? <span key={y.fy} class="absolute top-0 border-l border-line pt-1 pl-1 whitespace-nowrap" style={{ left: `${x * 100}%` }}>{numbered && k ? y.fy.slice(5) : y.fy}</span> : null; })}
    </div> : <div aria-hidden="true" class="relative mt-1 flex border-t border-line text-xs text-ink-muted num">
      {sch.years.map((y, k) => <span key={y.fy} class={`flex h-[calc(1lh+0.25rem)] flex-wrap overflow-hidden border-l border-line/70 pt-1 pl-1 whitespace-nowrap ${y.fy === m.fy ? 'font-semibold text-ink' : ''}`}
        style={{ width: pct(y.months.length) }}><span class="h-[1lh] w-0" />{(k % step === 0 || y.fy === m.fy) && y.months.length >= 6 ? <span>{y.fy}</span> : ''}</span>)}
    </div>}
    {hollow && <p class={`mt-2 flex items-center gap-1.5 text-xs ${MUTED}`}><span aria-hidden="true" class="inline-block size-2.5 rounded-sm border border-marigold bg-marigold/15" />Interest not paid that year, added to what you owe</p>}
    <p aria-hidden="true" class={`mt-2 text-xs ${MUTED}`}><span class="pointer-fine:hidden">{W.life.drag}</span><span class="hidden pointer-fine:inline">{W.life.move}</span></p>

    {/* The months the life turns on. */}
    <div class={`mt-3 gap-2 ${yearly ? 'grid grid-cols-2 sm:flex sm:flex-wrap' : 'flex flex-wrap'}`}>
      {sch.marks.map((k) => {
        const n = months.findIndex((x) => x.ym === k.ym);
        return <button key={k.kind} type="button" data-testid={`life-mark-${k.kind}`} aria-pressed={n === i} onClick={() => go(n)}
          class={`inline-flex min-h-11 items-center gap-2 px-3.5 text-sm ${yearly ? 'rounded-card py-2 text-left sm:rounded-full' : 'rounded-full'} transition-[background-color,color] ${n === i ? 'bg-ink text-canvas' : 'bg-ink/6 text-ink'}`}>
          <span aria-hidden="true" class="inline-block size-2 shrink-0 rotate-45 rounded-[2px] bg-marigold" /><span class={yearly ? 'max-sm:flex max-sm:flex-col' : ''}>{W.life.marks[k.kind]} <span class={n === i ? '' : MUTED}>{k.month}</span></span>
        </button>;
      })}
    </div>

    {/* The years, each opening to its months; the year the line is in stands out. */}
    <h4 class="mt-8 text-sm font-semibold text-ink">{W.life.years}</h4>
    <p class={HINT}>{W.openMonths}</p>
    {/* FLOW1, point 3: the words once, in a header the years line up under; each row is only its figures. */}
    <div role="presentation" aria-hidden="true" class={`mt-3 grid ${cols} items-end border-b border-line text-xs font-medium ${yearly ? 'sched-heads gap-x-2 bg-canvas px-1 pt-1.5 pb-1.5 sm:gap-x-3' : 'gap-x-3 px-2 pb-1.5'} ${MUTED}`}>
      <span class="col-span-full text-right font-normal">{IN_RUPEES}</span>
      <span>{W.sched.year}</span>
      <span class="inline-flex items-center justify-end gap-1.5"><span class={`inline-block size-2.5 rounded-sm ${yearly ? 'bg-ink/60' : 'bg-ink'}`} />{yearly ? 'Principal' : W.sched.repaidShort}</span>
      <span class="inline-flex items-center justify-end gap-1.5"><span class="inline-block size-2.5 rounded-sm bg-marigold" />{W.sched.interestShort}</span>
      {yearly && <span class="text-right max-sm:hidden">Total paid</span>}
      <span class="text-right">{W.sched.left}</span>
    </div>
    <div data-testid="schedule-years" class="divide-y divide-line/60">
      {sch.years.map((y) => <details key={y.fy} data-testid={`schedule-${y.fy}`} class={`group rounded-control transition-colors ${y.fy === m.fy ? 'bg-ink/4' : ''}`}>
        <summary class={`grid cursor-pointer list-none ${cols} items-baseline py-3 text-ink num ${yearly ? 'gap-x-2 px-1 text-[0.8125rem] sm:gap-x-3 sm:text-sm' : 'gap-x-3 px-2 text-sm sm:text-base'} [&::-webkit-details-marker]:hidden`}>
          <span class="font-medium whitespace-nowrap"><span aria-hidden="true" class="mr-1 inline-block text-ink-muted transition-transform group-open:rotate-90">›</span>{/^Year \d+$/.test(y.fy) ? <><span class="sr-only">Year </span>{y.fy.slice(5)}</> : y.fy}</span>
          <span class="text-right"><span class="sr-only">{W.sched.repaidShort} </span><span data-sch="principal">{y.principal}</span></span>
          <span class="text-right"><span class="sr-only">{W.sched.interestShort} </span><span data-sch="interest">{y.interest}</span></span>
          {yearly && <span class="text-right max-sm:hidden"><span class="sr-only">Total paid </span><span data-sch="paid">{y.paid}</span></span>}
          <span class="text-right"><span class="sr-only">{W.sched.left} </span><span data-sch="closing" class={yearly ? 'font-semibold' : 'figure text-base sm:text-lg'}>{y.closing}</span></span>
        </summary>
        <div class={`overflow-x-auto pb-3 ${yearly ? 'px-1 sm:px-3' : 'px-3'}`}>
          {yearly && <p class="pb-1 text-right text-xs text-ink-muted sm:hidden">Paid in the year: ₹{y.paid}</p>}
          <table class="w-full border-collapse text-xs num sm:text-sm">
            <thead>
              <tr class={`border-b border-line ${MUTED}`}>
                <th scope="col" class="py-1 pr-2 text-left font-medium">Month</th>
                <th scope="col" class="px-1 py-1 text-right font-medium max-sm:hidden">Balance at start</th>
                {/* the yearly heads stay pinned above the months, so the months keep their order (UX-128) */}
                {(yearly ? ['Principal', 'Interest'] : ['Interest', 'Principal']).map((h) => <th key={h} scope="col" class="px-1 py-1 text-right font-medium">{h}</th>)}
                <th scope="col" class={`px-1 py-1 text-right font-medium ${yearly ? '' : 'max-sm:hidden'}`}>Paid</th>
                <th scope="col" class="py-1 pl-1 text-right font-medium">Balance at end</th>
              </tr>
            </thead>
            <tbody>
              {y.months.map((x) => <tr key={x.ym} data-testid={`month-${x.ym}`} onClick={() => go(months.findIndex((z) => z.ym === x.ym))}
                class={`cursor-pointer border-b border-line text-ink ${x.ym === m.ym ? 'bg-marigold/15' : ''}`}>
                <th scope="row" class="py-1 pr-2 text-left font-normal whitespace-nowrap">{x.month}{x.instalment && <span class={`ml-1 ${yearly ? 'max-sm:hidden' : ''} ${MUTED}`}>#{x.instalment}</span>}</th>
                <td class="px-1 py-1 text-right max-sm:hidden">{x.opening}</td>
                {(yearly ? [x.principal, x.interest] : [x.interest, x.principal]).map((v, k) => <td key={k} class="px-1 py-1 text-right">{v}</td>)}
                <td class={`px-1 py-1 text-right ${yearly ? '' : 'max-sm:hidden'}`}>{x.paid}</td>
                <td class="py-1 pl-1 text-right">{x.closing}</td>
              </tr>)}
            </tbody>
          </table>
        </div>
      </details>)}
    </div>
    {/* POL3: a bold ruled total, the years' figures adding to it. */}
    <p data-testid="schedule-total" class={`grid ${cols} items-baseline border-t-2 border-ink py-3 font-semibold text-ink num ${yearly ? 'gap-x-2 px-1 text-[0.8125rem] sm:gap-x-3 sm:text-sm' : 'gap-x-3 px-2 text-sm sm:text-base'}`}>
      <span>{yearly ? 'Total' : W.sched.total}</span>
      <span class="text-right"><span class="sr-only">{W.sched.repaidShort} </span><span data-sch="principal-total">{sch.total.principal}</span></span>
      <span class="text-right"><span class="sr-only">{W.sched.interestShort} </span><span data-sch="interest-total">{sch.total.interest}</span></span>
      {yearly && <span class="text-right max-sm:hidden"><span class="sr-only">Total paid </span>{sch.total.paid}</span>}
      <span aria-hidden="true" />
    </p>
    {sch.why && <p data-testid="schedule-why" class="max-w-prose text-sm text-ink-muted text-pretty">{sch.why}</p>}
  </div>;
}
