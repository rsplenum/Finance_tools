/**
 * The eligibility as a conversation in steps (ELIG18; Rahul, EL-24, D-UX-428): "break the experience into a conversational,
 * multi-step wizard with progressive disclosure and a persistent summary rail". A step is one topic, opened by a question
 * in a person's words; it shows only the boxes the answers so far call for (the engine's `questions(input)` stays the one
 * map). The case so far stays in view: a rail beside the step from 1024 px, a bar on a phone that opens the same list. The
 * rail says the step, what is left and every entry; a tap on a step or an entry opens it, with nothing after it lost; every
 * list keeps its Add and Remove at any time. Nothing here works out a figure (rule 12): the boxes are the sheet's own
 * (`Sheet.tsx`), the figures the engine's.
 */
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { LOANS, STREAMS, incomeRule, ticksFor, type CountedLine, type EligInput, type IncomeKind, type IncomeLine, type Question, type Step } from '../../../engine/eligibility';
import { rs } from '../../../engine/util';
import { Sheet as Dialog } from '../worked/Sheet';
import { MAIN, QUIET } from '../worked/parts';
import { Changed } from '../worked/Rail';
import { key, shown } from './ask';
import { ADD, Boxes, Income, QUIET_LINK, Years, lower, placed, retires, secId, yearAt, yearNames, type SheetProps } from './Sheet';

export interface Stop {
  id: string; kind: 'boxes' | 'applicant' | 'income' | 'tax' | 'answer';
  /** Its name in the rail, and the question that opens it. */
  title: string; ask: string; why?: string;
  qs: Question[];
  /** A question counted here and drawn by the stop itself: the engine's "which incomes", open on the income that asks the retirement age. */
  also?: Question[];
  who?: number; line?: number; income?: IncomeLine;
  /** An applicant's step: whether the incomes are picked on it (the pension loan asks its one pension as a box). */
  listed?: boolean;
  /** The tax's step: its figures sit under the years of the incomes before it. */
  byYear?: boolean;
  /** The engine's steps it shows. */
  steps: Step['id'][];
}

/** The engine's steps that share a topic and so a stop. */
const TOPIC: Partial<Record<Step['id'], string>> = { loan: 'loan', purpose: 'loan', letting: 'property', property: 'property' };
const ASK: Record<string, [title: string, ask: string, why?: string]> = {
  loan: ['The loan', 'What do you need the loan for?'],
  price: ['The purchase', 'Tell me about the purchase'],
  lease: ['The lease', 'Tell me about the lease'],
  who: ['Who repays', 'Who will repay the loan?'],
  running: ['Running loans', 'Are any loans running now?'],
  property: ['The property', 'Tell me about the property'],
  newLoan: ['The new loan', 'The loan you have in mind', 'Leave the years or the amount blank and the answer takes the longest term and the largest loan.'],
  ways: ['Ways to repay', 'How would you like to repay it?', 'Leave any of these blank: the answer still shows each way to repay.'],
};

/** The stops of this case, in the user's order: the engine's steps by topic, an applicant's incomes one stop each, the
 * income tax after them, and the answer last. Every question the engine asks sits in exactly one stop. */
export function stopsOf(steps: Step[], input: EligInput, many: number): Stop[] {
  const out: Stop[] = [];
  for (const st of steps) {
    if (st.id !== 'applicant') {
      const id = TOPIC[st.id] ?? st.id, last = out[out.length - 1];
      if (last?.id === id) { last.qs.push(...st.questions); last.steps.push(st.id); continue; }
      const [title, ask, why] = ASK[id];
      out.push({ id, kind: 'boxes', title, ask, why, qs: [...st.questions], steps: [st.id] });
      continue;
    }
    const w = st.who!, a = input.applicants[w - 1], named = a?.name?.trim(), one = many <= 1;
    const whom = one ? 'you' : named || `applicant ${w}`, whose = one ? 'Your' : `${named || `Applicant ${w}`}’s`;
    const pl = placed({ id: secId(st), title: '', steps: [st] }, input), pick = st.questions.find((q) => q.id === 'streams');
    const holder = pick && !pick.answered && !(a?.retireAge && a.retireAge > 0) ? pl.rows.find((r) => retires(r.l.kind)) : undefined;
    out.push({ id: `a${w}`, kind: 'applicant', who: w, title: one ? 'You' : named || `Applicant ${w}`, ask: `Tell me about ${whom}`, qs: [...pl.before, ...(pick && !holder ? [pick] : [])], listed: pl.listed, steps: ['applicant'] });
    for (const r of pl.rows) {
      const label = incomeRule(r.l.kind).label;
      out.push({ id: `a${w}-i${r.k}-${r.l.kind}`, kind: 'income', who: w, line: r.k, income: r.l, title: label, ask: `${whose} ${lower(label)}`, qs: r.qs, also: r === holder ? [pick!] : undefined, steps: ['applicant'] });
    }
    if (pl.after.length) out.push({ id: `a${w}-tax`, kind: 'tax', who: w, title: 'Income tax', ask: `${whose} income tax, as in the ITR`, why: 'Asked once for each year, never on each income: every income bears its share of it.',
      qs: pl.after, byYear: pl.rows.some(({ l, qs }) => qs.some((q) => yearAt(q, l.kind))), steps: ['applicant'] });
  }
  out.push({ id: 'answer', kind: 'answer', title: 'The answer', ask: 'The answer', qs: [], steps: [] });
  return out;
}
export const leftAt = (s: Stop) => [...s.qs, ...(s.also ?? [])].filter((q) => !q.optional && !q.answered).length;
/** The stop a kept place falls back to when it is gone (an income removed): its applicant, else the first with a box left. */
export function stopAt(stops: Stop[], at: string | undefined, untouched: boolean): Stop {
  const found = at && (stops.find((s) => s.id === at) ?? stops.find((s) => s.id === at.split('-')[0]));
  return found || (untouched ? stops[0] : stops.find((s) => leftAt(s) > 0) ?? stops[stops.length - 1]);
}

const TICK = <svg aria-hidden="true" viewBox="0 0 16 16" class="size-3.5" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.5l3 3 6-7" /></svg>;
const counted = (line?: CountedLine, l?: IncomeLine) => (l?.kind === 'cash' ? 'Never counts' : line?.out === 'unticked' || line?.out === 'notHome' || line?.out === 'not3' ? 'Does not count' : !line || line.out ? 'Not counted yet' : `Counts ${rs(Math.round(line.counted))} a month`);

export interface Figure { label: string; text: string; prov: boolean }
interface RailProps { p: SheetProps; stops: Stop[]; cur: Stop; onGo: (id: string, k?: string) => void; figure?: Figure; roomy?: boolean; more: boolean }
/** Where the reader is: with the total once the engine has asked everything, without it while an answer still decides the path. */
const stepSaid = (at: number, stops: Stop[], more: boolean) => (more ? `Step ${at + 1}` : `Step ${at + 1} of ${stops.length}`);

interface Entry { k: string; label: string; text: string; later?: boolean; head?: boolean; was?: string }
/** A stop's entries as the rail reads them back: each box with what was typed. A name is said once: the one entry that
 * repeats its stop's name drops it, and a figure given for several years is its name once with a line a year under it. */
function railEntries(s: Stop, p: SheetProps): Entry[] {
  const all = s.qs.filter((q) => q.id !== 'streams').map((q) => { const d = p.def(q); const k = key(q), text = shown(d, d.get()), w = p.was?.[k]; return { k, label: d.short, text, ...(w !== undefined && w !== text ? { was: w } : {}) }; }).filter((x) => x.text)
    .map((x) => { const [, base, fy] = /^(.*), (FY \d{4}-\d{2})$/.exec(x.label) ?? []; return { ...x, base, fy }; });
  if (all.length === 1 && all[0].label === s.title) return [{ ...all[0], label: '' }];
  const out: Entry[] = [], said = new Set<string>();
  for (const x of all) {
    if (!x.base) { out.push(x); continue; }
    if (said.has(x.base)) continue;
    said.add(x.base);
    const years = all.filter((y) => y.base === x.base);
    if (years.length === 1) out.push(x);
    else out.push(...(x.base === s.title ? [] : [{ k: `${x.k}|head`, label: x.base, text: '', head: true }]), ...years.map((y) => ({ k: y.k, label: y.fy!, text: y.text, later: true })));
  }
  return out;
}

/** The case so far: every stop with what was typed in it, the stop in hand marked, what is left as a count. */
function Rail({ p, stops, cur, onGo, figure, roomy, more }: RailProps) {
  const at = stops.indexOf(cur), left = stops.reduce((n, s) => n + leftAt(s), 0), any = stops.some((s) => s.qs.some((q) => q.answered));
  const row = roomy ? 'min-h-11' : 'min-h-9';
  const many = stops.some((x) => x.who && x.who > 1);
  return <nav data-testid="walk-rail" data-case-rail aria-label={cur.kind === 'answer' ? 'Your case' : 'Your case so far'} class={roomy ? '' : 'flex min-h-0 flex-1 flex-col'}>
    <p data-testid="walk-rail-said" class="text-sm text-ink-muted">{any ? <>{cur.kind === 'answer' ? `Every answer, ${stops.length - 1} steps` : stepSaid(at, stops, more)}{left > 0 ? <>, <span data-case-left class="text-warn">{left} to fill</span></> : ''}. Tap a line to change it.</> : 'Nothing yet. Every answer you give is kept here, to check and to change at any time.'}</p>
    {any && <ol data-rail-list class={`mt-3 ${roomy ? '' : '-ml-2 min-h-0 flex-1 overflow-y-auto pl-2 pr-3 [scrollbar-gutter:stable] [scrollbar-width:thin] py-2 [mask-image:linear-gradient(to_bottom,transparent,black_1rem,black_calc(100%-1rem),transparent)]'}`}>{stops.map((s, i) => {
      const n = leftAt(s), here = s === cur, done = !n && s.qs.some((q) => q.answered), under = many && !!s.who && s.kind !== 'applicant';
      const entries = railEntries(s, p);
      const line = s.kind === 'income' ? p.e?.lines.find((x) => x.who === s.who && x.line === s.line) : undefined;
      return <li key={s.id} data-stop={s.id} aria-current={here ? 'step' : undefined} class={under ? 'pl-4' : 'border-t border-line first:border-0'}>
        <button type="button" data-testid="walk-rail-stop" class={`flex w-full items-center gap-2.5 py-1.5 text-left ${row} hover:bg-ink/6`} onClick={() => onGo(s.id)}>
          <span aria-hidden="true" class={`flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-medium num ${here ? 'bg-ink text-canvas' : done ? 'bg-ink/10 text-ink' : 'border border-edge text-ink-muted'}`}>{done && !here ? TICK : i + 1}</span>
          <span class={`min-w-0 flex-1 text-base text-pretty ${here ? 'font-semibold text-ink' : 'text-ink'}`}>{s.title}</span>
          {n > 0 && <span class="rounded-full bg-warn-tint px-1.5 text-xs font-medium num text-warn">{n}<span class="sr-only"> to fill</span></span>}
        </button>
        {(entries.length > 0 || s.kind === 'income') && <ul class="pb-2 pl-8.5">
          {s.kind === 'income' && <li data-testid="walk-rail-counted" class="py-0.5 text-sm text-ink-muted">{counted(line, s.income)}</li>}
          {entries.map((x) => x.head ? <li key={x.k} class={`py-0.5 text-sm text-ink-muted text-pretty ${roomy ? 'pt-2' : ''}`}>{x.label}</li> : <li key={x.k}><button type="button" data-testid="walk-rail-entry" data-case-entry data-k={x.k} class={`grid w-full grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 py-0.5 text-left text-sm hover:bg-ink/6 ${roomy ? 'min-h-11 items-center' : ''}`} onClick={() => onGo(s.id, x.k)}>
            {x.label && <span class={`min-w-0 text-pretty text-ink-muted ${x.later ? 'pl-3' : ''}`}>{x.label}</span>}<span class={`truncate font-medium num text-ink ${x.label ? 'max-w-44 text-right' : 'col-span-2'}`} title={x.text}>{x.text}</span>{x.was !== undefined && <span class="col-span-2 text-right"><Changed was={x.was} /></span>}</button></li>)}
        </ul>}
      </li>;
    })}</ol>}
    {any && more && <p data-testid="walk-rail-more" class="mt-2 border-t border-line pt-2 text-sm text-ink-muted text-pretty">The next steps depend on your answers here.</p>}
    {figure && <div data-testid="walk-rail-figure" class="mt-3 shrink-0 border-t-2 border-ink pt-3">
      <p class="flex flex-wrap items-baseline justify-between gap-x-3 text-sm text-ink-muted"><span>{figure.label}</span>{figure.prov && <span class="rounded-full bg-warn-tint px-2 py-0.5 text-xs font-medium text-warn">Provisional</span>}</p>
      <p class="mt-1 flex flex-wrap items-baseline justify-between gap-x-3"><b class="text-2xl font-semibold num text-ink">{figure.text}</b>
        {cur.kind !== 'answer' && <button type="button" data-testid="walk-rail-answer" class={QUIET_LINK} onClick={() => onGo('answer')}>See the answer</button>}</p>
    </div>}
  </nav>;
}

/** The first question's tiles: each loan by its name and what it is for; once picked, its answer with the way to change it. */
function Loans({ p, q }: { p: SheetProps; q: Question }) {
  const d = p.def(q), v = d.get(), [open, setOpen] = useState(false);
  if (v !== undefined && !open) return <div data-cell={key(q)} data-box="choice"><button type="button" data-testid="cell-picked" class="flex min-h-14 w-full items-center justify-between gap-3 rounded-control border border-ink bg-field px-4 text-left text-ink hover:bg-ink/6" onClick={() => setOpen(true)}>
    <span class="min-w-0 text-lg font-semibold">{LOANS.find((l) => l.id === v)?.label}</span><span class="shrink-0 text-sm text-link underline underline-offset-4">Change</span></button></div>;
  return <div data-cell={key(q)} data-box="choice" role="group" aria-labelledby="walk-h" class="grid gap-2 sm:grid-cols-2">{LOANS.map((l) => <button key={l.id} type="button" data-v={l.id} aria-pressed={v === l.id}
    class={`flex min-h-16 flex-col items-start justify-center rounded-control border px-4 py-2.5 text-left ${v === l.id ? 'border-ink bg-ink text-canvas' : 'border-edge bg-field text-ink hover:bg-ink/6'}`} onClick={() => { p.put(q, l.id); setOpen(false); }}>
    <span class="text-base font-semibold">{l.label}</span><span class={`text-sm text-pretty ${v === l.id ? 'text-canvas/80' : 'text-ink-muted'}`}>{l.say}</span></button>)}</div>;
}

/** Which incomes an applicant has: those picked, each opening its own step, and every kind to add from. */
function Pick({ p, s, stops, onGo }: { p: SheetProps; s: Stop; stops: Stop[]; onGo: (id: string) => void }) {
  const w = s.who!, mine = stops.filter((x) => x.kind === 'income' && x.who === w), you = p.many <= 1;
  // A delete can be undone (the wizard test, point 9): the income removed last, as it was and where it was, until the next add.
  const [gone, setGone] = useState<{ title: string; at: number; line: IncomeLine }>();
  const add = (kind: IncomeKind) => { setGone(undefined); p.edit((I) => {
    // Both ticks start off: a tick is the borrower's word (rule 14). A salary's variable pay and bonus are incomes of their own.
    while (I.applicants.length < w) I.applicants.push({ incomes: [] });
    I.applicants[w - 1].incomes.push({ kind, ...(ticksFor(kind) ? { verifiable: false, continuous: false } : {}), ...(kind === 'salary' ? { hasVariable: false, hasBonus: false } : {}) });
  }); };
  const undo = () => { const g = gone; if (!g) return; setGone(undefined); p.edit((I) => { while (I.applicants.length < w) I.applicants.push({ incomes: [] }); I.applicants[w - 1].incomes.splice(g.at, 0, g.line); }); };
  return <div data-testid="walk-incomes" class="mt-8">
    <h2 class="text-sub font-semibold text-ink">Where does {you ? 'your' : 'their'} income come from?{mine.length === 0 && <span class="text-warn" aria-hidden="true"> *</span>}</h2>
    <p class="mt-0.5 text-sm text-ink-muted text-pretty">Tap each one {you ? 'you have' : 'they have'}. Each gets a step of its own, next.</p>
    {mine.length > 0 && <ul data-testid="walk-picked" class="mt-3 divide-y divide-line border-y border-line">{mine.map((x) => <li key={x.id} class="flex items-center gap-2">
      <button type="button" class="flex min-h-12 min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-3 py-1 text-left hover:bg-ink/6" onClick={() => onGo(x.id)}>
        <span class="text-base font-medium text-ink">{x.title}</span><span class="text-sm text-ink-muted">{leftAt(x) > 0 ? <span class="text-warn">{leftAt(x)} to fill</span> : counted(p.e?.lines.find((y) => y.who === w && y.line === x.line), x.income)}</span></button>
      <button type="button" data-testid="walk-remove-income" aria-label={`Remove ${x.title}`} class="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-ink/6 hover:text-ink"
        onClick={() => { const line = p.input.applicants[w - 1]?.incomes[x.line!]; if (line) setGone({ title: x.title, at: x.line!, line: structuredClone(line) }); p.edit((I) => { I.applicants[w - 1].incomes.splice(x.line!, 1); }); }}><svg aria-hidden="true" viewBox="0 0 16 16" class="size-4" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M4 4l8 8M12 4l-8 8" /></svg></button>
    </li>)}</ul>}
    {gone && <p role="status" data-testid="walk-removed" class="mt-3 flex flex-wrap items-center gap-x-3 text-sm text-ink"><span class="[overflow-wrap:anywhere]">Removed {gone.title}.</span>
      <button type="button" data-testid="walk-undo" class={QUIET_LINK} onClick={undo}>Undo</button></p>}
    <div data-testid="sheet-kinds" class="mt-4 grid gap-4">{STREAMS.groups.map((g) => <fieldset key={g.id}>
      <legend class="text-sm text-ink-muted">{g.label}</legend>
      <div class="mt-1.5 flex flex-wrap gap-2">{g.kinds.map((kind) => <button key={kind} type="button" data-testid={`stream-${kind}`} class="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-edge bg-field px-4 text-base text-ink hover:bg-ink/6" onClick={() => add(kind)}>
        <span aria-hidden="true" class="text-ink-muted">+</span>{incomeRule(kind).label}</button>)}</div>
    </fieldset>)}</div>
  </div>;
}

export interface WizardProps {
  p: SheetProps; stops: Stop[]; cur: Stop; untouched: boolean;
  /** Opens a stop, and a box in it when its key is given. */
  /** `keep`: a tap in the case so far, which keeps the step in hand to come back to. */
  onGo: (id: string, k?: string, keep?: boolean) => void;
  /** The stop to come back to after a change made from the rail, and how to drop it. */
  back?: Stop;
  figure?: Figure;
  /** The tool's name, said on the first screen in place of a step count. */
  kind: string;
  /** The first row of the step's column, level with the rail's top (EL-28 points 7 and 9): the way to ask, and Clear all at its right. */
  top?: ComponentChildren;
  /** Above the first question: kept answers waiting, the example band. Under it: the worked example's link. */
  above?: ComponentChildren; under?: ComponentChildren;
  /** The answer's own blocks, drawn on the last stop. */
  answer: ComponentChildren;
  /** KIT1 (UX-20.7): a step opened from the answer, drawn in the one pop-up over it, so the reader never leaves the answer. */
  pop?: { id: string }; onPop?: (id?: string) => void;
}

export function Wizard({ p, stops, cur, untouched, onGo, back, figure, kind, top, above, under, answer, pop, onPop }: WizardProps) {
  const at = stops.indexOf(cur), next = stops[at + 1], prev = stops[at - 1], n = leftAt(cur), names = yearNames(p.input, p.today);
  const [list, setList] = useState(false), head = useRef<HTMLHeadingElement>(null), was = useRef(cur.id);
  // EL-28 point 1: Continue with a box still empty first says which, by name, each a tap to it; a second Continue carries on.
  const [warned, setWarned] = useState<string>();
  const open = [...cur.qs, ...(cur.also ?? [])].filter((q) => !q.optional && !q.answered);
  const toBox = (q: Question) => { const el = document.querySelector<HTMLElement>(`[data-cell="${key(q)}"] input, [data-cell="${key(q)}"] select, [data-cell="${key(q)}"] button`); el?.scrollIntoView({ block: 'center' }); el?.focus({ preventScroll: true }); };
  // A new stop opens at its head, said to a screen reader; nothing moves while the reader stays on a stop.
  useEffect(() => {
    if (was.current === cur.id) return;
    was.current = cur.id;
    setWarned(undefined);
    // On a desktop a step is a screen: it opens from the top, the ways and the example's note whole above it, never a sliver of them under the top bar (EL-26).
    if (matchMedia('(min-width: 64rem)').matches) scrollTo({ top: 0 }); else document.getElementById('walk-top')?.scrollIntoView({ block: 'start' });
    head.current?.focus({ preventScroll: true });
    for (const l of document.querySelectorAll<HTMLElement>('[data-rail-list]')) {
      const li = l.querySelector<HTMLElement>('[aria-current="step"]');
      if (li && l.scrollHeight > l.clientHeight) l.scrollTop = Math.max(0, li.offsetTop - l.offsetTop - l.clientHeight / 3);
    }
  }, [cur.id]);
  const go = (id: string, k?: string, keep = false) => { setList(false); onGo(id, k, keep); };
  const seen = (id: string, k?: string) => go(id, k, true);
  const tiledOf = (s: Stop): SheetProps => ({ ...p, tiles: true, said: s.kind === 'boxes' && s.qs[0] && s.id !== 'newLoan' && s.id !== 'ways' && s.id !== 'lease' && s.id !== 'price' && s.id !== 'property' ? key(s.qs[0]) : undefined });
  // The last asking stop with a box still open has nowhere to go: the engine asks nothing more until it is answered.
  const stuck = next?.kind === 'answer' && n > 0 && !figure;
  // The path is still being decided while the last asking stop holds an open box and no figure shows.
  const last = stops[stops.length - 2], more = !figure && !!last && leftAt(last) > 0;

  const bodyOf = (cur: Stop, inPop = false) => { const tiled = tiledOf(cur), a = cur.who ? p.input.applicants[cur.who - 1] : undefined;
    return cur.kind === 'answer' ? answer
    : cur.kind === 'income' ? <ul><Income p={tiled} w={cur.who!} k={cur.line!} l={cur.income!} qs={cur.qs} names={names} bare line={p.e?.lines.find((x) => x.who === cur.who && x.line === cur.line)} /></ul>
    : cur.kind === 'tax' ? (cur.byYear ? <><Years p={tiled} names={names} qs={cur.qs} /><Boxes p={tiled} qs={cur.qs.filter((q) => !yearAt(q))} /></> : <Boxes p={tiled} qs={cur.qs} />)
    : cur.kind === 'applicant' ? <>
      <Boxes p={tiled} qs={cur.qs.filter((q) => q.id !== 'streams')} />
      {cur.listed && <Pick p={p} s={cur} stops={stops} onGo={inPop && onPop ? (id: string) => onPop(id) : go} />}
      {p.many > 1 && <p class="mt-4"><button type="button" data-testid="sheet-remove-applicant" class={QUIET_LINK}
        onClick={() => p.edit((I) => { I.applicants.splice(cur.who! - 1, 1); if (I.applicants.length < 2) { I.joint = false; if (!I.applicants.length) I.applicants.push({ incomes: [] }); } })}>Remove {a?.name?.trim() || `applicant ${cur.who}`}</button></p>}
    </>
    : <>
      {cur.id === 'loan' ? <><Loans p={p} q={cur.qs[0]} />{cur.qs.length > 1 && <div class="mt-4"><Boxes p={tiled} qs={cur.qs.slice(1)} /></div>}</> : <Boxes p={tiled} qs={cur.qs} />}
      {cur.id === 'running' && p.input.anyRunning && <button type="button" data-testid="elig-add-loan" class={`mt-4 ${ADD}`} onClick={() => p.edit((I) => { (I.loans ??= []).push({}); })}><span aria-hidden="true">+</span> Add a running loan</button>}
      {cur.id === 'ways' && p.input.anyBullets && <button type="button" data-testid="elig-add-bullet" class={`mt-4 ${ADD}`} onClick={() => p.edit((I) => { (I.bullets ??= []).push({}); })}><span aria-hidden="true">+</span> Add a lump sum</button>}
    </>; };
  const body = bodyOf(cur);
  // The step opened from the answer, while it is still asked; it closes by itself when an answer rules it out.
  const ps = pop && cur.kind === 'answer' ? stops.find((z) => z.id === pop.id && z.kind !== 'answer') : undefined;
  const popOpen = ps ? [...ps.qs, ...(ps.also ?? [])].filter((q) => !q.optional && !q.answered) : [];

  // Say it once (EL-29): at the answer its figure is the headline, so the rail and the phone's bar do not repeat it.
  const shown = cur.kind === 'answer' ? undefined : figure;
  return <div data-testid="elig-walk" class="lg:grid lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-x-12 xl:grid-cols-[40rem_24rem] xl:justify-between xl:gap-x-0">
    {/* On a phone the case so far is a bar under the top bar: the step, how many, the figure so far; a tap opens the list. */}
    {!untouched && <div data-under-bar class="sticky z-10 -mx-4 bg-canvas px-4 pt-1 pb-2 sm:mx-0 sm:px-0 lg:hidden">
      <button type="button" data-testid="walk-bar" data-case-bar aria-haspopup="dialog" class="flex min-h-12 w-full items-center justify-between gap-3 rounded-control border border-edge bg-field px-3 text-left" onClick={() => setList(true)}>
        <span class="min-w-0"><span class="block text-xs text-ink-muted">{stepSaid(at, stops, more)}</span><span class="block truncate text-sm font-semibold text-ink">{cur.title}</span></span>
        <span class="flex shrink-0 items-center gap-2 text-sm text-ink">{shown ? <b class="font-semibold num">{shown.text}</b> : 'Your case'}
          <svg aria-hidden="true" viewBox="0 0 16 16" class="size-4 text-ink-muted" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M4 6l4 4 4-4" /></svg></span>
      </button>
      {stops.length > 12 ? <div aria-hidden="true" class="mt-1.5 h-1 overflow-hidden rounded-full bg-ink/12"><div class="h-full rounded-full bg-ink" style={{ width: `${((at + 1) / stops.length) * 100}%` }} /></div>
        : <div aria-hidden="true" class="mt-1.5 flex gap-1">{stops.map((s, i) => <span key={s.id} class={`h-1 flex-1 rounded-full ${i < at ? (leftAt(s) ? 'bg-warn' : 'bg-ink') : i === at ? 'bg-ink' : 'bg-ink/12'}`} />)}</div>}
    </div>}
    {list && <Dialog title="Your case so far" testid="walk-list" onClose={() => setList(false)}><Rail p={p} stops={stops} cur={cur} onGo={seen} figure={shown} more={more} roomy /></Dialog>}
    {ps && onPop && <Dialog title={ps.title} testid="walk-pop" onClose={() => onPop()}>
      <p class="text-pretty text-ink-muted">{ps.ask}</p>
      <div data-stop={ps.id} class="mt-4">{bodyOf(ps, true)}</div>
      {/* EL-28 point 1: Done, like Continue, first names a box left empty, each a tap to it; a second Done closes. */}
      {popOpen.length > 0 && warned === `pop-${ps.id}` && <div data-testid="walk-left" role="alert" class="mt-6 rounded-control border border-warn/40 bg-warn-tint px-4 py-3">
        <p class="text-sm font-semibold text-ink">{popOpen.length === 1 ? 'One box is still empty:' : `${popOpen.length} boxes are still empty:`}</p>
        <ul class="mt-1.5 flex flex-wrap gap-2">{popOpen.map((q) => <li key={key(q)}><button type="button" data-testid="walk-left-box" class="inline-flex min-h-9 items-center rounded-full border border-edge bg-field px-3 text-sm text-ink hover:bg-ink/6" onClick={() => toBox(q)}>{p.def(q).short}</button></li>)}</ul>
      </div>}
      <p class="mt-6"><button type="button" data-testid="walk-pop-done" class={MAIN} onClick={() => { if (popOpen.length && warned !== `pop-${ps.id}`) setWarned(`pop-${ps.id}`); else { setWarned(undefined); onPop(); } }}>{popOpen.length && warned === `pop-${ps.id}` ? 'Done anyway' : 'Done'}</button></p>
    </Dialog>}

    <div id="walk-top" class="min-w-0 scroll-mt-36 lg:scroll-mt-24">
      {top && <div data-mode-row class="mb-6 flex max-w-[40rem] flex-wrap items-center gap-x-3 gap-y-2">{top}</div>}
      {above}
      <section data-testid="walk-step" data-stop={cur.id} aria-labelledby="walk-h" class="max-w-[40rem]">
        {untouched && <p data-testid="tool-kind" class="mb-2 text-sm text-ink-muted">{kind}</p>}
        <h1 id="walk-h" ref={head} tabIndex={-1} class={`text-balance text-page text-ink outline-none ${cur.kind === 'answer' ? 'sr-only' : ''}`}>{cur.ask}</h1>
        {cur.why && <p class="mt-2 max-w-prose text-pretty text-ink-muted">{cur.why}</p>}
        <div class={cur.kind === 'answer' ? 'mt-3' : 'mt-6'}>{body}</div>
        {cur.kind !== 'answer' && <div class="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2">
          {back && back !== cur ? <button type="button" data-testid="walk-done" class={MAIN} onClick={() => { if (open.length && warned !== cur.id) setWarned(cur.id); else go(back.id); }}>{warned === cur.id && open.length ? 'Done anyway' : 'Done'}</button>
            : next && !stuck && <button type="button" data-testid="walk-next" class={MAIN} onClick={() => { if (open.length && warned !== cur.id && !untouched) setWarned(cur.id); else go(next.id); }}>{warned === cur.id && open.length ? 'Carry on anyway' : next.kind === 'answer' ? 'See the answer' : 'Continue'}</button>}
          {back && back !== cur ? <span class="text-sm text-ink-muted">Takes you back to “{back.title}”.</span> : prev && <button type="button" data-testid="walk-back" class={QUIET} onClick={() => go(prev.id)}>Back</button>}
          {n > 0 && !untouched && (warned === cur.id || stuck
            ? <div data-testid="walk-left" role="alert" class="order-first basis-full rounded-control border border-warn/40 bg-warn-tint px-4 py-3">
              <p class="text-sm font-semibold text-ink">{stuck ? 'Fill these to see the answer:' : open.length === 1 ? 'One box is still empty:' : `${open.length} boxes are still empty:`}</p>
              <ul class="mt-1.5 flex flex-wrap gap-2">{open.map((q) => <li key={key(q)}><button type="button" data-testid="walk-left-box" class="inline-flex min-h-9 items-center rounded-full border border-edge bg-field px-3 text-sm text-ink hover:bg-ink/6" onClick={() => toBox(q)}>{p.def(q).short}</button></li>)}</ul>
              {!stuck && <p class="mt-2 text-sm text-ink-muted text-pretty">You can carry on and come back: until then the answer is provisional.</p>}
            </div>
            : <p data-testid="walk-left" class="basis-full text-sm text-ink-muted text-pretty">{n} still to fill here.</p>)}
        </div>}
        {cur.kind === 'answer' && prev && <p class="mt-6"><button type="button" data-testid="walk-back" class={QUIET} onClick={() => go(prev.id)}>Back</button></p>}
      </section>
      {under}
    </div>

    <aside data-under-bar class={`hidden min-w-0 [--under-gap:1.5rem] lg:block lg:self-start ${cur.kind === 'answer' ? '' : 'lg:sticky'}`}>
      <div class={`flex flex-col rounded-panel border border-line bg-field p-6 ${cur.kind === 'answer' ? '' : 'lg:max-h-[calc(100dvh-var(--pin,4rem)-3rem)]'}`}>
        <h2 class="text-sub text-ink">{cur.kind === 'answer' ? 'Your case' : 'Your case so far'}</h2>
        <div class="mt-1 flex min-h-0 flex-1 flex-col"><Rail p={p} stops={stops} cur={cur} onGo={seen} figure={shown} more={more} /></div>
      </div>
    </aside>
  </div>;
}
