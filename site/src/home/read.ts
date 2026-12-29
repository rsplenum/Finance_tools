/**
 * The home's reading (HOME8, HOME8b; after reboot.studio): the words after the first line light from pale to ink in step
 * with the scroll, all of them by the time the last sentence ends at the middle of the screen, and go pale again on the
 * way up. The closing action stands below the film (POLISH1), so its words light as it comes up the screen itself. A part or an object acts once its word is lit (Read.astro, home.css). Without scripts, or under reduced motion, every word stands in
 * ink and every object in place.
 */
const clamp = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

export function readAlong() {
  const root = document.querySelector<HTMLElement>('[data-read]');
  const html = document.documentElement;
  if (!root || !html.classList.contains('js')) return;
  const words = [...root.querySelectorAll<HTMLElement>('[data-w]')];
  const lines = [...root.querySelectorAll<HTMLElement>('[data-line]')].map((el) => {
    const ws = [...el.querySelectorAll<HTMLElement>('[data-w]')];
    // The lead line has no words to light and is on from the start.
    const last = ws.length ? Number(ws[ws.length - 1].dataset.w) : -1;
    return { el, last, on: false };
  });
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const cta = root.querySelector<HTMLElement>('.read-cta');
  const last = cta?.closest('[data-line]');
  const body = words.filter((w) => !last?.contains(w)), closing = words.length - body.length;
  const foot = [...root.querySelectorAll<HTMLElement>('[data-line]')].filter((el) => el !== last).pop() ?? root;

  let shown = -1, raf = 0;
  const paint = () => {
    raf = 0;
    const vh = innerHeight || 800;
    const end = foot.getBoundingClientRect().bottom + scrollY - vh * 0.5;
    // Where the column already stands high on a tall screen, a short scroll still reads it.
    const p = still.matches ? 1 : clamp(scrollY / Math.max(vh * 0.3, end));
    // The closing action: from its first sight near the screen's foot to a quarter of the way up.
    const q = still.matches ? 1 : !last || p < 1 ? 0 : clamp((vh * 0.92 - last.getBoundingClientRect().top) / (vh * 0.17));
    const lit = Math.round(p * body.length) + Math.round(q * closing);
    if (lit !== shown) {
      words.forEach((w, i) => w.toggleAttribute('data-lit', i < lit));
      shown = lit;
    }
    for (const l of lines) {
      const on = l.last < lit;
      if (on !== l.on) { l.on = on; l.el.toggleAttribute('data-read-on', on); }
    }
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(paint); };
  root.setAttribute('data-reading', '');
  paint();
  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', kick, { passive: true });
  still.addEventListener?.('change', kick);
}
