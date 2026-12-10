/**
 * REVIEW1's phone views: the review opened as a sheet from the slim bar, at 390 px, for the design review's states.
 * `SHOOT_OUT=<dir> node scripts/review1-sheet.mjs provisional error` after `npm run build`.
 */
import { mkdirSync } from 'node:fs';
import { launch } from './browser.mjs';
import { serveDist } from './serve-dist.mjs';
import { STATES, openAt } from './design-checks.mjs';

const states = process.argv.slice(2), path = '/project-report/';
const out = new URL(process.env.SHOOT_OUT ?? '../docs/rows/review1/after/', import.meta.url);
mkdirSync(out, { recursive: true });
const { BASE, server } = await serveDist();
const browser = await launch();
try {
  for (const state of states) {
    const { ctx, page } = await openAt(browser, BASE + path, { width: { width: 390, height: 844 } });
    try {
      await STATES[path][state](page);
      await page.getByTestId('rep-left-bar').click();
      await page.getByTestId('rep-left-sheet').waitFor();
      await page.waitForTimeout(700);
      await page.screenshot({ path: new URL(`report-${state}-390-sheet.jpg`, out).pathname, type: 'jpeg', quality: 80 });
      console.log('shot', state);
    } catch (e) { console.log('FAILED', state, String(e).split('\n')[0]); }
    await ctx.close();
  }
} finally { await browser.close(); server.close(); }
