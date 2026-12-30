/**
 * The cover's flight, held to on any desk (UX-118.1): each cover picked must start from its small picture, move by its
 * transform and opacity alone over the page it covers, land whole on it and leave one cover behind, with the page’s script never stopping it. On
 * the Colour cover the title must read on the ground it stands on, in either theme. Taken off, the typeset page is back.
 * Used by `elig-walk.mjs` and `report-walk.mjs`, on a page with motion allowed and the Report tab open at its cover.
 */
const STYLES = ['line', 'minimal', 'colour'];
/** The longest one piece of the page's own work may take while a cover flies, in milliseconds, with other pages walked beside it: past it the eye sees a stop. The work is measured, never the frames, which wait on the machine too. */
const HELD = 100;

/** The title's colour (the largest words) against the last shape whose own ink lies under most of it, as WCAG measures contrast: small pictures drawn as one path reach past the title and are not its ground. */
function readTitle() {
  const page = document.querySelector('.pad-cover-sheet .cover-face:not([data-was], [data-ahead]) .sheet'), size = (t) => parseFloat(getComputedStyle(t).fontSize);
  const title = [...page.querySelectorAll('text:not(clipPath text)')].reduce((a, b) => (size(b) > size(a) ? b : a)), r = title.getBoundingClientRect(), spots = [0.02, 0.2, 0.4, 0.6, 0.8, 0.98].flatMap((k) => [0.1, 0.9].map((h) => new DOMPoint(r.left + r.width * k, r.top + r.height * h)));
  const under = [...page.querySelectorAll('path, rect')].filter((e) => { if (getComputedStyle(e).fill === 'none' || !(e.compareDocumentPosition(title) & 4) || e.closest('clipPath')) return false; const at = e.getScreenCTM().inverse(); return spots.filter((q) => e.isPointInFill(q.matrixTransform(at))).length > spots.length / 2; }).at(-1);
  const rgb = (c) => c.match(/[\d.]+/g).slice(0, 3).map(Number), lum = (c) => { const [a, b, d] = rgb(c).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)); return 0.2126 * a + 0.7152 * b + 0.0722 * d; };
  const words = getComputedStyle(title).fill, ground = under ? getComputedStyle(under).fill : getComputedStyle(page).backgroundColor, [hi, lo] = [lum(words), lum(ground)].sort((a, b) => b - a);
  return { title: title.textContent, words, ground, ratio: +((hi + 0.05) / (lo + 0.05)).toFixed(1) };
}

export async function coverTurn(p, ok, shot = async () => {}) {
  // The list of trades is as wide as its longest name needs, so no name is cut ("Building materia"); a loan has none.
  const list = p.getByTestId('cover-trade');
  if (await list.count()) {
    const cut = await list.first().evaluate((s) => { const at = () => s.getBoundingClientRect().width, has = at(); s.style.maxWidth = 'none'; const needs = at(); s.style.maxWidth = ''; return Math.round(needs - has); });
    ok(cut <= 0, 'a trade’s name is cut in its box', cut);
  }
  for (const style of STYLES) {
    const pick = p.getByTestId(`cover-style-${style}`).first(); await pick.scrollIntoViewIfNeeded();
    const go = await p.evaluate(async (style) => {
      const button = document.querySelector(`[data-testid="cover-style-${style}"]`), sheet = document.querySelector('.pad-cover-sheet'), small = button.querySelector('.cover-thumb').getBoundingClientRect();
      const work = [], seen = new PerformanceObserver((l) => work.push(...l.getEntries())); seen.observe({ type: 'longtask' });
      button.click();
      const t = performance.now(), frame = () => new Promise((r) => requestAnimationFrame(r)), run = () => sheet.getAnimations({ subtree: true }).find((a) => a.effect.target.matches('.cover-face'));
      while (performance.now() - t < 3000 && !run()) await frame();
      const fly = run(); if (!fly) return undefined;
      const face = fly.effect.target, keys = [...new Set(fly.effect.getKeyframes().flatMap((k) => Object.keys(k)))].filter((k) => !/^(offset|computedOffset|easing|composite)$/.test(k)).sort().join();
      // Its start, held still to be measured, then the frames of the flight itself.
      fly.pause(); fly.currentTime = 0; const a = face.getBoundingClientRect(), under = sheet.querySelectorAll('.cover-face:not([data-ahead])').length; fly.play();
      const from = performance.now(); let to = from; while (run()) { to = performance.now(); await frame(); }
      await frame(); await new Promise((r) => setTimeout(r, 0)); seen.disconnect();
      const held = Math.max(0, ...work.filter((x) => x.startTime > from && x.startTime < to).map((x) => x.duration)), b = face.getBoundingClientRect(), s = sheet.getBoundingClientRect();
      return { keys, under, off: Math.round(Math.max(Math.abs(a.left - small.left), Math.abs(a.top - small.top), Math.abs(a.width - small.width))), held: Math.round(held), left: sheet.querySelectorAll('.cover-face:not([data-ahead])').length, short: Math.round(Math.max(Math.abs(b.left - s.left), Math.abs(b.right - s.right))) };
    }, style);
    ok(!!go && go.keys === 'opacity,transform' && go.off <= 3 && go.under === 2, `${style}: the cover does not fly from its small picture over the page`, go ?? 'no flight');
    ok(!go || go.held <= HELD, `${style}: the page’s work stops the cover as it flies`, go?.held);
    ok(!go || (go.left === 1 && go.short <= 3), `${style}: the cover does not land whole and alone`, go); await shot(`cover-${style}`);
    if (style === 'colour') { const c = await p.evaluate(readTitle); ok(c.ratio >= 7, 'Colour: the title does not read on its ground', c); }
    ok(await pick.getAttribute('aria-pressed') === 'true', `${style} is not the one chosen`);
  }
}
