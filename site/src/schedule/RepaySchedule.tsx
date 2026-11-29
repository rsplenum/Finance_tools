/**
 * The repayment schedule (REPAY1, D-BIZ-32): any loan, any way of repaying it, month by month. The default path asks
 * eight facts (CLAUDE.md 17): the loan, the rate, the whole tenure with the holiday inside it, the holiday, whether its
 * interest is paid or added (asked only with a holiday), how often, how it is repaid and the month drawn (optional).
 * Each way of repaying asks its own one fact under it; prepayments, rate changes and the rest sit in More options.
 * Nothing shows before it is true: until the facts are in, a count and chips of what is left. Figures: the engine's
 * (engine/schedule.ts), each worked a second time (engine/schedule-check.ts) and withheld if the two disagree.
 */
import { useMemo, useState } from 'preact/hooks';
import { Schedule } from '../dscr/Schedule';
import { Downloads } from '../Downloads';
import { AnswerBar, BUTTON, Choice, HINT, LABEL, MoreOptions, SelectField, StartLine, TextField, useKept, useStart } from '../fields';
import { parseAmount } from '../../../engine/parse';
import { inr } from '../../../engine/util';
import { isSchedule, repaymentSchedule, KINDS, TIERS_MOST, type Kind, type Need, type Plan } from '../../../engine/schedule';
import { answerOf, blank, EVERY_OPTIONS, KIND_WORDS, monthsOf, needWords, type Facts, type Pair } from './model';
import { fileName, scheduleDoc } from './document';

/** Each way of repaying drawn from the engine on one stock loan, so its shape is seen before it is chosen: bars only, no figure. */
const SHAPE_PLAN: Plan = { amount: 1000000, ratePct: 12, tenureMonths: 48, holidayMonths: 0, every: 3, kind: 'emi', exact: true };
const SHAPE_PARTS: Partial<Record<Kind, Partial<Plan>>> = {
  step: { stepPct: 15 }, tiered: { tiers: [{ count: 8, instalment: 50000 }, { count: 8 }] }, staggered: { shares: [10, 20, 30, 40] },
  balloon: { balloon: 450000 }, negotiated: { runs: [{ count: 6, principal: 30000 }, { count: 10 }] },
};
function KindShape({ kind }: { kind: Kind }) {
  const bars = useMemo(() => {
    const s = repaymentSchedule({ ...SHAPE_PLAN, kind, ...SHAPE_PARTS[kind] });
    return isSchedule(s) ? s.rows.filter((r) => r.instalment).map((r) => [r.principal, r.interest]) : [];
  }, [kind]);
  const top = Math.max(1, ...bars.map(([p, i]) => p + i)), w = 100 / Math.max(1, bars.length);
  return <svg aria-hidden="true" viewBox="0 0 100 24" preserveAspectRatio="none" class="mt-1.5 h-6 w-28">
    {bars.map(([p, i], k) => {
      const hp = (p / top) * 24, hi = (i / top) * 24;
      return <g key={k}><rect x={k * w + w * 0.15} width={w * 0.7} y={24 - hp} height={hp} class="fill-ink" />
        <rect x={k * w + w * 0.15} width={w * 0.7} y={24 - hp - hi} height={hi} class="fill-marigold" /></g>;
    })}
  </svg>;
}

const say = (s: string) => { const n = s.trim() ? parseAmount(s) : undefined; return n !== undefined && Number.isFinite(n) && n > 0 ? `₹${inr(n)}` : undefined; };
const months = (s: string) => { const n = monthsOf(s); return n === undefined || !s.trim() ? undefined : n >= 12 && n % 12 === 0 ? `${n} months, ${n / 12} year${n === 12 ? '' : 's'}` : `${n} months`; };

function Pairs({ id, rows, set, count, amount, last }: { id: string; rows: Pair[]; set: (r: Pair[]) => void; count: string; amount: string; last: string }) {
  const put = (k: number, p: Partial<Pair>) => set(rows.map((r, j) => (j === k ? { ...r, ...p } : r)));
  return <div class="mt-4 grid gap-3">
    {rows.map((r, k) => <div key={k} class="grid grid-cols-2 gap-3">
      <TextField id={`fld-${id}-${k}-count`} label={`${count} ${k + 1}`} value={r.count} onCommit={(t) => put(k, { count: t })} inputMode="numeric" />
      {k < rows.length - 1
        ? <TextField id={`fld-${id}-${k}-amount`} label={amount} value={r.amount} onCommit={(t) => put(k, { amount: t })} inputMode="decimal" unit="₹" said={say(r.amount)} />
        : <p class={`${HINT} self-end pb-3`}>{last}</p>}
    </div>)}
    <div class="flex gap-4">
      {rows.length < TIERS_MOST && <button type="button" class={BUTTON} onClick={() => set([...rows, { count: '', amount: '' }])}>Add one</button>}
      {rows.length > 2 && <button type="button" class={BUTTON} onClick={() => set(rows.slice(0, -1))}>Remove the last</button>}
    </div>
  </div>;
}

export function RepaySchedule() {
  const [f, setF] = useState<Facts>(blank);
  useKept('schedule', f, setF, blank());
  const c = useStart('schedule', f, setF, blank);
  const put = (p: Partial<Facts>) => setF((x) => ({ ...x, ...p }));
  const a = useMemo(() => answerOf(f), [f]);
  const holiday = monthsOf(f.holiday) ?? 0, kind = f.kind || undefined;
  const principalKind = kind && ['equal-principal', 'staggered', 'bullet', 'negotiated'].includes(kind);

  return <div>
    <StartLine c={c} />
    <div class="mt-6 grid gap-x-12 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
      <form onSubmit={(e) => e.preventDefault()} class="min-w-0">
        <TextField id="fld-amount" label="Loan amount" value={f.amount} onCommit={(t) => put({ amount: t })} inputMode="decimal" unit="₹" said={say(f.amount)} hint="Like 25 L or 1.2 Cr." />
        <div class="mt-6"><TextField id="fld-rate" label="Rate of interest, a year" value={f.rate} onCommit={(t) => put({ rate: t })} inputMode="decimal" unit="%" /></div>
        <div class="mt-6"><TextField id="fld-tenure" label="Whole tenure, the holiday inside it" value={f.tenure} onCommit={(t) => put({ tenure: t })} said={months(f.tenure)} hint="In months, or like 7 years." /></div>
        <div class="mt-6"><TextField id="fld-holiday" label="Holiday before the first instalment" value={f.holiday} onCommit={(t) => put({ holiday: t })} said={months(f.holiday)} hint="Months; 0 for none." inputMode="numeric" /></div>
        {holiday > 0 && <Choice name="fld-holidayInterest" legend="The holiday’s interest" value={f.holidayInterest || undefined} onChange={(v) => put({ holidayInterest: v })}
          options={[{ value: 'paid', label: 'Paid each month' }, { value: 'added', label: 'Added to the loan' }]} />}
        <div class="mt-6"><SelectField id="fld-every" label="An instalment every" value={f.every} options={EVERY_OPTIONS} placeholder="Choose" onChange={(v) => put({ every: v as Facts['every'] })} /></div>
        <Choice name="fld-kind" legend="How it is repaid" value={kind} onChange={(v) => put({ kind: v })} columns
          options={KINDS.map((k) => ({ value: k, label: KIND_WORDS[k].label, hint: <>{KIND_WORDS[k].hint}<KindShape kind={k} /></> }))} />
        {kind === 'step' && <div class="mt-6"><TextField id="fld-step" label="Step each year" value={f.step} onCommit={(t) => put({ step: t })} inputMode="text" unit="%" hint="Like 10; −5 for a falling instalment." /></div>}
        {kind === 'balloon' && <div class="mt-6"><TextField id="fld-balloon" label="Balloon with the last instalment" value={f.balloon} onCommit={(t) => put({ balloon: t })} inputMode="decimal" unit="₹" said={say(f.balloon)} /></div>}
        {kind === 'staggered' && <div class="mt-6"><TextField id="fld-shares" label="Each year’s share of the loan" value={f.shares} onCommit={(t) => put({ shares: t })} unit="%" hint="In order, adding up to 100: like 10, 20, 30, 40." /></div>}
        {kind === 'tiered' && <fieldset class="mt-6"><legend class={LABEL}>The tiers</legend>
          <Pairs id="tier" rows={f.tiers} set={(t) => put({ tiers: t })} count="Instalments in tier" amount="Each instalment" last="The last tier’s instalment is worked out." /></fieldset>}
        {kind === 'negotiated' && <fieldset class="mt-6"><legend class={LABEL}>The agreed principal</legend>
          <Pairs id="run" rows={f.runs} set={(t) => put({ runs: t })} count="Instalments in run" amount="Principal each" last="The last run repays the rest, equally." /></fieldset>}
        <div class="mt-6"><TextField id="fld-start" type="month" label="Month the loan is drawn (optional)" value={f.start} onCommit={(t) => put({ start: t })} hint="Names the months and the financial years; without it, Month 1, Year 1." /></div>

        <MoreOptions what="prepayments, rate changes, figures to the paisa">
          {principalKind && Number(f.every) > 1 && <label class="mt-2 flex items-start gap-3"><input type="checkbox" class="mt-1 size-5" checked={f.interestMonthly} onChange={(e) => put({ interestMonthly: e.currentTarget.checked })} />
            <span>Interest paid every month, the principal every {EVERY_OPTIONS.find((o) => o.value === f.every)?.label.slice(6).toLowerCase()}</span></label>}
          <fieldset class="mt-6"><legend class={LABEL}>Part-prepayments</legend>
            {f.prepay.map((x, k) => <div key={k} class="mt-3 grid grid-cols-2 gap-3">
              <TextField id={`fld-prepay-${k}-at`} label="With instalment" value={x.at} inputMode="numeric" onCommit={(t) => put({ prepay: f.prepay.map((y, j) => (j === k ? { ...y, at: t } : y)) })} />
              <TextField id={`fld-prepay-${k}-amount`} label="Amount" value={x.amount} inputMode="decimal" unit="₹" said={say(x.amount)} onCommit={(t) => put({ prepay: f.prepay.map((y, j) => (j === k ? { ...y, amount: t } : y)) })} />
              <div class="col-span-2"><SelectField id={`fld-prepay-${k}-then`} label="Then" value={x.then} onChange={(v) => put({ prepay: f.prepay.map((y, j) => (j === k ? { ...y, then: v as 'sooner' | 'smaller' } : y)) })}
                options={[{ value: 'sooner', label: 'Keep the instalment, finish sooner' }, { value: 'smaller', label: 'Keep the end, a smaller instalment' }]} /></div>
            </div>)}
            <button type="button" class={`${BUTTON} mt-3`} onClick={() => put({ prepay: [...f.prepay, { at: '', amount: '', then: 'sooner' }] })}>Add a prepayment</button>
          </fieldset>
          <fieldset class="mt-6"><legend class={LABEL}>Rate changes</legend>
            {f.rates.map((x, k) => <div key={k} class="mt-3 grid grid-cols-2 gap-3">
              <TextField id={`fld-rate-${k}-at`} label="From instalment" value={x.at} inputMode="numeric" onCommit={(t) => put({ rates: f.rates.map((y, j) => (j === k ? { ...y, at: t } : y)) })} />
              <TextField id={`fld-rate-${k}-rate`} label="New rate" value={x.rate} inputMode="decimal" unit="%" onCommit={(t) => put({ rates: f.rates.map((y, j) => (j === k ? { ...y, rate: t } : y)) })} />
            </div>)}
            <button type="button" class={`${BUTTON} mt-3`} onClick={() => put({ rates: [...f.rates, { at: '', rate: '' }] })}>Add a rate change</button>
          </fieldset>
          <label class="mt-6 flex items-start gap-3"><input type="checkbox" class="mt-1 size-5" checked={f.exact} onChange={(e) => put({ exact: e.currentTarget.checked })} />
            <span>Figures to the paisa, unrounded<span class={`block ${HINT}`}>Otherwise as a lender rounds: interest to the rupee, the instalment up to the next rupee.</span></span></label>
        </MoreOptions>
        {/* RC-8: the answer in a line under the questions on a phone, and the one place it is read out as it changes. */}
        <AnswerBar to="answer" testid="schedule-bar" text={barText(a)} />
      </form>

      <section id="answer" aria-labelledby="answer-h" class="mt-10 min-w-0 lg:mt-0">
        {/* RC-10: the schedule's own h3s sit under this, never straight under the page title. */}
        <h2 id="answer-h" class="sr-only">The answer</h2>
        {'needs' in a ? <Needs needs={a.needs} plan={a.plan} /> : a.blocked.length ? (
          <p data-testid="schedule-blocked" class="rounded-card bg-surface p-4 text-ink">The schedule is withheld: worked a second way, it did not agree ({a.blocked[0]}). Please tell us the figures you typed.</p>
        ) : <>
          <div data-testid="schedule-hero">
            <p class="text-sm font-medium text-ink-muted">{a.hero.label}</p>
            <p class="mt-1 flex flex-wrap items-baseline gap-x-3"><span class="figure text-hero text-ink tabular-nums">{a.hero.figure}</span><span class="text-lg text-ink-muted">{a.hero.per}</span></p>
          </div>
          {a.vsEmi && <p data-testid="schedule-vs-emi" class="mt-3 text-sm text-ink">{a.vsEmi.text}</p>}
          {a.saves && <p data-testid="schedule-saves" class="mt-2 text-sm text-ink">{a.saves}</p>}
          {a.notes.map((t) => <p key={t} class="mt-2 text-sm text-ink">{t}</p>)}
          <div class={a.vsEmi || a.saves || a.notes.length ? 'mt-6' : ''}><Schedule sch={a.view} /></div>
          <div id="download" class="mt-10">
            <Downloads pre="schedule" cards doc={(today) => scheduleDoc(a, today)} name={(k) => fileName(a, k)} />
          </div>
          <p class={`${HINT} mt-6`}>Worked as most lenders do, said in full on the paper; a lender’s own schedule may round or date its instalments differently.</p>
        </>}
      </section>
    </div>
  </div>;
}

/** The bar's line: the answer's figure and its whole interest, or the facts still needed. */
function barText(a: ReturnType<typeof answerOf>): string {
  if ('needs' in a) return `${a.needs.length === 1 ? '1 fact left' : `${a.needs.length} facts left`} for the schedule`;
  if (a.blocked.length) return 'The schedule is withheld: worked a second way, it did not agree.';
  return `${a.hero.label}: ${a.hero.figure} ${a.hero.per} · interest in all ₹${a.view.interest}`;
}

function Needs({ needs, plan }: { needs: Need[]; plan: Plan }) {
  return <div data-testid="schedule-needs">
    <h2 class="text-sm font-medium text-ink-muted">{needs.length === 1 ? '1 fact left' : `${needs.length} facts left`} for the schedule</h2>
    <ul class="mt-3 flex flex-wrap gap-2">
      {needs.map((n) => { const [t, to] = needWords(n, plan); return <li key={n}>
        <a href={`#${to}`} class="inline-flex min-h-11 items-center rounded-full bg-ink/6 px-4 text-sm text-ink hover:bg-ink/12">{t}</a></li>; })}
    </ul>
  </div>;
}
