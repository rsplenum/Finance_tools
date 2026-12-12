/**
 * The repayment schedule (REPAY1, D-BIZ-32): any loan, any way of repaying it, month by month. The default path asks
 * eight facts (CLAUDE.md 17): the loan, the rate, the whole tenure with the holiday inside it, the holiday, whether its
 * interest is paid or added (asked only with a holiday), how often, how it is repaid and the month drawn (optional).
 * Each way of repaying asks its own one fact under it; lump sums (bullet payments) can be added to any of them (UX-21.3);
 * rate changes and the rest sit in More options.
 * Nothing shows before it is true: until the facts are in, a count and chips of what is left. Figures: the engine's
 * (engine/schedule.ts), each worked a second time (engine/schedule-check.ts) and withheld if the two disagree.
 */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Downloads } from '../Downloads';
import { ExampleLink, ExampleScope, useExample, type ExampleCase } from '../LoadExample';
import { isoDate } from '../download';
import { Stack as PreviewStack, previewStackDoc } from '../worked/Stack';
import { afterDraw, AnswerBar, BUTTON, Choice, FILLED, goTo, HINT, LABEL, LINK_BUTTON, SelectField, StartLine, TextField, useHeld, useKept, useStart } from '../fields';
import { Stack, Total, type ReviewChapter, type ReviewLine } from '../worked/Review';
import { InlineBool, InlineChoice, InlineText } from '../worked/InlineEdit';
import { ModuleShell } from '../worked/ModuleShell';
import type { SheetFindings, SheetKpi } from '../worked/LiveSheet';
import { PaperPart } from '../Paper';
import { GO } from '../worked/go';
import { FormHead, ProSlot, keepPlace, moreOf } from '../worked/Assumed';
import { ModeRow, ModeSwitch } from '../worked/ModeSwitch';
import { useProWay } from '../worked/ProFields';
import { Resume } from '../worked/Resume';
import { parseAmount } from '../../../engine/parse';
import { inr } from '../../../engine/util';
import { isSchedule, repaymentSchedule, MOST, KINDS, TIER_SETS, TIERS_MOST, tierTyped, type Kind, type Need, type Plan } from '../../../engine/schedule';
import { Sheet } from '../worked/Sheet';
import { amountTyped, answerOf, ASSUMED, blank, EVERY_OPTIONS, example, KIND_WORDS, shown, slideTier, monthsOf, needWords, PRESET_WORDS, presetFacts, surplusesIn, TIER_SET_WORDS, tierDrawingOf, type Answer, type Facts, type Pair, type Preset, type TierPair } from './model';
import { Asked } from '../worked/answer/parts';
import { TierBlocks } from '../worked/TierBlocks';
import { Outline } from '../worked/Outline';
import { fileName, scheduleDoc } from './document';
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
        ? <TextField id={`fld-${id}-${k}-amount`} label={amount} value={r.amount} onCommit={(t) => put(k, { amount: t })} inputMode="decimal" unit="₹" said={say(r.amount)} />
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
  every: 'Type each tier’s EMI; the last is worked out. A surplus, if typed, is only checked.',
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
    <input type="range" data-testid={`tier-${k}-slider`} class="h-11 min-w-0 flex-1 accent-marigold" min={step} max={max} step={step}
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
    if (x !== 'largest' && !f.amount.trim()) { setNote(`${PRESET_WORDS[x].label} needs the loan amount; left empty, the tiers are set for the largest loan.`); document.getElementById('fld-amount')?.focus(); return; }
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
          <TextField id={`fld-tier-${k}-surplus`} label={<>Surplus<span class="sr-only"> in tier {k + 1}</span></>} value={r.surplus ?? ''} onCommit={(t) => putRow(k, { surplus: t })} inputMode="decimal" unit="₹" said={say(r.surplus ?? '')} />
          {typed
            ? <TextField id={`fld-tier-${k}-amount`} label={<>EMI<span class="sr-only"> of tier {k + 1}</span></>} value={r.amount} onCommit={(t) => putRow(k, { amount: t })} inputMode="decimal" unit="₹"
              said={r.amount.trim() || !own ? say(r.amount) : w ? `Worked out: ${w.emi}` : 'Empty: worked out'} />
            : <div class="grid grid-rows-subgrid row-span-3 content-start gap-0"><p class={`${LABEL} self-end`}>EMI</p>
              <p data-testid={`tier-${k}-worked`} class="mt-1 flex min-h-11 items-center text-ink">{w ? <span class="num">{w.emi}</span> : <span class="text-ink-muted">Worked out</span>}</p>
              {w && <p class={HINT}>Worked out</p>}</div>}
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
/** "· ₹x less than an EMI" from the engine's difference, or nothing. */
const vsShort = (a: Answer) => { const e = a.s.interest - (a.vsEmi?.interest ?? a.s.interest); return Math.abs(e) < 0.5 ? ', the same as an EMI' : `, ${shown(Math.abs(e), Boolean(a.plan.exact))} ${e < 0 ? 'less' : 'more'} than an EMI`; };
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
    {a.largest !== undefined && <p data-testid="schedule-largest-why" class="mt-3 text-lg text-ink">The loan amount is left empty, so the tiers are set for the largest loan their surplus repays.</p>}
    {most !== undefined && a.largest === undefined && <div data-testid="schedule-most" class="mt-6">
      {rows([['This loan', loan, 'bg-ink'], ['The most the surplus repays', most, 'bg-marigold']])}</div>}
    {a.vsEmi && <div class="mt-6">
      <p data-testid="schedule-vs-emi" class="text-lg font-medium text-ink">{a.vsEmi.text}</p>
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
    <div class="mt-6"><TierBlocks d={tierDrawingOf(t)} heading={false} /></div>
    <div class="mt-4 overflow-x-auto"><table data-testid="tier-table" class="w-full text-sm num">
      <thead><tr class="border-b border-ink text-left text-ink-muted"><th class="py-2 pr-3 font-medium">Tier</th><th class="py-2 pr-3 font-medium">Instalments</th>
        <th class="py-2 pr-3 text-right font-medium">EMI</th>{anySurplus && <th class="py-2 pr-3 text-right font-medium">Surplus</th>}{anySurplus && <th class="py-2 text-right font-medium">Above it</th>}</tr></thead>
      <tbody>{t.rows.map((r) => <tr key={r.tier} class="border-b border-edge">
        <td class="py-2 pr-3 text-ink">{r.label}</td><td class="py-2 pr-3 text-ink-muted">{r.from} to {r.to}</td>
        <td class="py-2 pr-3 text-right text-ink"><span class="font-semibold">{r.emi}</span><span class="block text-xs text-ink-muted">{r.set ? 'set' : 'worked out'}</span></td>
        {anySurplus && <td class="py-2 pr-3 text-right text-ink">{r.surplus ?? ''}</td>}
        {anySurplus && <td class={`py-2 text-right ${r.over ? 'text-bad' : 'text-ink-muted'}`}>{r.over ?? '–'}</td>}
      </tr>)}</tbody>
    </table></div>
    {t.shortfall && <p data-testid="schedule-shortfall" class="mt-4 text-sm text-ink">{t.shortfall}</p>}
    <p class={`${HINT} mt-3`}>{t.rounding}</p>
  </Asked>;
}

/** The three heads, as FormHead names them. */
const HEADS = [{ id: 'loan', name: 'The loan' }, { id: 'repaid', name: 'Repaying' }, { id: 'along', name: 'Along the way' }] as const;
type HeadId = (typeof HEADS)[number]['id'];
/** What to type where a box holds what the schedule cannot take (REVIEW3); a need not here says its own words. */
const TYPED_FIX: Partial<Record<Need, string>> = {
  amount: 'Not understood. Type like 25 L or 1.2 Cr.', rate: `A rate up to ${MOST.ratePct}% a year: type 9.5 for 9.5%.`,
  tenure: `Up to ${MOST.tenureMonths} months: type the months, or like 7 years.`, holiday: 'The months before the first instalment: type 6, or 0 for none.',
};
/** The head a box sits under, by its id. */
const headOf = (id: string): HeadId => (/^fld-(prepay|rate-\d)|^fld-exact$/.test(id) ? 'along' : /^fld-(amount|rate|tenure|holiday|holidayInterest|every|start)$/.test(id) ? 'loan' : 'repaid');
/** Every answer given, read back as typed under its head (RAIL1); `box(id)` is the way to its box, `kindGo` to the way of repaying. */
function caseOf(f: Facts, needs: [string, string][], box: (id: string) => () => void, kindGo: () => void): Record<HeadId, ReviewLine[]> {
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
    loan: [...e('amount', 'Loan amount', rs(f.amount)), ...e('rate', 'Rate of interest', pc(f.rate)), ...e('tenure', 'Whole tenure', f.tenure.trim() && (months(f.tenure) ?? f.tenure.trim())),
      ...e('holiday', 'Holiday', f.holiday.trim() && (months(f.holiday) ?? f.holiday.trim())),
      ...e('holidayInterest', 'The holiday’s interest', f.holidayInterest && (f.holidayInterest === 'paid' ? 'Paid each month' : 'Added to the loan')),
      ...e('every', 'An instalment every', f.every && EVERY_OPTIONS.find((o) => o.value === f.every)?.label), ...e('start', 'Month drawn', f.start.trim())],
    repaid: [...(f.kind ? [{ key: 'kind', label: 'How it is repaid', text: KIND_WORDS[f.kind].label, go: kindGo, ...(limitOf('fld-kind') ? { limit: limitOf('fld-kind') } : {}) }] : []),
      ...(f.kind === 'step' ? e('step', 'Step each year', pc(f.step)) : []), ...(f.kind === 'balloon' ? e('balloon', 'Balloon', rs(f.balloon)) : []),
      ...(f.kind === 'staggered' ? e('shares', 'Each year’s share', f.shares.trim() && `${f.shares.trim()}%`) : []),
      ...(f.kind === 'tiered' ? pairs(f.tiers, 'Tier', 'tier') : []), ...(f.kind === 'negotiated' ? pairs(f.runs, 'Run', 'run') : []),
      ...e('interestMonthly', 'Interest', f.interestMonthly && 'Paid every month')],
    along: [...f.prepay.flatMap((x, k) => e(`prepay-${k}`, `Lump sum ${k + 1}`, [rs(x.amount), x.at.trim() && `with instalment ${x.at.trim()}`].filter(Boolean).join(' '), `fld-prepay-${k}-at`)),
      ...f.rates.flatMap((x, k) => e(`rate-${k}`, `Rate change ${k + 1}`, [pc(x.rate), x.at.trim() && `from instalment ${x.at.trim()}`].filter(Boolean).join(' '), `fld-rate-${k}-at`)),
      ...e('exact', 'Figures', f.exact && 'To the paisa')],
  };
}

const WAYS = [['simple', 'Simple'], ['pro', 'Professional']] as const;
const SCHED_CASE: ExampleCase = { id: 'repay-example', name: '₹25 L term loan', line: '₹25 L at 10.5% over 7 years with a 6-month holiday, EMI.', hints: {} };
/** What a kept draft was, in a line or two, for its Carry on card. */
const resumeLines = (f: Facts) => [
  [say(f.amount) && `A loan of ${say(f.amount)}`, f.rate.trim() && `at ${f.rate.replace(/%/g, '').trim()}%`, months(f.tenure) && `over ${months(f.tenure)}`].filter(Boolean).join(' ') || undefined,
  f.kind ? KIND_WORDS[f.kind].label : undefined,
];

export function RepaySchedule() {
  const [own, setOwn] = useState<Facts>(blank);
  // Kept answers wait on their card, Carry on or Start fresh (MODE2, smooth-flow 1).
  const held = useHeld(), kept = held.value<Facts>('schedule');
  useKept('schedule', own, setOwn, blank(), undefined, held);
  const c = useStart('schedule', own, setOwn, blank);
  const [step, setStep] = useState<string>('loan');
  const ex = useExample<Facts, string>(own, setOwn, {
    make: example,
    snap: () => step,
    restore: (st) => setStep(st),
    enter: () => setStep('answer'),
    blank: (x) => JSON.stringify(x) === JSON.stringify(blank()),
    home: () => setStep('loan'),
  });
  const f = ex.s, setF = ex.set;
  const put = (p: Partial<Facts>) => setF((x) => ({ ...x, ...p }));
  const a = useMemo(() => answerOf(f), [f]);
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
  // One form, two views (MODE2, ledger UX-24): Simple asks what no one can assume; Professional shows every box, the
  // assumed ones filled and tagged. The view is never written into the answers, and turning it never moves the reader.
  const [pro, setPro] = useProWay('schedule'), root = useRef<HTMLDivElement>(null);
  const toWay = (on: boolean) => keepPlace(root.current, () => setPro(on));
  const turn = () => toWay(!pro);
  const holiday = monthsOf(f.holiday) ?? 0, kind = f.kind || undefined;
  // Once a way is chosen it stands alone, the others one tap away (POL7, UX-32 §6: eight cards took 1,100 px above the answer).
  const [choosing, setChoosing] = useState(false);
  const principalKind = kind && ['equal-principal', 'staggered', 'bullet', 'negotiated'].includes(kind);
  const monthly = principalKind && Number(f.every || ASSUMED.every.value) > 1;
  const typed = (x: string) => (x.trim() ? 'yours' : 'assumed') as 'yours' | 'assumed';
  const more = {
    loan: moreOf([typed(f.holiday), typed(f.every), f.start.trim() ? 'yours' : 'optional']),
    repaid: moreOf([monthly ? (f.interestMonthly ? 'yours' : 'assumed') : undefined]),
    along: moreOf([f.prepay.length ? 'yours' : 'optional', f.rates.length ? 'yours' : 'optional', f.exact ? 'yours' : 'assumed']),
  };
  const every = EVERY_OPTIONS.find((o) => o.value === String(ASSUMED.every.value))?.label ?? ASSUMED.every.shown;
  const SCHED_STOPS = [...HEADS.map((h) => ({ id: h.id as string, name: h.name })), { id: 'answer', name: 'The schedule' }];
  const ok = !('needs' in a) && !a.blocked.length;
  useEffect(() => {
    if (ok && step === 'loan') setStep('answer');
  }, []);
  const at = Math.max(0, SCHED_STOPS.findIndex((x) => x.id === step));
  const goStep = (id: string) => {
    setStep(id);
    afterDraw(() => {
      const el = document.querySelector<HTMLElement>(`[data-step="${id}"]`);
      if (el) el.scrollIntoView({ block: 'start', behavior: 'instant' });
      el?.querySelector<HTMLElement>('h2, [tabindex="-1"]')?.focus({ preventScroll: true });
    });
  };
  const goHead = (i: number) => {
    const t = SCHED_STOPS[i];
    if (t) goStep(t.id);
  };
  const box = (id: string) => () => {
    setStep(headOf(id));
    const now = document.getElementById(id);
    if (!now) setPro(true);
    afterDraw(() => goTo(id)(new Event('go')), now ? 1 : 2);
  };
  const said = 'needs' in a ? a.needs.map((n) => needWords(n, a.plan)).map(([w, to], k) => [TYPED_FIX[(a as { needs: Need[] }).needs[k]] ?? w, to] as [string, string]) : [];
  const needs = said.map(([, to]) => headOf(to));
  const schedInline = (key: string): ((done: () => void) => preact.ComponentChildren) | undefined => {
    if (key === 'amount') return (done) => <InlineText label="Loan amount" unit="₹" inputMode="decimal" value={f.amount} onCommit={(t) => put(amountTyped(f, t))} done={done} />;
    if (key === 'rate') return (done) => <InlineText label="Rate of interest (% a year)" unit="%" inputMode="decimal" value={f.rate} onCommit={(rate) => put({ rate })} done={done} />;
    if (key === 'tenure') return (done) => <InlineText label="Whole tenure" value={f.tenure} hint="In months, or like 7 years" onCommit={(tenure) => put({ tenure })} done={done} />;
    if (key === 'holiday') return (done) => <InlineText label="Holiday before first instalment" unit="months" inputMode="numeric" value={f.holiday} onCommit={(holiday) => put({ holiday })} done={done} />;
    if (key === 'holidayInterest') return (done) => <InlineChoice label="The holiday’s interest" value={f.holidayInterest || undefined} options={[{ value: 'paid', label: 'Paid each month' }, { value: 'added', label: 'Added to the loan' }]} onPick={(v) => put({ holidayInterest: v as Facts['holidayInterest'] })} done={done} />;
    if (key === 'every') return (done) => <InlineChoice label="An instalment every" value={f.every || String(ASSUMED.every.value)} options={EVERY_OPTIONS} onPick={(v) => put({ every: v as Facts['every'] })} done={done} />;
    if (key === 'start') return (done) => <InlineText label="Month drawn (YYYY-MM)" value={f.start} onCommit={(start) => put({ start })} done={done} />;
    if (key === 'kind') return (done) => <InlineChoice label="How it is repaid" value={f.kind || undefined} options={KINDS.map((k) => ({ value: k, label: KIND_WORDS[k].label }))} onPick={(v) => put({ kind: v as Facts['kind'] })} done={done} />;
    if (key === 'step') return (done) => <InlineText label="Step each year" unit="%" inputMode="decimal" value={f.step} onCommit={(step) => put({ step })} done={done} />;
    if (key === 'balloon') return (done) => <InlineText label="Balloon" unit="₹" inputMode="decimal" value={f.balloon} onCommit={(balloon) => put({ balloon })} done={done} />;
    if (key === 'shares') return (done) => <InlineText label="Each year’s share (%)" value={f.shares} onCommit={(shares) => put({ shares })} done={done} />;
    if (key === 'interestMonthly') return (done) => <InlineBool label="Interest paid every month" checked={f.interestMonthly} onChange={(interestMonthly) => put({ interestMonthly })} done={done} />;
    if (key === 'exact') return (done) => <InlineBool label="Figures to the paisa" checked={f.exact} onChange={(exact) => put({ exact })} done={done} />;
    return undefined;
  };
  const entries = caseOf(f, said, box, () => { setStep('repaid'); if (kind && !choosing) setChoosing(true); afterDraw(() => goTo('fld-kind')(new Event('go')), 2); });

  const chapters: ReviewChapter[] = [...HEADS.map((h) => { const left = needs.filter((x) => x === h.id).length;
    const lines = entries[h.id].map((l) => { const inl = schedInline(l.key); return inl ? { ...l, inline: inl } : l; });
    return { id: h.id, name: h.name, left, lines, done: !left && entries[h.id].length > 0,
      ...(h.id === 'repaid' && ok ? { sums: <Total label={a.hero.label} value={a.hero.figure} note={a.hero.per} testid="sched-review-emi" /> } : {}) }; }),
    { id: 'answer', name: 'The schedule', left: 0, done: ok, lines: [], stop: true, key: ok ? `${a.view.count} instalments` : undefined,
      sums: ok && <Stack title={a.view.level} testid="sched-review-loan" parts={[{ label: 'Loan repaid', n: a.view.n.loan, text: `₹${a.view.loan}` }, { label: 'Interest', n: a.view.n.interest, text: `₹${a.view.interest}` }]} /> }];

  const schedKpis: SheetKpi[] = [
    { id: 'loan', label: 'Loan', value: say(f.amount) },
    { id: 'rate', label: 'Rate', value: f.rate.trim() ? `${f.rate.replace(/%/g, '').trim()}%` : undefined },
    { id: 'tenure', label: 'Tenure', value: f.tenure.trim() ? (monthsOf(f.tenure) !== undefined ? termWords(monthsOf(f.tenure)!) : undefined) : undefined },
    { id: 'every', label: 'Frequency', value: EVERY_OPTIONS.find((o) => o.value === (f.every || String(ASSUMED.every.value)))?.label.replace(/^Every /, '') },
  ];
  const schedDoc = useMemo(() => (step === 'answer' && ok ? scheduleDoc(a, isoDate(new Date())) : undefined), [step, ok, a]);
  const schedFindings: SheetFindings | undefined = step === 'answer' && ok ? {
    verdict: {
      ok: true,
      headline: `${a.hero.label}: ${a.hero.figure}`,
      summary: a.hero.per,
    },
    kpis: [
      { id: 'inst', label: a.hero.label, value: a.hero.figure, tone: 'good' },
      { id: 'interest', label: 'Total interest', value: `₹${a.view.interest}` },
      { id: 'paid', label: 'Total paid', value: `₹${a.view.paid ?? ""}` },
      { id: 'count', label: 'Instalments', value: String(a.view.count) },
    ],
    glance: schedDoc ? <PaperPart doc={schedDoc} part="Schedule" testid="sched-glance" /> : undefined,
  } : undefined;

  const visibleOrder = pro ? ['loan', 'repaid', 'along', 'answer'] : ['loan', 'repaid', 'answer'];
  const vAt = Math.max(0, visibleOrder.indexOf(step));
  const prevId = visibleOrder[vAt - 1];
  const nextId = visibleOrder[vAt + 1];

  return <ExampleScope c={SCHED_CASE} on={ex.on}><div ref={root} data-mode={pro ? 'pro' : 'simple'} data-step-now={step}>
    <ModuleShell
      wide={step === 'answer'}
      steps={SCHED_STOPS.map((st, idx) => ({ ...st, done: !!chapters[idx]?.done }))}
      at={at}
      onGo={goHead}
      barLabel="Steps of the repayment schedule"
      barTid={(id) => `sched-bar-${id}`}
      sheet={{
        chapters,
        title: say(f.amount) && `A loan of ${say(f.amount)}`,
        untitled: 'The loan, not given yet',
        subtitle: kind ? `${KIND_WORDS[kind].label}${f.rate.trim() ? ` · ${f.rate.replace(/%/g, '').trim()}%` : ''}` : undefined,
        label: 'Parts of the schedule',
        tid: (id) => `sched-head-${id}`,
        counted: true,
        left: needs.length,
        leftTid: 'sched-left',
        sheet: 'Your schedule so far',
        endWord: 'Your schedule',
        all: step === 'answer',
        kpis: schedKpis,
        findings: schedFindings,
      }}
      head={<>
    <ModeRow actions={<>{(ex.on || (!held.on && !c.typed && !c.undoable)) && <ExampleLink c={SCHED_CASE} onLoad={ex.load} onClear={ex.clear} row />}{!ex.on && <StartLine c={c} bare />}</>}><ModeSwitch ways={WAYS} at={pro ? 'pro' : 'simple'} extraCount={(() => { const m = step === 'loan' ? more.loan : step === 'repaid' ? more.repaid : step === 'along' ? more.along : undefined; return m ? m.assumed + m.yours + m.optional : 0; })()} onPick={(m) => toWay(m === 'pro')} /></ModeRow>
    <h1 class="sr-only">Repayment schedule</h1>
    <Resume held={held} lines={kept && resumeLines(kept)} done={kept && !('needs' in answerOf(kept))} />
      </>}
    >
      <form onSubmit={(e) => e.preventDefault()} class="min-w-0 max-lg:mt-4">
        <div data-step="loan" hidden={step !== 'loan'}>
        <FormHead id="loan" title="The loan" more={more.loan} pro={pro} onTurn={turn}>
        {/* The loan's three on one row where they fit, each box as wide as its figure (SCHED3, EL-17 point 8); on a phone the
            amount alone, the rate and the tenure side by side under it. */}
        <div data-testid="loan-row" class="mt-4 @container"><div class={`grid grid-cols-[7rem_minmax(0,10rem)] gap-x-3 gap-y-6 @[30rem]:grid-cols-[12rem_7rem_minmax(0,10rem)]`}>
          <TextField id="fld-amount" class="col-span-2 w-[12rem] max-w-full @[30rem]:col-span-1" label={kind === 'tiered' ? 'Loan amount (optional)' : 'Loan amount'} value={f.amount} onCommit={(t) => put(amountTyped(f, t))} inputMode="decimal" unit="₹" said={say(f.amount)}
            hint={kind === 'tiered' ? 'Leave it empty for the largest loan the tiers’ surplus repays.' : 'Like 25 L or 1.2 Cr.'} />
          <TextField id="fld-rate" label="Rate a year" value={f.rate} onCommit={(t) => put({ rate: t })} inputMode="decimal" unit="%" />
          <TextField id="fld-tenure" label={pro ? 'Tenure, with the holiday' : 'Whole tenure'} value={f.tenure} onCommit={(t) => put({ tenure: t })} said={other(f.tenure)} hint="Months, or like 7 years." />
        </div></div>
        {pro && <div class="mt-6"><TextField id="fld-holiday" pro byDefault={String(ASSUMED.holiday.value)} keepBlank label="Holiday before the first instalment" value={f.holiday} onCommit={(t) => put({ holiday: t })}
          said={f.holiday.trim() ? months(f.holiday) : undefined} hint={ASSUMED.holiday.reason} inputMode="numeric" unit="months" /></div>}
        {/* A holiday raises its own question, in both views: its interest paid as it falls or added to the loan. */}
        {holiday > 0 && <Choice name="fld-holidayInterest" legend="The holiday’s interest" value={f.holidayInterest || undefined} onChange={(v) => put({ holidayInterest: v })}
          options={[{ value: 'paid', label: 'Paid each month' }, { value: 'added', label: 'Added to the loan' }]} />}
        {pro && <div class="mt-6"><ProSlot id="fld-every" mine={!!f.every} reason={ASSUMED.every.reason} onBack={() => put({ every: '' })}>
          <SelectField id="fld-every" label="An instalment every" value={f.every || String(ASSUMED.every.value)} options={EVERY_OPTIONS} onChange={(v) => put({ every: v as Facts['every'] })} />
        </ProSlot></div>}
        {pro && <div class="mt-6"><TextField id="fld-start" type="month" label="Month the loan is drawn (optional)" value={f.start} onCommit={(t) => put({ start: t })} hint="Names the months and the financial years; without it, Month 1, Year 1." /></div>}
        </FormHead>
        </div>
        <div data-step="repaid" hidden={step !== 'repaid'}>
        <FormHead id="repaid" title="Repaying" more={more.repaid} pro={pro} onTurn={turn}>
        {!kind || choosing ? <Choice name="fld-kind" legend="How it is repaid" value={kind} onChange={(v) => { put({ kind: v }); setChoosing(false); }} columns
          options={KINDS.map((k) => ({ value: k, label: KIND_WORDS[k].label, hint: KIND_WORDS[k].hint, aside: <KindShape kind={k} /> }))} />
          : <fieldset id="fld-kind" data-testid="kind-chosen" class="mt-6 min-w-0"><legend class={LABEL}>How it is repaid</legend>
            <div class="mt-2 flex flex-wrap items-start justify-between gap-3 rounded-card border border-line bg-field px-4 py-3">
              <span class="min-w-0 max-w-sm"><span class="flex items-center gap-3"><span class="text-ink">{KIND_WORDS[kind].label}</span><KindShape kind={kind} /></span>
                <span class="mt-0.5 block text-sm text-ink-muted">{KIND_WORDS[kind].hint}</span></span>
              <button type="button" data-testid="kind-change" class={LINK_BUTTON} onClick={() => setChoosing(true)}>Change how it is repaid</button>
            </div></fieldset>}
        {kind === 'step' && <div class="mt-6"><TextField id="fld-step" label="Step each year" value={f.step} onCommit={(t) => put({ step: t })} inputMode="text" unit="%" hint="Like 10; −5 for a falling instalment." /></div>}
        {kind === 'balloon' && <div class="mt-6"><TextField id="fld-balloon" label="Balloon with the last instalment" value={f.balloon} onCommit={(t) => put({ balloon: t })} inputMode="decimal" unit="₹" said={say(f.balloon)} /></div>}
        {kind === 'staggered' && <div class="mt-6"><TextField id="fld-shares" label="Each year’s share of the loan" value={f.shares} onCommit={(t) => put({ shares: t })} unit="%" hint="In order, adding up to 100: like 10, 20, 30, 40." /></div>}
        {kind === 'tiered' && <Tiers f={f} put={put} a={a} onLoan={() => setLoanSheet(true)} lists={lists} />}
        {loanSheet && <Sheet title="The loan amount" testid="loan-sheet" onClose={() => setLoanSheet(false)}>
          <TextField id="sheet-amount" label="Loan amount" value={f.amount} onCommit={(t) => put(amountTyped(f, t))} inputMode="decimal" unit="₹" said={say(f.amount)}
            hint="Leave it empty for the largest loan their surplus repays." />
          <button type="button" class={`${BUTTON} mt-4`} onClick={() => setLoanSheet(false)}>Done</button>
        </Sheet>}
        {kind === 'negotiated' && <fieldset class="mt-6"><legend class={LABEL}>The agreed principal</legend>
          <Pairs id="run" rows={f.runs} set={(t) => put({ runs: t })} count="Instalments in run" amount="Principal each" last="The last run repays the rest, equally." lists={lists} /></fieldset>}
        {pro && monthly && <div class="mt-6"><ProSlot id="fld-interestMonthly" mine={f.interestMonthly} reason={`The interest with each instalment, every ${every.slice(6).toLowerCase() || 'period'}.`} onBack={() => put({ interestMonthly: false })}>
          <label class="flex items-start gap-3"><input id="fld-interestMonthly" type="checkbox" class="mt-1 size-5" checked={f.interestMonthly} onChange={(e) => put({ interestMonthly: e.currentTarget.checked })} />
            <span>Interest paid every month, the principal every {EVERY_OPTIONS.find((o) => o.value === (f.every || String(ASSUMED.every.value)))?.label.slice(6).toLowerCase()}</span></label>
        </ProSlot></div>}
        </FormHead>
        </div>
        <div data-step="along" hidden={step !== 'along'}>
        <FormHead id="along" title="Along the way" more={more.along} pro={pro} onTurn={turn}>
        {/* Simple asks none of these (CLAUDE.md 17), but the step is never empty: one way in, the boxes shown in place. */}
        {!pro && <div data-testid="along-simple" class="mt-4">
          <p class="text-base text-ink">Lump sums paid along the way, and changes in the rate. None, unless you add one.</p>
          <button type="button" data-testid="along-open" class={`${BUTTON} mt-4`} onClick={() => toWay(true)}>Add a lump sum or a rate change</button>
        </div>}
        {pro && <>
        <fieldset data-testid="lumps" class="pro-slot mt-4 min-w-0"><legend class={LABEL}>Lump sums along the way (bullet payments)</legend>
          <p class={HINT}>Optional, with any way of repaying: a lump paid with an instalment, then a shorter loan or a smaller instalment.</p>
          {f.prepay.map((x, k) => <div key={k} data-testid="lump-row" class="mt-3 grid grid-cols-[9rem_minmax(0,12rem)_auto] gap-x-3">
            <TextField id={`fld-prepay-${k}-at`} label="With instalment" value={x.at} inputMode="numeric" onCommit={(t) => put({ prepay: f.prepay.map((y, j) => (j === k ? { ...y, at: t } : y)) })} />
            <TextField id={`fld-prepay-${k}-amount`} label="Amount" value={x.amount} inputMode="decimal" unit="₹" said={say(x.amount)} onCommit={(t) => put({ prepay: f.prepay.map((y, j) => (j === k ? { ...y, amount: t } : y)) })} />
            <RemoveOne name={`lump sum ${k + 1}`} tid={`prepay-remove-${k}`} onClick={() => lists.drop('prepay', k, `lump sum ${k + 1}`)} />
            <div class="col-span-2 mt-3"><SelectField id={`fld-prepay-${k}-then`} label="Then" value={x.then} onChange={(v) => put({ prepay: f.prepay.map((y, j) => (j === k ? { ...y, then: v as 'sooner' | 'smaller' } : y)) })}
              options={[{ value: 'sooner', label: 'Keep the instalment, finish sooner' }, { value: 'smaller', label: 'Keep the end, a smaller instalment' }]} /></div>
          </div>)}
          <Removed lists={lists} list="prepay" />
          <button type="button" class={`${BUTTON} mt-3`} onClick={() => { lists.added(); put({ prepay: [...f.prepay, { at: '', amount: '', then: 'sooner' }] }); }}>Add a lump sum</button>
        </fieldset>
        <fieldset class="pro-slot mt-6"><legend class={LABEL}>Rate changes</legend>
          <p class={HINT}>Optional: without one, the rate stays as typed to the end.</p>
          {f.rates.map((x, k) => <div key={k} data-testid="rate-row" class="mt-3 grid grid-cols-[9rem_7rem_auto] gap-x-3">
            <TextField id={`fld-rate-${k}-at`} label="From instalment" value={x.at} inputMode="numeric" onCommit={(t) => put({ rates: f.rates.map((y, j) => (j === k ? { ...y, at: t } : y)) })} />
            <TextField id={`fld-rate-${k}-rate`} label="New rate" value={x.rate} inputMode="decimal" unit="%" onCommit={(t) => put({ rates: f.rates.map((y, j) => (j === k ? { ...y, rate: t } : y)) })} />
            <RemoveOne name={`rate change ${k + 1}`} tid={`rate-remove-${k}`} onClick={() => lists.drop('rates', k, `rate change ${k + 1}`)} />
          </div>)}
          <Removed lists={lists} list="rates" />
          <button type="button" class={`${BUTTON} mt-3`} onClick={() => { lists.added(); put({ rates: [...f.rates, { at: '', rate: '' }] }); }}>Add a rate change</button>
        </fieldset>
        <div class="mt-6"><ProSlot id="fld-exact" mine={f.exact} reason="As a lender rounds: interest to the rupee, the instalment up to the next rupee." onBack={() => put({ exact: false })}>
          <label class="flex items-start gap-3"><input id="fld-exact" type="checkbox" class="mt-1 size-5" checked={f.exact} onChange={(e) => put({ exact: e.currentTarget.checked })} />
            <span>Figures to the paisa, unrounded</span></label>
        </ProSlot></div>
        </>}
        </FormHead>
        </div>
        {step !== 'answer' && (
          <div class="no-print mt-10 flex flex-wrap items-center gap-2 max-w-[40rem]">
            {prevId && <button type="button" data-testid="sched-back" class={BUTTON} onClick={() => goStep(prevId)}>{GO.back}</button>}
            {nextId && <button type="button" data-testid="sched-next" class={`ml-auto ${FILLED.replace('sm:min-h-0', '')}`} onClick={() => goStep(nextId)}>{nextId === 'answer' ? 'Your schedule' : GO.next}</button>}
          </div>
        )}
        {/* RC-8: the answer in a line under the questions on a phone, and the one place it is read out as it changes. */}
        <AnswerBar desk to="answer" testid="schedule-bar" text={barText(a)} />
      </form>

      {/* Under the questions (REVIEW3): while facts are missing, what is left and the outline of the schedule; then the schedule. */}
      <div data-step="answer" hidden={step !== 'answer'}>
      <section id="answer" aria-labelledby="answer-h" class="mt-6 min-w-0 scroll-mt-24">
        {/* RC-10: the schedule's own h3s sit under this, never straight under the page title. */}
        <h2 id="answer-h" class="sr-only">The answer</h2>
        {'needs' in a ? <Needs needs={a.needs} plan={a.plan} /> : a.blocked.length ? (
          <p data-testid="schedule-blocked" class="rounded-card border border-line bg-field px-4 py-3 text-ink">The schedule is withheld: worked a second way, it did not agree ({a.blocked[0]}). Please tell us the figures you typed.</p>
        ) : <>
          <Asked id="schedule-hero" testid="schedule-hero" first fig="word" q={a.hero.label} word={a.hero.figure} a={a.hero.per} />
          <Against a={a} />
          {a.notes.map((t) => <p key={t} class="mt-3 text-base text-ink">{t}</p>)}
          <TierAnswer a={a} />
          <div id="download" class="mt-10">
            <PreviewStack
              doc={previewStackDoc(scheduleDoc(a, isoDate(new Date())), {
                kicker: 'Repayment schedule',
                title: 'Repayment schedule',
                sub: a.view.level,
                facts: [
                  ['Instalments', String(a.view.count)],
                  ['Loan repaid', `₹${a.view.loan}`],
                  ['Interest', `₹${a.view.interest}`],
                ],
              })}
              pages={[]}
              only={3}
              tid="sched-stack"
            >
              <Downloads pre="schedule" cards doc={(today) => scheduleDoc(a, today)} name={(k) => fileName(a, k)} />
            </PreviewStack>
          </div>
          <p class={`${HINT} mt-6`}>Worked as most lenders do, said in full on the paper.</p>
        </>}
      </section>
      <div class="no-print mt-10 flex flex-wrap items-center gap-2">
        <button type="button" data-testid="sched-back" class={BUTTON} onClick={() => goStep(visibleOrder[visibleOrder.length - 2] ?? 'repaid')}>{GO.back}</button>
      </div>
      </div>
    </ModuleShell>
  </div></ExampleScope>;
}

/** The bar's line: the answer's figure and its whole interest, or the facts still needed. */
function barText(a: ReturnType<typeof answerOf>): string {
  if ('needs' in a) return `${a.needs.length === 1 ? '1 fact left' : `${a.needs.length} facts left`} for the schedule`;
  if (a.blocked.length) return 'The schedule is withheld: worked a second way, it did not agree.';
  const most = a.most !== undefined && a.largest === undefined ? ` · the most the surplus repays ${shown(a.most, Boolean(a.plan.exact))}` : '';
  return `${a.hero.label}: ${a.hero.figure} ${a.hero.per}${most} · interest in all ₹${a.view.interest}${a.vsEmi ? vsShort(a) : ''}`;
}

function Needs({ needs, plan }: { needs: Need[]; plan: Plan }) {
  return <div data-testid="schedule-needs">
    <h2 class="text-sm font-medium text-ink-muted">{needs.length === 1 ? '1 fact left' : `${needs.length} facts left`} for the schedule</h2>
    <ul class="mt-3 flex flex-wrap gap-2">
      {needs.map((n) => { const [t, to] = needWords(n, plan); return <li key={n}>
        <a href={`#${to}`} class="inline-flex min-h-11 items-center rounded-full bg-ink/6 px-4 text-sm text-ink hover:bg-ink/12">{t}</a></li>; })}
    </ul>
    <Outline shape="years" says="A bar a year: what is left of the loan, what is repaid and the interest, with every instalment a tap away." />
  </div>;
}
