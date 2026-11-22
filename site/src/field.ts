/**
 * The field (HOME1, D-UX-115; carried to the tools' first screens by O1, Rahul's first DSCR review, point 9: "antigravity.google
 * looks alive, ours looks dead"): dashes drift in, fall and settle into ledger rows behind the words, once in view, in 2.4 s;
 * at rest without motion. Drawn only, never text; no dash comes to rest on the words or within 12 px of them (nothing
 * behind text; axe cannot see a canvas). It carries no figure: the field is the ledger's ruling, not a number.
 * Home's closing desk and each tool's opening run it; `field` returns a stop for a page that takes its canvas away.
 */
const FALL = 2400; // ms for the dashes to drift in and fall onto their rows
const ROW = 28, COL = 16; // the ledger's rows and the dashes' places along them, px
interface Dash { sx: number; sy: number; sa: number; tx: number; ty: number; c: number; d: number }

const ease = (p: number) => 1 - (1 - p) ** 3;
/** Comes to rest with a small spring: past the line by a little, then back onto it. */
const spring = (p: number) => { const c = 1.25, q = p - 1; return 1 + (c + 1) * q ** 3 + c * q ** 2; };
const clamp = (p: number) => Math.min(1, Math.max(0, p));

/** What a dash keeps clear of: the words and whatever a page marks `data-clear` (a card, a picture). */
const CLEAR = 'h1, h2, p, a, button, figure, [data-clear]';

/**
 * How a field lies. `open`: where it is emptiest, as a share of the width from the left (home's desk centres its words:
 * 0.5; a tool's opening holds them on the left). `per`: px² of field a dash (home's ink desk 2600; the light page of a
 * tool sparser, so it reads as the ledger's ruling and not as a pattern). `alpha`: how strongly the dashes are drawn.
 */
export interface FieldLie { open?: number; per?: number; alpha?: number }

/** `motion`: the `js` mark is on (Base.astro leaves it out under reduced motion). */
export function field(canvas: HTMLCanvasElement, motion: boolean, { open = 0.5, per = 2600, alpha = 0.8 }: FieldLie = {}): () => void {
  const ctx = canvas.getContext('2d'), host = canvas.parentElement;
  if (!ctx || !host) return () => undefined;
  let dashes: Dash[] = [], w = 0, h = 0, born = 0, done = !motion, frameId = 0;
  const layout = () => {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    w = r.width; h = r.height;
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const words = [...host.querySelectorAll(CLEAR)].map((el) => el.getBoundingClientRect()).filter((b) => b.width && b.height)
      .map((b) => ({ x0: b.left - r.left - 12, x1: b.right - r.left + 12, y0: b.top - r.top - 12, y1: b.bottom - r.top + 12 }));
    const free = (x: number, y: number) => !words.some((b) => x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1);
    const n = Math.round(Math.min(420, (w * h) / per)), cx = w * open, cy = h / 2, slots: { x: number; y: number }[] = [];
    const reach = Math.max(cx, w - cx);
    for (let y = ROW * 0.75; y < h - 8; y += ROW) for (let x = COL / 2; x < w - 4; x += COL) {
      const k = Math.min(1, Math.hypot((x - cx) / reach, (y - cy) / (h / 2))); // emptier where the words are
      if (free(x, y) && rnd() < 0.08 + 0.5 * k * k) slots.push({ x, y });
    }
    for (let i = slots.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [slots[i], slots[j]] = [slots[j], slots[i]]; }
    dashes = slots.slice(0, n).map(({ x, y }) => ({ tx: x, ty: y, sx: x + (rnd() - 0.5) * 60, sy: y - 50 - rnd() * 130, sa: (rnd() - 0.5) * 2.4, c: rnd() < 0.78 ? 1 : 3, d: rnd() * 0.35 }));
  };
  const frame = (t: number) => {
    const p = clamp(t / FALL), look = getComputedStyle(canvas);
    ctx.clearRect(0, 0, w, h);
    ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.globalAlpha = alpha;
    for (const c of [1, 3]) {
      ctx.strokeStyle = look.getPropertyValue(`--spark-${c}`).trim();
      ctx.beginPath();
      for (const d of dashes) {
        const q = clamp((p - d.d) / 0.65), e = ease(q), len = 5;
        if (d.c !== c || q <= 0) continue;
        const x = d.sx + (d.tx - d.sx) * e, y = d.sy + (d.ty - d.sy) * spring(q), a = d.sa * (1 - e);
        ctx.moveTo(x - Math.cos(a) * len, y - Math.sin(a) * len); ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  };
  const paint = () => frame(done ? FALL : performance.now() - born);
  const tick = () => { paint(); if (performance.now() - born < FALL) frameId = requestAnimationFrame(tick); else { done = true; paint(); } };
  layout();
  paint();
  let seen: IntersectionObserver | undefined;
  if (motion) {
    seen = new IntersectionObserver((es) => { if (es.some((x) => x.isIntersecting)) { seen?.disconnect(); born = performance.now(); frameId = requestAnimationFrame(tick); } });
    seen.observe(canvas);
  }
  let size = '';
  const sized = new ResizeObserver(() => { const r = canvas.getBoundingClientRect(), now = `${Math.round(r.width)}x${Math.round(r.height)}`; if (now === size) return; const first = !size; size = now; if (first) return; layout(); if (done) paint(); });
  sized.observe(canvas);
  const themed = new MutationObserver(() => { if (done) paint(); });
  themed.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  return () => { seen?.disconnect(); sized.disconnect(); themed.disconnect(); cancelAnimationFrame(frameId); };
}

/**
 * The halo (O1, after antigravity.google as Rahul sent it, 22-11-2026): small dashes in a ring around a tool's words, the
 * middle left empty for them, shading from ink to ledger red to marigold round the ring. They gather into the ring as it
 * comes into view, drift round for a moment and come to rest within 5 s (WCAG 2.2.2: nothing moves by itself for longer).
 * After that the ring answers the reader: it leans toward the pointer and turns with a scroll, then rests again. A dash is
 * never drawn over the words or a card (`CLEAR`), wherever the motion takes it. Under reduced motion it stands at rest,
 * and it answers nothing. It carries no figure.
 */
interface Mote { a: number; u: number; c: number; d: number; ph: number; len: number }
const GATHER = 2000, SETTLE_BY = 5000, WAKE = 1400;
export function halo(canvas: HTMLCanvasElement, motion: boolean): () => void {
  const ctx = canvas.getContext('2d'), host = canvas.parentElement;
  if (!ctx || !host) return () => undefined;
  let motes: Mote[] = [], w = 0, h = 0, cx = 0, cy = 0, rx = 1, ry = 1, words: { x0: number; x1: number; y0: number; y1: number }[] = [];
  let born = -1, spin = 0, wake = -1e9, ox = 0, oy = 0, tx = 0, ty = 0, frameId = 0, last = 0, seenNow = false;
  const layout = () => {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    w = r.width; h = r.height;
    const centre = (host.querySelector('[data-halo]') ?? host.querySelector('h1'))?.getBoundingClientRect();
    cx = centre ? centre.left - r.left + centre.width / 2 : w / 2; cy = centre ? centre.top - r.top + centre.height / 2 : h / 2;
    rx = (centre ? centre.width / 2 : w / 4) + 40; ry = (centre ? centre.height / 2 : h / 4) + 40;
    if (w < 640) rx = Math.min(rx, w / 2 - 12); // a phone: the words fill the width, so the ring keeps to the margins and gaps
    words = [...host.querySelectorAll(CLEAR)].map((el) => el.getBoundingClientRect()).filter((b) => b.width && b.height)
      .map((b) => ({ x0: b.left - r.left - 10, x1: b.right - r.left + 10, y0: b.top - r.top - 10, y1: b.bottom - r.top + 10 }));
    let seed = 11;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const n = Math.round(Math.min(520, Math.max(140, (w * h) / (w < 640 ? 900 : 2400))));
    motes = Array.from({ length: n }, () => {
      const a = rnd() * Math.PI * 2;
      // Thick by the words, thinning outward; colour by the place round the ring, a little mixed at the seams.
      return { a, u: 1 + 1.15 * rnd() ** 1.7, c: Math.floor((a / (Math.PI * 2)) * 3 + rnd() * 0.45) % 3, d: rnd() * 0.4, ph: rnd() * 6.283, len: 2.5 + rnd() * 2.5 };
    });
  };
  const hidden = (x: number, y: number) => x < -8 || y < -8 || x > w + 8 || y > h + 8 || words.some((b) => x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1);
  /** How lively the ring is at `t`: whole while it gathers and just after a reader's move, nothing once it rests. */
  const energy = (t: number) => {
    const fromBirth = born < 0 ? 0 : t - born, a = fromBirth < GATHER ? 1 : Math.max(0, 1 - (fromBirth - GATHER) / (SETTLE_BY - GATHER));
    return Math.max(born < 0 ? 0 : a, Math.max(0, 1 - (t - wake) / WAKE));
  };
  const paint = (t: number) => {
    const look = getComputedStyle(canvas), e = motion ? energy(t) : 0;
    const p = !motion ? 1 : born < 0 ? 0 : Math.min(1, (t - born) / GATHER);
    ctx.clearRect(0, 0, w, h);
    ctx.lineWidth = 1.6; ctx.lineCap = 'round'; ctx.globalAlpha = 0.75;
    for (const c of [0, 1, 2]) {
      ctx.strokeStyle = look.getPropertyValue(`--spark-${c + 1}`).trim();
      ctx.beginPath();
      for (const m of motes) {
        const q = Math.min(1, Math.max(0, (p - m.d) / 0.6)), g = spring(q);
        if (m.c !== c || q <= 0) continue;
        const a = m.a + spin - (1 - ease(q)) * 0.5, breathe = 1 + 0.025 * e * Math.sin(t / 600 + m.ph);
        const u = (m.u + (1 - g) * 0.7) * breathe;
        const x = cx + ox * m.u + Math.cos(a) * rx * u, y = cy + oy * m.u + Math.sin(a) * ry * u;
        if (hidden(x, y)) continue;
        // Each dash lies along its radius, turned a little with the ring's swirl.
        const dir = Math.atan2(Math.sin(a) * ry, Math.cos(a) * rx) + 0.35, l = m.len;
        ctx.moveTo(x - Math.cos(dir) * l, y - Math.sin(dir) * l); ctx.lineTo(x + Math.cos(dir) * l, y + Math.sin(dir) * l);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  };
  const tick = (t: number) => {
    frameId = 0;
    const dt = last ? Math.min(64, t - last) : 16; last = t;
    const e = energy(t);
    spin += (dt / 1000) * 0.09 * e;
    ox += (tx - ox) * Math.min(1, dt / 220); oy += (ty - oy) * Math.min(1, dt / 220);
    paint(t);
    const moving = e > 0.002 || Math.abs(tx - ox) > 0.2 || Math.abs(ty - oy) > 0.2 || (born >= 0 && t - born < GATHER);
    if (moving && seenNow && !document.hidden) frameId = requestAnimationFrame(tick); else last = 0;
  };
  const run = () => { if (!frameId && seenNow) frameId = requestAnimationFrame(tick); };
  layout();
  paint(performance.now());
  const stops: (() => void)[] = [];
  const seen = new IntersectionObserver((es) => {
    seenNow = es.some((x) => x.isIntersecting);
    if (seenNow && motion && born < 0) born = performance.now();
    if (motion) run();
  });
  seen.observe(canvas);
  stops.push(() => seen.disconnect());
  if (motion) {
    // The reader's moves: the ring leans toward the pointer (a fifth of the way, 36 px at most) and turns with a scroll.
    const lean = (ev: PointerEvent) => {
      if (ev.pointerType !== 'mouse') return;
      const r = canvas.getBoundingClientRect(), k = 0.2, cap = 36;
      tx = Math.max(-cap, Math.min(cap, (ev.clientX - r.left - cx) * k)); ty = Math.max(-cap, Math.min(cap, (ev.clientY - r.top - cy) * k));
      spin += ev.movementX * 0.0006; wake = performance.now(); run();
    };
    const away = () => { tx = 0; ty = 0; wake = performance.now(); run(); };
    let lastY = scrollY;
    const scrolled = () => { spin += (scrollY - lastY) * 0.002; lastY = scrollY; wake = performance.now(); run(); };
    host.addEventListener('pointermove', lean); host.addEventListener('pointerleave', away);
    addEventListener('scroll', scrolled, { passive: true });
    stops.push(() => { host.removeEventListener('pointermove', lean); host.removeEventListener('pointerleave', away); removeEventListener('scroll', scrolled); });
  }
  let size = '';
  const sized = new ResizeObserver(() => { const r = canvas.getBoundingClientRect(), now = `${Math.round(r.width)}x${Math.round(r.height)}`; if (now === size) return; const first = !size; size = now; if (first) return; layout(); paint(performance.now()); });
  sized.observe(canvas);
  const themed = new MutationObserver(() => paint(performance.now()));
  themed.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  stops.push(() => { sized.disconnect(); themed.disconnect(); cancelAnimationFrame(frameId); });
  return () => { for (const s of stops) s(); };
}

/** Starts every field on the page that is not yet running: home's desk (`data-field="stage"`), a tool's heading
 *  (`data-field="tool"`, ToolHead.astro, as a halo). */
export function fields() {
  const motion = document.documentElement.classList.contains('js');
  for (const c of document.querySelectorAll<HTMLCanvasElement>('canvas[data-field]:not([data-running])')) {
    c.dataset.running = '';
    if (c.dataset.field === 'tool') halo(c, motion); else field(c, motion);
  }
}
