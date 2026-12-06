/**
 * Home's living ground (HOME3; Rahul, 06-12-2026, UX-20.15: antigravity.google's background, "I want this kind of effect
 * but not the same, something inspired but unique"; "background on home page only"). Theirs is a cloud of coloured dashes
 * that gathers round the pointer: it says "a field you move". Ours is ledger paper: a faint grid of dots, ruled and
 * still, the ground every figure on this site is worked on. Where the reader is (the pointer, a finger, or the scroll),
 * the dots near a ring turn into short ticks laid round it, as the ticks of a dial, coloured from the new look's sparks
 * and marigold, and lean a little outward: the paper reading the hand over it. The ring breathes and its colours run
 * round it while the reader moves; within 4 s of the last move it settles where it is and stands still (WCAG 2.2.2,
 * scripts/forbidden-checks.mjs compares `canvas[data-field]` over time). On opening it drifts in from the right to rest
 * beside the headline. The ticks keep off the headline's words (the dots under a word are not drawn), so no line ever
 * runs through a letter. Under reduced motion it is drawn once, at rest. Drawn only, never text, no figure; behind every
 * card; not printed (global.css). The speck sky (sky.ts) is every other page's; home has this instead (look.ts).
 */
const REST_BY = 3800;

export function field() {
  const canvas = document.createElement('canvas');
  canvas.dataset.field = 'home';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.className = 'pointer-events-none fixed inset-0 -z-10 size-full';
  document.body.prepend(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const motion = document.documentElement.classList.contains('js');
  let w = 0, h = 0, gap = 26, R = 160, frame = 0, last = 0, wake = performance.now(), rot = 0, lift = 0;
  let lx = 0, ly = 0, tx = 0, ty = 0, pointing = false;
  let dot = '', dark = false, hues: string[] = [];

  // The ring's colours: the sparks and marigold round a circle, sampled into 48 steps so neighbours blend.
  const read = () => {
    const s = getComputedStyle(document.body);
    const v = (n: string) => s.getPropertyValue(n).trim();
    dark = document.documentElement.classList.contains('dark');
    dot = v('--ink-muted');
    const stops = [v('--spark-1'), v('--spark-2'), v('--spark-3'), v('--marigold'), v('--spark-1')];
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
  const rest = () => {
    const phone = w < 640;
    return [w * (phone ? 0.84 : 0.83), h * (phone ? 0.16 : 0.4) - lift];
  };
  const layout = () => {
    const dpr = Math.min(2, devicePixelRatio || 1);
    w = innerWidth; h = innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    gap = w < 640 ? 22 : 26;
    R = Math.max(84, Math.min(172, Math.min(w, h) * 0.18 + 36));
    [tx, ty] = pointing ? [tx, ty] : rest();
  };

  const energy = (t: number) => Math.max(0, 1 - (t - wake) / REST_BY);
  const paint = (t: number) => {
    const e = energy(t);
    ctx.clearRect(0, 0, w, h);
    const r = R * (1 + 0.05 * e * Math.sin(t * 0.0021));
    const W = R * 0.32, reach = r + W * 2.6;
    // The headline's words, line by line, with a little room: nothing is drawn under them.
    const words: DOMRect[] = [];
    for (const hl of document.querySelectorAll('[data-hl]')) {
      const box = hl.getBoundingClientRect();
      if (box.bottom < 0 || box.top > h) continue;
      const range = document.createRange();
      range.selectNodeContents(hl);
      for (const q of range.getClientRects()) if (q.width > 1) words.push(new DOMRect(q.left - 4, q.top - 2, q.width + 8, q.height + 4));
    }
    const under = (x: number, y: number) => words.some((q) => x >= q.left && x <= q.right && y >= q.top && y <= q.bottom);
    const ox = ((w % gap) + gap) / 2, oy = ((h % gap) + gap) / 2;
    // The paper: one faint dot at every crossing away from the ring.
    ctx.fillStyle = dot;
    ctx.globalAlpha = dark ? 0.2 : 0.16;
    ctx.beginPath();
    const ticks: [number, number, number, number, number][] = [];
    for (let y = oy; y < h; y += gap) {
      for (let x = ox; x < w; x += gap) {
        const dx = x - lx, dy = y - ly, d = Math.hypot(dx, dy);
        const band = d < reach ? Math.exp(-(((d - r) / W) ** 2)) : 0;
        if (under(x, y)) continue;
        if (band < 0.06) { ctx.rect(x - 0.75, y - 0.75, 1.5, 1.5); continue; }
        ticks.push([x, y, dx, dy, band]);
      }
    }
    ctx.fill();
    // The ring: each crossing near it a tick laid round the centre, leaning outward, longer and stronger where the
    // ring runs, a slow wave travelling round it while the reader moves.
    ctx.lineCap = 'round';
    ctx.lineWidth = w < 640 ? 1.4 : 1.6;
    for (const [x, y, dx, dy, band] of ticks) {
      const d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, a = Math.atan2(dy, dx);
      const wave = 1 + 0.35 * e * Math.sin(a * 3 - t * 0.003);
      const len = (1.5 + band * 8.5) * wave, push = band * (5 + 3 * e);
      const cx = x + ux * push, cy = y + uy * push;
      if (under(cx, cy)) continue;
      const at = (((a / (Math.PI * 2) + 0.5 + rot) % 1) + 1) % 1;
      ctx.strokeStyle = hues[Math.floor(at * hues.length) % hues.length] ?? dot;
      ctx.globalAlpha = Math.min(0.62, (dark ? 0.18 : 0.16) + band * (dark ? 0.5 : 0.56));
      ctx.beginPath();
      ctx.moveTo(cx + uy * len * 0.5, cy - ux * len * 0.5);
      ctx.lineTo(cx - uy * len * 0.5, cy + ux * len * 0.5);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  };
  const tick = (t: number) => {
    frame = 0;
    const dt = last ? Math.min(48, t - last) : 16; last = t;
    const k = dt / 16, e = energy(t);
    const f = 1 - (1 - (pointing ? 0.12 : 0.045)) ** k;
    lx += (tx - lx) * f; ly += (ty - ly) * f;
    rot += 0.00009 * dt * e;
    paint(t);
    const still = e <= 0 && Math.abs(tx - lx) + Math.abs(ty - ly) < 0.3;
    if (still) { lx = tx; ly = ty; paint(t); last = 0; return; }
    if (!document.hidden) frame = requestAnimationFrame(tick); else last = 0;
  };
  const run = () => { if (motion && !frame) frame = requestAnimationFrame(tick); };

  read(); layout();
  if (motion) { lx = w + R * 1.4; ly = ty - h * 0.12; } else { lx = tx; ly = ty; }
  paint(performance.now()); run();

  if (motion) {
    const go = (x: number, y: number) => { pointing = true; tx = x; ty = y; wake = performance.now(); run(); };
    addEventListener('pointermove', (e) => go(e.clientX, e.clientY), { passive: true });
    addEventListener('pointerdown', (e) => go(e.clientX, e.clientY), { passive: true });
    // The pointer gone (out of the window, or a finger lifted): the ring goes back to rest beside the headline.
    const home = () => { pointing = false; [tx, ty] = rest(); wake = performance.now(); run(); };
    document.documentElement.addEventListener('pointerleave', home);
    addEventListener('pointerup', (e) => { if (e.pointerType === 'touch') home(); }, { passive: true });
    let lastY = scrollY;
    addEventListener('scroll', () => {
      // A scroll turns the ring's colours with it and lifts its resting place a little, for depth.
      const dy = scrollY - lastY; lastY = scrollY;
      rot += dy * 0.0006;
      lift = Math.min(h * 0.18, Math.max(0, scrollY * 0.2));
      if (!pointing) [tx, ty] = rest();
      wake = performance.now(); run();
    }, { passive: true });
    document.addEventListener('visibilitychange', run);
  }
  let wide = innerWidth;
  addEventListener('resize', () => {
    const was = wide; wide = innerWidth;
    layout();
    if (!motion || was !== innerWidth) { lx = tx; ly = ty; }
    paint(performance.now()); run();
  });
  new MutationObserver(() => { read(); paint(performance.now()); }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
}
