/**
 * The name (Logo.astro; HOME1, Rahul's reviews 1 and 2, UX-4.2 and UX-5.2: "it should move on its own mind"): "Artha" turns
 * to अर्थ and back on a clock of its own, never with the scroll; "ganit" stays English. Artha holds longer (it is the name
 * read first), अर्थ shorter, and the first turn waits until the page has settled. Pointing at the name or focusing it shows
 * the other word and holds it there (WCAG 2.2.2's pause); the clock rests while the tab is hidden. Under reduced motion it
 * does not turn by itself, only on pointing, at once (global.css). Every name on the page (the top bar's, the footer's)
 * turns together. The box takes the width of the word it shows, so अर्थ sits against "ganit" with no gap on its left
 * (`--lw`, in em, read once the fonts are in and again on each resize, since a word's width does not scale exactly with its
 * size; rounded up so the box never cuts a letter). It slides to the new width only while the word turns (`data-turn`),
 * never as a resize changes the size. After four turns by itself it rests on "Artha" for good (Rahul's review 3, UX-6.1:
 * so it never pulls the eye while people read); pointing at it still turns it.
 */
const FIRST_MS = 2400, EN_MS = 5200, HI_MS = 2800, TURNS = 4;

export function logo() {
  const names: (() => void)[] = [];
  let auto = false, clock = 0, turns = 0;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const turnAll = () => names.forEach((set) => set());
  const tick = (ms: number) => {
    window.clearTimeout(clock);
    if (still.matches || document.hidden || turns >= TURNS) return;
    clock = window.setTimeout(() => { auto = !auto; turns++; turnAll(); tick(auto ? HI_MS : EN_MS); }, ms);
  };

  for (const a of document.querySelectorAll<HTMLElement>('[data-logo]')) {
    let held = false;
    const box = a.querySelector<HTMLElement>('.logo-a');
    const em = (lang: string) => {
      const w = box?.querySelector<HTMLElement>(`[lang="${lang}"]`)?.getBoundingClientRect().width ?? 0;
      return Math.ceil((w / (parseFloat(getComputedStyle(box!).fontSize) || 1)) * 1000) / 1000 + 0.01;
    };
    let wide = { en: 0, hi: 0 }, turn = 0;
    const set = () => {
      const hi = held !== auto;
      if (hi !== a.hasAttribute('data-hi')) {
        a.setAttribute('data-turn', '');
        window.clearTimeout(turn);
        turn = window.setTimeout(() => a.removeAttribute('data-turn'), 700);
      }
      a.toggleAttribute('data-hi', hi);
      if (box && wide.en) box.style.setProperty('--lw', `${hi ? wide.hi : wide.en}em`);
    };
    names.push(set);
    // Measured with the box at its own width, so neither word is held to the other's.
    const read = () => { if (box) { box.style.removeProperty('--lw'); wide = { en: em('en'), hi: em('hi') }; } set(); };
    // Held: the clock stops on the word the reader sees, and starts again from it when they let go.
    for (const [on, ev] of [[true, 'pointerenter'], [false, 'pointerleave'], [true, 'focus'], [false, 'blur']] as const)
      a.addEventListener(ev, () => {
        held = on;
        set();
        if (on) window.clearTimeout(clock);
        else tick(auto ? HI_MS : EN_MS);
      });
    addEventListener('resize', read, { passive: true });
    read();
    document.fonts?.ready.then(read);
  }
  if (!names.length) return;
  document.addEventListener('visibilitychange', () => tick(auto ? HI_MS : EN_MS));
  still.addEventListener?.('change', () => { if (still.matches && auto) { auto = false; turnAll(); } tick(EN_MS); });
  tick(FIRST_MS);
}
