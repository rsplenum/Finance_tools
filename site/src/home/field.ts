/**
 * Home's living ground (HOME3; UX-43.18, Rahul, 10-12-2026, the third time: "it still looks nothing like the antigravity
 * animation we took inspiration from"). Read again from antigravity.google's hero, frame by frame at 1440 and 390 px
 * (10-12-2026): theirs is not a grid and not a ring of ticks. It is a loose field of specks over the whole screen; round a
 * centre that follows the pointer (and wanders by itself) the specks gather into a wide, soft ring, a third of the screen
 * across, where each grows into a short dash pointing at the centre, in colour, while far away and in the ring's hollow
 * they stay grey pin-pricks. Ripples run out through the ring, so its dashes fall into rings within the ring, and its
 * colours travel round it, blue into violet, red and yellow. Each speck trails a moment behind where it is called, so
 * the ring re-forms like a shoal when the centre moves.
 * Ours keeps that motion principle and wears our colours: the indigo of the ink, the ledger red and the marigold. Where
 * we part from them on purpose: it arrives with energy and settles to stillness within 5 s of opening or of the
 * reader's last move (WCAG 2.2.2, scripts/forbidden-checks.mjs compares `canvas[data-field]` over time), and stands
 * still under reduced motion; no speck is drawn under a word of the headline, and near it the dashes go quiet, so no
 * line ever crosses a letter. Drawn only, never text, no figure; behind every card; not printed (global.css). One frame
 * loop, asleep once still or while the tab is hidden. The speck sky (sky.ts) is every other page's; home has this
 * instead (look.ts).
 */
const REST_BY = 4200;

interface Speck { hx: number; hy: number; x: number; y: number; k: number; s: number; ph: number }

export function field() {
  const canvas = document.createElement('canvas');
  canvas.dataset.field = 'home';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.className = 'pointer-events-none fixed inset-0 -z-10 size-full';
  document.body.prepend(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const motion = document.documentElement.classList.contains('js');
  let w = 0, h = 0, R = 300, frame = 0, last = 0, wake = performance.now(), rot = 0, wave = 0, born = performance.now();
  let cx = 0, cy = 0, tx = 0, ty = 0, pointing = false;
  let dot = '', dark = false, hues: string[] = [];
  let specks: Speck[] = [];

  // The ring's colours: mostly ink-blue, with the ledger red and marigold over its top (theirs: blue with red above),
  // sampled into 48 steps so neighbours blend.
  const read = () => {
    const s = getComputedStyle(document.body);
    const v = (n: string) => s.getPropertyValue(n).trim();
    dark = document.documentElement.classList.contains('dark');
    dot = v('--ink-muted');
    const stops = [v('--link'), v('--link'), v('--margin'), v('--marigold'), v('--link'), v('--link')];
    const c = document.createElement('canvas');
    c.width = 48; c.height = 1;
    const g = c.getContext('2d');
    if (!g) { hues = stops.slice(0, 4); return; }
    const lin = g.createLinearGradient(0, 0, 48, 0);
    stops.forEach((col, i) => lin.addColorStop(i / (stops.length - 1), col));
    g.fillStyle = lin; g.fillRect(0, 0, 48, 1);
    const px = g.getImageData(0, 0, 48, 1).data;
    hues = Array.from({ length: 48 }, (_, i) => `rgb(${px[i * 4]},${px[i * 4 + 1]},${px[i * 4 + 2]})`);
  };
  const phone = () => w < 640;
  // Where the ring rests: round the headline, so its words stand in the ring's hollow as theirs do; as the page scrolls
  // it rises with the headline, then stays near the top of the screen.
  const rest = (): [number, number] => {
    const hl = [...document.querySelectorAll('[data-hl]')].map((n) => n.getBoundingClientRect()).find((q) => q.width > 0);
    if (!hl) return [w * 0.5, h * 0.4];
    return [hl.left + hl.width / 2, Math.max(h * 0.12, hl.top + hl.height / 2)];
  };
  const layout = () => {
    const dpr = Math.min(2, devicePixelRatio || 1);
    w = innerWidth; h = innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    R = phone() ? Math.max(170, w * 0.62) :Math.max(220, Math.min(w, h * 1.5) * 0.33);
    // A loose field: a jittered grid, so no row or column shows, about one speck to every 31 px square (25 on a phone).
    const gap = phone() ? 25 : 31;
    let seed = 11;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const was = specks;
    specks = [];
    for (let y = -gap; y < h + gap; y += gap) for (let x = -gap; x < w + gap; x += gap) {
      const hx = x + rnd() * gap, hy = y + rnd() * gap;
      specks.push({ hx, hy, x: hx, y: hy, k: 0.07 + rnd() * 0.09, s: 0.75 + rnd() * 0.5, ph: rnd() * 6.283 });
    }
    if (was.length === specks.length) specks.forEach((p, i) => { p.x = was[i].x; p.y = was[i].y; });
    [tx, ty] = pointing ? [tx, ty] : rest();
  };

  const energy = (t: number) => { const e = Math.max(0, 1 - (t - wake) / REST_BY); return e * e * (3 - 2 * e); };
  // Where a speck is called: out along its line from the centre by the ripple, and a little round it while awake.
  const target = (p: Speck, e: number, r: number, W: number): [number, number, number, number, number] => {
    const dx = p.hx - cx, dy = p.hy - cy, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
    const band = Math.exp(-(((d - r) / W) ** 2));
    const ripple = band * (9 + 7 * e) * Math.sin(d * (6.283 / (r * 0.17)) - wave + p.ph * 0.1);
    // The hollow: specks near the centre are pushed out a little, so the ring reads open in the middle.
    const hollow = d < r * 0.62 ? (1 - d / (r * 0.62)) ** 2 * r * 0.16 : 0;
    const swirl = band * e * 9 * Math.sin(p.ph + wave * 0.5);
    const m = ripple + hollow;
    return [p.hx + ux * m - uy * swirl, p.hy + uy * m + ux * swirl, ux, uy, band];
  };

  /** Paints the field at time t, each speck moving k frames toward its place (0: straight to it). */
  const paint = (t: number, k: number) => {
    const e = energy(t);
    ctx.clearRect(0, 0, w, h);
    // On opening the ring arrives wide and draws in to its size.
    const open = motion ? Math.max(0, 1 - (t - born) / 2200) : 0;
    const r = R * (1 + 0.5 * open * open), W = r * 0.36;
    // The headline's words, line by line, with a little room: nothing is drawn under them; inside the headline's block
    // the dashes stay small and faint.
    const words: DOMRect[] = [];
    const blocks: DOMRect[] = [];
    for (const hl of document.querySelectorAll('[data-hl]')) {
      const box = hl.getBoundingClientRect();
      if (box.bottom < 0 || box.top > h) continue;
      blocks.push(new DOMRect(box.left - 12, box.top - 12, box.width + 24, box.height + 24));
      const range = document.createRange();
      range.selectNodeContents(hl);
      for (const q of range.getClientRects()) if (q.width > 1) words.push(new DOMRect(q.left - 5, q.top - 3, q.width + 10, q.height + 6));
    }
    const inside = (qs: DOMRect[], x: number, y: number) => qs.some((q) => x >= q.left && x <= q.right && y >= q.top && y <= q.bottom);
    // The specks, sorted into one path for each colour and strength.
    const paths = new Map<number, Path2D>();
    const add = (key: number) => { let p = paths.get(key); if (!p) { p = new Path2D(); paths.set(key, p); } return p; };
    const pins = new Path2D();
    let moving = false;
    for (const p of specks) {
      const [gx, gy, ux, uy, band] = target(p, e, r, W);
      if (!k) { p.x = gx; p.y = gy; } else {
        const f = 1 - (1 - p.k) ** k;
        p.x += (gx - p.x) * f; p.y += (gy - p.y) * f;
        if (Math.abs(gx - p.x) + Math.abs(gy - p.y) > 0.08) moving = true;
      }
      if (p.x < -8 || p.x > w + 8 || p.y < -8 || p.y > h + 8) continue;
      if (inside(words, p.x, p.y)) continue;
      const quiet = inside(blocks, p.x, p.y);
      const b = quiet ? band * 0.55 : band;
      if (b < 0.1) { pins.rect(p.x - 0.6, p.y - 0.6, 1.2, 1.2); continue; }
      // A dash pointing at the centre, longer and stronger where the ring runs, breathing while awake.
      const len = (0.8 + b * (3.6 + 1.8 * e * (0.5 + 0.5 * Math.sin(p.ph + wave)))) * p.s;
      const a = (((Math.atan2(uy, ux) / 6.283 + 0.5 + rot + Math.hypot(p.hx - cx, p.hy - cy) / (r * 5)) % 1) + 1) % 1;
      const hue = Math.floor(a * hues.length) % hues.length, strong = b > 0.62 ? 2 : b > 0.3 ? 1 : 0;
      const path = add(hue * 3 + strong);
      path.moveTo(p.x - ux * len * 0.5, p.y - uy * len * 0.5);
      path.lineTo(p.x + ux * len * 0.5, p.y + uy * len * 0.5);
    }
    ctx.fillStyle = dot;
    ctx.globalAlpha = dark ? 0.32 : 0.3;
    ctx.fill(pins);
    ctx.lineCap = 'round';
    for (const [key, path] of paths) {
      const strong = key % 3;
      ctx.strokeStyle = hues[(key - strong) / 3] ?? dot;
      ctx.lineWidth = [1.5, 2, 2.5][strong] * (phone() ? 0.9 : 1);
      ctx.globalAlpha = (dark ? [0.45, 0.7, 0.9] : [0.5, 0.76, 0.96])[strong];
      ctx.stroke(path);
    }
    ctx.globalAlpha = 1;
    return moving || e > 0 || open > 0;
  };

  const tick = (t: number) => {
    frame = 0;
    const dt = last ? Math.min(48, t - last) : 16;
    const k = dt / 16, e = energy(t);
    // The centre trails the pointer, or drifts home; while awake and left alone it wanders a little round its place.
    const f = 1 - (1 - (pointing ? 0.09 : 0.035)) ** k;
    const roam = pointing ? 0 : e;
    const [ax, ay] = [tx + Math.sin(t * 0.00063) * w * 0.035 * roam, ty + Math.cos(t * 0.00081) * h * 0.04 * roam];
    cx += (ax - cx) * f; cy += (ay - cy) * f;
    rot += 0.00006 * dt * e;
    wave += 0.0042 * dt * e;
    const busy = paint(t, k) || Math.abs(ax - cx) + Math.abs(ay - cy) > 0.3;
    last = t;
    if (!busy) { cx = ax; cy = ay; paint(t, 0); last = 0; return; }
    if (!document.hidden) frame = requestAnimationFrame(tick); else last = 0;
  };
  const run = () => { if (motion && !frame) frame = requestAnimationFrame(tick); };

  read(); layout();
  if (motion) {
    // It arrives from the right, the specks still where they lie, and gathers as it comes.
    cx = w + R * 0.6; cy = ty + h * 0.08;
    paint(performance.now(), 0);
    for (const p of specks) { p.x = p.hx; p.y = p.hy; }
  } else { cx = tx; cy = ty; born = -1e9; paint(performance.now(), 0); }
  run();
  // The headline settles once its font arrives: the ring's place follows it.
  document.fonts?.ready.then(() => {
    if (pointing) return;
    [tx, ty] = rest();
    if (!motion) { cx = tx; cy = ty; paint(performance.now(), 0); } else run();
  });

  if (motion) {
    const go = (x: number, y: number) => { pointing = true; tx = x; ty = y; wake = performance.now(); run(); };
    addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') go(e.clientX, e.clientY); }, { passive: true });
    addEventListener('pointerdown', (e) => go(e.clientX, e.clientY), { passive: true });
    // The pointer gone (out of the window, or a finger lifted): the ring drifts back to its place.
    const home = () => { pointing = false; [tx, ty] = rest(); wake = performance.now(); run(); };
    document.documentElement.addEventListener('pointerleave', home);
    addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') home(); }, { passive: true });
    let lastY = scrollY;
    addEventListener('scroll', () => {
      // A scroll turns the ring's colours with it and carries it up with the headline.
      const dy = scrollY - lastY; lastY = scrollY;
      rot += dy * 0.0004;
      if (!pointing) [tx, ty] = rest();
      wake = performance.now(); run();
    }, { passive: true });
    document.addEventListener('visibilitychange', run);
  }
  let wide = innerWidth;
  addEventListener('resize', () => {
    const was = wide; wide = innerWidth;
    layout();
    if (!motion || was !== innerWidth) { cx = tx; cy = ty; }
    paint(performance.now(), 0); run();
  });
  new MutationObserver(() => { read(); if (!frame) paint(performance.now(), 0); }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
}
