/**
 * A tool's film on its page (Film.astro, FILM1, HOME2, FILM-DSCR). With script the browser's controls give way to one button in
 * the line under the film: Play the film, Pause, Play again. The film loads and plays only when asked (H-1 point 16: tool
 * films load on tap), never by itself, and rests on its last frame, the closing title.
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
  const show = () => {
    const playing = !v.paused && !v.ended;
    box.toggleAttribute('data-playing', playing);
    label.textContent = playing ? 'Pause' : v.ended ? 'Play again' : v.currentTime > 0 ? 'Play' : 'Play the film';
    icon('play').toggleAttribute('hidden', playing);
    icon('pause').toggleAttribute('hidden', !playing);
  };
  for (const e of ['play', 'pause', 'ended', 'emptied']) v.addEventListener(e, show);
  b.addEventListener('click', () => {
    if (!v.paused && !v.ended) { v.pause(); return; }
    if (v.ended) v.currentTime = 0;
    v.play().catch(() => show());
  });
  // A tap on the film itself does what the button does.
  v.addEventListener('click', () => b.click());
  // A phone turned on its side shows the film's other shape: it carries on there, from the same second.
  const twin = box.dataset.filmTwin && document.querySelector<HTMLVideoElement>(`[data-film="${box.dataset.filmTwin}"] [data-film-video]`);
  if (twin) new ResizeObserver(() => {
    if (box.offsetWidth || v.paused || v.ended) return;
    v.pause();
    twin.currentTime = v.currentTime;
    twin.play().catch(() => {});
  }).observe(box);
  show();
}
