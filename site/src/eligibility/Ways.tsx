/**
 * The ways to repay, in one block (UX-104.2; Rahul, 28-12-2026: "ONE clean, scannable Repayment options block"):
 *  - `WayList`: every way two lines, a tap puts it in use; the loan, what is paid a month, and what it gives and costs
 *    against one EMI, each figure once. The one in use says its phases.
 *  - `WayPicture`: that way over its years against the most the income allows, behind the block's one line.
 * Every figure is the engine's (`wayRows` in `engine/eligibility.ts`); the page only draws and words them (CLAUDE.md 12).
 */
import { tenure } from '../../../engine/elig-officer';
import { rs } from '../../../engine/util';
import { inScale, scaleOf as unitOf } from '../money';
const lakh = (n: number) => inScale(Math.abs(n), unitOf(Math.abs(n)));
import type { AskedPlan, Matters, Way, WayRow } from '../../../engine/eligibility';
import { PLAN_NAME, principalSays, shortRs as short, planLine, growsShort, bulletShort, rowName, span, vsEmiWords, type PlanStep } from './words';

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
  return <div aria-hidden="true" class="relative mt-1 h-5 text-sm num text-ink-muted">
    <span class="absolute left-0">Today, in years</span>
    {ticks.map((t) => <span key={t} class="absolute -translate-x-1/2" style={{ left: `${(t * 12 / months) * 100}%` }}>{t}</span>)}
    <span class="absolute right-0">{Math.round(months / 12)}</span>
  </div>;
}

/** C: the way in use over its years, behind the block's one line. */
export function WayPicture({ r }: { r: WayRow }) {
  const { months, top } = scaleOf([r]), w = r.way;
  return <div data-testid="elig-picture">
    <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm text-ink-muted">
      <span class="inline-flex items-center gap-1.5"><span aria-hidden="true" class="h-0 w-4 border-t-2 border-ink" />Your EMI</span>
      <span class="inline-flex items-center gap-1.5"><span aria-hidden="true" class="h-0 w-4 border-t-2 border-dashed border-marigold" />The most your income allows</span>
    </div>
    <div class="relative mt-3">
      <Shape w={w} months={months} top={top} h="h-40 sm:h-48" on />
      {/* Each tier's EMI, written on its stretch where the stretch is wide enough to hold it. */}
      {w.tiers.filter((t) => (t.to - t.from + 1) / months > 0.16).map((t, k) => <span key={k} aria-hidden="true"
        class="absolute -translate-y-full rounded bg-surface/85 px-1 pb-0.5 text-sm font-medium num text-ink"
        style={{ left: `${((t.from - 1) / months) * 100 + 1}%`, top: `${(1 - Math.min(t.first, top) / top) * 100}%` }}>{rs(t.first)}</span>)}
      {/* Each lump sum (ELIG7) marked where it is paid, its sum on a chip at the foot; one with the last EMI at the end. */}
      {(w.bullets ?? []).map((b) => { const at = (Math.min(b.month, months) - 0.5) / months; return <span key={b.k} aria-hidden="true" data-testid="elig-bullet-mark"
        class="absolute inset-y-0 border-l-2 border-dashed border-marigold" style={{ left: `${at * 100}%` }}>
        <span class={`absolute bottom-1 whitespace-nowrap rounded bg-marigold px-1 text-sm font-medium num text-ink ${at > 0.7 ? 'right-1' : 'left-1'}`}>{lakh(b.amount)}</span></span>; })}
    </div>
    <Axis months={months} />
  </div>;
}

/** A part of a whole as a bar: drawn only, its figures said beside it. */
function Bar({ part, whole, tone = 'bg-ink' }: { part: number; whole: number; tone?: string }) {
  const at = whole > 0 ? Math.max(0, Math.min(100, (part / whole) * 100)) : 0;
  return <div aria-hidden="true" class="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-ink/8"><div class={`h-full rounded-full ${tone}`} style={{ width: `${at}%` }} /></div>;
}

const MATTERS: { v: Matters; label: string }[] = [{ v: 'loan', label: 'Maximum loan' }, { v: 'interest', label: 'Least interest' }, { v: 'first', label: 'Lowest first EMI' }];

/** The loan asked, one table of its plans judged on the first EMI and the interest in all (EL-19, EL-21; Rahul,
 * 08-12-2026: the answer follows what matters most; the lowest first EMI is offered, and said to cost the most interest).
 * Every figure and each mark (least, lowest, most) is the engine's (`askedPlans`). */
export function AskedPlansTable({ amount, plans, pick, matters, onMatters, h3 }: { amount: number; plans: AskedPlan[]; pick: AskedPlan; matters?: Matters; onMatters: (m: Matters) => void; h3: string }) {
  return <section data-testid="elig-wanted-tiers" class="mt-8" aria-labelledby="elig-wanted-tiers-h">
    <h3 id="elig-wanted-tiers-h" class={h3}>Plans for the {rs(amount)} you want, by what matters most</h3>
    <div role="group" aria-labelledby="elig-wanted-tiers-h" class="mt-3 inline-flex max-w-full rounded-full bg-ink/6 p-0.5">{MATTERS.map((m) => { const on = (matters ?? 'loan') === m.v; return <button key={m.v} type="button" data-testid={`elig-matters-${m.v}`} aria-pressed={on}
      class={`min-h-11 whitespace-nowrap rounded-full px-2 text-sm min-[25rem]:px-3 sm:px-4 sm:text-base lg:min-h-10 ${on ? 'bg-ink font-medium text-canvas' : 'text-ink hover:bg-ink/6'}`} onClick={() => onMatters(m.v)}>{m.label}</button>; })}</div>
    <table data-testid="elig-plans" class="mt-4 w-full text-sm">
      <thead><tr class="text-ink-muted"><th scope="col" class="py-1 text-left font-normal">Plan</th><th scope="col" class="py-1 text-right font-normal">First EMI</th><th scope="col" class="py-1 pl-3 text-right font-normal">Total interest</th></tr></thead>
      <tbody>{plans.map((x) => { const on = x.key === pick.key; return <tr key={x.key} data-aim={x.key} data-picked={on ? '' : undefined} class={`border-t border-line align-top ${on ? 'bg-ink/6' : ''}`}>
        <th scope="row" class="py-2 pl-2 pr-2 text-left font-normal"><span class={on ? 'font-semibold text-ink' : 'text-ink'}>{PLAN_NAME[x.key]}</span>
          <span class="block text-ink-muted">{span(x.months)}{on ? ', shown here' : ''}</span>
          {x.most && <span data-testid="elig-plan-most" class="block font-medium text-warn text-pretty">{x.lowest ? 'Lowest first EMI, the most interest' : 'Costs the most interest'}</span>}
          {x.grows && <span data-testid="elig-plan-grows" class="block text-warn text-pretty">{growsShort(x.grows)}</span>}</th>
        <td data-testid="elig-aim-first" class={`py-2 text-right num ${x.lowest ? 'font-semibold text-ink' : 'text-ink'}`}>{rs(x.first)}{x.lowest && <span class="block text-xs font-normal text-good">lowest</span>}</td>
        <td data-testid="elig-aim-interest" class={`py-2 pl-3 pr-2 text-right num ${x.least ? 'font-semibold text-ink' : 'text-ink'}`}>{rs(x.interest)}{x.least && <span class="block text-xs font-normal text-good">least</span>}</td>
      </tr>; })}</tbody>
    </table>
    {pick.tiers ? <ol data-testid="elig-plan-tiers" class="mt-3 grid">{pick.tiers.map((t) => <li key={t.from} class="mt-2 text-sm">
      <span class="flex items-baseline justify-between gap-2"><span class="whitespace-nowrap text-ink-muted">Months {t.from} to {t.to}</span><b class="whitespace-nowrap font-semibold num text-ink">{rs(t.emi)}</b></span>
      <Bar part={t.emi} whole={t.room} /><span class="mt-0.5 block text-right num text-ink-muted">of {rs(t.room)}</span></li>)}</ol>
      : <p data-testid="elig-plan-line" class="mt-3 text-ink text-pretty">{planLine(pick)}.</p>}
    {pick.atRetire !== undefined && <p class="mt-1 text-ink text-pretty">{rs(pick.atRetire)} repaid from the retirement benefits.</p>}
    {pick.key !== 'emi' && <p class="mt-3 font-medium text-ink text-pretty">{vsEmiWords(pick.vsEmi, plans[0].months)}</p>}
  </section>;
}

const signed = (n: number) => `${n < 0 ? '−' : '+'}${short(n)}`;
/** What is paid per month, in words: the same throughout with its tenure, or first to last with the month it changes. */
function Pay({ r, one }: { r: WayRow; one?: WayRow }) {
  const w = r.way, steps = w.retire || ((r.id === 'tiered' || r.id === 'ends') && w.tiers.length > 1);
  const pays = steps ? w.tiers.map((t) => t.first) : w.last === w.first || r.id === 'emi' || r.id === 'balloon' || r.id === 'bullet' ? [w.first] : [w.first, w.last];
  const own = pays.length === 1 || w.instalments !== one?.way.instalments;
  const says = pays.length === 1 ? `${rs(pays[0])}/mo`
    : pays.length === 2 ? steps ? `${rs(pays[0])}/mo, then ${rs(pays[1])}/mo from month ${w.tiers[1].from}` : `${rs(pays[0])}/mo in Month 1, ${pays[1] > pays[0] ? 'rising' : 'falling'} to ${rs(pays[1])}/mo`
      : `${pays.slice(0, -1).map(rs).join(', ')}, then ${rs(pays[pays.length - 1])}/mo`;
  return <span class="num"><span class="sr-only">EMI </span>{says}{own ? ` · ${tenure(w.instalments)}` : ''}</span>;
}

/** Every way to repay, two lines each (UX-104.2): the loan it gives, what is paid a month, and what it gives and costs against
 * one EMI. A tap puts it in use; the one in use says its phases. A figure stands on one line only. */
export function WayList({ rows, onPick, plan, hold }: { rows: WayRow[]; onPick: (r: WayRow) => void; plan: PlanStep[]; hold?: number }) {
  const one = rows.find((r) => r.id === 'emi');
  return <ul data-testid="elig-ways" class="cock-ways">
    {rows.map((r) => { const vs = r.vs, notes = [
      r.way.balloon ? `${rs(r.way.balloon)} with the last EMI` : r.way.lump ? `${rs(r.way.lump)} repaid at the end` : '',
      r.way.retire ? `${rs(r.way.retire.prepaid)} repaid from the retirement benefits` : '',
      r.way.bullets?.length ? bulletShort(r.way) : ''].filter(Boolean), warn = [
      r.way.rises ? `The balance rises from month ${r.way.rises} till the lump sum` : '', r.way.grows ? growsShort(r.way.grows) : ''].filter(Boolean);
      return <li key={r.key} data-way={r.id} data-key={r.key} data-main={r.main || undefined}>
      <button type="button" data-testid="elig-way" aria-pressed={r.main} onClick={() => onPick(r)} class="cock-way w-full">
        <span class="flex flex-wrap items-center gap-x-2 gap-y-1"><b>{rowName(r)}</b>{r.recommended && <span data-testid="elig-way-best" class="way-best">Recommended</span>}</span>
        <span class="cock-pay num"><span class="sr-only">, maximum loan </span>{short(r.way.largest)}{vs && Math.abs(vs.loan) >= 1000 && <span class="way-vs"> ({signed(vs.loan)})</span>}</span>
        {r.id === 'principal' ? <span data-testid="elig-way-says" class="way-note way-says">{principalSays(r, hold)}</span> : <><Pay r={r} one={one} />
        <span data-testid="elig-way-cost" class="cock-int">{!vs ? r.id === 'emi' && rows.length > 1 ? 'same EMI throughout' : '' : Math.abs(vs.interest) < 1000 ? 'same interest' : <><span class="num">{signed(vs.interest)}</span> interest</>}</span></>}
        {r.main && plan.length > 1 && plan.some((p) => p.pay !== plan[0].pay) && <span data-testid="elig-tiers" class="way-note">{plan.map((p, k) => <span key={k} data-kind={p.kind} class="block">{p.from === p.to ? `Month ${p.from}` : `Months ${p.from} to ${p.to}`}: {p.kind === 'lump' ? `${p.pay}. ${p.note}` : `${plan.length > 2 ? `${p.pay}, ` : ''}${p.brief}`}</span>)}</span>}
        {notes.map((t) => <span key={t} data-testid={r.way.bullets?.length ? 'elig-way-bullets' : undefined} class="way-note">{t}</span>)}
        {warn.map((t) => <span key={t} data-testid={r.way.grows ? 'elig-way-grows' : undefined} class="way-note text-bad">{t}</span>)}
      </button></li>; })}
  </ul>;
}
