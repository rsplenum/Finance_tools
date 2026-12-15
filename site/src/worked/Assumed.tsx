/**
 * What Professional adds to a head, and how the two ways stay one form (MODE3; Rahul, ledger UX-24: "one mode the
 * professional mode ... we ask user only those [we cannot assume] when the user toggles to simple mode. The rest are
 * reasonable assumptions prefilled that the user can change ... user filled data in assumed fields is given primacy").
 *
 * - `ProSlot`: a Professional choice or group, set apart by the marigold rule and tagged "Assumed" until the reader picks,
 *   then "Yours" with "Put it back". A typed box is `TextField` with `pro` (fields.tsx): the same rule and the same words.
 * - `MoreLine`: one quiet line under a head's name. In Simple it counts what the head holds beyond the questions asked
 *   (filled for you, yours, optional) and shows them in place; in Professional it counts the same boxes and puts them
 *   away again, so the way can be turned from the head in hand as well as from the pill above.
 * - `keepPlace`: the way is turned without moving the reader: the first thing in sight stays where it is on the screen.
 *
 * Nothing is worked out here: the tool hands in what it assumed, whether the reader changed it, and the counts.
 */
import type { ComponentChildren } from 'preact';
import { afterDraw, LINK_BUTTON, PRO_TAG, Tick } from '../fields';

export function ProSlot({ id, mine, reason, onBack, tight, children }: {
  id: string; mine: boolean;
  /** One row of a list of rows (the eligibility's steps): no space of its own above it, the list's rhythm keeps. */
  tight?: boolean;
  /** Why it was assumed, in one short sentence; shown while it stands. */
  reason?: string; onBack?: () => void; children: ComponentChildren;
}) {
  return <div data-pro={mine ? 'mine' : 'assumed'} class={tight ? 'pro-slot pb-2.5' : 'pro-slot pro-slot-wide'}>
    {children}
    <p data-testid={`${id}-pro`} class="pro-note">
      <span class="pro-tag" data-mine={mine || undefined} data-repeat-ok>{mine ? <><Tick />{PRO_TAG.mine}</> : PRO_TAG.assumed}</span>
      {mine ? onBack && <button type="button" data-testid={`${id}-reset`} class={LINK_BUTTON} onClick={onBack}>{PRO_TAG.back}</button>
        : reason && <span>{reason}</span>}
    </p>
  </div>;
}

/** What a head holds beyond the questions Simple asks: still as assumed, changed by the reader, or optional and empty. */
export interface More { assumed: number; yours: number; optional: number }
export const MORE_WORDS = { simple: 'Also here', pro: 'Added here', see: 'See them', hide: 'Hide them' };
export const moreWords = (m: More): string | undefined => {
  const parts = [m.assumed ? `${m.assumed} filled for you` : '', m.yours ? `${m.yours} yours` : '', m.optional ? `${m.optional} optional` : ''].filter(Boolean);
  return parts.length ? parts.join(', ') : undefined;
};
/**
 * Helper count for extra Professional questions under a head or across a tool.
 * The inline "Added here / Also here" text banner has been replaced by the count badge inside the Professional pill.
 */
export const countMore = (m?: More): number => (m ? m.assumed + m.yours + m.optional : 0);

export function MoreLine({ pre, more, pro, onTurn }: { pre: string; more: More; pro: boolean;
  /** The other way, from the head in hand: Professional's boxes shown in place, or put away again. */
  onTurn: () => void }) {
  void pre; void more; void pro; void onTurn;
  return null;
}

/** Turn the way without moving the reader (UX-24.5): the first named thing in sight that is still there afterwards
 * stays at the same height on the screen. */
export function keepPlace(root: HTMLElement | null, turn: () => void) {
  const marks = root ? [...root.querySelectorAll<HTMLElement>('[id]')].filter((el) => el.offsetParent !== null)
    .map((el) => [el.id, el.getBoundingClientRect().top] as const).filter(([, y]) => y >= 0 && y < innerHeight) : [];
  turn();
  afterDraw(() => {
    for (const [id, y] of marks) {
      const el = document.getElementById(id);
      if (!el || el.offsetParent === null) continue;
      const dy = el.getBoundingClientRect().top - y;
      if (Math.abs(dy) > 1) scrollTo({ top: scrollY + dy, behavior: 'instant' as ScrollBehavior });
      return;
    }
  });
}

/**
 * A head of a form shown whole (MODE2: the schedule, the projections, where the answer stands beside the boxes and no rail
 * is needed): its name, and under it the line of what Professional adds here; in Simple a head with nothing to ask shows
 * only that line.
 */
export function FormHead({ id, title, more, pro, onTurn, children }: { id: string; title: string; more: More; pro: boolean; onTurn: () => void; children?: ComponentChildren }) {
  return <section id={`head-${id}`} data-head={id} aria-labelledby={`head-${id}-h`} class="mt-10 first:mt-0">
    <h2 id={`head-${id}-h`} class="text-lg font-semibold text-ink new:text-title new:font-medium">{title}</h2>
    <MoreLine pre={`head-${id}`} more={more} pro={pro} onTurn={onTurn} />
    {children}
  </section>;
}
/** One box's part in its head's count: still assumed, the reader's own, or optional and empty. */
export const moreOf = (xs: ('assumed' | 'yours' | 'optional' | undefined)[]): More =>
  ({ assumed: xs.filter((x) => x === 'assumed').length, yours: xs.filter((x) => x === 'yours').length, optional: xs.filter((x) => x === 'optional').length });
