/**
 * Every tool as Rahul sees it, for a before and after of the craft (CRAFT2, EL-29, D-UX-431): each tool in a state with
 * a step in hand and in its answer, at 390 px dark, 1440 px light and 1440 px dark, whole page. The states are the
 * design review's own (`STATES` in scripts/design-checks.mjs), so the cases are its fictional ones.
 *
 *   npm run build && node scripts/craft-shots.mjs <out dir> [tag] [tool …]
 *   e.g. node scripts/craft-shots.mjs /tmp/shots before dscr cma
 */
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { launch } from './browser.mjs';
import { serveDist } from './serve-dist.mjs';
import { openAt, STATES } from './design-checks.mjs';

const OUT = process.argv[2] || 'craft-shots', TAG = process.argv[3] || 'now';
const PICK = process.argv.slice(4);
/** A tool's two states: a step in hand, then the answer. */
const TOOLS = {
  dscr: ['/dscr/', ['books', 'result']],
  report: ['/project-report/', ['partly', 'result']],
  estimate: ['/estimate/', ['partly', 'result']],
  cma: ['/cma/', ['partly', 'result']],
  projections: ['/projections/', ['empty', 'result']],
  schedule: ['/repayment-schedule/', ['empty', 'kept']],
  eligibility: ['/eligibility/', ['ask', 'result']],
};
const SIZES = [[{ width: 390, height: 844 }, 'dark'], [{ width: 1440, height: 900 }, 'light'], [{ width: 1440, height: 900 }, 'dark']];

await mkdir(OUT, { recursive: true });
const { BASE, server } = await serveDist();
const browser = await launch();
for (const [name, [path, states]] of Object.entries(TOOLS)) {
  if (PICK.length && !PICK.includes(name)) continue;
  for (const state of states) for (const [size, scheme] of SIZES) {
    const { ctx, page } = await openAt(browser, `${BASE}${path}`, { width: size, scheme, reducedMotion: 'reduce' });
    try {
      await STATES[path][state](page);
      await page.waitForTimeout(500);
      await page.screenshot({ path: join(OUT, `${TAG}-${name}-${state}-${size.width}-${scheme}.png`), fullPage: true });
    } catch (e) { console.log(`${name} ${state} ${size.width} ${scheme}: ${String(e).split('\n')[0]}`); }
    await ctx.close();
  }
}
await browser.close();
server.close();
console.log(`shots in ${OUT}`);
