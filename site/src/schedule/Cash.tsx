/**
 * Repaid from the cash there is (UX-128): the sources of cash, a row each; how the principal is taken from it, each way
 * with its own result on this loan; and the answer drawn as the cash against what is paid. The figures are the engine's.
 */
import { useMemo } from 'preact/hooks';
import { cashIn, streamAt, type CashWhat, type Take } from '../../../engine/cash';
import { cashLimits, ownPrincipal } from '../../../engine/cash-ways';
import { asPaid, isSchedule, repaymentSchedule, type Plan, type Schedule } from '../../../engine/schedule';
import { inr } from '../../../engine/util';
import { chartScale, tidyAmount } from '../money';
import { BUTTON, Choice, HINT, LABEL, LINK_BUTTON, TextField } from '../fields';
import { cashRow, MONTH_NAMES, rowSaid, streamsOf, TAKE_LIST, TAKE_WORDS, WHAT_WORDS, type CashRow, type CashSaid } from './cash';
import { monthsOf, planOf, shown, type Facts } from './model';
import { parseAmount } from '../../../engine/parse';
import type { CashWay } from '../../../engine/cash-ways';
import type { ComponentChildren } from 'preact';

type Put = (p: Partial<Facts>) => void;
/** A closed extra beside its question: words and an arrow, so it reads as something to open. */
export const FOLD = 'inline-flex min-h-11 cursor-pointer list-none items-center gap-2 text-ink [&::-webkit-details-marker]:hidden';
export const CHEV = <svg aria-hidden="true" viewBox="0 0 16 16" class="size-4 shrink-0 text-ink-muted group-open:rotate-180" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M3 6l5 5 5-5" /></svg>;
const WHATS = Object.keys(WHAT_WORDS) as CashWhat[];
const startMonth = (f: Facts) => planOf(f).start;

/** How much of the cash to leave unused, for every way of finding the schedule or the loan. */
/** A DSCR typed where a percentage is asked: 1.25 for a cushion of 25%. */
const cushionSlip = (typed: string) => { const n = Number(typed); return n > 1 && n < 2 ? String(Math.round((n - 1) * 10000) / 100) : undefined; };
const Cushion = ({ f, put, slip = cushionSlip(f.cover.trim()) }: { f: Facts; put: Put; slip?: string }) => <details class="group mt-6 border-t border-line pt-2" open={!!f.cover.trim()}><summary class={FOLD}>Keep a cushion for bad months{CHEV}</summary>
      <div class="max-w-[12rem]"><TextField id="fld-cover" label="Cushion over each instalment" value={f.cover} onCommit={(cover) => put({ cover })} inputMode="decimal" unit="%" /></div>
      {slip && <p data-testid="cushion-slip" class="mt-2 flex max-w-prose flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink">{f.cover.trim()}% leaves almost no cushion. A DSCR of {f.cover.trim()} is a cushion of {slip}%.<button type="button" class={LINK_BUTTON} onClick={() => put({ cover: slip })}>Use {slip}%</button></p>}
      <p class={HINT}>For example, 25 means that you have ₹125 of cash for every ₹100 of the instalment, a DSCR of 1.25. Banks look for a cushion, because one weak month should not stop an instalment. Empty means none.</p></details>;
/** The sources of cash, in the order they come. `remove` and `gone` are the page's own, so Undo works as on every list. */
export function CashRows({ f, put, remove, gone, added }: { f: Facts; put: Put; remove: (k: number, name: string) => ComponentChildren; gone: ComponentChildren; added: () => void }) {
  const rows = f.cash, H = monthsOf(f.holiday) ?? 0, T = monthsOf(f.tenure), streams = streamsOf(rows, H, T), start = startMonth(f);
  const set = (k: number, p: Partial<CashRow>) => put({ cash: rows.map((r, j) => (j === k ? { ...r, ...p } : r)) });
  const seasonal = rows.some((r) => r.what === 'season');
  return <div class="mt-4">
    <ol class="grid gap-6">
      {rows.map((r, k) => {
        const w = WHAT_WORDS[r.what], id = (x: string) => `fld-cash-${k}-${x}`, said = rowSaid(r, streams[k], start), regular = r.what === 'income' || r.what === 'rent';
        const bad = r.amount.trim() && parseAmount(r.amount) === undefined ? 'Type an amount, for example 5 L or 5,00,000.' : undefined;
        return <li key={k} data-testid="cash-row" class="min-w-0 border-t border-line pt-4 first:border-t-0 first:pt-0">
          <div class="flex min-h-11 items-center justify-between gap-3">
            <p class="font-medium text-ink">{rows.length > 1 ? `${k + 1}. ` : ''}{w.label}</p>
            {rows.length > 1 && remove(k, `source ${k + 1}, ${w.label}`)}
          </div>
          <div class="grid grid-cols-[minmax(0,11rem)_minmax(0,8.5rem)] gap-x-3 gap-y-4">
            <TextField id={id('amount')} label={w.amount} value={r.amount} onCommit={(amount) => set(k, { amount })} inputMode="decimal" unit="₹" tidy={tidyAmount} said={bad} />
            {regular && <TextField id={id('for')} label="For how long" value={r.for} onCommit={(t) => set(k, { for: t })} inputMode="numeric" unit="months" />}
            {r.what === 'freed' && <TextField id={id('left')} label="EMIs left" value={r.left} onCommit={(left) => set(k, { left })} inputMode="numeric" />}
            {r.what === 'once' && <TextField id={id('from')} label="Loan month" value={r.from} onCommit={(from) => set(k, { from })} inputMode="numeric" />}
            {r.what === 'rent' && <>
              <TextField id={id('from')} label="Starts in loan month" value={r.from} onCommit={(from) => set(k, { from })} inputMode="numeric" />
              <TextField id={id('rise')} label="Rise each year" value={r.rise} onCommit={(rise) => set(k, { rise })} inputMode="decimal" unit="%" /></>}
          </div>
          {r.what === 'season' && <fieldset class="mt-4 min-w-0"><legend class={LABEL}>The months it comes in</legend>
            <div id={id('months')} class="mt-2 grid max-w-[24rem] grid-cols-6 gap-1.5">{MONTH_NAMES.map((m, i) => { const on = r.months.includes(i + 1);
              return <button key={m} type="button" aria-pressed={on} onClick={() => set(k, { months: on ? r.months.filter((x) => x !== i + 1) : [...r.months, i + 1] })}
                class={`min-h-11 rounded-control text-sm ${on ? 'bg-ink text-canvas' : 'bg-ink/6 text-ink hover:bg-ink/12'}`}>{m}</button>; })}</div></fieldset>}
          {r.what === 'income' && <details class="group mt-2" open={!!(r.from.trim() || r.rise.trim())}><summary class={FOLD}>A different start, or a yearly rise{CHEV}</summary>
            <div class="grid grid-cols-[minmax(0,11rem)_minmax(0,8.5rem)] gap-x-3">
              <TextField id={id('from')} label="Starts in loan month" value={r.from} onCommit={(from) => set(k, { from })} inputMode="numeric" />
              <TextField id={id('rise')} label="Rise each year" value={r.rise} onCommit={(rise) => set(k, { rise })} inputMode="text" unit="%" />
            </div></details>}
          {said ? <p data-testid={`cash-said-${k}`} class="mt-2 text-sm text-ink text-pretty">{said}</p>
            : regular && <p class={`${HINT} mt-2`}>Leave “For how long” empty if it lasts to the end of the loan.</p>}
        </li>;
      })}
    </ol>
    {gone}
    <fieldset class="mt-6 min-w-0 border-t border-line pt-4"><legend class="sr-only">Add another source of cash</legend>
      <p class={LABEL}>Will your cash change during the loan?</p>
      <p class={HINT}>Add each change: an income that starts or stops, a rent, an EMI that ends, a harvest or a one-time sum.</p>
      <div class="mt-3 flex flex-wrap gap-2">{WHATS.map((w) => <button key={w} type="button" data-testid={`cash-add-${w}`} title={WHAT_WORDS[w].hint} class={BUTTON}
        onClick={() => { added(); const blankFirst = rows.length === 1 && !rows[0].amount.trim() && w !== 'income'; put({ cash: blankFirst ? [cashRow(w)] : [...rows, cashRow(w)] }); }}>Add {ADD[w]}</button>)}</div>
    </fieldset>
    {seasonal && <div class="mt-6 max-w-[14rem]"><TextField id="fld-cash-start" type="month" label="Month the loan is disbursed" value={f.start} onCommit={(start) => put({ start })} hint="It tells us which months of the loan your seasonal income comes in." /></div>}
    {rows.some((r) => r.what !== 'once') && <Cushion f={f} put={put} />}
    <CashShape plan={planOf(f)} />
  </div>;
}
const ADD: Record<CashWhat, string> = { income: 'a later monthly surplus', rent: 'a rent', freed: 'an EMI that will end', season: 'a seasonal income', once: 'a one-time sum' };

/** The cash typed so far, over the loan's life: one line, so a missing year shows before the schedule does. */
function CashShape({ plan }: { plan: Plan }) {
  const T = plan.tenureMonths, c = plan.cash;
  const at = useMemo(() => (c && T && T <= 600 && c.streams.every((s) => s.amount > 0 && Number.isInteger(s.from)) && c.streams.some((s) => s.what !== 'once') ? Array.from({ length: T }, (_, i) => cashIn(c, i + 1, plan.start)) : []), [JSON.stringify([c, T, plan.start])]);
  const top = Math.max(0, ...at);
  if (!at.length || !(top > 0)) return null;
  const none = at.slice(plan.holidayMonths ?? 0).filter((x) => x === 0).length, season = c!.streams.some((s) => s.what === 'season');
  return <figure data-testid="cash-shape" class="mt-6 max-w-[32rem]">
    <Lanes plan={plan} />
    <figcaption class="text-sm text-ink-muted">Your cash per month over the loan, ₹{inr(top)} at the highest</figcaption>
    <svg aria-hidden="true" viewBox="0 0 100 40" preserveAspectRatio="none" class="mt-2 h-20 w-full"><Steps at={at} top={top} H={40} class="fill-good/15 stroke-good" /></svg>
    <div aria-hidden="true" class="flex justify-between border-t border-line pt-1 text-xs text-ink-muted"><span>Month 1</span><span>Month {T}</span></div>
    {none > 0 && !season && <p class="mt-2 text-sm text-ink">{none} of the {T! - (plan.holidayMonths ?? 0)} months after the moratorium have no cash yet. Add what comes in then, or the instalments of those months stay unpaid.</p>}
  </figure>;
}
/** One lane a source, on the loan's own months: when each is on and off, and where two overlap or none is there. A tap opens its row. */
function Lanes({ plan }: { plan: Plan }) {
  const T = plan.tenureMonths!, H = plan.holidayMonths ?? 0, c = plan.cash!, pc = (m: number) => (m * 100) / T;
  if (c.streams.length < 2 && !H) return null;
  return <div data-testid="cash-lanes" class="mb-6">
    <p class="text-sm text-ink-muted">When each source is on</p>
    <ul class="mt-2 grid gap-2">{c.streams.map((s, k) => { const end = s.what === 'once' ? s.from : Math.min(T, s.to ?? T), on = s.what === 'season' && plan.start
      ? Array.from({ length: Math.max(0, end - s.from + 1) }, (_, i) => s.from + i).filter((m) => streamAt(s, m, plan.start) > 0) : undefined;
      return <li key={k}><button type="button" data-testid={`cash-lane-${k}`} class="block w-full text-left" onClick={() => document.getElementById(`fld-cash-${k}-amount`)?.focus()}>
        <span class="flex items-baseline justify-between gap-3 text-sm text-ink"><span class="min-w-0 truncate">{WHAT_WORDS[s.what].label}</span><span class="num shrink-0">₹{inr(s.amount)}{s.what === 'once' ? ' once' : ''}</span></span>
        <span aria-hidden="true" class="relative mt-1 block h-3 w-full rounded-sm bg-ink/6">
          {H > 0 && <span class="absolute inset-y-0 left-0 border-r border-dashed border-ink-muted" style={{ width: `${pc(H)}%` }} />}
          {on && T <= 240 ? on.map((m) => <span key={m} class="absolute inset-y-0 bg-good/70" style={{ left: `${pc(m - 1)}%`, width: `${pc(1)}%` }} />)
            : s.from <= T && <span class="absolute inset-y-0 rounded-sm bg-good/70" style={{ left: `${pc(s.from - 1)}%`, width: `max(3px, ${pc(end - s.from + 1)}%)` }} />}
        </span></button></li>; })}</ul>
    {H > 0 && <p class="mt-2 text-xs text-ink-muted">The dashed line is the end of the moratorium.</p>}
  </div>;
}
/** A line in steps with its light fill, one value a column. */
/** `late` begins the line where the cash does, so a moratorium shows no climb from nil. */
function Steps({ at, top, H, class: cls, late }: { at: number[]; top: number; H: number; class: string; late?: boolean }) {
  const w = 100 / at.length, y = (v: number) => (H - 1) * (1 - v / top) + 1;
  const a = late ? Math.max(0, at.findIndex((v) => v > 0)) : 0;
  const d = at.reduce((p, v, i) => (i < a || (i > a && v === at[i - 1]) ? p : `${p}${i > a ? `H${(i * w).toFixed(3)}V${y(v).toFixed(3)}` : `M${(i * w).toFixed(3)} ${y(v).toFixed(3)}`}`), '') + 'H100';
  return <><path d={`${d}V${H}H0Z`} class={cls.split(' ')[0]} /><path d={d} fill="none" vector-effect="non-scaling-stroke" stroke-width="2" class={cls.split(' ')[1]} /></>;
}

/** Each payment of a plan drawn small: principal in ink, interest in marigold. */
export function PlanShape({ plan, wide }: { plan: Plan; wide?: boolean }) {
  const key = JSON.stringify(plan);
  const bars = useMemo(() => { const made = repaymentSchedule(plan); if (!isSchedule(made)) return [];
    const s = asPaid(plan, made), rows = s.rows.map((r) => [r.principal + (r.prepaid ?? 0), Math.max(0, r.paid - r.principal)]).filter(([p, i], k) => p + i > 0 || (s.rows[k].k <= (plan.holidayMonths ?? 0)));
    // A long loan is drawn by about forty bars, each the average of its months.
    const by = Math.max(1, Math.ceil(rows.length / 40)), out: number[][] = [];
    for (let k = 0; k < rows.length; k += by) { const g = rows.slice(k, k + by); out.push([0, 1].map((j) => g.reduce((t, x) => t + x[j], 0) / g.length)); }
    return out; }, [key]);
  const top = Math.max(1, ...bars.map(([p, i]) => p + i)), w = 100 / Math.max(1, bars.length);
  return <svg aria-hidden="true" viewBox="0 0 100 24" preserveAspectRatio="none" class={`${wide ? 'h-7 w-16' : 'h-6 w-12'} shrink-0`}>
    {bars.map(([p, i], k) => { const hp = (p / top) * 24, hi = (i / top) * 24;
      return <g key={k}><rect x={k * w + w * 0.15} width={w * 0.7} y={24 - hp} height={hp} class="fill-ink/70" /><rect x={k * w + w * 0.15} width={w * 0.7} y={24 - hp - hi} height={hi} class="fill-marigold" /></g>; })}
  </svg>;
}

/** How the principal is taken: seven ways, each with what it makes of this loan and this cash. */
export function TakeChoice({ f, put, rows }: { f: Facts; put: Put; rows: ComponentChildren }) {
  const plan = planOf(f), regular = !!plan.cash?.streams.some((s) => s.what !== 'once'), key = JSON.stringify(plan);
  const seen = useMemo(() => Object.fromEntries(TAKE_LIST.filter((t) => t !== 'own').map((t) => {
    const p: Plan = { ...plan, cash: { ...(plan.cash ?? { streams: [] }), take: t } }, s = repaymentSchedule(p);
    return [t, isSchedule(s) ? { p, s } : undefined]; })) as Partial<Record<Take, { p: Plan; s: Schedule } | undefined>>, [key]);
  const all = Object.values(seen).filter((x) => !!x), least = Math.min(...all.filter((x) => !(x!.s.cash?.left ?? 0)).map((x) => x!.s.interest));
  const stuck = all.length > 0 && all.every((x) => (x!.s.cash?.left ?? 0) > 0);
  const m = (n: number) => shown(n, f.exact);
  const lefts = all.map((x) => x!.s.cash!.left), same = stuck && Math.max(...lefts) - Math.min(...lefts) < 1;
  const line = (t: Take) => { const x = seen[t]; if (!x || same) return undefined; const s = x.s, left = s.cash?.left ?? 0;
    return left > 0 ? `Leaves ${m(left)} unpaid at the end.` : `${Math.abs(s.first - s.last) < 1 && Math.abs(s.largest - s.first) < 1 ? `${m(s.first)} every time` : Math.abs(s.largest - s.first) < 1 ? `First and highest ${m(s.first)}` : `First ${m(s.first)}, highest ${m(s.largest)}`}. ${s.interest < 0.5 ? 'No interest' : `Interest ${m(s.interest)}${s.interest <= least + 1 && all.length > 1 ? ', the least' : ''}`}.`; };
  return <>
    {stuck && <p data-testid="take-stuck" data-stop class="mt-4 max-w-prose border-l-2 border-warn pl-3 text-base text-ink text-pretty">This cash does not repay the loan in {String(plan.tenureMonths)} months, however you repay the principal, because interest is paid first and too little is left for the principal. {same ? `${m(lefts[0])} stays unpaid at the end. ` : ''}Choose any way of repaying and continue. We then show how to repay {same ? `the ${m(lefts[0])}` : 'the rest of the loan'}.</p>}
    <Choice<Take> name="fld-take" legend="Way of repaying the principal" quiet value={f.take || undefined} onChange={(take) => put({ take })}
      options={TAKE_LIST.filter((t) => regular || t === 'own').map((t) => ({ value: t, label: TAKE_WORDS[t].label, hint: <><span class="block">{TAKE_WORDS[t].hint}</span>{line(t) && <span class="num mt-1 block text-ink">{line(t)}</span>}</>, ...(seen[t] ? { aside: <PlanShape plan={seen[t]!.p} wide /> } : {}) }))} />
    {f.take === 'own' && <fieldset class="mt-6 min-w-0 border-t border-line pt-4"><legend class="sr-only">The principal for each period</legend>
      <p class={LABEL}>Principal in each period</p>
      <OwnTally f={f} plan={plan} />
      {rows}
    </fieldset>}
  </>;
}
/** What the periods have to cover, and the most principal the first instalment's cash leaves: said before a figure is typed. */
function OwnTally({ f, plan }: { f: Facts; plan: Plan }) {
  const T = plan.tenureMonths, n = T ? (T - (plan.holidayMonths ?? 0)) / (plan.every ?? 1) : NaN;
  if (!(n >= 1)) return null;
  const typed = f.runs.reduce((a, r) => a + (Number(r.count.replace(/,/g, '')) || 0), 0), left = n - typed, full = plan.amount && plan.ratePct !== undefined ? { ...plan, runs: [{ count: n, principal: 0 }] } : undefined;
  const lim = full && plan.cash?.streams.length ? cashLimits({ ...full, cash: { ...plan.cash!, take: 'own' } }) : undefined;
  const need = full ? ownPrincipal({ ...full, cash: { streams: [], ...plan.cash, take: 'own' } }) : undefined;
  return <p data-testid="own-tally" class="mt-1 max-w-prose text-base text-ink-muted text-pretty">{inr(n)} instalments repay the loan{typed > 0 && left !== 0 ? (left > 0 ? `; ${inr(left)} still to fill in` : `; you have filled in ${inr(-left)} too many`) : ''}.
    {need ? ` If the principal were the same every time, it would be ${shown(need.level, false)}.` : ''}{lim && lim.first > 0 ? ` After the interest of ${shown(lim.interest, false)}, the cash for your first instalment leaves at most ${shown(lim.first, false)} for principal.` : ''}</p>;
}

/** The answer for a loan designed from the cash: does it repay, the cash against what is paid, and the ways out. */
export function CashAnswer({ said, plan, s, onWay }: { said: CashSaid; plan: Plan; s: Schedule; onWay: (w: CashWay) => void }) {
  return <div data-testid="cash-answer" class="mt-4">
    {said.fits && <p class="max-w-prose text-base text-ink text-pretty">{said.fits}</p>}
    {said.short && <div data-testid="cash-short" data-stop class="max-w-prose border-l-2 border-warn pl-3">
      <p class="text-base text-ink text-pretty">{said.short}</p>
      {said.ways.length > 0 && <><h3 class="mt-5 font-semibold text-ink">Any one of these repays the loan</h3>
        <ul class="mt-2 grid gap-3">{said.ways.map((w) => <li key={w.way.id} class="flex flex-wrap items-center gap-x-3 gap-y-1">
          <button type="button" data-testid={`cash-way-${w.way.id}`} class={`${LINK_BUTTON} text-left`} onClick={() => onWay(w.way)}>{w.text}</button>
          <span class="basis-full text-sm text-ink-muted text-pretty sm:basis-0 sm:grow">{w.does}</span></li>)}</ul></>}
      {said.instead && <p class="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1"><button type="button" data-testid="cash-instead" class={`${LINK_BUTTON} text-left`} onClick={() => onWay({ id: 'take' })}>Use all the cash first</button>
        <span class="basis-full text-sm text-ink-muted text-pretty sm:basis-0 sm:grow">{said.instead}</span></p>}
    </div>}
    <CashChart plan={plan} s={s} />
    {said.notes.map((t) => <p key={t} class="mt-4 max-w-prose text-base text-ink text-pretty">{t}</p>)}
    {said.phases.length > 1 && <Phases said={said} />}
  </div>;
}

/** The signature picture: the cash as a line in steps, and under it each payment's interest and principal. What stands
 * between the payment and the line is the cushion; nothing may stand above it. */
function CashChart({ plan, s }: { plan: Plan; s: Schedule }) {
  const key = JSON.stringify(plan), every = plan.every ?? 1, T = plan.tenureMonths ?? s.rows.length, H = plan.holidayMonths ?? 0;
  const d = useMemo(() => {
    const cash = plan.cash!.streams.some((x) => x.what !== 'once') ? Array.from({ length: T }, (_, i) => cashIn(plan.cash!, i + 1, plan.start)) : [];
    // A payment every few months is set against one month's cash, so both read per month.
    const pay = Array.from({ length: T }, (_, i) => { const k = i + 1, r = s.rows.find((x) => x.k === (k <= H ? k : H + Math.ceil((k - H) / every) * every));
      const by = k <= H ? 1 : every; return r ? [r.principal / by, Math.max(0, r.paid - r.principal) / by] : [0, 0]; });
    return { cash, pay, top: Math.max(1, ...cash, ...pay.map(([p, i]) => p + i)) };
  }, [key]);
  // Three or four round marks on the scale, its unit said once in the caption.
  const unit = chartScale([d.top]).unit, one = unit === 'crore' ? 1e7 : unit === 'lakh' ? 1e5 : 1e3, raw = d.top / one / 3, ten = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((x) => x * ten).find((x) => x >= raw)!, marks = Array.from({ length: Math.floor(d.top / one / step) + 1 }, (_, i) => +(i * step).toPrecision(6));
  const W = 100 / T, area = (v: (i: number) => number, base: (i: number) => number) => {
    const y = (x: number) => (60 * (1 - x / (d.top * 1.06))).toFixed(3); let up = '', down = '';
    for (let i = 0; i < T; i++) { up += `${i ? 'L' : 'M'}${(i * W).toFixed(3)} ${y(v(i))}L${((i + 1) * W).toFixed(3)} ${y(v(i))}`; down = `L${((i + 1) * W).toFixed(3)} ${y(base(i))}L${(i * W).toFixed(3)} ${y(base(i))}` + down; }
    return `${up}${down}Z`; };
  const years = T / 12, gap = years > 24 ? 5 : years > 12 ? 3 : years > 6 ? 2 : 1, ticks = Array.from({ length: Math.floor(years / gap) + 1 }, (_, i) => i * gap);
  return <figure data-testid="cash-chart" class="mt-6 max-w-[44rem]">
    <figcaption class="font-medium text-ink">{d.cash.length ? 'Your cash against what you pay' : 'What you pay'}, in ₹ {unit} per month</figcaption>
    <div class="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-muted">
      {d.cash.length > 0 && <span class="inline-flex items-center gap-1.5"><span aria-hidden="true" class="inline-block h-0.5 w-4 bg-good" />Cash available</span>}
      <span class="inline-flex items-center gap-1.5"><span aria-hidden="true" class="inline-block size-2.5 rounded-sm bg-marigold" />Interest</span>
      <span class="inline-flex items-center gap-1.5"><span aria-hidden="true" class="inline-block size-2.5 rounded-sm bg-ink/45" />Principal</span>
      {H > 0 && <span class="inline-flex items-center gap-1.5"><span aria-hidden="true" class="inline-block size-2.5 border-r border-dashed border-ink-muted bg-ink/10" />Moratorium</span>}
    </div>
    <div aria-hidden="true" class="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-2">
      <div class="num relative h-44 w-8 text-right text-xs text-ink-muted">{marks.map((t) => <span key={t} class="absolute right-0 -translate-y-1/2 whitespace-nowrap" style={{ top: `${(1 - (t * one) / (d.top * 1.06)) * 100}%` }}>{t}</span>)}</div>
      <div class="relative h-44 border-b border-line">
        {H > 0 && <span class="absolute inset-y-0 left-0 border-r border-dashed border-line bg-ink/4" style={{ width: `${H * W}%` }}></span>}
        <svg viewBox="0 0 100 60" preserveAspectRatio="none" class="absolute inset-0 size-full">
          <path d={area((i) => d.pay[i][1], () => 0)} class="fill-marigold" />
          <path d={area((i) => d.pay[i][1] + d.pay[i][0], (i) => d.pay[i][1])} class="fill-ink/45" />
          {d.cash.length > 0 && <Steps at={d.cash} late top={d.top * 1.06} H={60} class="fill-transparent stroke-good" />}
        </svg>
      </div>
      <span />
      <div class="num relative h-5 text-xs text-ink-muted">{ticks.map((y) => <span key={y} class={`absolute top-1 whitespace-nowrap ${y === 0 ? '' : y * 12 >= T ? '-translate-x-full' : '-translate-x-1/2'}`} style={{ left: `${(y * 12 * 100) / T}%` }}>{y === 0 ? 'Year 0' : y}</span>)}</div>
    </div>
  </figure>;
}

/** The stretches over which the cash stays the same: four columns on a phone and beside the paper, the two parts of the payment where the table itself has room. */
function Phases({ said }: { said: CashSaid }) {
  const t = (x: string) => x.replace(/₹/g, ''), cashOn = said.phases.some((x) => x.cash), c = 'py-2 pl-2 text-right align-top';
  return <div class="@container mt-6 max-w-[44rem]"><table data-testid="cash-phases" class="num w-full border-collapse text-sm">
    <caption class="pb-2 text-left text-base font-medium text-ink">Period by period, in rupees</caption>
    <thead><tr class="border-b border-line text-ink-muted"><th scope="col" class="py-2 text-left font-normal">Months</th>{cashOn && <th scope="col" class={`${c} font-normal`}>Cash per month</th>}<th scope="col" class={`${c} font-normal`}>Instalment</th>
      <th scope="col" class={`${c} hidden font-normal @xl:table-cell`}>Interest</th><th scope="col" class={`${c} hidden font-normal @xl:table-cell`}>Principal</th><th scope="col" class={`${c} font-normal`}>Balance</th></tr></thead>
    <tbody>{said.phases.map((x) => <tr key={x.months} class="border-b border-line text-ink"><th scope="row" class="whitespace-nowrap py-2 text-left align-top font-normal">{x.months}{x.holiday && <span class="block text-ink-muted">Moratorium</span>}</th>{cashOn && <td class={c}>{t(x.cash)}</td>}<td class={c}>{t(x.paid)}</td>
      <td class={`${c} hidden @xl:table-cell`}>{t(x.interest)}</td><td class={`${c} hidden @xl:table-cell`}>{t(x.principal)}</td><td class={c}>{t(x.closing)}</td></tr>)}</tbody>
  </table></div>;
}
