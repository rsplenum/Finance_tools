/**
 * The home's reading (HOME8, after reboot.studio): the words after the first line light from pale to ink in step with the
 * scroll, all of them by the time the column's end reaches the middle of the screen, and go pale again on the way up.
 * A sentence's object pops in once its last word is lit. Without scripts, or under reduced motion, every word stands in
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
    // The lead line has no words to light and is on from the start; the closing action comes on with the last word.
    const last = ws.length ? Number(ws[ws.length - 1].dataset.w) : el.hasAttribute('data-explore') ? words.length - 1 : -1;
    return { el, last, on: false };
  });
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  let shown = -1, raf = 0;
  const paint = () => {
    raf = 0;
    const vh = innerHeight || 800;
    const end = root.getBoundingClientRect().bottom + scrollY - vh * 0.5;
    // Where the column already stands high on a tall screen, a short scroll still reads it.
    const p = still.matches ? 1 : clamp(scrollY / Math.max(vh * 0.3, end));
    const lit = Math.round(p * words.length);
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
