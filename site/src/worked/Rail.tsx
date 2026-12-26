/**
 * The rail of heads (MODE3; Rahul, ledger UX-24.2: "all the fields divided in to five or so heads ... with journey
 * breadcrumbs indicator above like we had, just better"). A dot a head on one line, its name under it, each a button to
 * its page of boxes. Better than the rail it grew from (BUILD1, NEW1e) in what it tells: a head takes its tick when the
 * tool says its answers are in, never because it was visited, and a head with answers still to give says how many under
 * its name. Nothing is worked out here: the tool hands in each head's name, what is left and whether it is done.
 */
/** MEND1b: an answer a plan at the check changed, marked under it with what it was, for the session (the one copy of the words). */
export const CHANGED = { mark: 'Changed at the check', was: (w: string) => `It was ${w || 'none'}.` };
export const Changed = ({ was }: { was: string }) =>
  <span data-testid="case-changed" class="case-entry-changed" title={CHANGED.was(was)}>{CHANGED.mark}<span class="sr-only">. {CHANGED.was(was)}</span></span>;

export interface RailHead {
  id: string; name: string; /** Answers still to give under it. */ left?: number; done?: boolean;
  /** The head's whole name, said where the rail runs down the left (FLOW2, from 1024 px); the short name across the top. */
  full?: string;
  /** The first of the stops past the questions (Your case, the answer): set apart at the rail's foot when it runs down the left. */
  foot?: boolean;
  /** Its answers read back under its name where the rail runs down the left (RAIL1; `Review.tsx` draws its own lines since REVIEW3): each the button that changes it. */
  entries?: CaseEntry[];
}
/** An answer read back on the rail: its label, what was typed in the borrower's words, and the tool's own way to change it. */
/** `was`: the answer before a plan from the check changed it (MEND1b, as the report's Review): marked until the next change. */
export interface CaseEntry { key: string; label: string; text: string; go: () => void; was?: string }
export interface RailWords { step: (i: number) => string; done: string; left?: (n: number) => string }

/**
 * After a stop opens (the rail's tap, Back, Next): its top under the rail, never above it or hidden under it (UX-30.1:
 * the verdict's page, opened from far down a head, kept the scroll and showed its middle), and its heading focused.
 */
export function headInView(root: HTMLElement | null | undefined, id: string, first = false) {
  const line = root?.querySelector<HTMLElement>('[data-steps]'), sec = root?.querySelector(`[data-step="${id}"]`);
  // Down the left (FLOW2, from 1024 px) the rail is beside the stop, not above it: the stop's top comes up under the site's
  // bar when it is above the screen, or always for the verdict's page.
  if (line && sec && line.closest('[data-rail-col]') && matchMedia('(min-width: 64rem)').matches) {
    const y = sec.getBoundingClientRect().top - (parseFloat(getComputedStyle(line.closest<HTMLElement>('[data-under-bar]') ?? line).top) || 0) - 16;
    if (first || y < 0) scrollBy(0, y);
    document.getElementById(`step-${id}-h`)?.focus({ preventScroll: true });
    return;
  }
  // The verdict's page (`first`) comes up flush under the rail wherever the page stood, so the verdict leads the screen:
  // the rail's stuck place is its own `top` (UX-28), whether or not it has stuck yet.
  // With the case's bar on a phone (RAIL1) the bar is what stays under the site's bar; the rail scrolls with the page.
  // The project report has no such rail over its step (UX-96.12): the step's own top comes up under what the page pins there,
  // which is its scroll padding; by the bookmarks or Back, only when it stands above the screen. The site's bar slides away on
  // the way down and back in on the way up (`look.ts`), so its height counts only on the way up.
  if (!line && sec && (first || sec.getBoundingClientRect().top < 0)) {
    const bar = document.querySelector<HTMLElement>('[data-header]')?.offsetHeight ?? 0;
    const y = scrollY + sec.getBoundingClientRect().top - (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0);
    scrollTo(0, y + bar > Math.max(scrollY + 4, 240) ? y + bar : y);
  }
  const bar = root?.querySelector<HTMLElement>('[data-case-pin]'), pin = bar && bar.offsetHeight ? bar : line;
  if (first && pin && sec) scrollBy(0, sec.getBoundingClientRect().top - (parseFloat(getComputedStyle(pin).top) || 0) - pin.offsetHeight - 8);
  else if (line && line.getBoundingClientRect().top < 0) line.scrollIntoView();
  else if (line && sec) { const gap = sec.getBoundingClientRect().top - line.getBoundingClientRect().bottom; if (gap < 0) scrollBy(0, gap - 16); }
  document.getElementById(`step-${id}-h`)?.focus({ preventScroll: true });
}

export function Rail({ heads, at, onGo, label, tid, words, fit, pinned = true, shut }: {
  heads: RailHead[]; at: number; onGo: (i: number) => void; label: string;
  /** Pinned under the site's bar (the default). The data review (`Review.tsx`) pins its whole column instead, and its bar on a phone. */
  pinned?: boolean;
  /** A head whose answers stay folded (RAIL1: when the whole case would not fit one screen, only the head in hand opens). */
  shut?: (i: number) => boolean;
  /** Classes for the row of stops: its measure where the page around it is wider (the verdict's page, UX-30.1). */
  fit?: string;
  /** A head's test id, as the tool's checks know it. */
  tid: (id: string) => string; words: RailWords;
}) {
  // It stays in sight as the head's boxes scroll under it (DSCR7 point 7), flush under the site's bar while it shows and at
  // the top while it is away (UX-28, `[data-under-bar]` in global.css): never a gap the page shows through, never under it.
  return <nav aria-label={label} data-steps data-under-bar={pinned ? '' : undefined} class={`${pinned ? 'sticky z-10 ' : ''}-mx-4 mt-4 bg-canvas px-2 py-2 min-[22.5rem]:px-4 sm:mx-0 sm:px-0`}>
    {/* Say it once (REP1): the first head with answers to give says "3 left"; the rest show their count alone. */}
    <ol class={`steps ${fit ?? ''}`} style={{ '--n': heads.length, '--i': at }}>
      {heads.map((h, i, all) => {
        const now = i === at, done = !now && !!h.done, left = !h.done && words.left ? h.left ?? 0 : 0;
        const first = all.findIndex((x) => !x.done && (x.left ?? 0) > 0) === i;
        return <li key={h.id} data-state={now ? 'now' : done ? 'done' : ''} data-foot={h.foot ? '' : undefined}>
          <button type="button" data-testid={tid(h.id)} aria-current={now ? 'step' : undefined} onClick={() => onGo(i)}>
            {/* The name a screen reader says holds the words that show (axe: label-content-name-mismatch). */}
            <span class="sr-only">{words.step(i + 1)} </span>
            <span class="step-dot">{done ? <><span aria-hidden="true">✓</span><span class="sr-only">{i + 1}</span></> : i + 1}</span>
            <span class="sr-only">: </span>
            <span class={`step-name${h.full ? ' step-short' : ''}`}>{h.name}</span>
            {h.full && <span class="step-name step-full">{h.full}</span>}
            {done ? <span class="sr-only">, {words.done}</span>
              : left > 0 && <span data-testid={`${tid(h.id)}-left`} class="step-left"><span class="sr-only">, </span>{first ? words.left!(left) : <><span aria-hidden="true">{left}</span><span class="sr-only"> {words.left!(left)}</span></>}</span>}
          </button>
          {/* RAIL1: the head's answers, as typed, under its name; each is the one button that changes it (Say it once). */}
          {h.entries && h.entries.length > 0 && !shut?.(i) && <div data-case-entries class="case-entries">{h.entries.map((e) =>
            <button key={e.key} type="button" data-case-entry data-k={e.key} class="case-entry" title={`${e.label}: ${e.text}`} onClick={e.go}>
              {/* A label that is the step's own name again is said once, to a screen reader only ("Say it once"). */}
              <span class={e.label === h.full || e.label === h.name ? 'sr-only' : 'case-entry-label'}>{e.label}<span class="sr-only">: </span></span><span class="case-entry-text">{e.text}</span>{e.was !== undefined && <Changed was={e.was} />}</button>)}</div>}
        </li>;
      })}
    </ol>
  </nav>;
}
