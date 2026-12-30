/**
 * The repayment schedule (REPAY1, D-BIZ-32): any loan, any way of repaying it, month by month, asked as a walk (FLOW3,
 * D-UX-435): how it is repaid, the loan and its rate, the tenure, the instalments (Professional) and the kind's own terms,
 * then the schedule. Simple asks how it is repaid, the loan, the rate, the whole tenure, the kind's own fact and, with a
 * holiday, its interest; it takes the rest from engine/data/defaults.json, each with its reason (no holiday, monthly,
 * rounded as a lender rounds, interest with each instalment). Professional walks the same steps and shows each assumption
 * on its step, filled and tagged, with the month drawn, lump sums and rate changes. A figure a later answer left behind is
 * flagged on its step with what fits (engine/schedule-links.ts).
 * Nothing shows before it is true: until the facts are in, a count and chips of what is left. Figures: the engine's
 * (engine/schedule.ts), each worked a second time (engine/schedule-check.ts) and withheld if the two disagree.
 */
import { rangeFill } from '../range';
import { TellUs } from '../worked/Stop';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Downloads } from '../Downloads';
import { ExampleLink, ExampleScope, useExample, type ExampleCase } from '../LoadExample';
import { isoDate } from '../download';
import { Stack as PreviewStack } from '../worked/Stack';
import { afterDraw, AnswerBar, BUTTON, Choice, FILLED, goTo, HINT, How, LABEL, Ledger, LINK_BUTTON, STEP_HEAD, ToolTitle, SelectField, TextField, useHeld, useKept, useStart } from '../fields';
import { Stack, Total, type ReviewChapter, type ReviewLine } from '../worked/Review';
import { InlineBool, InlineChoice, InlineText } from '../worked/InlineEdit';
import { ModuleShell } from '../worked/ModuleShell';
import type { SheetFindings, SheetKpi } from '../worked/LiveSheet';
import { Empties, GO } from '../worked/go';
import { fault, misread, SHARED } from '../words';
import { MoreLine, ProSlot, countMore, keepPlace, moreOf, type More } from '../worked/Assumed';
import { ModeRow, ModeSwitch } from '../worked/ModeSwitch';
import { StartRow } from '../worked/StartRow';
import { useProWay } from '../worked/ProFields';
import { Resume } from '../worked/Resume';
import { parseAmount } from '../../../engine/parse';
import { inr } from '../../../engine/util';
import { isSchedule, repaymentSchedule, MOST, KINDS, TIER_SETS, TIERS_MOST, tierTyped, type Kind, type Need, type Plan } from '../../../engine/schedule';
import { Sheet } from '../worked/Sheet';
import type { ScheduleMisfit } from '../../../engine/schedule-links';
import { amountTyped, answerOf, ASSUMED, blank, EVERY_OPTIONS, example, KIND_WORDS, shown, slideTier, monthsOf, needWords, misfitsOf, takeMisfit, MISFIT_NEED, PRESET_WORDS, presetFacts, surplusesIn, TIER_SET_WORDS, tierDrawingOf, type Answer, type Facts, type Pair, type Preset, type TierPair } from './model';
import { Asked } from '../worked/answer/parts';
import { TierBlocks } from '../worked/TierBlocks';
import { Outline } from '../worked/Outline';
import { fileName, scheduleDoc } from './document';
import { carriedOf } from './carry';
import { termWords } from '../term';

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
  return <svg aria-hidden="true" viewBox="0 0 100 24" preserveAspectRatio="none" class="h-5 w-10 shrink-0">
    {bars.map(([p, i], k) => {
      const hp = (p / top) * 24, hi = (i / top) * 24;
      return <g key={k}><rect x={k * w + w * 0.15} width={w * 0.7} y={24 - hp} height={hp} class="fill-ink" />
        <rect x={k * w + w * 0.15} width={w * 0.7} y={24 - hp - hi} height={hi} class="fill-marigold" /></g>;
    })}
  </svg>;
}

const say = (s: string) => { const n = s.trim() ? parseAmount(s) : undefined; return n !== undefined && Number.isFinite(n) && n > 0 ? `₹${inr(n)}` : undefined; };
/** The loan amount misread: on the tiered plan it may be left empty, so the line says so (COPY2 carried). */
const TIERED_AMOUNT = fault('Type the loan amount in rupees, for example 25 L or 1.2 Cr, or leave it empty for the maximum loan the tiers repay.');
const amountFix = (kind?: Kind | '') => (kind === 'tiered' ? TIERED_AMOUNT : misread.amount('the loan amount', '25 L or 1.2 Cr'));
/** An amount read back, or, typed and not read, what to type, at the box (COPY4): the figure, its unit and an example. */
const sayOr = (s: string, what: string, example = '25 L or 1.2 Cr') => say(s) ?? (s.trim() && parseAmount(s) === undefined ? misread.amount(what, example) : undefined);
/** A span said in months and in years (SCHED3, EL-17 point 8): "90 months, 7 years 6 months", whichever was typed; the
 * years in the DSCR's own words (`termWords`). */
/** Under the tenure's box, the span in the unit not typed: 90 is "7 years 6 months", 7 years is "84 months". */
const other = (s: string) => { const n = monthsOf(s); return n === undefined || !s.trim() ? undefined : /y/i.test(s) ? `${n} month${n === 1 ? '' : 's'}` : n >= 12 ? termWords(n) : `${n} month${n === 1 ? '' : 's'}`; };
const months = (s: string) => { const n = monthsOf(s); return n === undefined || !s.trim() ? undefined : `${n} month${n === 1 ? '' : 's'}${n >= 12 ? `, ${termWords(n)}` : ''}`; };

function Pairs({ id, rows, set, count, amount, last, lists }: { id: string; rows: Pair[]; set: (r: Pair[]) => void; count: string; amount: string; last: string; lists: Lists }) {
  const put = (k: number, p: Partial<Pair>) => set(rows.map((r, j) => (j === k ? { ...r, ...p } : r)));
  return <div class="mt-4 grid gap-3">
    {rows.map((r, k) => <div key={k} data-testid={`${id}-row`} class="grid grid-cols-[7rem_minmax(0,12rem)_auto] gap-x-3">
      <TextField id={`fld-${id}-${k}-count`} label={`${count} ${k + 1}`} value={r.count} onCommit={(t) => put(k, { count: t })} inputMode="numeric" />
      {k < rows.length - 1
        ? <TextField id={`fld-${id}-${k}-amount`} label={amount} value={r.amount} onCommit={(t) => put(k, { amount: t })} inputMode="decimal" unit="₹" said={sayOr(r.amount, `the principal of run ${k + 1}`, '5,00,000 or 5 L')} />
        : <p class={`${HINT} row-start-2 col-start-2 self-center`}>{last}</p>}
      {rows.length > 2 && <RemoveOne name={`run ${k + 1}`} tid={`${id}-remove-${k}`} onClick={() => lists.drop('runs', k, `run ${k + 1}`)} />}
    </div>)}
    <Removed lists={lists} list="runs" />
    {rows.length < TIERS_MOST && <div><button type="button" class={BUTTON} onClick={() => { lists.added(); set([...rows, { count: '', amount: '' }]); }}>Add a run</button></div>}
  </div>;
}

/** Which list an item was removed from (the wizard test, point 9: delete at any time, and undo it). */
type ListKey = 'prepay' | 'rates' | 'tiers' | 'runs';
interface Lists { drop: (list: ListKey, k: number, name: string) => void; undo: () => void; added: () => void; gone?: { list: ListKey; at: number; item: unknown; name: string } }
/** One item's remove, a cross on its row with its name read out (as the eligibility's incomes have it). */
const ROW_TID: Record<ListKey, string> = { prepay: 'lump-row', rates: 'rate-row', tiers: 'tier-row', runs: 'run-row' };
function RemoveOne({ name, tid, onClick }: { name: string; tid: string; onClick: () => void }) {
  return <button type="button" data-testid={tid} aria-label={`Remove ${name}`} onClick={onClick}
    class="col-start-3 row-start-2 inline-flex size-11 shrink-0 items-center justify-center self-center rounded-full text-ink-muted hover:bg-ink/6 hover:text-ink">
    <svg aria-hidden="true" viewBox="0 0 16 16" class="size-4" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M4 4l8 8M12 4l-8 8" /></svg></button>;
}
/** The line after a remove: what went, and Undo, until the next add or remove. */
function Removed({ lists, list }: { lists: Lists; list: ListKey }) {
  // Focus goes to Undo, never back to the top of the page (smooth-flow 10).
  const undo = useRef<HTMLButtonElement>(null), on = lists.gone?.list === list;
  useEffect(() => { if (on) undo.current?.focus(); }, [on, lists.gone]);
  return lists.gone?.list === list ? <p role="status" data-testid={`${list}-removed`} class="mt-3 flex flex-wrap items-center gap-x-3 text-sm text-ink">
    <span>Removed {lists.gone.name}.</span><button type="button" ref={undo} data-testid={`${list}-undo`} class={LINK_BUTTON} onClick={lists.undo}>Undo</button></p> : null;
}

/** Each set-by choice's line: which EMIs are typed, and what the surplus does then. */
const TIER_SET_HINTS = {
  every: 'Type each tier’s EMI; the last is calculated. A surplus, if typed, is only checked.',
  first: 'Type the first tier’s EMI; each other tier’s follows its own surplus.',
  last: 'Type the last tier’s EMI; each other tier’s follows its own surplus.',
  own: 'Type or slide the EMI of any tiers; those left empty share the rest by their surplus.',
} as const;
const PRESETS: Preset[] = ['largest', 'firstLow', 'leastInterest'];

/** A tier's EMI on a slider up to its surplus (UX-20.13): moving it sets that tier, the engine works the rest live. */
function TierSlider({ k, max, value, onPick }: { k: number; max: number; value: number; onPick: (v: number) => void }) {
  const step = max >= 20000 ? 100 : max >= 2000 ? 10 : 1;
  return <label class="mt-2 flex items-center gap-3">
    <span class="sr-only">EMI of tier {k + 1}, up to its surplus</span>
    <input type="range" data-testid={`tier-${k}-slider`} class="h-11 min-w-0 flex-1 accent-marigold" min={step} max={max} step={step} style={rangeFill(Math.min(max, Math.max(step, value)), step, max)}
      value={Math.min(max, Math.max(step, value))} onInput={(e) => onPick(Number(e.currentTarget.value))} />
    <span class={`${HINT} shrink-0 num`}>up to ₹{inr(max)}</span>
  </label>;
}

/**
 * The tiers (UX-19.2): whose EMI is set, then each tier's instalments, its surplus (the most it can give to the EMI) and
 * its EMI, typed where it is set, else the engine's worked figure once there is one.
 */
function Tiers({ f, put, a, onLoan, lists }: { f: Facts; put: (p: Partial<Facts>) => void; a: ReturnType<typeof answerOf>; onLoan: () => void; lists: Lists }) {
  const set = f.tierSet || undefined, rows = f.tiers, n = rows.length, aim = f.aim || undefined;
  const [note, setNote] = useState('');
  const putRow = (k: number, p: Partial<TierPair>) => put({ aim: '', tiers: rows.map((r, j) => (j === k ? { ...r, ...p } : r)) });
  const ok = !('needs' in a) && !a.blocked.length ? a : undefined, worked = ok?.tiers?.rows;
  const ready = surplusesIn(f), emis = rows.map((_, k) => ok?.s.tiers?.[k]?.instalment);
  // Every preset stays on offer whichever way the EMIs are set (UX-21.2); one that cannot work yet says what it needs and
  // takes the reader to it, never greyed out.
  const pick = (x: Preset) => {
    if (!ready) {
      const k = rows.findIndex((r) => !(r.count.trim() && (r.surplus ?? '').trim()));
      setNote('Type each tier’s instalments and surplus first: the surplus sets the EMIs.');
      document.getElementById(`fld-tier-${Math.max(0, k)}-${rows[Math.max(0, k)]?.count.trim() ? 'surplus' : 'count'}`)?.focus();
      return;
    }
    if (x !== 'largest' && !f.amount.trim()) { setNote(`${PRESET_WORDS[x].label} needs the loan amount; left empty, the tiers are set for the maximum loan.`); document.getElementById('fld-amount')?.focus(); return; }
    const p = presetFacts(f, x);
    if (!p) { setNote(`${PRESET_WORDS[x].label}: not possible for this loan; the surpluses cannot repay it.`); return; }
    setNote(''); put(p);
  };
  return <fieldset class="mt-6 min-w-0"><legend class={LABEL}>The tiers</legend>
    <Choice name="fld-tierSet" legend="Set the EMI of" value={set} onChange={(v) => put({ aim: '', tierSet: v })}
      options={TIER_SETS.map((v) => ({ value: v, label: TIER_SET_WORDS[v], hint: TIER_SET_HINTS[v] }))} />
    <div data-testid="tier-presets" class="mt-6" role="group" aria-labelledby="tier-presets-h">
      <p id="tier-presets-h" class="text-sm font-medium text-ink">Or let the surplus set them, for</p>
      <div class="mt-2 grid gap-2 sm:grid-cols-3">
        {PRESETS.map((x) => {
          return <button key={x} type="button" data-testid={`preset-${x}`} aria-pressed={aim === x} onClick={() => pick(x)}
            class={`min-h-11 rounded-card border px-3 py-2 text-left text-sm ${aim === x ? 'border-ink bg-ink/6' : 'border-edge hover:border-ink'}`}>
            <span class="block font-medium text-ink">{PRESET_WORDS[x].label}</span>
            <span class={`block ${HINT}`}>{PRESET_WORDS[x].hint}</span></button>;
        })}
      </div>
      <p class={`${HINT} mt-2`}>{!ready ? 'Each needs every tier’s instalments and surplus.' : 'Then move any tier’s EMI on its slider: the loan follows. Type a loan amount and the EMIs follow.'}</p>
      {note && <p data-testid="preset-note" class="mt-2 text-sm text-bad">{note}</p>}
    </div>
    <p class={`${HINT} mt-4`}>Surplus: the most the tier’s income leaves for the EMI.{set === 'every' ? ' Optional here.' : ''}</p>
    {ok && <LiveStrip a={ok} onLoan={onLoan} />}
    {rows.map((r, k) => {
      const own = set === 'own', typed = own ? true : set ? tierTyped(set, k, n) : k < n - 1, w = worked?.[k];
      const surplus = (r.surplus ?? '').trim() ? parseAmount(r.surplus as string) : undefined;
      const now = (r.amount.trim() ? parseAmount(r.amount) : undefined) ?? ok?.s.tiers?.[k]?.instalment ?? surplus ?? 0;
      return <div key={k} data-testid="tier-row" class="mt-4 border-t border-edge pt-3">
        <div class="flex min-h-11 items-center justify-between gap-3"><p class="text-sm font-medium text-ink">Tier {k + 1}</p>
          {n > 2 && <button type="button" data-testid={`tier-remove-${k}`} aria-label={`Remove tier ${k + 1}`} onClick={() => lists.drop('tiers', k, `tier ${k + 1}`)}
            class="-mr-3 inline-flex size-11 items-center justify-center rounded-full text-ink-muted hover:bg-ink/6 hover:text-ink">
            <svg aria-hidden="true" viewBox="0 0 16 16" class="size-4" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M4 4l8 8M12 4l-8 8" /></svg></button>}</div>
        <div class="grid grid-cols-[minmax(0,6rem)_minmax(0,11rem)_minmax(0,11rem)] gap-3">
          <TextField id={`fld-tier-${k}-count`} label={<>Instalments<span class="sr-only"> in tier {k + 1}</span></>} value={r.count} onCommit={(t) => putRow(k, { count: t })} inputMode="numeric" />
          <TextField id={`fld-tier-${k}-surplus`} label={<>Surplus<span class="sr-only"> in tier {k + 1}</span></>} value={r.surplus ?? ''} onCommit={(t) => putRow(k, { surplus: t })} inputMode="decimal" unit="₹" said={sayOr(r.surplus ?? '', `tier ${k + 1}’s surplus`, '60,000 or 0.6 L')} />
          {typed
            ? <TextField id={`fld-tier-${k}-amount`} label={<>EMI<span class="sr-only"> of tier {k + 1}</span></>} value={r.amount} onCommit={(t) => putRow(k, { amount: t })} inputMode="decimal" unit="₹"
              said={r.amount.trim() || !own ? sayOr(r.amount, `tier ${k + 1}’s EMI`, '50,000 or 0.5 L') : w ? `Calculated: ${w.emi}` : 'Empty: calculated'} />
            : <div class="grid grid-rows-subgrid row-span-3 content-start gap-0"><p class={`${LABEL} self-end`}>EMI</p>
              <p data-testid={`tier-${k}-worked`} class="mt-1 flex min-h-11 items-center text-ink">{w ? <span class="num">{w.emi}</span> : <span class="text-ink-muted">Calculated</span>}</p>
              {w && <p class={HINT}>Calculated</p>}</div>}
        </div>
        {surplus !== undefined && Number.isFinite(surplus) && surplus > 0 && <TierSlider k={k} max={surplus} value={now} onPick={(v) => put(slideTier(f, k, v, emis))} />}
      </div>;
    })}
    <Removed lists={lists} list="tiers" />
    {n < TIERS_MOST && <div class="mt-4"><button type="button" class={BUTTON} onClick={() => { lists.added(); put({ tiers: [...rows, { count: '', amount: '', surplus: '' }] }); }}>Add a tier</button></div>}
  </fieldset>;
}

/**
 * The tiers' answer beside the sliders (Rahul, UX-21.6: "there should not be any going/scrolling up & down to change thing
 * & see the answer"): held under the page's header while the tiers are worked, the loan (a tap changes it in place), the
 * most the surplus repays and the interest against an EMI. Every figure the engine's; the bar only draws two of them.
 */
function LiveStrip({ a, onLoan }: { a: Answer; onLoan: () => void }) {
  const exact = Boolean(a.plan.exact), loan = a.plan.amount as number, most = a.most;
  return <div data-testid="tier-live" data-under-bar class="sticky z-10 -mx-4 mt-4 bg-canvas px-4 pt-3 pb-1 sm:mx-0 sm:px-0">
    <div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <span class="text-sm text-ink-muted">The loan</span>
      <button type="button" data-testid="tier-live-loan" onClick={onLoan} class="min-h-11 text-2xl font-semibold num text-ink underline decoration-edge decoration-2 underline-offset-4 hover:decoration-ink">{shown(loan, exact)}</button>
      {most !== undefined && <span class="text-base text-ink">of <span class="font-semibold num">{shown(most, exact)}</span> at most</span>}
    </div>
    {most !== undefined && <Bar part={loan} whole={most} />}
    {a.vsEmi && <p class="mt-2 text-base text-ink">Interest <span class="font-semibold num">{shown(a.s.interest, exact)}</span>{vsShort(a)}</p>}
  </div>;
}
/** The first figure in the screen's words: a bullet loan pays interest until its end, and an instalment paid once is not "per month for 1 month". */
const heroOf = (a: Answer) => {
  const x = a.largest === undefined && a.kind !== 'emi' && a.kind !== 'tiered' ? a.s.stretches[0] : undefined, once = x && x.to === x.from && a.s.stretches.length > 1;
  const bullet = a.kind === 'bullet' && a.s.stretches.length > 1, many = x && !once && !bullet && a.s.stretches.length > 1;
  const next = (i: number) => shown(a.s.stretches[i].amount, Boolean(a.plan.exact));
  // At 0% there is no interest to pay: the schedule is one payment of the loan, with the last instalment.
  if (bullet && !(x!.amount > 0)) return { label: 'One payment', short: 'One payment', figure: next(a.s.stretches.length - 1), per: 'at the end of the tenure' };
  const label = bullet ? 'Interest only' : a.kind === 'emi' && a.every !== 'month' ? 'The instalment' : a.hero.label;
  return { label: many ? 'The instalment' : label, short: many ? a.hero.label : label, figure: a.hero.figure,
    per: bullet ? `${a.hero.per}, then ${a.s.stretches.length === 2 ? `a last payment of ${next(1)}` : 'the loan is repaid'}` : once ? (a.kind === 'equal-principal' && a.s.last < a.s.first ? `and less every ${a.every} after it` : 'and a different amount after it') : many ? `${a.hero.per.replace(' for ', ' for the first ')}, then ${a.s.stretches.length === 2 ? next(1) : 'the amount changes'}` : a.hero.per };
};
/** The interest against an EMI's, all three amounts said. */
const vsEmiSaid = (a: Answer) => {
  const exact = Boolean(a.plan.exact), own = a.s.interest, emi = a.vsEmi!.interest, d = own - emi, same = a.plan.prepay?.length || a.plan.rates?.length ? ' with the same lump sums and rate changes' : '';
  return Math.abs(d) < 0.5 ? a.vsEmi!.text : `The total interest is ${shown(own, exact)}, ${shown(Math.abs(d), exact)} ${d < 0 ? 'less' : 'more'} than the ${shown(emi, exact)} an EMI on this loan${same} would cost.`;
};
/** ", ₹x less than with EMIs" from the engine's difference, or nothing. */
const vsShort = (a: Answer) => { const e = a.s.interest - (a.vsEmi?.interest ?? a.s.interest); return Math.abs(e) < 0.5 ? ', the same as with EMIs' : `, ${shown(Math.abs(e), Boolean(a.plan.exact))} ${e < 0 ? 'less' : 'more'} than with EMIs`; };
/** A part of a whole as a bar: drawn only, the figures said beside it. */
function Bar({ part, whole, tone = 'bg-ink' }: { part: number; whole: number; tone?: string }) {
  const w = whole > 0 ? Math.max(0, Math.min(100, (part / whole) * 100)) : 0;
  return <div aria-hidden="true" class="mt-2 h-2 w-full overflow-hidden rounded-full bg-ink/8"><div class={`h-full rounded-full ${tone}`} style={{ width: `${w}%` }} /></div>;
}
/**
 * Under the answer's figure (Rahul, UX-21.5, 21.7, 21.8: "it is not a footnote, rather it is important information"): the
 * loan against the most the surplus repays, and the interest against an EMI on the same loan, each as two bars to one
 * scale with its figures, said in the answer's own size.
 */
function Against({ a }: { a: Answer }) {
  const exact = Boolean(a.plan.exact), loan = a.plan.amount as number, most = a.most, emi = a.vsEmi?.interest;
  const rows = (xs: [string, number, string][]) => { const top = Math.max(...xs.map((x) => x[1])); return xs.map(([t, v, tone]) => <div key={t} class="mt-3">
    <div class="flex items-baseline justify-between gap-3 text-base"><span class="text-ink">{t}</span><span class="font-semibold num text-ink">{shown(v, exact)}</span></div>
    <Bar part={v} whole={top} tone={tone} /></div>); };
  return <>
    {a.largest !== undefined && <p data-testid="schedule-largest-why" class="mt-3 text-lg text-ink">The loan amount is left empty, so the tiers are set for the maximum loan their surplus repays.</p>}
    {most !== undefined && a.largest === undefined && <div data-testid="schedule-most" class="mt-6">
      {rows([['This loan', loan, 'bg-ink'], ['The most the surplus repays', most, 'bg-marigold']])}</div>}
    {a.vsEmi && <div class="mt-6">
      <p data-testid="schedule-vs-emi" class="text-lg font-medium text-ink">{vsEmiSaid(a)}</p>
      {emi !== undefined && rows([[`Interest, ${KIND_WORDS[a.kind].label.toLowerCase()}`, a.s.interest, 'bg-ink'], ['Interest, an EMI', emi, 'bg-ink-muted']])}
    </div>}
    {a.saves && <p data-testid="schedule-saves" class="mt-4 text-lg font-medium text-ink">{a.saves}</p>}
  </>;
}

/** Each tier's EMI on the page (UX-19.2, UX-19.7): the verdict, the tiers drawn to scale, each tier's row, what the surplus cannot repay. */
function TierAnswer({ a }: { a: Answer }) {
  const t = a.tiers;
  if (!t) return null;
  const anySurplus = t.rows.some((r) => r.surplus);
  return <Asked id="schedule-tiers" q="Each tier’s EMI" a={t.say} state={t.short ? 'short' : undefined}>
    <div class="mt-6"><TierBlocks d={tierDrawingOf(t)} /></div>
    <div class="mt-4 overflow-x-auto"><table data-testid="tier-table" class="w-full text-sm num">
      <thead><tr class="border-b border-ink text-left text-ink-muted"><th class="py-2 pr-3 font-medium">Tier</th><th class="py-2 pr-3 font-medium">Instalments</th>
        <th class="py-2 pr-3 text-right font-medium">EMI</th>{anySurplus && <th class="py-2 pr-3 text-right font-medium">Surplus</th>}{anySurplus && <th class="py-2 text-right font-medium">Above it</th>}</tr></thead>
      <tbody>{t.rows.map((r) => <tr key={r.tier} class="border-b border-edge">
        <td class="py-2 pr-3 text-ink">{r.label}</td><td class="py-2 pr-3 text-ink-muted">{r.from} to {r.to}</td>
        <td class="py-2 pr-3 text-right text-ink"><span class="font-semibold">{r.emi}</span><span class="block text-xs text-ink-muted">{r.set ? 'set' : 'calculated'}</span></td>
        {anySurplus && <td class="py-2 pr-3 text-right text-ink">{r.surplus ?? ''}</td>}
        {anySurplus && <td class={`py-2 text-right ${r.over ? 'text-bad' : 'text-ink-muted'}`}>{r.over ?? '–'}</td>}
      </tr>)}</tbody>
    </table></div>
    {t.shortfall && <p data-testid="schedule-shortfall" class="mt-4 text-sm text-ink">{t.shortfall}</p>}
    <p class={`${HINT} mt-3`}>{t.rounding}</p>
  </Asked>;
}

/** The walk (FLOW3, D-UX-435): one topic a step, the same steps and layout in both ways. How it is repaid comes first,
 * since it decides what else is asked; the instalments' step is Expert's, shown in Simple only when it holds
 * something of the reader's or still needs something; the kind's own step only for a kind with a fact of its own. */
const ALL = ['kind', 'loan', 'long', 'instalments', 'own', 'answer'] as const;
type StepId = (typeof ALL)[number];
type AskId = Exclude<StepId, 'answer'>;
const OWN_KINDS: Kind[] = ['step', 'balloon', 'staggered', 'tiered', 'negotiated'];
/** Each step's name on the rail, and its question with the line of why under it. */
const NAMES: Record<AskId, string> = { kind: 'Repayment', loan: 'The loan', long: 'Tenure', instalments: 'Instalments', own: 'Its own terms' };
const OWN_NAMES: Partial<Record<Kind, string>> = { step: 'The step', balloon: 'The last payment', staggered: 'Each year’s share', tiered: 'The tiers', negotiated: 'The agreed runs' };
const ASKS: Record<Exclude<AskId, 'own'>, [string, string]> = {
  kind: ['Repayment method', 'It decides what else is asked.'],
  loan: ['Amount and rate', 'The amount disbursed and its annual rate of interest.'],
  long: ['Tenure', 'The total tenure, including any moratorium.'],
  instalments: ['Instalments', 'How often, how the figures are rounded, and anything paid or changed along the way.'],
};
const OWN_ASKS: Partial<Record<Kind, string>> = {
  step: 'The step in the instalment each year', balloon: 'Paid with the last instalment', staggered: 'Share of the loan repaid each year',
  tiered: 'The tiers', negotiated: 'The principal agreed',
};
/** The step each linked field is asked on (D-UX-435): the tenure with the holiday, the kind's own fact on its step, the
 * lump sums and rate changes with the instalments. */
const MISFIT_STEP: Record<ScheduleMisfit['field'], AskId> = { tenure: 'long', shares: 'own', tiers: 'own', runs: 'own', balloon: 'own', prepay: 'instalments', rates: 'instalments' };
/** What to type where a box holds what the schedule cannot take (REVIEW3); a need not here says its own words, as does an
 * empty amount box (COPY2, P0-07: empty is not misread). */
const TYPED_FIX: Partial<Record<Need, string>> = {
  amount: amountFix(), rate: `A rate up to ${MOST.ratePct}% p.a.: type 9.5 for 9.5%.`,
  tenure: `Up to ${MOST.tenureMonths} months: type the months, or type 7 years.`, holiday: 'The months before the first instalment: type 6, or 0 for none.',
};
/** The step a box is asked on, by its id. */
const headOf = (id: string): AskId => (id === 'fld-kind' ? 'kind' : /^fld-(amount|rate)$/.test(id) ? 'loan' : /^fld-(tenure|holiday|holidayInterest)$/.test(id) ? 'long'
  : /^fld-(every|start|interestMonthly|exact)$|^fld-(prepay|rate)-\d/.test(id) ? 'instalments' : 'own');
/** Every answer given, read back as typed under its step (RAIL1); `box(id)` is the way to its box. */
function caseOf(f: Facts, needs: [string, string][], box: (id: string) => () => void): Record<AskId, ReviewLine[]> {
  // A figure the schedule cannot take, kept in its box (D-UX-438, REVIEW3): flagged on its line with what to type; a row of
  // tiers or runs takes the need that points at any of its boxes.
  const row = (id: string) => id.replace(/(-\d+)-(count|amount|surplus|at|rate)$/, '$1');
  const limitOf = (id: string) => needs.find(([, to]) => to === id || (row(to) !== to && row(to) === row(id)))?.[0];
  const e = (key: string, label: string, text: string | undefined | false, id = `fld-${key}`): ReviewLine[] => { const limit = text ? limitOf(id) : undefined;
    return text ? [{ key, label, text, go: box(id), ...(limit ? { limit } : {}) }] : []; };
  // A figure that does not read as one is read back as typed, never dressed as rupees or a rate (REVIEW3).
  const rs = (t: string) => t.trim() && (say(t) ? `₹${t.trim()}` : t.trim());
  const pc = (t: string) => t.trim() && (/^\s*\d+(\.\d+)?\s*%?\s*$/.test(t) ? `${t.replace(/%/g, '').trim()}%` : t.trim());
  const pairs = (xs: TierPair[], name: string, pre: string) => xs.flatMap((x, k) => e(`${pre}-${k}`, `${name} ${k + 1}`,
    [x.count.trim() && `${x.count.trim()} instalments`, rs(x.amount), (x.surplus ?? '').trim() && `surplus ${rs(x.surplus!)}`].filter(Boolean).join(', '), `fld-${pre}-${k}-count`));
  return {
    kind: f.kind ? e('kind', 'Repayment method', KIND_WORDS[f.kind].label) : [],
    loan: [...e('amount', 'Loan amount', rs(f.amount)), ...e('rate', 'Rate of interest', pc(f.rate))],
    long: [...e('tenure', 'Total tenure', f.tenure.trim() && (months(f.tenure) ?? f.tenure.trim())),
      ...e('holiday', 'Moratorium', f.holiday.trim() && (months(f.holiday) ?? f.holiday.trim())),
      ...e('holidayInterest', 'The moratorium interest', f.holidayInterest && (f.holidayInterest === 'paid' ? 'Paid each month' : 'Added to the loan'))],
    instalments: [...e('every', 'An instalment every', f.every && EVERY_OPTIONS.find((o) => o.value === f.every)?.label), ...e('start', 'Disbursed in', f.start.trim()),
      ...e('interestMonthly', 'Interest', f.interestMonthly && 'Paid every month'),
      ...f.prepay.flatMap((x, k) => e(`prepay-${k}`, `Lump sum ${k + 1}`, [rs(x.amount), x.at.trim() && `with instalment ${x.at.trim()}`].filter(Boolean).join(' '), `fld-prepay-${k}-at`)),
      ...f.rates.flatMap((x, k) => e(`rate-${k}`, `Rate change ${k + 1}`, [pc(x.rate), x.at.trim() && `from instalment ${x.at.trim()}`].filter(Boolean).join(' '), `fld-rate-${k}-at`)),
      ...e('exact', 'Figures', f.exact && 'To the paisa')],
    own: [...(f.kind === 'step' ? e('step', 'Step each year', pc(f.step)) : []), ...(f.kind === 'balloon' ? e('balloon', 'Balloon', rs(f.balloon)) : []),
      ...(f.kind === 'staggered' ? e('shares', 'Each year’s share', f.shares.trim() && `${f.shares.trim()}%`) : []),
      ...(f.kind === 'tiered' ? pairs(f.tiers, 'Tier', 'tier') : []), ...(f.kind === 'negotiated' ? pairs(f.runs, 'Run', 'run') : [])],
  };
}

/** A figure a later answer left behind (D-UX-435), under the question it belongs to: why it no longer fits, what would,
 * and one tap that puts a fitting figure in where there is one. Never enforced: the schedule waits for a figure that fits. */
function MisfitNote({ m, take, pre = "sched-misfit" }: { m: ScheduleMisfit; take: (m: ScheduleMisfit) => void; pre?: string }) {
  return <div role="status" data-testid={`${pre}-${m.field}`} class="mt-4 max-w-prose border-l-2 border-warn pl-3 text-sm">
    <p class="font-medium text-ink">{m.what} no longer fits</p>
    <p class="mt-1 text-pretty text-ink-muted">{m.why} What fits: {m.fits}.</p>
    {m.take && <button type="button" data-testid={`${pre}-${m.field}-take`} class={`mt-2 ${LINK_BUTTON}`} onClick={() => take(m)}>{m.takeText}</button>}
  </div>;
}
/** Every misfit on the answer page, with one tap for every fix there is. */
function Misfits({ ms, take, all }: { ms: ScheduleMisfit[]; take: (m: ScheduleMisfit) => void; all: () => void }) {
  if (!ms.length) return null;
  const n = ms.length, fixes = ms.filter((m) => m.take).length;
  return <div data-testid="sched-misfits" class="mt-8 max-w-[44rem]">
    <h3 class="text-base font-semibold text-ink">{n === 1 ? 'One of your figures no longer fits the rest' : `${n} of your figures no longer fit the rest`}</h3>
    {ms.map((m) => <MisfitNote key={m.field} m={m} take={take} pre="sched-misfits" />)}
    {fixes > 1 && <button type="button" data-testid="sched-misfits-all" class={`mt-4 ${LINK_BUTTON}`} onClick={all}>Take all {fixes}</button>}
  </div>;
}

const WAYS = [['simple', 'Simple'], ['pro', 'Expert']] as const;
const NEXT = FILLED.replace('sm:min-h-0', '');
const SCHED_CASE: ExampleCase = { id: 'repay-example', name: '₹25 L term loan', line: '₹25 L at 10.5% over 7 years with a 6-month moratorium, EMI.', hints: {} };
/** What a kept draft was, in a line or two, for its Carry on card. */
const resumeLines = (f: Facts) => [
  [say(f.amount) && `A loan of ${say(f.amount)}`, f.rate.trim() && `at ${f.rate.replace(/%/g, '').trim()}%`, months(f.tenure) && `over ${months(f.tenure)}`].filter(Boolean).join(' ') || undefined,
  f.kind ? KIND_WORDS[f.kind].label : undefined,
];

export function RepaySchedule(p: { open?: Facts }) {
  const [own, setOwn] = useState<Facts>(p.open ?? blank);
  // Kept answers wait on their card, Carry on or Start fresh (MODE2, smooth-flow 1).
  const held = useHeld(), kept = held.value<Facts>('schedule');
  useKept('schedule', own, setOwn, blank(), undefined, held);
  const [step, setStep] = useState<StepId>(p.open ? 'answer' : 'kind');
  const ex = useExample<Facts, StepId>(own, setOwn, {
    // The term loan guide's button opens the sample with the reader's own loan in it (carry.ts).
    make: () => ({ ...example(), ...carriedOf(location.search) }),
    snap: () => step,
    restore: (st) => setStep(st),
    enter: () => setStep('answer'),
    blank: (x) => JSON.stringify(x) === JSON.stringify(blank()),
    home: () => setStep('kind'),
  });
  useEffect(() => { if (carriedOf(location.search)) ex.load('repay-example'); }, []);
  // Reset (UX-60): the form and any sample emptied, back to the first step, with Undo until the next change.
  const c = useStart('schedule', own, setOwn, blank, () => setStep('kind'), { ex });
  const f = ex.s, setF = ex.set;
  const put = (p: Partial<Facts>) => setF((x) => ({ ...x, ...p }));
  const a = useMemo(() => answerOf(f), [f]);
  const misfits = useMemo(() => misfitsOf(f), [f]);
  const take = (m: ScheduleMisfit) => setF((x) => takeMisfit(x, m));
  const takeAll = () => setF((x) => misfits.reduce(takeMisfit, x));
  const [loanSheet, setLoanSheet] = useState(false);
  // A removed lump sum, rate change, tier or run, kept as it was and where it was until Undo or the next add (EL-17).
  const [gone, setGone] = useState<Lists['gone']>();
  const lists: Lists = {
    gone, added: () => setGone(undefined),
    drop: (list, k, name) => { const xs = f[list] as unknown[]; setGone({ list, at: k, item: xs[k], name }); put({ [list]: xs.filter((_, j) => j !== k), ...(list === 'tiers' ? { aim: '' } : {}) } as Partial<Facts>); },
    undo: () => { const g = gone; if (!g) return; setGone(undefined);
      setF((x) => { const xs = [...(x[g.list] as unknown[])]; xs.splice(Math.min(g.at, xs.length), 0, g.item); return { ...x, [g.list]: xs, ...(g.list === 'tiers' ? { aim: '' } : {}) } as Facts; });
      // Focus lands on the row put back, in its first box.
      requestAnimationFrame(() => (root.current?.querySelectorAll(`[data-testid="${ROW_TID[g.list]}"]`)[g.at]?.querySelector('input, select, button') as HTMLElement | null)?.focus()); },
  };
  // One walk, two ways (D-UX-435): Simple asks what no one can assume; Professional walks the same steps and shows on each
  // the assumptions that belong to it, filled and tagged. The way is never written into the answers, and turning it never
  // moves the reader.
  const [pro, setPro] = useProWay('schedule'), root = useRef<HTMLDivElement>(null);
  const toWay = (on: boolean) => keepPlace(root.current, () => setPro(on));
  const turn = () => toWay(!pro);
  const holiday = monthsOf(f.holiday) ?? 0, kind = f.kind || undefined;
  // Once a way is chosen it stands alone, the others one tap away (POL7, UX-32 §6).
  const [choosing, setChoosing] = useState(false);
  const principalKind = kind && ['equal-principal', 'staggered', 'bullet', 'negotiated'].includes(kind);
  const monthly = !!principalKind && Number(f.every || ASSUMED.every.value) > 1;
  const typed = (x: string) => (x.trim() ? 'yours' : 'assumed') as 'yours' | 'assumed';
  const more: Partial<Record<StepId, More>> = {
    long: moreOf([typed(f.holiday)]),
    instalments: moreOf([typed(f.every), f.start.trim() ? 'yours' : 'optional', monthly ? (f.interestMonthly ? 'yours' : 'assumed') : undefined,
      f.prepay.length ? 'yours' : 'optional', f.rates.length ? 'yours' : 'optional', f.exact ? 'yours' : 'assumed']),
  };
  const everyNow = EVERY_OPTIONS.find((o) => o.value === (f.every || String(ASSUMED.every.value)))?.label.slice(6).toLowerCase() ?? '';
  const ok = !('needs' in a) && !a.blocked.length;

  // What is left, said once: a figure that no longer fits is a misfit with its fix, never also a chip (D-UX-435).
  const covered = new Set(misfits.map((m) => MISFIT_NEED[m.field]));
  const rest = 'needs' in a ? a.needs.filter((n) => !covered.has(n)) : [];
  const said = 'needs' in a ? rest.map((n) => [(n === 'amount' ? (f.amount.trim() ? amountFix(f.kind) : undefined) : TYPED_FIX[n]) ?? needWords(n, a.plan)[0], needWords(n, a.plan)[1]] as [string, string]) : [];
  const leftsOf = (id: StepId) => (id === 'answer' ? [] : said.filter(([, to]) => headOf(to) === id).map(([what, to]) => ({ what, to })));
  const misfitsOn = (id: StepId) => misfits.filter((m) => MISFIT_STEP[m.field] === id);

  const goStep = (id: StepId) => {
    setStep(id); setWarned(undefined);
    afterDraw(() => {
      const el = document.querySelector<HTMLElement>(`[data-step="${id}"]`);
      if (el) el.scrollIntoView({ block: 'start', behavior: 'instant' });
      el?.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
    });
  };
  const box = (id: string) => () => {
    setStep(headOf(id)); setWarned(undefined);
    const now = document.getElementById(id);
    if (!now) setPro(true);
    afterDraw(() => goTo(id)(new Event('go')), now ? 1 : 2);
  };
  const toBox = (id: string) => (e: Event) => { e.preventDefault(); box(id)(); };
  const entries = caseOf(f, said, box);
  const ownOn = !!kind && OWN_KINDS.includes(kind);
  const instalmentsOn = pro || leftsOf('instalments').length > 0 || misfitsOn('instalments').length > 0 || entries.instalments.length > 0;
  const order = ALL.filter((id) => (id === 'instalments' ? instalmentsOn : id === 'own' ? ownOn : true));
  const railIds = order.filter((id): id is AskId => id !== 'answer');
  const nameOf = (id: StepId) => (id === 'answer' ? 'Your schedule' : id === 'own' ? (kind && OWN_NAMES[kind]) || NAMES.own : NAMES[id]);
  // Kept answers that already make a schedule open on it (as before FLOW3).
  useEffect(() => {
    if (ok && step === 'kind') setStep('answer');
  }, []);

  const schedInline = (key: string): ((done: () => void) => preact.ComponentChildren) | undefined => {
    if (key === 'amount') return (done) => <InlineText box="fld-amount" label="Loan amount" unit="₹" inputMode="decimal" value={f.amount} onCommit={(t) => put(amountTyped(f, t))} done={done} />;
    if (key === 'rate') return (done) => <InlineText box="fld-rate" label="Rate of interest (% p.a.)" unit="%" inputMode="decimal" value={f.rate} onCommit={(rate) => put({ rate })} done={done} />;
    if (key === 'tenure') return (done) => <InlineText box="fld-tenure" label="Total tenure" value={f.tenure} hint="In months, or type 7 years" onCommit={(tenure) => put({ tenure })} done={done} />;
    if (key === 'holiday') return (done) => <InlineText box="fld-holiday" label="Moratorium before first instalment" unit="months" inputMode="numeric" value={f.holiday} onCommit={(holiday) => put({ holiday })} done={done} />;
    if (key === 'holidayInterest') return (done) => <InlineChoice label="The moratorium interest" value={f.holidayInterest || undefined} options={[{ value: 'paid', label: 'Paid each month' }, { value: 'added', label: 'Added to the loan' }]} onPick={(v) => put({ holidayInterest: v as Facts['holidayInterest'] })} done={done} />;
    if (key === 'every') return (done) => <InlineChoice label="An instalment every" value={f.every || String(ASSUMED.every.value)} options={EVERY_OPTIONS} onPick={(v) => put({ every: v as Facts['every'] })} done={done} />;
    if (key === 'start') return (done) => <InlineText label="Month of disbursement (YYYY-MM)" value={f.start} onCommit={(start) => put({ start })} done={done} />;
    if (key === 'kind') return (done) => <InlineChoice label="Repayment method" value={f.kind || undefined} options={KINDS.map((k) => ({ value: k, label: KIND_WORDS[k].label }))} onPick={(v) => put({ kind: v as Facts['kind'] })} done={done} />;
    if (key === 'step') return (done) => <InlineText label="Step each year" unit="%" inputMode="decimal" value={f.step} onCommit={(step) => put({ step })} done={done} />;
    if (key === 'balloon') return (done) => <InlineText label="Balloon" unit="₹" inputMode="decimal" value={f.balloon} onCommit={(balloon) => put({ balloon })} done={done} />;
    if (key === 'shares') return (done) => <InlineText label="Each year’s share (%)" value={f.shares} onCommit={(shares) => put({ shares })} done={done} />;
    if (key === 'interestMonthly') return (done) => <InlineBool label="Interest paid every month" checked={f.interestMonthly} onChange={(interestMonthly) => put({ interestMonthly })} done={done} />;
    if (key === 'exact') return (done) => <InlineBool label="Figures to the paisa" checked={f.exact} onChange={(exact) => put({ exact })} done={done} />;
    return undefined;
  };

  // What Simple takes as read, each with its reason (D-UX-435): on the rail under the step it belongs to, and on the answer
  // page with its reason; Professional shows the same on the step, filled and tagged Assumed. Only what still stands.
  const stands = [
    ...(!f.holiday.trim() ? [{ id: 'holiday', step: 'long' as AskId, a: ASSUMED.holiday, to: 'fld-holiday' }] : []),
    ...(!f.every ? [{ id: 'every', step: 'instalments' as AskId, a: ASSUMED.every, to: 'fld-every' }] : []),
    ...(monthly && !f.interestMonthly ? [{ id: 'interestMonthly', step: 'instalments' as AskId, a: ASSUMED.interestWith, to: 'fld-interestMonthly' }] : []),
    ...(!f.exact ? [{ id: 'exact', step: 'instalments' as AskId, a: ASSUMED.rounding, to: 'fld-exact' }] : []),
  ];
  // On the rail, an assumption whose step Simple does not walk sits under the tenure, the last step every loan has.
  const railOf = (s: AskId): AskId => (railIds.includes(s) ? s : 'long');
  const chapters: ReviewChapter[] = [...railIds.map((id): ReviewChapter => { const left = leftsOf(id).length + misfitsOn(id).length;
    const lines = entries[id].map((l) => { const inl = schedInline(l.key); return inl ? { ...l, inline: inl } : l; });
    const assumed = stands.filter((x) => railOf(x.step) === id).map((x) => ({ id: x.id, what: x.a.what, shown: x.a.shown, go: toBox(x.to) }));
    return { id, name: nameOf(id), left, lines, done: !left && lines.length > 0,
      ...(assumed.length ? { assumed } : {}),
      ...(id === 'long' && ok ? { sums: <Total label={heroOf(a).label} value={heroOf(a).figure} note={heroOf(a).per} testid="sched-review-emi" /> } : {}) }; }),
    { id: 'answer', name: 'Your schedule', left: 0, done: ok, lines: [], stop: true, key: ok ? `${a.view.count} instalments` : undefined,
      sums: ok && <Stack title={a.view.level} testid="sched-review-loan" parts={[{ label: 'Loan repaid', n: a.view.n.loan, text: `₹${a.view.loan}` }, { label: a.s.added ? 'Interest, including the moratorium interest' : 'Interest', n: a.view.n.interest, text: `₹${a.view.interest}` }]} /> }];
  const steps = [...railIds, 'answer'] as StepId[];
  const at = Math.max(0, steps.indexOf(step));

  const schedKpis: SheetKpi[] = [
    { id: 'loan', label: 'Loan', value: say(f.amount) },
    { id: 'rate', label: 'Rate', value: f.rate.trim() ? `${f.rate.replace(/%/g, '').trim()}%` : undefined },
    { id: 'tenure', label: 'Tenure', value: f.tenure.trim() ? (monthsOf(f.tenure) !== undefined ? termWords(monthsOf(f.tenure)!) : undefined) : undefined },
    { id: 'every', label: 'Frequency', value: EVERY_OPTIONS.find((o) => o.value === (f.every || String(ASSUMED.every.value)))?.label.replace(/^Every /, '') },
  ];
  // WS2: the rail ends with the schedule's pages, the download's own.
  const schedAtEnd = step === 'answer' && ok && !('needs' in a);
  const schedPaper = useMemo(() => (schedAtEnd && !('needs' in a) ? scheduleDoc(a, isoDate(new Date())) : undefined), [schedAtEnd, a]);
  const schedFindings: SheetFindings | undefined = step === 'answer' && ok ? {
    kpis: [
      { id: 'inst', label: heroOf(a).short, value: heroOf(a).figure, tone: 'good' },
      { id: 'interest', label: 'Total interest', value: `₹${a.view.interest}` },
      { id: 'paid', label: 'Total paid', value: `₹${a.view.paid ?? ""}` },
      { id: 'count', label: 'Instalments', value: String(a.view.count) },
    ],
    // UXR1 B8: the paper is shown once, in the preview at the end (opening on its At a glance), never again in the rail.
  } : undefined;

  // Back and Continue (FLOW3; walk-and-space, repeat 2): the step's empty boxes named first, one tap to each; a second press
  // carries on, the last step's too. Back keeps every answer. From a step off the walk, the nearest.
  const pos = ALL.indexOf(step);
  const nextId = order.find((id) => ALL.indexOf(id) > pos), prevId = [...order].reverse().find((id) => ALL.indexOf(id) < pos);
  const [push, setPush] = useState(0), [warned, setWarned] = useState<StepId>();
  const pageEmpty = () => leftsOf(step).filter((l) => !!root.current?.querySelector(`[data-step="${step}"] #${CSS.escape(l.to)}`)).map((l) => ({ label: l.what, to: l.to }));
  const empties = warned === step ? pageEmpty() : [];
  useEffect(() => {
    if (!push || step === 'answer') return;
    const wrong = !!root.current?.querySelector(`[data-step="${step}"] [aria-invalid="true"]`);
    if ((pageEmpty().length || wrong) && warned !== step) { setWarned(step); return; }
    if (nextId) goStep(nextId);
  }, [push]);

  const section = (id: AskId, head: string, why: string | undefined, body: preact.ComponentChildren) => order.includes(id) || step === id
    ? <section key={id} data-step={id} hidden={step !== id} aria-labelledby={`step-${id}-h`} class="@container max-w-3xl">
      <h2 id={`step-${id}-h`} tabIndex={-1} class={STEP_HEAD}>{head}</h2>
      {why && <p class="mt-1 max-w-prose text-base text-ink-muted text-pretty">{why}</p>}
      {more[id] && <MoreLine pre={`head-${id}`} more={more[id]!} pro={pro} onTurn={turn} />}
      {body}
      {misfitsOn(id).map((m) => <MisfitNote key={m.field} m={m} take={take} />)}
    </section> : null;

  return <ExampleScope c={SCHED_CASE} on={ex.on}><div ref={root} data-mode={pro ? 'pro' : 'simple'} data-step-now={step}>
    <ModuleShell
      wide={step === 'answer'}
      steps={steps.map((id, idx) => ({ id, name: nameOf(id), done: !!chapters[idx]?.done }))}
      at={at}
      onGo={(i) => { const id = steps[i]; if (id) goStep(id); }}
      barLabel="Steps of the repayment schedule"
      barTid={(id) => `sched-bar-${id}`}
      sheet={{
        chapters,
        title: say(f.amount) && `A loan of ${say(f.amount)}`,
        untitled: 'Your case',
        subtitle: kind ? `${KIND_WORDS[kind].label}${f.rate.trim() ? ` · ${f.rate.replace(/%/g, '').trim()}%` : ''}` : undefined,
        label: 'Parts of the schedule',
        tid: (id) => `sched-head-${id}`,
        counted: true,
        left: rest.length + misfits.length,
        leftTid: 'sched-left',
        sheet: 'Your schedule so far',
        endWord: 'Your schedule',
        all: step === 'answer',
        kpis: schedKpis,
        findings: schedFindings,
        paper: schedPaper && { doc: schedPaper, what: 'the schedule', head: "The schedule's pages", tid: 'sched-sheet-pages' },
      }}
      head={<>
    <ToolTitle tool="schedule" />
    <ModeRow actions={<StartRow c={c} example={<ExampleLink c={SCHED_CASE} onLoad={ex.load} row />} />}><ModeSwitch ways={WAYS} at={pro ? 'pro' : 'simple'} extraCount={countMore(more[step])} onPick={(m) => toWay(m === 'pro')} /></ModeRow>
    <Resume held={held} lines={kept && resumeLines(kept)} done={kept && !('needs' in answerOf(kept))} />
      </>}
    >
      <form onSubmit={(e) => e.preventDefault()} class="min-w-0 max-lg:mt-4">
        {section('kind', ASKS.kind[0], ASKS.kind[1], !kind || choosing
          ? <Choice name="fld-kind" legend="Repayment method" quiet value={kind} onChange={(v) => { put({ kind: v }); setChoosing(false); }} columns
            options={KINDS.map((k) => ({ value: k, label: KIND_WORDS[k].label, hint: KIND_WORDS[k].hint, aside: <KindShape kind={k} /> }))} />
          : <fieldset id="fld-kind" data-testid="kind-chosen" class="mt-4 min-w-0"><legend class="sr-only">Repayment method</legend>
            <div class="flex max-w-[40rem] flex-wrap items-start justify-between gap-3 rounded-card border border-line bg-field px-4 py-3">
              <span class="min-w-0 max-w-sm"><span class="flex items-center gap-3"><span class="text-ink">{KIND_WORDS[kind].label}</span><KindShape kind={kind} /></span>
                <span class="mt-0.5 block text-sm text-ink-muted">{KIND_WORDS[kind].hint}</span></span>
              <button type="button" data-testid="kind-change" class={LINK_BUTTON} onClick={() => setChoosing(true)}>Change the repayment method</button>
            </div></fieldset>)}
        {section('loan', ASKS.loan[0], ASKS.loan[1], <>
          {/* The amount and the rate on one row where they fit, each box as wide as its figure (SCHED3, EL-17 point 8). */}
          <div data-testid="loan-row" class="mt-4 @container"><div class="grid grid-cols-[minmax(0,12rem)_7rem] gap-x-3 gap-y-6">
            <TextField id="fld-amount" class="w-[12rem] max-w-full" label={kind === 'tiered' ? 'Loan amount (optional)' : 'Loan amount'} value={f.amount} onCommit={(t) => put(amountTyped(f, t))} inputMode="decimal" unit="₹" said={say(f.amount) ?? (f.amount.trim() && parseAmount(f.amount) === undefined ? amountFix(kind) : undefined)}
              hint={kind === 'tiered' ? 'Leave it empty for the maximum loan the tiers’ surplus repays.' : 'For example, 25 L or 1.2 Cr.'} />
            <TextField id="fld-rate" label="Interest rate p.a." value={f.rate} onCommit={(t) => put({ rate: t })} inputMode="decimal" unit="%" />
          </div></div>
        </>)}
        {section('long', ASKS.long[0], ASKS.long[1], <>
          <div class="mt-4 max-w-[12rem]"><TextField id="fld-tenure" label={pro ? 'Tenure, including moratorium' : 'Total tenure'} value={f.tenure} onCommit={(t) => put({ tenure: t })} said={other(f.tenure)} hint="Months, or type 7 years." /></div>
          {pro && <div class="mt-6"><TextField id="fld-holiday" pro byDefault={String(ASSUMED.holiday.value)} keepBlank label="Moratorium before the first instalment" value={f.holiday} onCommit={(t) => put({ holiday: t })}
            said={f.holiday.trim() ? months(f.holiday) : undefined} hint={ASSUMED.holiday.reason} inputMode="numeric" unit="months" /></div>}
          {/* A holiday raises its own question, in both ways: its interest paid as it falls or added to the loan. */}
          {holiday > 0 && <Choice name="fld-holidayInterest" legend="The moratorium interest" value={f.holidayInterest || undefined} onChange={(v) => put({ holidayInterest: v })}
            options={[{ value: 'paid', label: 'Paid each month' }, { value: 'added', label: 'Added to the loan' }]} />}
        </>)}
        {section('instalments', ASKS.instalments[0], ASKS.instalments[1], <>
          {/* Simple walks this step only for the reader's own entries here (the example's, a kept case's): only those show, each with Put it back (D-UX-435). */}
          {(pro || !!f.every) && <div class="mt-4"><ProSlot id="fld-every" mine={!!f.every} reason={ASSUMED.every.reason} onBack={() => put({ every: '' })}>
            <SelectField id="fld-every" label="An instalment every" value={f.every || String(ASSUMED.every.value)} options={EVERY_OPTIONS} onChange={(v) => put({ every: v as Facts['every'] })} />
          </ProSlot></div>}
          {monthly && (pro || f.interestMonthly) && <div class="mt-6"><ProSlot id="fld-interestMonthly" mine={f.interestMonthly} reason={ASSUMED.interestWith.reason} onBack={() => put({ interestMonthly: false })}>
            <label class="flex items-start gap-3"><input id="fld-interestMonthly" type="checkbox" class="mt-1 size-5" checked={f.interestMonthly} onChange={(e) => put({ interestMonthly: e.currentTarget.checked })} />
              <span>Interest paid every month, the principal every {everyNow}</span></label>
          </ProSlot></div>}
          {(pro || f.exact) && <div class="mt-6"><ProSlot id="fld-exact" mine={f.exact} reason={ASSUMED.rounding.reason} onBack={() => put({ exact: false })}>
            <label class="flex items-start gap-3"><input id="fld-exact" type="checkbox" class="mt-1 size-5" checked={f.exact} onChange={(e) => put({ exact: e.currentTarget.checked })} />
              <span>Figures to the paisa, unrounded</span></label>
          </ProSlot></div>}
          {(pro || !!f.start) && <div class="mt-6 max-w-[14rem]"><TextField id="fld-start" type="month" label="Month of disbursement (optional)" value={f.start} onCommit={(t) => put({ start: t })} hint="Names the months and the financial years; without it, Month 1, Year 1." /></div>}
          {(pro || f.prepay.length > 0) && <fieldset data-testid="lumps" class="pro-slot mt-6 min-w-0"><legend class={LABEL}>Lump sums during the loan (bullet payments)</legend>
            <p class={HINT}>Optional, with any repayment method: a lump sum paid with an instalment, then a shorter tenure or a smaller instalment.</p>
            {f.prepay.map((x, k) => <div key={k} data-testid="lump-row" class="mt-3 grid grid-cols-[9rem_minmax(0,12rem)_auto] gap-x-3">
              <TextField id={`fld-prepay-${k}-at`} label="With instalment" value={x.at} inputMode="numeric" onCommit={(t) => put({ prepay: f.prepay.map((y, j) => (j === k ? { ...y, at: t } : y)) })} />
              <TextField id={`fld-prepay-${k}-amount`} label="Amount" value={x.amount} inputMode="decimal" unit="₹" said={sayOr(x.amount, `lump sum ${k + 1}`, '2,00,000 or 2 L')} onCommit={(t) => put({ prepay: f.prepay.map((y, j) => (j === k ? { ...y, amount: t } : y)) })} />
              <RemoveOne name={`lump sum ${k + 1}`} tid={`prepay-remove-${k}`} onClick={() => lists.drop('prepay', k, `lump sum ${k + 1}`)} />
              <div class="col-span-2 mt-3"><SelectField id={`fld-prepay-${k}-then`} label="Then" value={x.then} onChange={(v) => put({ prepay: f.prepay.map((y, j) => (j === k ? { ...y, then: v as 'sooner' | 'smaller' } : y)) })}
                options={[{ value: 'sooner', label: 'Keep the instalment, finish sooner' }, { value: 'smaller', label: 'Keep the end, a smaller instalment' }]} /></div>
            </div>)}
            <Removed lists={lists} list="prepay" />
            <button type="button" class={`${BUTTON} mt-3`} onClick={() => { lists.added(); put({ prepay: [...f.prepay, { at: '', amount: '', then: 'sooner' }] }); }}>Add a lump sum</button>
          </fieldset>}
          {(pro || f.rates.length > 0) && <fieldset class="pro-slot mt-6 min-w-0"><legend class={LABEL}>Rate changes</legend>
            <p class={HINT}>Optional: without one, the rate stays as typed to the end.</p>
            {f.rates.map((x, k) => <div key={k} data-testid="rate-row" class="mt-3 grid grid-cols-[9rem_7rem_auto] gap-x-3">
              <TextField id={`fld-rate-${k}-at`} label="From instalment" value={x.at} inputMode="numeric" onCommit={(t) => put({ rates: f.rates.map((y, j) => (j === k ? { ...y, at: t } : y)) })} />
              <TextField id={`fld-rate-${k}-rate`} label="New rate" value={x.rate} inputMode="decimal" unit="%" onCommit={(t) => put({ rates: f.rates.map((y, j) => (j === k ? { ...y, rate: t } : y)) })} />
              <RemoveOne name={`rate change ${k + 1}`} tid={`rate-remove-${k}`} onClick={() => lists.drop('rates', k, `rate change ${k + 1}`)} />
            </div>)}
            <Removed lists={lists} list="rates" />
            <button type="button" class={`${BUTTON} mt-3`} onClick={() => { lists.added(); put({ rates: [...f.rates, { at: '', rate: '' }] }); }}>Add a rate change</button>
          </fieldset>}
        </>)}
        {kind && section('own', OWN_ASKS[kind] ?? NAMES.own, KIND_WORDS[kind].hint, <>
          {kind === 'step' && <div class="mt-4 max-w-[12rem]"><TextField id="fld-step" label="Step each year" value={f.step} onCommit={(t) => put({ step: t })} inputMode="text" unit="%" hint="Like 10; −5 for a falling instalment." /></div>}
          {kind === 'balloon' && <div class="mt-4 max-w-[14rem]"><TextField id="fld-balloon" label="Balloon with the last instalment" value={f.balloon} onCommit={(t) => put({ balloon: t })} inputMode="decimal" unit="₹" said={sayOr(f.balloon, 'the balloon', '5,00,000 or 5 L')} /></div>}
          {kind === 'staggered' && <div class="mt-4 max-w-[24rem]"><TextField id="fld-shares" label="Each year’s share of the loan" value={f.shares} onCommit={(t) => put({ shares: t })} unit="%" hint="In order, adding up to 100: like 10, 20, 30, 40." /></div>}
          {kind === 'tiered' && <Tiers f={f} put={put} a={a} onLoan={() => setLoanSheet(true)} lists={lists} />}
          {loanSheet && <Sheet title="The loan amount" testid="loan-sheet" onClose={() => setLoanSheet(false)}>
            <TextField id="sheet-amount" label="Loan amount" value={f.amount} onCommit={(t) => put(amountTyped(f, t))} inputMode="decimal" unit="₹" said={say(f.amount) ?? (f.amount.trim() && parseAmount(f.amount) === undefined ? amountFix(kind) : undefined)}
              hint="Leave it empty for the maximum loan their surplus repays." />
            <button type="button" class={`${BUTTON} mt-4`} onClick={() => setLoanSheet(false)}>Done</button>
          </Sheet>}
          {kind === 'negotiated' && <fieldset class="mt-4"><legend class={LABEL}>The agreed principal</legend>
            <Pairs id="run" rows={f.runs} set={(t) => put({ runs: t })} count="Instalments in run" amount="Principal each" last="The last run repays the rest, equally." lists={lists} /></fieldset>}
        </>)}
        {step !== 'answer' && <div class="no-print mt-10 max-w-[40rem]">
          <Empties list={empties} onGo={(to) => box(to)()} testid="sched-empty" />
          <div class="flex flex-wrap items-center gap-2">
            {nextId && <button type="button" data-testid="sched-next" class={NEXT} onClick={() => setPush((n) => n + 1)}>{warned === step ? GO.anyway : nextId === 'answer' ? 'Your schedule' : GO.next}</button>}
            {prevId && <button type="button" data-testid="sched-back" class={BUTTON} onClick={() => goStep(prevId)}>{GO.back}</button>}
          </div>
        </div>}
        {/* RC-8: the answer in a line under the questions on a phone, and the one place it is read out as it changes. */}
        <AnswerBar desk to="answer" testid="schedule-bar" text={barText(a)} />
      </form>

      {/* The answer at the end (FLOW3): while facts are missing, what is left and the outline of the schedule; then the schedule. */}
      <div data-step="answer" hidden={step !== 'answer'}>
      <section id="answer" aria-labelledby="answer-h" class="mt-6 min-w-0 scroll-mt-24">
        {/* RC-10: the schedule's own h3s sit under this, never straight under the page title. */}
        <h2 id="answer-h" tabIndex={-1} class="sr-only">The answer</h2>
        {'needs' in a ? <>
          {rest.length > 0 && <Needs needs={rest} plan={a.plan} onGo={(to) => box(to)()} />}
          <Misfits ms={misfits} take={take} all={takeAll} />
        </> : a.blocked.length ? (
          <div data-testid="schedule-blocked" class="rounded-card border border-line bg-field px-4 py-3 text-ink"><p>The schedule is not shown: a second calculation did not agree ({a.blocked[0]}).</p><TellUs class="mt-1" /></div>
        ) : <>
          <Asked id="schedule-hero" testid="schedule-hero" first fig="word" q={heroOf(a).label} word={heroOf(a).figure} a={heroOf(a).per} />
          <Against a={a} />
          {a.notes.map((t) => <p key={t} class="mt-3 text-base text-ink">{t}</p>)}
          <TierAnswer a={a} />
          <div class="max-w-[44rem]"><How><p>{SHARED.twice}</p><Ledger inside id="assumed" testid="sched-assumed"
            rows={stands.map((x) => ({ id: x.id, what: x.a.what, shown: x.a.shown, brief: x.a.shown, why: x.a.reason, reason: x.a.reason, to: x.to, go: toBox(x.to) }))} /></How></div>
          <div id="download" class="mt-10">
            <PreviewStack
              doc={scheduleDoc(a, isoDate(new Date()))}
              tid="sched-stack"
            >
              <Downloads pre="schedule" cards doc={(today) => scheduleDoc(a, today)} name={(k) => fileName(a, k)} />
            </PreviewStack>
          </div>
        </>}
      </section>
      <div class="no-print mt-10 flex flex-wrap items-center gap-2">
        {prevId && <button type="button" data-testid="sched-back" class={BUTTON} onClick={() => goStep(prevId)}>{GO.back}</button>}
      </div>
      </div>
    </ModuleShell>
  </div></ExampleScope>;
}

/** The bar's line: the answer's figure and its whole interest, or the facts still needed. */
function barText(a: ReturnType<typeof answerOf>): string {
  // UXR1 B10: the count of what is left is said once, in the rail; here only what waits.
  if ('needs' in a) return 'Still needed for the schedule';
  if (a.blocked.length) return 'The schedule is not shown: a second calculation did not agree.';
  const most = a.most !== undefined && a.largest === undefined ? ` · the most the surplus repays ${shown(a.most, Boolean(a.plan.exact))}` : '';
  return `${heroOf(a).label}: ${heroOf(a).figure} ${heroOf(a).per}${most} · ${a.s.interest > 0 ? `total interest ₹${a.view.interest}${a.vsEmi ? vsShort(a) : ''}` : 'no interest'}`;
}

/** What is left, a chip each, each opening its box on its step. */
function Needs({ needs, plan, onGo }: { needs: Need[]; plan: Plan; onGo: (to: string) => void }) {
  return <div data-testid="schedule-needs">
    <h2 class="text-sm font-medium text-ink-muted">Still needed for the schedule</h2>
    <ul class="mt-3 flex flex-wrap gap-2">
      {needs.map((n) => { const [t, to] = needWords(n, plan); return <li key={n}>
        <button type="button" onClick={() => onGo(to)} class="inline-flex min-h-11 items-center rounded-full bg-ink/6 px-4 text-sm text-ink hover:bg-ink/12">{t}</button></li>; })}
    </ul>
    <Outline shape="years" says="One bar per year: what is left of the loan, what is repaid and the interest. Tap a year for its instalments." />
  </div>;
}
