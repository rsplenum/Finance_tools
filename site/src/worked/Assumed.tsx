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
import { afterDraw, PRO_TAG, Tick } from '../fields';

export function ProSlot({ id, mine, reason, onBack, children }: {
  id: string; mine: boolean;
  /** Why it was assumed, in one short sentence; shown while it stands. */
  reason?: string; onBack?: () => void; children: ComponentChildren;
}) {
  return <div data-pro={mine ? 'mine' : 'assumed'} class="pro-slot pro-slot-wide">
    {children}
    <p data-testid={`${id}-pro`} class="pro-note">
      <span class="pro-tag" data-mine={mine || undefined}>{mine ? <><Tick />{PRO_TAG.mine}</> : PRO_TAG.assumed}</span>
      {mine ? onBack && <button type="button" data-testid={`${id}-reset`} class="inline-flex min-h-6 items-center text-link underline underline-offset-4" onClick={onBack}>{PRO_TAG.back}</button>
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
export function MoreLine({ pre, more, pro, onTurn }: { pre: string; more: More; pro: boolean;
  /** The other way, from the head in hand: Professional's boxes shown in place, or put away again. */
  onTurn: () => void }) {
  const w = moreWords(more);
  if (!w) return null;
  return <p data-testid={`${pre}-more`} data-more class="pro-more">
    <span>{pro ? MORE_WORDS.pro : MORE_WORDS.simple}: {w}.</span>
    <button type="button" data-testid={`${pre}-more-${pro ? 'hide' : 'see'}`} class="inline-flex min-h-6 items-center font-medium text-link underline underline-offset-4" onClick={onTurn}>{pro ? MORE_WORDS.hide : MORE_WORDS.see}</button>
  </p>;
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
