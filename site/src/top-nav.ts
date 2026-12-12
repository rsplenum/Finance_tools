/**
 * Gliding Gaussian bending-line indicator for the top navigation row (`data-tools-bar`),
 * unifying the Arthaganit logo and the tool links on one track.
 * On the homepage, the header stays clean at the top and reveals all seven module links
 * alongside the logo as the reader scrolls down toward the bottom.
 */
import { leanFor, prefersReducedMotion, trackPaths } from './worked/track';

const H = 14;
const Y0 = 11;
const AMP = 6;

export function topToolsBar() {
  for (const nav of document.querySelectorAll<HTMLElement>('[data-tools-bar]')) {
    const allLinks = [...nav.querySelectorAll<HTMLAnchorElement>('a[data-logo], a.tool-link')];
    const svg = nav.querySelector<SVGSVGElement>('[data-tools-track]');
    const restPath = svg?.querySelector<SVGPathElement>('.step-bar-rest');
    const herePath = svg?.querySelector<SVGPathElement>('.step-bar-here');
    const clipRect = svg?.querySelector<SVGRectElement>('clipPath rect');
    if (!svg || !restPath || !herePath || !clipRect || !allLinks.length) continue;

    const visibleLinks = () => allLinks.filter((a) => a.getClientRects().length > 0);
    const activeIdx = (links: HTMLAnchorElement[]) => links.findIndex((a) => a.getAttribute('aria-current') === 'page');
    const centers = (links: HTMLAnchorElement[]) => {
      const base = nav.getBoundingClientRect().left;
      return links.map((a) => {
        const r = a.getBoundingClientRect();
        return { center: r.left - base + r.width / 2, half: r.width / 2 };
      });
    };

    const st = { aPos: 0, aAmp: 0, hPos: 0, hAmp: 0 };
    const tgt = { aPos: 0, aAmp: 0, hPos: 0, hAmp: 0 };
    let raf = 0;

    const draw = () => {
      const W = nav.clientWidth;
      if (W <= 0) return;
      const links = visibleLinks();
      if (!links.length) return;
      const items = centers(links);
      const act = activeIdx(links);
      const toolItems = links.map((a, i) => (a.classList.contains('tool-link') ? items[i] : null)).filter(Boolean) as { center: number; half: number }[];
      const avgW = (toolItems.length ? toolItems : items).reduce((s, x) => s + x.half * 2, 0) / Math.max(1, (toolItems.length || items.length));
      const sigma = toolItems.length ? Math.max(20, Math.min(34, avgW * 0.34)) : Math.max(24, Math.min(44, (items[0]?.half ?? 40) * 0.55));
      const activeHalf = act >= 0 && items[act] ? items[act].half : avgW / 2;

      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.setAttribute('width', String(W));
      svg.setAttribute('height', String(H));

      const { d, clipStart, clipSpan } = trackPaths(st, {
        length: W,
        baseline: Y0,
        amp: AMP,
        direction: -1,
        sigma,
        activeHalf,
        minStep: 3,
      });
      restPath.setAttribute('d', d);
      herePath.setAttribute('d', st.aAmp > 0.02 ? d : '');
      clipRect.setAttribute('x', String(clipStart));
      clipRect.setAttribute('y', '0');
      clipRect.setAttribute('width', String(clipSpan));
      clipRect.setAttribute('height', String(H));

      items.forEach((it, i) => {
        links[i].style.setProperty('--top-lean', leanFor(it.center, st, sigma).toFixed(3));
      });
    };

    const snap = () => {
      const links = visibleLinks();
      const items = centers(links);
      const act = activeIdx(links);
      if (act >= 0 && items[act]) {
        st.aPos = tgt.aPos = items[act].center;
        st.aAmp = tgt.aAmp = 1;
      } else {
        st.aAmp = tgt.aAmp = 0;
      }
      st.hAmp = tgt.hAmp = 0;
      draw();
    };

    const tick = () => {
      const k = prefersReducedMotion() ? 1 : 0.22;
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

    const pointAt = (x: number) => {
      const W = nav.clientWidth;
      const clamped = Math.min(W, Math.max(0, x));
      if (tgt.hAmp === 0) st.hPos = clamped;
      tgt.hPos = clamped;
      tgt.hAmp = 1;
      kick();
    };

    const isHome = nav.hasAttribute('data-home-bar');
    const syncHomeReveal = () => {
      if (!isHome) return;
      const doc = document.documentElement;
      const vh = innerHeight || 800;
      const maxScroll = Math.max(0, doc.scrollHeight - vh);
      const enough = scrollY > Math.min(120, Math.max(24, maxScroll * 0.4));
      const nearEnd = maxScroll > 0 && (scrollY + vh >= doc.scrollHeight - 280 || scrollY / maxScroll >= 0.52);
      const was = nav.hasAttribute('data-show-tools');
      // Hysteresis: reveal once scrolled down toward bottom, keep visible until back near top of hero.
      const show = was ? scrollY >= 32 && maxScroll > 0 : enough && nearEnd;
      if (show !== was) {
        if (show && matchMedia('(min-width: 64rem)').matches) {
          const menu = nav.closest('header')?.querySelector<HTMLDetailsElement>('details[data-menu][open]');
          if (menu) menu.open = false;
        }
        nav.toggleAttribute('data-show-tools', show);
        requestAnimationFrame(snap);
      }
    };

    if (isHome) {
      syncHomeReveal();
      addEventListener('scroll', syncHomeReveal, { passive: true });
      addEventListener('resize', syncHomeReveal, { passive: true });
    }

    nav.addEventListener('pointermove', (e) => {
      pointAt(e.clientX - nav.getBoundingClientRect().left);
    });
    nav.addEventListener('pointerleave', () => {
      tgt.hAmp = 0;
      kick();
    });
    allLinks.forEach((a) => {
      a.addEventListener('focus', () => {
        const r = a.getBoundingClientRect();
        if (r.width > 0) pointAt(r.left - nav.getBoundingClientRect().left + r.width / 2);
      });
      a.addEventListener('blur', () => {
        tgt.hAmp = 0;
        kick();
      });
    });

    snap();
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(snap).observe(nav);
    document.fonts?.ready.then(() => { syncHomeReveal(); snap(); });
  }
}
