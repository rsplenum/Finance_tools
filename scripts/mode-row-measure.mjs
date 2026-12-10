/**
 * UX-40: where the start actions sit. Opens each asking tool's design states at 390 and 1440 px and reports the mode
 * row's parts (the Simple/Professional toggle, Load a worked example, Clear all, Undo) and how many lines they take, and
 * any start action found outside the row. Run after `npm run build`: node scripts/mode-row-measure.mjs [shots-dir]
 */
import { launch } from './browser.mjs';
import { serveDist } from './serve-dist.mjs';
import { STATES, openAt } from './design-checks.mjs';

const ACTIONS = '[data-testid=example-load], [data-testid$=-clear], [data-testid$=-clear-undo], [data-testid=undo], [data-testid=report-undo], [data-testid=pl-clear], [data-testid=clear]';
const PICK = { '/dscr/': ['start', 'books', 'result'], '/project-report/': ['empty', 'partly', 'result'], '/estimate/': ['empty', 'partly', 'result'],
  '/cma/': ['empty', 'books', 'result'], '/eligibility/': ['empty', 'ask', 'result'], '/projections/': ['empty', 'result'], '/repayment-schedule/': ['empty', 'kept'] };
const shots = process.argv[2];
const { BASE, server } = await serveDist();
const browser = await launch();
let bad = 0;
try {
  for (const [path, states] of Object.entries(PICK)) for (const state of states) for (const w of (process.env.W ?? "390,1440").split(",").map(Number)) {
    const { ctx, page } = await openAt(browser, BASE + path, { width: { width: w, height: w > 1000 ? 900 : 844 } });
    try {
      await STATES[path][state](page);
      await page.waitForTimeout(500);
      const r = await page.evaluate((sel) => {
        const seen = (el) => { const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };
        const row = [...document.querySelectorAll('[data-mode-row]')].find(seen);
        const outside = [...document.querySelectorAll(sel)].filter((el) => seen(el) && !(row && row.contains(el)) && !el.closest('dialog, [role=dialog]')).map((el) => el.dataset.testid);
        if (!row) return { outside };
        const parts = [...row.querySelectorAll('[role=radiogroup], button, a')].filter((el) => seen(el) && !el.closest('[role=radiogroup] [role=radiogroup]'));
        const top = [...new Set(parts.filter((el) => !el.closest('[role=radiogroup]') || el.matches('[role=radiogroup]')).map((el) => Math.round(el.getBoundingClientRect().top / 8)))];
        return { outside, lines: top.length, rowW: Math.round(row.getBoundingClientRect().width), parts: parts.filter((el) => !el.closest('[role=radiogroup]') || el.matches('[role=radiogroup]')).map((el) => `${el.dataset.testid ?? el.getAttribute('role') ?? el.textContent.trim().slice(0, 14)}@${Math.round(el.getBoundingClientRect().left)},${Math.round(el.getBoundingClientRect().top)}`) };
      }, ACTIONS);
      const flag = r.outside.length || (w > 1000 && r.lines > 1);
      if (flag) bad++;
      console.log(`${flag ? 'BAD ' : 'ok  '}${path} ${state} ${w}: lines ${r.lines ?? '-'} | ${(r.parts ?? []).join('  ')}${r.outside.length ? ' | OUTSIDE ' + r.outside.join(',') : ''}`);
      if (shots) {
        const row = page.locator('[data-mode-row]:visible').first();
        await row.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await page.waitForTimeout(200);
        const b = await row.boundingBox();
        await page.screenshot({ path: `${shots}/${path.replaceAll('/', '')}-${state}-${w}.png`, clip: { x: 0, y: Math.max(0, b.y - 40), width: w, height: 200 } });
      }
    } catch (e) { console.log('FAILED', path, state, w, String(e).split('\n')[0]); }
    await ctx.close();
  }
} finally { await browser.close(); server.close(); }
process.exit(bad ? 1 : 0);
