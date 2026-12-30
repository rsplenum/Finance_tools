/**
 * How every upright slider on the site is moved (UX-114, Rahul, 30-12-2026: "Scrolling accidentally trips the sliders").
 * A page scrolls up and down and so does an upright slider, so a finger that lands on one is taken as a scroll unless it
 * says otherwise: it taps the place it wants, or rests on the knob for a moment and then drags. A finger that moves at
 * once scrolls the page and changes nothing, and so does a tap that only stops a moving page. A mouse drags as before.
 */
import type { RefObject } from 'preact';
import { useEffect, useRef } from 'preact/hooks';

export interface RailDrag {
  /** Where the thumb stands, 0 at the foot and 1 at the top. */
  at: number;
  /** The unused part of the rail at either end, in pixels. */
  pad?: number;
  set: (at: number) => void;
  grab?: () => void; drop?: () => void;
  off?: boolean;
}
/** How long a finger rests on the knob before it drags, how near the knob it lands, how far it may stray meanwhile, and how long
    after a scroll a tap is ignored. */
const REST = 200, NEAR = 30, STRAY = 8, SETTLE = 350;
let scrolled = -SETTLE;
if (typeof window !== 'undefined') window.addEventListener('scroll', () => { scrolled = performance.now(); }, { passive: true, capture: true });

export function useRailDrag(rail: RefObject<HTMLElement>, now: RailDrag) {
  const last = useRef(now); last.current = now;
  useEffect(() => {
    const el = rail.current; if (!el) return;
    const long = () => Math.max(1, el.getBoundingClientRect().height - 2 * (last.current.pad ?? 0)), clamp = (k: number) => Math.min(1, Math.max(0, k));
    const placed = (y: number) => last.current.set(clamp((el.getBoundingClientRect().bottom - (last.current.pad ?? 0) - y) / long()));
    const knob = () => el.getBoundingClientRect().bottom - (last.current.pad ?? 0) - last.current.at * long();
    type Touch = { y0: number; y: number; from: number; held: boolean; timer: number };
    let t: Touch | undefined;
    const end = () => { if (!t) return; clearTimeout(t.timer); if (t.held) last.current.drop?.(); t = undefined; };
    const start = (e: TouchEvent) => {
      end();
      if (last.current.off || e.touches.length !== 1 || performance.now() - scrolled < SETTLE) return;
      const y = e.touches[0].clientY, mine: Touch = { y0: y, y, from: 0, held: false, timer: 0 };
      t = mine;
      if (Math.abs(y - knob()) > NEAR) return;
      mine.timer = window.setTimeout(() => {
        if (t !== mine) return;
        mine.held = true; mine.y0 = mine.y; mine.from = last.current.at; last.current.grab?.();
        if ('vibrate' in navigator) navigator.vibrate(8);
      }, REST);
    };
    const move = (e: TouchEvent) => {
      if (!t) return;
      t.y = e.touches[0].clientY;
      if (!t.held) { if (Math.abs(t.y - t.y0) > STRAY) end(); return; }
      if (e.cancelable) e.preventDefault();
      last.current.set(clamp(t.from + (t.y0 - t.y) / long()));
    };
    const lift = () => { const tap = t && !t.held ? t.y : undefined; end(); if (tap !== undefined) placed(tap); };
    const down = (e: PointerEvent) => { if (last.current.off || e.pointerType === 'touch' || e.button !== 0) return; el.setPointerCapture(e.pointerId); last.current.grab?.(); placed(e.clientY); };
    const drag = (e: PointerEvent) => { if (el.hasPointerCapture(e.pointerId) && e.pointerType !== 'touch') placed(e.clientY); };
    const up = (e: PointerEvent) => { if (e.pointerType !== 'touch') last.current.drop?.(); }, still = (e: Event) => { if (t) e.preventDefault(); };
    const on: [string, (e: never) => void, AddEventListenerOptions?][] = [['touchstart', start, { passive: true }], ['touchmove', move, { passive: false }], ['touchend', lift], ['touchcancel', end],
      ['pointerdown', down], ['pointermove', drag], ['pointerup', up], ['pointercancel', up], ['contextmenu', still]];
    for (const [k, f, o] of on) el.addEventListener(k, f as unknown as EventListener, o);
    return () => { end(); for (const [k, f] of on) el.removeEventListener(k, f as unknown as EventListener); };
  }, []);
}

/** Said over a set of sliders on a touch screen only. */
export const RailHint = () => <p class="rail-hint">Tap a slider to set it, or press and hold its knob and drag.</p>;
