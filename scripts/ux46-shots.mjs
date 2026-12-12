/**
 * REV46's after shots (UX-46): the project report's "Your report" step, at 390 px dark and 1440 px light, for case R as
 * typed (expert), with its sales cut (missed), the worked example and a bare case (case R before the figures are whole).
 * `node scripts/ux46-shots.mjs <tag>` after `npm run build`; full-page shots into docs/reviews/ux46/<tag>/.
 */
import { mkdirSync } from 'node:fs';
import { launch } from './browser.mjs';
import { serveDist } from './serve-dist.mjs';
import { STATES, openAt } from './design-checks.mjs';

const tag = process.argv[2] ?? 'after', path = '/project-report/';
const out = new URL(process.env.SHOOT_OUT ?? `../docs/reviews/ux46/${tag}/`, import.meta.url);
mkdirSync(out, { recursive: true });
const example = async (page) => {
  await page.getByTestId('example-load').first().click();
  const pick = page.locator('[data-testid^="example-pick-"]').first();
  if (await pick.isVisible().catch(() => false)) await pick.click();
  await page.getByTestId('example-active').first().waitFor({ state: 'attached', timeout: 10000 }).catch(() => {});
  await page.getByTestId('rep-head-check').first().click().catch(() => {});
};
const bare = async (page) => { await STATES[path].provisional(page); await page.getByTestId('rep-head-check').first().click().catch(() => {}); };
const run = { expert: STATES[path].expert, missed: STATES[path].missed, example, bare };
const { BASE, server } = await serveDist();
const browser = await launch();
try {
  for (const state of Object.keys(run)) for (const [w, size, scheme] of [['390', 'phone', 'dark'], ['1440', { width: 1440, height: 900 }, 'light']]) {
    const { ctx, page } = await openAt(browser, BASE + path, { width: size, scheme });
    try {
      await run[state](page);
      await page.waitForTimeout(3000);
      const h = await page.evaluate(() => document.documentElement.scrollHeight);
      await page.screenshot({ path: new URL(`${state}-${w}.jpg`, out).pathname, type: 'jpeg', quality: 70, fullPage: true,
        clip: { x: 0, y: 0, width: page.viewportSize().width, height: Math.min(h, 16000) } });
      console.log('shot', state, w, h);
    } catch (e) { console.log('FAILED', state, w, String(e).split('\n')[0]); }
    await ctx.close();
  }
} finally { await browser.close(); server.close(); }
