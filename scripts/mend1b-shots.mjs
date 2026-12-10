/**
 * MEND1b's before and after: the DSCR's answer on a failing case (case S: 4.5 L profit, 12 L at 12% over 5 years), at
 * 390 and 1440 px. `SHOOT_OUT=<dir> node scripts/mend1b-shots.mjs <tag>` after `npm run build`; full-page shots of the
 * answer's page, the fixed bars hidden.
 */
import { mkdirSync } from 'node:fs';
import { launch } from './browser.mjs';
import { serveDist } from './serve-dist.mjs';
import { STATES, openAt } from './design-checks.mjs';

const tag = process.argv[2] ?? 'after', path = '/dscr/';
const out = new URL(process.env.SHOOT_OUT ?? `../docs/rows/mend1b/${tag}/`, import.meta.url);
mkdirSync(out, { recursive: true });
const { BASE, server } = await serveDist();
const browser = await launch();
try {
  for (const [w, size, scheme] of [['390', 'phone', 'dark'], ['1440', { width: 1440, height: 900 }, 'light']]) {
    const { ctx, page } = await openAt(browser, BASE + path, { width: size, scheme });
    try {
      await STATES[path].plan(page);
      await page.waitForTimeout(2000);
      await page.addStyleTag({ content: '[data-dock], .fixed { visibility: hidden !important; }' });
      const box = await page.evaluate(() => {
        const a = document.querySelector('section[data-step]:not([hidden])')?.getBoundingClientRect(), b = document.querySelector('#why, [data-testid=years-band]')?.getBoundingClientRect();
        return a && { y: a.top + scrollY, h: Math.min(5200, (b ? b.top : a.bottom) - a.top) };
      });
      await page.screenshot({ path: new URL(`answer-${w}.jpg`, out).pathname, type: 'jpeg', quality: 78, fullPage: true,
        ...(box ? { clip: { x: 0, y: Math.max(0, box.y - 40), width: page.viewportSize().width, height: box.h + 40 } } : {}) });
      console.log('shot', w);
    } catch (e) { console.log('FAILED', w, String(e).split('\n')[0]); }
    await ctx.close();
  }
} finally { await browser.close(); server.close(); }
