/**
 * The boxes of a step of the eligibility walk (ELIG13 to ELIG20; Rahul, EL-17 to EL-23, D-UX-435, D-UX-440). Every box is a
 * row, what is asked on the left and its box on the right, never a grid of boxes to read across (EL-23). An income shows what
 * it counts, its two ticks, its figures; a year's figures sit under their year; the income tax is asked once a year for the
 * applicant, after the incomes (D-POL-63). A money box says its period, and the other period beside it.
 *
 * A box whose blank stands for a stated rule (`assumes`: the tenure, the take-home, a rent's taxes…) is the two ways'
 * one difference (D-UX-435): Professional shows it in its slot, marked Assumed with the rule, or Yours with Put it back;
 * Simple says the rule in one line with Change, which opens the same slot in place. Nothing here works out a figure
 * (rule 12): the boxes write the engine's input, the figures shown are the engine's. The one-page sheet these boxes were
 * first drawn on (ELIG17) is gone: both ways walk the steps (ELIG20, D-UX-440).
 */
import { Fragment } from 'preact';
import { useState } from 'preact/hooks';
import { EXIT, incomeRule, otherPeriod, ticksFor, yearsAsked, type CountedLine, type EligInput, type Eligibility, type IncomeKind, type IncomeLine, type Question, type Step } from '../../../engine/eligibility';
import { fyLabel, lastFyEnd } from '../../../engine/eligibility-facts';
import { rs } from '../../../engine/util';
import { afterDraw, dateMask, keypad, ONE_LEFT_SPANS, PRO_TAG, RadioCard } from '../fields';
import { ProSlot } from '../worked/Assumed';
import { boxText, key, readAnswer, removeBullet, removeLine, removeLoan, type Def } from './ask';
import { senseAt } from '../sense';
import { picked } from './Streams';
import { lineWhy } from './words';

export const retires = (k: IncomeKind) => incomeRule(k).exit === 'retire' || k === 'oldPension';
const BOX = 'h-11 w-full min-w-0 rounded-control border border-edge bg-field px-3 text-base text-ink outline-none placeholder:text-ink-muted/70 focus:border-focus focus:ring-2 focus:ring-focus lg:h-10';
const SEG = (on: boolean) => `min-h-11 flex-1 whitespace-nowrap rounded-control border px-3 text-base lg:min-h-10 ${on ? 'border-ink bg-ink font-medium text-canvas' : 'border-edge bg-field text-ink hover:bg-ink/6'}`;
export const QUIET_LINK = 'inline-flex min-h-11 items-center justify-center rounded-full bg-ink/6 px-4 text-sm font-medium text-ink hover:bg-ink/12 disabled:opacity-50';
export const ADD = 'inline-flex min-h-11 items-center gap-1.5 rounded-control border border-dashed border-edge px-4 text-base font-medium text-ink hover:bg-ink/6 lg:min-h-10';
const cellId = (k: string) => `cell-${k.replace(/[^a-z0-9]+/gi, '-')}`;
export const secId = (st: { id: Step['id']; who?: number }) => `sec-${st.id}${st.who ?? ''}`;
export interface Sec { id: string; title: string; steps: Step[] }
/** The questions whose blank stands for a stated rule, said with the box (D-UX-435): the engine asks each as optional and
 * takes its rule when left blank (`engine/data/eligibility.json`, each rule dated). The others left blank count less or
 * leave a way out; they are asked in both ways. */
const ASSUMES: ReadonlySet<Question['id']> = new Set<Question['id']>(['years', 'takeHome', 'leaseShare', 'pensionTaxPct', 'loanEnds', 'profitYear', 'letRent', 'retirePct', 'taxes', 'upkeep', 'taxIn', 'repay']);
export const assumes = (q: Question) => !!q.optional && ASSUMES.has(q.id);
/** The rule a blank takes, in the words the box says it, less the lead-in the Assumed tag already says. */
export const ruleOf = (d: Def) => {
  const r = (d.blank ?? d.skip ?? '').replace(/^(Left blank(:|, taken as)|We assume)\s*/, '');
  return r.charAt(0).toUpperCase() + r.slice(1);
};
/** A box's words on the sheet where the head above it has said the rest. */
const SAY: Partial<Record<Question['id'], string>> = { does: 'Occupation', anyRunning: 'Any running now', gross: 'Before deductions', taxes: 'Municipal taxes', upkeep: 'Maintenance', taxIn: 'Income tax in the deductions' };

export interface SheetProps {
  steps: Step[]; input: EligInput; e?: Eligibility; many: number; today: string;
  def: (q: Question) => Def;
  /** One box's answer; undefined clears it. */
  put: (q: Question, v: unknown) => void;
  /** A change to the lists: an applicant, an income, a loan or a lump sum added, removed or ticked. */
  edit: (fn: (I: EligInput) => void) => void;
  /** MEND1c: what a box read before a plan of the check was used (its key to the text), for the rail's "Changed at the check". */
  was?: Record<string, string>;
  /** In the steps (ELIG18): a pick of more than three is tiles to tap, folded to its answer once picked, never a dropdown. */
  tiles?: boolean;
  /** In the steps: the key of the question the step's own head asks, so its box does not say it again. */
  said?: string;
  /** Professional (D-UX-435): every assumption shown in its slot. */
  pro?: boolean;
  /** Simple: the assumptions the reader opened with Change, by key; and how one is opened. */
  opened?: ReadonlySet<string>; onOpen?: (k: string) => void;
}
/** What a box needs to draw its assumption: the way, whether it was opened, and how. */
export const slotOf = (p: SheetProps, q: Question) => ({ pro: p.pro, open: p.opened?.has(key(q)), onOpen: p.onOpen && (() => p.onOpen!(key(q))) });
interface Slot { pro?: boolean; open?: boolean; onOpen?: () => void }

export const lower = (s: string) => (/^[A-Z][a-z]/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);
export const need = (q: Question) => !q.optional && !q.answered;
const STAR = <span class="text-warn" aria-hidden="true"> *</span>;
/** A row of the sheet: what is asked on the left, its box on the right, on a phone and a desktop alike. */
const ROW = 'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3';
export const ROWS = 'divide-y divide-line';

/** The years a profit, a yearly income and the returns are given for: the latest first, then the two before it. */
export function yearNames(input: EligInput, today: string): string[] {
  const books = input.profitYear ?? lastFyEnd(today);
  return books === undefined ? ['Latest year', 'The year before', 'Two years before'] : [0, 1, 2].map((n) => `FY ${fyLabel(books - n)}`);
}
type YearRow = 'profit' | 'depreciation' | 'amount' | 'paid' | 'tax' | 'total';
const ROW_NAME: Record<YearRow, string> = { profit: 'Net profit before tax', depreciation: 'Depreciation', amount: 'Amount received', paid: 'Interest paid', tax: 'Income tax', total: 'Total income in the ITR' };
/** A year's figures sit under their year (Rahul, EL-23): one row a figure, one column a year, never a year's name on each box. */
const YEAR: Partial<Record<Question['id'], [YearRow, number]>> = {
  profit: ['profit', 0], priorProfit: ['profit', 1], prior2Profit: ['profit', 2],
  depreciation: ['depreciation', 0], priorDepreciation: ['depreciation', 1], prior2Depreciation: ['depreciation', 2],
  priorAmount: ['amount', 1], prior2Amount: ['amount', 2], interestPaid: ['paid', 0],
  itrTax: ['tax', 0], itrTaxPrior: ['tax', 1], itrTaxPrior2: ['tax', 2],
  itrTotal: ['total', 0], itrTotalPrior: ['total', 1], itrTotalPrior2: ['total', 2],
};
export const yearAt = (q: Question, kind?: IncomeKind): [YearRow, number] | undefined => (q.id === 'amount' ? (kind && yearsAsked(kind) ? ['amount', 0] : undefined) : YEAR[q.id]);

/** What is typed in a box is kept as soon as it reads; a slip is said on leaving it. */
function useBox(q: Question, d: Def, today: string, put: SheetProps['put']) {
  const [t, setT] = useState<string>();
  const [bad, setBad] = useState<string>();
  const v = d.get(), value = t ?? boxText(d, v);
  // EDGE2 (UX-49.2): an impossible or absurd figure said as it is typed, with the likely slip (`site/src/sense.ts`).
  const live = d.type === 'money' || d.type === 'num' ? senseAt(cellId(key(q)), value) : undefined;
  const said = bad ?? (live?.level === 'wrong' ? live.text : undefined);
  return {
    v, bad: said, // The box's own limit ("At most 30 years. If you meant 99 months…") on a figure the sense also finds absurd is that sense, said once.
    sense: live && (bad ? 'wrong' as const : live.level), check: !said && live?.level === 'check' ? live.text : undefined, value,
    onInput: (ev: Event) => {
      const el = ev.target as HTMLInputElement, raw = el.value;
      // A date or a month takes its dashes as the digits come (EL-10 point 1, EL-28 point 5; held by tests/date-mask.test.ts).
      const s = d.type === 'date' || d.type === 'month' ? dateMask(raw, t ?? boxText(d, v), d.type) : raw;
      if (s !== raw) el.value = s;
      setT(s); setBad(undefined);
      if (!s.trim()) return put(q, undefined);
      const r = readAnswer(d, s, today);
      // A figure past its most is never kept as the last one that read (300 typed leaves no 30 behind), and says so now.
      if (!r.problem) put(q, r.v); else if (r.now) { put(q, undefined); setBad(r.problem); }
    },
    onBlur: () => { if (t === undefined) return; const r = t.trim() ? readAnswer(d, t, today) : {}; if (r.problem) setBad(r.problem); else setT(undefined); },
  };
}

/** One box as a row: a figure, a date, a few words or a pick. */
export function Cell(props: { q: Question; d: Def; today: string; put: SheetProps['put']; under?: string; tiles?: boolean; /** The head above has asked it: its words stay for a screen reader only. */ quiet?: boolean; slot?: Slot }) {
  const { q, d, put, slot } = props, k = key(q);
  if (!assumes(q)) return <Box {...props} />;
  const words = wordsOf(q, d, props.under), mine = q.answered;
  // Simple (D-UX-435): the rule taken, said in one line where the box would be; Change opens the box here, in its slot.
  if (!slot?.pro && !mine && !slot?.open) return <div data-cell={k} data-box="assumed" data-optional class={`py-2.5 ${ROW}`}>
    <p class="min-w-0"><span class="block text-base text-ink text-pretty">{words}</span>
      <span data-testid="cell-assumed" class="block text-sm text-ink-muted text-pretty"><span class="pro-tag">{PRO_TAG.assumed}</span> {ruleOf(d)}</span></p>
    <button type="button" data-testid="cell-change" class={QUIET_LINK} aria-label={`Change: ${words}`}
      onClick={() => { slot?.onOpen?.(); afterDraw(() => document.querySelector<HTMLElement>(`[data-cell="${CSS.escape(k)}"] input, [data-cell="${CSS.escape(k)}"] select, [data-cell="${CSS.escape(k)}"] [type="radio"]`)?.focus()); }}>Change</button>
  </div>;
  // Professional, an opened one, or one the reader typed: the box in its slot, Assumed with the rule or Yours with Put it back.
  return <ProSlot id={`slot-${cellId(k)}`} tight mine={mine} reason={mine ? undefined : ruleOf(d)} onBack={() => put(q, undefined)}><Box {...props} slotted /></ProSlot>;
}

/** A box's words: under an income's own head it does not say the income again ("Dividend, FY 2025-26" is "FY 2025-26"). */
function wordsOf(q: Question, d: Def, under?: string) {
  const cut = under && d.short.startsWith(under) ? d.short.slice(under.length).replace(/^[,:]\s*/, '') : '';
  return SAY[q.id] ?? (cut ? cut.charAt(0).toUpperCase() + cut.slice(1) : d.short);
}

function Box({ q, d, today, put, under, tiles, quiet, slotted }: { q: Question; d: Def; today: string; put: SheetProps['put']; under?: string; tiles?: boolean; quiet?: boolean; /** In its slot, which says the rule: the box does not say it again. */ slotted?: boolean }) {
  const k = key(q), id = cellId(k), b = useBox(q, d, today, put), v = b.v;
  const words = wordsOf(q, d, under);
  const name = <span id={`${id}-l`} class={quiet ? 'sr-only' : 'block text-base text-ink text-pretty'} title={d.label}>{words}{need(q) && STAR}</span>;
  if (d.type === 'choice') {
    // In the steps (`tiles`) every choice is the one pattern of every tool, radio cards (UXR1 D19); the sheet keeps its
    // short segments and its list, sized for a line.
    const os = d.options ?? [], side = !tiles && !quiet && os.length <= 2 && os.every((o) => o.label.length <= 5), segs = !tiles && os.length <= 3 && os.reduce((n, o) => n + o.label.length, 0) <= 30;
    const said = v === undefined && q.optional && d.skip && !slotted ? `Left blank: ${lower(d.skip)}` : '';
    return <div data-cell={k} data-box="choice" data-optional={q.optional || undefined} class="py-2.5">
      <div class={side ? ROW : ''}>
        <div class="min-w-0">{name}{said && <span data-testid="cell-said" class="block text-sm text-ink-muted">{said}</span>}</div>
        {tiles ? null : segs ? <div role="group" aria-labelledby={`${id}-l`} class={`flex gap-1.5 ${side ? '' : 'mt-1.5'}`}>{os.map((o) => <button key={String(o.v)} type="button" data-v={String(o.v)} aria-pressed={v === o.v} title={o.hint} class={`${SEG(v === o.v)} ${side ? 'min-w-16' : '!px-2'}`}
          onClick={() => put(q, v === o.v && q.optional ? undefined : o.v)}>{o.label}</button>)}</div>
          : <select id={id} aria-labelledby={`${id}-l`} class={`mt-1.5 ${BOX}`} value={boxText(d, v)} onChange={(ev) => { const s = (ev.target as HTMLSelectElement).value; put(q, s ? readAnswer(d, s, today).v : undefined); }}>
            <option value="">Pick</option>{os.map((o) => <option key={String(o.v)} value={String(o.v)}>{o.label}</option>)}</select>}
      </div>
      {tiles && <fieldset aria-labelledby={`${id}-l`} class={`${quiet ? '' : 'mt-2'} min-w-0 @container`}><div class={`grid gap-2 ${ONE_LEFT_SPANS}`}>{os.map((o, i) =>
        <RadioCard key={String(o.v)} id={`${id}-${i}`} name={id} v={String(o.v)} checked={v === o.v} label={o.label} hint={o.hint}
          onPick={() => put(q, o.v)} onClear={q.optional ? () => put(q, undefined) : undefined} />)}</div></fieldset>}
    </div>;
  }
  const money = d.type === 'money', num = money || d.type === 'num', per = d.per ?? d.unit;
  const other = money && typeof v === 'number' && v > 0 && (d.per === 'a month' || d.per === 'a year')
    ? `${rs(Math.round(otherPeriod(v, d.per === 'a month' ? 'month' : 'year')))} ${d.per === 'a month' ? 'a year' : 'a month'}` : undefined;
  const short = d.hint && d.hint.length < 14 ? d.hint : undefined;
  const hint = v === undefined && d.hint && !short && d.hint.length <= 44 ? d.hint : undefined;
  // A hint too long for the label's column goes under the box, never dropped (EL-28: the running loan's end and the lump
  // sum's month went unsaid from ELIG18 on).
  const long = v === undefined && d.hint && d.hint.length > 44 ? d.hint : undefined;
  return <div data-cell={k} data-box={d.type} data-per={d.per} data-optional={q.optional || undefined} class="py-2.5">
    <div class={ROW}>
      <label for={id} class="min-w-0">{name}
        {per && <span class="block text-sm text-ink-muted"><span data-testid="cell-per">{per}</span>{other ? `, ${other}` : ''}</span>}
        {hint && <span class="block text-sm text-ink-muted text-pretty">{hint}</span>}
      </label>
      <div class={`relative ${d.type === 'text' ? 'w-44 sm:w-64' : d.type === 'num' ? 'w-24' : 'w-40'}`}>
        {money && <span aria-hidden="true" class="pointer-events-none absolute inset-y-0 left-3 flex items-center text-ink-muted">₹</span>}
        <input id={id} type="text" autoComplete="off" inputMode={d.type === 'text' ? undefined : keypad(undefined, num ? 'decimal' : 'numeric')}
          class={`${BOX} ${num ? 'text-right num' : ''} ${money ? 'pl-7 font-medium' : ''} ${b.bad ? 'border-bad' : ''}`}
          placeholder={d.type === 'date' ? 'dd-mm-yyyy' : d.type === 'month' ? 'mm-yyyy' : short ?? (q.optional ? (d.skip && d.skip.length < 16 ? d.skip : 'optional') : '')}
          aria-required={!q.optional || undefined} aria-invalid={b.bad ? true : undefined} value={b.value} onInput={b.onInput} onBlur={b.onBlur} />
      </div>
    </div>
    {b.bad && <p data-testid="cell-said" data-sense={b.sense} role="alert" class="mt-1 text-right text-sm font-medium text-bad">{b.bad}</p>}
    {b.check && <p data-testid="cell-check" data-sense="check" aria-live="polite" class="mt-1 text-right text-sm text-warn text-pretty">{b.check}</p>}
    {!b.bad && long && <p data-testid="cell-hint" class="mt-1 text-sm text-ink-muted text-pretty">{long}</p>}
    {!b.bad && d.said && <p data-testid="cell-note" class="mt-1 text-sm text-ink-muted text-pretty">{d.said}</p>}
    {!b.bad && v === undefined && d.blank && !slotted && <p data-testid="cell-blank" class="mt-1 text-sm text-ink-muted text-pretty">{d.blank}</p>}
  </div>;
}

/** One year's figure, under its year: the box alone, its question read out by a screen reader. */
function YearCell({ q, d, today, put }: { q: Question; d: Def; today: string; put: SheetProps['put'] }) {
  const k = key(q), b = useBox(q, d, today, put);
  return <div data-cell={k} data-box={d.type} data-per={d.per} data-optional={q.optional || undefined} class="min-w-0">
    <span data-testid="cell-per" class="sr-only">{d.per}</span>
    <input id={cellId(k)} type="text" autoComplete="off" inputMode={keypad(undefined, 'decimal')} aria-label={d.label} class={`${BOX} !px-2 text-right font-medium num ${b.bad ? 'border-bad' : ''}`}
      placeholder={q.optional ? 'optional' : ''} aria-required={!q.optional || undefined} aria-invalid={b.bad ? true : undefined} value={b.value} onInput={b.onInput} onBlur={b.onBlur} />
    {b.bad && <p data-testid="cell-said" data-sense={b.sense} role="alert" class="mt-0.5 text-xs font-medium text-bad">{b.bad}</p>}
    {b.check && <p data-testid="cell-check" data-sense="check" aria-live="polite" class="mt-0.5 text-xs text-warn text-pretty">{b.check}</p>}
  </div>;
}

const YEARS = 'grid grid-cols-3 items-center gap-x-2 gap-y-1.5 sm:grid-cols-[minmax(0,1fr)_repeat(3,8.5rem)] sm:gap-x-3 sm:gap-y-2.5';
const LEAD = 'col-span-3 pt-2 text-base text-ink text-pretty sm:col-span-1 sm:pt-0';
/** The figures of up to three years as a small table: a column a year, said once in its head; a row a figure. A year the
 * engine does not ask for yet keeps its place as an empty slot, so nothing moves when it opens. Under the years, the pick
 * of which to count, each with the engine's own figure. */
export function Years({ p, names, qs, kind }: { p: SheetProps; names: string[]; qs: Question[]; kind?: IncomeKind }) {
  const rows: { row: YearRow; cells: (Question | undefined)[] }[] = [];
  for (const q of qs) {
    const at = yearAt(q, kind);
    if (!at) continue;
    let r = rows.find((x) => x.row === at[0]);
    if (!r) rows.push(r = { row: at[0], cells: [undefined, undefined, undefined] });
    r.cells[at[1]] = q;
  }
  if (!rows.length) return null;
  const pick = qs.find((q) => q.id === 'basis'), pd = pick && p.def(pick), pk = pick && key(pick), pv = pd?.get();
  return <div data-testid="sheet-years" class={`pt-2 pb-3 ${YEARS}`}>
    <p class="col-span-3 text-sm text-ink-muted sm:col-span-1">For the whole year, in ₹</p>
    {names.map((n) => <p key={n} class="pr-2 text-right text-sm font-medium text-ink">{n}</p>)}
    {rows.map(({ row, cells }) => {
      const hint = p.def(cells.find(Boolean)!).hint;
      return <Fragment key={row}>
        <p class={LEAD}>{ROW_NAME[row]}{cells.some((q) => q && need(q)) && STAR}{hint && hint.length <= 34 && <span class="text-sm text-ink-muted"> ({lower(hint)})</span>}</p>
        {cells.map((q, j) => (q ? <YearCell key={key(q)} q={q} d={p.def(q)} today={p.today} put={p.put} /> : <div key={j} aria-hidden="true" class="h-11 rounded-control border border-dashed border-line lg:h-10" />))}
      </Fragment>;
    })}
    {pick && pd && <>
      <p id={`${cellId(pk!)}-l`} class={LEAD}>Count for the loan{need(pick) && STAR}<span class="text-sm text-ink-muted"> ({pd.options?.every((o) => o.fig) ? pd.per : 'its figures show once the income tax is in, below'})</span></p>
      <div data-cell={pk} data-box="choice" role="group" aria-labelledby={`${cellId(pk!)}-l`} class="col-span-3 grid grid-cols-3 gap-x-2 sm:gap-x-3">
        {['latest', 'avg2', 'avg3'].map((val) => {
          const o = pd.options?.find((x) => x.v === val), on = pv === val;
          return o ? <button key={val} type="button" data-v={val} aria-pressed={on} class={`flex min-h-14 flex-col items-end justify-between rounded-control border px-2 py-1.5 text-right ${on ? 'border-ink bg-ink text-canvas' : 'border-edge bg-field text-ink hover:bg-ink/6'}`} onClick={() => p.put(pick, val)}>
            <span class="block text-sm leading-tight">{o.label}</span>{o.fig && <span class="block font-medium num">{o.fig}</span>}</button> : <div key={val} aria-hidden="true" />;
        })}
      </div>
    </>}
  </div>;
}

/** A plain number row outside the engine's questions: the retirement age, the age an income counts up to. */
function Age({ label, note, value, placeholder, testid, need: needed, onSet }: { label: string; note?: string; value?: number; placeholder?: string; testid: string; need?: boolean; onSet: (v: number | undefined) => void }) {
  const [t, setT] = useState<string>();
  return <div class="py-2.5"><label class={ROW}>
    <span class="min-w-0"><span class="block text-base text-ink">{label}{needed && STAR}</span>{note && <span data-testid={`${testid}-note`} class={`block text-sm text-pretty ${needed ? 'text-warn' : 'text-ink-muted'}`}>{note}</span>}</span>
    <input type="text" inputMode={keypad(undefined, 'numeric')} autoComplete="off" data-testid={testid} placeholder={placeholder} aria-required={needed || undefined} class={`${BOX} !w-24 text-right num`} value={t ?? (value !== undefined ? String(value) : '')}
      onInput={(ev) => { const s = (ev.target as HTMLInputElement).value; setT(s); const n = Number(s.trim()); if (!s.trim()) onSet(undefined); else if (Number.isInteger(n) && n > 0 && n < 120) onSet(n); }}
      onBlur={() => setT(undefined)} /></label></div>;
}

/** One income of an applicant: what it counts, its two ticks, then its figures as rows; a year's figures under their
 * year. What few change (the age it counts up to, its name on the paper) waits under one closed line. */
export function Income({ p, w, k, l, qs, line, names, bare }: { p: SheetProps; w: number; k: number; l: IncomeLine; qs: Question[]; line?: CountedLine; names: string[]; /** In the steps, the step's own head names the income. */ bare?: boolean }) {
  const r = incomeRule(l.kind), ticks = ticksFor(l.kind), a = p.input.applicants[w - 1];
  const at = (I: EligInput) => I.applicants[w - 1].incomes[k];
  const [more, setMore] = useState(Boolean(l.exitAge || l.source));
  // The engine asks an income's facts once it knows when the income stops: a salary's, at the retirement age.
  const needAge = retires(l.kind) && !(a.retireAge && a.retireAge > 0);
  const first = qs.findIndex((q) => yearAt(q, l.kind)), plain = (q: Question) => !yearAt(q, l.kind) && q.id !== 'basis';
  const above = (first < 0 ? qs : qs.slice(0, first)).filter(plain), below = first < 0 ? [] : qs.slice(first).filter(plain);
  const cell = (q: Question) => <Cell key={key(q)} q={q} d={p.def(q)} today={p.today} put={p.put} under={r.label} tiles={p.tiles} slot={slotOf(p, q)} />;
  return <li data-testid="sheet-income" data-kind={l.kind} class={bare ? 'pb-1' : 'border-t border-edge pt-4 pb-1'}>
    <div class="flex flex-wrap items-baseline justify-between gap-x-4">
      {!bare && <h3 class="text-sub font-semibold text-ink">{r.label}</h3>}
      <p data-testid="sheet-counted" class="text-sm text-ink-muted">{l.kind === 'cash' ? 'Never counts' : line?.out === 'unticked' || line?.out === 'notHome' || line?.out === 'not3' ? 'Does not count' : !line || line.out ? 'Not counted yet' : <>Counts <b class={`text-base num ${line && line.counted > 0 ? 'text-ink' : 'text-ink-muted'}`}>{rs(Math.round(line?.counted ?? 0))}</b> a month{line?.exitAge ? `, to age ${line.exitAge}` : ''}</>}</p>
    </div>
    {ticks && <div class="mt-1 grid sm:flex sm:flex-wrap sm:gap-x-6">{(['verifiable', 'continuous'] as const).map((f) => <label key={f} class="flex min-h-11 items-center gap-2.5 text-base text-ink lg:min-h-10">
      <input type="checkbox" data-testid={`sheet-${f}`} class="size-5 shrink-0 accent-ink" checked={Boolean(l[f])} onChange={(ev) => { const on = (ev.target as HTMLInputElement).checked; p.edit((I) => { at(I)[f] = on; }); }} />
      {f === 'verifiable' ? 'Documents prove it' : 'It came in each of the last 3 years'}</label>)}</div>}
    {line?.out && line.out !== 'cash' && !needAge && <p data-testid="sheet-out" class="mt-1 text-sm text-warn text-pretty">{lineWhy(line, undefined, 'page')}</p>}
    {(retires(l.kind) || above.length > 0) && <div class={ROWS}>
      {retires(l.kind) && <Age label="Retirement age" testid="sheet-retire" need={needAge} note={needAge ? 'Needed first: the pay counts up to it' : undefined} value={a.retireAge}
        onSet={(v) => p.edit((I) => { if (v === undefined) delete I.applicants[w - 1].retireAge; else I.applicants[w - 1].retireAge = v; })} />}
      {above.map(cell)}
    </div>}
    <Years p={p} names={names} qs={qs} kind={l.kind} />
    {below.length > 0 && <div class={`border-t border-line ${ROWS}`}>{below.map(cell)}</div>}
    <div class="flex items-center justify-between gap-4">
      {l.kind === 'cash' ? <span /> : <button type="button" data-testid="sheet-more" aria-expanded={more} class={QUIET_LINK} onClick={() => setMore(!more)}>{more ? 'Less about this income' : 'More about this income'}</button>}
      <button type="button" data-testid="sheet-remove-income" class={QUIET_LINK} aria-label={`Remove ${r.label}`} onClick={() => p.edit((I) => { removeLine(I, [], w, k); })}>Remove</button>
    </div>
    {more && l.kind !== 'cash' && <div class={`mb-2 border-t border-line ${ROWS}`}>
      {!retires(l.kind) && <Age label="Counts up to age" testid="sheet-age" value={l.exitAge} placeholder={String(EXIT.self.age)} note={`${EXIT.self.age} unless you say`} onSet={(v) => p.edit((I) => { if (v === undefined) delete at(I).exitAge; else at(I).exitAge = v; })} />}
      <div class="py-2.5"><label class={ROW}><span class="min-w-0"><span class="block text-base text-ink">Its name on the statement</span><span class="block text-sm text-ink-muted">Such as the employer or the firm</span></span>
        <input type="text" autoComplete="off" data-testid="sheet-source" maxLength={40} placeholder="optional" class={`${BOX} !w-44 sm:!w-64`} value={l.source ?? ''}
          onInput={(ev) => { const s = (ev.target as HTMLInputElement).value; p.edit((I) => { if (s) at(I).source = s; else delete at(I).source; }); }} /></label></div>
    </div>}
  </li>;
}

/** A step's boxes, a row each; those of one running loan or one lump sum sit together under its name, with its Remove. */
export function Boxes({ p, qs }: { p: SheetProps; qs: Question[] }) {
  const groups: { id?: string; n?: number; qs: Question[] }[] = [];
  for (const q of qs) {
    const id = q.bullet !== undefined ? 'bullet' : q.loan !== undefined ? 'loan' : undefined, n = q.bullet ?? q.loan, last = groups[groups.length - 1];
    if (last && last.id === id && last.n === n) last.qs.push(q); else groups.push({ id, n, qs: [q] });
  }
  const cell = (q: Question) => <Cell key={key(q)} q={q} d={p.def(q)} today={p.today} put={p.put} tiles={p.tiles} quiet={p.said === key(q)} slot={slotOf(p, q)} />;
  return <>{groups.map((g, j) => (g.id === undefined
    ? <div key={j} class={`mt-1 ${ROWS}`}>{g.qs.map(cell)}</div>
    : <div key={`${g.id}${g.n}`} data-testid={`sheet-${g.id}`} class="mt-3 border-t border-edge pt-3">
      <div class="flex items-baseline justify-between gap-3"><h3 class="text-sub font-semibold text-ink">{g.id === 'loan' ? `Loan ${g.n! + 1}` : `Lump sum ${g.n! + 1}`}</h3>
        <button type="button" data-testid={`sheet-remove-${g.id}`} class={QUIET_LINK} aria-label={`Remove ${g.id === 'loan' ? 'loan' : 'lump sum'} ${g.n! + 1}`}
          onClick={() => p.edit((I) => { if (g.id === 'loan') removeLoan(I, [], g.n!); else removeBullet(I, [], g.n!); })}>Remove</button></div>
      <div class={ROWS}>{g.qs.map(cell)}</div>
    </div>))}</>;
}

/** What is still needed in a section: its boxes asked and not yet answered. */
export interface Placed { before: Question[]; rows: { l: IncomeLine; k: number; qs: Question[] }[]; after: Question[]; listed: boolean }
/** Where a section's questions are drawn: its plain boxes, the boxes on each income's row, and the applicant's tax under
 * the incomes. Every question the engine asks lands in exactly one place (tests/eligibility-steps.test.ts); the list of
 * incomes itself is the engine's "which incomes" question. The pension loan asks no list: its pension is a plain box. */
export function placed(sec: Sec, input: EligInput): Placed {
  const st = sec.steps[0], qs = sec.steps.flatMap((x) => x.questions), at = st.id === 'applicant' ? qs.findIndex((q) => q.id === 'streams') : -1;
  if (at < 0) return { before: qs, rows: [], after: [], listed: false };
  const a = input.applicants[st.who! - 1] ?? { incomes: [] };
  const rows = a.incomes.map((l, k) => ({ l, k })).filter(({ l }) => picked(l)).map(({ l, k }) => ({ l, k, qs: qs.filter((q) => q.line === k && q.id !== 'streams') }));
  return { before: qs.slice(0, at), rows, after: qs.slice(at + 1).filter((q) => q.line === undefined), listed: true };
}

export const leftIn = (s: { steps: Step[] }) => s.steps.reduce((n, st) => n + st.questions.filter((q) => !q.answered && !q.optional).length, 0);
