/**
 * The builder's steps for a script (BUILD1, D-UX-340): the project report, and the DSCR's Professional mode (NEW1e), keep
 * every step on the page and show one, so a script that fills a field or presses a button first goes to the step that holds it. `stepped(page)` wraps a Playwright
 * page so each act does that by itself; the site check, the design checks and the load measure all drive the page through it.
 */
const STEP_ACTS = new Set(['check', 'uncheck', 'setChecked', 'fill', 'click', 'dblclick', 'focus', 'selectOption', 'press', 'type', 'pressSequentially', 'tap', 'hover', 'isVisible', 'waitFor', 'scrollIntoViewIfNeeded']);
const isLocator = (x) => !!x && typeof x === 'object' && typeof x.count === 'function' && typeof x.click === 'function' && typeof x.then !== 'function';
async function stepTo(page, loc) {
  if (!(await loc.count())) return;
  // The answer page keeps the bank's harder tests and the loan's other ways in one closed fold under the figures
  // (ANSWER2c): a box inside it is reached as a reader reaches it, by opening the fold.
  await loc.first().evaluate((el) => { const d = el.closest('details[data-testid="more-tests"]:not([open])'); if (d) d.open = true; });
  const id = await loc.first().evaluate((el) => {
    // The DSCR's guided steps (NEW1e, site/src/worked/Steps.tsx): the rail's button for the step that holds the box.
    const tab = el.closest('[data-step-panel]');
    if (tab) return tab.hidden ? `step-${tab.dataset.stepPanel}` : null;
    const st = el.closest('[data-step]');
    if (st) return st.hidden ? `rep:${st.dataset.step}` : null;
    return el.closest('[hidden]') && document.querySelector('[data-builder]') ? 'rep:business' : null;
  });
  if (!id) return;
  if (id.startsWith('rep:')) await repWalk(page, id.slice(4));
  else await page.getByTestId(id).click();
  // The step's heading takes the focus on the next frame (`go` in Steps.tsx and Report.tsx): an act sent before that
  // frame loses the focus half-way, so a box filled with '' kept its text about one run in six.
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => done())));
}
/** The project report has no numbered steps since UX1b's still screen: Next or Back, as a reader goes, until it stands on `to`. */
const REP_ORDER = ['business', 'cost', 'loan', 'sales', 'words', 'check'];
async function repWalk(page, to) {
  for (let k = 0; k < 8; k++) {
    const at = await page.locator('[data-builder]').getAttribute('data-at');
    if (at === to) return;
    await page.getByTestId(REP_ORDER.indexOf(at) < REP_ORDER.indexOf(to) ? 'rep-next' : 'rep-back').click();
  }
}
/**
 * Professional's door (MODE1, ledger UX-20.4): it opens the same questions as Simple, each with its extra fields under
 * it. The checks of every field take "All fields on one page" from the first question, as a reader may.
 */
export async function proDoor(page, id = 'start-pro') {
  await page.getByTestId(id).click();
  await page.locator('[data-testid="ask-form"], [data-testid="pro"], [data-testid="report"], [data-builder]').first().waitFor();
  const all = page.getByTestId('ask-form');
  if (await all.count()) await all.click();
}
/**
 * The project report's first screen (UX-2.1): Simple or Professional before any question, as a reader picks. The way the
 * device last used (`report-mode`), Simple when none; a page past it, or another page, is left as it is.
 */
export async function throughDoor(page) {
  const door = page.getByTestId('rep-door');
  if (!(await door.count())) return;
  const pro = await page.evaluate(() => { try { return localStorage.getItem('report-mode') === 'expert'; } catch { return false; } });
  if (pro) await proDoor(page, 'rep-door-pro'); else await page.getByTestId('rep-door-simple').click();
  // Simple asks a question a screen (UX1c-report): passed as a reader leaving each for later (an empty box's Next, a
  // choice's "Answer later", a card's Next, or a choice already standing, like the scheme's None, tapped again), then on
  // the builder's first step, where the checks fill the boxes.
  for (let k = 0; !pro && k < 40 && await page.getByTestId('ask').count(); k++) {
    const later = page.getByTestId('ask-later'), next = page.getByTestId('ask-next');
    await (await later.count() ? later : await next.count() ? next : page.locator('[data-testid="ask"] [role="radio"][aria-checked="true"]')).first().click();
  }
  await page.locator('[data-builder]').waitFor();
  await repWalk(page, 'business');
}
const steppedLocator = (page, loc) => new Proxy(loc, { get(t, k) {
  const val = t[k];
  if (typeof val !== 'function') return val;
  if (STEP_ACTS.has(k)) return async (...a) => { if (k !== 'waitFor' || !a[0]?.state || a[0].state === 'visible') await stepTo(page, t); return val.apply(t, a); };
  return (...a) => { const out = val.apply(t, a); return isLocator(out) ? steppedLocator(page, out) : out; };
} });
export const stepped = (page) => new Proxy(page, { get(t, k) {
  const val = t[k];
  if (typeof val !== 'function') return val;
  if (STEP_ACTS.has(k)) return async (sel, ...a) => { if (typeof sel === 'string') await stepTo(t, t.locator(sel)); return val.call(t, sel, ...a); };
  return (...a) => { const out = val.apply(t, a); return isLocator(out) ? steppedLocator(t, out) : out; };
} });
