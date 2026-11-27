/**
 * The hero's six tool marks float on a travelling sine wave (HOME4, ToolMarks.astro), as antigravity.google's icon row:
 * each keeps its place across and moves only up and down, y = A·sin(φ − 2π·x/λ), the row about one wavelength (λ its
 * width), so the crest runs through the row. global.css stands each on the wave's shape at φ = 0, so the page without
 * scripts or under reduced motion rests on that same shape and the float starts from it without a jump.
 *
 * It floats for 4.5 s each time the row comes into view, easing in and out, and rests where the wave stopped (WCAG 2.2.2:
 * motion that starts by itself is over within 5 s); with the pointer on it or the focus in it, it eases to rest within
 * 0.6 s, so a tap never chases a target; out of view it stops at once. Runs only with the `js` mark (motion allowed).
 * While it floats the row carries `data-floating`, the time it began, so the site check times the rest from its start.
 */
const RUN = 4500, RAMP_IN = 500, RAMP_OUT = 1400, PERIOD = 4200, CALM = 600;

const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

export function wave() {
  if (!document.documentElement.classList.contains('js')) return;
  for (const row of document.querySelectorAll<HTMLElement>('[data-wave]')) float(row);
}

function float(row: HTMLElement) {
  const list = row.querySelector('ul'), bobs = [...row.querySelectorAll<HTMLElement>('[data-bob]')];
  if (!list || !bobs.length) return;
  let phase = 0, begun = 0, last = 0, stopAt = 0, frame = 0, speed = 0, inView = false, calm = false;

  /** The wave now: its height in px from the CSS (it differs by width), each mark's place across the row. */
  const draw = () => {
    const amp = parseFloat(getComputedStyle(row).getPropertyValue('--amp')) || 0;
    const box = list.getBoundingClientRect();
    for (const b of bobs) {
      const r = (b.parentElement ?? b).getBoundingClientRect();
      const x = (r.left + r.width / 2 - box.left) / (box.width || 1);
      b.style.translate = `0 ${(amp * Math.sin(phase * 2 * Math.PI - 2 * Math.PI * x)).toFixed(2)}px`;
    }
  };
  const tick = (now: number) => {
    const dt = Math.min(50, now - last); last = now;
    const t = now - begun;
    // The speed: eased in from rest, eased out to rest by the run's end, or sooner when the pointer or focus calls it.
    const next = Math.min(smooth(t / RAMP_IN), smooth((stopAt - now) / (calm ? CALM : RAMP_OUT)));
    speed = calm ? Math.min(speed, next) : next;
    phase += (dt / PERIOD) * speed;
    draw();
    frame = now < stopAt ? requestAnimationFrame(tick) : 0;
    if (!frame) delete row.dataset.floating;
  };
  const go = () => {
    if (frame || calm || matchMedia('print').matches) return;
    begun = last = performance.now();
    stopAt = begun + RUN;
    row.dataset.floating = String(Math.round(begun));
    frame = requestAnimationFrame(tick);
  };
  const rest = () => {
    if (!frame) return;
    stopAt = Math.min(stopAt, performance.now() + CALM);
  };
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !inView) { inView = true; go(); }
    else if (!e.isIntersecting && inView) { inView = false; cancelAnimationFrame(frame); frame = 0; delete row.dataset.floating; }
  }, { threshold: 0.4 }).observe(row);
  row.addEventListener('pointerenter', () => { calm = true; rest(); });
  row.addEventListener('pointerleave', () => { calm = false; });
  row.addEventListener('focusin', () => { calm = true; rest(); });
  row.addEventListener('focusout', (e) => { if (!row.contains(e.relatedTarget as Node)) calm = false; });
  draw();
}
