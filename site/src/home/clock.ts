/**
 * Home's one clock (HOME1; Rahul's review 1, UX-4.1: "their animation reveal is linked to scroll down"): a single
 * animation frame loop, woken by the reader (a scroll, a resize, the pointer) and asleep again once every value has
 * settled. Nothing plays on landing: every value is read from where the page is scrolled to, or from what the reader points
 * at or opens, never from the time since it loaded.
 * - `--p` on each `[data-scroll]` (the headlines), 0 to 1, in step with the scroll both ways. The hero's headline
 *   (`data-scroll="stage"`) stands pinned while the reader scrolls (home.css) and its marks run from the top of the page to
 *   the moment the tiles, rising, reach its foot; the night band's as it comes up the screen. From it each tool's tile in
 *   the headline is marked `data-in` once the reading head (home.css, `--h`) is past its phrase, and unmarked a little
 *   before on the way back (so a still page never flickers); the tile springs in, and drops out, on its own short clock.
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
  const stage = document.querySelector<HTMLElement>('[data-stage]'), sheet = document.querySelector<HTMLElement>('[data-home="hero"] [data-tiles]');
  const touch = matchMedia('(hover: none)').matches;
  let pointed: HTMLElement | null = null, raf = 0, last = 0, run = 0;

  // The pinned headline's run: the scroll at which the tiles' top, rising over the line under it, meets the headline's foot
  // while the top bar shows. Read once and on each resize, from the layout at rest, so it never shifts as the bar hides.
  const measure = () => {
    if (!stage || !sheet) return;
    const bar = document.querySelector<HTMLElement>('[data-header]');
    const top = (parseFloat(getComputedStyle(stage).top) || 0) + (bar?.hasAttribute('data-away') ? bar.offsetHeight : 0);
    const sheetAt = sheet.getBoundingClientRect().top + scrollY;
    const hl = stage.querySelector<HTMLElement>('[data-scroll="stage"]') ?? stage;
    // Read with every tile's room open: the opened rooms can carry a word to one more line, and the tiles must stop below it.
    const was = hl.style.getPropertyValue('--p');
    hl.style.setProperty('--p', '1');
    const foot = hl.getBoundingClientRect().bottom - stage.getBoundingClientRect().top;
    if (was) hl.style.setProperty('--p', was); else hl.style.removeProperty('--p');
    // The reading ends as the tiles meet the foot, never later, so no word is still pale when the sheet covers it (UX-7.1).
    run = Math.max(80, sheetAt - top - foot - 16);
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
