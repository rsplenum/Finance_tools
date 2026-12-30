/**
 * A picked cover flies from its small picture to the page and lands there (UX-118.1, as Rahul's reference does; over
 * UX-104.3's dissolve). The cover it covers stays under it until it has landed; a cover taken off flies back the same way.
 * One element moves, by its transform and opacity alone, which the browser composites without the page's script, so nothing
 * the page does meanwhile holds a frame. Nothing is copied. Under reduced motion the cover is simply there.
 */
import { still } from '../still';

/** How long a cover takes to land, in milliseconds. */
export const TURN = 460;
let air = 0;
/** A cover is in the air: work that can wait (a paper laid out again, a cover drawn ahead) waits for it to land. */
export const flying = () => performance.now() < air;
/** Runs `work` once nothing flies and the page is idle; returns what calls it off. */
export function whenIdle(work: () => void, after = 0): () => void {
  let t = 0, idle = 0;
  const quiet = () => { if (flying()) t = window.setTimeout(quiet, 120); else if ('requestIdleCallback' in window) idle = requestIdleCallback(() => (flying() ? quiet() : work()), { timeout: 1500 }); else t = setTimeout(work, 60) as unknown as number; };
  t = window.setTimeout(quiet, after);
  return () => { clearTimeout(t); if (idle) cancelIdleCallback(idle); };
}

/** Flies `face` between its place on the page and the box `from`; `done` once it is there, at once where nothing moves. */
export function flyCover(face: HTMLElement, from: DOMRect | undefined, back: boolean, done: () => void): void {
  const to = face.getBoundingClientRect();
  if (still() || !from?.width || !to.width || !face.animate) { done(); return; }
  const small = { transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width})`, opacity: back ? 0 : 1 }, whole = { transform: 'none', opacity: 1 };
  const run = face.animate(back ? [whole, small] : [small, whole], { duration: TURN, easing: 'cubic-bezier(0.22, 0.8, 0.24, 1)', fill: back ? 'forwards' : 'none' });
  air = performance.now() + TURN + 40;
  const landed = () => { air = 0; done(); };
  run.onfinish = landed; run.oncancel = landed;
}
