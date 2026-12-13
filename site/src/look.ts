import { sky } from './sky';
import { write } from './write';

/**
 * The new look's shared motion (D-UX-72; UX3): blocks settle into place once in view (the foot's name, a result landing
 * as paper), headings and their lines write themselves (write.ts), a sky of specks drifts behind (sky.ts) and the top bar steps out of the way while reading down. Every page in the new look runs it (Base.astro);
 * home adds its own on top (home/home.ts). Under reduced motion Base.astro leaves out the `js` mark and nothing moves.
 */
export function look() {
  if (document.body.dataset.look !== 'new') return;
  // The sky of specks (sky.ts) on the home only, never behind its words (D23, Rahul 13-12-2026, UXR1): on a tool or a policy
  // page it read as dust on the screen and competed with reading. Still under reduced motion, drifting and stirred otherwise.
  if (document.querySelector('[data-home]')) sky();
  if (!document.documentElement.classList.contains('js')) return;
  settling();
  header();
  write();
}

/** Blocks settle into place once in view, those a page adds later too; one that takes the focus first shows at once. */
function settling() {
  const io = new IntersectionObserver((es) => {
    for (const e of es) if (e.isIntersecting) { e.target.classList.add('settled'); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -8% 0px' });
  // A chart that grows (data-grow) waits until it is well into view, its top past the lower 40% of the screen, so its
  // bars grow where they are read, never while scrolled past below (PAPER1e, point 9); or until it stands whole in
  // view, so a first screen's example low on a wide screen acts without a scroll (ANIM1).
  const grow = new IntersectionObserver((es) => {
    for (const e of es) {
      if (!e.isIntersecting || (e.intersectionRatio < 0.98 && e.boundingClientRect.top > innerHeight * 0.6)) continue;
      e.target.classList.add('settled'); grow.unobserve(e.target);
    }
  }, { threshold: Array.from({ length: 21 }, (_, i) => i / 20) });
  const see = (el: Element) => (el.matches('[data-grow]') ? grow : io).observe(el);
  const watch = (root: ParentNode) => root.querySelectorAll('[data-settle]:not(.settled)').forEach(see);
  watch(document);
  // A tool page renders its result after load: what it adds is watched as it comes.
  new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n instanceof Element) { if (n.matches('[data-settle]')) see(n); watch(n); } })
    .observe(document.body, { childList: true, subtree: true });
  // A verdict lands (ANIM1, `data-land`): its glow brightens once as it first comes into view, then stays still.
  const land = new IntersectionObserver((es) => {
    for (const e of es) if (e.isIntersecting) { (e.target as HTMLElement).dataset.landed = ''; land.unobserve(e.target); }
  }, { rootMargin: '0px 0px -15% 0px' });
  const landing = (root: ParentNode) => root.querySelectorAll('[data-land]:not([data-landed])').forEach((el) => land.observe(el));
  landing(document);
  new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n instanceof Element) { if (n.matches('[data-land]:not([data-landed])')) land.observe(n); landing(n); } })
    .observe(document.body, { childList: true, subtree: true });
  document.addEventListener('focusin', (e) => {
    const r = (e.target as Element).closest?.<HTMLElement>('[data-settle]:not(.settled)');
    if (r) { r.style.transition = 'none'; r.classList.add('settled'); }
  });
}

/** The top bar steps out of the way while reading down and comes back on the way up (or when it holds the focus). */
function header() {
  const bar = document.querySelector<HTMLElement>('[data-header]');
  if (!bar) return;
  const isHome = !!bar.querySelector('[data-home-bar]');
  // Its height, for what pins under it (the DSCR's Professional strip, global.css): one row or three as the width allows.
  new ResizeObserver(() => document.documentElement.style.setProperty('--bar-h', `${bar.offsetHeight}px`)).observe(bar);
  let last = scrollY;
  addEventListener('scroll', () => {
    if (isHome) { delete bar.dataset.away; return; }
    const y = scrollY;
    if (y > last + 4 && y > 240) bar.dataset.away = '';
    else if (y < last - 4) delete bar.dataset.away;
    last = y;
  }, { passive: true });
}
