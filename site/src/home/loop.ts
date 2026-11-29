/**
 * The hero loop (HERO3, home/Loop.astro): the poster first, the film once the page has loaded, only with motion allowed
 * (Base.astro's `.js`). It plays while in view and the tab is shown, in the page's look (light or dark, each rendered on
 * its own background), swapping when the look changes. Pause stands under it (WCAG 2.2.2) and holds until pressed again.
 */
const FILM = '/film/hero-loop';

export function loop() {
  const box = document.querySelector<HTMLElement>('[data-loop]');
  const video = box?.querySelector<HTMLVideoElement>('[data-loop-video]');
  if (!box || !video || !document.documentElement.classList.contains('js')) return;
  const button = box.querySelector<HTMLButtonElement>('[data-loop-button]')!;
  const label = button.querySelector<HTMLElement>('[data-loop-label]')!;
  const icon = (name: string) => button.querySelector<SVGElement>(`[data-loop-icon="${name}"]`)!;
  let look = '', paused = false, inView = false;
  const want = () => (document.documentElement.classList.contains('dark') ? 'dark' : 'light');
  const load = () => {
    look = want();
    delete video.dataset.playing;
    video.replaceChildren(
      Object.assign(document.createElement('source'), { src: `${FILM}-${look}.webm`, type: 'video/webm' }),
      Object.assign(document.createElement('source'), { src: `${FILM}-${look}.mp4`, type: 'video/mp4' }),
    );
    video.load();
  };
  const run = () => {
    if (paused || !inView || document.hidden) return video.pause();
    if (look !== want()) load();
    video.play().catch(() => {});
  };
  const show = () => {
    label.textContent = paused ? 'Play' : 'Pause';
    icon('pause').toggleAttribute('hidden', paused);
    icon('play').toggleAttribute('hidden', !paused);
  };
  video.addEventListener('playing', () => (video.dataset.playing = ''));
  button.addEventListener('click', () => {
    paused = !paused;
    show();
    run();
  });
  const start = () => {
    load();
    button.hidden = false;
    new IntersectionObserver(([e]) => { inView = e.isIntersecting; run(); }, { threshold: 0.25 }).observe(video);
    document.addEventListener('visibilitychange', run);
    new MutationObserver(() => { if (look !== want()) { load(); run(); } }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  };
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });
}
