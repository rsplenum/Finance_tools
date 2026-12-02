/**
 * Home's one clock (HOME1, Rahul's demo 7a's `loop7`): a single animation frame loop, woken by the reader (a scroll, a
 * resize, the pointer) and asleep again once every value has settled, so nothing moves unless the reader does.
 * - `--p` on each `[data-scroll]` (the headlines): how far the reader has scrolled it into view, eased in once over 1.4 s
 *   when it first shows, smoothed, and run back as the reader scrolls up.
 * - `--fp` on each `[data-f]` (a tile, an open tile): its film's time, 0 to 1 over 2.6 s, played while the pointer is on
 *   it (on a touch screen while the tile is in the middle of the screen), then resting at 1, its last frame.
 * Under reduced motion Base.astro leaves out the `js` mark: nothing here runs, and every value stays at 1 (home.css).
 * Also here: pointing at a phrase lifts its tile, and a phrase or a tile opens its tile in place (`openTiles`).
 */
const clamp = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const ease = (x: number) => 1 - (1 - x) ** 3;
const FILM_MS = 2600;

interface Scroll { el: HTMLElement; p: number | null; shown: number; out: string }
interface Reel { el: HTMLElement; f: number; start: number | null; done: boolean; out: string }

export function homeClock() {
  if (!document.documentElement.classList.contains('js')) return;
  const scrolls: Scroll[] = [...document.querySelectorAll<HTMLElement>('[data-scroll]')].map((el) => ({ el, p: null, shown: -1, out: '' }));
  const reels: Reel[] = [...document.querySelectorAll<HTMLElement>('[data-f]')].map((el) => ({ el, f: 1, start: null, done: false, out: '1' }));
  const touch = matchMedia('(hover: none)').matches;
  let pointed: HTMLElement | null = null, raf = 0, last = 0;

  const tick = (now: number) => {
    raf = 0;
    const vh = innerHeight || 800, dt = last ? Math.min(64, now - last) : 16.67, k = 1 - 0.82 ** (dt / 16.67);
    last = now;
    let busy = false;
    for (const s of scrolls) {
      const r = s.el.getBoundingClientRect();
      let t = clamp((vh * 0.96 - r.top) / (vh * 0.62));
      if (s.shown < 0) s.shown = r.top < vh ? now : 0;
      if (s.shown) { const e = ease(clamp((now - s.shown - 150) / 1400)); if (e < 1) busy = true; t = Math.min(t, e); }
      s.p = s.p === null ? 0 : s.p + (t - s.p) * k;
      if (Math.abs(s.p - t) < 0.0008) s.p = t; else busy = true;
      const v = s.p.toFixed(3);
      if (v !== s.out) { s.out = v; s.el.style.setProperty('--p', v); }
    }
    for (const f of reels) {
      if (f.el.hidden) continue;
      let go = pointed === f.el;
      if (touch) { const r = f.el.getBoundingClientRect(); go = r.top < vh * 0.8 && r.bottom > vh * 0.2; }
      if (f.start !== null) {
        f.f = clamp((now - f.start) / FILM_MS);
        if (f.f >= 1) { f.f = 1; f.start = null; f.done = go; } else busy = true;
      } else if (go && !f.done) { f.start = now; f.f = 0; busy = true; }
      if (!go) f.done = false;
      const v = f.f.toFixed(3);
      if (v !== f.out) { f.out = v; f.el.style.setProperty('--fp', v); }
    }
    if (busy) wake();
    else last = 0;
  };
  const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };

  addEventListener('scroll', wake, { passive: true });
  addEventListener('resize', wake, { passive: true });
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const f = (e.target as Element | null)?.closest<HTMLElement>('[data-f]') ?? null;
    if (f !== pointed) { pointed = f; wake(); }
  }, { passive: true });
  document.addEventListener('pointerleave', () => { pointed = null; wake(); });
  // A tile that opens starts its film from the top.
  document.addEventListener('tile:open', (e) => {
    const el = (e as CustomEvent<HTMLElement>).detail, f = reels.find((r) => r.el === el);
    if (f) { f.start = performance.now(); f.f = 0; f.done = false; }
    wake();
  });
  wake();
}

/** Pointing at a phrase dims the others and lifts its tile; a phrase or a closed tile opens the tile in place, the whole
 *  width, and its close button (or Escape) closes it, focus going back where it came from. */
export function openTiles() {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tile = (id: string) => document.querySelector<HTMLElement>(`[data-tile="${id}"]`);
  const panel = (id: string) => document.querySelector<HTMLElement>(`[data-panel="${id}"]`);
  let open: string | null = null, back: HTMLElement | null = null;

  // The swap runs inside a view transition where there is one; what follows it (focus, the scroll) waits until it has run.
  const swap = (fn: () => void, after: () => void) => {
    const vt = (document as Document & { startViewTransition?: (cb: () => void) => { updateCallbackDone: Promise<void> } }).startViewTransition;
    if (vt && !reduce) vt.call(document, fn).updateCallbackDone.then(after, after); else { fn(); after(); }
  };
  const show = (id: string | null, from: HTMLElement | null, then?: () => void) => {
    if (id === open) return;
    lift(null);
    swap(() => {
      if (open) { tile(open)!.hidden = false; panel(open)!.hidden = true; tile(open)!.setAttribute('aria-expanded', 'false'); }
      open = id;
      if (!id) return;
      const t = tile(id)!, p = panel(id)!;
      t.hidden = true; p.hidden = false; t.setAttribute('aria-expanded', 'true');
      document.dispatchEvent(new CustomEvent('tile:open', { detail: p }));
    }, () => {
      if (!id) { then?.(); return; }
      const p = panel(id)!;
      p.focus({ preventScroll: true });
      const r = p.getBoundingClientRect();
      if (r.top < 0 || r.top > innerHeight * 0.4) p.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    });
    if (id) back = from;
  };
  const close = () => {
    const was = open;
    show(null, null, () => {
      const to = back && back.isConnected && !back.hidden ? back : was ? tile(was) : null;
      to?.focus({ preventScroll: false });
    });
  };

  // Lifting: the hovered phrase's tile rises, the other phrases dim (7a's hov7).
  const lift = (ph: HTMLElement | null) => {
    for (const hl of document.querySelectorAll<HTMLElement>('[data-hl]')) {
      const mine = !!ph && hl.contains(ph);
      hl.toggleAttribute('data-hover', mine);
      for (const x of hl.querySelectorAll('.hl-ph')) x.toggleAttribute('data-on', mine && x === ph);
    }
    const id = ph?.dataset.to;
    for (const t of document.querySelectorAll<HTMLElement>('[data-tile]')) t.toggleAttribute('data-lift', !!id && t.dataset.tile === id);
  };

  for (const ph of document.querySelectorAll<HTMLElement>('[data-hl] .hl-ph')) {
    ph.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') lift(ph); });
    ph.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') lift(null); });
  }
  for (const a of document.querySelectorAll<HTMLAnchorElement>('[data-hl] a[data-to]')) {
    a.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      e.preventDefault();
      show(a.dataset.to!, a);
    });
  }
  for (const t of document.querySelectorAll<HTMLAnchorElement>('a[data-tile]')) {
    // With script a tile is a button that opens in place; its one link to the tool is inside the open tile.
    t.setAttribute('role', 'button');
    t.setAttribute('aria-expanded', 'false');
    const go = (e: Event) => { e.preventDefault(); show(t.dataset.tile!, t); };
    t.addEventListener('click', (e) => { if (!(e.metaKey || e.ctrlKey || e.shiftKey)) go(e); });
    t.addEventListener('keydown', (e) => { if (e.key === ' ') go(e); });
  }
  for (const p of document.querySelectorAll<HTMLElement>('[data-panel]')) p.tabIndex = -1;
  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-close]')) b.addEventListener('click', close);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) close(); });
}
