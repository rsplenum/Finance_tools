/**
 * The case so far, always in view (RAIL1; Rahul, 09-12-2026: "for now only add the persistent display"; the wizard test's
 * point 4, D-UX-429; skill `walk-and-space` §2). One part for every tool with heads: the DSCR, the project report, the
 * estimate, the CMA, the projections and the schedule. The eligibility's own rail (`eligibility/Wizard.tsx`) is the
 * reference it follows: progress and entries in one list.
 *
 * From 1024 px it is the rail of heads down the left (`Rail.tsx`, in a `data-rail-col` column): the count left once on
 * top, every head by name, the one in hand marked, a done one ticked, what a head still needs as its count, and under each
 * head its answers read back as typed, each the one button that changes it (Say it once: no "Change" on every row). The
 * column pins under the site's bar while it holds one screen and flows with the page once it would not (`useFitsScreen`),
 * so it is never a small scroll box.
 *
 * Below 1024 px the rail of heads runs across the top as before and scrolls with the page; a slim bar under the site's bar
 * stays: the step in hand and how many answers are left. A tap opens the whole case in the one sheet (`Sheet.tsx`), with
 * the figure so far, marked provisional while an answer is missing. A tap on an answer there runs the tool's own change
 * (its sheet or its step, `useStepPop`), never a new way to edit.
 *
 * The tool hands in its heads, their answers' words and its figure's own sentence; nothing here works out a figure (rule 12).
 * Marks for the checks: `data-case-rail` (the summary), `data-case-entry` (an answer), `data-case-left` (the count left),
 * `data-case-bar` (the phone's bar).
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import { useFitsScreen } from '../fields';
import { ALL_ANSWERED, questionsLeft } from '../verdict';
import { Changed, Rail, type RailHead, type RailWords } from './Rail';
import { Sheet } from './Sheet';

export type { CaseEntry } from './Rail';

/** The figure so far as the tool's own answer says it: the question it answers, the sentence, and whether it is provisional. */
export interface CaseFigure { q: string; text: string; prov: boolean }

const TICK = <svg aria-hidden="true" viewBox="0 0 16 16" class="size-3.5" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.5l3 3 6-7" /></svg>;
const SAY = { title: 'Your case so far', end: 'Your case', tap: 'Tap a line to change it.', none: 'Nothing yet. Every answer you give is kept here, to check and to change at any time.', prov: 'Provisional', of: (i: string, n: number) => `${i} of ${n}` };

export function CaseRail(p: {
  heads: RailHead[]; at: number; onGo: (i: number) => void;
  /** The rail's name for a screen reader, and a head's test id as the tool's checks know it. */
  label: string; tid: (id: string) => string; words: RailWords & { left: (n: number) => string };
  /** Answers still to give in all, as the tool counts them; its test id (`dscr-left`, `rep-left`). */
  left: number; leftTid: string;
  /** The figure so far, said in the phone's sheet (from 1024 px the answer beside the questions says it: said once). */
  figure?: CaseFigure;
  /** Classes for the row of heads across the top (below 1024 px). */
  fit?: string;
  /** False on a page of heads one under the other (the projections, the schedule): below 1024 px the bar alone, no row of heads across the top. */
  strip?: boolean;
  /** FLOW3 (D-UX-433): from 1024 px the rail stands on the right in a panel, as on the eligibility: its title, the step and the count
   * left in one line, then the steps with their answers. `end`: on a stop past the questions it says "Your case". */
  panel?: boolean; end?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [ref, fits] = useFitsScreen<HTMLDivElement>();
  const n = p.heads.length, cur = p.heads[p.at], count = p.left ? questionsLeft(p.left) : ALL_ANSWERED;
  const step = SAY.of(p.words.step(p.at + 1), n), any = p.heads.some((h) => h.entries?.length);
  // The whole case while it fits one screen under the site's bar; past that only the head in hand opens its answers, so the
  // rail stays pinned beside the step and is never a small scroll box (the rest one tap away, and whole in the phone's sheet).
  const [whole, setWhole] = useState(true), unit = useRef(36);
  const given = p.heads.reduce((k, h) => k + (h.entries?.length ?? 0), 0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let frame = 0;
    const look = () => { frame = 0;
      if (!matchMedia('(min-width: 64rem)').matches) { setWhole(true); return; }
      const shown = [...el.querySelectorAll<HTMLElement>('nav [data-case-entry]')].map((e) => e.offsetHeight).filter(Boolean);
      if (shown.length) unit.current = shown.reduce((a, b) => a + b, 0) / shown.length;
      const groups = el.querySelectorAll('nav [data-case-entries]').length, folded = p.heads.filter((h) => h.entries?.length).length - groups;
      const full = el.offsetHeight + (given - shown.length) * unit.current + folded * 8;
      const bar = document.querySelector<HTMLElement>('[data-header]')?.offsetHeight ?? 68;
      setWhole(full <= innerHeight - bar - 40);
    };
    const soon = () => { frame ||= requestAnimationFrame(look); };
    look();
    const seen = new ResizeObserver(soon);
    seen.observe(el);
    addEventListener('resize', soon);
    return () => { seen.disconnect(); removeEventListener('resize', soon); cancelAnimationFrame(frame); };
  }, [given, p.at]);
  // The sheet hands the focus back to its bar as it closes, so the move waits a frame without asking where the focus is.
  const close = (then?: () => void) => { setOpen(false); if (then) requestAnimationFrame(() => then()); };
  // The sheet closes on a wider screen, where the rail stands beside (as the report's sheet does).
  useEffect(() => {
    const m = matchMedia('(min-width: 64rem)'), shut = () => { if (m.matches) setOpen(false); };
    m.addEventListener('change', shut);
    return () => m.removeEventListener('change', shut);
  }, []);
  return <div ref={ref} data-case-rail data-case-panel={p.panel ? '' : undefined} data-under-bar class={`max-lg:contents [--under-gap:1.5rem] ${p.panel ? 'lg:rounded-panel lg:border lg:border-line lg:bg-field lg:p-6' : ''} ${fits ? 'lg:sticky' : ''}`}>
    {p.panel ? <div class="max-lg:sr-only">
      <h2 class="text-sub text-ink">{p.end ? SAY.end : SAY.title}</h2>
      <p class="mt-1 text-sm text-ink-muted text-pretty"><span class="num">{step}</span>, <span data-case-left data-testid={p.leftTid} aria-live="polite" class={p.left ? 'font-medium text-warn' : 'font-medium text-ink'}>{count.toLowerCase()}</span>. {SAY.tap}</p>
    </div>
      : <p data-case-left data-testid={p.leftTid} aria-live="polite" class="text-sm font-medium text-ink max-lg:sr-only lg:mt-1">{count}</p>}
    {/* On a phone: the step and the count left, under the site's bar on every step; a tap opens the whole case. */}
    <div data-case-pin data-under-bar class="sticky z-10 [--under-gap:0px] -mx-4 mt-4 bg-canvas px-4 py-1.5 sm:mx-0 sm:px-0 lg:hidden">
      <button type="button" data-case-bar data-testid={`${p.leftTid}-bar`} aria-haspopup="dialog" onClick={() => setOpen(true)}
        class="flex min-h-11 w-full items-center justify-between gap-3 rounded-control border border-edge bg-field px-3 py-1 text-left hover:bg-ink/6 focus-visible:outline-2 focus-visible:outline-focus">
        <span class="min-w-0"><span class="block text-xs text-ink-muted num">{step}</span><span class="block truncate text-sm font-semibold text-ink">{cur?.full ?? cur?.name}</span></span>
        <span class="flex shrink-0 items-center gap-2 text-sm text-ink">
          {p.left > 0 ? <span data-case-left class="rounded-full bg-warn-tint px-2 py-0.5 text-xs font-medium num text-warn">{p.words.left(p.left)}</span> : <span data-case-left>{SAY.end}</span>}
          <svg aria-hidden="true" viewBox="0 0 16 16" class="size-4 text-ink-muted" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M4 6l4 4 4-4" /></svg></span>
      </button>
    </div>
    {p.strip === false ? <div class="max-lg:hidden"><Rail heads={p.heads} at={p.at} onGo={p.onGo} label={p.label} tid={p.tid} words={p.words} fit={p.fit} pinned={false} shut={whole ? undefined : (i) => i !== p.at} /></div>
      : <Rail heads={p.heads} at={p.at} onGo={p.onGo} label={p.label} tid={p.tid} words={p.words} fit={p.fit} pinned={false} shut={whole ? undefined : (i) => i !== p.at} />}
    {open && <Sheet title={SAY.title} testid={`${p.leftTid}-sheet`} onClose={() => close()}>
      <div data-case-rail>
        <p class="text-sm text-ink-muted text-pretty">{any ? <>{step}, <span data-case-left class={p.left ? 'text-warn' : ''}>{count.toLowerCase()}</span>. {SAY.tap}</> : SAY.none}</p>
        <ol class="mt-3">{p.heads.map((h, i) => {
          const here = i === p.at, left = h.done ? 0 : h.left ?? 0;
          return <li key={h.id} aria-current={here ? 'step' : undefined} class="border-t border-line first:border-0">
            <button type="button" data-testid="case-list-head" class="flex min-h-11 w-full items-center gap-2.5 py-1.5 text-left hover:bg-ink/6" onClick={() => close(() => p.onGo(i))}>
              <span aria-hidden="true" class={`flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-medium num ${here ? 'bg-ink text-canvas' : h.done ? 'bg-ink/10 text-ink' : 'border border-edge text-ink-muted'}`}>{h.done && !here ? TICK : i + 1}</span>
              <span class={`min-w-0 flex-1 text-base text-pretty text-ink ${here ? 'font-semibold' : ''}`}>{h.full ?? h.name}{h.done && !here && <span class="sr-only">, {p.words.done}</span>}</span>
              {left > 0 && <span class="rounded-full bg-warn-tint px-1.5 text-xs font-medium num text-warn">{left}<span class="sr-only"> {p.words.left(left).replace(/^\d+\s*/, '')}</span></span>}
            </button>
            {h.entries && h.entries.length > 0 && <ul class="pb-2 pl-8.5">{h.entries.map((e) => <li key={e.key}>
              <button type="button" data-case-entry data-k={e.key} class="grid min-h-11 w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 py-0.5 text-left text-sm hover:bg-ink/6" onClick={() => close(e.go)}>
                <span class="min-w-0 text-pretty text-ink-muted">{e.label}{e.was !== undefined && <Changed was={e.was} />}<span class="sr-only">: </span></span><span class="max-w-44 truncate text-right font-medium num text-ink" title={e.text}>{e.text}</span></button>
            </li>)}</ul>}
          </li>;
        })}</ol>
        {p.figure && <div data-testid="case-list-figure" class="mt-3 border-t-2 border-ink pt-3">
          <p class="flex flex-wrap items-baseline justify-between gap-x-3 text-sm text-ink-muted"><span>{p.figure.q}</span>{p.figure.prov && <span class="rounded-full bg-warn-tint px-2 py-0.5 text-xs font-medium text-warn">{SAY.prov}</span>}</p>
          <p class="mt-1 text-base font-medium text-ink text-pretty num">{p.figure.text}</p>
        </div>}
      </div>
    </Sheet>}
  </div>;
}

/**
 * The head in hand on a page of heads one under the other (the projections, the schedule): the last whose top has passed
 * a third of the way down the screen. A tap on a head on the rail brings its section up.
 */
export function useHeadInView(ids: string[]): [number, (i: number) => void] {
  const [at, setAt] = useState(0), key = ids.join(' ');
  useEffect(() => {
    let frame = 0;
    const look = () => { frame = 0;
      const line = innerHeight / 3;
      let i = 0;
      ids.forEach((id, k) => { const el = document.getElementById(id); if (el && el.getBoundingClientRect().top <= line) i = k; });
      setAt(i);
    };
    const soon = () => { frame ||= requestAnimationFrame(look); };
    look();
    addEventListener('scroll', soon, { passive: true });
    addEventListener('resize', soon);
    return () => { removeEventListener('scroll', soon); removeEventListener('resize', soon); cancelAnimationFrame(frame); };
  }, [key]);
  const go = (i: number) => {
    const el = document.getElementById(ids[i]);
    if (!el) return;
    el.scrollIntoView({ block: 'start' });
    const h = el.querySelector<HTMLElement>('h2, h3');
    if (h) { if (!h.hasAttribute('tabindex')) h.tabIndex = -1; h.focus({ preventScroll: true }); }
    setAt(i);
  };
  return [at, go];
}
