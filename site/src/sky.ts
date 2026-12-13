/**
 * The page's sky (D-8 point 2, after antigravity.google as Rahul filmed it on 23-11-2026: "the nebula or plasma like
 * moving dotted starfield in the background is very subtly done; cursor or touch induces it even more"). Tiny specks in
 * the new look's colours lie across the whole page behind everything, drifting on a slow current. A pointer or a finger
 * stirs the specks near it, and a scroll sets them all moving a little. Every speck is a dot, faint (Rahul, 23-11-2026: "dots
 * not dashes, and it is subtle"), and while awake the current carries them gently upward, the lift of the name Antigravity
 * stands for: rising free of what holds things down. Nothing moves by itself for long (WCAG 2.2.2):
 * the drift slows to rest within 5 s of the page opening and of the reader's last move. Under reduced motion they stand
 * still. They are drawn only, never text, and carry no figure; cards and the top bar sit over them.
 * The home only, and never behind a word (D23, Rahul 13-12-2026, UXR1): a speck under a line of text is left unpainted.
 */
/** What a speck never sits behind: the words, buttons and pictures of the page. */
const WORDS = 'main :is(h1, h2, h3, h4, p, li, dt, dd, figcaption, blockquote, a, button, img, svg, figure, [data-paper])';
const PAD = 6;
interface Speck { x: number; y: number; vx: number; vy: number; c: number; r: number; a: number }
/** LIFT: the upward pull while awake, as a share of the current's speed. */
const REST_BY = 5000, STIR_FOR = 2600, REACH = 130, LIFT = 0.55;

export function sky() {
  const canvas = document.createElement('canvas');
  canvas.dataset.sky = '';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.className = 'pointer-events-none fixed inset-0 -z-10 size-full';
  document.body.prepend(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const motion = document.documentElement.classList.contains('js');
  let specks: Speck[] = [], w = 0, h = 0, frame = 0, last = 0, wake = performance.now(), px = -1e4, py = -1e4, push = 0;
  let colours: string[] = [];
  const read = () => { const s = getComputedStyle(document.body); colours = ['--spark-1', '--spark-2', '--spark-3', '--ink-muted'].map((v) => s.getPropertyValue(v).trim()); };
  const layout = () => {
    const dpr = Math.min(2, devicePixelRatio || 1);
    w = innerWidth; h = innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const n = Math.round(Math.min(560, (w * h) / (w < 640 ? 2400 : 2800)));
    specks = Array.from({ length: n }, () => ({
      x: rnd() * w, y: rnd() * h, vx: 0, vy: 0, c: Math.floor(rnd() * 4), r: 0.45 + rnd() * 0.55, a: 0.14 + rnd() * 0.26,
    }));
  };
  // The current: a slow field of turning eddies, so neighbours drift together like a plasma, never in lock step.
  const flow = (x: number, y: number, t: number) => {
    const a = Math.sin(x * 0.006 + t * 0.00011) + Math.cos(y * 0.007 - t * 0.00013) + Math.sin((x + y) * 0.003 + t * 0.00007);
    return [Math.cos(a * 1.6), Math.sin(a * 1.6)];
  };
  const energy = (t: number) => Math.max(0, 1 - (t - wake) / (t - wake < STIR_FOR ? STIR_FOR : REST_BY));
  let words: Element[] = [];
  const paint = () => {
    ctx.clearRect(0, 0, w, h);
    const keep: DOMRect[] = [];
    for (const el of words) { const r = el.getBoundingClientRect(); if (r.bottom > -PAD && r.top < h + PAD && r.width && r.height) keep.push(r); }
    const behind = (x: number, y: number) => keep.some((r) => x > r.left - PAD && x < r.right + PAD && y > r.top - PAD && y < r.bottom + PAD);
    for (let c = 0; c < 4; c++) {
      ctx.fillStyle = colours[c];
      for (const s of specks) {
        if (s.c !== c || behind(s.x, s.y)) continue;
        ctx.globalAlpha = s.a * (c === 3 ? 0.6 : 1);
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.2832); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  };
  const tick = (t: number) => {
    frame = 0;
    const dt = last ? Math.min(48, t - last) : 16; last = t;
    const e = energy(t), k = dt / 16;
    for (const s of specks) {
      const [fx, fy] = flow(s.x, s.y, t);
      s.vx += (fx * 0.35 * e - s.vx) * 0.04 * k; s.vy += ((fy - LIFT) * 0.35 * e - s.vy) * 0.04 * k;
      // The pointer's eddy: specks near it are pushed aside and turned round it.
      const dx = s.x - px, dy = s.y - py, d = Math.hypot(dx, dy);
      if (push > 0.01 && d < REACH && d > 0.1) {
        const f = (1 - d / REACH) ** 2 * push * 1.8;
        s.vx += ((dx / d) * 0.6 - (dy / d)) * f * 0.25 * k; s.vy += ((dy / d) * 0.6 + (dx / d)) * f * 0.25 * k;
      }
      s.x += s.vx * k; s.y += s.vy * k;
      if (s.x < -4) s.x += w + 8; else if (s.x > w + 4) s.x -= w + 8;
      if (s.y < -4) s.y += h + 8; else if (s.y > h + 4) s.y -= h + 8;
    }
    push *= 0.92 ** k;
    paint();
    const still = e < 0.003 && push < 0.01 && specks.every((s) => Math.abs(s.vx) + Math.abs(s.vy) < 0.01);
    if (!still && !document.hidden) frame = requestAnimationFrame(tick); else last = 0;
  };
  const run = () => { if (motion && !frame) frame = requestAnimationFrame(tick); };
  words = [...document.querySelectorAll(WORDS)];
  read(); layout(); paint(); run();
  if (motion) {
    const stir = (x: number, y: number) => { px = x; py = y; push = 1; wake = performance.now(); run(); };
    addEventListener('pointermove', (e) => stir(e.clientX, e.clientY), { passive: true });
    addEventListener('pointerdown', (e) => stir(e.clientX, e.clientY), { passive: true });
    let lastY = scrollY;
    addEventListener('scroll', () => {
      // A scroll carries the sky a little against it, for depth, and wakes the current.
      const dy = (scrollY - lastY) * 0.12; lastY = scrollY;
      for (const s of specks) s.y -= dy * (0.5 + s.r * 0.5);
      wake = performance.now(); run(); if (!frame) paint();
    }, { passive: true });
    document.addEventListener('visibilitychange', run);
  } else addEventListener('scroll', () => paint(), { passive: true }); // still specks, kept out from under the words as they scroll
  let size = `${innerWidth}x${innerHeight}`;
  addEventListener('resize', () => {
    // A phone's bar sliding away changes only the height a little: keep the specks where they are.
    const now = `${innerWidth}x${innerHeight}`, wide = Number(size.split('x')[0]) !== innerWidth;
    size = now;
    if (wide) layout(); else { const dpr = Math.min(2, devicePixelRatio || 1); h = innerHeight; canvas.height = Math.round(h * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    paint();
  });
  new MutationObserver(() => { read(); paint(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
}
