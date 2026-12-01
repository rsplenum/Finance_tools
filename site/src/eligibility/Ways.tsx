/**
 * The ways to repay (ELIG8, EL-14; Rahul 01-12-2026: "A with B's cost line, and the still screen too and C, D as well"):
 *  - C, `WayPicture`: the way that is the answer, drawn large: what is paid each month over the years, against the room the
 *    income leaves, each tier's EMI on it, and what it gives and costs against one EMI.
 *  - A with B's cost line, `WayList`: every way one row, a tap makes it the answer; its shape on one shared time scale, the
 *    loan, the EMI, and what it repays in all against one EMI.
 *  - D, `WayMap`: each way a dot, the loan up and the interest across, the ways worth weighing joined; a hollow dot is beaten
 *    by another way on both.
 * Every figure is the engine's (`wayRows` in `engine/eligibility.ts`); the page only draws and words them (CLAUDE.md 12).
 */
import { lakhCrore, rs } from '../../../engine/util';
import type { Way, WayRow } from '../../../engine/eligibility';
import { WAY_HOW, costLine, emiWords, mapLine, rowName, span, whose } from './words';
export { costLine, emiWords, mapLine, rowName };
const lakh = (n: number) => lakhCrore(Math.abs(n), { about: false });

/** The scale every shape shares: months across, rupees a month up (the room's top, so a balloon's last month is cut). */
export function scaleOf(rows: WayRow[]) {
  const months = Math.max(1, ...rows.map((r) => r.way.months));
  const top = Math.max(1, ...rows.flatMap((r) => r.way.tiers.map((t) => t.room)), ...rows.map((r) => r.way.first)) * 1.08;
  return { months, top };
}

/** What is paid each month as a run of points (a step where it changes), and the room behind it, both in 0..1 of the scale. */
function paths(w: Way, months: number, top: number) {
  const y = (v: number) => 1 - Math.min(v, top) / top, x = (k: number) => k / months;
  let d = '', last = NaN;
  const rows = w.schedule.rows;
  const end = (w.balloon || w.lump) ? rows.length - 1 : rows.length;
  for (let k = 0; k < end; k++) {
    const r = rows[k], v = r.paid;
    if (k === 0) d = `M${x(r.k - 1)} 1L${x(r.k - 1)} ${y(v)}`;
    else if (Math.abs(v - last) > 0.5) d += `L${x(r.k - 1)} ${y(last)}L${x(r.k - 1)} ${y(v)}`;
    last = v;
  }
  const lastK = rows[end - 1]?.k ?? 0;
  d += `L${x(lastK)} ${y(last)}L${x(lastK)} 1Z`;
  const room = w.tiers.map((t, k) => `${k ? 'L' : 'M'}${x(t.from - 1)} ${y(t.room)}L${x(t.to)} ${y(t.room)}`).join('');
  return { d, room };
}

const Shape = ({ w, months, top, h, on }: { w: Way; months: number; top: number; h: string; on: boolean }) => {
  const p = paths(w, months, top);
  return <svg aria-hidden="true" viewBox="0 0 1 1" preserveAspectRatio="none" class={`block w-full ${h} overflow-visible`}>
    <path d={p.d} class={on ? 'fill-ink/85' : 'fill-ink/35'} />
    <path d={p.room} fill="none" class="stroke-marigold" stroke-width="2" stroke-dasharray="4 3" vector-effect="non-scaling-stroke" />
  </svg>;
};

/** Years along the shared scale: a tick each five years (each two under ten). */
function Axis({ months }: { months: number }) {
  const ys = Math.ceil(months / 12), step = ys <= 10 ? 2 : 5;
  const ticks = Array.from({ length: Math.floor(ys / step) }, (_, k) => (k + 1) * step).filter((t) => t * 12 <= months * 0.85 && t * 12 >= months * 0.3);
  return <div aria-hidden="true" class="relative mt-1 h-5 text-sm tabular-nums text-ink-muted">
    <span class="absolute left-0">Today, in years</span>
    {ticks.map((t) => <span key={t} class="absolute -translate-x-1/2" style={{ left: `${(t * 12 / months) * 100}%` }}>{t}</span>)}
    <span class="absolute right-0">{Math.round(months / 12)}</span>
  </div>;
}

/** C: the answer's way, large. */
export function WayPicture({ r, rows, many, hold }: { r: WayRow; rows: WayRow[]; many: number; hold: number }) {
  const { months, top } = scaleOf(rows), w = r.way;
  return <div data-testid="elig-picture">
    <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm text-ink-muted">
      <span class="inline-flex items-center gap-1.5"><span aria-hidden="true" class="size-2.5 rounded-sm bg-ink/85" />What you pay a month</span>
      <span class="inline-flex items-center gap-1.5"><span aria-hidden="true" class="h-0 w-4 border-t-2 border-dashed border-marigold" />The room your income leaves</span>
    </div>
    <div class="relative mt-3">
      <Shape w={w} months={months} top={top} h="h-40 sm:h-48" on />
      {/* Each tier's EMI, written on its stretch where the stretch is wide enough to hold it. */}
      {w.tiers.filter((t) => (t.to - t.from + 1) / months > 0.16).map((t, k) => <span key={k} aria-hidden="true"
        class="absolute -translate-y-full rounded bg-surface/85 px-1 pb-0.5 text-sm font-medium tabular-nums text-ink"
        style={{ left: `${((t.from - 1) / months) * 100 + 1}%`, top: `${(1 - Math.min(t.first, top) / top) * 100}%` }}>{rs(t.first)}</span>)}
    </div>
    <Axis months={months} />
    {r.vs && <dl data-testid="elig-picture-vs" class="mt-4 grid grid-cols-3 gap-2 text-sm">
      {([['Loan', r.vs.loan, lakh], ['Interest', r.vs.interest, lakh], ['Years', r.vs.months, (n: number) => span(Math.abs(n))]] as const).map(([k, v, f]) =>
        <div key={k} class="rounded-card bg-ink/5 px-3 py-2"><dt class="text-ink-muted">{k}</dt>
          <dd class="font-semibold tabular-nums text-ink">{Math.abs(v) < (k === 'Years' ? 1 : 1000) ? 'Same' : `${v > 0 ? '+' : '−'}${f(v)}`}</dd></div>)}
      <p class="col-span-3 text-ink-muted">Against one EMI.</p>
    </dl>}
    <ol data-testid="elig-tiers" class="mt-4 grid gap-1 text-sm">
      {hold > 0 && <li class="flex justify-between gap-3 text-ink-muted"><span>Months 1 to {hold}</span><span>to possession</span></li>}
      {w.tiers.map((t, k) => <li key={k} class="flex flex-wrap justify-between gap-x-3 border-t border-line pt-1">
        <span class="text-ink">Months {t.from} to {t.to} <span class="text-ink-muted">· {span(t.months)} · {whose(t.who, many)}</span></span>
        <span class="tabular-nums text-ink"><span class="sr-only">EMI </span>{t.last === t.first ? rs(t.first) : `${rs(t.first)} to ${rs(t.last)}`}<span class="text-ink-muted"> of {rs(t.room)} room</span></span></li>)}
    </ol>
  </div>;
}

/** A with B's cost line: one list of every way, a tap makes it the answer. */
export function WayList({ rows, onPick, note }: { rows: WayRow[]; onPick: (r: WayRow) => void; note?: (r: WayRow) => string | undefined }) {
  const { months, top } = scaleOf(rows);
  return <>
    <ul data-testid="elig-ways" class="mt-3 grid gap-2">
      {rows.map((r) => <li key={r.key} data-way={r.id} data-key={r.key} data-main={r.main || undefined}>
        <button type="button" data-testid="elig-way" aria-pressed={r.main} onClick={() => onPick(r)}
          class={`w-full rounded-card border px-3 pb-2.5 pt-2 text-left focus-visible:outline-2 focus-visible:outline-focus ${r.main ? 'border-ink bg-surface ring-1 ring-ink' : 'border-edge bg-field hover:bg-ink/6'}`}>
          <span class="flex items-baseline justify-between gap-3">
            <span class="font-medium text-ink">{rowName(r)}{r.main && <span class="ml-1.5 text-sm font-normal text-ink-muted">· the answer</span>}</span>
            <span class="font-semibold tabular-nums text-ink"><span class="sr-only">, largest loan </span>{rs(r.way.largest)}</span></span>
          <span class="mt-2 block"><Shape w={r.way} months={months} top={top} h="h-8" on={r.main} /></span>
          <span class="mt-1.5 flex flex-wrap justify-between gap-x-3 text-sm tabular-nums text-ink-muted">
            <span><span class="sr-only">, EMI </span>{emiWords(r.way)} · {span(r.way.instalments)}</span>
            <span class="text-right"><span class="sr-only">, </span>repays {lakhCrore(r.repaid)}</span></span>
          <span data-testid="elig-way-cost" class={`mt-0.5 block text-sm text-pretty ${r.vs && r.vs.loan < 0 && r.vs.interest > 0 ? 'text-bad' : 'text-ink'}`}><span class="sr-only">, </span>{costLine(r)}</span>
          {(r.way.balloon || r.way.lump) ? <span class="block text-sm text-ink">{r.way.balloon ? `${rs(r.way.balloon)} with the last EMI` : `${rs(r.way.lump)} repaid at the end`}</span> : null}
          {r.way.retire && <span class="block text-sm text-ink">{rs(r.way.retire.prepaid)} repaid at retirement from the benefits</span>}
          {note?.(r) && <span class="block text-sm text-ink-muted text-pretty">{note(r)}</span>}
          {r.main && <span class="mt-0.5 block text-sm text-ink-muted text-pretty">{WAY_HOW[r.id]}.</span>}
        </button></li>)}
    </ul>
    <Axis months={months} />
  </>;
}

/** D: the trade-off map. */
export function WayMap({ rows }: { rows: WayRow[] }) {
  const ints = rows.map((r) => r.way.interest), loans = rows.map((r) => r.way.largest);
  const x0 = 0, x1 = Math.max(...ints) * 1.08 || 1;
  const lo = Math.min(...loans), hi = Math.max(...loans), pad = (hi - lo) * 0.15 || hi * 0.05 || 1;
  const y0 = lo - pad, y1 = hi + pad;
  const X = (v: number) => (v - x0) / (x1 - x0), Y = (v: number) => 1 - (v - y0) / (y1 - y0);
  const front = rows.filter((r) => !r.beaten.length).sort((a, b) => a.way.interest - b.way.interest);
  return <figure data-testid="elig-map" class="mt-3">
    <div role="img" aria-label={mapLine(rows)} class="relative ml-16 mr-2 h-56 border-b border-l border-line sm:h-64">
      <svg aria-hidden="true" viewBox="0 0 1 1" preserveAspectRatio="none" class="absolute inset-0 size-full overflow-visible">
        {front.length > 1 && <polyline points={front.map((r) => `${X(r.way.interest)},${Y(r.way.largest)}`).join(' ')} fill="none" class="stroke-marigold" stroke-width="2.5" vector-effect="non-scaling-stroke" />}
      </svg>
      {rows.map((r, k) => {
        const cx = X(r.way.interest) * 100, cy = Y(r.way.largest) * 100, right = cx < 58;
        // Two dots close together: the later one's name sits under its dot, so the names never overlap.
        const near = rows.slice(0, k).some((o) => Math.abs(Y(o.way.largest) * 100 - cy) < 9 && Math.abs(X(o.way.interest) * 100 - cx) < 35);
        return <span key={r.key} aria-hidden="true" data-key={r.key} class="absolute" style={{ left: `${cx}%`, top: `${cy}%` }}>
          <span class={`absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 ${r.beaten.length ? 'border-ink/60 bg-surface' : r.main ? 'border-ink bg-ink' : 'border-ink bg-ink/60'}`} />
          <span class={`absolute whitespace-nowrap text-sm ${r.main ? 'font-semibold text-ink' : 'text-ink-muted'} ${near ? 'top-2 -translate-x-1/2' : `-translate-y-1/2 ${right ? 'left-2.5' : 'right-2.5'}`}`}>{rowName(r).replace(' by exit age', '')}</span>
        </span>;
      })}
      <span aria-hidden="true" class="absolute -left-16 top-0 w-14 whitespace-nowrap text-right text-sm tabular-nums text-ink-muted">{lakhCrore(y1, { about: false }).replace(' lakh', ' L').replace(' crore', ' Cr')}</span>
      <span aria-hidden="true" class="absolute -left-16 bottom-0 w-14 whitespace-nowrap text-right text-sm tabular-nums text-ink-muted">{lakhCrore(Math.max(0, y0), { about: false }).replace(' lakh', ' L').replace(' crore', ' Cr')}</span>
    </div>
    <p aria-hidden="true" class="ml-16 mr-2 mt-1 flex justify-between text-sm text-ink-muted"><span class="whitespace-nowrap">Less interest</span><span class="whitespace-nowrap">More interest →</span></p>
    <figcaption class="mt-2 text-sm text-ink-muted">Up: a larger loan. Across: more interest. Joined: the ways worth weighing; a hollow dot is beaten on both.</figcaption>
  </figure>;
}
