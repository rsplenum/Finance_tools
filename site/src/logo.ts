/**
 * The name (Logo.astro; HOME1, Rahul's reviews 1 and 2, UX-4.2 and UX-5.2: "it should move on its own mind"): "Artha" turns
 * to अर्थ and back on a clock of its own, never with the scroll; "ganit" stays English and stays put. Artha holds longer
 * (it is the name read first), अर्थ shorter, and the first turn waits until the page has settled. After four turns it rests
 * on "Artha" for good (Rahul's review 3, UX-6.1: so it never pulls the eye while people read).
 *
 * HOME3 (Rahul, 06-12-2026, UX-20.3: "ganit should stay still & only अर्थ or Artha moves, so the अर्थ font need to fill
 * all space left by Artha font"): the box is as wide as "Artha" and never changes, and अर्थ, in a wide cut of the same
 * family, is set at the size that makes it exactly as wide (`--hs`, the ratio of the two words' widths, read once the fonts
 * are in and again on each resize). Pointing at the name or focusing it holds the word on show (WCAG 2.2.2's pause) and
 * never turns it: a turn under the pointer made the name flip back and forth. The clock rests while the tab is hidden and
 * under reduced motion, where the name stays "Artha". Every name on the page (the top bar's, the footer's) turns together.
 */
const FIRST_MS = 2400, EN_MS = 5200, HI_MS = 2800, TURNS = 4;

export function logo() {
  const names: HTMLElement[] = [];
  let hi = false, clock = 0, turns = 0, held = 0;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const show = () => names.forEach((a) => a.toggleAttribute('data-hi', hi));
  const tick = (ms: number) => {
    window.clearTimeout(clock);
    if (still.matches || document.hidden || held || turns >= TURNS) return;
    clock = window.setTimeout(() => { hi = !hi; turns++; show(); tick(hi ? HI_MS : EN_MS); }, ms);
  };

  for (const a of document.querySelectorAll<HTMLElement>('[data-logo]')) {
    names.push(a);
    const box = a.querySelector<HTMLElement>('.logo-a');
    const en = box?.querySelector<HTMLElement>('[lang="en"]'), dev = box?.querySelector<HTMLElement>('[lang="hi"]');
    // अर्थ's width at the name's own size, against Artha's: the scale that makes it fill Artha's space.
    const read = () => {
      if (!box || !en || !dev) return;
      box.style.setProperty('--hs', '1');
      const w = dev.getBoundingClientRect().width;
      if (w > 0) box.style.setProperty('--hs', String(Math.floor((en.getBoundingClientRect().width / w) * 1000) / 1000));
    };
    // Held: the clock stops on the word the reader sees, and starts again from it when they let go.
    for (const [on, ev] of [[1, 'pointerenter'], [-1, 'pointerleave'], [1, 'focus'], [-1, 'blur']] as const)
      a.addEventListener(ev, () => {
        held = Math.max(0, held + on);
        if (held) window.clearTimeout(clock);
        else tick(hi ? HI_MS : EN_MS);
      });
    addEventListener('resize', read, { passive: true });
    read();
    document.fonts?.ready.then(read);
    // `ready` can settle before अर्थ's own file is asked for (Safari), so its arrival is waited for by name.
    document.fonts?.load("500 1em 'Anek Artha'", 'अर्थ').then(read, () => {});
  }
  if (!names.length) return;
  document.addEventListener('visibilitychange', () => tick(hi ? HI_MS : EN_MS));
  still.addEventListener?.('change', () => { if (still.matches && hi) { hi = false; show(); } tick(EN_MS); });
  tick(FIRST_MS);
}
