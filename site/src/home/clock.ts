/**
 * Home's one clock (HOME1; Rahul's review 1, UX-4.1: "their animation reveal is linked to scroll down"): a single
 * animation frame loop, woken by the reader (a scroll, a resize, the pointer) and asleep again once every value has
 * settled. Nothing plays on landing: every value is read from where the page is scrolled to, or from what the reader points
 * at or opens, never from the time since it loaded.
 * - `--p` on each `[data-scroll]` (the headlines), 0 to 1, in step with the scroll both ways. The hero's headline
 *   (`data-scroll="stage"`) is read as it is scrolled up the screen (UX-10: at the scroll's own pace, no longer pinned):
 *   from the top of the page to where its last line stands three-tenths of the way down the screen; the night band's as
 *   it comes up the screen. From it each tool's object in the headline is marked `data-in` once the reading head
 *   (home.css, `--h`) is past its phrase, and unmarked a little before on the way back (so a still page never flickers);
 *   the object lands and acts its answer, and drops out, on its own short clock.
 * - `--fp` on each `[data-f]`: a film's time, 0 to 1. A tile's film on a touch screen follows the tile's place on the
 *   screen (0 as it comes in at the foot, 1 by the middle), back and forth with the scroll. On a desktop it plays over
 *   2.6 s while pointed at, and an open tile's from the top when it opens; both then rest at 1, the last frame.
 * Under reduced motion Base.astro leaves out the `js` mark: nothing here runs, and every value stays at 1 (home.css).
 * Also here: pointing at a phrase lifts its tile, and a phrase or a tile opens its tile in place (`openTiles`).
 */
const clamp = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const FILM_MS = 2600;

interface Room { el: HTMLElement; i: number; on: boolean }
interface Scroll { el: HTMLElement; stage: boolean; p: number | null; out: string; lead: number; nn: number; tin: number; rooms: Room[] }
interface Reel { el: HTMLElement; tile: boolean; f: number | null; start: number | null; done: boolean; out: string }

export function homeClock() {
  if (!document.documentElement.classList.contains('js')) return;
  const scrolls: Scroll[] = [...document.querySelectorAll<HTMLElement>('[data-scroll]')].map((el) => ({
    el, stage: el.dataset.scroll === 'stage', p: null, out: '', lead: Number(el.dataset.lead) || 0, nn: Number(el.dataset.nn) || 1, tin: Number(el.dataset.tin) || 1.2,
    rooms: [...el.querySelectorAll<HTMLElement>('[data-room]')].map((r) => ({ el: r, i: Number(r.dataset.room), on: r.hasAttribute('data-in') })),
  }));
  const reels: Reel[] = [...document.querySelectorAll<HTMLElement>('[data-f]')].map((el) => ({ el, tile: el.matches('[data-tile]'), f: null, start: null, done: false, out: '' }));
  const stage = document.querySelector<HTMLElement>('[data-scroll="stage"]');
  const touch = matchMedia('(hover: none)').matches;
  let pointed: HTMLElement | null = null, raf = 0, last = 0, run = 0;

  // The first headline's run: the scroll that brings its last line to three-tenths of the way down the screen, so the line
  // being read stays in the upper part of the screen from the first word to the last, and never less than about a fifth
  // of a screen. Read once and on each resize, with every object's room open: the opened rooms can carry a word to one
  // more line, and that height is then held, so the tiles under the headline never move as the rooms open.
  const measure = () => {
    if (!stage) return;
    const was = stage.style.getPropertyValue('--p');
    stage.style.minHeight = '';
    stage.style.setProperty('--p', '1');
    const r = stage.getBoundingClientRect(), vh = innerHeight || 800;
    if (was) stage.style.setProperty('--p', was); else stage.style.removeProperty('--p');
    stage.style.minHeight = `${Math.ceil(r.height)}px`;
    run = Math.max(vh * 0.22, r.bottom + scrollY - vh * 0.3);
  };

  const tick = (now: number) => {
    raf = 0;
    const vh = innerHeight || 800, dt = last ? Math.min(64, now - last) : 16.67, k = 1 - 0.75 ** (dt / 16.67);
    last = now;
    let busy = false;
    for (const s of scrolls) {
      let t: number;
      if (s.stage && run) t = clamp(scrollY / run);
      else {
        // A band near the page's end is read by the time the page can scroll no further (UX-7.3: the short foot).
        const r = s.el.getBoundingClientRect(), left = Math.max(0, document.documentElement.scrollHeight - vh - scrollY);
        t = clamp((vh * 0.96 - r.top) / Math.max(1, Math.min(vh * 0.62, vh * 0.96 - r.top + left)));
      }
      // The first frame takes the place as it is; after that a small catch-up smooths a wheel's steps.
      s.p = s.p === null ? t : s.p + (t - s.p) * k;
      if (Math.abs(s.p - t) < 0.0008) s.p = t; else busy = true;
      const v = s.p.toFixed(3);
      if (v !== s.out) { s.out = v; s.el.style.setProperty('--p', v); }
      const h = s.lead + s.p * (s.nn - s.lead);
      for (const r of s.rooms) {
        const d = h - r.i, on = r.on ? d >= s.tin - 0.25 : d >= s.tin;
        if (on !== r.on) { r.on = on; r.el.toggleAttribute('data-in', on); }
      }
    }
    for (const f of reels) {
      if (f.el.hidden) continue;
      if (f.tile && touch) {
        const r = f.el.getBoundingClientRect(), t = clamp((vh * 0.95 - r.top) / (vh * 0.45));
        f.f = f.f === null ? t : f.f + (t - f.f) * k;
        if (Math.abs(f.f - t) < 0.0008) f.f = t; else busy = true;
      } else {
        const go = f.tile && pointed === f.el;
        if (f.start !== null) {
          f.f = clamp((now - f.start) / FILM_MS);
          if (f.f >= 1) { f.f = 1; f.start = null; f.done = go; } else busy = true;
        } else if (go && !f.done) { f.start = now; f.f = 0; busy = true; }
        else if (f.f === null) f.f = 1;
        if (!go) f.done = false;
      }
      const v = f.f.toFixed(3);
      if (v !== f.out) { f.out = v; f.el.style.setProperty('--fp', v); }
    }
    if (busy) wake();
    else last = 0;
  };
  const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };

  addEventListener('scroll', wake, { passive: true });
  addEventListener('resize', () => { measure(); wake(); }, { passive: true });
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const f = (e.target as Element | null)?.closest<HTMLElement>('[data-tile]') ?? null;
    if (f !== pointed) { pointed = f; wake(); }
  }, { passive: true });
  document.addEventListener('pointerleave', () => { pointed = null; wake(); });
  // A tile that opens starts its film from the top: the reader asked for it.
  document.addEventListener('tile:open', (e) => {
    const el = (e as CustomEvent<HTMLElement>).detail, f = reels.find((r) => r.el === el);
    if (f) { f.start = performance.now(); f.f = 0; f.done = false; }
    wake();
  });
  // The fonts change the headline's height, so the run is read again once they are in.
  measure();
  document.fonts?.ready.then(() => { measure(); wake(); });
  wake();
}

/** Pointing at a phrase dims the others and lifts its tile; a phrase or a closed tile opens the tile in place, the whole
 *  width, and its close button (or Escape) closes it, focus going back where it came from. */
export function openTiles() {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tile = (id: string) => document.querySelector<HTMLElement>(`[data-tile="${id}"]`);
  const panel = (id: string) => document.querySelector<HTMLElement>(`[data-panel="${id}"]`);
  const grid = document.querySelector<HTMLElement>('[data-tiles]');
  let open: string | null = null, back: HTMLElement | null = null, keys = false;

  // Focus moved by this code after a tap or a click draws no ring (Safari drew one on the tile a mouse had just closed,
  // UX-16.6); after a key it does, and the next key brings it back.
  addEventListener('keydown', () => { keys = true; document.querySelector('[data-quiet]')?.removeAttribute('data-quiet'); }, true);
  addEventListener('pointerdown', () => { keys = false; }, true);
  const focus = (el: HTMLElement) => {
    if (!keys) { el.setAttribute('data-quiet', ''); el.addEventListener('blur', () => el.removeAttribute('data-quiet'), { once: true }); }
    el.focus({ preventScroll: true });
  };
  // The panel's notch points at its tile.
  const notch = () => {
    if (!open) return;
    const t = tile(open)!.getBoundingClientRect(), p = panel(open)!;
    p.style.setProperty('--notch', `${Math.round(t.left + t.width / 2 - p.getBoundingClientRect().left)}px`);
  };
  addEventListener('resize', notch);
  // Once open, the page moves only as far as it must: the tile and its panel whole on screen where they fit, else the
  // panel's top under the tile's foot. Never during the swap: a scroll inside a view transition doubles the page.
  const settle = (t: HTMLElement, p: HTMLElement) => {
    const tr = t.getBoundingClientRect(), pr = p.getBoundingClientRect(), bar = 96;
    const fits = pr.bottom - tr.top <= innerHeight - bar - 16;
    const dy = fits ? (tr.top < bar ? tr.top - bar : Math.max(0, pr.bottom + 16 - innerHeight))
      : pr.top < bar || pr.top > innerHeight * 0.4 ? pr.top - bar - 56 : 0;
    if (Math.abs(dy) > 8) scrollBy({ top: dy, behavior: reduce ? 'auto' : 'smooth' });
  };

  // The swap runs inside a view transition where there is one: focus moves as soon as the page has changed, the scroll
  // waits until the transition has run.
  const swap = (fn: () => void, changed: () => void, done: () => void) => {
    const vt = (document as Document & { startViewTransition?: (cb: () => void) => { updateCallbackDone: Promise<void>; finished: Promise<void> } }).startViewTransition;
    if (vt && !reduce) { const t = vt.call(document, fn); t.updateCallbackDone.then(changed, changed); t.finished.then(done, done); } else { fn(); changed(); done(); }
  };
  const show = (id: string | null, from: HTMLElement | null, then?: () => HTMLElement | null) => {
    if (id === open) return;
    lift(null);
    let to: HTMLElement | null = null;
    swap(() => {
      if (open) { panel(open)!.hidden = true; tile(open)!.setAttribute('aria-expanded', 'false'); }
      open = id;
      grid?.toggleAttribute('data-open', !!id);
      if (!id) return;
      const t = tile(id)!, p = panel(id)!;
      p.hidden = false; t.setAttribute('aria-expanded', 'true');
      notch();
      document.dispatchEvent(new CustomEvent('tile:open', { detail: p }));
    }, () => {
      if (id) focus(panel(id)!); else to = then?.() ?? null;
    }, () => {
      if (id) { if (open === id) settle(tile(id)!, panel(id)!); return; }
      const r = to?.getBoundingClientRect();
      // The thing just closed stands whole on screen again: under the bar, above the fold.
      const dy = !r ? 0 : r.top < 108 ? r.top - 108 : r.bottom > innerHeight - 16 ? Math.min(r.bottom - innerHeight + 16, r.top - 108) : 0;
      if (Math.abs(dy) > 8) scrollBy({ top: dy, behavior: reduce ? 'auto' : 'smooth' });
    });
    if (id) back = from;
  };
  const close = () => {
    const was = open;
    show(null, null, () => {
      const to = back && back.isConnected ? back : was ? tile(was) : null;
      if (to) focus(to);
      return to;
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

  // Leaving a phrase waits a moment (Rahul, 06-12-2026): a phrase that wraps has a gap between its lines, and the pointer
  // crossing it, or passing straight to the next phrase, must not drop every phrase back to full ink and dim them again.
  let off = 0;
  for (const ph of document.querySelectorAll<HTMLElement>('[data-hl] .hl-ph')) {
    ph.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { clearTimeout(off); lift(ph); } });
    ph.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { clearTimeout(off); off = window.setTimeout(() => lift(null), 120); } });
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
    const go = (e: Event) => { e.preventDefault(); if (open === t.dataset.tile) close(); else show(t.dataset.tile!, t); };
    t.addEventListener('click', (e) => { if (!(e.metaKey || e.ctrlKey || e.shiftKey)) go(e); });
    t.addEventListener('keydown', (e) => { if (e.key === ' ') go(e); });
  }
  for (const p of document.querySelectorAll<HTMLElement>('[data-panel]')) p.tabIndex = -1;
  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-close]')) b.addEventListener('click', close);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) close(); });
}
