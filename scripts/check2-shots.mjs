/**
 * CHECK2's before and after: the project report's whole check step (step 12), on case R as typed (works) and with its
 * sales cut to 70 L (misses), at 390 px dark and 1440 px light.
 * `node scripts/check2-shots.mjs <tag>` after `npm run build`; full-page shots into docs/rows/check2/<tag>/.
 */
import { mkdirSync } from 'node:fs';
import { launch } from './browser.mjs';
import { serveDist } from './serve-dist.mjs';
import { STATES, openAt } from './design-checks.mjs';

const tag = process.argv[2] ?? 'after', path = '/project-report/';
const out = new URL(process.env.SHOOT_OUT ?? `../docs/rows/check2/${tag}/`, import.meta.url);
mkdirSync(out, { recursive: true });
const { BASE, server } = await serveDist();
const browser = await launch();
try {
  for (const state of ['expert', 'missed']) for (const [w, size, scheme] of [['390', 'phone', 'dark'], ['1440', { width: 1440, height: 900 }, 'light']]) {
    const { ctx, page } = await openAt(browser, BASE + path, { width: size, scheme });
    try {
      await STATES[path][state](page);
      await page.waitForTimeout(3000);
      const h = await page.evaluate(() => document.documentElement.scrollHeight);
      await page.screenshot({ path: new URL(`${state}-${w}.jpg`, out).pathname, type: 'jpeg', quality: 70, fullPage: true,
        clip: { x: 0, y: 0, width: page.viewportSize().width, height: Math.min(h, 16000) } });
      console.log('shot', state, w, h);
    } catch (e) { console.log('FAILED', state, w, String(e).split('\n')[0]); }
    await ctx.close();
  }
} finally { await browser.close(); server.close(); }
