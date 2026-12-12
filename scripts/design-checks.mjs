/**
 * Design checks (DT1, D-UX-58), measured as text; each rule, the friction it removes and its evidence: docs/DESIGN.md,
 * "Measured checks". The site check runs `designChecks` on every built page at 360 px and at 1280 px, light and dark:
 * axe-core (WCAG 2.2 A and AA); the edges of fields at 3:1 and a visible focus at 3:1 (WCAG 1.4.11, 2.4.7); targets of
 * 24 by 24 px (2.5.8) and, at 360 px, fields and buttons filled with the accent 44 px tall; a step's name on the progress line whole on one line, at 360 px and at 320 px; every control reached by Tab (2.1.1) and, once focused, not hidden under a sticky band (2.4.11); no
 * sideways scroll at 320 px (1.4.10); nothing moving under reduced motion (2.3.3). Every finding is a violation: there is no
 * list of known defects to hide one behind (CHECKS1, D-TECH-113).
 * `measure` is also what scripts/design-review.mjs prints for each state of a page.
 */
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { repPro, repReady, stepped, tapHead, toLast } from './stepped.mjs';
import './field.mjs';
import { whyStopped } from './browser.mjs';

const AXE = await readFile(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
export const WIDTHS = { phone: { width: 360, height: 780 }, desktop: { width: 1280, height: 900 } };

/** Runs in the page: the edges of fields, target sizes, and (on a phone) fields and filled buttons 44 px tall. */
function inPage(phone) {
  const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  cv.canvas.width = cv.canvas.height = 1;
  const rgba = (c) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); return [...cv.getImageData(0, 0, 1, 1).data]; };
  const lum = ([r, g, b]) => [r, g, b].map((x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; })
    .reduce((s, x, i) => s + x * [0.2126, 0.7152, 0.0722][i], 0);
  const over = (c, b) => c.slice(0, 3).map((x, j) => x * c[3] / 255 + b[j] * (1 - c[3] / 255)); // a see-through edge as it shows
  const ratio = (a, b) => { const [x, y] = [lum(over(a, b)), lum(b)]; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const bgOf = (el) => { for (let e = el; e; e = e.parentElement) { const c = rgba(getComputedStyle(e).backgroundColor); if (c[3] > 128) return c; } return rgba('Canvas'); };
  const shown = (el) => { const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 && el.checkVisibility({ visibilityProperty: true }) && getComputedStyle(el).clipPath !== 'inset(50%)'; }; // not in a closed <details>, not sr-only
  const name = (el) => `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''} "${(el.getAttribute('aria-label') || el.textContent || el.value || '').trim().replace(/\s+/g, ' ').slice(0, 30)}"`;
  const FIELD = 'input:not([type=hidden]):not([type=radio]):not([type=checkbox]):not([type=range]):not([type=file]), select, textarea';
  const TARGET = 'a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button], [tabindex]:not([tabindex="-1"])';
  const out = { edges: [], small: [], short: [], folded: [] };
  // WCAG 1.4.11: a field is known by its edge, so the edge (or its own fill) stands 3:1 against what is behind it.
  for (const el of document.querySelectorAll(FIELD)) {
    if (!shown(el) || el.disabled) continue;
    const s = getComputedStyle(el), behind = bgOf(el.parentElement), fill = rgba(s.backgroundColor);
    const edge = parseFloat(s.borderBottomWidth) > 0 ? ratio(rgba(s.borderBottomColor), behind) : 0;
    const filled = fill[3] > 128 ? ratio(fill, behind) : 0;
    if (Math.max(edge, filled) < 3) out.edges.push(`${name(el)} edge ${edge.toFixed(2)}:1`);
  }
  // The target is the label when a radio or a tick box sits inside one (its whole card is clickable).
  const targets = [...document.querySelectorAll(TARGET)].filter((el) => shown(el) && !el.disabled).map((el) => {
    const box = (el.matches('input[type=radio], input[type=checkbox]') && el.closest('label')) || el;
    // WCAG 2.5.8's exception: a link inside a sentence.
    const inline = el.matches('a') && getComputedStyle(el).display === 'inline' && [...el.parentElement.childNodes].some((n) => n !== el && n.nodeType === 3 && n.textContent.trim());
    return { el, r: box.getBoundingClientRect(), inline };
  });
  const near = (c, r) => Math.hypot(Math.max(r.left - c.x, 0, c.x - r.right), Math.max(r.top - c.y, 0, c.y - r.bottom));
  for (const t of targets) {
    const { r } = t;
    if (t.inline || (r.width >= 24 && r.height >= 24)) continue;
    // ...or the spacing exception: a 24 px circle on its centre touches no other target and no other small target's circle.
    const c = { x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 };
    const clash = targets.some((u) => u !== t && !u.el.contains(t.el) && !t.el.contains(u.el) && (near(c, u.r) < 12
      || ((u.r.width < 24 || u.r.height < 24) && !u.inline && Math.hypot(c.x - (u.r.left + u.r.right) / 2, c.y - (u.r.top + u.r.bottom) / 2) < 24)));
    if (clash) out.small.push(`${name(t.el)} ${Math.round(r.width)}×${Math.round(r.height)} px`);
  }
  // A step's name on the progress line reads whole on one line, clear of the next name and inside the screen. Down the
  // rail's column (FLOW2, from 1024 px) a name has the column's width to itself, and a long one takes a second line.
  const names = [...document.querySelectorAll('.steps .step-name')].filter(shown).map((el) => { const t = document.createRange(); t.selectNodeContents(el); return { el, r: t.getBoundingClientRect(), line: parseFloat(getComputedStyle(el).lineHeight) }; });
  names.forEach(({ el, r, line }, i) => {
    const next = names[i + 1], gap = next && Math.abs(next.r.top - r.top) < line ? next.r.left - r.right : Infinity;
    const down = getComputedStyle(el.closest('.steps')).gridTemplateColumns.split(' ').length === 1;
    if (r.height > line * 1.5 && !down) out.folded.push(`${name(el)} on ${Math.round(r.height / line)} lines`);
    else if (gap < 4) out.folded.push(`${name(el)} ${gap.toFixed(1)} px from the next name`);
    else if (r.left < 0 || r.right > innerWidth) out.folded.push(`${name(el)} runs off the screen`);
  });
  if (phone) {
    // The main controls: fields, and buttons filled with the accent (the main action, docs/DESIGN.md).
    const probe = document.body.appendChild(Object.assign(document.createElement('i'), { style: 'background: var(--accent)' }));
    const accent = getComputedStyle(probe).backgroundColor;
    probe.remove();
    for (const el of document.querySelectorAll(`${FIELD}, button`)) {
      if (!shown(el) || el.disabled) continue;
      if (el.matches('button') && getComputedStyle(el).backgroundColor !== accent) continue;
      const r = el.getBoundingClientRect();
      if (r.height < 44 || r.width < 44) out.short.push(`${name(el)} ${Math.round(r.width)}×${Math.round(r.height)} px`);
    }
  }
  return out;
}

/** Runs in the page under reduced motion: anything that still moves. */
function moving() {
  const sec = (v) => Math.max(...v.split(',').map((x) => parseFloat(x) * (x.trim().endsWith('ms') ? 0.001 : 1)));
  const out = [];
  for (const el of document.querySelectorAll('*')) {
    const s = getComputedStyle(el);
    if ((s.transitionProperty !== 'none' && sec(s.transitionDuration) > 0.01) || (s.animationName !== 'none' && sec(s.animationDuration) > 0.01)) out.push(`${el.tagName.toLowerCase()}.${[...el.classList].slice(0, 3).join('.')}`);
  }
  if (getComputedStyle(document.documentElement).scrollBehavior === 'smooth') out.push('html scrolls smoothly');
  return out;
}

/**
 * Tabs through the page from the top: each control it reaches must show a focus of 3:1 against what is behind it (an
 * outline, a ring, or the browser's own); each shown control must be reached (a radio group by any one of its radios).
 */
async function keyboard(page) {
  const all = await page.evaluate(() => {
    const shown = (el) => { const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 && el.checkVisibility({ visibilityProperty: true }) && getComputedStyle(el).clipPath !== 'inset(50%)'; }; // not in a closed <details>, not sr-only
    const els = [...document.querySelectorAll('a[href], button, input:not([type=hidden]), select, textarea, summary, [tabindex]:not([tabindex="-1"])')]
      .filter((el) => shown(el) && !el.disabled && el.tabIndex >= 0);
    els.forEach((el, i) => { el.dataset.dcKey = el.type === 'radio' && el.name ? `radio:${el.name}` : String(i); });
    // A layer drawn behind the page (the speck sky, sky.ts: z-index below 0) hides nothing.
    for (const el of document.querySelectorAll('body *')) { const s = getComputedStyle(el); if (/sticky|fixed/.test(s.position) && !(parseInt(s.zIndex, 10) < 0)) el.dataset.dcBand = ''; }
    // Tab from the top of the page, wherever the state's last step left the focus.
    const start = document.body.insertBefore(Object.assign(document.createElement('span'), { tabIndex: -1, id: 'dc-start' }), document.body.firstChild);
    start.focus();
    return [...new Set(els.map((el) => el.dataset.dcKey))];
  });
  const reached = new Set(), unseen = [];
  let last = '';
  for (let i = 0; i < all.length * 3 + 30; i++) {
    await page.keyboard.press('Tab');
    const f = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
      cv.canvas.width = cv.canvas.height = 1;
      const rgba = (c) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); return [...cv.getImageData(0, 0, 1, 1).data]; };
      const lum = ([r, g, b]) => [r, g, b].map((x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }).reduce((s, x, j) => s + x * [0.2126, 0.7152, 0.0722][j], 0);
      const ratio = (a, b) => { const [x, y] = [lum(over(a, b)), lum(b)]; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
      const over = (c, b) => c.slice(0, 3).map((x, j) => x * c[3] / 255 + b[j] * (1 - c[3] / 255)); // a see-through ring as it shows
      const bgOf = (e) => { for (; e; e = e.parentElement) { const c = rgba(getComputedStyle(e).backgroundColor); if (c[3] > 128) return c; } return rgba('Canvas'); };
      const s = getComputedStyle(el), behind = bgOf(el.parentElement);
      let best = 0;
      if (s.outlineStyle === 'auto') best = 3; // the browser's own two-colour ring
      else if (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 1) best = ratio(rgba(s.outlineColor), behind);
      for (const m of s.boxShadow === 'none' ? [] : s.boxShadow.matchAll(/((?:rgba?|oklab|oklch|lab|lch|color)\([^)]*\)|#[0-9a-f]+)[^,]*?(\d+(?:\.\d+)?)px(?=\s*(?:,|$))/gi)) {
        if (parseFloat(m[2]) >= 1) best = Math.max(best, ratio(rgba(m[1]), behind));
      }
      // A drawn shape (a room on the plan, estimate/Drawn.tsx) shows its focus as a ring drawn over it in the same picture,
      // measured as it shows, against the page behind the picture.
      const drawn = el instanceof SVGElement && el.ownerSVGElement?.querySelector('[data-focus-ring]');
      if (drawn && ['x', 'y', 'width', 'height'].every((k) => drawn.getAttribute(k) === el.getAttribute(k))) {
        const d = getComputedStyle(drawn);
        if (parseFloat(d.strokeWidth) >= 1) best = Math.max(best, ratio(rgba(d.stroke), behind));
      }
      // WCAG 2.4.11: the focused control not wholly hidden by a sticky or fixed band (the answer bar).
      // A control drawn above the band (the skip link, on top while focused) is not under it.
      const r = el.getBoundingClientRect(), onTop = el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
      const hidden = !onTop && [...document.querySelectorAll('[data-dc-band]')].some((b) => {
        if (b.contains(el)) return false;
        const q = b.getBoundingClientRect();
        return q.height > 0 && r.top >= q.top && r.bottom <= q.bottom && r.left >= q.left && r.right <= q.right;
      });
      return { hidden, key: el.dataset.dcKey ?? '', what: `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''} "${(el.textContent || el.value || '').trim().replace(/\s+/g, ' ').slice(0, 30)}"`, best };
    });
    if (!f) { if (reached.size) break; continue; } // past the last control
    if (f.key && f.key === last) continue; // a month or date field takes Tab once per part
    if (f.key && reached.has(f.key)) break; // back round to the first control
    last = f.key;
    if (f.key) reached.add(f.key);
    if (f.best < 3) unseen.push(`${f.what} focus ${f.best.toFixed(2)}:1`);
    if (f.hidden) unseen.push(`${f.what} hidden under a sticky band`);
  }
  await page.evaluate(() => { document.getElementById('dc-start')?.remove(); for (const el of document.querySelectorAll('[data-dc-band]')) delete el.dataset.dcBand; });
  const missed = all.filter((k) => !reached.has(k));
  const names = missed.length ? await page.evaluate((ks) => ks.map((k) => {
    const el = document.querySelector(k.startsWith('radio:') ? `input[name="${k.slice(6)}"]` : `[data-dc-key="${k}"]`);
    // A control gone from the page (a sheet that closes as the focus leaves it, NEW1) is not one Tab missed.
    return el ? `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''} "${(el.textContent || '').trim().slice(0, 30)}"` : '';
  }), missed) : [];
  return { unseen, missed: names.filter(Boolean) };
}

/** Every measure for the page as it stands, as lines `check: what`; the caller sets the width, the scheme and the state. */
export async function measure(page, { phone, keys = true } = {}) {
  const lines = [];
  await page.evaluate(AXE);
  // axe runs from the page's top, the fonts in: its target-size counts a control cut by the window's edge as small, so where a
  // state happened to scroll decided the result (#fld-home-flat 10 px above the edge, one CI run in several; D-TECH-43).
  const axe = await page.evaluate(async () => {
    await document.fonts.ready;
    const y = scrollY;
    // The same for a control a sticky bar happens to cover at that scroll (the report's check row under its bar, UX1b): the
    // bars keep their place in the flow without sticking while axe runs, so they are still measured, where they stand: their
    // `top` set aside too, or a relative bar moves down by it, over the boxes under it (the rail of heads, UX-28's --pin).
    const stuck = [...document.querySelectorAll('body *')].filter((el) => getComputedStyle(el).position === 'sticky');
    const was = stuck.map((el) => ['position', 'top'].map((k) => [k, el.style.getPropertyValue(k), el.style.getPropertyPriority(k)]));
    for (const el of stuck) { el.style.setProperty('position', 'relative', 'important'); el.style.setProperty('top', 'auto', 'important'); }
    scrollTo({ top: 0, behavior: 'instant' });
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    // And at rest, as `settled` judges words (UX-19.4): the scroll to the top can bring the report's verdict into view, and
    // the answer bar then fades its own verdict out; axe read it mid-fade, at 0.8 opacity, as text too faint.
    // The name turns Artha to अर्थ on a clock (site/src/logo.ts): held as a pointer holds it, so no turn starts while axe
    // reads; a turn already under way ends in the wait below (axe read अर्थ mid-fade as text too faint, PR #505).
    const names = [...document.querySelectorAll('[data-logo]')];
    for (const a of names) a.dispatchEvent(new PointerEvent('pointerenter'));
    await Promise.race([new Promise((r) => setTimeout(r, 3000)),
      Promise.all(document.getAnimations().filter((a) => a.effect?.getComputedTiming().endTime !== Infinity).map((a) => a.finished.catch(() => {})))]);
    const found = (await window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }, resultTypes: ['violations'],
    })).violations.map((x) => `${x.id} (${x.impact}, ${x.nodes.length}): ${x.nodes[0]?.target.join(' ')}`);
    for (const a of names) a.dispatchEvent(new PointerEvent('pointerleave'));
    stuck.forEach((el, k) => was[k].forEach(([p, v, i]) => (v ? el.style.setProperty(p, v, i) : el.style.removeProperty(p))));
    scrollTo({ top: y, behavior: 'instant' });
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    return found;
  });
  for (const x of axe) lines.push(`axe: ${x}`);
  const m = await page.evaluate(inPage, phone);
  for (const x of m.edges) lines.push(`field edge below 3:1: ${x}`);
  for (const x of m.small) lines.push(`target below 24 px: ${x}`);
  for (const x of m.short) lines.push(`below 44 px on a phone: ${x}`);
  for (const x of m.folded) lines.push(`step name not on one clear line: ${x}`);
  // A sticky panel holds at most one screen (UX-32 B1, lesson 5): one that scrolls inside hides what is below its fold.
  const held = await page.evaluate(() => [...document.querySelectorAll('main *')].filter((el) => {
    const s = getComputedStyle(el);
    return s.position === 'sticky' && /auto|scroll/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 2 && el.checkVisibility();
  }).map((el) => `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}${el.dataset.testid ? `[${el.dataset.testid}]` : ''} ${el.scrollHeight} px in ${el.clientHeight}`));
  for (const x of held) lines.push(`sticky panel scrolls inside: ${x}`);
  if (keys) {
    const k = await keyboard(page);
    for (const x of k.unseen) lines.push(`focus not seen: ${x}`);
    for (const x of k.missed) lines.push(`not reached by Tab: ${x}`);
  }
  return lines;
}

/** The CMA's Professional (MODE4c): one form in heads, the pill above it turning on the boxes Professional adds. */
const forms = async (page) => {
  await page.getByTestId('report').waitFor();
  if (await page.getByTestId('report').getAttribute('data-mode') !== 'pro') await page.getByTestId('mode-pro').click();
  await page.locator('[data-testid="report"][data-mode="pro"]').waitFor();
};
/** The CMA's Simple way (MODE4c): where the figures are, then Next; the sales, when given, typed in their box and Next again. */
const simple = async (page, way, sales) => {
  await page.getByTestId(`cma-way-${way}`).click();
  await page.getByTestId('cma-next').click();
  if (sales) { await leave(page, '#fld-cma-proj-sales', sales); await page.getByTestId('cma-next').click(); }
};
// A CMA year's boxes are hidden on a phone until its year is picked (UXR6): the year's button first.
// A box named by its label (`field=…, 2023-24`) picks its year by the button that reads it, as the site check does.
export const leave = async (page, sel, value) => {
  const year = /, (\d{4}-\d\d)$/.exec(sel)?.[1], y = /^#fld-cma-(a1|a2|a3|est|proj)-/.exec(sel)?.[1];
  const pick = y ? page.getByTestId(`cma-year-${y}`) : page.locator('[role="group"][aria-label="The year shown"] button:visible', { hasText: year ?? 'none' }).first();
  if ((year || y) && !(await page.locator(sel).isVisible()) && await pick.count()) await pick.click();
  await page.fill(sel, value); await page.press(sel, 'Tab');
};
/** One running loan on its card, at its minimum (Rahul, 22-11-2026, point 13): the amount taken, rate, month taken
 * ('YYYY-MM'), tenure and holiday in months, and the holiday's interest when there is a holiday. */
export const fillCard = async (page, i, { amount, rate, taken, tenure, holiday = '0', interest }) => {
  const id = `loan-${i}`;
  await page.getByTestId(`${id}-amount`).fill(amount);
  await page.getByTestId(`${id}-rate`).fill(rate);
  await page.getByTestId(`${id}-taken-m`).selectOption(taken.slice(5, 7));
  await page.getByTestId(`${id}-taken-y`).selectOption(taken.slice(0, 4));
  await page.getByTestId(`${id}-tenure`).fill(tenure);
  await page.getByTestId(`${id}-holiday`).fill(holiday);
  if (interest) await page.getByTestId(`${id}-interest-${interest}`).click();
};
// The DSCR is one form in five heads (MODE4, site/src/dscr/heads.ts): each question answered in its box, head by head in
// the order shown (a choice picked, a figure typed and left, a card filled and saved, or None); a fact not given is None.
// `stop` leaves that question's figure typed and not yet taken. The page is driven through stepped() (openAt), which
// opens the head that holds a box.
const BOOK_KEYS = ['pbt', 'tax', 'depreciation', 'interestTL', 'interestOther', 'principalTL'];
const answerAll = async (page, given, stop) => {
  await page.getByTestId('report').waitFor();
  const seen = [];
  for (let i = 0; i < 20; i++) {
    const ids = await page.locator('[data-testid="report"] section[data-step] > [data-fact]').evaluateAll((es) => es.map((e) => e.dataset.fact));
    const step = ids.find((x) => !seen.includes(x));
    if (!step) break;
    seen.push(step);
    const v = given[step] ?? '', save = () => page.getByTestId("dscr-next").click();
    if (step === 'borrower') await page.check(`#fld-fd-borrower-${v || 'firm'}`);
    // The latest audited year; a new business (the plan's walk, REV7) unless given.
    else if (step === 'fy') await page.check(`#fld-fd-fy-${v || 'new'}`);
    // The audited year's six lines, '|' between them (REV7): the profit and tax on their step (FLOW3), the loans' lines on the next.
    else if (step === 'pl' || step === 'books') {
      const lines = (given.books ?? '').split('|'), from = step === 'pl' ? 0 : 3;
      for (let k = from; k < from + 3; k++) if (lines[k]) await page.getByTestId(`size-0-${BOOK_KEYS[k]}`).fill(lines[k]);
      await save();
    }
    // The year ahead: 'estimate 16.5 L' or 'growth 10'.
    else if (step === 'ahead') {
      const [by, ...rest] = (v || 'growth 0').split(' ');
      await page.getByTestId(`ahead-${by}`).click();
      await page.getByTestId(`ahead-${by}-in`).fill(rest.join(' '));
      await save();
    }
    // The years, with the holiday inside them ('5' or '5 6 paid').
    else if (step === 'years') {
      const [years, holiday = '0', interest] = v.split(' ');
      await page.getByTestId('years-in').fill(years);
      await page.getByTestId('repay-holiday').fill(holiday);
      if (interest) await page.getByTestId(`repay-interest-${interest}`).click();
      if (step === stop) return;
      await save();
    }
    // Sizing on the audited years: No unless given.
    else if (step === 'sizing') { await page.getByTestId('size-no').click(); await save(); }
    // The new loan's start on its card: by EMI from this month.
    else if (step === 'repayment') { if (step === stop) return; await page.getByTestId('repay-how-emi').click(); await save(); }
    // The loans running, each on a card; None unless given.
    else if (step === 'emis' && v) {
      for (const [k, c] of v.entries()) { await page.getByTestId('loans-add').click(); await fillCard(page, k, c); }
      await save();
    }
    else if (step === 'emis') await page.locator('[data-fact="emis"] [data-testid="ask-none"]').click();
    else if (v === '' && await page.getByTestId(`dscr-none-${step}`).count()) await page.getByTestId(`dscr-none-${step}`).click();
    else {
      await page.fill(`#fld-fd-${step}`, v);
      if (step === stop) return;
      await page.press(`#fld-fd-${step}`, 'Tab');
    }
  }
  await page.getByTestId('report').waitFor();
};
const facts = (page, [profit, growth, amount, rate, years]) => answerAll(page, { borrower: 'firm', profit, growth, amount, rate, years });
// A fold opened; where the page has no such fold (the DSCR's paper and working stand open, ANSWER2a), nothing to do.
const fold = async (page, id) => { await toLast(page, `details#${id}`); const d = page.locator(`details#${id}`); if (!(await d.count())) return; if (!(await d.evaluate((x) => x.open))) await d.locator(':scope > summary').click(); };
// The planning estimate's six questions (scripts/site-check.mjs: a 2BHK of 1,000 sq ft in Pune); the last, the level, left out when `level` is false.
// MODE4b: one form in four heads, walked by Next as a reader does; Professional shows the same form with its own boxes.
const estHome = async (page) => { await page.check('#fld-work-renovate'); await page.check('#fld-city-pune'); await estPast(page, '#fld-home-flat'); await page.check('#fld-home-flat'); };
// UX-38.1: Professional asks the work, the place and the home on one page; Continue only where the next box is not in view.
const estPast = async (page, box) => { if (!(await page.locator(box).isVisible())) await page.getByTestId('est-next').click(); };
const sixQuestions = async (page, level = true, pro = true, at = '1') => {
  if (pro) await page.getByTestId('mode-pro').click();
  await estHome(page);
  await leave(page, '#fld-carpet', '1,000');
  await page.check('#fld-bhk-2');
  await page.getByTestId('est-next').click();
  if (level) { await page.check(`#fld-level-${at}`); await page.getByTestId('reading-total').waitFor(); }
};
// Case R on the default path, simple mode (REP3, D-UX-112): building 10 L, plant 20 L, a 20 L loan at 10% over 5 years,
// 15,000 boxes a month at ₹100, variable costs 65%, fixed costs 1 L a month, the limit worked out, nothing behind the
// loan; selling from three months after this month, so that it holds on any date. It meets every default benchmark, as
// case R does, so the answer state reads the same kind of answer as before simple mode.
/** The day every page's clock is fixed to (openAt); a case that works out a month from "now" reads this, never the real date. */
export const FIXED_AT = '2026-10-02T10:00:00+05:30';
const caseRSimple = async (page) => {
  const now = new Date(FIXED_AT), sell = new Date(now.getFullYear(), now.getMonth() + 3, 1);
  for (const id of ['field=Partnership firm or LLP', 'field=Neither', 'field=Work it out for me']) await page.check(id);
  for (const [id, value] of [['field=Building and civil works', '10 L'], ['field=Plant and machinery', '20 L'], ['field=Term loan you will ask for', '20 L'], ['field=Interest rate (% a year)', '10'], ['field=Repayment period after the holiday (years)', '5'],
    ['#fld-product-0-name', 'Boxes'], ['#fld-product-0-units', '15,000'], ['#fld-product-0-price', '100'],
    ['field=When will you start selling?', `${sell.getFullYear()}-${String(sell.getMonth() + 1).padStart(2, '0')}`], ['field=Materials and other variable costs (% of sales)', '65'], ['field=Fixed costs a month', '1 L']])
    await leave(page, id, value);
};
// Fictional case R (tests/plan.test.ts, scripts/site-check.mjs) in Professional, every fact but the repayment period unless `whole`.
// One box a fact since MODE3 (ledger UX-24): 60 monthly instalments are 5 years, sales from the month the loan is drawn
// (April 2026), fixed costs of 18 lakh a year 1.5 lakh a month; what backs the loan and the limit's way are asked both ways.
const caseR = async (page, whole = true) => {
  await page.check('field=Partnership firm or LLP');
  // The pill at the top of the form (UX-2.1, UX-24.5): it shows Professional's boxes and changes nothing else.
  await repPro(page);
  await page.check('field=Sales I type, with their growth');
  for (const id of ['field=Neither', 'field=I will type my own', 'field=Equal principal every month']) await page.check(id);
  for (const [id, value] of [['field=Building and civil works', '10 L'], ['field=Plant and machinery', '20 L'], ['field=Furniture and fixtures', '2 L'], ['field=Preliminary and pre-operative expenses', '1 L'],
    ['field=Term loan you will ask for', '25 L'], ['field=Interest rate (% a year)', '10'], ['field=Month the loan is first drawn', '2026-04'], ['#fld-tl-moratorium', '0'], ['field=When will you start selling?', '2026-04'],
    ['field=Sales in a full first year', '1.2 Cr'], ['field=Sales: growth a year (%)', '10'], ['field=Materials and other variable costs (% of sales)', '65'], ['field=Fixed costs a month', '1.5 L'], ['field=Fixed costs: growth a year (%)', '5'], ['field=Working-capital limit you will ask for', '5 L'], ['field=Its interest rate (% a year)', '11']])
    await leave(page, id, value);
  if (whole) await leave(page, 'field=Repayment period after the holiday (years)', '5');
};

/**
 * Each page's states, in the order a user meets them (docs/DESIGN.md, "States"). A state is a function that brings a
 * freshly opened page to it. The design review drives them all; the site check measures those in SITE_STATES too.
 */
/** Fictional case M, in lakh, oldest year first (tests/cma-plan.test.ts, worked by hand there). */
const CASE_M = { sales: [150, 165, 180, 200, 240], otherIncome: [0, 0, 0, 0, 0], materials: [103, 114, 126, 140, 170], otherDirect: [15, 17, 18, 20, 25],
  employees: [9, 10, 11, 12, 14], sga: [6, 7, 7, 8, 10], depreciation: [5, 5, 5, 5, 5], wcInterest: [7.5, 8, 8.5, 9, 12.5], tlInterest: [4.5, 4, 3.5, 3, 2.5],
  tax: [0, 0, 0.25, 0.75, 0.25], drawings: [0, 0, 0.75, 1.25, 0.75], capital: [20, 20, 20, 20, 20], reserves: [4, 4, 4, 5, 5], promoterLoans: [10, 10, 10, 10, 10],
  termLoans: [36, 32, 28, 24, 20], tlDue12: [4, 4, 4, 4, 4], bankWc: [55, 60, 65, 70, 80], creditors: [24, 26, 28, 30, 34], otherCl: [2, 2, 2, 2, 2],
  netBlock: [55, 50, 45, 40, 35], nonCurrent: [10, 10, 10, 10, 10], stock: [32, 35, 38, 40, 48], debtors: [24, 26, 28, 30, 36], cash: [3, 3, 3, 3, 2], otherCa: [27, 30, 33, 38, 40] };

/** The DSCR's audited walk to its books card, case R's lines typed (tests/dscr-rev7.test.ts): a firm, the latest audited
 * year offered first, not sized on the audited years; on the form (MODE4), each in its box. */
const dscrBooks = async (page) => {
  await page.check('#fld-fd-borrower-firm');
  await page.locator('input[name="fld-fd-fy"]').first().check();
  await page.getByTestId('size-no').click(); await page.getByTestId('dscr-next').click();
  for (const [k, t] of ['10 L', '2.5 L', '3 L', '1.5 L', '50,000', '4 L'].entries()) await page.getByTestId(`size-0-${BOOK_KEYS[k]}`).fill(t);
};
/** A worked case put back as the user's saved draft (EMPTY1: every tool opens empty), from tests/fixtures/drafts.json. */
const SEEDS = JSON.parse(readFileSync(fileURLToPath(new URL('../tests/fixtures/drafts.json', import.meta.url)), 'utf8'));
const seed = async (page, name, key) => {
  await page.evaluate(([k, d]) => sessionStorage.setItem(k, d), [key, JSON.stringify(SEEDS[name])]);
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'), null, { timeout: 10000 }).catch(() => {});
  // The kept answers wait on their card (MODE2): carry on, as a returning reader would.
  const go = page.getByTestId('resume-go');
  await go.waitFor({ timeout: 3000 }).catch(() => {});
  if (await go.count()) await go.first().click();
};
const caseK = (page) => seed(page, 'cmaK', 'draft:cma:v1');
/** The projections' case P (PROJ1): audited books that balance at 1,15,00,000; the site check works its limit, 32,29,086. */
export const PROJ_P = { sales: 20000000, otherIncome: 50000, materials: 13000000, otherDirect: 2000000, employees: 1400000, sga: 1000000,
  depreciation: 600000, wcInterest: 350000, tlInterest: 240000, tax: 365000, drawings: 766500, capital: 1500000, reserves: 1000000,
  promoterLoans: 500000, termLoans: 2400000, tlDue12: 400000, bankWc: 3500000, creditors: 2200000, otherCl: 400000, netBlock: 3400000,
  nonCurrent: 100000, stock: 3400000, debtors: 3600000, cash: 200000, otherCa: 800000 };
/** Case P through the projections' default path: audited, its books, this year's estimate and growth, a proprietor;
 * `books` and `growth` run after those steps (the site check's checks between them). */
export async function projectionsP(page, put, { books = async () => {}, growth = async () => {} } = {}) {
  await page.getByText('Audited', { exact: true }).click();
  for (const [h, x] of Object.entries(PROJ_P)) await put(page, `#fld-proj-last-${h}`, String(x));
  await books();
  await put(page, '#fld-proj-est', '2.16 Cr');
  await put(page, '#fld-proj-growth', '10');
  await growth();
  await page.getByText('Proprietor', { exact: true }).click();
}
/** The eligibility's case R1 (ELIG1, tests/eligibility.test.ts): two applicants born 50 and 60 years before the fixed
 * day; null skips an optional question. */
export const eligR1 = (at = FIXED_AT) => {
  const now = new Date(at), born = (n) => `01-${String(now.getMonth() + 1).padStart(2, '0')}-${now.getFullYear() - n}`;
  return { loan: 'home', purpose: 'ready', joint: '2', 'dob|1': born(50), 'dob|2': born(60), name: null, does: null,
    // ELIG10: each applicant's streams, picked and ticked verifiable and continuous on one card.
    'streams|1': { streams: [{ kind: 'business', v: true, c: true }] }, 'streams|2': { streams: [{ kind: 'profession', v: true, c: true }] },
    'profit|1': '1200000', 'profit|2': '900000', depreciation: '0', itrTax: '0', anyRunning: 'false', anyBullets: 'false',
    letting: 'false', value: '50000000', margin: '20', rate: '8.5', years: null, wanted: '20000000', stepPct: '5', downPct: null, balloonPct: null, lump: null, repay: null };
};
/** Fills the eligibility's sheet (ELIG13) from `answers`: a box by its key ("profit|1|0|"), by its question and applicant
 * ("dob|1") or by its question alone; null leaves a box blank; `streams|N` (or `streams`) adds applicant N's incomes,
 * ticks them and gives their ages. `stop` ends the walk after that many boxes. Calls `unknown(key)` for each box the
 * sheet still asks for that the answers do not hold. */
export async function walkEligibility(page, answers, { stop = 400, unknown = () => {} } = {}) {
  // The sheet is the Professional way (ELIG18): the walk opens it first. Simple's steps ask the same boxes of the same
  // engine; Rahul reviews them by eye for now, and their own checks come in a later row (D-UX-429).
  const pro = page.getByTestId('mode-pro');
  if (await pro.count() && await pro.getAttribute('aria-pressed') !== 'true') await pro.click();
  const sheet = page.getByTestId('elig-sheet'), added = new Set(), tried = new Set();
  const of = (k) => { const [id, who] = k.split('|'); return [k, `${id}|${who}`, id].map((x) => answers[x]).find((a) => a !== undefined); };
  const empty = () => sheet.locator('[data-cell]').evaluateAll((els) => els.filter((x) => { const i = x.querySelector('input, select'); return i ? i.value === '' : !x.querySelector('[aria-pressed="true"]'); })
    .map((x) => ({ k: x.dataset.cell, optional: x.dataset.optional !== undefined })));
  let n = 0;
  for (; n < stop; n++) {
    // An applicant's incomes: added, ticked verifiable and continuous, with the age each lasts to and the retirement age.
    const who = (await sheet.locator('section[id^="sec-applicant"]').evaluateAll((r) => r.map((s) => s.id.slice('sec-applicant'.length)))).find((w) => !added.has(w) && (answers[`streams|${w}`] ?? answers.streams));
    if (who) {
      added.add(who);
      const a = answers[`streams|${who}`] ?? answers.streams, sec = sheet.locator(`#sec-applicant${who}`);
      for (const x of a.streams) {
        await sec.getByTestId('sheet-add-income').click(); await sec.getByTestId(`stream-${x.kind}`).click();
        const row = sec.locator(`[data-testid="sheet-income"][data-kind="${x.kind}"]`).last();
        if (x.v) await row.getByTestId('sheet-verifiable').check();
        if (x.c) await row.getByTestId('sheet-continuous').check();
        const age = row.getByTestId(a.retire && await row.getByTestId('sheet-retire').count() ? 'sheet-retire' : 'sheet-age');
        if (a.retire && await row.getByTestId('sheet-retire').count()) { await age.fill(String(a.retire)); await age.press('Tab'); }
        // The age an income counts up to waits under the income's one closed line (ELIG17).
        else if (x.age) { await row.getByTestId('sheet-more').click(); await age.fill(String(x.age)); await age.press('Tab'); }
      }
      continue;
    }
    const k = (await empty()).map((c) => c.k).find((c) => !tried.has(c) && of(c) != null);
    if (!k) break;
    tried.add(k);
    const v = String(of(k)), c = sheet.locator(`[data-cell="${k}"]`);
    if (await c.locator('select').count()) await c.locator('select').selectOption(v);
    else if (await c.locator('input').count()) { await c.locator('input').fill(v); await c.locator('input').press('Tab'); }
    else await c.locator(`[data-v="${v}"]`).click();
    await page.waitForTimeout(40);
  }
  if (n < stop) for (const c of await empty()) if (!c.optional && of(c.k) === undefined) unknown(c.k);
}
export const STATES = {
  // The DSCR (MODE4): one form in five heads from the first paint, the who head in hand; no first screen and no walk of
  // questions one a screen (deleted on purpose). `start` is the form as it opens; `choice` its first choice in hand.
  '/dscr/': {
    start: async () => {},
    // A figure typed in its box and not yet taken: the profit, after the who head's two choices.
    ask: async (page) => { await page.check('#fld-fd-borrower-firm'); await page.check('#fld-fd-fy-new'); await page.fill('#fld-fd-profit', '5 L'); },
    // The audited walk (REV7): the latest year's lines with the base worked under them, then the year ahead.
    books: async (page) => { await dscrBooks(page); },
    ahead: async (page) => { await dscrBooks(page); await page.getByTestId('dscr-next').click(); await page.getByTestId('ahead-estimate').click(); await page.getByTestId('ahead-estimate-in').fill('16.5 L'); },
    // The first choice in hand, as a keyboard reader reaches it (the old walk's first question screen, deleted on purpose).
    choice: async (page) => { await page.focus('#fld-fd-borrower-proprietor'); },
    error: async (page) => { await page.check('#fld-fd-borrower-firm'); await page.check('#fld-fd-fy-new'); await page.fill('#fld-fd-profit', 'seventy'); await page.press('#fld-fd-profit', 'Tab'); },
    // Fictional case S (tests/dscr-worked.test.ts): short of the target, the ways that work under the reading.
    // UX-30.1: the verdict and its ways have their own page, the rail's last stop.
    plan: async (page) => { await facts(page, ['4.5 L', '0', '12 L', '12', '5']); await tapHead(page, 'dscr-head-answer'); },
    used: async (page) => { await facts(page, ['4.5 L', '0', '12 L', '12', '5']); await tapHead(page, 'dscr-head-answer'); await page.getByTestId('use-longer').click(); },
    // Professional (MODE4: the pill's view of the same form), case A′'s quick path typed in (tests/dscr-page.test.ts):
    // 12 L at 12% over 42 months with a 6-month holiday whose interest is paid, drawn April 2026 and repaid quarterly;
    // 5 L of profit growing 10% a year.
    pro: async (page) => {
      await page.getByTestId('mode-pro').click();
      await answerAll(page, { borrower: 'firm', fy: 'new', profit: '5 L', growth: '10', amount: '12 L', rate: '12', years: '3.5 6 paid' }, 'repayment');
      await page.selectOption('#repay-drawn-y', '2026'); await page.selectOption('#repay-drawn-m', '04');
      await page.getByTestId('repay-how-quarterly').click(); await page.getByTestId('dscr-next').click();
    },
    // A case that meets the target with the working open, then the paper with the borrower and the lender named.
    result: async (page) => { await facts(page, ['5 L', '10', '10 L', '12', '5']); await fold(page, 'working'); },
    download: async (page) => {
      // A loan running and the depreciation too, so the card, its timeline and the read-backs are measured.
      await answerAll(page, { borrower: 'firm', profit: '5 L', growth: '10', amount: '10 L', rate: '12', years: '5', depreciation: '40,000',
        emis: [{ amount: '4 L', rate: '11', taken: '2024-03', tenure: '60', holiday: '0' }] });
      // PR #505: on a desktop the walk stops on Your case; the paper is on the answer's own stop, reached as a reader does.
      await tapHead(page, 'dscr-head-answer');
      await toLast(page, '[data-testid="paper"]');
      await leave(page, 'field=Borrower’s name', 'Asha Traders');
      await leave(page, 'field=Lender', 'A bank');
      await page.getByTestId('paper').scrollIntoViewIfNeeded();
    },
  },
  // CMA data (UX1): fictional case K (tests/cma.test.ts), put back as a saved draft.
  '/cma/': {
    empty: async () => {},
    // The Simple way (MODE4c): the typed year's 25 boxes under the books head, and the first limit from the sales alone.
    books: async (page) => { await simple(page, 'type'); },
    first: async (page) => { await simple(page, 'none', '100 L'); },
    partly: async (page) => { await forms(page); await leave(page, 'field=Net sales (without GST), 2023-24', '300 L'); },
    // The sales of every year and fresh, but no other head: the result says what it still needs.
    provisional: async (page) => { await forms(page);
      for (const [y, v] of [['a1', '300 L'], ['a2', '340 L'], ['a3', '390 L'], ['est', '450 L'], ['proj', '520 L']]) await leave(page, `#fld-cma-${y}-sales`, v);
      await page.check('field=A fresh or enhanced limit…');
    },
    error: async (page) => { await forms(page); await leave(page, 'field=Net sales (without GST), 2023-24', 'seventy'); },
    // Fictional case M (tests/cma-plan.test.ts), fresh, the collateral left empty: it misses four levels and the security
    // cover, 1.17 on its own assets, waits for the collateral (DESIGN-LESSONS 11: the case that breaks, UX5c).
    missed: async (page) => { await forms(page);
      for (const [i, y] of ['a1', 'a2', 'a3', 'est', 'proj'].entries()) for (const [h, xs] of Object.entries(CASE_M)) await leave(page, `#fld-cma-${y}-${h}`, `${xs[i]} L`);
      await leave(page, 'field=Limit you have today, from all banks', '60 L');
      await page.check('field=A fresh or enhanced limit…');
    },
    // Case K comes back as a saved draft (EMPTY1), on its check, then in Professional (MODE4c).
    result: async (page) => { await caseK(page); await forms(page); },
    plan: async (page) => { await caseK(page); await forms(page); await page.getByTestId('cma-viable').click(); },
    download: async (page) => {
      await caseK(page); await forms(page);
      await leave(page, 'field=Business’s name', 'K Steel Furniture Pvt Ltd');
      await page.locator('#download').scrollIntoViewIfNeeded();
    },
  },
  // The planning estimate first, then the typed quotation, its second path (UX1).
  '/estimate/': {
    empty: async () => {},
    partly: async (page) => { await estHome(page); },
    // Five of six answered: the Cost page's provisional figure, marked with what it leaves out (UX-30.1: its own page).
    provisional: async (page) => { await sixQuestions(page, false); await tapHead(page, 'est-head-cost'); },
    error: async (page) => { await estHome(page); await leave(page, '#fld-carpet', 'seventy'); },
    result: async (page) => sixQuestions(page),
    // MODE4b: Simple's form, its six answered, and the verdict on its Cost page (UX-30.1).
    simple: async (page) => sixQuestions(page, true, false, '3'),
    // A section opened and a line's drawer with its choices: the controls beside the figure they change.
    plan: async (page) => {
      await sixQuestions(page);
      await page.getByTestId('pl-card-flooring').locator('summary').first().click();
      await page.getByTestId('pl-open-living:floor:floor-skirting').click();
    },
    download: async (page) => {
      await sixQuestions(page);
      await page.getByTestId('to-download').click();
      await leave(page, 'field=Owner’s name', 'Asha Rao');
      await leave(page, '#fld-pl-property', 'Flat 4, Example Towers, Pune');
      await page.locator('#fld-pl-property').scrollIntoViewIfNeeded();
    },
    // The contractor's quotation (scripts/site-check.mjs, P2) once the walk's new house exists (UX-39.4): two lines, GST at 18%, no contingency yet.
    typed: async (page) => {
      await page.check('#fld-work-build'); await page.check('#fld-city-pune');
      await estPast(page, '#fld-floors-2'); await page.check('#fld-floors-2');
      await leave(page, '#fld-carpet', '1,200'); await page.check('#fld-bhk-3');
      await page.getByTestId('est-next').click(); await page.check('#fld-level-1'); await page.getByTestId('reading-total').waitFor();
      await page.locator('#typed-path > summary').click();
      await page.selectOption('#fld-item-1-head', 'earthwork');
      await leave(page, '#fld-item-1-description', 'Excavation for foundations');
      await leave(page, '#fld-item-1-quantity', '45');
      await leave(page, '#fld-item-1-rate', '350');
      await page.check('field=Add GST to the rates');
      await leave(page, 'field=GST rate (%)', '18');
    },
  },
  // The project report on fictional case R (UX1), in Simple and in Professional (REP3; one form, two views, MODE3).
  '/project-report/': {
    empty: async () => {},
    partly: async (page) => { await page.check('field=Partnership firm or LLP'); await leave(page, 'field=Building and civil works', '10 L'); },
    provisional: async (page) => caseR(page, false),
    error: async (page) => { await page.check('field=Partnership firm or LLP'); await leave(page, 'field=Term loan you will ask for', 'seventy'); },
    // The answer in Simple (D-UX-112); the rest in Professional.
    // FLOW3 (D-UX-433): the answer comes at the end, on Your report.
    result: async (page) => { await caseRSimple(page); await tapHead(page, 'rep-head-check'); },
    expert: async (page) => { await caseR(page); await tapHead(page, 'rep-head-check'); },
    // Case R with its sales cut to 70 lakh (tests/viable.test.ts): it misses a lender's levels (DESIGN-LESSONS 11, UX5c).
    missed: async (page) => { await caseR(page); await leave(page, 'field=Sales in a full first year', '70 L'); await tapHead(page, 'rep-head-check'); },
    plan: async (page) => { await caseR(page); await page.getByTestId('rep-room-more').waitFor({ state: 'attached' }); await page.getByTestId('rep-worse').locator('summary').first().click(); await page.getByTestId('rep-room-more').locator('summary').click(); },
    download: async (page) => {
      await caseR(page);
      await leave(page, 'field=Business’s name', 'Asha Packaging');
      await leave(page, 'field=What the business does', 'Manufacture of corrugated boxes');
      await page.locator('#download').scrollIntoViewIfNeeded();
    },
  },
  '/': { page: async () => {} },
  // The three newer tools (RC1): empty, part answered, and the result of a worked case.
  '/eligibility/': {
    empty: async () => {},
    ask: async (page) => { await walkEligibility(page, eligR1(), { stop: 8 }); },
    result: async (page) => { await walkEligibility(page, eligR1()); await page.getByTestId('elig-largest').waitFor({ timeout: 10000 }).catch(() => {}); },
  },
  '/projections/': {
    empty: async () => {},
    result: async (page) => { await projectionsP(page, leave); await page.getByTestId('proj-limit').waitFor({ timeout: 10000 }).catch(() => {}); },
  },
  // The client book (SUBS2): empty, and with the worked example's client open.
  '/clients/': {
    empty: async () => {},
    client: async (page) => { await page.getByTestId('clients-example').click(); await page.getByTestId('client-card').waitFor({ timeout: 10000 }).catch(() => {}); },
  },
  '/repayment-schedule/': {
    empty: async () => {},
    // A draft put back as it loads: no tap, so the focus test reads it as a page load (lostFocus).
    kept: async (page) => { await seed(page, 'scheduleExample', 'draft:schedule:v1'); await page.locator('#answer').getByText('78 instalments').first().waitFor({ timeout: 10000 }).catch(() => {}); },
  },
  // The policy pages (LEGAL1), the site map (MAP1) and the report's specimen (LIB1): read as they load.
  ...Object.fromEntries(['/privacy/', '/terms/', '/not-advice/', '/refunds/', '/contact/', '/about/', '/site-map/', '/project-report/specimen/', '/404'].map((p) => [p, { page: async () => {} }])),
};

/** After a state's last step the focus is still on a control, never dropped to the page (WCAG 2.4.3; DESIGN-LESSONS lesson 1, recurred on /cma/ and /project-report/ in UX1). */
export async function lostFocus(page, state) {
  // States that take no step: the page as it loads, a draft put back, the DSCR's front door.
  if (state === 'empty' || state === 'page' || state === 'kept' || state === 'start') return [];
  // Two frames first: a control that removes itself moves the focus on the next frame.
  return await page.evaluate(async () => { await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); return document.activeElement === document.body || !document.activeElement; }) ? ['focus: dropped to the page after the last step (WCAG 2.4.3)'] : [];
}

/** The states the site check measures beside each page as it loads: an error, the plan's sliders, the result and the download row. */
export const SITE_STATES = ['error', 'plan', 'download'];

/** Opens a page as the site check does, at a width and in a scheme. */
export async function openAt(browser, url, { width = 'phone', scheme = 'light', reducedMotion = 'no-preference' } = {}) {
  const ctx = await browser.newContext({ viewport: WIDTHS[width] ?? width, colorScheme: scheme, reducedMotion });
  const page = await ctx.newPage();
  await page.clock.setFixedTime(new Date(FIXED_AT));
  await page.goto(url, { waitUntil: 'networkidle' });
  // An island behind a closed line wakes when it is opened (client:visible, the typed quotation, UXR7).
  await page.waitForFunction(() => ![...document.querySelectorAll('astro-island[ssr]')].some((i) => !i.closest('details:not([open])')), null, { timeout: 10000 }).catch(() => {});
  // The report opens on its form, Simple's boxes shown (MODE3, ledger UX-24.1): no first screen to pass.
  if (/^\/project-report\/$/.test(new URL(url).pathname)) await repReady(page);
  return { ctx, page: /^\/(project-report|dscr|projections|repayment-schedule|estimate|cma)\//.test(new URL(url).pathname) ? stepped(page) : page };
}

/** The measure's own cases: five cut (each a way F-1 saw or could), five hidden or whole on purpose. */
const CLIP_CASES = `<style>body{font:16px sans-serif;margin:0}</style>
<div style="width:60px;overflow:hidden;white-space:nowrap">Sales growth</div>
<div style="width:200px;overflow:hidden"><span style="display:inline-block;margin-left:-20px">ALREADY</span></div>
<div style="width:60px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis">Ellipsis words</div>
<div style="height:20px;overflow:hidden;width:80px">two lines of words here</div>
<p style="white-space:nowrap;margin-left:300px">off the screen</p>
<span style="position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)">reader only</span>
<details><summary>Open</summary>closed part</details>
<div style="display:flex;flex-wrap:wrap;height:1lh;overflow:hidden;width:30px"><span style="width:0;height:1lh"></span><span style="white-space:nowrap">2026-27</span></div>
<div style="overflow-x:clip;width:220px"><div style="overflow-x:auto;width:200px"><table><tr><td style="white-space:nowrap">a wide table that scrolls sideways for sure</td></tr></table></div></div>
<div style="width:300px;overflow:hidden">fits whole</div>`;
const CLIP_SEEN = ['Sales growth', 'ALREADY', 'Ellipsis words', 'two lines', 'off the screen'];
/** Every width a word must stay whole at (F-1 point 1): the two phones, a tablet, a small and a large laptop, a wide screen. */
export const CLIP_WIDTHS = [360, 390, 768, 1024, 1280, 1440];
/**
 * Runs in the page: every word that shows only in part (F-1 point 1, 26-11-2026: "Sales grow" lost its "th", "ALREAD" was
 * cut at the left). A line of text is clipped when a box that hides its overflow (hidden or clip, on that axis) shows
 * some of it and hides the rest, or when it runs off the screen. A line hidden whole is meant to be (a closed part, a
 * line for a screen reader), and one in a box that scrolls can be scrolled to; an ellipsis cuts words, so it counts.
 */
export function clippedWords() {
  const out = new Set();
  const say = (el, why) => out.add(`${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? `.${el.className.trim().split(/\s+/)[0]}` : ''} "${el.textContent.trim().replace(/\s+/g, ' ').slice(0, 40)}" ${why}`);
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.textContent.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) });
  for (let n; (n = walk.nextNode());) {
    const el = n.parentElement;
    if (!el || el.closest('script, style, noscript, template') || !el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
    const range = document.createRange(); range.selectNodeContents(n);
    const lines = [...range.getClientRects()].filter((r) => r.width > 0.5 && r.height > 0.5);
    if (!lines.length) continue;
    // A line kept for a screen reader (a box of a pixel or none, or clipped away) is hidden on purpose.
    let reader = false, scrolls = false;
    for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
      const st = getComputedStyle(e), b = e.getBoundingClientRect();
      if ((/hidden|clip/.test(st.overflowX + st.overflowY) && (b.width <= 2 || b.height <= 2)) || (st.clip !== 'auto' && st.position === 'absolute') || st.clipPath.startsWith('inset(50%')) { reader = true; break; }
      if (/auto|scroll/.test(st.overflowX)) scrolls = true;
    }
    if (reader) continue;
    // Out from the word, each box that hides what spills (its own box first: "Sales grow" lost its "th" so): a line
    // it hides whole is meant to be (a closed part, a label that drops out of a narrow slot); one it cuts is a clip.
    let shown = lines, cut = '', faded = false;
    for (let e = el; e && e !== document.documentElement && shown.length && !cut; e = e.parentElement) {
      const st = getComputedStyle(e);
      if (/^(inline|contents)$/.test(st.display)) continue; // overflow does not apply to an inline box
      if (st.maskImage !== 'none') faded = true;
      const x = /hidden|clip/.test(st.overflowX), y = /hidden|clip/.test(st.overflowY);
      const sx = /auto|scroll/.test(st.overflowX), sy = /auto|scroll/.test(st.overflowY);
      if (!x && !y && !sx && !sy) continue;
      const b = e.getBoundingClientRect(), L = b.left + e.clientLeft, T = b.top + e.clientTop, R = L + e.clientWidth, B = T + e.clientHeight;
      // A box that scrolls shows only its window of a line; the rest is scrolled to, not cut, so the boxes outside it judge
      // only that window (a wide table in its scroller inside a page that clips its sides: the report's specimen).
      if (sx || sy) shown = shown.map((r) => ({ left: sx ? Math.max(r.left, L) : r.left, right: sx ? Math.min(r.right, R) : r.right,
        top: sy ? Math.max(r.top, T) : r.top, bottom: sy ? Math.min(r.bottom, B) : r.bottom })).filter((r) => r.right - r.left > 0.5 && r.bottom - r.top > 0.5);
      if (!x && !y) continue;
      shown = shown.filter((r) => !(x && (r.right <= L + 0.5 || r.left >= R - 0.5)) && !(y && (r.bottom <= T + 0.5 || r.top >= B - 0.5)));
      // A foot that fades out on the way (a page's thumbnail, global.css) shows the text runs on: a cut there is meant.
      const cutX = x && shown.some((r) => r.left < L - 1 || r.right > R + 1), cutY = y && !faded && shown.some((r) => r.top < T - 3 || r.bottom > B + 3);
      if (cutX || cutY) cut = `cut ${cutX ? 'at the side' : 'at the top or bottom'} by ${e === el ? 'its own box' : `${e.tagName.toLowerCase()}.${String(e.className).trim().split(/\s+/)[0]}`}`;
    }
    if (cut) say(el, cut);
    // Off the screen counts only for a line that shows, outside a box that scrolls sideways (a wide table is scrolled to).
    else if (!scrolls && shown.some((r) => r.right > innerWidth + 1 || r.left < -1) && shown.some((r) => r.right > 0 && r.left < innerWidth)) say(el, 'runs off the screen');
  }
  return [...out];
}

/** The measure's own cases for `repeatedWords`: three lists that say a word on every row, three that say it once or on three rows. */
const REPEAT_CASES = `<style>body{font:16px sans-serif;margin:0}</style>
<ul><li>Sales <button>Change</button></li><li>Costs <button>Change</button></li><li>Rate <button>Change</button></li><li>Term <button>Change</button></li></ul>
<table><tbody><tr><td>2025-26</td><td>1.42</td><td>Meets</td></tr><tr><td>2026-27</td><td>1.50</td><td>Meets</td></tr><tr><td>2027-28</td><td>1.61</td><td>Meets</td></tr><tr><td>2028-29</td><td>1.70</td><td>Meets</td></tr></tbody></table>
<div><p>Assumed: a 5% growth</p><p>Assumed: the rate stays</p><p>Assumed: no new loan</p><p>Assumed: tax at 25%</p></div>
<table><thead><tr><th>Year</th><th>Meets</th></tr></thead><tbody><tr><td>2025-26</td><td>1.42</td></tr><tr><td>2026-27</td><td>1.50</td></tr><tr><td>2027-28</td><td>1.61</td></tr><tr><td>2028-29</td><td>0.92</td></tr></tbody></table>
<ul><li>Sales <b>Yours</b></li><li>Costs <b>Yours</b></li><li>Rate <b>Yours</b></li><li>Term</li></ul>
<div style="display:flex;overflow-x:auto;width:200px"><div style="flex:0 0 200px">Card <b>Profit</b></div><div style="flex:0 0 200px">Card <b>Profit</b></div><div style="flex:0 0 200px">Card <b>Profit</b></div><div style="flex:0 0 200px">Card <b>Profit</b></div></div>`;
const REPEAT_SEEN = ['"change"', '"meets"', '"assumed"'];
/** The most rows of one list a word may stand on (docs/DESIGN.md, "Say it once"; Rahul, UX-34.3). */
export const REPEAT_MOST = 3;
/** The widths the repeats are counted at: a phone's and a wide desk's (D-8: one point holds on both). */
export const REPEAT_WIDTHS = [390, 1440];
/**
 * Runs in the page: every word, label, button or tag that stands on more than three rows of one list (Rahul, UX-34.3: "you
 * keep repeating one word like 25 times on a page … change, meets, assumed"; docs/DESIGN.md, "Say it once"). A list is any
 * box with four or more children of one kind (the same tag and classes): the rows of a table, the items of a list, a run of
 * cards or fields. In each row it reads the words of each button and link, each short label (three words at most, with a
 * letter and no figure: a tag, a table cell, a unit) and the label before a colon that opens the row; a row out of sight in
 * a box that scrolls sideways (a card a year, swiped) is not on the screen. A head the rows line up under is said once.
 */
export function repeatedWords(most = 3) {
  const out = [];
  const seen = (el) => { const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 && el.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && !el.closest('[aria-hidden="true"]'); };
  // Hidden on purpose: a line for a screen reader only (a box of a pixel, or clipped away).
  const reader = (el) => { for (let e = el; e && e !== document.body; e = e.parentElement) { const s = getComputedStyle(e), b = e.getBoundingClientRect(); if (s.clipPath.startsWith('inset(50%') || (s.position === 'absolute' && (b.width <= 2 || b.height <= 2))) return true; } return false; };
  // Out of sight sideways: wholly outside a box that scrolls or hides on that axis.
  const aside = (el) => { const r = el.getBoundingClientRect(); for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) { if (!/auto|scroll|hidden|clip/.test(getComputedStyle(e).overflowX)) continue; const b = e.getBoundingClientRect(); if (r.right <= b.left + 1 || r.left >= b.right - 1) return true; } return r.right <= 0 || r.left >= innerWidth; };
  const norm = (s) => s.replace(/\s+/g, ' ').trim().replace(/[.:;,]+$/, '').toLowerCase();
  const label = (s) => s && s.length <= 32 && /\p{L}/u.test(s) && !/\d/.test(s) && s.split(' ').length <= 3;
  // A word stuck to its figure ("Meets: 1.80", "benchmark 1.25") is said as often as the bare word; a month before its year is a date.
  const month = /^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*$/;
  // A word of grammar alone before a figure ("a 5% margin", "in 2027-28") is prose, not a label.
  const grammar = /^(a|an|the|in|of|and|or|to|at|by|for|on|from|with|as|is|over|each|per|than)$/;
  const chunks = (t) => (label(t) ? [t] : t.split(/[₹\d][\d,.%]*/).map((c) => norm(c.replace(/^[\s,;:·()–—-]+|[\s()–—-]+$/g, ''))).filter((c) => c && c !== t && label(c) && !month.test(c) && !grammar.test(c)));
  // What an element shows: its text less the words for a screen reader alone.
  const shows = (el) => { let t = ''; const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); for (let n; (n = w.nextNode());) if (!reader(n.parentElement) && !n.parentElement.closest('[aria-hidden="true"]')) t += n.textContent; return t; };
  // A list inside a row (a table or a list in a section) is judged as its own list, not as the row's words.
  const inner = (el, row) => { for (let e = el.parentElement; e && e !== row; e = e.parentElement) if (/^(UL|OL|TABLE|DL)$/.test(e.tagName) || e.getAttribute('role') === 'list') return true; return false; };
  const words = (row) => {
    const got = new Set();
    for (const el of row.querySelectorAll('button, a[href], [role="button"], summary')) {
      if (!seen(el) || reader(el) || inner(el, row)) continue;
      const t = norm(el.textContent) || norm(el.getAttribute('aria-label') ?? '');
      if (label(t)) got.add(t);
    }
    const walk = document.createTreeWalker(row, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.textContent.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) });
    let shown = '';
    for (let n; (n = walk.nextNode());) {
      const el = n.parentElement;
      if (el && !el.closest('script, style, template, svg') && seen(el) && !reader(el)) shown += n.textContent;
      // A box's read-back ("₹10 lakh" under the digits typed) is that box's own figure in words, not a label said again.
      if (!el || el === row || el.closest('script, style, template, svg, [id$="-said"], [data-repeat-ok]') || !seen(el) || reader(el) || inner(el, row)) continue;
      for (const t of chunks(norm(shows(el)))) got.add(t);
    }
    // The row's opening label as it shows: words for a screen reader alone are not on the screen.
    const lead = /^([\p{L}’' ]{2,30}):/u.exec(shown.replace(/\s+/g, ' ').trim());
    if (lead && label(norm(lead[1]))) got.add(norm(lead[1]));
    return got;
  };
  const kind = (el) => `${el.tagName}.${[...el.classList].sort().join('.')}`;
  for (const box of document.querySelectorAll('body *')) {
    // `data-repeat-ok`: a list Rahul kept with its word on every row (PR #505's live sheet and write-up, 12-12-2026), or a
    // word each row must say, as Professional's "assumed" beside each stated assumption (CLAUDE.md 14).
    if (box.children.length < most + 1 || box.closest('script, style, template, svg, head') || box.hasAttribute('data-repeat-ok')) continue;
    const groups = new Map();
    for (const c of box.children) if (seen(c) && !reader(c) && !aside(c)) groups.set(kind(c), [...(groups.get(kind(c)) ?? []), c]);
    for (const rows of groups.values()) {
      if (rows.length <= most) continue;
      const count = new Map();
      for (const row of rows) for (const w of words(row)) count.set(w, (count.get(w) ?? 0) + 1);
      const where = `${box.tagName.toLowerCase()}${box.id ? `#${box.id}` : ''}${box.dataset.testid ? `[${box.dataset.testid}]` : ''}${box.className && typeof box.className === 'string' ? `.${box.className.trim().split(/\s+/)[0]}` : ''}`;
      for (const [w, n] of count) if (n > most) out.push(`"${w}" on ${n} of ${rows.length} rows in ${where}`);
    }
  }
  return [...new Set(out)];
}

/** Runs in the page: two frames for the new layout, then every animation that ends has ended (a sheet that grows, a figure
 * that lands), at most 3 s: a word is judged where it comes to rest. */
export const settled = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
  .then(() => Promise.race([new Promise((r) => setTimeout(r, 3000)),
    Promise.all(document.getAnimations().filter((a) => a.effect?.getComputedTiming().endTime !== Infinity).map((a) => a.finished.catch(() => {})))]));

/**
 * The site check's part for F-1 point 1: each tool page in each of its states, and every other page as it loads, at every
 * width from 360 to 1440 px, with no word shown in part. The state is set once at 360 px; the window then widens step by step (the page lays itself
 * out again, as a phone turned or a window dragged does). Reduced motion, so nothing is caught mid-move.
 */
export async function clipSweep({ browser, BASE, pages, violations, clips = true, also = [] }) {
  // WIZ1: other measures read the same states as they widen (`also`: the room and the proportion, scripts/wizard-checks.mjs),
  // each at its own widths and on its own pages, so a state is set once for all of them. `clips: false` runs only those.
  const widths = [...new Set([...(clips ? CLIP_WIDTHS : []), ...also.flatMap((x) => x.widths)])].sort((a, b) => a - b);
  if (clips) await clipOwn({ browser, violations });
  let looks = 0;
  for (const path of pages) {
    const mine = also.filter((x) => x.on(path));
    if (!clips && !mine.length) continue;
    // A tool page in each of its states; every other page (home's six tool cards, the samples) as it loads.
    for (const [state, set] of Object.entries(STATES[path] ?? { 'as it loads': async () => {} })) {
      const { ctx, page } = await openAt(browser, BASE + path, { width: { width: CLIP_WIDTHS[0], height: 800 }, reducedMotion: 'reduce' });
      try { await set(page); } catch (e) { violations.push(`clip: ${path} ${state}: the state could not be set (${whyStopped(e)})`); await ctx.close(); continue; }
      for (const width of widths) {
        const here = mine.filter((x) => x.widths.includes(width));
        if (!here.length && !(clips && CLIP_WIDTHS.includes(width))) continue;
        await page.setViewportSize({ width, height: 800 });
        await page.evaluate(settled);
        if (clips && CLIP_WIDTHS.includes(width)) {
          for (const x of await page.evaluate(clippedWords)) violations.push(`clip: ${path} ${state} ${width} px: ${x}`);
          // Say it once (REP1, docs/DESIGN.md): at a phone's width and a wide desk's, no word on more than three rows of a list.
          if (REPEAT_WIDTHS.includes(width)) for (const x of await page.evaluate(repeatedWords, REPEAT_MOST)) violations.push(`repeat: ${path} ${state} ${width} px: ${x}`);
          looks++;
        }
        for (const x of here) await x.measure(page, { path, state, width });
      }
      await ctx.close();
    }
  }
  return { looks };
}
/** The clip measure and the repeat count held to their own cases first, so a blind measure fails rather than passes. */
async function clipOwn({ browser, violations }) {
  // First the measure itself: five words cut as F-1 saw them must show, five hidden or whole on purpose must not.
  const own = await browser.newPage({ viewport: { width: 360, height: 600 } });
  await own.setContent(CLIP_CASES);
  const seen = await own.evaluate(clippedWords);
  await own.close();
  if (seen.length !== 5 || !CLIP_SEEN.every((w) => seen.some((x) => x.includes(w)))) violations.push(`clip: the measure is blind or too keen; it saw ${JSON.stringify(seen)}`);
  // And the count of repeats (REP1): three lists that say a word on every row must show, three that say it once must not.
  const said = await browser.newPage({ viewport: { width: 390, height: 600 } });
  await said.setContent(REPEAT_CASES);
  const repeats = await said.evaluate(repeatedWords, REPEAT_MOST);
  await said.close();
  if (repeats.length !== 3 || !REPEAT_SEEN.every((w) => repeats.some((x) => x.startsWith(w)))) violations.push(`repeat: the count is blind or too keen; it saw ${JSON.stringify(repeats)}`);
}

/**
 * The site check's part: every page at 360 px and 1280 px, light and dark, as it loads and in its SITE_STATES, then 320 px and reduced motion.
 * Every line is a violation.
 */

/**
 * UX-40 (a repeat of EL-28 point 9): the start actions (Load a worked example, Undo, Clear all or Start over, and its
 * Undo) sit in the mode row beside Simple and Professional, never stacked under it. On a desktop the row is one line;
 * at 390 px, with the pills at Rahul's 16 px (UX-45.5), the row may wrap, but Simple and Professional stay whole on its
 * first line (D-TECH-140: the check bends to the look, never the look to the check).
 */
export const START_ACTIONS = '[data-testid=example-load], [data-testid$=-clear], [data-testid$=-clear-undo], [data-testid=undo], [data-testid=report-undo], [data-testid=pl-clear], [data-testid=clear]';
export function startActions({ sel, oneLine }) {
  const seen = (el) => { const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };
  const row = [...document.querySelectorAll('[data-mode-row]')].find(seen);
  if (!row) return [];
  const out = [...document.querySelectorAll(sel)].filter((el) => seen(el) && !row.contains(el) && !el.closest('dialog, [role=dialog], [data-example-band]'))
    .map((el) => `start action not in the mode row: ${el.dataset.testid}`);
  if (!oneLine) return out;
  const parts = [...row.querySelectorAll('[role=radiogroup], button')].filter((el) => seen(el) && !el.parentElement.closest('[role=radiogroup]'));
  // A line is a run of parts that overlap in height: a pill a few px taller (the Professional count, PR #505) is no new line.
  const lineOf = (els) => {
    const boxes = els.map((el) => el.getBoundingClientRect()).sort((p, q) => p.top - q.top);
    let lines = 0, foot = -Infinity;
    for (const b of boxes) { if (b.top >= foot - 1) { lines++; foot = b.bottom; } else foot = Math.max(foot, b.bottom); }
    return lines;
  };
  const named = (els) => els.map((el) => el.dataset.testid ?? el.getAttribute('role')).join(', ');
  if (oneLine === 'switch') {
    const sw = row.querySelector('[data-mode-switch], [role=radiogroup]');
    if (!sw || !seen(sw)) return out;
    const keys = [...sw.querySelectorAll('button')].filter(seen);
    if (lineOf(keys) > 1) return [...out, `mode switch split over lines: ${named(keys)}`];
    const top = sw.getBoundingClientRect().top;
    const above = parts.filter((el) => !sw.contains(el) && el.getBoundingClientRect().bottom <= top + 1);
    return above.length ? [...out, `mode switch not on the row's first line, under: ${named(above)}`] : out;
  }
  const lines = lineOf(parts);
  return lines > 1 ? [...out, `mode row on ${lines} lines: ${named(parts)}`] : out;
}

export async function designChecks({ browser, BASE, pages, violations }) {
  const seen = new Map();
  const note = (key) => seen.set(key, (seen.get(key) ?? 0) + 1);
  for (const path of pages) {
    for (const width of ['phone', 'desktop']) {
      for (const scheme of ['light', 'dark']) {
        const { ctx, page } = await openAt(browser, BASE + path, { width, scheme });
        for (const l of [...await measure(page, { phone: width === 'phone' }), ...await page.evaluate(startActions, { sel: START_ACTIONS, oneLine: width === 'desktop' })]) note(`${path} ${width} ${scheme}: ${l}`);
        await ctx.close();
      }
    }
    for (const state of SITE_STATES.filter((s) => STATES[path]?.[s])) {
      for (const width of ['phone', 'desktop']) {
        for (const scheme of ['light', 'dark']) {
          const { ctx, page } = await openAt(browser, BASE + path, { width, scheme });
          await STATES[path][state](page);
          for (const l of [...await lostFocus(page, state), ...await measure(page, { phone: width === 'phone' }), ...await page.evaluate(startActions, { sel: START_ACTIONS, oneLine: width === 'desktop' })]) note(`${path} ${state} ${width} ${scheme}: ${l}`);
          await ctx.close();
        }
      }
    }
    for (const state of ['', ...SITE_STATES.filter((s) => STATES[path]?.[s])]) {
      const { ctx, page } = await openAt(browser, BASE + path, { width: { width: 390, height: 844 } });
      if (state) await STATES[path][state](page);
      for (const x of await page.evaluate(startActions, { sel: START_ACTIONS, oneLine: 'switch' })) note(`${path} ${state || 'start'} 390 px: ${x}`);
      await ctx.close();
    }
    {
      const { ctx, page } = await openAt(browser, BASE + path, { width: { width: 320, height: 700 } });
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (wide > 0) note(`${path} 320 px: scrolls sideways by ${wide} px`);
      for (const x of (await page.evaluate(inPage, true)).folded) note(`${path} 320 px: step name not on one clear line: ${x}`);
      await ctx.close();
    }
    {
      const { ctx, page } = await openAt(browser, BASE + path, { reducedMotion: 'reduce' });
      for (const x of await page.evaluate(moving)) note(`${path} reduced motion: still moves: ${x}`);
      await ctx.close();
    }
  }
  for (const [key, n] of seen) violations.push(`design: ${key}${n > 1 ? ` (${n} times)` : ''}`);
  return { lines: seen.size };
}
