/**
 * The phone menu (Base.astro, below 1024 px): a details element that lists the tools under the header. The browser opens
 * and closes it; this adds what a menu should also do (smooth-flow): Escape closes it and gives focus back to its button,
 * and a tap or a focus outside it closes it. A link inside loads its page, so nothing more is needed there.
 */
export function menus() {
  for (const menu of document.querySelectorAll<HTMLDetailsElement>('details[data-menu]')) {
    const button = menu.querySelector('summary');
    menu.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !menu.open) return;
      menu.open = false;
      button?.focus();
    });
    const away = (e: Event) => { if (menu.open && e.target instanceof Node && !menu.contains(e.target)) menu.open = false; };
    document.addEventListener('pointerdown', away);
    document.addEventListener('focusin', away);
  }
}
