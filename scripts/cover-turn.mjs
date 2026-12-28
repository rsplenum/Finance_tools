/**
 * The cover's turn, held to on any desk (UX-104.3): for each style picked, the turn is stopped halfway and the old cover's copy
 * must lie over the whole of the new one, half gone; then it must clear and leave the page as it was. On the Colour cover the
 * title and the line over it must read on the ground they stand on, in either theme.
 * Used by `elig-walk.mjs` and `report-walk.mjs`, on a page with motion allowed and the Report tab open at its cover.
 */
const STYLES = ['line', 'minimal', 'colour'];

/** The title's colour (the largest words) against the last wide shape drawn under it, as WCAG measures contrast. */
function readTitle() {
  const page = document.querySelector('.pad-cover-sheet > .sheet'), size = (t) => parseFloat(getComputedStyle(t).fontSize);
  const title = [...page.querySelectorAll('text')].reduce((a, b) => (size(b) > size(a) ? b : a)), r = title.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, wide = page.getBoundingClientRect().width * 0.4;
  const under = [...page.querySelectorAll('path, rect')].filter((e) => { const b = e.getBoundingClientRect(), f = getComputedStyle(e).fill; return b.width > wide && b.left <= x && b.right >= x && b.top <= y && b.bottom >= y && f !== 'none' && (e.compareDocumentPosition(title) & 4); }).at(-1);
  const rgb = (c) => c.match(/[\d.]+/g).slice(0, 3).map(Number), lum = (c) => { const [a, b, d] = rgb(c).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)); return 0.2126 * a + 0.7152 * b + 0.0722 * d; };
  const words = getComputedStyle(title).fill, ground = under ? getComputedStyle(under).fill : getComputedStyle(page).backgroundColor, [hi, lo] = [lum(words), lum(ground)].sort((a, b) => b - a);
  return { title: title.textContent, words, ground, ratio: +((hi + 0.05) / (lo + 0.05)).toFixed(1) };
}

export async function coverTurn(p, ok, shot = async () => {}) {
  // The list of trades is as wide as its longest name needs, so no name is cut ("Building materia").
  const cut = await p.getByTestId('cover-trade').first().evaluate((s) => { const at = () => s.getBoundingClientRect().width, has = at(); s.style.maxWidth = 'none'; const needs = at(); s.style.maxWidth = ''; return Math.round(needs - has); });
  ok(cut <= 0, 'a trade’s name is cut in its box', cut);
  for (const style of STYLES) {
    const pick = p.locator(`[data-testid="cover-style-${style}"]`).first(); await pick.scrollIntoViewIfNeeded();
    const mid = await p.evaluate(async (style) => {
      document.querySelector(`[data-testid="cover-style-${style}"]`).click();
      const t = performance.now(), sheet = () => document.querySelector('.pad-cover-sheet');
      while (performance.now() - t < 3000) {
        const over = sheet()?.querySelector('.cover-was'), run = over?.getAnimations()[0];
        if (run) {
          const all = sheet().getAnimations({ subtree: true }); for (const a of all) { a.pause(); a.currentTime = a.effect.getTiming().duration / 2; }
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
          const a = over.firstElementChild.getBoundingClientRect(), b = sheet().getBoundingClientRect();
          return { gone: +(1 - Number(getComputedStyle(over).opacity)).toFixed(2), short: Math.round(Math.max(a.left - b.left, a.top - b.top, b.right - a.right, b.bottom - a.bottom)) };
        }
        await new Promise((r) => requestAnimationFrame(r));
      }
      return undefined;
    }, style);
    ok(!!mid && mid.gone > 0.2 && mid.gone < 0.8 && mid.short <= 3, `${style}: halfway, the old cover does not lie over the whole page`, mid ?? 'no turn');
    await shot(`cover-${style}-halfway`);
    await p.evaluate(() => document.querySelector('.pad-cover-sheet').getAnimations({ subtree: true }).forEach((a) => a.play())); await p.waitForTimeout(700);
    const end = await p.evaluate(() => ({ left: document.querySelector('.cover-was')?.childElementCount, moving: document.querySelector('.pad-cover-sheet').getAnimations({ subtree: true }).length }));
    ok(end.left === 0 && !end.moving, `${style}: the turn does not end`, end); await shot(`cover-${style}`);
    if (style === 'colour') { const c = await p.evaluate(readTitle); ok(c.ratio >= 7, 'Colour: the title does not read on its ground', c); }
    ok(await pick.getAttribute('aria-pressed') === 'true' || await pick.getAttribute('aria-checked') === 'true', `${style} is not the one chosen`);
  }
}
