/**
 * The ways to repay (ELIG8, EL-14; Rahul 01-12-2026: "A with B's cost line, and the still screen too and C, D as well"):
 *  - C, `WayPicture`: the way that is the answer, drawn large: what is paid each month over the years, against the most the
 *    income allows, each tier's EMI on it, what it gives and costs against one EMI, and the plan month by month (EL-15).
 *  - A with B's cost line, `WayList`: every way one row, a tap makes it the answer; its shape on one shared time scale, the
 *    loan, the EMI, and what it repays in all against one EMI.
 *  - D, `WayMap`: each way a dot, the loan up and the interest across, the ways worth weighing joined; a hollow dot is beaten
 *    by another way on both.
 * Every figure is the engine's (`wayRows` in `engine/eligibility.ts`); the page only draws and words them (CLAUDE.md 12).
 */
import { rs } from '../../../engine/util';
import { inScale, scaleOf as unitOf } from '../money';
const lakh = (n: number) => inScale(Math.abs(n), unitOf(Math.abs(n)));
import type { AskedPlan, Matters, Way, WayRow, WantedTiers } from '../../../engine/eligibility';
import { AIM_WORDS, WAY_HOW, bulletShort, costLine, emiWords, mapLine, rowName, span, vsEmiWords, type PlanStep } from './words';
export { costLine, emiWords, mapLine, rowName };

/** The scale every shape shares: months across, rupees a month up (the room's top, so a balloon's last month is cut). */
export function scaleOf(rows: WayRow[]) {
  const months = Math.max(1, ...rows.map((r) => r.way.months));
  const top = Math.max(1, ...rows.flatMap((r) => r.way.tiers.map((t) => t.room)), ...rows.map((r) => r.way.first)) * 1.08;
  return { months, top };
}

/** What is paid each month as a run of points (a step where it changes), and the room behind it, both in 0..1 of the scale. */
function paths(w: Way, months: number, top: number) {
  const y = (v: number) => 1 - Math.min(v, top) / top, x = (k: number) => k / months;
  let d = '', line = '', last = NaN;
  const rows = w.schedule.rows;
  // A sum paid with the last EMI (a balloon, a lump, a lump sum) would stand above every EMI: the last month is left out.
  const end = (w.balloon || w.lump || w.bullets?.some((b) => b.atEnd)) ? rows.length - 1 : rows.length;
  for (let k = 0; k < end; k++) {
    const r = rows[k], v = r.paid;
    if (k === 0) { d = `M${x(r.k - 1)} 1L${x(r.k - 1)} ${y(v)}`; line = `M${x(r.k - 1)} ${y(v)}`; }
    else if (Math.abs(v - last) > 0.5) { const step = `L${x(r.k - 1)} ${y(last)}L${x(r.k - 1)} ${y(v)}`; d += step; line += step; }
    last = v;
  }
  const lastK = rows[end - 1]?.k ?? 0;
  d += `L${x(lastK)} ${y(last)}L${x(lastK)} 1Z`;
  line += `L${x(lastK)} ${y(last)}`;
  const room = w.tiers.map((t, k) => `${k ? 'L' : 'M'}${x(t.from - 1)} ${y(t.room)}L${x(t.to)} ${y(t.room)}`).join('');
  return { d, line, room };
}

const Shape = ({ w, months, top, h, on }: { w: Way; months: number; top: number; h: string; on: boolean }) => {
  const p = paths(w, months, top);
  return <svg aria-hidden="true" viewBox="0 0 1 1" preserveAspectRatio="none" class={`block w-full ${h} overflow-visible`}>
    <path d={p.d} class={on ? 'fill-ink/8' : 'fill-ink/5'} />
    <path d={p.line} fill="none" class={on ? 'stroke-ink' : 'stroke-ink/55'} stroke-width={on ? 2 : 1.5} stroke-linejoin="round" vector-effect="non-scaling-stroke" />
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
export function WayPicture({ r, rows, plan }: { r: WayRow; rows: WayRow[]; plan: PlanStep[] }) {
  const { months, top } = scaleOf(rows), w = r.way, one = rows.find((x) => x.id === 'emi');
  return <div data-testid="elig-picture">
    <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm text-ink-muted">
      <span class="inline-flex items-center gap-1.5"><span aria-hidden="true" class="h-0 w-4 border-t-2 border-ink" />Your EMI</span>
      <span class="inline-flex items-center gap-1.5"><span aria-hidden="true" class="h-0 w-4 border-t-2 border-dashed border-marigold" />The most your income allows</span>
    </div>
    <div class="relative mt-3">
      <Shape w={w} months={months} top={top} h="h-40 sm:h-48" on />
      {/* Each tier's EMI, written on its stretch where the stretch is wide enough to hold it. */}
      {w.tiers.filter((t) => (t.to - t.from + 1) / months > 0.16).map((t, k) => <span key={k} aria-hidden="true"
        class="absolute -translate-y-full rounded bg-surface/85 px-1 pb-0.5 text-sm font-medium tabular-nums text-ink"
        style={{ left: `${((t.from - 1) / months) * 100 + 1}%`, top: `${(1 - Math.min(t.first, top) / top) * 100}%` }}>{rs(t.first)}</span>)}
      {/* Each lump sum (ELIG7) marked where it is paid, its sum on a chip at the foot; one with the last EMI at the end. */}
      {(w.bullets ?? []).map((b) => { const at = (Math.min(b.month, months) - 0.5) / months; return <span key={b.k} aria-hidden="true" data-testid="elig-bullet-mark"
        class="absolute inset-y-0 border-l-2 border-dashed border-marigold" style={{ left: `${at * 100}%` }}>
        <span class={`absolute bottom-1 whitespace-nowrap rounded bg-marigold px-1 text-sm font-medium tabular-nums text-ink ${at > 0.7 ? 'right-1' : 'left-1'}`}>{lakh(b.amount)}</span></span>; })}
    </div>
    <Axis months={months} />
    {/* Against one EMI (UX-21.7, 21.8, carried by UX-22.10): the loan and the interest each as two bars to one scale, the
        engine's figures said beside them in the answer's own size, never a footnote. */}
    {r.vs && one && <div data-testid="elig-picture-vs" class="mt-5">
      <p class="text-lg font-medium text-ink text-pretty">{costLine(r)}{Math.abs(r.vs.months) >= 1 ? `, ${span(Math.abs(r.vs.months))} ${r.vs.months > 0 ? 'longer' : 'shorter'}` : ''}.</p>
      <Pairs pairs={[['Loan', w.largest, one.way.largest], ['Interest', w.interest, one.way.interest]]} name={rowName(r).replace(' by exit age', '')} />
    </div>}
    {/* What you pay and when, in plain words (EL-15): the same plan as the paper's, from `repayPlan`. */}
    <ol data-testid="elig-tiers" class="mt-4 grid text-sm">
      {plan.map((p, k) => <li key={k} data-kind={p.kind} class={`grid grid-cols-[1fr_auto] gap-x-3 py-1.5 ${k ? 'border-t border-line' : ''}`}>
        <span class="text-ink">{p.kind === 'lump' && <span aria-hidden="true" class="mr-1.5 inline-block size-2 rounded-full bg-marigold" />}{p.from === p.to ? `Month ${p.from}` : `Months ${p.from} to ${p.to}`}</span>
        <span class={`text-right tabular-nums text-ink ${p.kind === 'lump' ? 'font-medium' : ''}`}>{p.pay}</span>
        <span class="col-span-2 text-ink-muted text-pretty">{p.note}</span></li>)}
    </ol>
  </div>;
}

/** A part of a whole as a bar: drawn only, its figures said beside it. */
function Bar({ part, whole, tone = 'bg-ink' }: { part: number; whole: number; tone?: string }) {
  const at = whole > 0 ? Math.max(0, Math.min(100, (part / whole) * 100)) : 0;
  return <div aria-hidden="true" class="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-ink/8"><div class={`h-full rounded-full ${tone}`} style={{ width: `${at}%` }} /></div>;
}

/** Each pair a figure of this way and of one EMI, two bars to the pair's own scale. */
function Pairs({ pairs, name }: { pairs: [string, number, number][]; name: string }) {
  return <dl class="mt-2 grid gap-x-6 sm:grid-cols-2">{pairs.map(([k, a, b]) => { const top = Math.max(a, b); return <div key={k} class="mt-3">
    <dt class="text-base font-medium text-ink">{k}</dt>
    <dd class="mt-1 text-base"><span class="flex items-baseline justify-between gap-3"><span class="text-ink">{name}</span><span class="font-semibold tabular-nums text-ink">{rs(a)}</span></span><Bar part={a} whole={top} />
      <span class="mt-2 flex items-baseline justify-between gap-3"><span class="text-ink-muted">One EMI</span><span class="tabular-nums text-ink">{rs(b)}</span></span><Bar part={b} whole={top} tone="bg-ink-muted" /></dd></div>; })}</dl>;
}

/** The loan wanted in the tiers (UX-22.10, the schedule's presets UX-20.13): the lowest first EMI and the least interest
 * side by side, each tier's EMI against the room it has as a bar, the interest against one EMI's in large type. */
export function WantedTiersCards({ amount, aims, months, h3 }: { amount: number; aims: Partial<Record<'firstLow' | 'leastInterest', WantedTiers>>; months: number; h3: string }) {
  const ids = (['firstLow', 'leastInterest'] as const).filter((id) => aims[id]);
  return <section data-testid="elig-wanted-tiers" class="mt-7" aria-labelledby="elig-wanted-tiers-h">
    <h3 id="elig-wanted-tiers-h" class={h3}>The {rs(amount)} you want, in tiers</h3>
    <p class="mt-1 text-ink-muted text-pretty">Each tier’s EMI within the room your income leaves it, drawn against that room.</p>
    <ul class="mt-4 grid gap-4 sm:grid-cols-2">{ids.map((id) => { const x = aims[id]!; return <li key={id} data-aim={id} class="rounded-card border border-edge px-4 py-3">
      <p class="font-medium text-ink">{AIM_WORDS[id].label}</p>
      <p class="text-sm text-ink-muted text-pretty">{AIM_WORDS[id].hint}.</p>
      <p class="mt-3 text-lg text-ink">First EMI <b data-testid="elig-aim-first" class="tabular-nums">{rs(x.first)}</b></p>
      <ol class="mt-1 grid">{x.tiers.map((t) => <li key={t.from} class="mt-2 text-sm">
        <span class="flex items-baseline justify-between gap-2"><span class="whitespace-nowrap text-ink-muted">Months {t.from} to {t.to}</span><b class="whitespace-nowrap font-semibold tabular-nums text-ink">{rs(t.emi)}</b></span>
        <Bar part={t.emi} whole={t.room} /><span class="mt-0.5 block text-right tabular-nums text-ink-muted">of {rs(t.room)}</span></li>)}</ol>
      <p class="mt-3 text-lg text-ink">Interest <b data-testid="elig-aim-interest" class="tabular-nums">{rs(x.interest)}</b></p>
      <p class="text-lg font-medium text-ink text-pretty">{vsEmiWords(x.vsEmi, months)}</p>
    </li>; })}</ul>
  </section>;
}

const MATTERS: { v: Matters; label: string }[] = [{ v: 'loan', label: 'The largest loan' }, { v: 'interest', label: 'The least interest' }, { v: 'first', label: 'The lowest first EMI' }];
export const PLAN_NAME: Record<AskedPlan['key'], string> = { emi: 'One EMI', leastInterest: 'Tiers, repaid early', firstLow: 'Tiers, lowest first EMI' };

/** The loan asked, one table of its plans judged on the first EMI and the interest in all (EL-19, EL-21; Rahul,
 * 08-12-2026: the answer follows what matters most; the lowest first EMI is offered, and said to cost the most interest).
 * Every figure and each mark (least, lowest, most) is the engine's (`askedPlans`). */
export function AskedPlansTable({ amount, plans, pick, matters, onMatters, h3 }: { amount: number; plans: AskedPlan[]; pick: AskedPlan; matters?: Matters; onMatters: (m: Matters) => void; h3: string }) {
  return <section data-testid="elig-wanted-tiers" class="mt-7" aria-labelledby="elig-wanted-tiers-h">
    <h3 id="elig-wanted-tiers-h" class={h3}>The {rs(amount)} you want: what matters most?</h3>
    <div role="group" aria-labelledby="elig-wanted-tiers-h" class="mt-3 flex flex-wrap gap-2">{MATTERS.map((m) => { const on = (matters ?? 'loan') === m.v; return <button key={m.v} type="button" data-testid={`elig-matters-${m.v}`} aria-pressed={on}
      class={`min-h-11 rounded-full border px-4 text-base lg:min-h-10 ${on ? 'border-ink bg-ink font-medium text-canvas' : 'border-edge bg-field text-ink hover:bg-ink/6'}`} onClick={() => onMatters(m.v)}>{m.label}</button>; })}</div>
    <table data-testid="elig-plans" class="mt-4 w-full text-sm">
      <thead><tr class="text-ink-muted"><th scope="col" class="py-1 text-left font-normal">Plan</th><th scope="col" class="py-1 text-right font-normal">First EMI</th><th scope="col" class="py-1 pl-3 text-right font-normal">Interest in all</th></tr></thead>
      <tbody>{plans.map((x) => { const on = x.key === pick.key; return <tr key={x.key} data-aim={x.key} data-picked={on ? '' : undefined} class={`border-t border-line align-top ${on ? 'bg-ink/6' : ''}`}>
        <th scope="row" class="py-2 pl-2 pr-2 text-left font-normal"><span class={on ? 'font-semibold text-ink' : 'text-ink'}>{PLAN_NAME[x.key]}</span>
          <span class="block text-ink-muted">{span(x.months)}{on ? ', shown here' : ''}</span>
          {x.most && <span data-testid="elig-plan-most" class="block font-medium text-warn text-pretty">{x.key === 'firstLow' ? 'The lowest first EMI costs the most interest' : 'Costs the most interest'}</span>}</th>
        <td data-testid="elig-aim-first" class={`py-2 text-right tabular-nums ${x.lowest ? 'font-semibold text-ink' : 'text-ink'}`}>{rs(x.first)}{x.lowest && <span class="block text-xs font-normal text-good">lowest</span>}</td>
        <td data-testid="elig-aim-interest" class={`py-2 pl-3 pr-2 text-right tabular-nums ${x.least ? 'font-semibold text-ink' : 'text-ink'}`}>{rs(x.interest)}{x.least && <span class="block text-xs font-normal text-good">least</span>}</td>
      </tr>; })}</tbody>
    </table>
    {pick.tiers ? <ol data-testid="elig-plan-tiers" class="mt-3 grid">{pick.tiers.map((t) => <li key={t.from} class="mt-2 text-sm">
      <span class="flex items-baseline justify-between gap-2"><span class="whitespace-nowrap text-ink-muted">Months {t.from} to {t.to}</span><b class="whitespace-nowrap font-semibold tabular-nums text-ink">{rs(t.emi)}</b></span>
      <Bar part={t.emi} whole={t.room} /><span class="mt-0.5 block text-right tabular-nums text-ink-muted">of {rs(t.room)}</span></li>)}</ol>
      : <p class="mt-3 text-ink text-pretty">One EMI of {rs(pick.first)} for {span(pick.months)}.</p>}
    {pick.key !== 'emi' && <p class="mt-3 font-medium text-ink text-pretty">{vsEmiWords(pick.vsEmi, plans[0].months)}</p>}
  </section>;
}

/** A figure whose unit the first row says: the unit is for a screen reader alone (REP1); a span with months keeps its words. */
const Once = ({ t, unit }: { t: string; unit: string }) => (unit && t.endsWith(` ${unit}`) && !/month/.test(t)
  ? <>{t.slice(0, -unit.length - 1)}<span class="sr-only"> {unit}</span></> : <>{t}</>);

/** A with B's cost line: one list of every way, a tap makes it the answer. */
export function WayList({ rows, onPick, note }: { rows: WayRow[]; onPick: (r: WayRow) => void; note?: (r: WayRow) => string | undefined }) {
  const { months, top } = scaleOf(rows);
  // The answer's loan sets the unit and places every row's repaid follows (POL3).
  const unit = unitOf(rows.find((r) => r.main)?.way.largest ?? Math.max(...rows.map((r) => r.way.largest)));
  return <>
    <ul data-testid="elig-ways" class="mt-3 grid gap-2">
      {rows.map((r, i) => <li key={r.key} data-way={r.id} data-key={r.key} data-main={r.main || undefined}>
        <button type="button" data-testid="elig-way" aria-pressed={r.main} onClick={() => onPick(r)}
          class={`w-full rounded-card border px-3 pb-2.5 pt-2 text-left focus-visible:outline-2 focus-visible:outline-focus ${r.main ? 'border-ink bg-surface ring-1 ring-ink' : 'border-edge bg-field hover:bg-ink/6'}`}>
          <span class="flex items-baseline justify-between gap-3">
            <span class="font-medium text-ink">{rowName(r)}{r.main && <span class="ml-1.5 text-sm font-normal text-ink-muted">· the answer</span>}</span>
            <span class="font-semibold tabular-nums text-ink"><span class="sr-only">, largest loan </span>{rs(r.way.largest)}</span></span>
          <span class="mt-2 block"><Shape w={r.way} months={months} top={top} h="h-8" on={r.main} /></span>
          <span class="mt-1.5 flex flex-wrap justify-between gap-x-3 text-sm tabular-nums text-ink-muted">
            <span><span class="sr-only">, EMI </span>{emiWords(r.way)} · {i ? <Once t={span(r.way.instalments)} unit="years" /> : span(r.way.instalments)}</span>
            {/* "repays" and its unit said on the first card, the others' figures under it (REP1): every row is in the answer's unit. */}
            <span class="text-right"><span class="sr-only">, </span>{i === 0 ? <>repays {inScale(r.repaid, unit)}</> : <><span class="sr-only">repays </span><Once t={inScale(r.repaid, unit)} unit={inScale(r.repaid, unit).replace(/^[^a-z]+/, '')} /></>}</span></span>
          <span data-testid="elig-way-cost" class={`mt-0.5 block text-sm text-pretty ${r.vs && r.vs.loan < 0 && r.vs.interest > 0 ? 'text-bad' : 'text-ink'}`}><span class="sr-only">, </span>{costLine(r)}</span>
          {(r.way.balloon || r.way.lump) ? <span class="block text-sm text-ink">{r.way.balloon ? `${rs(r.way.balloon)} with the last EMI` : `${rs(r.way.lump)} repaid at the end`}</span> : null}
          {r.way.retire && <span class="block text-sm text-ink">{rs(r.way.retire.prepaid)} repaid at retirement from the benefits</span>}
          {r.way.bullets?.length ? <span data-testid="elig-way-bullets" class="block text-sm text-ink text-pretty">{bulletShort(r.way)}</span> : null}
          {r.way.rises ? <span class="block text-sm text-bad text-pretty">The balance rises from month {r.way.rises} till the lump sum</span> : null}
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
      <span aria-hidden="true" class="absolute -left-16 top-0 w-14 whitespace-nowrap text-right text-sm tabular-nums text-ink-muted">{inScale(y1, unitOf(y1)).replace(' lakh', ' L').replace(' crore', ' Cr')}</span>
      <span aria-hidden="true" class="absolute -left-16 bottom-0 w-14 whitespace-nowrap text-right text-sm tabular-nums text-ink-muted">{inScale(Math.max(0, y0), unitOf(y1)).replace(' lakh', ' L').replace(' crore', ' Cr')}</span>
    </div>
    <p aria-hidden="true" class="ml-16 mr-2 mt-1 flex justify-between text-sm text-ink-muted"><span class="whitespace-nowrap">Less interest</span><span class="whitespace-nowrap">More interest →</span></p>
    <figcaption class="mt-2 text-sm text-ink-muted">Up: a larger loan. Across: more interest. Joined: the ways worth weighing; a hollow dot is beaten on both.</figcaption>
  </figure>;
}
