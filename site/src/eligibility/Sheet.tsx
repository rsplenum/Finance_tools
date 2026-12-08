/**
 * The eligibility as one sheet (ELIG13; Rahul, EL-17 to EL-21): every box the engine asks for stays on the page, a
 * section a step, so nothing needs a Back. An applicant's incomes are rows: the income, what it costs to earn, its tax,
 * and what it counts a month. Add and Remove sit on every list at any time. A money box says its period, and the other
 * period under it. Nothing here works out a figure (rule 12): the boxes write the engine's input, the figures shown are
 * the engine's (`CountedLine.counted`, `otherPeriod`).
 */
import { useState } from 'preact/hooks';
import { EXIT, STREAMS, incomeRule, otherPeriod, ticksFor, type CountedLine, type EligInput, type Eligibility, type IncomeKind, type IncomeLine, type Question, type Step } from '../../../engine/eligibility';
import { rs } from '../../../engine/util';
import { keypad } from '../fields';
import { boxText, key, readAnswer, removeBullet, removeLine, removeLoan, stepName, type Def } from './ask';
import { picked } from './Streams';
import { lineWhy } from './words';

const retires = (k: IncomeKind) => incomeRule(k).exit === 'retire' || k === 'oldPension';
const BOX = 'h-11 w-full min-w-0 rounded-control border border-edge bg-field px-3 text-base text-ink outline-none placeholder:text-ink-muted/70 focus:border-focus focus:ring-2 focus:ring-focus lg:h-10';
const SEG = (on: boolean) => `min-h-11 flex-1 whitespace-nowrap rounded-control border px-3 text-base lg:min-h-10 ${on ? 'border-ink bg-ink font-medium text-canvas' : 'border-edge bg-field text-ink hover:bg-ink/6'}`;
const QUIET_LINK = 'min-h-11 text-sm text-link underline underline-offset-4 lg:min-h-10';
const ADD = 'inline-flex min-h-11 items-center gap-1.5 rounded-control border border-dashed border-edge px-4 text-base font-medium text-ink hover:bg-ink/6 lg:min-h-10';
const cellId = (k: string) => `cell-${k.replace(/[^a-z0-9]+/gi, '-')}`;
/** The sheet's sections: the engine's steps in its order, those of a box or two taken together under one head (the loan
 * with what it is for and who repays; the property with the new loan), so a head is never one box saying its own name. */
const HEAD: Partial<Record<Step['id'], 'loan' | 'home'>> = { loan: 'loan', purpose: 'loan', lease: 'loan', price: 'loan', who: 'loan', letting: 'home', property: 'home', newLoan: 'home' };
export const secId = (st: { id: Step['id']; who?: number }) => `sec-${HEAD[st.id] ?? st.id}${st.who ?? ''}`;
export interface Sec { id: string; title: string; steps: Step[] }
export function sections(steps: Step[], many: number): Sec[] {
  const out: Sec[] = [];
  for (const st of steps) {
    const id = secId(st), last = out[out.length - 1];
    if (last?.id === id) last.steps.push(st); else out.push({ id, title: stepName(st, many), steps: [st] });
  }
  for (const s of out) {
    if (s.id === 'sec-loan') s.title = 'The loan';
    if (s.id === 'sec-home') s.title = s.steps.some((st) => st.id === 'property') ? 'The property and the new loan' : 'The new loan';
  }
  return out;
}
/** A box's words on the sheet where the head above it has said the rest. */
const SAY: Partial<Record<Question['id'], string>> = { anyRunning: 'Any running now', gross: 'Before deductions', taxes: 'Municipal taxes', upkeep: 'Maintenance', taxIn: 'Tax in the deductions' };

export interface SheetProps {
  steps: Step[]; input: EligInput; e?: Eligibility; many: number; today: string;
  def: (q: Question) => Def;
  /** One box's answer; undefined clears it. */
  put: (q: Question, v: unknown) => void;
  /** A change to the lists: an applicant, an income, a loan or a lump sum added, removed or ticked. */
  edit: (fn: (I: EligInput) => void) => void;
}

/** One box: a figure, a date, a few words or a pick. What is typed is kept as soon as it reads; a slip is said on leaving. */
function Cell({ q, d, today, put, under }: { q: Question; d: Def; today: string; put: SheetProps['put']; under?: string }) {
  const k = key(q), id = cellId(k), v = d.get();
  // Under an income's own head the box does not say the income again: "Dividend, FY 2025-26" is "FY 2025-26" there.
  const cut = under && d.short.startsWith(under) ? d.short.slice(under.length).replace(/^[,:]\s*/, '') : '';
  const words = SAY[q.id] ?? (cut ? cut.charAt(0).toUpperCase() + cut.slice(1) : d.short);
  const [t, setT] = useState<string>();
  const [bad, setBad] = useState<string>();
  const per = d.per ?? d.unit;
  const head = <span class="flex items-baseline justify-between gap-2 text-sm">
    <span id={`${id}-l`} class="text-ink" title={d.label}>{words}{!q.optional && !q.answered && <span class="text-warn" aria-hidden="true"> *</span>}</span>
    {per && <span data-testid="cell-per" class="whitespace-nowrap text-ink-muted">{per}</span>}</span>;
  if (d.type === 'choice') {
    const os = d.options ?? [], few = os.length <= 3 && os.reduce((n, o) => n + o.label.length, 0) <= 34;
    return <div data-cell={k} data-box="choice" data-optional={q.optional || undefined} class={`min-w-0 ${few && os.length < 3 && os.every((o) => o.label.length < 5) && words.length < 19 ? '' : 'col-span-2'}`}>
      {head}
      {few ? <div role="group" aria-labelledby={`${id}-l`} class="mt-1 flex gap-1.5">{os.map((o) => <button key={String(o.v)} type="button" data-v={String(o.v)} aria-pressed={v === o.v} title={o.hint} class={SEG(v === o.v)}
        onClick={() => put(q, v === o.v && q.optional ? undefined : o.v)}>{o.label}</button>)}</div>
        : <select id={id} aria-labelledby={`${id}-l`} class={`mt-1 ${BOX}`} value={boxText(d, v)} onChange={(ev) => { const s = (ev.target as HTMLSelectElement).value; put(q, s ? readAnswer(d, s, today).v : undefined); }}>
          <option value="">Pick</option>{os.map((o) => <option key={String(o.v)} value={String(o.v)}>{o.label}</option>)}</select>}
      <p data-testid="cell-said" class="mt-0.5 min-h-5 text-xs text-ink-muted">{v === undefined && q.optional && d.skip ? `Left blank: ${d.skip.charAt(0).toLowerCase()}${d.skip.slice(1)}` : ''}</p>
    </div>;
  }
  const num = d.type === 'money' || d.type === 'num';
  const other = d.type === 'money' && typeof v === 'number' && v > 0 && (d.per === 'a month' || d.per === 'a year')
    ? `${rs(Math.round(otherPeriod(v, d.per === 'a month' ? 'month' : 'year')))} ${d.per === 'a month' ? 'a year' : 'a month'}` : undefined;
  return <div data-cell={k} data-box={d.type} data-per={d.per} data-optional={q.optional || undefined} class="min-w-0">
    <label for={id}>{head}</label>
    <div class="relative mt-1">
      {d.type === 'money' && <span aria-hidden="true" class="pointer-events-none absolute inset-y-0 left-3 flex items-center text-ink-muted">₹</span>}
      <input id={id} type="text" autoComplete="off" inputMode={d.type === 'text' ? undefined : keypad(undefined, d.type === 'money' || d.type === 'num' ? 'decimal' : 'numeric')}
        class={`${BOX} ${num ? 'text-right tabular-nums' : ''} ${d.type === 'money' ? 'pl-7 font-medium' : ''} ${bad ? 'border-bad' : ''}`}
        placeholder={d.type === 'date' ? 'dd-mm-yyyy' : d.type === 'month' ? 'mm-yyyy' : d.hint && d.hint.length < 22 ? d.hint : q.optional ? d.skip ?? '' : ''}
        aria-invalid={bad ? true : undefined} aria-describedby={`${id}-s`} value={t ?? boxText(d, v)}
        onInput={(ev) => {
          const s = (ev.target as HTMLInputElement).value; setT(s); setBad(undefined);
          if (!s.trim()) return put(q, undefined);
          const r = readAnswer(d, s, today);
          if (!r.problem) put(q, r.v);
        }}
        onBlur={() => { if (t === undefined) return; const r = t.trim() ? readAnswer(d, t, today) : {}; if (r.problem) setBad(r.problem); else setT(undefined); }} />
    </div>
    <p id={`${id}-s`} data-testid="cell-said" aria-live="polite" class={`mt-0.5 min-h-5 text-xs ${bad ? 'font-medium text-bad' : 'text-ink-muted'}`}>{bad ?? other ?? ''}</p>
  </div>;
}

/** A plain number box outside the engine's questions: the retirement age, the age an income lasts to. */
function Age({ label, value, placeholder, testid, need, onSet }: { label: string; value?: number; placeholder?: string; testid: string; need?: boolean; onSet: (v: number | undefined) => void }) {
  const [t, setT] = useState<string>();
  return <label class="inline-flex min-h-11 items-center gap-2 whitespace-nowrap text-sm text-ink lg:min-h-10"><span>{label}{need && <span class="text-warn" aria-hidden="true"> *</span>}</span>
    <input type="text" inputMode={keypad(undefined, 'numeric')} autoComplete="off" data-testid={testid} placeholder={placeholder} aria-required={need || undefined} class={`${BOX} !w-16 text-right tabular-nums`} value={t ?? (value !== undefined ? String(value) : '')}
      onInput={(ev) => { const s = (ev.target as HTMLInputElement).value; setT(s); const n = Number(s.trim()); if (!s.trim()) onSet(undefined); else if (Number.isInteger(n) && n > 0 && n < 120) onSet(n); }}
      onBlur={() => setT(undefined)} /></label>;
}

const GRID = 'grid grid-cols-2 items-end gap-x-3 gap-y-1 sm:grid-cols-3 xl:grid-cols-4';

/** One income of an applicant: its ticks, the age it lasts to, its boxes, and what it counts a month. */
function Income({ p, w, k, l, qs, line }: { p: SheetProps; w: number; k: number; l: IncomeLine; qs: Question[]; line?: CountedLine }) {
  const r = incomeRule(l.kind), ticks = ticksFor(l.kind), a = p.input.applicants[w - 1];
  const at = (I: EligInput) => I.applicants[w - 1].incomes[k];
  // The engine asks an income's facts once it knows when the income stops: a salary's, at the retirement age.
  const needAge = retires(l.kind) && !(a.retireAge && a.retireAge > 0);
  return <li data-testid="sheet-income" data-kind={l.kind} class="rounded-card border border-edge px-3 py-3 sm:px-4">
    <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <h3 class="text-base font-semibold text-ink">{r.label}</h3>
      <p data-testid="sheet-counted" class="text-sm text-ink-muted">{l.kind === 'cash' ? 'Never counts' : <>Counts <b class={`text-base tabular-nums ${line && line.counted > 0 ? 'text-ink' : 'text-ink-muted'}`}>{rs(Math.round(line?.counted ?? 0))}</b> a month{line?.exitAge ? `, to age ${line.exitAge}` : ''}</>}</p>
    </div>
    <div class="mt-1 flex flex-wrap items-center gap-x-5 gap-y-0">
      {ticks && (['verifiable', 'continuous'] as const).map((f) => <label key={f} class="inline-flex min-h-11 items-center gap-2 text-sm text-ink lg:min-h-10">
        <input type="checkbox" data-testid={`sheet-${f}`} class="size-5 accent-ink" checked={Boolean(l[f])} onChange={(ev) => { const on = (ev.target as HTMLInputElement).checked; p.edit((I) => { at(I)[f] = on; }); }} />
        {f === 'verifiable' ? 'Proof' : '3 years running'}</label>)}
      {retires(l.kind)
        ? <Age label="Retires at age" testid="sheet-retire" need={needAge} value={a.retireAge} onSet={(v) => p.edit((I) => { if (v === undefined) delete I.applicants[w - 1].retireAge; else I.applicants[w - 1].retireAge = v; })} />
        : l.kind !== 'cash' && <Age label="Lasts to age" testid="sheet-age" value={l.exitAge} placeholder={String(EXIT.self.age)} onSet={(v) => p.edit((I) => { if (v === undefined) delete at(I).exitAge; else at(I).exitAge = v; })} />}
      <button type="button" data-testid="sheet-remove-income" class={`ml-auto ${QUIET_LINK}`} aria-label={`Remove ${r.label}`} onClick={() => p.edit((I) => { removeLine(I, [], w, k); })}>Remove</button>
    </div>
    {needAge && <p data-testid="sheet-need-age" class="text-sm text-warn text-pretty">Give the retirement age: the boxes of these incomes open with it.</p>}
    <div class={`mt-2 ${GRID}`}>
      {qs.map((q) => <Cell key={key(q)} q={q} d={p.def(q)} today={p.today} put={p.put} under={r.label} />)}
      <div class="col-span-2 min-w-0"><label for={`src-${w}-${k}`} class="text-sm text-ink">From</label>
        <input id={`src-${w}-${k}`} type="text" autoComplete="off" data-testid="sheet-source" maxLength={40} placeholder="Its name, for the paper" class={`mt-1 ${BOX}`} value={l.source ?? ''}
          onInput={(ev) => { const s = (ev.target as HTMLInputElement).value; p.edit((I) => { if (s) at(I).source = s; else delete at(I).source; }); }} /></div>
    </div>
    {line?.out && line.out !== 'cash' && <p data-testid="sheet-out" class="mt-1 text-sm text-warn text-pretty">{lineWhy(line)}</p>}
  </li>;
}

/** An applicant's incomes: a row each, and the kinds to add from. */
function Incomes({ p, st, rows }: { p: SheetProps; st: Step; rows: Placed['rows'] }) {
  const w = st.who!;
  const [adding, setAdding] = useState(false);
  const add = (kind: IncomeKind) => {
    // Both ticks start off: a tick is the borrower's word (rule 14). A salary's variable pay and bonus are incomes of their own.
    p.edit((I) => { while (I.applicants.length < w) I.applicants.push({ incomes: [] }); I.applicants[w - 1].incomes.push({ kind, ...(ticksFor(kind) ? { verifiable: false, continuous: false } : {}), ...(kind === 'salary' ? { hasVariable: false, hasBonus: false } : {}) }); });
    setAdding(false);
  };
  return <div data-testid="sheet-incomes" class="mt-4">
    {rows.length > 0 && <p class="text-sm text-ink-muted text-pretty">An income counts only with both ticks: a document proves it, and it came in each of the last three years.</p>}
    <ul class="mt-2 grid gap-3">{rows.map(({ l, k, qs }) => <Income key={`${k}-${l.kind}`} p={p} w={w} k={k} l={l} qs={qs} line={p.e?.lines.find((x) => x.who === w && x.line === k)} />)}</ul>
    <div class="mt-3">
      <button type="button" data-testid="sheet-add-income" aria-expanded={adding} class={ADD} onClick={() => setAdding(!adding)}><span aria-hidden="true">+</span> Add an income{p.many > 1 ? ` for applicant ${w}` : ''}</button>
      {adding && <div data-testid="sheet-kinds" class="mt-3 grid gap-3 rounded-card bg-surface p-3 sm:p-4">{STREAMS.groups.map((g) => <fieldset key={g.id}>
        <legend class="text-sm text-ink-muted">{g.label}</legend>
        <div class="mt-1.5 flex flex-wrap gap-2">{g.kinds.map((kind) => <button key={kind} type="button" data-testid={`stream-${kind}`} class="min-h-11 rounded-full border border-edge bg-field px-4 text-base text-ink hover:bg-ink/6 lg:min-h-10" onClick={() => add(kind)}>{incomeRule(kind).label}</button>)}</div>
      </fieldset>)}</div>}
    </div>
  </div>;
}

/** A step's boxes; those of one running loan or one lump sum sit together as a row with its Remove. */
function Boxes({ p, qs }: { p: SheetProps; qs: Question[] }) {
  const groups: { id?: string; n?: number; qs: Question[] }[] = [];
  for (const q of qs) {
    const id = q.bullet !== undefined ? 'bullet' : q.loan !== undefined ? 'loan' : undefined, n = q.bullet ?? q.loan, last = groups[groups.length - 1];
    if (last && last.id === id && last.n === n) last.qs.push(q); else groups.push({ id, n, qs: [q] });
  }
  return <>{groups.map((g, j) => (g.id === undefined
    ? <div key={j} class={`mt-3 ${GRID}`}>{g.qs.map((q) => <Cell key={key(q)} q={q} d={p.def(q)} today={p.today} put={p.put} />)}</div>
    : <div key={`${g.id}${g.n}`} data-testid={`sheet-${g.id}`} class="mt-3 rounded-card border border-edge px-3 py-3 sm:px-4">
      <div class="flex items-baseline justify-between gap-3"><h3 class="text-base font-semibold text-ink">{g.id === 'loan' ? `Loan ${g.n! + 1}` : `Lump sum ${g.n! + 1}`}</h3>
        <button type="button" data-testid={`sheet-remove-${g.id}`} class={QUIET_LINK} aria-label={`Remove ${g.id === 'loan' ? 'loan' : 'lump sum'} ${g.n! + 1}`}
          onClick={() => p.edit((I) => { if (g.id === 'loan') removeLoan(I, [], g.n!); else removeBullet(I, [], g.n!); })}>Remove</button></div>
      <div class={`mt-1 ${GRID}`}>{g.qs.map((q) => <Cell key={key(q)} q={q} d={p.def(q)} today={p.today} put={p.put} />)}</div>
    </div>))}</>;
}

/** What is still needed in a section: its boxes asked and not yet answered. */
export interface Placed { before: Question[]; rows: { l: IncomeLine; k: number; qs: Question[] }[]; after: Question[]; listed: boolean }
/** Where a section's questions are drawn: its plain boxes, the boxes on each income's row, and the applicant's tax under
 * the incomes. Every question the engine asks lands in exactly one place (tests/eligibility-sheet.test.ts); the list of
 * incomes itself is the engine's "which incomes" question. The pension loan asks no list: its pension is a plain box. */
export function placed(sec: Sec, input: EligInput): Placed {
  const st = sec.steps[0], qs = sec.steps.flatMap((x) => x.questions), at = st.id === 'applicant' ? qs.findIndex((q) => q.id === 'streams') : -1;
  if (at < 0) return { before: qs, rows: [], after: [], listed: false };
  const a = input.applicants[st.who! - 1] ?? { incomes: [] };
  const rows = a.incomes.map((l, k) => ({ l, k })).filter(({ l }) => picked(l)).map(({ l, k }) => ({ l, k, qs: qs.filter((q) => q.line === k && q.id !== 'streams') }));
  return { before: qs.slice(0, at), rows, after: qs.slice(at + 1).filter((q) => q.line === undefined), listed: true };
}

export const leftIn = (s: { steps: Step[] }) => s.steps.reduce((n, st) => n + st.questions.filter((q) => !q.answered && !q.optional).length, 0);

export function Sheet(p: SheetProps) {
  const { steps, input, many } = p;
  // "to fill" is said once, on the first section with a box left; the others carry the count (REP1, say it once).
  const secs = sections(steps, many), firstLeft = secs.find((x) => leftIn(x) > 0)?.id;
  return <div data-testid="elig-sheet">
    {secs.map((sec) => {
      const st = sec.steps[0], has = (id: Step['id']) => sec.steps.some((x) => x.id === id);
      const lines = st.id === 'applicant', { before, rows, after, listed } = placed(sec, input);
      const n = leftIn(sec);
      return <section key={sec.id} id={sec.id} data-section={st.id} aria-labelledby={`${sec.id}-h`} class="scroll-mt-32 border-t border-line pt-5 pb-7 first:border-0 first:pt-0 lg:scroll-mt-24">
        <div class="flex flex-wrap items-baseline justify-between gap-x-4">
          <h2 id={`${sec.id}-h`} class="font-display text-xl text-ink">{sec.title}</h2>
          <p class="flex items-baseline gap-4">
            {n > 0 && <span data-testid="sheet-left" class="text-sm text-warn">{n}{sec.id === firstLeft ? ' to fill' : <span class="sr-only"> to fill</span>}</span>}
            {lines && many > 1 && <button type="button" data-testid="sheet-remove-applicant" class={QUIET_LINK} aria-label={`Remove applicant ${st.who}`}
              onClick={() => p.edit((I) => { I.applicants.splice(st.who! - 1, 1); if (I.applicants.length < 2) { I.joint = false; if (!I.applicants.length) I.applicants.push({ incomes: [] }); } })}>Remove</button>}
          </p>
        </div>
        <Boxes p={p} qs={before} />
        {listed && <Incomes p={p} st={st} rows={rows} />}
        {after.length > 0 && <div data-testid="sheet-tax" class="mt-5"><h3 class="text-base font-semibold text-ink">Income tax</h3><Boxes p={p} qs={after} /></div>}
        {has('who') && input.joint !== undefined && many < 4 && <button type="button" data-testid="elig-add-applicant" class={`mt-3 ${ADD}`}
          onClick={() => p.edit((I) => { const k = I.joint ? Math.max(2, I.applicants.length) : 1; I.joint = true; while (I.applicants.length < k) I.applicants.push({ incomes: [] }); I.applicants = I.applicants.slice(0, k); I.applicants.push({ incomes: [] }); })}><span aria-hidden="true">+</span> Add an applicant</button>}
        {st.id === 'running' && input.anyRunning && <button type="button" data-testid="elig-add-loan" class={`mt-3 ${ADD}`} onClick={() => p.edit((I) => { (I.loans ??= []).push({}); })}><span aria-hidden="true">+</span> Add a running loan</button>}
        {st.id === 'ways' && input.anyBullets && <button type="button" data-testid="elig-add-bullet" class={`mt-3 ${ADD}`} onClick={() => p.edit((I) => { (I.bullets ??= []).push({}); })}><span aria-hidden="true">+</span> Add a lump sum</button>}
      </section>;
    })}
  </div>;
}

/** The sections as a list to jump by: a rail beside the sheet on a desktop, one line of chips that scrolls on a phone. */
export function SheetNav({ steps, many }: { steps: Step[]; many: number }) {
  return <nav data-testid="sheet-nav" aria-label="Sections of the sheet">
    <ul class="flex gap-2 overflow-x-auto pb-1 xl:flex-col xl:gap-0.5 xl:overflow-visible xl:pb-0">{sections(steps, many).map((sec) => { const n = leftIn(sec); return <li key={sec.id} class="shrink-0">
      <a href={`#${sec.id}`} class="flex min-h-11 items-center justify-between gap-2 whitespace-nowrap rounded-full border border-edge bg-field px-4 text-sm text-ink hover:bg-ink/6 lg:min-h-9 xl:whitespace-normal xl:rounded-control xl:border-0 xl:bg-transparent xl:px-2">
        <span>{sec.title}</span>{n > 0 && <span class="rounded-full bg-warn-tint px-1.5 text-xs font-medium tabular-nums text-warn" aria-label={`${n} to fill`}>{n}</span>}</a></li>; })}</ul>
  </nav>;
}
