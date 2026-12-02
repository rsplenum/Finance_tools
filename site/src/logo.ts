/**
 * The name (Logo.astro; HOME1, Rahul's review 1, UX-4.2): "Artha" turns to अर्थ and back, "ganit" stays English. It turns
 * only when the reader does something: as the scroll crosses each 160 px (so it turns while the top bar still shows; the
 * bar hides past 240 px reading down, look.ts), and while the name is pointed at or focused. Under reduced motion it still
 * turns, at once, with no slide (global.css). The box takes the width of the word it shows, so अर्थ sits against "ganit"
 * with no gap on its left (`--lw`, in em, read once the fonts are in).
 */
export function logo() {
  for (const a of document.querySelectorAll<HTMLElement>('[data-logo]')) {
    let held = false;
    const band = () => Math.floor(scrollY / 160) % 2 === 1;
    const box = a.querySelector<HTMLElement>('.logo-a');
    const em = (lang: string) => {
      const w = box?.querySelector<HTMLElement>(`[lang="${lang}"]`)?.getBoundingClientRect().width ?? 0;
      return w / (parseFloat(getComputedStyle(box!).fontSize) || 1);
    };
    let wide = { en: 0, hi: 0 };
    const set = () => {
      const hi = held !== band();
      a.toggleAttribute('data-hi', hi);
      if (box && wide.en) box.style.setProperty('--lw', `${(hi ? wide.hi : wide.en).toFixed(3)}em`);
    };
    const read = () => { if (box) wide = { en: em('en'), hi: em('hi') }; set(); };
    addEventListener('scroll', () => { if (!held) set(); }, { passive: true });
    for (const [on, ev] of [[true, 'pointerenter'], [false, 'pointerleave'], [true, 'focus'], [false, 'blur']] as const)
      a.addEventListener(ev, () => { held = on; set(); });
    read();
    document.fonts?.ready.then(read);
  }
}
