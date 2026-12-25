/**
 * The paper on a phone (PAPER1): a strip of the paper stays pinned above the questions, and a finger pulls it open.
 * One reading of the finger (`drag`: a 7 px start, a smoothed speed, the tap that ends a pull swallowed) serves both
 * shells. `PilePull` is the small-tool shell's: the page pile slides up inside its window. `ScrollStrip` is the
 * big-module shell's: a long sheet scrolls inside a window that grows from the strip to the screen.
 */

export interface Grip { y: number; x: number; id: number; ly: number; lt: number; v: number; el: HTMLElement }
interface Reads<G extends Grip> {
  /** A touch that may become a pull: what to remember of it, or nothing to leave it alone. */
  down: (e: PointerEvent) => Omit<G, keyof Grip> | null;
  /** The pull begins: the finger has moved 7 px, more down the screen than across when `upright`. */
  start: (g: G) => void;
  move: (g: G, dy: number) => void;
  /** The finger lifts: `throwV` is its speed in px a ms, 0 when it paused before lifting. */
  end: (g: G, throwV: number) => void;
  upright?: boolean;
}

/** Reads a pull on each of `els`. Returns what unbinds it. */
export function drag<G extends Grip>(els: HTMLElement[], r: Reads<G>): () => void {
  let g: G | null = null, on = false, moved = 0;
  const down = (e: PointerEvent) => { const own = r.down(e); if (own) g = { ...own, y: e.clientY, x: e.clientX, id: e.pointerId, ly: e.clientY, lt: e.timeStamp, v: 0, el: e.currentTarget as HTMLElement } as G; };
  const move = (e: PointerEvent) => {
    if (!g || g.id !== e.pointerId) return;
    const dy = e.clientY - g.y;
    if (!on) {
      if (Math.abs(dy) < 7 || (r.upright && Math.abs(e.clientX - g.x) > Math.abs(dy))) return;
      on = true; g.el.setPointerCapture(e.pointerId);
      const a = document.activeElement; if (a instanceof HTMLElement && els.some((el) => el.contains(a))) a.blur();
      r.start(g);
    }
    const dt = Math.max(1, e.timeStamp - g.lt); g.v = 0.6 * g.v + 0.4 * ((e.clientY - g.ly) / dt); g.ly = e.clientY; g.lt = e.timeStamp;
    r.move(g, dy);
  };
  const up = (e: PointerEvent) => { const was = g; g = null; if (!on || !was) return; on = false; moved = e.timeStamp; r.end(was, e.timeStamp - was.lt < 80 ? was.v : 0); };
  const click = (e: MouseEvent) => { if (moved && e.timeStamp - moved < 60) { e.preventDefault(); e.stopPropagation(); } };
  for (const el of els) { el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('click', click, true); }
  return () => { for (const el of els) { el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); el.removeEventListener('click', click, true); } };
}

const set = (el: HTMLElement | null | undefined, key: 'clipPath' | 'transform' | 'height' | 'opacity' | 'pointerEvents' | 'transition', val: string) => { if (el && el.style[key] !== val) el.style[key] = val; };

export interface PileParts { win: HTMLElement | null; inner: HTMLElement | null; grab: HTMLElement | null; dim?: HTMLElement | null; page?: HTMLElement | null }
export interface PileSays {
  /** The strip's height in px. */
  strip: number;
  phone: () => boolean;
  /** Whether the strip is in use now (a phone, and the paper not yet the whole screen's). */
  on: () => boolean;
  /** The paper stands whole under the questions (its first page, nothing to tune): it opens to fit and never dims. */
  whole: () => boolean;
  /** The pull came to rest, open or shut. */
  rest: (open: boolean) => void;
}

/** The small-tool shell's strip: `p` is how far the pile is pulled, 0 shut. */
export class PilePull {
  p = 0;
  dragging = false;
  private off: (() => void) | null = null;
  constructor(private parts: () => PileParts, private says: PileSays) {}
  span() { const i = this.parts().inner; return i ? Math.max(0, i.offsetHeight - this.says.strip) : 0; }
  /** Puts every part where `p` says; call it after each render and on resize. */
  lay() {
    const { win: w, inner: i, grab: k, dim: d, page: pg } = this.parts(), s = this.says; if (!w || !i || !k) return;
    if (!s.on()) { set(w, 'clipPath', s.phone() ? 'inset(0px)' : ''); set(i, 'transform', s.phone() ? 'translateY(0px)' : ''); set(pg, 'height', ''); set(d, 'opacity', '0'); set(d, 'pointerEvents', 'none'); return; }
    const whole = s.whole(), A = w.offsetHeight, S = this.span(), cap = Math.min(A, window.innerHeight - (whole ? 190 : 90));
    this.p = Math.max(0, Math.min(whole ? Math.min(S, cap - s.strip) : S, this.p));
    const h = Math.max(s.strip, Math.min(cap, s.strip + this.p));
    if (w.scrollTop) w.scrollTop = 0;
    set(w, 'clipPath', `inset(0px 0px ${A - h}px)`); set(i, 'transform', `translateY(${this.p - S}px)`); set(k, 'transform', `translateY(${h - 22}px)`); set(pg, 'height', `${whole ? h : s.strip}px`);
    set(d, 'transition', this.dragging ? 'none' : 'opacity .5s'); set(d, 'opacity', String(whole ? 0 : Math.min(0.62, this.p / 260))); set(d, 'pointerEvents', !whole && this.p > 30 ? 'auto' : 'none');
  }
  /** Comes to rest: shut within 50 px of shut, open within 50 px of open, else where it is. */
  settle(p: number) { const S = this.span(), w = this.parts().win; this.p = p < 50 ? 0 : p > S - 50 ? S : p; w?.classList.add('glide'); this.lay(); this.says.rest(this.p > 0); }
  bind() {
    const w = this.parts().win; if (!w || this.off) return;
    const un = drag<Grip & { p: number }>([w], {
      down: () => (this.says.on() ? { p: this.p } : null),
      start: () => { this.dragging = true; w.classList.remove('glide'); },
      move: (g, dy) => { this.p = g.p + dy; this.lay(); },
      end: (_g, v) => { this.dragging = false; this.settle(this.p + v * 320); },
    });
    const wheel = (e: WheelEvent) => { if (!this.says.on()) return; e.preventDefault(); w.classList.remove('glide'); this.p -= e.deltaY; this.lay(); };
    w.addEventListener('wheel', wheel, { passive: false });
    this.off = () => { un(); w.removeEventListener('wheel', wheel); };
  }
  unbind() { this.off?.(); this.off = null; }
}

export interface StripParts { win: HTMLElement | null; inner: HTMLElement | null; grab: HTMLElement | null; dim?: HTMLElement | null; pad?: HTMLElement | null }
export interface StripSays {
  /** The strip's height in px. */
  strip: () => number;
  on: () => boolean;
  isOpen: () => boolean;
  /** Where the sheet should stand in the strip: the bottom of the row the question in hand writes, from the sheet's top. */
  anchor: () => number;
  still: () => boolean;
  open: (open: boolean) => void;
}

/** The big-module shell's strip: `pos.h` is the window's height, `pos.top` how far the sheet is scrolled inside it. */
export class ScrollStrip {
  pos = { h: 0, top: 0 };
  to: { h: number; top: number } | null = null;
  dragging = false;
  private raf = 0;
  private off: (() => void) | null = null;
  constructor(private parts: () => StripParts, private says: StripSays) {}
  full() { return Math.round(window.innerHeight - 84); }
  place(h: number, top: number) {
    const { win: w, grab: k, dim: d } = this.parts(); if (!w) return;
    this.pos = { h, top };
    w.style.clipPath = `inset(0px 0px ${this.full() - h}px)`; w.scrollTop = top;
    if (k) k.style.transform = `translateY(${h - 24}px)`;
    if (d) { d.style.opacity = String(Math.max(0, Math.min(1, (h - this.says.strip()) / 300)) * 0.62); d.style.pointerEvents = this.says.isOpen() ? 'auto' : 'none'; }
  }
  glide(h: number, top: number, done?: () => void) {
    cancelAnimationFrame(this.raf);
    const f = { ...this.pos }, t0 = performance.now(), D = this.says.still() ? 1 : 560; this.to = { h, top };
    const go = (n: number) => { const t = Math.min(1, Math.max(0, (n - t0) / D)), e = 1 - Math.pow(1 - t, 4); this.place(f.h + (h - f.h) * e, f.top + (top - f.top) * e); if (t < 1) this.raf = requestAnimationFrame(go); else { this.to = null; done?.(); } };
    this.raf = requestAnimationFrame(go);
  }
  /** Room under the sheet so its last rows can stand in the strip. */
  pad(big: boolean) { const p = this.parts().pad; if (p) p.style.height = big ? `${this.full()}px` : '0px'; }
  tall() { const { inner, pad } = this.parts(); return (inner?.offsetHeight ?? 0) - (pad?.offsetHeight ?? 0); }
  openUp() {
    const w = this.parts().win; if (!this.says.on() || !w) return;
    this.pos.top = w.scrollTop;
    const H = this.tall(), h = Math.max(this.says.strip(), Math.min(this.full(), H));
    this.says.open(true);
    this.glide(h, Math.max(0, Math.min(this.says.anchor() - h * 0.8, H - h)), () => this.pad(false));
  }
  /** Back to the strip, standing on the row in hand. */
  toStrip() { const S = this.says.strip(); this.says.open(false); this.glide(S, Math.max(0, Math.round(this.says.anchor() - S))); }
  stop() { cancelAnimationFrame(this.raf); this.to = null; }
  bind() {
    const { win: w, grab: k } = this.parts(); if (!w || !k || this.off) return;
    this.off = drag<Grip & { h: number; top: number }>([w, k], {
      upright: true,
      down: (e) => (!this.says.on() || (this.says.isOpen() && e.currentTarget === w) ? null : { h: this.pos.h, top: w.scrollTop }),
      start: () => { this.dragging = true; this.stop(); this.pad(true); },
      move: (g, dy) => { const h = Math.max(this.says.strip(), Math.min(this.full(), g.h + dy)); this.place(h, Math.max(0, g.top + g.h - h)); },
      end: (g, v) => { const S = this.says.strip(); this.dragging = false; if (this.pos.h + v * 260 > S + (g.h > S + 40 ? this.full() - S - 90 : 70)) this.openUp(); else this.toStrip(); },
    });
  }
  unbind() { this.off?.(); this.off = null; this.stop(); }
}
