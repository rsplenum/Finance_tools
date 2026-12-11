/**
 * REV43c's before and after: the project report's answer card and its upright sliders (case R as typed, and with sales
 * cut to 70 L), and the DSCR's answer (case S), at 390 px dark and 1440 px light.
 * `node scripts/rev43c-shots.mjs <dir>` after `npm run build`; element shots into <dir>.
 */
import { mkdirSync } from 'node:fs';
import { launch } from './browser.mjs';
import { serveDist } from './serve-dist.mjs';
import { STATES, openAt } from './design-checks.mjs';

const out = process.argv[2] ?? 'docs/rows/rev43c/after';
mkdirSync(out, { recursive: true });
const { BASE, server } = await serveDist();
const browser = await launch();
const shots = [
  ['/project-report/', 'expert', 'answer', async (page) => page.locator('[data-step="check"] .paper').first()],
  ['/project-report/', 'missed', 'answer-missed', async (page) => page.locator('[data-step="check"] .paper').first()],
  ['/project-report/', 'expert', 'sliders', async (page) => { await page.getByTestId('rep-levers').first().click(); await page.getByTestId('rep-plan').first().waitFor(); await page.focus('#rep-slider-sales'); return page.getByTestId('rep-plan').first(); }],
  ['/dscr/', 'plan', 'dscr-answer', async (page) => page.getByTestId('reading').first()],
];
try {
  for (const [path, state, name, at] of shots) for (const [w, size, scheme] of [['390', 'phone', 'dark'], ['1440', { width: 1440, height: 900 }, 'light']]) {
    const { ctx, page } = await openAt(browser, BASE + path, { width: size, scheme });
    try {
      await STATES[path][state](page);
      await page.waitForTimeout(2000);
      const el = await at(page);
      await el.scrollIntoViewIfNeeded();
      await page.waitForTimeout(600);
      await el.screenshot({ path: `${out}/${name}-${w}.png` });
      console.log('shot', name, w);
    } catch (e) { console.log('FAILED', name, w, String(e).split('\n')[0]); }
    await ctx.close();
  }
} finally { await browser.close(); server.close(); }
