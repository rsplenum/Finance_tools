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

/** Starts every field on the page that is not yet running: home's desk (`data-field="stage"`). */
export function fields() {
  const motion = document.documentElement.classList.contains('js');
  for (const c of document.querySelectorAll<HTMLCanvasElement>('canvas[data-field]:not([data-running])')) {
    c.dataset.running = '';
    field(c, motion);
  }
}
