/**
 * A picked cover takes the page (UX-104.3, over UX-96.1's grains): the whole cover dissolves into the next one, every part of
 * it at once, and the new one settles the last hundredth of its size. A copy of the old cover lies over the page inside the
 * page's own box, so it covers all of it at any width and stays on it when the page scrolls or a phone's address bar moves.
 * Only its opacity and scale move, which the browser draws without the page's script, so remaking the report never holds a
 * frame. Under reduced motion the new cover is simply there.
 */
import { still } from '../still';

/** How long one cover takes to become the next, in milliseconds. */
export const TURN = 420;

/** Lays a copy of what the page wears over it, and returns the turn: called once the page wears the next cover. */
export function turnCover(over: HTMLElement, page: () => HTMLElement | null): () => void {
  const was = page();
  if (still() || !was || !over.animate) return () => {};
  const copy = was.cloneNode(true) as HTMLElement;
  for (const e of [copy, ...copy.querySelectorAll<HTMLElement>('[id], [data-testid], [tabindex]')]) { if (!e.closest('defs')) e.removeAttribute('id'); e.removeAttribute('data-testid'); e.removeAttribute('tabindex'); }
  over.getAnimations().forEach((a) => a.cancel());
  over.replaceChildren(copy);
  return () => {
    page()?.animate([{ transform: 'scale(0.99)' }, { transform: 'none' }], { duration: TURN, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' });
    const fade = over.animate([{ opacity: 1 }, { opacity: 0 }], { duration: TURN, easing: 'cubic-bezier(0.4, 0, 0.4, 1)' });
    fade.onfinish = () => { if (over.firstChild === copy) over.replaceChildren(); };
  };
}
