/**
 * The name in the top bar (HOME1, Rahul's words of 02-12-2026): "Artha" turns to अर्थ and back, "ganit" stays English.
 * It turns only when the reader does something: as the scroll crosses each 480 px, and while the name is pointed at or
 * focused. Under reduced motion it still turns, at once, with no slide (home.css).
 */
export function logo() {
  for (const a of document.querySelectorAll<HTMLElement>('[data-logo]')) {
    let held = false;
    const band = () => Math.floor(scrollY / 480) % 2 === 1;
    const set = () => a.toggleAttribute('data-hi', held !== band());
    addEventListener('scroll', () => { if (!held) set(); }, { passive: true });
    for (const [on, ev] of [[true, 'pointerenter'], [false, 'pointerleave'], [true, 'focus'], [false, 'blur']] as const)
      a.addEventListener(ev, () => { held = on; set(); });
    set();
  }
}
