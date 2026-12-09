/**
 * FLOW3's after views (docs/rows/flow3/README.md): the design review's fictional states (`STATES` in
 * scripts/design-checks.mjs) of one tool, light, at 390 and 1440 px, whole page, saved as `<tool>-<state>-<width>.jpg`
 * beside `before/` in `docs/rows/flow3/after/`. Run after `npm run build`:
 *   node scripts/flow3-shoot.mjs dscr books result
 */
import { mkdirSync } from 'node:fs';
import { launch } from './browser.mjs';
import { serveDist } from './serve-dist.mjs';
import { STATES, openAt } from './design-checks.mjs';

const [tool = 'dscr', ...states] = process.argv.slice(2);
const PATHS = { dscr: '/dscr/', report: '/project-report/', estimate: '/estimate/', cma: '/cma/' };
const path = PATHS[tool], out = new URL(process.env.SHOOT_OUT ?? '../docs/rows/flow3/after/', import.meta.url);
mkdirSync(out, { recursive: true });
const { BASE, server } = await serveDist();
const browser = await launch();
try {
  for (const state of states.length ? states : Object.keys(STATES[path])) for (const w of [390, 1440]) {
    const { ctx, page } = await openAt(browser, BASE + path, { width: { width: w, height: w > 1000 ? 900 : 844 } });
    try {
      await STATES[path][state](page);
      await page.waitForTimeout(900);
      await page.screenshot({ path: new URL(`${tool}-${state}-${w}.jpg`, out).pathname, fullPage: true, type: 'jpeg', quality: 80 });
      console.log('shot', state, w);
    } catch (e) { console.log('FAILED', state, w, String(e).split('\n')[0]); }
    await ctx.close();
  }
} finally { await browser.close(); server.close(); }
