/**
 * Swiping between years, the same on a phone and a desktop (Rahul's DSCR7 review, point 4: "the year pills and cards do
 * not swipe"). Two pieces any strip of years can share:
 *
 * - `useSwipe(step)`: a sideways swipe on a card (a finger, a mouse drag, or two fingers on a trackpad) steps one year on
 *   or back; an up-and-down move is left to the page, so the page still scrolls under a finger.
 * - `useCentred(deck, count)`: which card of a scroll-snap deck sits in the middle, kept up to date as it is swiped, so
 *   the year pills above it follow the deck (and a tap on a pill scrolls the deck to its card).
 */
import { useEffect, useRef, useState, type MutableRef } from 'preact/hooks';

/** How far a finger must travel sideways, in px, before it counts as a swipe. */
const FAR = 40;

/** `scrolls`: the element already scrolls sideways by itself (a snap deck), so a finger and a trackpad move it natively and
 * only a mouse drag needs this. */
export function useSwipe(step: (by: 1 | -1) => void, scrolls = false) {
  const start = useRef<{ x: number; y: number; id: number } | undefined>(undefined), wheel = useRef({ sum: 0, at: 0 });
  const end = (e: PointerEvent) => {
    const s = start.current;
    start.current = undefined;
    if (!s || s.id !== e.pointerId) return;
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (Math.abs(dx) >= FAR && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
  };
  if (scrolls) return {
    onPointerDown: (e: PointerEvent) => { if (e.pointerType === 'mouse' && e.button === 0 && !(e.target as Element | null)?.closest('input, select, textarea, button, a')) start.current = { x: e.clientX, y: e.clientY, id: e.pointerId }; },
    onPointerUp: end,
    onPointerCancel: () => { start.current = undefined; },
  };
  return {
    // `pan-y`: the browser keeps the up-and-down scroll and hands the sideways move to the card.
    style: { touchAction: 'pan-y' },
    onPointerDown: (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if ((e.target as Element | null)?.closest('input, select, textarea, button, a, summary')) return;
      start.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
    },
    onPointerUp: end,
    onPointerCancel: () => { start.current = undefined; },
    // Two fingers sideways on a trackpad: one step a gesture, however long the gesture runs.
    onWheel: (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      const now = Date.now(), w = wheel.current;
      if (now - w.at > 400) w.sum = 0;
      w.at = now;
      if (w.sum === Infinity) return;
      w.sum += e.deltaX;
      if (Math.abs(w.sum) >= 60) { step(w.sum > 0 ? 1 : -1); w.sum = Infinity; }
    },
  };
}

/** The card of a scroll-snap deck nearest its middle, following the deck as it scrolls; and a setter for a deck that fits
 * whole (nothing to scroll), where a tap on a pill picks the card. */
export function useCentred(deck: MutableRef<HTMLElement | null>, count: number): [number, (i: number) => void] {
  const [at, setAt] = useState(0);
  useEffect(() => {
    const el = deck.current;
    if (!el) return;
    let frame = 0;
    const land = () => {
      frame = 0;
      // At either end the end card counts, though a wide deck cannot bring it to the middle (DSCR7 at 1440 px: scrolled to
      // the end, the card nearest the middle was the year before the last).
      if (el.scrollWidth <= el.clientWidth + 2) return;
      if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 2) { setAt(el.children.length - 1); return; }
      if (el.scrollLeft <= 2) { setAt(0); return; }
      const mid = el.scrollLeft + el.clientWidth / 2;
      let best = 0, gap = Infinity;
      [...el.children].forEach((c, i) => {
        const h = c as HTMLElement, d = Math.abs(h.offsetLeft + h.offsetWidth / 2 - mid);
        if (d < gap) { gap = d; best = i; }
      });
      setAt(best);
    };
    const on = () => { if (!frame) frame = requestAnimationFrame(land); };
    el.addEventListener('scroll', on, { passive: true });
    return () => { el.removeEventListener('scroll', on); if (frame) cancelAnimationFrame(frame); };
  }, [count]);
  return [Math.min(at, Math.max(0, count - 1)), setAt];
}
