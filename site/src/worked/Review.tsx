/**
 * The parts a tool's case sheet reads (REVIEW1 to REVIEW3): an answer as a line (`ReviewLine`), a chapter of them
 * (`ReviewChapter`), and the sums set as an accountant sets them (`Total`, `Stack`). The sheet itself is
 * `worked/LiveSheet.tsx` in the shared shell (`worked/ModuleShell.tsx`, PR #505); the old data review that stood here
 * before it is gone (UX-44.5), so a fix to the sheet is made once. Nothing here works out a figure.
 */
import type { ComponentChildren } from 'preact';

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


export const Total = ({ label, value, note, quiet, testid }: { label: string; value: string; note?: string; quiet?: boolean; testid?: string }) =>
  <div data-testid={testid} class={`review-total${quiet ? ' is-quiet' : ''}`}><span class="review-label">{label}</span><span class="review-val num">{value}</span>{note && <span class="review-fix is-note">{note}</span>}</div>;

/** Parts of a whole as one bar of light washes, each to scale, what is left of `of` unfilled and named `rest`; more than three
 * parts are read in a table, a row each, never a wall of tags (Rahul, 14-12-2026). */
export function Stack({ title, parts, of, rest, testid }: { title: string; parts: { label: string; n: number; text: string }[]; of?: number; rest?: string; testid?: string }) {
  const sum = parts.reduce((t, x) => t + x.n, 0), whole = Math.max(of ?? 0, sum);
  if (!(whole > 0)) return null;
  return <div data-testid={testid} class="review-chart">
    <p class="review-note">{title}</p>
    <div aria-hidden="true" class="review-bar">{parts.map((x, k) => <span key={x.label} class={`is-part-${k % 3}`} style={{ width: `${(x.n / whole) * 100}%` }} />)}</div>
    {parts.length > 3
      ? <table class="review-table"><tbody>{parts.map((x, k) => <tr key={x.label}><th scope="row"><i aria-hidden="true" class={`is-part-${k % 3}`} />{x.label}</th><td class="num">{x.text}</td></tr>)}
        {rest && of !== undefined && of > sum && <tr><th scope="row"><i aria-hidden="true" />{rest}</th><td /></tr>}</tbody></table>
      : <div role="list" class="review-legend">{parts.map((x, k) => <div key={x.label} role="listitem" class="inline-flex items-baseline gap-1"><i aria-hidden="true" class={`is-part-${k % 3}`} />{x.label} <b class="num">{x.text}</b></div>)}
        {rest && of !== undefined && of > sum && <div role="listitem" class="inline-flex items-baseline gap-1"><i aria-hidden="true" />{rest}</div>}</div>}
  </div>;
}

/** The line just filled: the one whose words changed since the last answer, marked until the next; never on opening, nor
 * when many change at once (an example loaded, a plan used, a clear), where no one line is the reader's. */
