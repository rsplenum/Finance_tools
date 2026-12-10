/**
 * MEND1's before and after: the project report's check on a failing case (case R, sales cut to 70 L), at 390 and 1440 px.
 * `SHOOT_OUT=<dir> node scripts/mend1-shots.mjs <tag>` after `npm run build`; full-page shots of the check.
 */
import { mkdirSync } from 'node:fs';
import { launch } from './browser.mjs';
import { serveDist } from './serve-dist.mjs';
import { STATES, openAt } from './design-checks.mjs';

const tag = process.argv[2] ?? 'after', path = '/project-report/';
const out = new URL(process.env.SHOOT_OUT ?? `../docs/rows/mend1/${tag}/`, import.meta.url);
mkdirSync(out, { recursive: true });
const { BASE, server } = await serveDist();
const browser = await launch();
try {
  for (const [w, size, scheme] of [['390', 'phone', 'dark'], ['1440', { width: 1440, height: 900 }, 'light']]) {
    const { ctx, page } = await openAt(browser, BASE + path, { width: size, scheme });
    try {
      await STATES[path].missed(page);
      await page.waitForTimeout(2500);
      const at = page.locator('#make-it-work, #mend').first();
      await at.scrollIntoViewIfNeeded().catch(() => {});
      await page.waitForTimeout(1500);
      // From the check's head to "Try it": the part MEND1 changes.
      const box = await page.evaluate(() => {
        const a = document.querySelector('#report')?.getBoundingClientRect(), b = document.querySelector('#try-it')?.getBoundingClientRect();
        return a && { y: a.top + scrollY, h: Math.min(4200, (b ? b.top : a.bottom) - a.top) };
      });
      await page.screenshot({ path: new URL(`check-${w}.jpg`, out).pathname, type: 'jpeg', quality: 75, fullPage: true,
        ...(box ? { clip: { x: 0, y: Math.max(0, box.y - 80), width: page.viewportSize().width, height: box.h + 80 } } : {}) });
      console.log('shot', w);
      // The new part alone, from the verdict line to "Try it", the fixed bars hidden.
      await page.addStyleTag({ content: 'header, nav, [data-dock], .fixed { visibility: hidden !important; }' });
      const m = await page.evaluate(() => {
        const a = document.querySelector('[data-testid=rep-mend]')?.closest('section, div')?.getBoundingClientRect(), b = document.querySelector('#try-it')?.getBoundingClientRect();
        return a && { y: a.top + scrollY, h: Math.min(6000, (b ? b.top : a.bottom) - a.top) };
      });
      if (m) await page.screenshot({ path: new URL(`mend-${w}.jpg`, out).pathname, type: 'jpeg', quality: 80, fullPage: true,
        clip: { x: 0, y: Math.max(0, m.y - 60), width: page.viewportSize().width, height: m.h + 60 } });
    } catch (e) { console.log('FAILED', w, String(e).split('\n')[0]); }
    await ctx.close();
  }
} finally { await browser.close(); server.close(); }
