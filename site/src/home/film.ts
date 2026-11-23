/**
 * The home's film card (Film.astro, FILM1). With script the browser's controls give way to one button: Play, Pause,
 * Play again. With motion allowed the film plays once, muted, when half of it first comes into view, pauses while it
 * is scrolled away and goes on when it comes back; it never starts again by itself, and it rests on its last frame,
 * the closing title. Under reduced motion (no `js` mark, Base.astro) it shows its still until the button is pressed.
 */
export function film() {
  for (const box of document.querySelectorAll<HTMLElement>('[data-film]')) wire(box);
}

function wire(box: HTMLElement) {
  const v = box.querySelector<HTMLVideoElement>('[data-film-video]');
  const b = box.querySelector<HTMLButtonElement>('[data-film-button]');
  if (!v || !b) return;
  const label = b.querySelector<HTMLElement>('[data-film-label]')!;
  const icon = (name: string) => b.querySelector<SVGElement>(`[data-film-icon="${name}"]`)!;
  v.controls = false;
  b.hidden = false;
  // Paused by the reader: the film waits for the button, even when scrolled back into view.
  let held = false;
  const show = () => {
    const playing = !v.paused && !v.ended;
    label.textContent = playing ? 'Pause' : v.ended ? 'Play again' : 'Play';
    icon('play').toggleAttribute('hidden', playing);
    icon('pause').toggleAttribute('hidden', !playing);
  };
  for (const e of ['play', 'pause', 'ended', 'emptied']) v.addEventListener(e, show);
  const play = () => v.play().catch(() => show());
  b.addEventListener('click', () => {
    if (!v.paused && !v.ended) { held = true; v.pause(); return; }
    held = false;
    if (v.ended) v.currentTime = 0;
    play();
  });
  // A click on the film itself does what the button does.
  v.addEventListener('click', () => b.click());
  show();

  if (!document.documentElement.classList.contains('js') || !('IntersectionObserver' in window)) return;
  let started = false;
  new IntersectionObserver((es) => {
    for (const e of es) {
      if (e.isIntersecting && !held && !v.ended) { started = true; play(); }
      else if (!e.isIntersecting && started && !v.paused) v.pause();
    }
  }, { threshold: 0.5 }).observe(v);
}
