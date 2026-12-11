/**
 * The project report's right side panel (SHEET1, `docs/briefs/sheet/`): Rahul's business sheet writing itself beside the
 * steps, in place of the chapters of the data review (REVIEW1), which it keeps every duty of: where you are (the steps,
 * the one in hand marked, done ones ticked, each with what it still needs, one count left), what was entered (each typed
 * line read back on the sheet, a tap changing it in place), and every flag on a figure.
 *
 * From 1024 px it stands in the desk's rail column, pinned under the site's bar at the window's height, the sheet scrolling
 * inside it to the part the step in hand writes. It sets aside "pinned only while it fits" (`useFitsScreen`, UX-32 B1)
 * for this one panel: a whole sheet never fits one screen, and flowing with the page it would leave the step's side when the
 * case is most of the way in. Below 1024 px a slim bar under the site's bar says the step and the count left, and opens the
 * same sheet, with the steps over it, in the one sheet (`worked/Sheet.tsx`).
 *
 * Marks for the checks, as the data review had them: `data-case-rail`, `data-case-entry`, `data-case-left` (`rep-left`),
 * `[data-case-bar]` (`rep-left-bar`), the sheet `rep-left-sheet` whose steps are `case-list-head`, `nav[data-steps]` with
 * a head `rep-head-<id>` and its count `rep-head-<id>-left`. Nothing here works out a figure (rule 12).
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { ALL_ANSWERED, questionsLeft } from '../verdict';
import { Sheet } from '../worked/Sheet';
import { BusinessSheet, type SheetFlags } from './BusinessSheet';
import { PARTS_IN_ORDER, SHEET, type PartId, type SheetModel } from './sheet';
import type { Step, StepId } from './steps';

/** The part of the sheet each step writes. */
export const PART_OF: Record<StepId, PartId> = {
  project: 'head', kind: 'head', who: 'head', scheme: 'head', pmegp: 'money', cost: 'money', loan: 'money', security: 'ops', wc: 'key', sales: 'ops', costs: 'ops', check: 'ratios',
};

const SAY = {
  of: (i: number, n: number) => `Step ${i} of ${n}`, steps: 'Steps of the report', sheet: 'Your business sheet', end: 'Your report',
  tap: 'Tap a line to change it.',
};

export function SheetRail(p: {
  m: SheetModel; steps: Step[]; at: number; onGo: (i: number) => void;
  /** Answers left in all, and by step; whether a step is done, as the page judges it. */
  total: number; left: Partial<Record<StepId, number>>; done: (id: StepId) => boolean;
  go: (box: string) => void; flags?: SheetFlags; notesGo?: Map<string, (e: Event) => void>;
}) {
  const [open, setOpen] = useState(false);
  const n = p.steps.length, cur = p.steps[p.at], writing = cur && p.total > 0 ? PART_OF[cur.id] : undefined;
  const count = p.total ? questionsLeft(p.total) : ALL_ANSWERED;
  const parts = `${SHEET.parts(p.m.written.length, PARTS_IN_ORDER.length)}.`;
  const scroller = useRef<HTMLDivElement>(null);
  // The sheet closes on a wider screen, where the panel stands beside the step.
  useEffect(() => {
    const m = matchMedia('(min-width: 64rem)'), shut = () => { if (m.matches) setOpen(false); };
    m.addEventListener('change', shut);
    return () => m.removeEventListener('change', shut);
  }, []);
  // A new step brings the part it writes into the panel's view, inside the panel only: the page never moves.
  const first = useRef(true);
  useLayoutEffect(() => {
    const box = scroller.current;
    if (first.current) { first.current = false; return; }
    const el = box?.querySelector<HTMLElement>(`[data-part="${writing}"]`);
    if (!box || !el || !matchMedia('(min-width: 64rem)').matches) return;
    const top = el.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - 12;
    box.scrollTo({ top: Math.max(0, top), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [writing]);
  const close = (then?: () => void) => { setOpen(false); if (then) requestAnimationFrame(() => then()); };
  const heads = (sheet: boolean) => p.steps.map((st, i) => {
    const left = p.done(st.id) ? 0 : p.left[st.id] ?? 0, here = i === p.at, done = !here && p.done(st.id) && !left;
    return <li key={st.id} data-state={here ? 'now' : done ? 'done' : 'none'} data-left={left > 0 ? '' : undefined}>
      <button type="button" class="bsheet-dot" data-testid={sheet ? 'case-list-head' : `rep-head-${st.id}`} aria-current={here ? 'step' : undefined}
        title={`${i + 1}. ${st.name}${left ? `, ${left} left` : done ? ', done' : ''}`} onClick={() => (sheet ? close(() => p.onGo(i)) : p.onGo(i))}>
        <span aria-hidden="true" class="bsheet-num num">{done ? '✓' : i + 1}</span>
        <span class="sr-only">{`Step ${i + 1}: `}{st.name}{done && <span class="sr-only">, done</span>}</span>
        {left > 0 && <span data-testid={sheet ? undefined : `rep-head-${st.id}-left`} class="sr-only">, {left} left</span>}
      </button>
    </li>;
  });
  return <div data-case-rail data-case-panel data-under-bar class="bsheet-rail max-lg:contents [--under-gap:1.5rem]">
    <header class="bsheet-progress max-lg:sr-only">
      <p><span class="num">{SAY.of(p.at + 1, n)}</span> · <span class="text-ink">{cur?.name}</span></p>
      <p><span data-case-left data-testid="rep-left" aria-live="polite" class={p.total ? 'text-warn' : 'text-ink'}>{count}</span>. {parts}</p>
    </header>
    {/* On a phone: the step and the count left, under the site's bar on every step; a tap opens the sheet. */}
    <div data-case-pin data-under-bar class="sticky z-10 [--under-gap:0px] -mx-4 mt-4 bg-canvas px-4 py-1.5 sm:mx-0 sm:px-0 lg:hidden">
      <button type="button" data-case-bar data-testid="rep-left-bar" aria-haspopup="dialog" onClick={() => setOpen(true)}
        class="flex min-h-11 w-full items-center justify-between gap-3 rounded-control border border-edge bg-field px-3 py-1 text-left hover:bg-ink/6 focus-visible:outline-2 focus-visible:outline-focus">
        <span class="min-w-0"><span class="block text-xs text-ink-muted num">{SAY.of(p.at + 1, n)}</span><span class="block truncate text-sm font-semibold text-ink">{cur?.name}</span></span>
        <span class="flex shrink-0 items-center gap-2 text-sm text-ink">
          {p.total > 0 ? <span data-case-left class="rounded-full bg-warn-tint px-2 py-0.5 text-xs font-medium num text-warn">{p.total} left</span> : <span data-case-left>{SAY.end}</span>}
          <svg aria-hidden="true" viewBox="0 0 16 16" class="size-4 text-ink-muted" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M4 6l4 4 4-4" /></svg></span>
      </button>
    </div>
    <nav aria-label={SAY.steps} data-steps class="bsheet-dots max-lg:hidden"><ol style={{ '--n': n }}>{heads(false)}</ol></nav>
    <div ref={scroller} class="bsheet-scroll max-lg:hidden">
      <BusinessSheet m={p.m} go={p.go} writing={writing} flags={p.flags} notesGo={p.notesGo} testid="rep-sheet" />
    </div>
    {open && <Sheet title={SAY.sheet} testid="rep-left-sheet" onClose={() => close()}>
      <div data-case-rail class="bsheet-in-sheet">
        <p class="text-sm text-ink-muted text-pretty"><span class="num">{SAY.of(p.at + 1, n)}</span> · <span class="text-ink">{cur?.name}</span>, <span data-case-left class={p.total ? 'text-warn' : ''}>{count.toLowerCase()}</span>. {SAY.tap}</p>
        <nav aria-label={SAY.steps} class="bsheet-dots bsheet-dots-sheet"><ol style={{ '--n': n }}>{heads(true)}</ol></nav>
        <BusinessSheet m={p.m} go={(box) => close(() => p.go(box))} writing={writing} flags={p.flags}
          notesGo={p.notesGo && new Map([...p.notesGo].map(([k, g]) => [k, (e: Event) => close(() => g(e))]))} />
      </div>
    </Sheet>}
  </div>;
}
