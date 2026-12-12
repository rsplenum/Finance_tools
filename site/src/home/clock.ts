/**
 * Home's single scroll-driven animation clock (`HOME1` + `reboot.studio` editorial timing):
 * - Drives `--p` (0 -> 1) on `[data-scroll]` (`hero` and `night`), opening inline SVG micro-story rooms cleanly
 *   and marking `data-in` once opened (`--h - i >= TILE_IN`).
 * - Toggles discrete `[data-lit]` states word-by-word across `[data-hl]` and `[data-beat-scroll]` paragraphs,
 *   transitioning smoothly between accessible muted ink (`--ink-pale`) and full ink (`--ink`) without opacity dim.
 */
const clamp = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

interface Room { el: HTMLElement; i: number; on: boolean }
interface WordLit { el: HTMLElement; i: number; lit: boolean }
interface Scroll {
  el: HTMLElement;
  stage: boolean;
  beat: boolean;
  p: number | null;
  out: string;
  lead: number;
  nn: number;
  tin: number;
  rooms: Room[];
  words: WordLit[];
}

export function homeClock() {
  if (!document.documentElement.classList.contains('js')) return;

  const scrolls: Scroll[] = [
    ...document.querySelectorAll<HTMLElement>('[data-scroll], [data-beat-scroll]'),
  ].map((el) => ({
    el,
    stage: el.dataset.scroll === 'stage',
    beat: el.hasAttribute('data-beat-scroll'),
    p: null,
    out: '',
    lead: el.dataset.lead !== undefined ? Number(el.dataset.lead) : 0,
    nn: Number(el.dataset.nn) || 1,
    tin: Number(el.dataset.tin) || 0.45,
    rooms: [...el.querySelectorAll<HTMLElement>('[data-room]')].map((r) => ({
      el: r,
      i: Number(r.dataset.room),
      on: r.hasAttribute('data-in'),
    })),
    words: [...el.querySelectorAll<HTMLElement>('.w, .bw, [data-disc-word]')].map((w, idx) => ({
      el: w,
      i: Number(w.style.getPropertyValue('--i') || idx),
      lit: w.hasAttribute('data-lit'),
    })),
  }));

  const stage = document.querySelector<HTMLElement>('[data-scroll="stage"]');
  let raf = 0, last = 0, run = 0;

  const measure = () => {
    if (!stage) return;
    const was = stage.style.getPropertyValue('--p');
    stage.style.minHeight = '';
    stage.style.setProperty('--p', '1');
    const r = stage.getBoundingClientRect(), vh = innerHeight || 800;
    if (was) stage.style.setProperty('--p', was);
    else stage.style.removeProperty('--p');
    stage.style.minHeight = `${Math.ceil(r.height)}px`;
    run = Math.max(vh * 0.22, Math.min(vh * 0.62, r.bottom + scrollY - vh * 0.34));
  };

  const tick = (now: number) => {
    raf = 0;
    const vh = innerHeight || 800;
    const dt = last ? Math.min(64, now - last) : 16.67;
    const k = 1 - 0.75 ** (dt / 16.67);
    last = now;
    let busy = false;
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - vh);

    for (const s of scrolls) {
      let t: number;
      if (s.stage && run) {
        t = clamp(scrollY / run);
      } else if (s.beat) {
        const r = s.el.getBoundingClientRect();
        if (scrollY <= 8 && maxScroll >= 80) {
          t = 0;
        } else if (maxScroll < 140 || scrollY > 24) {
          t = clamp((vh * 0.9 - r.top) / Math.max(1, Math.min(vh * 0.48, vh * 0.9 - r.top + Math.max(0, maxScroll - scrollY))));
        } else {
          t = r.top < vh * 0.7 ? clamp((vh * 0.7 - r.top) / (vh * 0.35)) : 0;
        }
      } else {
        const r = s.el.getBoundingClientRect();
        const left = Math.max(0, maxScroll - scrollY);
        if (scrollY <= 1 && r.top >= vh * 0.8) t = 0;
        else if (scrollY <= 1 && maxScroll >= 80) t = 0;
        else t = clamp((vh * 0.94 - r.top) / Math.max(1, Math.min(vh * 0.56, vh * 0.94 - r.top + left)));
      }

      s.p = s.p === null ? t : s.p + (t - s.p) * k;
      if (Math.abs(s.p - t) < 0.0008) s.p = t;
      else busy = true;

      const v = s.p.toFixed(3);
      if (v !== s.out) {
        s.out = v;
        s.el.style.setProperty('--p', v);
      }

      const h = s.lead + s.p * (s.nn - s.lead);

      for (const r of s.rooms) {
        const d = h - r.i;
        if (!r.on && d >= s.tin) {
          r.on = true;
          r.el.setAttribute('data-in', '');
        } else if (r.on && d < s.tin - 0.35) {
          r.on = false;
          r.el.removeAttribute('data-in');
        }
      }

      for (const w of s.words) {
        const litNow = h >= w.i;
        if (litNow && !w.lit) {
          w.lit = true;
          w.el.setAttribute('data-lit', '');
        } else if (!litNow && w.lit && h < w.i - 0.15) {
          w.lit = false;
          w.el.removeAttribute('data-lit');
        }
      }
    }

    if (busy) wake();
    else last = 0;
  };

  const wake = () => {
    if (!raf) raf = requestAnimationFrame(tick);
  };

  addEventListener('scroll', wake, { passive: true });
  addEventListener('resize', () => {
    measure();
    wake();
  }, { passive: true });

  measure();
  document.fonts?.ready.then(() => {
    measure();
    wake();
  });
  wake();
}

export function openTiles() {}
