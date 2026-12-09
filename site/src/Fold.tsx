/**
 * The answers as a rail, one part for every tool that lists what was typed beside its result (OR9, D-UX-231): each group's
 * labels over their values, each row the button that opens its answer. The tool hands in its answers as groups of label and
 * value, as typed; the part draws, works nothing out. The fold that once hid the questions behind it (with its own phone
 * dialog) was drawn by no page any more and went in KIT2; a phone changes an answer in the one sheet (`worked/Sheet.tsx`).
 */
import type { ComponentChildren } from 'preact';
import { BUTTON, yearsIn } from './fields';

/** A group of answers: its title, a note said once for its rows (the unit they share, ELIG3), and each row's label and
 * value, with the id a tap on it opens (`AnswersRail`'s `onRow`). */
/** A row: its label, its value, and with `onRow` the id it opens and its kind (`data-kind`, which the site check counts). */
/** `foot`: what adds to the group after its rows ("Add an applicant", "Add another income"), so an answer given can still grow. */
export interface AnswerGroup { title: string; note?: string; rows: [string, string, string?, string?][]; foot?: ComponentChildren }

/**
 * The answers as a rail: each group's labels over their values, then the one way back to change them. With `onRow`
 * (ELIG3, Rahul's EL-7 point 2: "Why so many change buttons") each row is itself the button that opens its answer, its
 * label and its whole value wrapped, never cut; one quiet `cue` under the heading says so once, and the row being changed
 * (`open`) gives its place to the card that changes it (`openNode`), so the change happens where the answer is.
 */
export function AnswersRail({ pre, groups, onChange, onRow, open, openNode, cue, title = 'Your answers', class: cls = 'text-sm' }: {
  pre: string; groups: AnswerGroup[]; onChange?: () => void;
  onRow?: (id: string) => void; open?: string; openNode?: ComponentChildren; cue?: string; title?: string; class?: string;
}) {
  return <nav data-testid={`${pre}-rail`} aria-labelledby={`${pre}-rail-h`} class={cls}>
    <h2 id={`${pre}-rail-h`} class="text-sm font-medium tracking-wide text-ink-muted uppercase">{title}</h2>
    {cue && <p data-testid={`${pre}-rail-cue`} class="mt-0.5 text-sm text-ink-muted">{cue}</p>}
    {groups.map((g) => {
      // A group of one line is that line, under the group's name: never a heading and its own line saying it again (EL-7 point 2).
      const one = g.rows.length === 1 && !g.note, rows = one ? g.rows.map(([, ...rest]) => [g.title, ...rest] as typeof g.rows[number]) : g.rows;
      return <div key={g.title} class="border-t border-line py-2 first-of-type:border-0">
      {!one && <h3 class="font-medium text-ink">{g.title}{g.note && <>{' '}<span class="ml-1 text-sm font-normal text-ink-muted">{g.note}</span></>}</h3>}
      {onRow ? <ul class={one ? '' : 'mt-1'}>{rows.map(([k, v, id, kind]) => <li key={k + (id ?? '')} class="-mx-2">
        {id !== undefined && id === open && openNode ? <div class="mx-2 my-2">{openNode}</div>
          : <button type="button" data-testid={`${pre}-row`} data-row={id} data-kind={kind} disabled={id === undefined} onClick={() => id !== undefined && onRow(id)}
            class="grid min-h-11 w-full grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-baseline gap-x-4 rounded-control px-2 py-1.5 text-left enabled:hover:bg-ink/6 focus-visible:outline-2 focus-visible:outline-focus">
            <span class="text-ink-muted">{yearsIn(k)}<span class="sr-only">: </span></span>
            <span class="font-medium num text-ink">{v}</span>
          </button>}
      </li>)}</ul>
      : <dl class={one ? '' : 'mt-1'}>{rows.map(([k, v]) => <div key={k} class="mt-1"><dt class="text-ink-muted">{yearsIn(k)}</dt><dd class="font-medium num text-ink">{v}</dd></div>)}</dl>}
      {g.foot && <div class="mt-1">{g.foot}</div>}
    </div>;
    })}
    {onChange && <button type="button" data-testid={`${pre}-rail-change`} class={`mt-2 ${BUTTON}`} onClick={onChange}>Change an answer</button>}
  </nav>;
}
