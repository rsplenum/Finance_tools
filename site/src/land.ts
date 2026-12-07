const LET_GO = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;

/**
 * Brings a block to the top of the screen and holds it there while what sits above it still draws (UX-29.2: the
 * estimate's plan of rooms comes from a worker a moment after a worked example opens and pushed the verdict half a
 * screen down; Safari keeps no scroll anchor). Lets go at the reader's first touch, wheel or key, or after `ms`. At once
 * under reduced motion, smooth otherwise.
 */
export function land(el: Element | null | undefined, ms = 2500) {
  if (!el) return;
  const how = { block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' } as const;
  el.scrollIntoView(how);
  if (typeof ResizeObserver === 'undefined') return;
  const held = new ResizeObserver(() => { if (el.isConnected) el.scrollIntoView(how); else stop(); });
  const t = setTimeout(stop, ms);
  function stop() { held.disconnect(); clearTimeout(t); for (const k of LET_GO) removeEventListener(k, stop, true); }
  for (const k of LET_GO) addEventListener(k, stop, { capture: true, passive: true });
  held.observe(document.body);
}
