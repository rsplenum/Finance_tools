/**
 * The builder's steps for a script (BUILD1, D-UX-340): the project report (its steps, FLOW3), and the DSCR (its five heads, MODE4), keep
 * every step on the page and show one, so a script that fills a field or presses a button first goes to the step that holds it. `stepped(page)` wraps a Playwright
 * page so each act does that by itself; the site check, the design checks and the load measure all drive the page through it.
 */
const STEP_ACTS = new Set(['check', 'uncheck', 'setChecked', 'fill', 'click', 'dblclick', 'focus', 'selectOption', 'press', 'type', 'pressSequentially', 'tap', 'hover', 'isVisible', 'waitFor', 'scrollIntoViewIfNeeded']);
const isLocator = (x) => !!x && typeof x === 'object' && typeof x.count === 'function' && typeof x.click === 'function' && typeof x.then !== 'function';
async function stepTo(page, loc) {
  // The live sheet redraws its heads as the case fills (PR #505): a head looked up in that gap is missing, and the box
  // was then filled where it stood, hidden (dscr-13, CI 12-12-2026). The step is tried again, up to three times, until
  // the box shows.
  for (let i = 0; i < 3; i++) {
    if (!(await stepOnce(page, loc))) return;
    if (await loc.first().evaluate((el) => !el.closest('[data-step][hidden], [data-step-panel][hidden]'), undefined, { timeout: 2000 }).catch(() => true)) return;
    await page.waitForTimeout(300);
  }
}
async function stepOnce(page, loc) {
  if (!(await loc.count())) return false;
  // The answer page keeps the bank's harder tests and the loan's other ways in one closed fold under the figures
  // (ANSWER2c): a box inside it is reached as a reader reaches it, by opening the fold.
  // PR #505: the live sheet redraws its heads as the case fills, so a box counted here can be gone a moment later; it is
  // waited on up to 10 s (it comes back once the answer is worked, slower on CI), then left to the act and tapHead's step bar.
  const gone = await loc.first().evaluate((el) => { const d = el.closest('details[data-testid="more-tests"]:not([open])'); if (d) d.open = true; }, undefined, { timeout: 10000 }).then(() => false, () => true);
  if (gone) return false;
  const id = await loc.first().evaluate((el) => {
    // The DSCR's guided steps (NEW1e, site/src/worked/Steps.tsx): the rail's button for the step that holds the box.
    const tab = el.closest('[data-step-panel]');
    if (tab) return tab.hidden ? `step-${tab.dataset.stepPanel}` : null;
    const st = el.closest('[data-step]');
    // A form in heads (the DSCR's MODE4, the estimate's MODE4b, the CMA's MODE4c): the rail's button for the head, or the
    // verdict's own page (UX-30.1), that holds the box.
    // PR #505: the sheet's head (`-head-`), or the step bar's button (`-bar-`), which holds every stop at every width.
    for (const pre of ['dscr', 'est', 'cma', 'proj', 'sched']) for (const k of ['head', 'bar']) if (st && st.hidden && document.querySelector(`[data-testid="${pre}-${k}-${st.dataset.step}"]`)) return `${pre}-${k}-${st.dataset.step}`;
    if (st) return st.hidden && document.querySelector('[data-builder]') ? `rep:${st.dataset.step}` : null;
    return el.closest('[hidden]') && document.querySelector('[data-builder]') ? 'rep:project' : null;
  }, undefined, { timeout: 10000 }).catch(() => null);
  if (!id) return await loc.first().evaluate((el) => !!el.closest('[data-step][hidden]'), undefined, { timeout: 2000 }).catch(() => false);
  if (id.startsWith('rep:')) await repWalk(page, id.slice(4));
  else await tapHead(page, page.getByTestId(id));
  // The step's heading takes the focus on the next frame (`go` in Steps.tsx and Report.tsx): an act sent before that
  // frame loses the focus half-way, so a box filled with '' kept its text about one run in six.
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => done())));
  return true;
}
/**
 * The project report's steps (FLOW3, D-UX-433): the case rail on the right holds a head a step, so a script opens the
 * step that holds a box with one tap, as a reader may (on a phone in the bar's sheet, `tapHead`).
 */
async function repWalk(page, to) {
  if ((await page.locator('[data-builder]').getAttribute('data-at')) === to) return;
  let head = page.getByTestId(`rep-head-${to}`);
  if (!(await head.count())) head = page.getByTestId(`rep-bar-${to}`);
  if (!(await head.count())) return;
  await tapHead(page, head.first());
  await page.waitForFunction((id) => document.querySelector('[data-builder]')?.getAttribute('data-at') === id, to, { timeout: 5000 }).catch(() => {});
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
 * The project report is one form in six heads from the first paint (MODE3, ledger UX-24.1): no first screen and no
 * one-question walk to pass. `repReady` waits for the form; `repPro` turns Professional on by the pill at the top of
 * the form, as a reader does (it only shows more boxes: no answer, figure or head changes, UX-24.5), and `repSimple` back.
 */
export async function repReady(page) {
  await page.locator('[data-builder]').waitFor();
}
const repWay = async (page, id) => {
  await repReady(page);
  const pill = page.getByTestId(id);
  if (await pill.getAttribute('aria-pressed') !== 'true') await pill.click();
  await page.locator(`[data-testid="${id}"][aria-pressed="true"]`).waitFor();
};
export const repPro = (page) => repWay(page, 'mode-expert');
export const repSimple = (page) => repWay(page, 'mode-simple');
const steppedLocator = (page, loc) => new Proxy(loc, { get(t, k) {
  const val = t[k];
  if (typeof val !== 'function') return val;
  // A rail head on a phone, where the rail is its slim bar alone (FLOW3): tapped in the bar's sheet.
  // The head is waited for, never counted once: the live sheet redraws its heads as the case fills, and a head counted in
  // that gap was clicked as it stood, hidden on a phone, so the click waited 30 s for it to show (dscr-17, red on main
  // 12-12-2026, about one run in twelve). Waited up to 10 s, as stepTo does, it is tapped as a reader reaches it there.
  if (k === 'click') return async (...a) => { if (await t.first().evaluate((el) => !!el.closest('[data-steps]') && !el.checkVisibility(), undefined, { timeout: 10000 }).catch(() => false)) return tapHead(page, t); await stepTo(page, t); return val.apply(t, a); };
  if (STEP_ACTS.has(k)) return async (...a) => { if (k !== 'waitFor' || !a[0]?.state || a[0].state === 'visible') await stepTo(page, t); return val.apply(t, a); };
  return (...a) => { const out = val.apply(t, a); return isLocator(out) ? steppedLocator(page, out) : out; };
} });
/** A head of the rail tapped. FLOW3: on a phone the DSCR's case rail is its slim bar alone (no numbered strip), so the
 * head is reached as a reader reaches it there: the bar opened, the head tapped in its sheet. */
export const tapHead = async (page, head) => {
  // A testid may be given in place of a locator: at the end the sheet drops a stop's head, so the locator may match nothing.
  const given = typeof head === 'string' ? head : null;
  if (given) head = page.getByTestId(given);
  // A head the sheet redraws while it settles can detach under a click: after 5 s it is pressed in the page instead.
  if (await head.count() && await head.first().isVisible()) { const id = given ?? await head.first().getAttribute('data-testid', { timeout: 1000 }).catch(() => null);
    await head.first().click({ timeout: 5000 }).catch(() => id && page.evaluate((x) => document.querySelector(`[data-testid="${x}"]`)?.click(), id)); return; }
  // PR #505 (the Antigravity layout): a head is the sheet's (`x-head-id`) or the step bar's (`x-bar-id`); the one in sight is
  // tapped. On a phone the step bar is put away and the sheet opens from the case bar, its heads found by their step.
  const tid = given ?? (await head.count() ? await head.first().getAttribute('data-testid', { timeout: 10000 }).catch(() => '') : '') ?? '';
  const m = /^([a-z]+)-(?:head|bar)-(.+)$/.exec(tid);
  if (m) for (const k of ['head', 'bar']) { const o = page.getByTestId(`${m[1]}-${k}-${m[2]}`); if (await o.count() && await o.first().isVisible()) { await o.first().click(); return; } }
  const step = m?.[2] ?? (await head.count() ? await head.first().evaluate((x) => x.closest('li')?.dataset.sec ?? '') : '');
  await page.locator('[data-case-bar]').first().click();
  const inSheet = page.locator(`li[data-sec="${step}"] [data-testid="case-list-head"]`);
  if (await inSheet.count()) { await inSheet.first().click(); return; }
  // At the end the sheet holds only the heads with lines, the verdict's stop not among them: the reader's Next takes them
  // there; a script presses the step bar's button for it, which is in the page though put away on a phone.
  await page.keyboard.press('Escape');
  await page.evaluate((id) => document.querySelector(`[data-testid="${id}"]`)?.click(), m ? `${m[1]}-bar-${m[2]}` : tid);
};
/** A form in heads keeps its verdict and papers on its last stop alone (UX-29.1, UX-30.1): a fold or box there, or a
 * figure of the DSCR's working (its state line, its statement, what was filled in), is reached by opening that stop first,
 * the DSCR's Answer, the estimate's Cost or the CMA's Check. `sel` is a selector or a locator; `wait` gives a figure still drawing on this head
 * that long before the last head is opened. Shared by the site check's readers and the design check. */
export const toLast = async (page, sel, wait = 0) => {
  const at = typeof sel === 'string' ? page.locator(sel) : sel;
  if (wait) await at.first().waitFor({ state: 'attached', timeout: wait }).catch(() => {});
  if (await at.count()) return;
  for (const t of ['dscr-head-answer', 'est-head-cost', 'cma-head-check', 'proj-head-result', 'sched-head-answer', 'dscr-bar-answer', 'est-bar-cost', 'cma-bar-check', 'proj-bar-result', 'sched-bar-answer']) {
    const b = page.getByTestId(t);
    if (await b.count()) { await tapHead(page, b.first()); break; }
  }
  await at.first().waitFor({ state: 'attached', timeout: 3000 }).catch(() => {});
};
export const stepped = (page) => new Proxy(page, { get(t, k) {
  const val = t[k];
  if (typeof val !== 'function') return val;
  if (STEP_ACTS.has(k)) return async (sel, ...a) => { if (typeof sel === 'string') await stepTo(t, t.locator(sel)); return val.call(t, sel, ...a); };
  return (...a) => { const out = val.apply(t, a); return isLocator(out) ? steppedLocator(t, out) : out; };
} });
