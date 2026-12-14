/**
 * The home's tiles play their small pictures (HOME6b, Rahul 14-12-2026: "the animation on the tiles is not working as one
 * scrolls down"). Each tile's marks wait on their first frame (home.css, `.a-…`) until the tile is two-fifths in view, then
 * play once, 2.6 s at most, and rest on the last frame; tiles that arrive together start a beat apart, left to right. A
 * pointer on a tile plays it again. Without the `js` mark (no script, or reduced motion) this does nothing and the CSS
 * leaves every picture on its last frame.
 */
const BEAT = 120;
const LONG = 2600;

export function tilePlay() {
  if (!document.documentElement.classList.contains('js')) return;
  const tiles = [...document.querySelectorAll<HTMLElement>('[data-tile]')];
  if (!tiles.length) return;
  const until = new WeakMap<HTMLElement, number>();
  const play = (t: HTMLElement, wait = 0) => {
    window.setTimeout(() => {
      if (t.hasAttribute('data-play')) {
        // Again: drop the motions for one frame so they start from the top.
        t.setAttribute('data-reset', '');
        void t.offsetWidth;
        t.removeAttribute('data-reset');
      }
      t.setAttribute('data-play', '');
      until.set(t, performance.now() + LONG);
    }, wait);
  };
  const seen = new IntersectionObserver((es) => {
    const now = es.filter((e) => e.isIntersecting).map((e) => e.target as HTMLElement);
    now.sort((a, b) => tiles.indexOf(a) - tiles.indexOf(b)).forEach((t, k) => { seen.unobserve(t); play(t, k * BEAT); });
  }, { threshold: 0.4 });
  for (const t of tiles) {
    seen.observe(t);
    t.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse' || !t.hasAttribute('data-play') || performance.now() < (until.get(t) ?? 0)) return;
      play(t);
    });
  }
}
