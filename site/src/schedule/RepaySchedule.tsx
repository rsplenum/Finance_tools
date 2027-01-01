/**
 * The repayment schedule (REPAY1, D-BIZ-32): any loan, any way of repaying it, month by month, asked as a walk (FLOW3,
 * D-UX-435): how it is repaid, the loan and its rate, the tenure, the instalments (Professional) and the kind's own terms,
 * then the schedule. Simple asks how it is repaid, the loan, the rate, the whole tenure, the kind's own fact and, with a
 * holiday, its interest; it takes the rest from engine/data/defaults.json, each with its reason (no holiday, monthly,
 * rounded as a lender rounds, interest with each instalment). Professional walks the same steps and shows each assumption
 * on its step, filled and tagged, with the month drawn, lump sums and rate changes. A figure a later answer left behind is
 * flagged on its step with what fits (engine/schedule-links.ts).
 * It stands on the Officer's Notes desk (site/src/desk, UX-123), as the project report and the eligibility do.
 * Nothing shows before it is true: until the facts are in, a count and chips of what is left. Figures: the engine's
 * (engine/schedule.ts), each worked a second time (engine/schedule-check.ts) and withheld if the two disagree.
 */
import { rangeFill } from '../range';
import { TellUs } from '../worked/Stop';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { ExampleLink, ExampleScope, useExample, type ExampleCase } from '../LoadExample';
import { isoDate } from '../download';
import { afterDraw, BUTTON, Choice, goTo, HINT, KeptLine, LABEL, LINK_BUTTON, RequiredBox, STEP_HEAD, ToolTitle, SelectField, TextField, useHeld, useKept, useStart } from '../fields';
import type { ReviewLine } from '../worked/Review';
import { InlineBool, InlineChoice, InlineText } from '../worked/InlineEdit';
import { ModuleShell } from '../worked/ModuleShell';
import type { SheetKpi } from '../worked/LiveSheet';
import { DeskFoot, reportPages, useDesk } from '../desk';
import { Schedule } from '../dscr/Schedule';
import { LABELS } from '../labels';
import { fault, misread } from '../words';
import { MoreLine, ProSlot, countMore, keepPlace, moreOf, type More } from '../worked/Assumed';
import { ModeRow, ModeSwitch } from '../worked/ModeSwitch';
import { StartRow } from '../worked/StartRow';
import { useProWay } from '../worked/ProFields';
import { Resume } from '../worked/Resume';
import { parseAmount } from '../../../engine/parse';
import { inr } from '../../../engine/util';
import { MOST, KINDS, TIER_SETS, TIERS_MOST, tierTyped, type Kind, type Need, type Plan } from '../../../engine/schedule';
import { Sheet } from '../worked/Sheet';
import type { ScheduleMisfit } from '../../../engine/schedule-links';
import { amountTyped, answerOf, ASSUMED, blank, EVERY_OPTIONS, example, KIND_WORDS, shown, slideTier, monthsOf, needWords, misfitsOf, flatOf, whole, takeMisfit, MISFIT_NEED, PRESET_WORDS, presetFacts, surplusesIn, TIER_SET_WORDS, tierDrawingOf, type Answer, type Facts, type Pair, type Preset, type TierPair } from './model';
import { Asked } from '../worked/answer/parts';
import { TierBlocks } from '../worked/TierBlocks';
import { fileName, scheduleDoc } from './document';
import { carriedOf } from './carry';
import { askedOf, FirstOpen, notePart, ScheduleFiles, scheduleGlance, useSchedulePaper, type TakeFix } from './desk';
import { fitsSaid, heroOf, notFit, vsEmiSaid, vsShort } from './hero';
import { termWords } from '../term';
import { CashAnswer, CashRows, CHEV, FOLD, PlanShape, TakeChoice } from './Cash';
import { findsMost } from './most';
import { tidyAmount } from '../money';
import { MostNone, MostRanks, MostRest, MostWhy } from './Most';
import { rowGap, rowSaid, streamsOf, takeWay, TAKE_WORDS, WHAT_WORDS } from './cash';
import { choose, entryOf, GROUPS, SHAPE_PLAN, typeLabel } from './library';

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

/** The periods of an agreed principal. `n` is how many instalments there are to share out, said at the top; with no `last`
 * the last period's principal is typed too. */
function Pairs({ id, rows, set, count, amount, last, lists, n }: { id: string; rows: Pair[]; set: (r: Pair[]) => void; count: string; amount: string; last?: string; lists: Lists; n?: number }) {
  const given = rows.reduce((a, r) => a + (Number(r.count.replace(/,/g, '')) || 0), 0), from = (k: number) => rows.slice(0, k).reduce((a, r) => a + (Number(r.count) || 0), 0) + 1;
  const put = (k: number, p: Partial<Pair>) => set(rows.map((r, j) => (j === k ? { ...r, ...p } : r)));
  return <div class="mt-4 grid gap-4">
    {last && n && n >= 1 ? <p data-testid={`${id}-tally`} class="text-base text-ink-muted">{inr(n)} instalments to share out{given > 0 && given < n ? `; ${inr(n - given)} still to be given` : ''}.</p> : null}
    {rows.map((r, k) => <div key={k} data-testid={`${id}-row`} class="grid grid-cols-[7.5rem_minmax(0,11rem)_auto] gap-x-3">
      <TextField id={`fld-${id}-${k}-count`} label={`${count} ${k + 1}`} value={r.count} onCommit={(t) => put(k, { count: t })} inputMode="numeric" said={Number(r.count) > 0 ? `No. ${from(k)} to ${from(k) + Number(r.count) - 1}` : undefined} />
      {k < rows.length - 1 || !last
        ? <TextField id={`fld-${id}-${k}-amount`} label={amount} value={r.amount} onCommit={(t) => put(k, { amount: t })} inputMode="decimal" unit="₹" tidy={tidyAmount} said={sayOr(r.amount, `the principal of period ${k + 1}`, '5,00,000 or 5 L')} />
        : <p class={`${HINT} row-start-2 col-start-2 self-center`}>{last}</p>}
      {rows.length > (last ? 2 : 1) && <RemoveOne name={`period ${k + 1}`} tid={`${id}-remove-${k}`} onClick={() => lists.drop('runs', k, `period ${k + 1}`)} />}
    </div>)}
    <Removed lists={lists} list="runs" />
    {rows.length < RUNS_MOST && <div><button type="button" class={BUTTON} onClick={() => { lists.added(); set([...rows, { count: '', amount: '' }]); }}>Add a period</button></div>}
  </div>;
}

/**
 * The first question (UX-124): three ways in. From the cash, or from the principal the reader wants to pay, we design the
 * schedule; or a standard type is picked from the library, every type named in its group before the group is opened.
 */
function FrontDoor({ f, pick }: { f: Facts; pick: (sets: Partial<Facts>, type?: string) => void }) {
  const cashNow = f.kind === 'cash' && !f.type && f.find !== 'most', card = 'flex w-full items-start justify-between gap-4 rounded-card border bg-field px-4 py-4 text-left hover:border-ink';
  const door = (id: string, on: boolean, label: string, line: string, draw: Plan, go: () => void) => <button type="button" id={id} data-testid={id} aria-pressed={on} onClick={go} class={`${card} ${on ? 'border-ink' : 'border-line'}`}>
    <span class="min-w-0"><span class="block text-base font-semibold text-ink">{label}</span><span class="mt-1 block text-sm text-ink-muted text-pretty">{line}</span></span><PlanShape plan={draw} wide /></button>;
  return <fieldset id="fld-kind" class="mt-4 min-w-0"><legend class="sr-only">{LABELS.repayment}</legend>
    <div class="grid gap-3">
      {door('door-cash', cashNow && f.take !== 'own', 'From the cash I have', 'Tell us what you can pay and when it changes: a later income, a rent, an EMI that ends. We design the instalments to fit it.', { ...SHAPE_PLAN, ...GROUPS[2].entries[1].draw }, () => pick({ kind: 'cash', take: f.take === 'own' ? '' : f.take }))}
      {door('door-own', cashNow && f.take === 'own', 'I decide the principal', 'You choose how much principal to pay and when. We add the interest, and tell you if it does not repay the loan or goes above your cash.', { ...SHAPE_PLAN, kind: 'negotiated', runs: [{ count: 5, principal: 25000 }, { count: 6, principal: 60000 }, { count: 5 }] }, () => pick({ kind: 'cash', take: 'own' }))}
      {door('door-most', findsMost(f), 'Find the maximum loan my cash can repay', 'Choose this if you do not know the loan amount yet. Enter what you can pay and when it changes. We work out the maximum loan, and which repayment method gives it.', { ...SHAPE_PLAN, kind: 'cash', cash: { take: 'soonest', streams: [{ what: 'income', amount: 30000, from: 1, to: 4 }, { what: 'rent', amount: 60000, from: 5 }] } }, () => pick({ kind: 'cash', find: 'most', take: '' }))}
    </div>
    <h3 class="mt-8 font-semibold text-ink">Or pick a standard type</h3>
    <div class="mt-2 border-b border-line">{GROUPS.map((g) => <details key={g.id} name="library" data-testid={`library-${g.id}`} open={g.entries.some((e) => e.id === f.type)} class="group border-t border-line">
      <summary class="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 py-2"><span class="min-w-0"><span class="block text-ink">{g.name}</span>
        <span class="mt-0.5 block text-sm text-ink-muted text-pretty group-open:hidden">{g.entries.map((e) => e.label).join(', ')}</span></span>
        <svg aria-hidden="true" viewBox="0 0 16 16" class="size-4 shrink-0 text-ink-muted group-open:rotate-180" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M3 6l5 5 5-5" /></svg></summary>
      <ul class="grid gap-2 pb-4">{g.entries.map((e) => <li key={e.id}><button type="button" data-testid={`type-${e.id}`} id={`fld-kind-${e.id}`} aria-pressed={f.type === e.id} onClick={() => pick(e.sets, e.id)}
        class={`flex w-full items-start justify-between gap-4 rounded-card border bg-field px-4 py-3 text-left hover:border-ink ${f.type === e.id ? 'border-ink' : 'border-line'}`}>
        <span class="min-w-0"><span class="block text-ink">{e.label}</span><span class="mt-0.5 block text-sm text-ink-muted text-pretty">{e.line}</span><span class="mt-1 block text-sm text-ink">{e.suits}</span></span>
        <PlanShape plan={{ ...SHAPE_PLAN, ...e.draw }} /></button></li>)}</ul>
    </details>)}</div>
  </fieldset>;
}

/** Which list an item was removed from (the wizard test, point 9: delete at any time, and undo it). */
type ListKey = 'prepay' | 'rates' | 'tiers' | 'runs' | 'cash';
interface Lists { drop: (list: ListKey, k: number, name: string) => void; undo: () => void; added: () => void; gone?: { list: ListKey; at: number; item: unknown; name: string } }
/** One item's remove, a cross on its row with its name read out (as the eligibility's incomes have it). */
const ROW_TID: Record<ListKey, string> = { prepay: 'lump-row', rates: 'rate-row', tiers: 'tier-row', runs: 'run-row', cash: 'cash-row' };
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
  return <fieldset class="mt-6 min-w-0"><legend class="sr-only">The tiers</legend>
    <details class="group" open={set !== 'every' || !!aim}><summary data-testid="tier-ways" class={FOLD}>Set the EMIs another way{CHEV}</summary>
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
    </div></details>
    {set === 'every' && <p class={`${HINT} mt-3`}>Type each tier’s EMI. The last tier’s is calculated, so that the loan is repaid in full.</p>}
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
          <TextField id={`fld-tier-${k}-surplus`} label={<>Surplus<span class="sr-only"> in tier {k + 1}</span></>} value={r.surplus ?? ''} onCommit={(t) => putRow(k, { surplus: t })} inputMode="decimal" unit="₹" tidy={tidyAmount} said={sayOr(r.surplus ?? '', `tier ${k + 1}’s surplus`, '60,000 or 0.6 L')} />
          {typed
            ? <TextField id={`fld-tier-${k}-amount`} label={<>EMI<span class="sr-only"> of tier {k + 1}</span></>} value={r.amount} onCommit={(t) => putRow(k, { amount: t })} inputMode="decimal" unit="₹" tidy={tidyAmount}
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
      {emi !== undefined && (emi > 0.5 || a.s.interest > 0.5) && rows([[`Interest, ${KIND_WORDS[a.kind].label.toLowerCase()}`, a.s.interest, 'bg-ink'], ['Interest, an EMI', emi, 'bg-ink-muted']])}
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
const ALL = ['kind', 'loan', 'long', 'instalments', 'cash', 'take', 'own', 'answer'] as const;
type StepId = (typeof ALL)[number];
type AskId = Exclude<StepId, 'answer'>;
const OWN_KINDS: Kind[] = ['step', 'balloon', 'staggered', 'tiered', 'negotiated'];
/** Each step's name on the rail, and its question with the line of why under it. */
const NAMES: Record<AskId, string> = { kind: 'Repayment', loan: 'Amount and rate', long: LABELS.tenure, instalments: 'Instalments', cash: 'Your cash', take: 'Principal', own: 'Its own terms' };
const OWN_NAMES: Partial<Record<Kind, string>> = { step: 'The step', balloon: 'The last payment', staggered: 'Each year’s share', tiered: 'The tiers', negotiated: 'Agreed principal' };
const ASKS: Record<Exclude<AskId, 'own'>, [string, string]> = {
  kind: ['How will this loan be repaid?', 'Start from your cash, from the principal you want to pay, or from a standard type.'],
  loan: ['Loan amount and interest rate', 'Enter how much the bank will disburse and the interest rate it will charge.'],
  long: ['Tenure, including any moratorium', 'Count every month from disbursement to the last instalment.'],
  cash: ['What can you pay each month, and when?', 'Enter only the cash that is left for this loan after all other costs and EMIs, because that is the most any instalment can be.'],
  take: ['How should the principal be taken?', 'The interest is set by the balance, so only the principal is yours to decide. Whatever you choose, an instalment never goes above your cash.'],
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
  tenure: `Type a tenure from 1 to ${MOST.tenureMonths} months, or type 7 years.`, holiday: 'The months before the first instalment: type 6, or 0 for none.',
};
/** The step a box is asked on, by its id. */
const headOf = (id: string): AskId => (id === 'fld-kind' ? 'kind' : /^fld-(amount|rate)$/.test(id) ? 'loan' : /^fld-(tenure|holiday|holidayInterest)$/.test(id) ? 'long'
  : /^fld-(cash-|cover$)/.test(id) ? 'cash' : id === 'fld-take' ? 'take'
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
  const rs = (t: string) => t.trim() && (say(t) ?? t.trim());
  const pc = (t: string) => t.trim() && (/^\s*\d+(\.\d+)?\s*%?\s*$/.test(t) ? `${t.replace(/%/g, '').trim()}%` : t.trim());
  const pairs = (xs: TierPair[], name: string, pre: string) => xs.flatMap((x, k) => e(`${pre}-${k}`, `${name} ${k + 1}`,
    [x.count.trim() && `${x.count.trim()} instalments`, pre === 'run' ? x.amount.trim() && `${rs(x.amount)} principal each` : rs(x.amount), (x.surplus ?? '').trim() && `surplus ${rs(x.surplus!)}`].filter(Boolean).join(', '), `fld-${pre}-${k}-count`));
  return {
    kind: f.kind ? e('kind', LABELS.repayment, typeLabel(f)) : [],
    loan: [...e('amount', LABELS.loanAmount, !findsMost(f) && rs(f.amount)), ...e('rate', LABELS.interestRate, pc(f.rate))],
    long: [...e('tenure', LABELS.tenure, f.tenure.trim() && (months(f.tenure) ?? f.tenure.trim())),
      ...e('holiday', LABELS.moratorium, f.holiday.trim() && (months(f.holiday) ?? f.holiday.trim())),
      ...e('holidayInterest', LABELS.moratoriumInterest, f.holidayInterest && HOLIDAY_PAID.find((o) => o.value === f.holidayInterest)?.label)],
    cash: f.kind === 'cash' ? f.cash.flatMap((x, k) => e(`cash-${k}`, f.cash.length > 1 ? `${k + 1}. ${WHAT_WORDS[x.what].label}` : WHAT_WORDS[x.what].label,
      rowSaid(x, streamsOf(f.cash, monthsOf(f.holiday) ?? 0, monthsOf(f.tenure))[k], undefined) ?? rs(x.amount), `fld-cash-${k}-amount`)).concat(e('cover', 'Cushion', pc(f.cover))) : [],
    take: f.kind === 'cash' && !findsMost(f) ? [...e('take', 'How it is taken', f.take && TAKE_WORDS[f.take].label), ...(f.take === 'own' ? pairs(f.runs, 'Period', 'run') : [])] : [],
    instalments: [...e('every', LABELS.frequency, f.every && EVERY_OPTIONS.find((o) => o.value === f.every)?.label), ...e('start', LABELS.disbursed, f.start.trim()),
      ...e('interestMonthly', 'Interest', f.interestMonthly && 'Paid every month'),
      ...f.prepay.flatMap((x, k) => e(`prepay-${k}`, `Lump sum ${k + 1}`, [rs(x.amount), x.at.trim() && `with instalment ${x.at.trim()}`].filter(Boolean).join(' '), `fld-prepay-${k}-at`)),
      ...f.rates.flatMap((x, k) => e(`rate-${k}`, `Rate change ${k + 1}`, [pc(x.rate), x.at.trim() && `from instalment ${x.at.trim()}`].filter(Boolean).join(' '), `fld-rate-${k}-at`)),
      ...e('exact', 'Figures', f.exact && 'To the paisa')],
    own: [...(f.kind === 'step' ? e('step', 'Step each year', pc(f.step)) : []), ...(f.kind === 'balloon' ? e('balloon', 'Balloon', rs(f.balloon)) : []),
      ...(f.kind === 'staggered' ? e('shares', 'Each year’s share', f.shares.trim() && `${f.shares.trim()}%`) : []),
      ...(f.kind === 'tiered' ? pairs(f.tiers, 'Tier', 'tier') : []), ...(f.kind === 'negotiated' ? pairs(f.runs, 'Period', 'run') : [])],
  };
}

/** A figure a later answer left behind (D-UX-435), under the question it belongs to: why it no longer fits, what would,
 * and one tap that puts a fitting figure in where there is one. Never enforced: the schedule waits for a figure that fits. */
function MisfitNote({ m, take, onGo, pre = "sched-misfit" }: { m: ScheduleMisfit; take: TakeFix; onGo?: (to: string) => void; pre?: string }) {
  return <div role="status" data-testid={`${pre}-${m.field}`} class="mt-4 max-w-prose border-l-2 border-warn pl-3 text-sm">
    <p class="font-medium text-ink">{notFit(m.what)} your other answers</p>
    <p class="mt-1 text-pretty text-ink-muted">{m.why} {fitsSaid(m.fits)}</p>
    {m.take && <button type="button" data-testid={`${pre}-${m.field}-take`} class={`mt-2 ${LINK_BUTTON}`} onClick={() => take(m)}>{m.takeText}</button>}
    {m.also && <button type="button" data-testid={`${pre}-${m.field}-also`} class={`mt-2 ${LINK_BUTTON}`} onClick={() => take(m, m.also!.take)}>{m.also.takeText}</button>}
    {!m.take && onGo && <button type="button" data-testid={`${pre}-${m.field}-change`} class={`mt-2 ${LINK_BUTTON}`} onClick={() => onGo(askedOf(m, '').box)}>Change<span class="sr-only"> {m.what}</span></button>}
  </div>;
}
/** Every misfit on the answer page, with one tap for every fix there is. */
function Misfits({ ms, take, onGo, all }: { ms: ScheduleMisfit[]; take: TakeFix; onGo: (to: string) => void; all: () => void }) {
  if (!ms.length) return null;
  const n = ms.length, fixes = ms.filter((m) => m.take).length;
  return <div data-testid="sched-misfits" data-stop class="mt-8 max-w-[44rem]">
    <h3 class="text-base font-semibold text-ink">{n === 1 ? 'Please correct this figure' : `Please correct these ${n} figures`}</h3>
    {ms.map((m) => <MisfitNote key={m.field} m={m} take={take} onGo={onGo} pre="sched-misfits" />)}
    {fixes > 1 && <button type="button" data-testid="sched-misfits-all" class={`mt-4 ${LINK_BUTTON}`} onClick={all}>Take all {fixes}</button>}
  </div>;
}

/** How the interest of a moratorium is paid, with what each does to the loan. */
const HOLIDAY_PAID: { value: 'paid' | 'added' | 'lump'; label: string; hint: string }[] = [
  { value: 'paid', label: 'Paid each month', hint: 'The loan does not grow.' },
  { value: 'added', label: 'Added to the loan', hint: 'Nothing is paid until the first instalment, so the loan grows and the instalments are higher.' },
  { value: 'lump', label: 'Paid in one sum when the moratorium ends', hint: 'The loan does not grow, but the sum has to be ready on that date.' },
];
/** The most periods an agreed principal can have. */
const RUNS_MOST = 12;
const WAYS = [['simple', 'Simple'], ['pro', 'Expert']] as const;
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
  const ex = useExample<Facts, StepId>(own, setOwn, {
    // The term loan guide's button opens the sample with the reader's own loan in it (carry.ts).
    make: () => ({ ...example(), ...carriedOf(location.search) }),
    snap: () => desk.step,
    restore: (st) => desk.flip(st),
    enter: () => desk.flip('answer'),
    blank: (x) => JSON.stringify(x) === JSON.stringify(blank()),
    home: () => desk.flip('kind'),
  });
  useEffect(() => { if (carriedOf(location.search)) ex.load('repay-example'); }, []);
  // Reset (UX-60): the form and any sample emptied, back to the first step, with Undo until the next change.
  const c = useStart('schedule', own, setOwn, blank, () => desk.flip('kind'), { ex });
  const f = whole(ex.s), setF = ex.set;
  const put = (p: Partial<Facts>) => setF((x) => ({ ...x, ...p }));
  const a = useMemo(() => answerOf(f), [f]);
  const misfits = useMemo(() => misfitsOf(f), [f]);
  const take: TakeFix = (m, fix = m.take) => setF((x) => takeMisfit(x, m, fix));
  const takeAll = () => setF((x) => misfits.reduce((y, m) => takeMisfit(y, m), x));
  const [loanSheet, setLoanSheet] = useState(false);
  // A removed lump sum, rate change, tier or run, kept as it was and where it was until Undo or the next add (EL-17).
  const [gone, setGone] = useState<Lists['gone']>();
  const lists: Lists = {
    gone, added: () => setGone(undefined),
    drop: (list, k, name) => { const xs = f[list] as unknown[]; setGone({ list, at: k, item: xs[k], name }); put({ [list]: xs.filter((_, j) => j !== k), ...(list === 'tiers' ? { aim: '' } : {}) } as Partial<Facts>); },
    undo: () => { const g = gone; if (!g) return; setGone(undefined);
      setF((x) => { const xs = [...(x[g.list] as unknown[])]; xs.splice(Math.min(g.at, xs.length), 0, g.item); return { ...x, [g.list]: xs, ...(g.list === 'tiers' ? { aim: '' } : {}) } as Facts; });
      // Focus lands on the row put back, in its first box.
      requestAnimationFrame(() => (desk.root.current?.querySelectorAll(`[data-testid="${ROW_TID[g.list]}"]`)[g.at]?.querySelector('input, select, button') as HTMLElement | null)?.focus()); },
  };
  // One walk, two ways (D-UX-435): Simple asks what no one can assume; Professional walks the same steps and shows on each
  // the assumptions that belong to it, filled and tagged. The way is never written into the answers, and turning it never
  // moves the reader.
  const [pro, setPro] = useProWay('schedule');
  const toWay = (on: boolean) => keepPlace(desk.root.current, () => setPro(on));
  const turn = () => toWay(!pro);
  const holiday = monthsOf(f.holiday) ?? 0, kind = f.kind || undefined;
  // Once a way is chosen it stands alone, the others one tap away (POL7, UX-32 §6).
  const [choosing, setChoosing] = useState(false);
  const finds = findsMost(f), isCash = kind === 'cash', isOwn = isCash && f.take === 'own', flat = f.type === 'flat' && kind === 'emi';
  // A moratorium is asked in both ways where the method stands on one: from the cash, and the library's own moratorium types.
  const waitOn = !flat && (pro || isCash || /^wait-/.test(f.type ?? '') || !!f.holiday.trim());
  const pickWay = (sets: Partial<Facts>, type?: string) => { setF((x) => choose(x, sets, type)); setChoosing(false); };
  const principalKind = kind && ['equal-principal', 'staggered', 'bullet', 'negotiated'].includes(kind);
  const monthly = !!principalKind && Number(f.every || ASSUMED.every.value) > 1;
  const typed = (x: string) => (x.trim() ? 'yours' : 'assumed') as 'yours' | 'assumed';
  const more: Partial<Record<StepId, More>> = {
    long: moreOf([typed(f.holiday)]),
    instalments: moreOf([typed(f.every), f.start.trim() ? 'yours' : 'optional', monthly ? (f.interestMonthly ? 'yours' : 'assumed') : undefined,
      f.prepay.length ? 'yours' : 'optional', f.rates.length ? 'yours' : 'optional', f.exact ? 'yours' : 'assumed']),
  };
  const toShare = (() => { const T = monthsOf(f.tenure), n = T === undefined ? NaN : (T - holiday) / Number(f.every || ASSUMED.every.value); return Number.isInteger(n) ? n : undefined; })();
  const everyNow = EVERY_OPTIONS.find((o) => o.value === (f.every || String(ASSUMED.every.value)))?.label.slice(6).toLowerCase() ?? '';
  const ok = !('needs' in a) && !a.blocked.length;

  // What is left, said once: a figure that no longer fits is a misfit with its fix, never also a chip (D-UX-435).
  const covered = new Set<Need>(misfits.flatMap((m) => [MISFIT_NEED[m.field], ...(m.field === 'runs' ? ['own' as const] : [])]));
  const rest = 'needs' in a ? a.needs.filter((n) => !covered.has(n)) : [];
  const gap = f.kind === 'cash' ? rowGap(f.cash, streamsOf(f.cash, holiday, monthsOf(f.tenure))) : undefined;
  const said = 'needs' in a ? rest.map((n) => [(n === 'amount' ? (f.amount.trim() ? amountFix(f.kind) : undefined) : TYPED_FIX[n]) ?? (n === 'cashRow' && gap ? gap[0] : needWords(n, a.plan)[0]), n === 'cashRow' && gap ? gap[1] : needWords(n, a.plan)[1]] as [string, string]) : [];
  const leftsOf = (id: StepId) => (id === 'answer' ? [] : said.filter(([, to]) => headOf(to) === id).map(([what, to]) => ({ what, to, ...(to === gap?.[1] ? { empty: true } : {}) })));
  const misfitsOn = (id: StepId) => misfits.filter((m) => MISFIT_STEP[m.field] === id);

  const box = (id: string) => () => {
    desk.flip(headOf(id));
    const now = document.getElementById(id);
    if (!now) setPro(true);
    afterDraw(() => goTo(id)(new Event('go')), now ? 1 : 2);
  };
  const toBox = (id: string) => (e: Event) => { e.preventDefault(); box(id)(); };
  const entries = caseOf(f, said, box);
  const ownOn = !!kind && OWN_KINDS.includes(kind);
  const instalmentsOn = pro || leftsOf('instalments').length > 0 || misfitsOn('instalments').length > 0 || entries.instalments.length > 0;
  const order = ALL.filter((id) => (id === 'instalments' ? instalmentsOn : id === 'own' ? ownOn : id === 'cash' ? isCash : id === 'take' ? isCash && !finds : true));
  const railIds = order.filter((id): id is AskId => id !== 'answer');
  const nameOf = (id: StepId) => (id === 'answer' ? 'Your schedule' : id === 'own' ? (kind && OWN_NAMES[kind]) || NAMES.own : NAMES[id]);
  const steps: StepId[] = [...railIds, 'answer'];
  const desk: ReturnType<typeof useDesk<StepId>> = useDesk<StepId>({ pre: 'sched', steps: ALL, start: p.open ? 'answer' : 'kind', answer: 'answer', pages: ['notes', 'glance', 'assumed', 'report'] }, {
    next: () => order.find((id) => ALL.indexOf(id) > ALL.indexOf(desk.step)),
    // Only a box the step shows, and only an empty one: a figure that does not read says what to type under itself.
    empty: () => leftsOf(desk.step).filter((l) => { const el = desk.root.current?.querySelector(`[data-step="${desk.step}"] #${CSS.escape(l.to)}`); return !!el && !(el instanceof HTMLInputElement && el.value.trim()); }).map((l) => ({ label: l.what, to: l.to })),
  });
  const step = desk.step, last = step === 'answer', at = Math.max(0, steps.indexOf(step)), pos = ALL.indexOf(step);
  // A short step after a long one: the page comes back until the notes stand whole beside it, never half under the site's bar.
  useEffect(() => {
    afterDraw(() => {
      const root = desk.root.current, wide = matchMedia('(min-width: 64rem)').matches, bar = root?.querySelector('[data-testid="officer-bar"]');
      // On a phone the step's heading clears the pinned notes bar, never under it.
      const y = wide ? (root?.querySelector('.pad')?.getBoundingClientRect().top ?? PAD_TOP) - PAD_TOP
        : bar ? (document.getElementById(`step-${step}-h`)?.getBoundingClientRect().top ?? 1e4) - bar.getBoundingClientRect().bottom - 14 : 0;
      if (y < 0 && scrollY > 0) scrollBy(0, y);
    }, 2);
  }, [step]);
  // Kept answers that already make a schedule open on it (as before FLOW3).
  useEffect(() => { if (ok && step === 'kind') desk.flip('answer'); }, []);

  const schedInline = (key: string): ((done: () => void) => preact.ComponentChildren) | undefined => {
    if (key === 'amount') return (done) => <InlineText box="fld-amount" label={LABELS.loanAmount} unit="₹" inputMode="decimal" value={f.amount} onCommit={(t) => put(amountTyped(f, t))} done={done} />;
    if (key === 'rate') return (done) => <InlineText box="fld-rate" label={LABELS.interestRate} unit="%" inputMode="decimal" value={f.rate} onCommit={(rate) => put({ rate })} done={done} />;
    if (key === 'tenure') return (done) => <InlineText box="fld-tenure" label={LABELS.tenure} value={f.tenure} hint="In months, or type 7 years" onCommit={(tenure) => put({ tenure })} done={done} />;
    if (key === 'holiday') return (done) => <InlineText box="fld-holiday" label={LABELS.moratorium} unit="months" inputMode="numeric" value={f.holiday} onCommit={(holiday) => put({ holiday })} done={done} />;
    if (key === 'holidayInterest') return (done) => <InlineChoice label={LABELS.moratoriumInterest} value={f.holidayInterest || undefined} options={HOLIDAY_PAID} onPick={(v) => put({ holidayInterest: v as Facts['holidayInterest'] })} done={done} />;
    if (key === 'every') return (done) => <InlineChoice label={LABELS.frequency} value={f.every || String(ASSUMED.every.value)} options={EVERY_OPTIONS} onPick={(v) => put({ every: v as Facts['every'] })} done={done} />;
    if (key === 'start') return (done) => <InlineText label={`${LABELS.disbursed} (YYYY-MM)`} value={f.start} onCommit={(start) => put({ start })} done={done} />;
    if (key === 'kind') return (done) => <InlineChoice label={LABELS.repayment} value={f.kind || undefined} options={KINDS.map((k) => ({ value: k, label: KIND_WORDS[k].label }))} onPick={(v) => put({ kind: v as Facts['kind'] })} done={done} />;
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
    ...(!f.holiday.trim() && !flat ? [{ id: 'holiday', step: 'long' as AskId, a: ASSUMED.holiday, to: 'fld-holiday' }] : []),
    ...(!f.every ? [{ id: 'every', step: 'instalments' as AskId, a: ASSUMED.every, to: 'fld-every' }] : []),
    ...(monthly && !f.interestMonthly ? [{ id: 'interestMonthly', step: 'instalments' as AskId, a: ASSUMED.interestWith, to: 'fld-interestMonthly' }] : []),
    ...(!f.exact ? [{ id: 'exact', step: 'instalments' as AskId, a: ASSUMED.rounding, to: 'fld-exact' }] : []),
  ];
  // The officer's desk (UX-123): the case notes, the summary, what is assumed and the paper, one pad for every tool.
  const parts = railIds.map((id) => notePart({ id, name: nameOf(id), lines: entries[id], wanted: leftsOf(id), misfits: misfitsOn(id), take, go: box, inline: schedInline }));
  const blanks = parts.reduce((n, x) => n + x.blanks.length, 0), misreads = rest.length - blanks;
  const good = ok && !('needs' in a) ? a : undefined;
  const kpis: SheetKpi[] = [
    finds ? { id: 'loan', label: 'Maximum loan', value: good?.cashMost ? heroOf(good).figure : undefined } : { id: 'loan', label: LABELS.loanAmount, value: say(f.amount) },
    { id: 'rate', label: LABELS.interestRate, value: f.rate.trim() ? `${f.rate.replace(/%/g, '').trim()}%` : undefined },
    { id: 'tenure', label: LABELS.tenure, value: monthsOf(f.tenure) !== undefined ? termWords(monthsOf(f.tenure)!) : undefined },
    // Said only once it is typed: an assumed month is on Assumptions, never among the reader's own facts.
    { id: 'every', label: LABELS.frequency, value: f.every ? EVERY_OPTIONS.find((o) => o.value === f.every)?.label : undefined },
  ];
  const made = useSchedulePaper(() => (good ? scheduleDoc(good, isoDate(new Date())) : undefined), [a], { ready: !!good, example: ex.on, wait: last ? 120 : 600 });
  const pages = useMemo(() => (made ? reportPages(made.doc, true) : undefined), [made]), glance = useMemo(() => (good ? scheduleGlance(good) : undefined), [good]);
  const pane = desk.pane({
    queries: misfits.map((m) => askedOf(m, MISFIT_STEP[m.field], take)), parts, left: blanks, figures: !!good,
    stuck: misreads > 0 || misfits.length ? 'The schedule cannot be shown yet. Please correct what is marked under Case notes.' : 'needs' in a || ok ? undefined : 'We work out every schedule twice. The two results did not match, so it is not shown. Please write to us from the Contact page.',
    toNext: () => { const w = said[0]?.[1]; if (w) box(w)(); else desk.go('answer'); },
    known: { kpis },
    assumed: { lines: [], rows: stands.map((x) => ({ id: x.id, what: x.id === 'exact' ? 'Rounding' : x.a.what, shown: x.a.shown, brief: x.a.reason, reason: x.a.reason, why: x.a.reason, to: x.to, go: toBox(x.to) })), editLine: () => undefined, editRow: (r) => schedInline(r.id) },
    ...(good && made && pages ? { paper: { doc: made.doc, ...pages, ...(glance ? { glance } : {}), files: <ScheduleFiles doc={(today) => scheduleDoc(good, today)} name={(k) => fileName(good, k)} total={made.pages.total} /> } } : {}),
    first: (leave) => <FirstOpen onTry={() => leave(() => ex.load('repay-example'))} />,
  });

  const section = (id: AskId, head: string, why: string | undefined, body: preact.ComponentChildren) => order.includes(id) || step === id
    ? <section key={id} data-step={id} hidden={step !== id} aria-labelledby={`step-${id}-h`} class="@container max-w-[40rem]">
      <h2 id={`step-${id}-h`} tabIndex={-1} class={STEP_HEAD}>{head}</h2>
      {why && <p class="mt-1 max-w-prose text-base text-ink-muted text-pretty">{why}</p>}
      {more[id] && <MoreLine pre={`head-${id}`} more={more[id]!} pro={pro} onTurn={turn} />}
      {body}
      {misfitsOn(id).map((m) => <MisfitNote key={m.field} m={m} take={take} />)}
    </section> : null;

  return <ExampleScope c={SCHED_CASE} on={ex.on}><div ref={desk.root} data-testid="schedule-tool" data-across data-example={ex.on || undefined} class="sm:pb-6" onKeyDown={desk.onEnter}>
    <ModuleShell kept={<KeptLine />} wide={last} at={at} barLabel="Steps of the repayment schedule" barTid={(id) => `sched-bar-${id}`}
      steps={steps.map((id) => ({ id, name: nameOf(id), full: nameOf(id), done: id !== 'answer' && entries[id].length > 0 && !leftsOf(id).length && !misfitsOn(id).length }))}
      onGo={(i) => { const id = steps[i]; if (id) desk.go(id); }}
      sheet={{ chapters: [], title: say(f.amount) && `A loan of ${say(f.amount)}`, untitled: 'Repayment schedule', subtitle: kind && typeLabel(f), label: 'Your answers', tid: (id) => `sched-head-${id}`,
        left: rest.length + misfits.length, leftTid: 'sched-left', sheet: good ? 'Your schedule' : 'Your schedule so far', endWord: 'Answer', counted: true, all: last }}
      phoneBar={pane.phoneBar} rail={pane.rail}
      head={<>
        <ToolTitle tool="schedule" />
        <ModeRow actions={<StartRow c={c} example={<ExampleLink c={SCHED_CASE} onLoad={ex.load} row />} />}><ModeSwitch ways={WAYS} at={pro ? 'pro' : 'simple'} extraCount={countMore(more[step])} onPick={(m) => toWay(m === 'pro')} /></ModeRow>
        {!ex.on && <Resume held={held} lines={kept && resumeLines(kept)} done={kept && !('needs' in answerOf(kept))} />}
      </>}>
      <RequiredBox.Provider value={desk.needed}>
      <form onSubmit={(e) => e.preventDefault()} class="mt-3 min-w-0 sm:mt-6 lg:mt-8">
        {section('kind', ASKS.kind[0], ASKS.kind[1], !kind || choosing
          ? <FrontDoor f={f} pick={pickWay} />
          : <fieldset id="fld-kind" data-testid="kind-chosen" class="mt-4 min-w-0"><legend class="sr-only">{LABELS.repayment}</legend>
            <div class="flex max-w-[40rem] flex-wrap items-start justify-between gap-3 rounded-card border border-line bg-field px-4 py-3">
              <span class="min-w-0 max-w-sm"><span class="flex items-center gap-3"><span class="text-ink">{typeLabel(f)}</span><PlanShape plan={{ ...SHAPE_PLAN, ...(entryOf(f) ?? GROUPS[2].entries[1]).draw }} /></span>
                <span class="mt-0.5 block text-sm text-ink-muted">{entryOf(f)?.line ?? (isOwn ? TAKE_WORDS.own.hint : KIND_WORDS[kind].hint)}</span></span>
              <button type="button" data-testid="kind-change" class={LINK_BUTTON} onClick={() => setChoosing(true)}>Choose another way</button>
            </div></fieldset>)}
        {section('loan', finds ? 'Interest rate' : ASKS.loan[0], finds ? 'Enter the rate the bank will charge. We work out the loan amount from your cash.' : ASKS.loan[1], finds ? <div data-testid="loan-row" class="mt-4">
          <TextField id="fld-rate" class="w-[7rem]" label={LABELS.interestRate} value={f.rate} onCommit={(t) => put({ rate: t })} inputMode="decimal" unit="%" />
          <button type="button" data-testid="know-amount" class={`${LINK_BUTTON} mt-6`} onClick={() => { put({ find: '' }); afterDraw(() => document.getElementById('fld-amount')?.focus(), 2); }}>I already know the loan amount</button>
        </div> : <>
          {/* The amount and the rate on one row where they fit, each box as wide as its figure (SCHED3, EL-17 point 8). */}
          <div data-testid="loan-row" class="mt-4 @container"><div class="grid grid-cols-[minmax(0,12rem)_7rem] gap-x-3 gap-y-6">
            <TextField id="fld-amount" class="w-[12rem] max-w-full" label={kind === 'tiered' ? `${LABELS.loanAmount} (optional)` : LABELS.loanAmount} value={f.amount} onCommit={(t) => put(amountTyped(f, t))} inputMode="decimal" unit="₹" tidy={tidyAmount} said={say(f.amount) ?? (f.amount.trim() && parseAmount(f.amount) === undefined ? amountFix(kind) : undefined)}
              hint={kind === 'tiered' ? 'Leave it empty for the maximum loan the tiers’ surplus repays.' : 'For example, 25 L or 1.2 Cr.'} />
            <TextField id="fld-rate" label={flat ? 'Flat rate' : LABELS.interestRate} said={flatOf(f) ? `${flatOf(f)!.ratePct.toFixed(2)}% p.a. reducing` : undefined} value={f.rate} onCommit={(t) => put({ rate: t })} inputMode="decimal" unit="%" />
          </div></div>
        </>)}
        {section('long', ASKS.long[0], ASKS.long[1], <>
          <div class="mt-4 max-w-[12rem]"><TextField id="fld-tenure" label={LABELS.tenure} value={f.tenure} inputMode="text" onCommit={(t) => put({ tenure: t })} said={other(f.tenure)} hint="Months, or type 7 years." /></div>
          {waitOn && !pro && <div class="mt-6 max-w-[12rem]"><TextField id="fld-holiday" label={LABELS.moratorium} value={f.holiday} onCommit={(t) => put({ holiday: t })}
            said={f.holiday.trim() ? other(f.holiday) : undefined} hint="Months before the first instalment. Empty means none." inputMode="numeric" unit="months" /></div>}
          {pro && !flat && <div class="mt-6"><TextField id="fld-holiday" pro byDefault={String(ASSUMED.holiday.value)} keepBlank label={LABELS.moratorium} value={f.holiday} onCommit={(t) => put({ holiday: t })}
            said={f.holiday.trim() ? months(f.holiday) : undefined} hint={ASSUMED.holiday.reason} inputMode="numeric" unit="months" /></div>}
          {/* A holiday raises its own question, in both ways: its interest paid as it falls or added to the loan. */}
          {holiday > 0 && !flat && <Choice name="fld-holidayInterest" legend={LABELS.moratoriumInterest} value={f.holidayInterest || undefined} onChange={(v) => put({ holidayInterest: v })}
            options={HOLIDAY_PAID} />}
        </>)}
        {section('instalments', ASKS.instalments[0], ASKS.instalments[1], <>
          {/* Simple walks this step only for the reader's own entries here (the example's, a kept case's): only those show, each with Put it back (D-UX-435). */}
          {(pro || !!f.every) && <div class="mt-4"><ProSlot id="fld-every" mine={!!f.every} reason={ASSUMED.every.reason} onBack={() => put({ every: '' })}>
            <SelectField id="fld-every" label={LABELS.frequency} value={f.every || String(ASSUMED.every.value)} options={EVERY_OPTIONS} onChange={(v) => put({ every: v as Facts['every'] })} />
          </ProSlot></div>}
          {monthly && (pro || f.interestMonthly) && <div class="mt-6"><ProSlot id="fld-interestMonthly" mine={f.interestMonthly} reason={ASSUMED.interestWith.reason} onBack={() => put({ interestMonthly: false })}>
            <label class="flex items-start gap-3"><input id="fld-interestMonthly" type="checkbox" class="mt-1 size-5" checked={f.interestMonthly} onChange={(e) => put({ interestMonthly: e.currentTarget.checked })} />
              <span>Interest paid every month, the principal every {everyNow}</span></label>
          </ProSlot></div>}
          {(pro || f.exact) && <div class="mt-6"><ProSlot id="fld-exact" mine={f.exact} reason={ASSUMED.rounding.reason} onBack={() => put({ exact: false })}>
            <label class="flex items-start gap-3"><input id="fld-exact" type="checkbox" class="mt-1 size-5" checked={f.exact} onChange={(e) => put({ exact: e.currentTarget.checked })} />
              <span>Figures to the paisa, unrounded</span></label>
          </ProSlot></div>}
          {(pro || !!f.start) && <div class="mt-6 max-w-[14rem]"><TextField id="fld-start" type="month" label={`${LABELS.disbursed} (optional)`} value={f.start} onCommit={(t) => put({ start: t })} hint="Names the months and the financial years; without it, Month 1, Year 1." /></div>}
          {(pro || f.prepay.length > 0) && <fieldset data-testid="lumps" class="pro-slot mt-6 min-w-0"><legend class={LABEL}>Lump sums during the loan (bullet payments)</legend>
            <p class={HINT}>Optional, with any repayment method: a lump sum paid with an instalment, then a shorter tenure or a smaller instalment.</p>
            {f.prepay.map((x, k) => <div key={k} data-testid="lump-row" class="mt-3 grid grid-cols-[9rem_minmax(0,12rem)_auto] gap-x-3">
              <TextField id={`fld-prepay-${k}-at`} label="With instalment" value={x.at} inputMode="numeric" onCommit={(t) => put({ prepay: f.prepay.map((y, j) => (j === k ? { ...y, at: t } : y)) })} />
              <TextField id={`fld-prepay-${k}-amount`} label="Amount" value={x.amount} inputMode="decimal" unit="₹" tidy={tidyAmount} said={sayOr(x.amount, `lump sum ${k + 1}`, '2,00,000 or 2 L')} onCommit={(t) => put({ prepay: f.prepay.map((y, j) => (j === k ? { ...y, amount: t } : y)) })} />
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
        {isCash && section('cash', ASKS.cash[0], ASKS.cash[1], <CashRows f={f} put={put} added={lists.added} gone={<Removed lists={lists} list="cash" />}
          remove={(k, name) => <RemoveOne name={name} tid={`cash-remove-${k}`} onClick={() => lists.drop('cash', k, name)} />} />)}
        {isCash && !finds && section('take', ASKS.take[0], ASKS.take[1], <TakeChoice f={f} put={put}
          rows={<Pairs id="run" rows={f.runs} set={(t) => put({ runs: t })} count="Instalments, period" amount="Principal in each" lists={lists} />} />)}
        {kind && section('own', OWN_ASKS[kind] ?? NAMES.own, KIND_WORDS[kind].hint, <>
          {kind === 'step' && <div class="mt-4 max-w-[12rem]"><TextField id="fld-step" label="Step each year" value={f.step} onCommit={(t) => put({ step: t })} inputMode="text" unit="%" hint="Like 10; −5 for a falling instalment." /></div>}
          {kind === 'balloon' && <div class="mt-4 max-w-[14rem]"><TextField id="fld-balloon" label="Balloon with the last instalment" value={f.balloon} onCommit={(t) => put({ balloon: t })} inputMode="decimal" unit="₹" tidy={tidyAmount} said={sayOr(f.balloon, 'the balloon', '5,00,000 or 5 L')} /></div>}
          {kind === 'staggered' && <div class="mt-4 max-w-[24rem]"><TextField id="fld-shares" label="Each year’s share of the loan" value={f.shares} onCommit={(t) => put({ shares: t })} unit="%" hint="In order, adding up to 100: like 10, 20, 30, 40." /></div>}
          {kind === 'tiered' && <Tiers f={f} put={put} a={a} onLoan={() => setLoanSheet(true)} lists={lists} />}
          {loanSheet && <Sheet title="The loan amount" testid="loan-sheet" onClose={() => setLoanSheet(false)}>
            <TextField id="sheet-amount" label={LABELS.loanAmount} value={f.amount} onCommit={(t) => put(amountTyped(f, t))} inputMode="decimal" unit="₹" tidy={tidyAmount} said={say(f.amount) ?? (f.amount.trim() && parseAmount(f.amount) === undefined ? amountFix(kind) : undefined)}
              hint="Leave it empty for the maximum loan their surplus repays." />
            <button type="button" class={`${BUTTON} mt-4`} onClick={() => setLoanSheet(false)}>Done</button>
          </Sheet>}
          {kind === 'negotiated' && <fieldset class="mt-4"><legend class="sr-only">The agreed principal</legend>
            <Pairs id="run" n={toShare} rows={f.runs} set={(t) => put({ runs: t })} count="Instalments, period" amount="Principal in each" last="The last period repays the rest, in equal parts." lists={lists} /></fieldset>}
        </>)}

        {/* The answer: the instalment once, in the heading; the loan's years drawn; then what it costs against an EMI. */}
        <section data-step="answer" hidden={!last} data-answered={last && good ? '' : undefined} aria-labelledby="step-answer-h" class="ans-page">
          <h2 id="step-answer-h" tabIndex={-1} class={STEP_HEAD}>{good ? <>{heroOf(good).label} <span data-testid="schedule-hero" class="num whitespace-nowrap">{heroOf(good).figure}</span></> : rest.length ? 'Still needed for the schedule' : 'needs' in a && a.cashMost ? 'Your cash cannot repay a loan this way yet' : 'Your schedule'}</h2>
          <p data-testid="schedule-spoken" aria-live="polite" class="sr-only">{last ? spoken(a) : ''}</p>
          {last && <div id="answer" class="max-w-[52rem] min-w-0 scroll-mt-24">
            {good ? <>
              <p data-testid="schedule-per" class="mt-1 text-base text-ink-muted text-pretty">{sentence(heroOf(good).per)}</p>
              {good.cashMost && <><MostWhy said={good.cashMost} /><MostRanks said={good.cashMost} put={setF} /></>}
              {good.cash && <CashAnswer said={good.cashMost ? { ...good.cash, fits: undefined } : good.cash} plan={good.plan} s={good.s} onWay={(w) => setF((x) => takeWay(x, good.plan, w))} />}
              {good.cashMost && <MostRest said={good.cashMost} f={f} plan={good.plan} put={setF} />}
              {good.notes.map((t) => <p key={t} class="mt-3 max-w-prose text-base text-ink">{t}</p>)}
              <Schedule sch={good.view} yearly />
              {!good.cash?.left && !good.cashMost && <Against a={good} />}
              <TierAnswer a={good} />
            </> : 'needs' in a ? <>
              {rest.length > 0 && <Needs needs={rest} plan={a.plan} onGo={(to) => box(to)()} />}
              {a.cashMost && <MostNone said={a.cashMost} f={f} plan={a.plan} put={setF} />}
              <Misfits ms={misfits} take={take} onGo={(to) => box(to)()} all={takeAll} />
            </> : <div data-testid="schedule-blocked" data-stop class="mt-4 rounded-card border border-line bg-field px-4 py-3 text-ink"><p>We work out every schedule twice. The two results did not match, so it is not shown ({a.blocked[0]}).</p><TellUs class="mt-1" /></div>}
          </div>}
        </section>
      </form>
      <DeskFoot pre="sched" desk={desk} next={order.find((id) => ALL.indexOf(id) > pos)} back={[...order].reverse().find((id) => ALL.indexOf(id) < pos)}>
        {last && good && <button type="button" data-testid="sched-report" data-flow-report="" class={BUTTON} onClick={() => desk.openReport()}>See the report</button>}
      </DeskFoot>
      </RequiredBox.Provider>
    </ModuleShell>
  </div></ExampleScope>;
}

/** Where the pad rests under the site's bar, in pixels. */
const PAD_TOP = 88;
const sentence = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
/** The answer as it is read out when it changes: its figure and its whole interest, or that facts are still needed. */
function spoken(a: ReturnType<typeof answerOf>): string {
  // UXR1 B10: the count of what is left is said once, in the rail; here only what waits.
  if ('needs' in a) return a.cashMost ? 'Your cash cannot repay a loan this way yet' : 'Still needed for the schedule';
  if (a.blocked.length) return 'We work out every schedule twice. The two results did not match, so it is not shown.';
  const most = a.most !== undefined && a.largest === undefined ? ` · the most the surplus repays ${shown(a.most, Boolean(a.plan.exact))}` : '';
  return `${heroOf(a).label}: ${heroOf(a).figure} ${heroOf(a).per}${most} · ${a.s.interest > 0 ? `total interest ₹${a.view.interest}${a.vsEmi ? vsShort(a) : ''}` : 'no interest'}`;
}

/** What is left, a chip each, each opening its box on its step. */
function Needs({ needs, plan, onGo }: { needs: Need[]; plan: Plan; onGo: (to: string) => void }) {
  return <div data-testid="schedule-needs" data-stop>
    <ul class="mt-3 flex flex-wrap gap-2">
      {needs.map((n) => { const [t, to] = needWords(n, plan); return <li key={n}>
        <button type="button" onClick={() => onGo(to)} class="inline-flex min-h-11 items-center rounded-full bg-ink/6 px-4 text-sm text-ink hover:bg-ink/12">{t}</button></li>; })}
    </ul>
  </div>;
}
