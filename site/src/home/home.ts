/**
 * Home's motion (HOME1b, D-UX-115; docs/archive/DESIGN-MOTION.md): draw, settle, pulse, stagger and type, each run once.
 * - The hero's "how it works" (How.astro) plays on each visit: the boxes settle one after another, the lines draw, and one
 *   marigold pulse runs from your answers to the papers, all within 2.7 s.
 * - Each tool's scene in look C (Scene.astro, scene.ts; HOME1d, HOME1e) loads after the page and plays its five beats once
 *   when it first comes into view, within 32.5 s; without motion it only draws its wires, finished.
 * - The closing desk's dashes fall onto their rows once, as it comes into view (`field`, shared with the tools' openings).
 * SVG strokes take the Web Animations API, since a class-triggered transition leaves them where they began (GOTCHAS,
 * AG3). Under reduced motion Base.astro leaves out the `js` mark, and nothing here runs: everything stands finished.
 */
import { fields } from '../field';

export function start() {
  const motion = document.documentElement.classList.contains('js');
  fields();
  scenes(motion);
  if (!motion) return;
  for (const h of document.querySelectorAll<HTMLElement>('[data-how]')) how(h);
}

const OUT = 'cubic-bezier(0.2, 0.7, 0.3, 1)';

// ---- The diagram ----

/** A run of animations that ends in the HTML's own state: once all are over (or cut short), each is dropped. */
function run(host: HTMLElement) {
  const anims: Animation[] = [], stops: (() => void)[] = [];
  let over = false;
  const end = () => {
    if (over) return;
    over = true;
    host.setAttribute('data-played', '');
    for (const s of stops) s();
    for (const a of anims) a.cancel();
  };
  const add = (el: Element, keys: Keyframe[], at: number, ms: number, easing = OUT) => {
    const a = el.animate(keys, { delay: at, duration: ms, easing, fill: 'both' });
    anims.push(a);
    return a;
  };
  const settled = () => Promise.all(anims.map((a) => a.finished)).then(end, () => undefined);
  return { add, end, settled, stops };
}

/** Settle: a block arrives from a little above with a small overshoot, then rests (DESIGN-MOTION). */
const SETTLE: Keyframe[] = [{ opacity: 0, transform: 'translateY(-12px)' }, { opacity: 1, transform: 'translateY(3px)', offset: 0.7 }, { opacity: 1, transform: 'none' }];

// ---- The hero's "how it works" ----

/** Plays the diagram once: the boxes settle in turn, the lines draw, the pulse runs (2.7 s). */
function how(host: HTMLElement) {
  const r = run(host);
  for (const svg of host.querySelectorAll('svg')) {
    const [a, b, c] = svg.querySelectorAll('[data-box]'), lines = svg.querySelectorAll('[data-draw]'), pulse = svg.querySelector<SVGElement>('[data-pulse]');
    const draw = (el: Element, at: number, ms: number) => r.add(el, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], at, ms);
    for (const el of [a, b, c]) (el as SVGElement).style.transformBox = 'fill-box';
    r.add(a, SETTLE, 0, 600);
    draw(lines[0], 300, 600); draw(lines[1], 850, 150);
    r.add(b, SETTLE, 800, 600);
    draw(lines[2], 1100, 600); draw(lines[3], 1650, 150);
    if (pulse) {
      const [x, y] = (pulse.dataset.to ?? '0,0').split(',').map(Number);
      r.add(pulse, [{ opacity: 1, transform: 'none' }, { opacity: 1, transform: `translate(${x}px, ${y}px)`, offset: 0.92 }, { opacity: 0, transform: `translate(${x}px, ${y}px)` }], 1500, 800, 'ease-in-out');
    }
    r.add(c, SETTLE, 2100, 600);
  }
  void r.settled();
}

/** Below 1024 px a scene is one frame that fits the screen under the header (HOME1f, D-UX-255): its canvas, of one size, is
 *  scaled to the frame (--k), and a layer taller than its place is scaled down to fit it (--fit, which the site check holds). */
function fit(root: HTMLElement) {
  const canvas = root.querySelector<HTMLElement>('[data-canvas]'), frame = canvas?.parentElement, header = document.querySelector<HTMLElement>('[data-header]');
  if (!canvas || !frame) return;
  const layers = [...root.querySelectorAll<HTMLElement>('[data-panel], [data-doc]')], phone = matchMedia('(max-width: 1023px)');
  const set = () => {
    if (!phone.matches) { for (const k of ['--hdr', '--k']) root.style.removeProperty(k); for (const l of layers) l.style.removeProperty('--fit'); return; }
    if (header) root.style.setProperty('--hdr', `${header.offsetHeight}px`);
    root.style.setProperty('--k', String(frame.clientWidth / canvas.offsetWidth));
    for (const l of layers) l.style.setProperty('--fit', String(Math.min(1, (l.parentElement?.clientHeight ?? 0) / l.offsetHeight) || 1));
  };
  set();
  const ro = new ResizeObserver(set);
  for (const e of [root, ...layers]) ro.observe(e);
}

/** Each tool's scene: its code loads after the page, and it plays once when its top first comes into view (D-UX-125); below
 *  1024 px, where it is one frame, once three quarters of it are in view (HOME1f). Without motion it stands finished, and on a
 *  phone it waits for a tap on its play button. */
function scenes(motion: boolean) {
  const phone = matchMedia('(max-width: 1023px)').matches;
  for (const root of document.querySelectorAll<HTMLElement>('[data-scene]')) {
    fit(root);
    if (!motion) { void import('./scene').then((m) => m.scene(root).still()); continue; }
    const seen = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting && (!phone || e.intersectionRatio >= 0.75 || e.intersectionRect.height >= 0.75 * innerHeight))) return;
      seen.disconnect();
      void import('./scene').then((m) => m.scene(root).play());
    }, phone ? { threshold: [0, 0.25, 0.5, 0.6, 0.7, 0.75, 0.8, 0.9, 1] } : { rootMargin: '0px 0px -20% 0px' });
    seen.observe(root);
  }
}
