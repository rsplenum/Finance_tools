/**
 * The data review, one part for every tool in steps (REVIEW1 on the project report, REVIEW2 on the DSCR, the estimate and
 * the CMA; `docs/design-reference/review-11/REVIEW.md`, "The plan", point 1). The case so far is set as each answer lands,
 * as a finished page of the paper: one white sheet with a hairline, the case's name as its title (a blank ruled line until
 * given), one count of what is left, then the chapters in order. The chapter in hand is open; a done one folds to one line
 * with its key figure; one not yet reached is a faint ruled line, so the empty case shows its shape. Each answer is a line
 * of the chapter, as typed, the one button that changes it (change in place, Say it once: no "Change" on every row). Under
 * the lines the tool's sums, the engine's (rule 12), set as an accountant sets them (`Total`, `Stack`). A hard limit broken
 * (D-UX-438) is flagged on its line with its fix, as under the box it is typed in. Assumptions sit in their chapter, the
 * Assumed tag said once; in Professional a line typed over one reads Yours. The line just filled takes one marigold sweep
 * (none on opening, none under reduced motion).
 *
 * From 1024 px it stands in the desk's rail column, pinned under the site's bar while it fits one screen (`useFitsScreen`),
 * never a small scroll box. Below, a slim bar under the site's bar says the step and the count left, and opens the same
 * chapters in the one sheet (`Sheet.tsx`); a tap there closes the sheet, then runs the tool's own change.
 *
 * Marks for the checks, as the case rail before it had them: `data-case-rail`, `data-case-entry`,
 * `data-case-left`, `[data-case-bar]` (`<leftTid>-bar`), the sheet `<leftTid>-sheet` whose heads are `case-list-head`,
 * `nav[data-steps]` with a head `tid(id)` a chapter and its count `tid(id)-left`, a line a plan changed `case-changed`.
 * Nothing here works out a figure: the tool hands in its lines, its sums drawn, and its counts.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { PRO_TAG, useFitsScreen } from '../fields';
import { ALL_ANSWERED, questionsLeft } from '../verdict';
import { CHANGED } from './Rail';
import { Sheet } from './Sheet';

/** An answer as the review reads it back. `value` stands in the figure's place when the line shows a sum of it (a product's
 * sales in a year), the typed words then said under the label (`sub`). `limit`: the hard limit it breaks, with its fix;
 * `note`: a word to confirm or a quiet note (RANGE1's bands). `was`: the figure before a plan at the check changed it. */
export interface ReviewLine {
  key: string; label: string; text: string; go: () => void;
  inline?: (done: () => void) => ComponentChildren;
  sub?: string; value?: string; limit?: string; note?: { text: string; quiet?: boolean; testid?: string }; yours?: boolean; was?: string;
  /** The tool's own count already holds this flagged line (it counts the figure as not given); else the review adds it. */
  counted?: boolean;
}
/** An assumption in its chapter: what, and its value in a few words; `go` opens the box that changes it, `inline` edits in place. */
export interface ReviewAssumed { id: string; what: string; shown: string; go?: (e: Event) => void; inline?: (done: () => void) => ComponentChildren }
export interface ReviewChapter {
  id: string; name: string; left: number; done: boolean; lines: ReviewLine[];
  /** The one figure a folded chapter shows on its line; else its first answer. */
  key?: string;
  /** Its sums, drawn by the tool from the engine's figures (`Total`, `Stack`). */
  sums?: ComponentChildren;
  assumed?: ReviewAssumed[];
  /** A stop past the questions (Your case, the answer, the check): never ruled empty. */
  stop?: boolean;
}

const SAY = {
  tap: 'Tap a line to change it.', of: (i: number, n: number) => `Step ${i} of ${n}`, assumed: PRO_TAG.assumed, yours: PRO_TAG.mine,
};

export function DataReview(p: {
  chapters: ReviewChapter[]; at: number; onGo: (i: number) => void;
  /** The case's name; with none, a blank ruled line said as `untitled`. */
  title?: string; untitled: string;
  /** The steps' name for a screen reader; a head's test id; answers left in all and the count's test id (`rep-left`). */
  label: string; tid: (id: string) => string; left: number; leftTid: string;
  /** The sheet's title on a phone, and the bar's word once nothing is left. */
  sheet: string; end: string;
  /** Every chapter open (the paper's last stop). */
  all?: boolean;
  /** The tool's count holds every flagged line already (its engine needs each such figure): none is added. */
  counted?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [ref, fits] = useFitsScreen<HTMLDivElement>();
  // The review stays pinned beside the step (RAIL1): while the whole of it does not fit the window under the site's bar it
  // folds, a stage at a time before the paint: first every chapter but the one in hand (where all were open), then that
  // chapter's sums and assumptions, which stay on the step itself. A new step or a new stop starts unfolded.
  const stop = `${p.at}|${p.all ? 1 : 0}`;
  const [folded, setFolded] = useState({ stop, level: 0 });
  const level = folded.stop === stop ? folded.level : 0;
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || level >= 2 || !matchMedia('(min-width: 64rem)').matches) return;
    const top = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bar-h')) || 68;
    if (el.scrollHeight > innerHeight - top - 32) setFolded({ stop, level: level + 1 });
  });
  const all = p.all && level === 0, bare = level >= 2;
  // A figure typed wrong and kept in its box counts as left (REVIEW3), on every tool: where the engine holds the last good
  // figure the tool's count misses it, so each flagged line adds one, unless the tool's count already holds it (`counted`).
  const extra = (ch: ReviewChapter) => ch.lines.filter((l) => l.limit && !(p.counted || l.counted)).length;
  const leftOf = (ch: ReviewChapter) => (ch.done ? 0 : ch.left) + extra(ch);
  const left = p.left + p.chapters.reduce((k, ch) => k + extra(ch), 0);
  const n = p.chapters.length, count = left ? questionsLeft(left) : ALL_ANSWERED, cur = p.chapters[p.at];
  const fresh = useFresh(p.chapters);
  // The sheet closes on a wider screen, where the review stands beside the step.
  useEffect(() => {
    const m = matchMedia('(min-width: 64rem)'), shut = () => { if (m.matches) setOpen(false); };
    m.addEventListener('change', shut);
    return () => m.removeEventListener('change', shut);
  }, []);
  // The sheet hands the focus back to its bar as it closes, so the move waits a frame.
  const close = (then?: () => void) => { setOpen(false); if (then) requestAnimationFrame(() => then()); };
  const title = p.title?.trim();
  // "Assumed" is said once, on the first open chapter that holds one; the rest keep its dot and rule (docs/DESIGN.md, "Say it once").
  const list = (sheet: boolean) => { let said = false; return p.chapters.map((ch, i) => {
    const left = leftOf(ch), here = i === p.at, done = !here && ch.done && !left, run = sheet ? (g: () => void) => close(g) : (g: () => void) => g();
    const shown = sheet ? ch.lines.length > 0 || here : here || !!all;
    const lean = bare && !sheet;
    const key = ch.key ?? ch.lines.find((l) => l.text)?.text;
    const assumed = shown && !lean ? ch.assumed ?? [] : [];
    const tagged = assumed.length > 0 && !said;
    if (assumed.length) said = true;
    return <li key={ch.id} data-state={here ? 'now' : done ? 'done' : ch.lines.length ? 'some' : 'none'}>
      <button type="button" class="review-head" data-testid={sheet ? 'case-list-head' : p.tid(ch.id)} aria-current={here ? 'step' : undefined}
        onClick={() => (sheet ? close(() => p.onGo(i)) : p.onGo(i))}>
        <span class="sr-only">Step {i + 1}: </span>
        <span aria-hidden="true" class="review-num">{done ? '✓' : i + 1}</span>
        <span class="review-name">{ch.name}{done && <span class="sr-only">, done</span>}</span>
        {!shown && (key ? <span class="review-key">{key}</span> : !done && !ch.stop && <span aria-hidden="true" class="review-rule" />)}
        {left > 0 && <span data-testid={sheet ? undefined : `${p.tid(ch.id)}-left`} class="review-left"><span class="sr-only">, </span><span aria-hidden="true">{left}</span><span class="sr-only"> left</span></span>}
      </button>
      {shown ? <Chapter ch={lean ? { ...ch, sums: undefined } : ch} run={run} fresh={fresh} assumed={assumed} tagged={tagged} />
        // Folded: the lines stay for a reader to find, out of sight until the chapter opens.
        : ch.lines.length > 0 && <div hidden>{ch.lines.map((l) => <button key={l.key} type="button" data-case-entry data-k={l.key} title={`${l.label}: ${l.text}`} onClick={() => run(l.go)}>{l.label}: {l.text}</button>)}</div>}
    </li>;
  }); };
  return <div ref={ref} data-case-rail data-case-panel data-under-bar class={`review max-lg:contents [--under-gap:1.5rem] ${fits ? 'lg:sticky' : ''}`}>
    <header class="max-lg:sr-only">
      <h2 class="review-title">{title || <><span aria-hidden="true" class="review-blank" /><span class="sr-only">{p.untitled}</span></>}</h2>
      <p class="mt-2 text-sm text-ink-muted text-pretty"><span class="num">{SAY.of(p.at + 1, n)}</span>, <span data-case-left data-testid={p.leftTid} aria-live="polite" class={left ? 'font-medium text-warn' : 'font-medium text-ink'}>{count.toLowerCase()}</span>. {SAY.tap}</p>
    </header>
    {/* On a phone: the step and the count left, under the site's bar on every step; a tap opens the case so far. */}
    <div data-case-pin data-under-bar class="sticky z-10 [--under-gap:0px] -mx-4 mt-4 bg-canvas px-4 py-1.5 sm:mx-0 sm:px-0 lg:hidden">
      <button type="button" data-case-bar data-testid={`${p.leftTid}-bar`} aria-haspopup="dialog" onClick={() => setOpen(true)}
        class="flex min-h-11 w-full items-center justify-between gap-3 rounded-control border border-edge bg-field px-3 py-1 text-left hover:bg-ink/6 focus-visible:outline-2 focus-visible:outline-focus">
        <span class="min-w-0"><span class="block text-xs text-ink-muted num">{SAY.of(p.at + 1, n)}</span><span class="block truncate text-sm font-semibold text-ink">{cur?.name}</span></span>
        <span class="flex shrink-0 items-center gap-2 text-sm text-ink">
          {left > 0 ? <span data-case-left class="rounded-full bg-warn-tint px-2 py-0.5 text-xs font-medium num text-warn">{left} left</span> : <span data-case-left>{p.end}</span>}
          <svg aria-hidden="true" viewBox="0 0 16 16" class="size-4 text-ink-muted" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M4 6l4 4 4-4" /></svg></span>
      </button>
    </div>
    <nav aria-label={p.label} data-steps class="review-steps max-lg:hidden"><ol>{list(false)}</ol></nav>
    {open && <Sheet title={p.sheet} testid={`${p.leftTid}-sheet`} onClose={() => close()}>
      <div data-case-rail class="review review-in-sheet">
        {title && <p class="review-title">{title}</p>}
        <p class="mt-1 text-sm text-ink-muted text-pretty"><span class="num">{SAY.of(p.at + 1, n)}</span>, <span data-case-left class={left ? 'text-warn' : ''}>{count.toLowerCase()}</span>. {SAY.tap}</p>
        <ol class="review-steps mt-3">{list(true)}</ol>
      </div>
    </Sheet>}
  </div>;
}

function Chapter({ ch, run, fresh, assumed, tagged }: { ch: ReviewChapter; run: (go: () => void) => void; fresh?: string; assumed: ReviewAssumed[]; tagged: boolean }) {
  const empty = !ch.lines.length && !ch.sums && !assumed.length;
  if (empty && ch.stop) return null;
  return <div class="review-body">
    {ch.lines.length > 0 ? <ul class="review-lines">{ch.lines.map((l) => <li key={l.key}>
      <button type="button" data-case-entry data-k={l.key} title={`${l.label}: ${l.text || l.limit || ''}`} onClick={() => run(l.go)} aria-invalid={l.limit ? true : undefined}
        class={`review-line${l.limit ? ' is-off' : ''}${fresh === l.key ? ' review-fresh' : ''}`}>
        <span class="review-label">{l.label}{l.sub && <span class="review-sub">{l.sub}</span>}{l.yours && <span class="review-tag is-yours">{SAY.yours}</span>}
          {l.was !== undefined && <span data-testid="case-changed" class="review-sub review-changed" title={CHANGED.was(l.was)}>{CHANGED.mark}<span class="sr-only">. {CHANGED.was(l.was)}</span></span>}</span>
        <span class="review-val">{l.value ?? l.text}</span>
        {l.limit ? <span class="review-fix">{l.limit}</span>
          : l.note && <span data-testid={l.note.testid} class={`review-fix${l.note.quiet ? ' is-note' : ''}`}>{l.note.text}</span>}
      </button>
    </li>)}</ul> : !ch.stop && <Ruled />}
    {ch.sums}
    {assumed.length > 0 && <div class="review-assumed">
      <p class="review-tag">{tagged ? SAY.assumed : <span class="sr-only">{SAY.assumed}</span>}</p>
      <ul>{assumed.map((a) => <li key={a.id}>{a.go ? <button type="button" class="review-line is-assumed" onClick={(e) => run(() => a.go!(e))}><span class="review-label">{a.what}</span><span class="review-val">{a.shown}</span></button>
        : <p class="review-line is-assumed"><span class="review-label">{a.what}</span><span class="review-val">{a.shown}</span></p>}</li>)}</ul>
    </div>}
  </div>;
}

/** An empty chapter shows its shape: three faint rules where its lines will stand. */
const Ruled = () => <div aria-hidden="true" class="review-ruled"><span /><span /><span /></div>;

/** A total under the accountant's rule (`quiet`: a line that adds to it, under a hairline). */
export const Total = ({ label, value, note, quiet, testid }: { label: string; value: string; note?: string; quiet?: boolean; testid?: string }) =>
  <div data-testid={testid} class={`review-total${quiet ? ' is-quiet' : ''}`}><span class="review-label">{label}</span><span class="review-val num">{value}</span>{note && <span class="review-fix is-note">{note}</span>}</div>;

/** Parts of a whole as one bar of light washes, each to scale, what is left of `of` unfilled and named `rest`. */
export function Stack({ title, parts, of, rest, testid }: { title: string; parts: { label: string; n: number; text: string }[]; of?: number; rest?: string; testid?: string }) {
  const sum = parts.reduce((t, x) => t + x.n, 0), whole = Math.max(of ?? 0, sum);
  if (!(whole > 0)) return null;
  return <div data-testid={testid} class="review-chart">
    <p class="review-note">{title}</p>
    <div aria-hidden="true" class="review-bar">{parts.map((x, k) => <span key={x.label} class={`is-part-${k % 3}`} style={{ width: `${(x.n / whole) * 100}%` }} />)}</div>
    <div role="list" class="review-legend">{parts.map((x, k) => <div key={x.label} role="listitem" class="inline-flex items-baseline gap-1"><i aria-hidden="true" class={`is-part-${k % 3}`} />{x.label} <b class="num">{x.text}</b></div>)}
      {rest && of !== undefined && of > sum && <div role="listitem" class="inline-flex items-baseline gap-1"><i aria-hidden="true" />{rest}</div>}</div>
  </div>;
}

/** The line just filled: the one whose words changed since the last answer, marked until the next; never on opening, nor
 * when many change at once (an example loaded, a plan used, a clear), where no one line is the reader's. */
function useFresh(chapters: ReviewChapter[]): string | undefined {
  const seen = useRef<Map<string, string>>(), [fresh, setFresh] = useState<string>();
  const now = new Map(chapters.flatMap((c) => c.lines.map((l) => [l.key, l.text] as [string, string])));
  const sig = [...now].map(([k, t]) => `${k}=${t}`).join('|');
  useEffect(() => {
    const was = seen.current;
    seen.current = now;
    if (!was) return;
    const changed = [...now].filter(([k, t]) => was.get(k) !== t);
    setFresh(changed.length === 1 ? changed[0][0] : undefined);
  }, [sig]);
  return fresh;
}

/**
 * The head in hand on a page of heads one under the other (the projections, the schedule): the last whose top has passed
 * a third of the way down the screen. A tap on a chapter of the review brings its section up.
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
