/**
 * The explainer film on home (Explainer.astro; POLISH1). `--s`, the picture's scale, follows the scroll: small as its place
 * comes up from the screen's foot, full by the time that place stands at the middle, and small again on the way back up. It
 * eases after the scroll and is only ever a transform, so the page never shifts. The film plays muted once it is large and
 * mostly on screen, and stops as it shrinks or leaves. A reader's own Pause holds until they press Play. Under reduced
 * motion, or on a device set to save data, it never starts by itself; under reduced motion it never changes size.
 */
const clamp = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

/** The smallest size against the full one: on a phone the full picture is small already, so it starts nearer to it. */
export const smallest = (room: number) => (room < 560 ? 0.62 : 0.42);
/** How far the picture has grown, 0 to 1, from where its place stands on the screen. */
export function grown(top: number, height: number, vh: number): number {
  const from = vh * 0.9, to = Math.max(vh * 0.1, (vh - height) / 2 + vh * 0.04);
  const p = clamp((from - top) / Math.max(1, from - to));
  return p * p * (3 - 2 * p);
}
/** Whether the film should run: large and mostly on screen starts it; it runs on until it is clearly smaller or leaving. */
export const runs = (running: boolean, p: number, seen: number) => (running ? p > 0.6 && seen > 0.35 : p >= 0.85 && seen >= 0.6);

export function explainer() {
  const root = document.querySelector<HTMLElement>('[data-explainer]');
  const frame = root?.querySelector<HTMLElement>('[data-frame]');
  const video = root?.querySelector<HTMLVideoElement>('[data-video]');
  const bar = root?.querySelector<HTMLElement>('[data-controls]');
  const play = bar?.querySelector<HTMLButtonElement>('[data-toggle]');
  const sound = bar?.querySelector<HTMLButtonElement>('[data-sound]');
  const said = root?.querySelector<HTMLElement>('[data-said]');
  const room = frame?.parentElement;
  if (!root || !frame || !video || !bar || !play || !sound || !said || !room) return;

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
  // Ours in place of the browser's: they keep their size while the picture grows.
  video.controls = false;
  video.muted = true;
  bar.hidden = false;

  let held = false, running = false, at = -1, raf = 0, near = false;
  const start = () => { video.play().catch(() => {}); };
  const say = () => {
    play.setAttribute('aria-label', video.paused ? 'Play' : 'Pause');
    sound.setAttribute('aria-label', video.muted ? 'Turn sound on' : 'Turn sound off');
    root.toggleAttribute('data-playing', !video.paused);
    root.toggleAttribute('data-sounding', !video.muted);
  };

  const paint = () => {
    raf = 0;
    if (still.matches) { frame.style.setProperty('--s', '1'); at = 1; return; }
    const { top, height, width } = room.getBoundingClientRect(), vh = innerHeight || 800;
    const goal = grown(top, height, vh);
    // The first frame stands where the scroll already is; after that the size eases towards it.
    at = at < 0 ? goal : Math.abs(goal - at) < 0.002 ? goal : at + (goal - at) * 0.2;
    const s = smallest(width);
    frame.style.setProperty('--s', (s + (1 - s) * at).toFixed(4));
    const seen = clamp((Math.min(top + height, vh) - Math.max(top, 0)) / height);
    const run = runs(running, goal, seen);
    if (run !== running) {
      running = run;
      if (!run) video.pause();
      else if (!held && !saving) start();
    }
    if (at !== goal) kick();
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(paint); };
  const onScroll = () => { if (near) kick(); };

  // The scroll is followed only while the film's place is on or near the screen.
  new IntersectionObserver(([e]) => {
    near = e.isIntersecting;
    if (near && video.preload === 'none') video.preload = 'metadata';
    kick();
  }, { rootMargin: '25% 0px' }).observe(room);

  const toggle = () => {
    held = !video.paused;
    if (held) video.pause();
    else start();
  };
  play.addEventListener('click', toggle);
  video.addEventListener('click', toggle);
  sound.addEventListener('click', () => { video.muted = !video.muted; });
  for (const ev of ['play', 'pause', 'ended', 'volumechange'] as const) video.addEventListener(ev, say);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (!video.paused) video.pause(); running = false; } else kick(); });

  const track = video.textTracks[0];
  if (track) {
    track.mode = 'hidden';
    track.addEventListener('cuechange', () => { said.textContent = [...(track.activeCues ?? [])].map((c) => (c as VTTCue).text).join(' '); });
  }

  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', kick, { passive: true });
  still.addEventListener?.('change', () => { if (still.matches) { video.pause(); running = false; } kick(); });
  say();
  paint();
}
