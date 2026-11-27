/**
 * The stage's fan (HERO2, home/Fan.astro): the four sample papers one after another, about 2.5 s each. Each paper's turn
 * is one attribute, `data-state`: `open` brings its first page in and fans its next pages open (CSS transitions, on the
 * compositor: transform and opacity only); `out` folds them behind the page; `gone` lifts the page away under the next.
 * - It runs only with motion allowed (Base.astro's `.js`), only while the stage is in view and the tab is shown, and it
 *   holds while focus or a pointer is on the deck, so the paper under the pointer is the one a click opens. Its Pause
 *   button stands under it (WCAG 2.2.2); paused, the paper stays fanned.
 * - The pages behind each paper are fetched one paper ahead, so a paper not yet shown costs nothing.
 * Under reduced motion the first paper stands fanned and still; this only fetches a paper's pages when Tab reaches it.
 */
/** A paper's turn, and when in it its fan folds and it leaves, in ms; a paper caught folding when the fan stops opens
 *  again and holds this long once it runs; and how long the next page takes to rise over the last, the link staying the
 *  last paper's until then. */
const EACH = 2500, FOLD = 2050, AGAIN = 900, RISE = 200;

export function fan() {
  const box = document.querySelector<HTMLElement>('[data-fan]');
  const stack = box?.querySelector<HTMLElement>('[data-loop]');
  if (!box || !stack) return;
  const papers = [...stack.querySelectorAll<HTMLElement>('[data-paper]')];
  // Fetches a paper's pages behind and decodes all its pictures ahead of its turn, so it rises without a stall.
  const load = (k: number) => {
    for (const img of papers[k % papers.length].querySelectorAll<HTMLImageElement>('img')) {
      if (img.dataset.src) {
        img.src = img.dataset.src;
        img.removeAttribute('data-src');
      }
      img.decode().catch(() => {});
    }
  };
  stack.addEventListener('focusin', (e) => {
    const p = (e.target as Element).closest<HTMLElement>('[data-paper]');
    if (p) load(papers.indexOf(p));
  });
  if (!document.documentElement.classList.contains('js') || papers.length < 2) return;

  const button = box.querySelector<HTMLButtonElement>('[data-fan-button]')!;
  const label = button.querySelector<HTMLElement>('[data-fan-label]')!;
  const icon = (name: string) => button.querySelector<SVGElement>(`[data-fan-icon="${name}"]`)!;
  const set = (k: number, state?: 'open' | 'out' | 'gone') => {
    if (state) papers[k].dataset.state = state;
    else delete papers[k].dataset.state;
  };
  // Why it holds: 'view' (off screen), 'tab' (tab hidden), 'focus' (Tab is on a paper), 'pointer' (a pointer rests on
  // the deck), 'paused' (the button).
  const holds = new Set<string>(['view']);
  let at = 0, since = 0, started = false, timers: number[] = [];
  const clear = () => { timers.forEach(clearTimeout); timers = []; };
  const plan = (hold: number) => {
    clear();
    timers.push(window.setTimeout(() => set(at, 'out'), hold));
    timers.push(window.setTimeout(() => {
      // The paper that left a turn ago, unseen by now, goes back to wait off stage below; this one leaves under the next.
      papers.forEach((p, k) => { if (p.dataset.state === 'gone') set(k); });
      set(at, 'gone');
      at = (at + 1) % papers.length;
      set(at, 'open');
      load(at + 1);
      since = performance.now();
      stack.dataset.turning = '';
      window.setTimeout(() => delete stack.dataset.turning, RISE);
      plan(FOLD);
    }, hold + EACH - FOLD));
  };
  const go = () => {
    if (!started || holds.size) return;
    plan(Math.max(FOLD - (performance.now() - since), AGAIN));
  };
  const hold = (why: string) => {
    holds.add(why);
    clear();
    if (started) set(at, 'open');
  };
  const release = (why: string) => {
    holds.delete(why);
    go();
  };
  const show = () => {
    const paused = holds.has('paused');
    label.textContent = paused ? 'Play' : 'Pause';
    icon('pause').toggleAttribute('hidden', paused);
    icon('play').toggleAttribute('hidden', !paused);
  };

  // The first paper waits off stage until the stage comes into view, then comes in and fans open there.
  set(0);
  button.hidden = false;
  button.addEventListener('click', () => {
    if (holds.has('paused')) release('paused');
    else hold('paused');
    show();
  });
  new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return hold('view');
    if (!started) {
      started = true;
      set(0, 'open');
      load(1);
      since = performance.now();
    }
    release('view');
  }, { threshold: 0.35 }).observe(stack);
  document.addEventListener('visibilitychange', () => (document.hidden ? hold('tab') : release('tab')));
  stack.addEventListener('focusin', () => hold('focus'));
  stack.addEventListener('pointerenter', () => hold('pointer'));
  stack.addEventListener('pointerdown', () => hold('pointer'));
  for (const e of ['pointerleave', 'pointercancel']) stack.addEventListener(e, () => release('pointer'));
  stack.addEventListener('focusout', (e) => {
    if (!stack.contains(e.relatedTarget as Node | null)) release('focus');
  });
  show();
}
