/**
 * One question a screen (NEW1b, Rahul's review of 12-11-2026: "one has to constantly adjust the scrolling to see what
 * input one is entering after the keyboard appears"). The question covers the whole screen, as an app's step does, with
 * nothing above it (the site's bar would push it down), so the box and Next stand in the top third, where a phone's
 * keyboard never reaches and nothing has to scroll: the step, the question, one plain hint, a large box (or the choices),
 * what the figure reads as, and Next straight under the box. Enter is Next, Escape is Back. With a mouse the box takes the
 * focus as it appears and keeps it through the questions; on a touch screen the keyboard waits for a tap on the box, so the
 * help under the question is seen first (Rahul, 21-11-2026). Each tool hands in its questions, its checks and its
 * read-back; nothing is worked out here.
 */
import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { MAIN, QUIET } from './parts';
import { amountMask, dateMask, fine, focusBox, keypad } from '../fields';
import { AnswersRail, type AnswerGroup } from '../Fold';
import { StepsLeft, nowLine } from './Still';
import { ModeRow, ModeSwitch } from './ModeSwitch';
import type { FlowSwitch } from './Flow';
import { questionsLeft } from '../verdict';
import { SITE_NAME } from '../site';

export interface AskQuestion {
  id: string; question: string; hint: string;
  /** The answer so far, in the box. */
  value: string;
  unit?: string; inputMode?: 'decimal' | 'numeric' | 'text';
  /** A fact chosen, not typed (who the borrower is); a choice may carry a line under its label. */
  choices?: { value: string; label: string; hint?: string }[];
  /** Shown in an empty box: the form a date or a month is typed in. */
  placeholder?: string;
  /** A date (dd-mm-yyyy) or a month (mm-yyyy) typed on the number pad, its dashes put in as the digits come (EL-10). */
  mask?: 'date' | 'month';
  /** A rupee figure never negative and typed in full (the eligibility's incomes, EL-10): the number pad, its commas put in
   * as typed, the words under the box the check. Without it a ₹ box opens the full keyboard for "25 L" (keypad). */
  figure?: boolean;
  /** A fact that may be nil: a None button, and an empty box is none. */
  none?: boolean;
  /** The parts given last time, when the figure was given in its parts: they open again as typed. */
  parts?: string[];
}
/**
 * A figure that may be typed in its parts instead (the DSCR's profit: net profit, interest, depreciation, tax). The tool
 * adds them with its engine; a link swaps the one box for the parts and back.
 */
export interface AskParts {
  open: string; close: string; items: readonly string[];
  /** Under a part, when it needs a word (a loss with a minus). */
  under?: readonly (string | undefined)[];
  /** Each part's unit (₹ unless given, like % for a rate) and the sign before it (+ unless given), and the total's sign
   * (= unless given): the CMA's sales with GST and the rate are not added (CMA2). */
  units?: readonly string[]; signs?: readonly string[]; totalSign?: string;
  /** The total's label, and the tool's sum: the total in the box's words (`text`), as shown (`total`), or what is wrong. */
  totalLabel: string;
  sum: (parts: string[]) => { text?: string; total?: string; problem?: string; at?: number };
}
/**
 * The still screen (UX1b, ELIG8's shape in every tool; `docs/DESIGN.md`, "The three moments", 2): the steps left as one
 * line with a bar, the answers given under the card, the newest first, each a tap back to its question, and on a desktop
 * the answer taking shape beside the questions, sticky. `names`: each step's short name, in the walk's order.
 */
export interface Still {
  names: string[];
  answers: AnswerGroup[];
  onRow?: (id: string) => void;
  /** The answer taking shape (`Taking`), shown from 1024 px. */
  aside?: ComponentChildren;
  /** Start over, at the end of the top line. */
  over?: { label: string; go: () => void };
}
export interface AskWords { next: string; done: string; last: string; back: string; none: string; step: (i: number, n: number) => string; reads: (t: string) => string }

/** A mouse or a trackpad: the box may take the focus without a keyboard rising over the screen. */

export function Ask(p: {
  q: AskQuestion; at: number; of: number; words: AskWords;
  /** Editing one answer from the report: Done goes back to it. */
  single?: boolean;
  problem: (t: string) => string | undefined;
  /** What a figure typed reads as (₹6 lakh), from the tool's engine; undefined when it says nothing new. */
  reads: (t: string) => string | undefined;
  /** The figure in its parts, when the question offers them. */
  parts?: AskParts;
  /** Help in the room under Next: the tool's own words and pictures for this question. */
  help?: ComponentChildren;
  /** A question answered on its own cards (the loans running, the repayment): it draws its fields and its own Next,
   * labelled as given here, in place of the box. */
  body?: (label: string) => ComponentChildren;
  onAnswer: (t: string, parts?: string[]) => void;
  /** Back, or in a card the way to leave it as it was; none, and no Back is drawn. */
  onBack?: () => void;
  /** An inline card's own quiet action beside Back (the eligibility's "Remove this income"); none, and none is drawn. */
  extra?: ComponentChildren;
  /**
   * A card in the page's flow (ELIG3, the eligibility's one question at a time): no screen of its own, nothing else put
   * away, no step count; the question a heading of the page's third level. It takes the focus when its question changes,
   * and on its first draw only when `take` (a card opened by a tap), so nothing moves as the page opens.
   */
  inline?: boolean; take?: boolean;
  /** RC-10: an inline card right under the page title is a section (h2), never a skipped level. */
  top?: boolean;
  /** The still screen around a screen of its own (UX1b). */
  still?: Still;
  /** Simple | Professional, under the top line of every question (FLOW2, ledger UX-9.1: Simple had no way to Professional). */
  mode?: FlowSwitch;
  /** The Professional fields of this question (MODE1, `ProFields`): drawn under Next while Professional is on. */
  pro?: ComponentChildren;
  /** A choice that may wait (the report's, whose every answer can be given later and stays listed as needed): a quiet
   * button under the choices passes the question unanswered. A box needs none: an empty box passes when the tool allows. */
  later?: { label: string; go: () => void };
}) {
  const q = p.q, [text, setText] = useState(q.value), [said, setSaid] = useState<string>();
  const [split, setSplit] = useState(false), [vals, setVals] = useState<string[]>([]);
  const top = useRef<HTMLElement>(null), box = useRef<HTMLInputElement>(null), first = useRef<HTMLButtonElement>(null);
  const partBoxes = useRef<(HTMLInputElement | null)[]>([]);
  // The parts as last typed, read by Next and the swap: each box adds to the latest, so a quick hand (or a slow phone)
  // never loses a part typed before the page drew the one before it.
  const latest = useRef<string[]>([]);
  latest.current = vals;
  useLayoutEffect(() => { setText(q.value); setSaid(undefined); setSplit(!!q.parts?.length); latest.current = q.parts ?? []; setVals(latest.current); }, [q.id]);
  // While the questions show, the rest of the page is put away, not just covered: nothing behind them scrolls, takes a
  // Tab or is read aloud. Each element beside the questions' own line of parents is hidden, and shown again after.
  useLayoutEffect(() => {
    if (p.inline) return;
    const put: [HTMLElement, string][] = [];
    for (let at = top.current; at && at !== document.body; at = at.parentElement) {
      for (const el of at.parentElement?.children ?? []) {
        if (el === at || !(el instanceof HTMLElement) || /^(SCRIPT|STYLE|TEMPLATE)$/.test(el.tagName)) continue;
        put.push([el, el.style.display]); el.style.display = 'none'; el.inert = true;
      }
    }
    return () => put.forEach(([el, d]) => { el.style.display = d; el.inert = false; });
  }, []);
  // Each question from its top. With a mouse the focus is in its box as it appears (not a frame later); on a touch screen
  // the keyboard is put down, so the question's help shows until the box is tapped.
  const drawn = useRef(false);
  useLayoutEffect(() => {
    const was = drawn.current;
    drawn.current = true;
    if (p.inline) {
      // In the flow: the card in view, the focus in its box with a mouse, on the card itself on a touch screen (the
      // button tapped has gone with the question before), never on the page's first draw unless opened by a tap.
      if (!was && !p.take) return;
      const t = top.current;
      if (!t) return;
      const r = t.getBoundingClientRect();
      if (r.top < 0 || r.bottom > innerHeight) t.scrollIntoView({ block: r.height > innerHeight ? 'start' : 'nearest' });
      (fine() ? box.current ?? first.current ?? t : t).focus({ preventScroll: true });
      return;
    }
    top.current?.scrollTo({ top: 0 });
    if (fine()) (box.current ?? first.current)?.focus({ preventScroll: true });
    else if (document.activeElement instanceof HTMLElement && top.current?.contains(document.activeElement)) document.activeElement.blur();
  }, [q.id]);
  const go = (t: string) => {
    const bad = p.problem(t);
    if (bad) { setSaid(bad); focusBox(box.current, { preventScroll: true }); return; }
    // The box stays and keeps the focus, so it never fires its own change: an answer given counts as one (UD1's steps).
    if (box.current && t !== q.value) box.current.dispatchEvent(new Event('change', { bubbles: true }));
    p.onAnswer(t);
  };
  // The parts, added by the tool: the first wrong one takes the focus; else the total is the answer.
  const goParts = () => {
    const now = latest.current, r = p.parts!.sum(now);
    if (r.problem || r.text === undefined) { setSaid(r.problem); focusBox(partBoxes.current[r.at ?? 0], { preventScroll: true }); return; }
    p.onAnswer(r.text, now);
  };
  // Back to one figure, the parts' sum goes into the box; the parts stay, to open again as typed. With a mouse the focus
  // moves as the boxes are drawn, not a frame later: a late focus landed in the first part while the next was typed.
  const moved = useRef(false);
  const swap = (on: boolean) => {
    const total = !on && p.parts ? p.parts.sum(latest.current).text : undefined;
    if (total !== undefined) setText(total);
    setSplit(on); setSaid(undefined);
    moved.current = fine();
  };
  useLayoutEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    (split ? partBoxes.current[0] : box.current)?.focus({ preventScroll: true });
  }, [split]);
  // With a mouse, a click on Next or None keeps the focus in the box.
  const keep = (e: MouseEvent) => { if (fine() && document.activeElement instanceof HTMLInputElement && top.current?.contains(document.activeElement)) e.preventDefault(); };
  const sum = split && p.parts ? p.parts.sum(vals) : undefined;
  const id = `ask-${q.id}`, hintId = `${id}-hint`, read = !said && text.trim() ? p.reads(text) : undefined;
  const label = p.single ? p.words.done : p.at === p.of ? p.words.last : p.words.next;
  // A card's ids are its question's, so a card in the flow never shares one with another on the page.
  const qId = p.inline ? `${id}-q` : 'ask-q', saidId = p.inline ? `${id}-said` : 'ask-said';
  const back = p.onBack, still = p.inline ? undefined : p.still, wide = !!still;
  // On a short phone (375 × 667) a row above the question pushes Next under the keyboard, so the switch sits under Next.
  const short = typeof matchMedia === 'function' && matchMedia('(max-height: 700px) and (max-width: 639px)').matches;
  const ways = p.mode && !p.single && !p.inline && (short ? <div class="mt-4"><ModeSwitch tight ways={p.mode.ways} at={p.mode.at} onPick={p.mode.onPick} label={p.mode.label} /></div>
    : <ModeRow><ModeSwitch tight ways={p.mode.ways} at={p.mode.at} onPick={p.mode.onPick} label={p.mode.label} /></ModeRow>);
  const heading = q.choices || p.body ? q.question : <label for={id}>{q.question}</label>;
  return <section ref={top} data-testid="ask" data-step={q.id} role={p.inline ? 'group' : 'dialog'} aria-modal={p.inline ? undefined : 'true'} aria-labelledby={qId}
    tabIndex={p.inline ? -1 : undefined}
    onKeyDown={(e) => { if (e.key === 'Escape' && back) { e.preventDefault(); back(); } }}
    class={p.inline ? 'scroll-mt-24 scroll-mb-28 rounded-card border border-edge bg-surface p-4 outline-none focus-visible:ring-2 focus-visible:ring-focus sm:p-5'
      : 'fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-canvas'}>
    <div class={p.inline ? '' : `mx-auto max-w-xl px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-10 sm:pt-12 ${wide ? 'lg:grid lg:max-w-6xl lg:grid-cols-12 lg:gap-x-14 lg:px-8' : ''}`}>
    <div class={wide ? 'min-w-0 lg:col-span-7' : ''}>
    {/* The way home from any question (UX-8.6, Rahul 04-12-2026: "there is no way to get back to the home screen … they
        have to press back 11 times"): the site's name, where the top bar has it, with Start over across from it. */}
    {/* One row, as a phone app's: Back, the site's name home in the middle, Start over (the keyboard check keeps the box
        and Next above a 375 × 667 phone's keyboard, so the way home takes no row of its own). */}
    {still && <div class="flex min-h-11 items-center gap-3">
      {back && <button type="button" data-testid="ask-back" class="-ml-3 inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-base font-medium text-link hover:bg-ink/6" onClick={back}>
        <svg aria-hidden="true" viewBox="0 0 16 16" class="size-4" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M10 3L5 8l5 5" /></svg>{p.words.back}</button>}
      <a href="/" data-testid="ask-home" class={`logo ${back ? 'mx-auto' : '-ml-1 mr-auto'} inline-flex min-h-11 items-center px-1 font-heading text-[21px] leading-none font-medium tracking-[-0.02em] text-ink no-underline`}>
        <span class="sr-only">{SITE_NAME}: home</span><span aria-hidden="true"><span class="logo-a"><span lang="en">Artha</span></span><span class="logo-g">ganit</span></span></a>
      {still.over && <button type="button" data-testid="ask-over" class="inline-flex min-h-11 items-center justify-center rounded-full bg-ink/6 px-4 text-sm font-medium text-ink hover:bg-ink/12" onClick={still.over.go}>{still.over.label}</button>}
    </div>}
    {still && !short && ways}
    {still && !p.single && <div class="flex items-center gap-3 sm:hidden">
      <span aria-hidden="true" class="block h-1 flex-1 overflow-hidden rounded-full bg-ink/8"><span class="block h-full rounded-full bg-ink" style={{ width: `${Math.round(((p.at - 1) / Math.max(1, p.of)) * 100)}%` }} /></span>
      <p class="text-sm leading-4 font-medium whitespace-nowrap text-ink tabular-nums">{questionsLeft(p.of - p.at + 1)}</p>
    </div>}
    {still && !p.single && <div class="mt-1 hidden sm:block"><StepsLeft pre="ask" done={p.at - 1} left={p.of - p.at + 1} now={still.names[p.at - 1] ? nowLine(still.names[p.at - 1], p.of - p.at) : undefined} /></div>}
    {!p.inline && !still && <><div class="flex min-h-11 items-center justify-between gap-3">
      {back && <button type="button" data-testid="ask-back" class="-ml-3 inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-base font-medium text-link hover:bg-ink/6" onClick={back}>
        <svg aria-hidden="true" viewBox="0 0 16 16" class="size-4" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M10 3L5 8l5 5" /></svg>{p.words.back}</button>}
      {!p.single && <p data-testid="ask-step" class="text-sm text-ink-muted tabular-nums">{p.words.step(p.at, p.of)}</p>}
      <a href="/" data-testid="ask-home" class="logo -mr-1 ml-auto inline-flex min-h-11 items-center px-1 font-heading text-[20px] leading-none font-medium tracking-[-0.02em] text-ink no-underline">
        <span class="sr-only">{SITE_NAME}: home</span><span aria-hidden="true"><span class="logo-a"><span lang="en">Artha</span></span><span class="logo-g">ganit</span></span></a>
    </div>
    {!short && ways}
    {!p.single && <div aria-hidden="true" class="mt-1 flex gap-1">{Array.from({ length: p.of }, (_, i) =>
      <span key={i} class={`h-1 flex-1 rounded-full ${i < p.at ? 'bg-ink' : 'bg-ink/12'}`} />)}</div>}</>}
    {p.inline && !p.single && p.words.step(p.at, p.of) && <p data-testid="ask-step" class="mb-1 text-sm text-ink-muted">{p.words.step(p.at, p.of)}</p>}
    {p.inline
      ? <QHead top={p.top} id={qId}>{heading}</QHead>
      : <h1 id={qId} class="mt-4 font-display text-[1.5rem] leading-[1.2] font-semibold text-ink text-balance sm:text-[2rem]">{heading}</h1>}
    {q.hint && <p id={hintId} class="mt-1.5 text-base text-ink-muted">{q.hint}</p>}
    {p.body ? <div class="mt-4">{p.body(label)}</div> : <>
    {q.choices
      ? <><div role="radiogroup" aria-labelledby={qId} aria-describedby={q.hint ? hintId : undefined} class={`mt-4 grid gap-2 ${p.inline && q.choices.length > 3 ? 'sm:grid-cols-2 sm:[&>:last-child:nth-child(odd)]:col-span-2' : ''}`}>
        {q.choices.map((c, i) => <button key={c.value} ref={i === 0 ? first : undefined} type="button" role="radio" aria-checked={text === c.value}
          data-testid={`ask-choice-${c.value}`} onClick={() => { setText(c.value); go(c.value); }}
          class={`min-h-14 rounded-control border px-4 py-2 text-left text-lg ${text === c.value ? 'border-ink bg-ink font-semibold text-canvas' : 'border-edge bg-field text-ink hover:bg-ink/6'}`}>{c.label}
          {c.hint && <span class={`block text-sm font-normal ${text === c.value ? 'text-canvas/80' : 'text-ink-muted'}`}>{c.hint}</span>}</button>)}
      </div>
      {p.later && !p.inline && !q.choices.some((c) => c.value === text) && <button type="button" data-testid="ask-later" class={`${QUIET} mt-3`} onClick={p.later.go}>{p.later.label}</button>}
      </>
      : split && p.parts ? <div role="group" aria-labelledby={qId} data-testid="ask-parts" class="mt-4 overflow-hidden rounded-control border border-edge bg-field">
        {p.parts.items.map((label, i) => <div key={label} class="border-b border-line px-4 py-2">
          <div class="flex min-h-11 items-center gap-3">
            <label for={`${id}-part-${i}`} class="flex-1 text-base text-ink"><span aria-hidden="true" class="inline-block min-w-5 pe-1 text-ink-muted">{p.parts!.signs?.[i] ?? (i ? '+' : '')}</span>{label}</label>
            <span aria-hidden="true" class="text-lg text-ink-muted">{p.parts!.units?.[i] ?? '₹'}</span>
            <input ref={(el) => { partBoxes.current[i] = el; }} id={`${id}-part-${i}`} data-testid={`ask-part-${i}`} type="text" inputMode={p.parts!.under?.[i] ? 'text' : keypad(p.parts!.units?.[i] ?? '₹', 'decimal')} autoComplete="off"
              enterKeyHint={i < p.parts!.items.length - 1 ? 'next' : 'done'} value={vals[i] ?? ''} aria-describedby={p.parts!.under?.[i] ? `${id}-under-${i}` : undefined}
              onInput={(e) => { const v = [...latest.current]; v[i] = (e.currentTarget as HTMLInputElement).value; latest.current = v; setVals(v); setSaid(undefined); }}
              onKeyDown={(e) => { if (e.key !== 'Enter') return; e.preventDefault(); if (i < p.parts!.items.length - 1) partBoxes.current[i + 1]?.focus({ preventScroll: true }); else goParts(); }}
              class="min-h-11 w-36 min-w-0 rounded-control border border-edge bg-canvas px-3 text-right text-xl font-semibold text-ink tabular-nums outline-none focus:border-focus focus:ring-2 focus:ring-focus sm:w-44" />
          </div>
          {p.parts!.under?.[i] && <p id={`${id}-under-${i}`} class="pl-4 text-sm text-ink-muted">{p.parts!.under[i]}</p>}
        </div>)}
        <div class="flex min-h-14 items-center gap-3 bg-ink/6 px-4">
          <p class="flex-1 text-base font-semibold text-ink"><span aria-hidden="true" class="inline-block min-w-5 pe-1">{p.parts.totalSign ?? '='}</span>{p.parts.totalLabel}</p>
          <output data-testid="ask-parts-total" aria-live="polite" class="text-xl font-semibold text-ink tabular-nums">{sum?.total ?? '—'}</output>
        </div>
      </div>
      : <div class="relative mt-4">
        {q.unit === '₹' && <span aria-hidden="true" class="pointer-events-none absolute inset-y-0 left-4 flex items-center text-2xl text-ink-muted">₹</span>}
        <input ref={box} id={id} data-testid="ask-field" type="text" inputMode={q.mask || q.figure ? 'numeric' : keypad(q.unit, q.inputMode ?? 'decimal')} autoComplete="off" enterKeyHint={p.single || p.at === p.of ? 'done' : 'next'}
          value={text} placeholder={q.placeholder} aria-describedby={`${q.hint ? `${hintId} ` : ''}${saidId}`} aria-invalid={!!said}
          onInput={(e) => {
            const el = e.currentTarget as HTMLInputElement;
            // The dashes go in only while typing at the end; a change in the middle is left as made, the caret kept.
            const end = el.selectionStart === el.value.length;
            const v = !end ? el.value : q.mask ? dateMask(el.value, text, q.mask) : q.figure ? amountMask(el.value) : el.value;
            if (v !== el.value) el.value = v;
            setText(v); setSaid(undefined);
          }}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); go(text); } }}
          class={`min-h-16 w-full min-w-0 rounded-control border border-edge bg-field text-[1.75rem] font-semibold text-ink tabular-nums outline-none focus:border-focus focus:ring-2 focus:ring-focus ${q.unit === '₹' ? 'pl-16' : 'pl-4'} ${q.unit && q.unit !== '₹' ? 'pr-24' : 'pr-4'}`} />
        {q.unit && q.unit !== '₹' && <span aria-hidden="true" class="pointer-events-none absolute inset-y-0 right-4 flex items-center text-2xl text-ink-muted">{q.unit}</span>}
      </div>}
    <p id={saidId} data-testid="ask-said" aria-live="polite" class={`mt-1.5 min-h-6 text-base ${said ? 'font-medium text-bad' : 'text-ink-muted'}`}>{said ?? (read && !split ? p.words.reads(read) : '')}</p>
    {(!q.choices || (p.inline && (q.none || back || p.extra))) && <div class={`${q.choices ? '' : 'mt-2'} flex flex-wrap items-center gap-3`}>
      {!q.choices && <button type="button" data-testid="ask-next" class={MAIN} onMouseDown={keep} onClick={() => (split ? goParts() : go(text))}>{label}</button>}
      {q.none && !split && (!q.choices || p.inline) && <button type="button" data-testid="ask-none" class={QUIET} onMouseDown={keep} onClick={() => { setText(''); go(''); }}>{p.words.none}</button>}
      {p.parts && <button type="button" data-testid="ask-split" aria-expanded={split} class={QUIET} onClick={() => swap(!split)}>{split ? p.parts.close : p.parts.open}</button>}
      {p.inline && back && <button type="button" data-testid="ask-back" class={QUIET} onClick={back}>{p.words.back}</button>}
      {p.inline && p.extra}
    </div>}
    </>}
    {short && ways}
    {!p.inline && p.pro}
    {p.help && <div data-testid="ask-help" class="mt-10">{p.help}</div>}
    {still && !p.single && still.answers.length > 0 && <div class="mt-12"><AnswersRail pre="ask" class="text-base" groups={[...still.answers].reverse()} onRow={still.onRow}
      cue={still.onRow ? 'Tap an answer to change it.' : undefined} /></div>}
    {/* Before the first answer, the room under the question says what will fill it (UX-8.2, Rahul 04-12-2026: "should
        display that your answers will appear here. Blank space is looking really weird"): the parts ahead, each a faint
        line where its answers will sit. */}
    {still && !p.single && still.answers.length === 0 && !p.help && <div data-testid="ask-answers-empty" class="mt-12 rounded-card border border-dashed border-edge p-4 sm:p-5">
      <p class="text-base font-semibold text-ink">Your answers will appear here</p>
      <p class="mt-0.5 text-sm text-ink-muted">Each one lands here as you go, newest on top. Tap any of them to change it.</p>
      <ul aria-hidden="true" class="mt-4 grid gap-3">
        {[...new Set(still.names)].slice(0, 4).map((n, i) => <li key={n} class="flex items-center gap-3">
          <span class="w-28 shrink-0 truncate text-sm text-ink-muted sm:w-36">{n}</span>
          <span class="h-2.5 rounded-full bg-ink/8" style={{ width: `${[62, 44, 54, 36][i]}%` }} />
        </li>)}
      </ul>
    </div>}
    </div>
    {still?.aside && <div class="hidden min-w-0 lg:col-span-5 lg:block"><div data-under-bar class="sticky pb-10 [--under-gap:1rem]">{still.aside}</div></div>}
    </div>
  </section>;
}

/** The inline card's question: an h3 inside a section, an h2 when the card sits right under the page's h1 (RC-10). */
function QHead({ top, id, children }: { top?: boolean; id: string; children: ComponentChildren }) {
  const cls = 'font-display text-[1.25rem] leading-[1.25] font-semibold text-ink text-balance sm:text-[1.375rem]';
  return top ? <h2 id={id} class={cls}>{children}</h2> : <h3 id={id} class={cls}>{children}</h3>;
}
