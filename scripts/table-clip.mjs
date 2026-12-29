/**
 * `npm run clip` (Rahul, 28-12-2026, UX-102): no table on a guide cuts a figure, whatever draws it. Each guide in site/dist is
 * opened at 390 and 1440 px, light and dark, and every table measured; the smoke check runs the same rules on each guide it
 * opens, so CI stops on them. A failing case and a passing one of each rule: tests/table-clip.test.ts.
 *
 * Tightened (Rahul, 29-12-2026, UX-105): any table of five columns or more that scrolled used to pass, so the DSCR column of a
 * table by year stood past the edge unreported. Now a table by year of up to six columns fits whole; one that scrolls ends on
 * a column's edge, at rest and at the end of a swipe, with its "Swipe" line in view; and one phone window gets its fonts late.
 */
import { pathToFileURL } from 'node:url';

/** The limits Rahul set: the pinned label's share of its box, the figures' room beside it, and the slack in a width. */
export const PIN_MAX = 0.46, WINDOW_MIN = 150, SLACK = 2, YEAR_COLS = 6;
/** The guides: every page under a tool's address, the samples and the two that stand alone. The tools' own first pages and
 * the account pages hold forms and papers, which the smoke check reads its own way. */
export const GUIDE = (path) => /^\/(?:dscr|cma|project-report|eligibility|projections|estimate|repayment-schedule|samples)\/[^/]+\//.test(path) || /^\/(?:break-even|home-loan)\//.test(path);

/** What a table's measures break: `over` past its box, `scrolls`, `cols` in its widest row, `box` its box's width, `pin` how far the pinned label reaches into it, `broken` a word that runs over two lines in a squeezed column, `byYear` a year on each row, `cut` a column the edge slices, `cue` a line in view that says to swipe. */
export function clipFaults({ over, scrolls, cols, box, pin, broken = '', byYear = false, cut = '', cue = true, spill = '' }) {
  const out = [];
  if (over > SLACK && (!scrolls || cols <= 4 || (byYear && cols <= YEAR_COLS))) out.push(`${cols} columns run ${Math.round(over)} px past the box`);
  if (over > SLACK && pin > box * PIN_MAX) out.push(`the pinned label takes ${Math.round((pin / box) * 100)}% of the box`);
  if (over > SLACK && pin > 0 && box - pin < WINDOW_MIN) out.push(`${Math.round(box - pin)} px of figures beside the pinned label`);
  if (cut) out.push(`the column "${cut}" is cut by the edge`);
  if (over > SLACK && scrolls && !cue) out.push('it runs past its box and no line says to swipe');
  if (spill) out.push(`"${spill}" runs over the next column`);
  if (broken) out.push(`"${broken}" is broken over two lines`);
  return out;
}

/** Every table a reader sees on the page, measured in the browser (run through `page.evaluate`). */
function measures() {
  // The first word of five letters or more that a column too narrow to hold it breaks in two (a hyphen is a fair place to turn).
  const brokenIn = (t) => {
    const walk = document.createTreeWalker(t, NodeFilter.SHOW_TEXT), range = document.createRange();
    for (let n = walk.nextNode(); n; n = walk.nextNode()) for (const m of n.data.matchAll(/[A-Za-z]{5,}/g)) {
      range.setStart(n, m.index);
      range.setEnd(n, m.index + m[0].length);
      if (new Set([...range.getClientRects()].filter((r) => r.width > 0).map((r) => Math.round(r.top))).size > 1) return m[0];
    }
    return '';
  };
  // The first entry whose words run past its own cell, over the entry beside it (AIO2: a long name kept on one line at 1440 px).
  const spillIn = (t) => {
    const range = document.createRange();
    for (const c of t.querySelectorAll('th, td')) {
      const edge = c.getBoundingClientRect().right, walk = document.createTreeWalker(c, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        if (!n.parentElement.checkVisibility() || n.parentElement.closest('.sr-only')) continue;
        range.selectNodeContents(n);
        if ([...range.getClientRects()].some((r) => r.width > 2 && r.right > edge + 2)) return c.textContent.trim().slice(0, 40);
      }
    }
    return '';
  };
  return [...document.querySelectorAll('main table')].filter((t) => t.checkVisibility() && t.getBoundingClientRect().width > 2).map((t) => {
    let box = t.parentElement;
    while (box.parentElement && box.tagName !== 'MAIN' && !/auto|scroll/.test(getComputedStyle(box).overflowX)) box = box.parentElement;
    const scrolls = /auto|scroll/.test(getComputedStyle(box).overflowX), wrap = scrolls ? box : t.parentElement, left = wrap.getBoundingClientRect().left + wrap.clientLeft;
    const pinned = [...t.querySelectorAll('th, td')].filter((c) => { const s = getComputedStyle(c); return s.position === 'sticky' && s.left !== 'auto'; }).map((c) => c.getBoundingClientRect().right - left);
    // The column an edge slices: the box's right edge at rest, the pinned label's at the end of a swipe.
    const heads = [...(t.tHead?.rows[0] ?? t.rows[0]).cells], free = heads.filter((c) => getComputedStyle(c).position !== 'sticky'), pin = Math.max(0, ...pinned), was = wrap.scrollLeft;
    const sliced = (x) => (free.find((c) => { const r = c.getBoundingClientRect(); return r.left < x - 1.5 && r.right > x + 1.5; })?.textContent ?? '').trim();
    let cut = '';
    if (scrolls && t.scrollWidth - wrap.clientWidth > 2) {
      wrap.scrollLeft = 0;
      cut = sliced(left + wrap.clientWidth);
      wrap.scrollLeft = t.scrollWidth;
      cut ||= sliced(left + pin);
      wrap.scrollLeft = was;
    }
    // The nearest line above the table that says to swipe, in its own block.
    let cue = false;
    for (let e = wrap, k = 0; e && k < 3 && !cue; e = e.parentElement, k++) cue = [e.previousElementSibling, ...(e.previousElementSibling?.querySelectorAll('.swipe-line') ?? [])].some((x) => x?.matches('.swipe-line') && x.checkVisibility());
    const years = [...t.tBodies].flatMap((b) => [...b.rows]).filter((r) => /^20\d\d-\d\d$/.test(r.cells[0]?.textContent.trim() ?? '')).length;
    return { cut, cue, byYear: years > 1, name: (t.caption?.textContent || wrap.getAttribute('aria-label') || t.textContent || '').trim().slice(0, 50), over: t.scrollWidth - wrap.clientWidth, scrolls, box: wrap.clientWidth, pin, broken: brokenIn(t), spill: spillIn(t),
      cols: Math.max(...[...t.rows].map((r) => [...r.cells].reduce((n, c) => n + c.colSpan, 0))) };
  });
}
/** `wider`: the reader has widened the text, so a table by year may scroll; it still may not slice a column or hide its cue. */
export const tableClips = async (page, wider = false) => (await page.evaluate(measures)).flatMap((m) => clipFaults(wider ? { ...m, byYear: false } : m).map((f) => `"${m.name}": ${f}`));

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { readdirSync } = await import('node:fs'), { launch } = await import('./browser.mjs'), { DIST, serveDist } = await import('./serve-dist.mjs');
  const paths = readdirSync(DIST, { recursive: true }).map(String).filter((f) => f.endsWith('index.html')).map((f) => `/${f.slice(0, -10)}`).filter(GUIDE).sort();
  if (!paths.length) throw new Error('clip: no guide in site/dist; run npm run build first');
  const { server, BASE: base } = await serveDist(), browser = await launch(), found = [];
  let tables = 0;
  await Promise.all([[390, 'light'], [390, 'dark'], [1440, 'light'], [1440, 'dark']].map(async ([width, colorScheme], k) => {
    const ctx = await browser.newContext({ viewport: { width, height: 844 }, colorScheme, reducedMotion: 'reduce', hasTouch: width < 640 }), page = await ctx.newPage();
    // The dark phone gets its fonts late, as on a slow line: a table measured in the stand-in face is measured again.
    if (k === 1) await ctx.route(/\.woff2/, async (r) => { await new Promise((ok) => setTimeout(ok, 250)); await r.continue(); });
    for (const p of paths) {
      await page.goto(base + p, { waitUntil: 'load' });
      await page.evaluate(async () => { await document.fonts.ready; await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); });
      const read = (await page.evaluate(measures)).length;
      tables += read; // after the wait: four windows add to one count
      found.push(...(await tableClips(page)).map((x) => `${p} ${width} px ${colorScheme}: ${x}`));
    }
    await ctx.close();
  }));
  await browser.close();
  server.close();
  console.log(`clip: ${paths.length} guides at 390 and 1440 px, light and dark, ${tables} tables measured: ${found.length} faults`);
  for (const x of found.sort()) console.log(`  - ${x}`);
  process.exitCode = found.length ? 1 : 0;
}
