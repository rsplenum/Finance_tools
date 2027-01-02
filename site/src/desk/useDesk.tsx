/**
 * The desk itself: where the reader stands, how they move, and the officer's notepad beside them, for any tool that gives a
 * `DeskConfig` and an `OfficerAdapter` (contract.ts). A tool draws its steps, each `<section data-step>` with a heading
 * `step-<id>-h`, inside `root`, and puts `onEnter` on it; the walk is here.
 */
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { afterDraw, BUTTON, FILLED, focusBox } from '../fields';
import { SheetPage } from '../doc/Sheets';
import { barHeight } from '../worked/barHeight';
import { Empties, GO } from '../worked/go';
import { headInView } from '../worked/Rail';
import type { DeskConfig, Lit, OfficerAdapter, PadTab } from './contract';
import { enterBox, enterTo, firstBox } from './enter';
import { Notepad, OfficerBar } from './Notepad';
import { padTabs } from './pages';
import './notepad.css';

/** A step's empty box, by its label and its id. */
export interface EmptyBox { label: string; to: string }
/** What the walk asks of the tool as the reader moves: read when it is needed, never kept. */
export interface DeskWalk<Id extends string> {
  /** The step after this one, if any. */
  next: () => Id | undefined;
  /** The boxes of the step in hand the figures cannot do without and do not have. */
  empty: () => EmptyBox[];
  /** Keeps the step on this device, where the tool does. */
  keep?: (id: Id) => void;
  /** Writes what a step's own cards still hold (a loan's card, the books' table), before the step is left or Continue reads what is empty. */
  save?: () => void;
}

/** The page the notepad is on: the reader's own pick, else the answer's page at the answer and the case notes before it. */
export function tabAt({ pages, picked, atAnswer, figures, gated, lead }: { pages: readonly PadTab[]; picked?: PadTab; atAnswer: boolean; figures: boolean; gated: boolean; lead?: boolean }): PadTab {
  if (picked && pages.includes(picked) && !(gated && picked === 'report')) return picked;
  return (atAnswer || lead) && figures && pages.includes('glance') ? 'glance' : 'notes';
}
/** The phone's bar: the first question when there is one, else the answer at its step, else how far the notes have come. */
export function officerSays(o: Pick<OfficerAdapter, 'queries' | 'parts' | 'left' | 'verdict' | 'stuck' | 'live'>, atAnswer: boolean) {
  const answered = o.parts.reduce((n, x) => n + x.lines.filter((l) => !l.told).length, 0), first = o.queries[0];
  return { answered, of: answered + o.left, ...(first ? { alert: first.brief, tone: first.tone } : {}),
    status: (atAnswer || o.live) && o.verdict ? o.verdict : ["Officer's notes", `${answered}/${answered + o.left} answered`, ...(o.stuck ? ['No figure yet'] : answered ? ['Consistent'] : [])].join(' · ') };
}

export function useDesk<Id extends string>(c: DeskConfig<Id>, walk: DeskWalk<Id>) {
  const root = useRef<HTMLDivElement>(null), live = useRef(walk);
  live.current = walk;
  const [step, setStep] = useState<Id>(c.start ?? c.steps[0]);
  // How far the reader has come: a step passed with nothing left is ticked, though a choice kept as it stood reads back nothing.
  const [far, setFar] = useState(0);
  // The page of the notepad picked by hand, kept until the walk crosses to or from the answer.
  const [picked, setPicked] = useState<PadTab | undefined>(c.tab), [open, setOpen] = useState(false), [page, setPage] = useState('cover');
  // The query the reader asked to see, lit in the case notes for a moment.
  const [lit, setLit] = useState<Lit>();
  // Continue (FLOW3; walk-and-space, repeat 2): it names the step's empty boxes first, one tap to each; a second press carries on.
  const [push, setPush] = useState(0), [warned, setWarned] = useState<Id>();
  const press = () => { live.current.save?.(); setPush((n) => n + 1); };

  // Shown at once, in the page itself, so a link's own jump and focus land on a box that is there; the state follows.
  const flip = (id: Id, keep = true) => {
    root.current?.querySelectorAll<HTMLElement>('[data-step]').forEach((el) => { el.hidden = el.dataset.step !== id; });
    if ((id === c.answer) !== (step === c.answer)) setPicked(undefined);
    setStep(id); setWarned(undefined); setFar((n) => Math.max(n, c.steps.indexOf(id)));
    if (keep) live.current.keep?.(id);
  };
  // Come by Continue or by Enter (`on`, UX-96.12), the step's top comes up under the site's bar and its first box takes the
  // focus, so the reader types on; by the rail or Back, its question does.
  const go = (id: Id, on = false) => { if (!on && id !== step) live.current.save?.(); flip(id); afterDraw(() => { headInView(root.current, id, on || id === c.answer);
    const at = on && id !== c.answer && root.current?.querySelector<HTMLElement>(`[data-step="${id}"]`); if (at) firstBox(at)?.focus({ preventScroll: true }); }); };
  useEffect(() => {
    if (!push || step === c.answer) return;
    const bad = !!root.current?.querySelector(`[data-step="${step}"] [aria-invalid="true"]`);
    if ((live.current.empty().length || bad) && warned !== step) { setWarned(step); return; }
    setWarned(undefined);
    const next = live.current.next();
    if (next) go(next, true);
  }, [push]);

  // PR-03, Smart Enter (`enter.ts`): the box is kept first, then what is empty is read off the page as it now stands. A key
  // held down does nothing more.
  const [needed, setNeeded] = useState<string>();
  const onEnter = (e: KeyboardEvent) => {
    // A step of cards alone has no box to take the focus: its question holds it, and Enter there moves on as Continue does.
    if (e.key === 'Enter' && step !== c.answer && (e.target as HTMLElement).id === `step-${step}-h`) { e.preventDefault(); if (!e.repeat) press(); return; }
    const el = enterBox(e);
    if (!el) return;
    e.preventDefault();
    if (e.repeat) return;
    if (el.type === 'radio' && !el.checked) el.click();
    afterDraw(() => {
      const at = el.closest<HTMLElement>('[data-step]'), to = at && enterTo(el, at, live.current.empty().map((x) => x.to));
      if (!to) return;
      setNeeded('hold' in to ? to.hold : undefined);
      if ('to' in to) { to.to.focus(); to.to.scrollIntoView({ block: 'nearest' }); } else if ('next' in to) press();
    });
  };
  useEffect(() => setNeeded(undefined), [step]);

  // The document's pages, in the notepad: beside the answer on a desktop, over the screen on a phone.
  const gated = useRef(false);
  const openReport = (id?: string) => { if (gated.current) return; setPicked('report'); if (id) setPage(id); if (!matchMedia('(width >= 64rem)').matches) setOpen(true);
    else afterDraw(() => document.getElementById('pad-tab-report')?.focus({ preventScroll: true })); };

  /** To At a glance: opened on a phone, turned to beside the question on a desktop. */
  const openGlance = () => { setPicked('glance'); if (!matchMedia('(width >= 64rem)').matches) setOpen(true); };

  /** To the case notes, at the query the officer's bar names (or `id`): opened on a phone, turned to beside the answer on a desktop. */
  const first = useRef<string>();
  const review = (id = first.current) => { setPicked('notes'); if (id) setLit((x) => ({ id, n: (x?.n ?? 0) + 1 })); if (!matchMedia('(width >= 64rem)').matches) setOpen(true); };

  /** The notepad for the page's right column and the officer's bar for a phone, from the case as the officer reads it. */
  const pane = (o: OfficerAdapter) => {
    gated.current = !!o.gate; first.current = o.queries[0]?.id;
    const atAnswer = step === c.answer, says = officerSays(o, atAnswer), doc = o.paper?.doc;
    const tab = tabAt({ pages: c.pages, picked, atAnswer, figures: o.figures, gated: !!o.gate, lead: o.lead });
    const front = atAnswer ? doc?.parts.find((x) => x.blocks.some((b) => b.kind === 'cover')) : undefined;
    const thumb = doc && front && <span class="officer-cover" aria-hidden="true"><SheetPage r={o.paper!.report} n={1} small /></span>;
    const bar = (inPad?: boolean) => <OfficerBar status={says.status} alert={says.alert} tone={says.tone} thumb={thumb} open={open} onOpen={() => (says.alert ? review() : setOpen(true))} onClose={() => setOpen(false)} inPad={inPad} />;
    return { phoneBar: bar(), rail: <Notepad tabs={padTabs(c.pages)} tab={tab} onTab={setPicked} page={page} onPage={setPage} open={open} onClose={() => setOpen(false)} head={bar(true)}
      lit={lit} onLit={(n) => setLit((x) => (x?.n === n ? undefined : x))} step={step} answered={says.answered} of={says.of} officer={o} /> };
  };

  return { root, step, far, flip, go, press, warned, needed, onEnter, openReport, openGlance, review, pane, empties: (): EmptyBox[] => (warned === step ? live.current.empty() : []) };
}

/** Goes to an empty box from its name: the box, or the first thing to answer in its group. */
const toEmpty = (to: string) => {
  const at = document.getElementById(to), el = at?.matches('input, select, textarea, button') ? at : document.querySelector<HTMLElement>(`#${CSS.escape(to)} input, #${CSS.escape(to)} button, #${CSS.escape(to)} textarea`);
  if (el) { el.scrollIntoView({ block: 'center' }); focusBox(el); }
};
const NEXT = FILLED.replace('sm:min-h-0', '');
/** The way on, under the step: Continue, then Back, on the left (UXR1 D19); what is empty is named over them first. */
export function DeskFoot<Id extends string>({ pre, desk, next, back, status, rest, children }: { pre: string;
  /** At the foot of its step, not pinned over it: the last step, where nothing is left to go on to. */
  rest?: boolean; next?: Id; back?: Id; status?: ComponentChildren; children?: ComponentChildren;
  desk: { warned?: Id; step: Id; press: () => void; go: (id: Id) => void; empties: () => EmptyBox[] } }) {
  const list = desk.empties();
  // Its height is measured whenever it is drawn, for the sliders' score pinned just above it (barHeight, SIM0).
  return <div data-builder-bar data-rest={rest || undefined} ref={barHeight} class="builder-bar">
    {status}
    {list.length > 0 && <Empties list={list} onGo={toEmpty} testid={`${pre}-empty`} />}
    <div class="mt-1.5 flex flex-wrap items-center gap-2">
      {next && <button type="button" data-testid={`${pre}-next`} class={NEXT} onClick={desk.press}>{desk.warned === desk.step ? GO.anyway : GO.next}</button>}
      {back && <button type="button" data-testid={`${pre}-back`} class={BUTTON} onClick={() => desk.go(back)}>{GO.back}</button>}
      {children}
    </div>
  </div>;
}
