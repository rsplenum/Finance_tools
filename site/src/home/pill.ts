/**
 * The home's floating pill (ToolsPill.astro): opens and shuts the seven tools, and steps aside while the tiles are on
 * screen. Without scripts it stays hidden (the tiles and the tools menu carry every tool).
 */
export function pill() {
  const dock = document.querySelector<HTMLElement>('[data-pill-dock]');
  const btn = dock?.querySelector<HTMLButtonElement>('[data-pill]');
  const pop = dock?.querySelector<HTMLElement>('[data-pill-pop]');
  const tiles = document.querySelector<HTMLElement>('[data-tiles]');
  if (!dock || !btn || !pop) return;

  const set = (open: boolean) => {
    btn.setAttribute('aria-expanded', String(open));
    dock.toggleAttribute('data-open', open);
    if (open) pop.hidden = false;
    else setTimeout(() => { if (btn.getAttribute('aria-expanded') === 'false') pop.hidden = true; }, 220);
  };
  btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { set(false); btn.focus(); } });
  addEventListener('pointerdown', (e) => { if (!dock.contains(e.target as Node) && btn.getAttribute('aria-expanded') === 'true') set(false); });

  dock.setAttribute('data-on', '');
  if (tiles && 'IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => {
      const away = e.isIntersecting;
      dock.toggleAttribute('data-away', away);
      if (away) { set(false); if (dock.contains(document.activeElement)) (document.activeElement as HTMLElement).blur(); }
      btn.tabIndex = away ? -1 : 0;
    }, { rootMargin: '0px 0px -15% 0px' }).observe(tiles);
  }
}
