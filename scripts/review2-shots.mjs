/**
 * REVIEW2's before and after: the data review on the DSCR, the estimate and the CMA, each with its worked example loaded
 * (the tools' own fictional cases), at 1440 px light beside a step and at 390 px dark in the phone's sheet; and one figure
 * the engine cannot read, flagged on its line as typed (D-UX-438). `node scripts/review2-shots.mjs <dir>` after `npm run build`.
 */
import { mkdirSync } from 'node:fs';
import { launch } from './browser.mjs';
import { serveDist } from './serve-dist.mjs';
import { openAt, leave } from './design-checks.mjs';

const out = process.argv[2] ?? 'docs/rows/review2/after';
mkdirSync(out, { recursive: true });
const TOOLS = [
  { name: 'dscr', path: '/dscr/', head: 'dscr-head-loan', bad: ['#fld-fd-amount', '18 lakhs and some'] },
  { name: 'estimate', path: '/estimate/', head: 'est-head-rooms', bad: ['#fld-carpet', 'nine hundred'] },
  { name: 'cma', path: '/cma/', head: 'cma-head-limit', bad: ['#fld-cma-existing', 'seventy'] },
];
const { BASE, server } = await serveDist();
const browser = await launch();
try {
  for (const t of TOOLS) for (const [w, size, scheme] of [['1440', { width: 1440, height: 900 }, 'light'], ['390', { width: 390, height: 844 }, 'dark']]) {
    const { ctx, page } = await openAt(browser, BASE + t.path, { width: size, scheme });
    try {
      await page.getByTestId('report').waitFor();
      const load = page.getByTestId('example-load');
      if (await load.count()) { await load.first().click(); await page.waitForTimeout(800); }
      const pick = page.locator('[data-testid^="example-pick-"]');
      if (await pick.count()) { await pick.nth(Math.min(3, (await pick.count()) - 1)).click(); await page.waitForTimeout(800); }
      const shoot = async (name) => { await page.waitForTimeout(400); await page.screenshot({ path: `${out}/${t.name}-${name}-${w}.png` }); };
      const toHead = async (id) => {
        const h = page.getByTestId(id);
        if (await h.isVisible()) { await h.click(); return; }
        const i = await h.evaluate((x) => [...x.closest('ol').children].indexOf(x.closest('li')));
        await page.locator('[data-case-bar]').first().click();
        await page.getByTestId('case-list-head').nth(i).click();
      };
      await toHead(t.head);
      await page.evaluate(() => scrollTo(0, 0));
      if (w === '390') { await page.locator('[data-case-bar]').first().click(); await shoot('sheet'); await page.keyboard.press('Escape'); }
      else await shoot('step');
      if (await page.locator(t.bad[0]).count()) {
        await leave(page, t.bad[0], t.bad[1]);
        if (w === '390') { await page.locator('[data-case-bar]').first().click(); await shoot('limit'); await page.keyboard.press('Escape'); }
        else { await page.evaluate(() => scrollTo(0, 0)); await shoot('limit'); }
        console.log(t.name, w, 'flagged lines:', await page.locator('[data-case-rail] .review-line.is-off').count());
      } else console.log(t.name, w, 'no box', t.bad[0]);
    } catch (e) { console.log(t.name, w, 'failed:', e.message.split('\n')[0]); await page.screenshot({ path: `${out}/${t.name}-failed-${w}.png` }); }
    finally { await ctx.close(); }
  }
} finally { await browser.close(); server.close(); }
