/**
 * Vertical Tools dropdown menu (`details[data-menu]`):
 * - Escape / tap-outside / focus-outside close behavior.
 * - Vertical Gaussian bending-line signature wave track (`[data-menu-track]`) running down the left margin
 *   using the shared `trackPaths` / `leanFor` curve from `worked/track.ts`.
 */
import { leanFor, prefersReducedMotion, trackPaths } from './worked/track';

const W = 16;
const X0 = 4;
const AMP = 6;

export function menus() {
  for (const menu of document.querySelectorAll<HTMLDetailsElement>('details[data-menu]')) {
    const button = menu.querySelector('summary');
    menu.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !menu.open) return;
      menu.open = false;
      button?.focus();
    });
    const away = (e: Event) => {
      if (menu.open && e.target instanceof Node && !menu.contains(e.target)) menu.open = false;
    };
    document.addEventListener('pointerdown', away);
    document.addEventListener('focusin', away);

    const grid = menu.querySelector<HTMLElement>('[data-menu-grid]');
    const list = menu.querySelector<HTMLElement>('[data-menu-list]');
    const svg = menu.querySelector<SVGSVGElement>('[data-menu-track]');
    const restPath = svg?.querySelector<SVGPathElement>('.step-bar-rest');
    const herePath = svg?.querySelector<SVGPathElement>('.step-bar-here');
    const clipRect = svg?.querySelector<SVGRectElement>('clipPath rect');
    const links = list ? [...list.querySelectorAll<HTMLAnchorElement>('a.tools-row')] : [];
    if (!grid || !list || !svg || !restPath || !herePath || !clipRect || !links.length) continue;

    const st = { aPos: 0, aAmp: 0, hPos: 0, hAmp: 0 };
    const tgt = { aPos: 0, aAmp: 0, hPos: 0, hAmp: 0 };
    let raf = 0;

    const centers = () => {
      const base = grid.getBoundingClientRect().top;
      return links.map((a) => {
        const r = a.getBoundingClientRect();
        return { center: r.top - base + r.height / 2, half: r.height / 2 };
      });
    };

    const draw = () => {
      if (!menu.open) return;
      const H = grid.clientHeight;
      if (H <= 0) return;
      const items = centers();
      const act = links.findIndex((a) => a.getAttribute('aria-current') === 'page');
      const avgH = items.reduce((s, x) => s + x.half * 2, 0) / Math.max(1, items.length);
      const sigma = Math.max(20, Math.min(34, avgH * 0.5));
      const activeHalf = act >= 0 && items[act] ? items[act].half : avgH / 2;

      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.setAttribute('width', String(W));
      svg.setAttribute('height', String(H));

      const useHover = st.hAmp > 0.04;
      const effPos = useHover ? st.hPos : st.aPos;
      const { d, clipStart, clipSpan } = trackPaths(st, {
        length: H,
        baseline: X0,
        amp: AMP,
        direction: 1,
        sigma,
        activeHalf,
        minStep: 3,
      });

      restPath.setAttribute('d', d);
      const showHere = st.aAmp > 0.02 || st.hAmp > 0.02;
      herePath.setAttribute('d', showHere ? d : '');
      clipRect.setAttribute('x', '0');
      clipRect.setAttribute('y', String(useHover ? effPos - clipSpan / 2 : clipStart));
      clipRect.setAttribute('width', String(W));
      clipRect.setAttribute('height', String(clipSpan));

      items.forEach((it, i) => {
        links[i].style.setProperty('--menu-lean', leanFor(it.center, st, sigma).toFixed(3));
      });
    };

    const snap = () => {
      if (!menu.open) return;
      const items = centers();
      const act = links.findIndex((a) => a.getAttribute('aria-current') === 'page');
      if (act >= 0 && items[act]) {
        st.aPos = tgt.aPos = items[act].center;
        st.aAmp = tgt.aAmp = 1;
      } else {
        st.aPos = tgt.aPos = items[0]?.center ?? 24;
        st.aAmp = tgt.aAmp = 0.72;
      }
      st.hAmp = tgt.hAmp = 0;
      draw();
    };

    const tick = () => {
      const k = prefersReducedMotion() ? 1 : 0.24;
      let moving = false;
      for (const key of ['aPos', 'aAmp', 'hPos', 'hAmp'] as const) {
        const dv = tgt[key] - st[key];
        if (Math.abs(dv) > 0.05) { st[key] += dv * k; moving = true; }
        else st[key] = tgt[key];
      }
      draw();
      raf = moving ? requestAnimationFrame(tick) : 0;
    };

    const kick = () => {
      if (prefersReducedMotion()) {
        st.aPos = tgt.aPos; st.aAmp = tgt.aAmp; st.hPos = tgt.hPos; st.hAmp = tgt.hAmp;
        draw();
        return;
      }
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const pointAt = (y: number) => {
      const H = grid.clientHeight;
      if (H <= 0) return;
      const clamped = Math.min(H, Math.max(0, y));
      if (tgt.hAmp === 0) st.hPos = clamped;
      tgt.hPos = clamped;
      tgt.hAmp = 1;
      kick();
    };

    menu.addEventListener('toggle', () => {
      if (menu.open) requestAnimationFrame(snap);
    });
    grid.addEventListener('pointermove', (e) => {
      pointAt(e.clientY - grid.getBoundingClientRect().top);
    });
    grid.addEventListener('pointerleave', () => {
      tgt.hAmp = 0;
      kick();
    });
    links.forEach((a) => {
      a.addEventListener('focus', () => {
        const r = a.getBoundingClientRect();
        if (r.height > 0) pointAt(r.top - grid.getBoundingClientRect().top + r.height / 2);
      });
      a.addEventListener('blur', () => {
        tgt.hAmp = 0;
        kick();
      });
    });
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => { if (menu.open) snap(); }).observe(grid);
  }
}
