/**
 * The wizard test and the room, checked (WIZ1; Rahul, 09-12-2026: "make it a test that has to be passed ... we do that
 * later", and now is later). docs/DESIGN.md "The wizard test", "Room on purpose" and "Craft"; .claude/skills/walk-and-space.
 * The site check runs these as named checks (scripts/site-check.mjs):
 *
 *  - `space`: on every tool page and the home, at 1024, 1440 and 1920 px, light, in each state the sweep already reaches
 *    (STATES, clipSweep): no visible part with its own background or border, and no button, box, progress bar, rule or tab
 *    strip, spans the window (the top bar's and the foot's own background aside), and none is wider than the page's measure
 *    (`--page-w`, as the top bar holds it). `spaceFindings` runs in the page.
 *  - `proportion`: on every tool page at 390, 1024, 1440 and 1920 px, in the same states: no figure over 56 px and no page
 *    title over 36 px (Rahul's repeat 7; FIGURE_MAX and TITLE_MAX, which `npm run rahul-walk` reads too).
 *  - `case-<tool>`: on every page that asks (ASKING), after the first answer: at 1440 px the case so far (`[data-case-rail]`)
 *    is in view, also with the step scrolled to its end; it reads the answer back (`[data-case-entry]`) and says a count of
 *    what is left (`[data-case-left]`); at 390 px the bar (`[data-case-bar]`) is in view, also at the step's end, and opens
 *    the list of entries. `caseSummary` drives it.
 *  - `wizard-eligibility`: the eligibility's Simple steps walked with case R1, as Rahul walks them (`wizardWalk`).
 */
import { eligR1 } from './design-checks.mjs';

/** Rahul's repeat 7 (EL-28): the answer's figure at most 56 px, a page title at most 36 px (docs/DESIGN.md, "Craft"). */
export const FIGURE_MAX = 56, TITLE_MAX = 36;
/** "Each width is designed" (docs/DESIGN.md, "Room on purpose"): the room is judged from the tablet up. */
export const SPACE_WIDTHS = [1024, 1440, 1920];
export const PROPORTION_WIDTHS = [390, 1024, 1440, 1920];
/** The tool pages (every one of them asks, but the client book, which keeps cases). */
export const TOOL_PAGES = ['/dscr/', '/project-report/', '/estimate/', '/cma/', '/eligibility/', '/projections/', '/repayment-schedule/', '/clients/'];
/** The case so far, as every asking page marks it (FLOW3, D-UX-429). */
export const CASE = { rail: '[data-case-rail]', bar: '[data-case-bar]', entry: '[data-case-entry]', left: '[data-case-left]' };
/** Until the eligibility carries the contract: its rail as ELIG18 built it (WIZ1, the brief's one fallback). */
const RAIL_BEFORE = { '/eligibility/': '[data-testid="walk-rail"]' };

/**
 * Runs in the page: each visible part that draws its own surface (a background, a border) or is a control or a bar (a
 * button, a box, a progress bar, a rule, a tab strip) and spans the window, or is wider than the page's measure. The top
 * bar and the foot may lay their own background across the window, nothing inside them; a backdrop behind a sheet covers
 * the window by its nature. A part is measured as far as it shows: a table wider than its scroll box is the box's width.
 */
export function spaceFindings() {
  const W = document.documentElement.clientWidth, H = innerHeight;
  const bar = document.querySelector('header[data-header] > div') ?? document.querySelector('body > header > div');
  const measure = bar ? parseFloat(getComputedStyle(bar).maxWidth) : NaN;
  const alpha = (c) => { if (!c || c === 'transparent') return 0; const m = /\/\s*([\d.]+)(%?)\s*\)$/.exec(c) ?? /^rgba\([^)]*,\s*([\d.]+)()\)$/.exec(c); return m ? (m[2] ? +m[1] / 100 : +m[1]) : 1; };
  const sides = ['Top', 'Right', 'Bottom', 'Left'];
  const what = (el, s) => {
    const role = el.getAttribute('role'), tag = el.tagName;
    if (tag === 'BUTTON' || role === 'button') return 'a button';
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(tag)) return 'a box';
    if (/^(PROGRESS|METER)$/.test(tag) || role === 'progressbar') return 'a progress bar';
    if (tag === 'HR' || role === 'separator') return 'a rule';
    if (role === 'tablist') return 'a tab strip';
    if (alpha(s.backgroundColor) > 0 || s.backgroundImage !== 'none') return 'a background';
    if (sides.some((d) => parseFloat(s[`border${d}Width`]) > 0 && s[`border${d}Style`] !== 'none' && alpha(s[`border${d}Color`]) > 0)) return 'a border';
    return null;
  };
  const sel = (el) => {
    const t = el.dataset.testid ? `[data-testid="${el.dataset.testid}"]` : '';
    const d = !t ? [...el.attributes].find((a) => a.name.startsWith('data-') && !a.name.startsWith('data-astro'))?.name : '';
    const c = typeof el.className === 'string' ? el.className.trim().split(/\s+/).filter(Boolean).slice(0, 3).map((x) => `.${x}`).join('') : '';
    const words = /^(BUTTON|A)$/.test(el.tagName) ? ` "${el.textContent.replace(/\s+/g, ' ').trim().slice(0, 30)}"` : '';
    return `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}${t}${d ? `[${d}]` : ''}${c}${words}`;
  };
  const shownWidth = (el) => {
    const r = el.getBoundingClientRect();
    let l = Math.max(0, r.left), rt = Math.min(W, r.right);
    for (let e = el.parentElement; e && e !== document.documentElement; e = e.parentElement) {
      if (!/hidden|clip|auto|scroll/.test(getComputedStyle(e).overflowX)) continue;
      const b = e.getBoundingClientRect();
      l = Math.max(l, b.left); rt = Math.min(rt, b.right);
    }
    return Math.max(0, Math.round(rt - l));
  };
  const out = [];
  const own = new Set([document.querySelector('header[data-header]'), document.querySelector('body > header'), document.querySelector('footer.site-foot'), document.querySelector('body > footer')]);
  for (const el of document.querySelectorAll('body *')) {
    if (own.has(el) || el.closest('script, style, template, svg, noscript')) continue;
    const s = getComputedStyle(el), r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1 || !el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
    const kind = what(el, s);
    if (!kind) continue;
    // A backdrop behind a sheet or a dialog covers the window by its nature.
    if (s.position === 'fixed' && r.width >= W - 1 && r.height >= H * 0.9) continue;
    const w = shownWidth(el);
    if (w >= W - 1) out.push({ sel: sel(el), text: `${kind}, ${sel(el)}, spans the window (${w} of ${W} px)` });
    else if (measure > 0 && w > measure + 1) out.push({ sel: sel(el), text: `${kind}, ${sel(el)}, is ${w} px wide, past the page's measure of ${Math.round(measure)} px` });
  }
  return out;
}

/**
 * Runs in the page: each page title over `title` px and each figure over `fig` px in the page's main part (Rahul's repeat
 * 7: "in proportion, not filling the room"). A title is an h1 that shows; a figure is any shown text that holds a digit.
 */
export function proportionFindings([fig, title]) {
  const out = [];
  const main = document.querySelector('main') ?? document.body;
  // Hidden on purpose: a line for a screen reader only (clipped, or a box of a pixel).
  const reader = (el) => { for (let e = el; e && e !== document.body; e = e.parentElement) { const s = getComputedStyle(e), b = e.getBoundingClientRect(); if (s.clipPath.startsWith('inset(50%') || s.clip.startsWith('rect(0') || (s.position === 'absolute' && (b.width <= 2 || b.height <= 2))) return true; } return false; };
  const seen = (el) => { const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 && el.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && !reader(el); };
  const px = (el) => parseFloat(getComputedStyle(el).fontSize);
  const words = (el) => el.textContent.replace(/\s+/g, ' ').trim().slice(0, 40);
  for (const h of main.querySelectorAll('h1')) if (seen(h) && px(h) > title + 0.5) out.push(`the page title "${words(h)}" is ${Math.round(px(h))} px, over ${title}`);
  const big = new Map();
  const walk = document.createTreeWalker(main, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (/\d/.test(n.textContent) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) });
  for (let n; (n = walk.nextNode());) {
    const el = n.parentElement;
    if (!el || el.closest('script, style, template, svg, h1') || px(el) <= fig + 0.5 || !seen(el)) continue;
    big.set(el, `the figure "${words(el)}" is ${Math.round(px(el))} px, over ${fig}`);
  }
  return [...out, ...big.values()];
}

/** The two measures' own cases (as the clip measure has, clipOwn in scripts/design-checks.mjs): a blind or too keen
 * measure fails before it passes a page. At 1440 px, a measure of 1232 px: three parts too wide, four on purpose; two
 * sizes too large, two in proportion. */
const OWN_CASES = `<style>body{margin:0;font:16px sans-serif}</style>
<header data-header style="position:sticky;top:0;background:#fff"><div style="max-width:1232px;margin:auto">logo</div></header>
<main><div data-testid="band" style="background:#eee;height:20px">a band across the window</div><hr>
<div style="max-width:1400px"><button style="width:1300px">Too wide</button></div>
<div style="height:20px">no surface, no matter how wide</div>
<div style="width:600px;overflow-x:auto;border:1px solid #ccc"><table style="width:2000px"><tr><td>wide, in its box</td></tr></table></div>
<div style="position:fixed;inset:0;background:rgba(0,0,0,.3)"></div>
<h1 style="font-size:40px">Too big a title</h1><h1 style="font-size:36px">A title</h1><p style="font-size:60px">₹12,00,000</p>
<p style="font-size:56px">₹9</p><span style="position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);font-size:80px">99 for a reader</span></main>`;
export async function measuresOwn(browser) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 800 } });
  await page.setContent(OWN_CASES);
  const room = await page.evaluate(spaceFindings), size = await page.evaluate(proportionFindings, [FIGURE_MAX, TITLE_MAX]);
  await page.close();
  const out = [];
  if (room.length !== 3 || !['"band"', 'a rule, hr', 'Too wide'].every((w) => room.some((x) => x.text.includes(w)))) out.push(`space: the measure is blind or too keen; it saw ${JSON.stringify(room.map((x) => x.text))}`);
  if (size.length !== 2 || !size.some((x) => x.includes('Too big')) || !size.some((x) => x.includes('12,00,000'))) out.push(`proportion: the measure is blind or too keen; it saw ${JSON.stringify(size)}`);
  return out;
}

/** A figure typed as the reader types it ('5 L', '1.2 Cr', '25,00,000'), in rupees. */
const amount = (t) => { const m = /^\s*([\d,]*\.?\d+)\s*(l|lakh|cr|crore)?\s*$/i.exec(String(t)); if (!m) return NaN; const n = parseFloat(m[1].replace(/,/g, '')); return n * ({ l: 1e5, lakh: 1e5, cr: 1e7, crore: 1e7 }[m[2]?.toLowerCase()] ?? 1); };
/** Whether `text` reads back what was typed: a date by its year, a figure in any of its forms (₹25,00,000, 25 L, 25 lakh), words as typed. */
export function readsBack(text, typed) {
  const t = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (!t) return false;
  if (typed == null) return true;
  const date = /^(?:\d\d-)?\d\d-(\d{4})$/.exec(typed);
  if (date) return t.includes(date[1]);
  const n = amount(typed);
  if (Number.isFinite(n)) {
    if (n === 0) return true;
    for (const m of t.matchAll(/(\d[\d,]*(?:\.\d+)?)\s*(L\b|lakh|Cr\b|crore)?/gi)) if (Math.abs(amount(`${m[1]} ${m[2] ?? ''}`) - n) <= Math.max(0.5, n * 0.005)) return true;
    return false;
  }
  return t.toLowerCase().includes(String(typed).toLowerCase());
}

/** Fills a box and leaves it, as a reader does. */
const leave = async (page, sel, value) => { await page.fill(sel, value); await page.press(sel, 'Tab'); };
/**
 * Every page that asks, with its first answer: `answer` gives it on a freshly opened page and returns what the case so
 * far must read back (`typed`, a figure or words) and the box it went in (`box`, a selector), from which the step is found.
 */
export const ASKING = {
  '/dscr/': { name: 'case-dscr', answer: async (page) => { await page.check('#fld-fd-borrower-firm'); await page.check('#fld-fd-fy-new'); await leave(page, '#fld-fd-profit', '5 L'); return { typed: '5 L', box: '#fld-fd-profit' }; } },
  '/project-report/': { name: 'case-report', answer: async (page) => { await page.check('field=Partnership firm or LLP'); await leave(page, 'field=Building and civil works', '10 L');
    return { typed: '10 L', box: `#${await page.locator('field=Building and civil works').first().getAttribute('id')}` };
  } },
  '/estimate/': { name: 'case-estimate', answer: async (page) => {
    await page.check('#fld-work-renovate'); await page.check('#fld-city-pune'); if (!(await page.locator('#fld-home-flat').isVisible())) await page.getByTestId('est-next').click(); await page.check('#fld-home-flat');
    await leave(page, '#fld-carpet', '1,000'); return { typed: '1,000', box: '#fld-carpet' };
  } },
  '/cma/': { name: 'case-cma', answer: async (page) => {
    // The Simple way's first step, then the projected year's sales (MODE4c, `simple` in scripts/design-checks.mjs).
    await page.getByTestId('cma-way-none').click(); await page.getByTestId('cma-next').click();
    await leave(page, '#fld-cma-proj-sales', '100 L'); return { typed: '100 L', box: '#fld-cma-proj-sales' };
  } },
  '/eligibility/': { name: 'case-eligibility', answer: async (page) => {
    // The first question is a tap (ELIG18): the loan, then what it buys; the rail reads both back by their names.
    const tile = page.locator('[data-testid="walk-step"] [data-cell^="loan|"] [data-v="home"]');
    const said = ((await tile.locator('span').first().textContent()) ?? '').trim();
    await tile.click();
    const ready = page.locator('[data-testid="walk-step"] [data-cell^="purpose|"] [data-v="ready"]');
    if (await ready.count()) await ready.click();
    return { typed: said, box: '[data-testid="walk-step"]' };
  } },
  '/projections/': { name: 'case-projections', answer: async (page) => { await page.getByText('Audited', { exact: true }).click(); await leave(page, '#fld-proj-last-sales', '2 Cr'); return { typed: '2 Cr', box: '#fld-proj-last-sales' }; } },
  '/repayment-schedule/': { name: 'case-schedule', answer: async (page) => { await leave(page, '#fld-amount', '25 L'); return { typed: '25 L', box: '#fld-amount' }; } },
};

/** Runs in the page: how much of `sel`'s first shown match is in view under the pinned top bar, in px, and its height. */
function inView(sel) {
  const el = [...document.querySelectorAll(sel)].find((e) => e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && e.getBoundingClientRect().height > 0);
  if (!el) return null;
  const head = document.querySelector('header[data-header]');
  // A top bar on its way out (`data-away`, scrolling down) covers nothing once it has slid: it is not counted mid-slide.
  const top = head && !head.hasAttribute('data-away') && /sticky|fixed/.test(getComputedStyle(head).position) ? head.getBoundingClientRect().bottom : 0;
  const r = el.getBoundingClientRect();
  return { shown: Math.round(Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, top))), height: Math.round(r.height) };
}
/** Runs in the page: scrolls the window so the end of the step that holds `box` is at the window's foot. The step is
 * `[data-case-step]` when the page marks it; else the column beside the case so far that holds the box. */
function toStepEnd([box, rail]) {
  const q = (s) => { try { return document.querySelector(s); } catch { return null; } };
  const field = q(box);
  let step = field?.closest('[data-case-step]') ?? q('[data-case-step]');
  if (!step && field) {
    const side = rail && [...document.querySelectorAll(rail)].find((e) => e.getBoundingClientRect().height > 0);
    step = field;
    if (side) while (step.parentElement && !step.parentElement.contains(side)) step = step.parentElement;
  }
  if (!step) return false;
  const end = step.getBoundingClientRect().bottom + scrollY;
  scrollTo({ top: Math.max(0, end - innerHeight + 8), behavior: 'instant' });
  return true;
}
const frames = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 120)))));

/**
 * The case so far on one asking page (the wizard test, points 4 to 6): `open(width)` opens the page fresh at that width;
 * `bad(m)` says a finding. A page without the contract yet fails with one plain line a width.
 */
export async function caseSummary(path, open, bad) {
  const ask = ASKING[path];
  const railSel = RAIL_BEFORE[path] ? `${CASE.rail}, ${RAIL_BEFORE[path]}` : CASE.rail;
  // A desk: the rail beside the step, in view as the step is read to its end; it reads the answer back and counts what is left.
  {
    const { page, ctx } = await open(1440);
    try {
      const { typed, box } = await ask.answer(page);
      await frames(page);
      const has = await page.evaluate((c) => Object.fromEntries(Object.entries(c).map(([k, s]) => [k, document.querySelectorAll(s).length])), { ...CASE, rail: railSel });
      if (!has.rail && !has.entry && !has.left) bad(`1440 px: the page carries no case so far yet (none of ${CASE.rail}, ${CASE.entry}, ${CASE.left}): the wizard test, points 4 to 6, wants it beside the step`);
      else {
        const seen = await page.evaluate(inView, railSel);
        if (!seen) bad(`1440 px: after the first answer there is no ${CASE.rail} shown beside the step (the wizard test, point 4)`);
        else if (seen.shown < Math.min(80, seen.height)) bad(`1440 px: after the first answer the case so far (${CASE.rail}) is out of view (${seen.shown} px of it shows)`);
        if (seen && await page.evaluate(toStepEnd, [box, railSel])) {
          await frames(page);
          const end = await page.evaluate(inView, railSel);
          if (!end || end.shown < Math.min(80, end.height)) bad(`1440 px: with the step scrolled to its end the case so far (${CASE.rail}) is out of view (${end?.shown ?? 0} px of it shows): it should stay beside the step`);
        }
        // PR #505: a line of a table in the sheet names its box and holds the figure in the cell beside it: the row reads back.
        const entries = await page.locator(CASE.entry).evaluateAll((es) => es.map((e) => e.getAttribute('title') || (e.closest('tr') ?? e).textContent));
        if (!entries.length) bad(`1440 px: the case so far holds no ${CASE.entry} after the first answer (the wizard test, point 6: every entry read back)`);
        else if (!entries.some((t) => readsBack(t, typed))) bad(`1440 px: "${typed}" typed is not read back in any ${CASE.entry} (they read ${JSON.stringify(entries.slice(0, 4).map((t) => t.replace(/\s+/g, ' ').trim().slice(0, 40)))})`);
        const left = await page.locator(CASE.left).evaluateAll((es) => es.filter((e) => e.checkVisibility()).map((e) => e.textContent.replace(/\s+/g, ' ').trim()));
        if (!left.length) bad(`1440 px: no ${CASE.left} shows what is left to fill (the wizard test, point 5)`);
        else if (!left.some((t) => /\d|\ball\b.*\banswered\b|\bnothing\b.*\bleft\b/i.test(t))) bad(`1440 px: ${CASE.left} gives no count of what is left ("${left[0].slice(0, 60)}")`);
      }
    } finally { await ctx.close(); }
  }
  // A phone: the bar under the top bar, in view as the step is read to its end, opening the list of entries.
  {
    const { page, ctx } = await open(390);
    try {
      const { box } = await ask.answer(page);
      await frames(page);
      if (!(await page.locator(CASE.bar).count())) { bad(`390 px: no ${CASE.bar} after the first answer: on a phone the case so far is a bar one tap away (the wizard test, point 4)`); return; }
      const seen = await page.evaluate(inView, CASE.bar);
      if (!seen || seen.shown < Math.min(40, seen.height)) bad(`390 px: after the first answer the bar (${CASE.bar}) is out of view`);
      if (await page.evaluate(toStepEnd, [box, CASE.bar])) {
        await frames(page);
        const end = await page.evaluate(inView, CASE.bar);
        if (!end || end.shown < Math.min(40, end.height)) bad(`390 px: with the step scrolled to its end the bar (${CASE.bar}) is out of view: it should stay under the top bar`);
      }
      await page.locator(CASE.bar).first().click();
      const rows = page.locator(`${CASE.entry}:visible`);
      await rows.first().waitFor({ timeout: 3000 }).catch(() => {});
      if (!(await rows.count())) bad(`390 px: a tap on the bar (${CASE.bar}) opens no list of ${CASE.entry} rows`);
    } finally { await ctx.close(); }
  }
}

const STEP = '[data-testid="walk-step"]';
const RAIL = `${CASE.rail}, [data-testid="walk-rail"]`;
const ENTRY = `${CASE.entry}, [data-testid="walk-rail-entry"]`;
const stopOf = (page) => page.locator(STEP).getAttribute('data-stop');
/** Waits for the step in hand to be another than `was`. */
const moved = (page, was) => page.waitForFunction(([s, w]) => document.querySelector(s)?.dataset.stop !== w, [STEP, was], { timeout: 4000 }).then(async () => { await frames(page); return true; }, () => false);
/** Runs in the page: the rail's entries by their box, as read back. */
const entriesOf = (page) => page.locator(ENTRY).evaluateAll((es) => Object.fromEntries(es.map((e, i) => [e.dataset.k ?? `#${i}`, (e.getAttribute('title') || e.textContent).replace(/\s+/g, ' ').trim()])));
/** Runs in the page: the boxes a step opens with, by their keys (a tap group is one box); a box under a closed line is not open. */
const openBoxes = (page) => page.locator(STEP).evaluate((s) => {
  const shown = (e) => e.checkVisibility({ visibilityProperty: true }) && e.getBoundingClientRect().height > 0;
  return [...[...s.querySelectorAll('[data-cell]')].filter(shown).map((c) => c.dataset.cell),
    ...[...s.querySelectorAll('input:not([type="checkbox"]):not([type="radio"]), select, textarea')].filter((i) => shown(i) && !i.closest('[data-cell]')).map((i) => i.dataset.testid ?? i.id ?? i.name)];
});

/**
 * Fills the step in hand from `answers` (eligR1's keys, as `walkEligibility` reads them): each empty box shown, a tap for a
 * choice, an applicant's incomes picked and ticked. Returns what was typed, by box. `unknown(k)` is called for a box the
 * step asks that the answers do not hold.
 */
async function fillStep(page, answers, unknown) {
  const step = page.locator(STEP), id = (await stopOf(page)) ?? '', filled = new Map(), tried = new Set();
  const of = (k) => { const [q, who] = k.split('|'); return [k, `${q}|${who}`, q].map((x) => answers[x]).find((a) => a !== undefined); };
  const who = /^a(\d+)/.exec(id)?.[1];
  const streams = who ? (answers[`streams|${who}`] ?? answers.streams)?.streams ?? [] : [];
  // An applicant's step: each income picked (each then gets its own step).
  if (/^a\d+$/.test(id) && await step.getByTestId('walk-incomes').count()) {
    for (const x of streams) {
      const have = await step.locator('[data-testid="walk-picked"] li').count();
      if (have >= streams.indexOf(x) + 1) continue;
      await step.getByTestId(`stream-${x.kind}`).click();
      filled.set(`streams|${who}`, null);
    }
  }
  // An income's step: its two ticks as the case gives them.
  const kind = /^a\d+-i\d+-(\w+)$/.exec(id)?.[1], x = streams.find((s) => s.kind === kind);
  if (x) for (const [f, on] of [['verifiable', x.v], ['continuous', x.c]]) {
    const t = step.getByTestId(`sheet-${f}`);
    if (on && await t.count() && !(await t.isChecked())) await t.check();
  }
  for (let n = 0; n < 40; n++) {
    const empty = await step.locator('[data-cell]').evaluateAll((els) => els.filter((c) => c.checkVisibility() && (c.querySelector('input, select') ? c.querySelector('input, select').value === '' : !c.querySelector('[aria-pressed="true"], [data-testid="cell-picked"]')))
      .map((c) => ({ k: c.dataset.cell, optional: c.dataset.optional !== undefined })));
    const c = empty.find((e) => !tried.has(e.k) && of(e.k) != null);
    if (!c) { for (const e of empty) if (!e.optional && of(e.k) === undefined && !tried.has(e.k)) unknown(e.k); break; }
    tried.add(c.k);
    const v = String(of(c.k)), cell = step.locator(`[data-cell="${c.k}"]`);
    if (await cell.locator('input').count()) { await cell.locator('input').first().fill(v); await cell.locator('input').first().press('Tab'); filled.set(c.k, v); }
    else if (await cell.locator('select').count()) { await cell.locator('select').selectOption(v); filled.set(c.k, null); }
    else { await cell.locator(`[data-v="${v}"]`).first().click(); filled.set(c.k, null); }
    await page.waitForTimeout(40);
  }
  return filled;
}

/**
 * The eligibility's Simple steps, walked with case R1 at the width the page opened at (the wizard test, docs/DESIGN.md):
 * progress said on every step (2, 5); one topic a step, no step opening with more than four boxes (2); every entry read
 * back in the case so far (6); three steps back from the answer a figure changed with every later answer kept (7); an
 * income added after the answer and deleted, the delete undone, and the answer whole after it (8, 9).
 */
export async function wizardWalk(page, bad) {
  const simple = page.getByTestId('mode-simple');
  if (await simple.count() && (await simple.getAttribute('aria-pressed')) === 'false') await simple.click();
  if (!(await page.locator(STEP).count())) { bad('the eligibility opens on no step (walk-step): the Simple way is gone'); return; }
  const answers = eligR1();
  const titles = [];
  for (let i = 0; i < 40; i++) {
    const id = await stopOf(page);
    if (id === 'answer') break;
    if (titles.includes(id)) { bad(`the walk came back to the step "${id}" without reaching the answer`); return; }
    titles.push(id);
    const boxes = await openBoxes(page);
    if (boxes.length > 4) bad(`the step "${id}" opens with ${boxes.length} boxes (${boxes.join(', ')}), over four: one topic a step (point 2)`);
    const filled = await fillStep(page, answers, (k) => bad(`the step "${id}" asks "${k}", which case R1 does not answer`));
    await frames(page);
    // Progress said: the step's place among the steps, in the case so far.
    const said = await page.locator(RAIL).first().evaluate((r) => {
      const stops = [...r.querySelectorAll('li[data-stop]')], at = stops.findIndex((l) => l.getAttribute('aria-current') === 'step' || !!l.querySelector('[aria-current="step"]'));
      return { text: r.textContent.replace(/\s+/g, ' ').trim(), at: at + 1, of: stops.length };
    }).catch(() => null);
    if (!said) bad(`the step "${id}": no case so far beside it (point 4)`);
    else if (!new RegExp(`\\bStep ${said.at}\\b`).test(said.text)) bad(`the step "${id}" is step ${said.at} of ${said.of} in the rail, which does not say so ("${said.text.slice(0, 60)}"; point 5)`);
    // Every entry read back, by its box.
    const read = await entriesOf(page);
    for (const [k, typed] of filled) {
      if (k.startsWith('streams|')) continue;
      if (!(k in read)) bad(`the step "${id}": the box ${k} answered is not read back in the case so far (point 6)`);
      else if (!readsBack(read[k], typed)) bad(`the step "${id}": ${typed} typed in ${k} reads back as "${read[k]}" (point 6)`);
    }
    const next = page.locator('[data-testid="walk-next"]');
    if (!(await next.count())) { bad(`the step "${id}" has no Continue`); return; }
    await next.click();
    if (!(await moved(page, id))) {
      const left = await page.locator('[data-testid="walk-left"][role="alert"]').textContent().catch(() => '');
      bad(`Continue on the step "${id}" stays there with case R1 given${left ? `: "${left.replace(/\s+/g, ' ').trim().slice(0, 80)}"` : ''}`);
      await next.click();
      if (!(await moved(page, id))) return;
    }
  }
  if ((await stopOf(page)) !== 'answer' || !(await page.getByTestId('elig-largest').count())) { bad('case R1 walked step by step reaches no answer'); return; }
  const figure = async () => ((await page.getByTestId('elig-largest').first().textContent({ timeout: 3000 }).catch(() => '')) ?? '').trim();
  const at = await figure();

  // Three steps back from the answer, a figure changed: every later answer kept (point 7).
  const before = await entriesOf(page);
  let back = 'answer';
  for (let k = 0; k < 3; k++) {
    await page.locator('[data-testid="walk-back"]').first().click();
    if (!(await moved(page, back))) { bad(`Back from "${back}" does not move (point 7)`); return; }
    back = await stopOf(page);
  }
  const box = page.locator(`${STEP} [data-cell][data-box="money"] input, ${STEP} [data-cell][data-box="num"] input`);
  let changed;
  for (let k = 0; k < await box.count(); k++) {
    const was = await box.nth(k).inputValue(), n = Number(was.replace(/[^\d.]/g, ''));
    if (!n) continue;
    changed = await box.nth(k).evaluate((i) => i.closest('[data-cell]').dataset.cell);
    await box.nth(k).fill(String(Math.round(n * 1.2))); await box.nth(k).press('Tab');
    break;
  }
  if (!changed) bad(`three steps back from the answer, the step "${back}" holds no figure to change (point 7)`);
  else {
    await frames(page);
    const after = await entriesOf(page);
    const lost = Object.keys(before).filter((k) => k !== changed && !k.startsWith('#') && after[k] !== before[k]);
    if (lost.length) bad(`changing ${changed} three steps back from the answer lost or changed ${lost.length} later answers: ${lost.slice(0, 4).map((k) => `${k} "${before[k]}" → "${after[k] ?? 'gone'}"`).join('; ')} (point 7)`);
    for (let k = 0; k < 6 && (await stopOf(page)) !== 'answer'; k++) {
      const was = await stopOf(page), go = page.locator('[data-testid="walk-next"], [data-testid="walk-done"]').first();
      await go.click();
      if (!(await moved(page, was))) { await go.click(); await moved(page, was); }
    }
    if ((await stopOf(page)) !== 'answer' || !(await figure())) bad(`after the change three steps back, Continue does not come back to the answer (point 7)`);
  }

  // After the answer, an income added to applicant 1 and deleted, and the delete undone (points 8 and 9).
  const now = await figure();
  const incomes = () => page.locator(RAIL).first().locator('li[data-stop^="a1-i"]').count();
  const n0 = await incomes();
  await page.locator(RAIL).first().locator('li[data-stop="a1"] [data-testid="walk-rail-stop"], li[data-stop="a1"] button').first().click();
  if (!(await moved(page, 'answer'))) { bad('a tap on applicant 1 in the case so far, at the answer, opens nothing (point 8)'); return; }
  const add = page.locator(`${STEP} [data-testid="stream-salary"]`);
  if (!(await add.count())) { bad('after the answer, applicant 1\'s step offers no income to add (point 8)'); return; }
  await add.click(); await frames(page);
  if ((await incomes()) !== n0 + 1) bad(`after the answer, a salary added to applicant 1 shows ${await incomes()} incomes in the case so far, not ${n0 + 1} (point 8)`);
  const remove = page.locator(`${STEP} [data-testid="walk-remove-income"]`).last();
  if (!(await remove.count())) { bad('an income added after the answer has no way to delete it (point 9)'); return; }
  await remove.click(); await frames(page);
  if ((await incomes()) !== n0) bad(`deleting the salary again leaves ${await incomes()} incomes, not ${n0} (point 9)`);
  const undo = page.getByRole('button', { name: /^undo\b/i });
  await undo.first().waitFor({ timeout: 2000 }).catch(() => {});
  if (!(await undo.count())) bad('deleting an income after the answer offers no Undo: a delete can be undone (point 9)');
  else {
    await undo.first().click(); await frames(page);
    if ((await incomes()) !== n0 + 1) bad(`Undo after deleting the salary leaves ${await incomes()} incomes, not ${n0 + 1} (point 9)`);
    await page.locator(`${STEP} [data-testid="walk-remove-income"]`).last().click().catch(() => {});
    await frames(page);
  }
  const done = page.locator('[data-testid="walk-done"]');
  if (await done.count()) { await done.click(); if (!(await moved(page, 'a1'))) { await done.click(); await moved(page, 'a1'); } }
  if ((await stopOf(page)) !== 'answer') bad('after adding and deleting an income, Done does not come back to the answer: a dead end (point 9)');
  else if (await figure() !== now) bad(`adding and deleting an income moved the answer from ${now} to ${await figure()} (point 9)`);
  if (!at) bad('case R1 walked step by step shows no figure at the answer');
  // MEND1c: a plan used at the check changes its box in place, and the case so far marks it "Changed at the check".
  const smaller = page.locator('[data-testid="elig-fix"] [data-testid="use-smaller"]');
  if (!(await smaller.count())) { bad('case R1 at the answer: the check offers no smaller loan (MEND1c)'); return; }
  await smaller.click(); await frames(page);
  const mark = page.locator(RAIL).first().locator('[data-testid="case-changed"]');
  if (!(await mark.count())) bad('a plan used at the check leaves no "Changed at the check" in the case so far (MEND1c)');
  if (await page.getByTestId('elig-fix').count()) bad('the smaller loan used, the check still says the loan misses (MEND1c)');
}
