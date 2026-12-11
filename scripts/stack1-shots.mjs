/**
 * STACK1's shots: the report's end as a stack of its pages with the downloads beside, on the worked example (Patil Grain
 * Traders), at 390 px dark and 1440 px light; frames of the first-time gathering, and a tab brought to the top.
 * `node scripts/stack1-shots.mjs <dir>` after `npm run build`.
 */
import { mkdirSync } from 'node:fs';
import { launch } from './browser.mjs';
import { serveDist } from './serve-dist.mjs';
import { openAt } from './design-checks.mjs';

const out = process.argv[2] ?? 'docs/rows/stack1/after';
mkdirSync(out, { recursive: true });
const { BASE, server } = await serveDist();
const browser = await launch();
try {
  for (const [w, size, scheme] of [['390', { width: 390, height: 844 }, 'dark'], ['1440', { width: 1440, height: 900 }, 'light']]) {
    const { ctx, page } = await openAt(browser, BASE + '/project-report/', { width: size, scheme });
    try {
      await page.getByTestId('example-load').click();
      await page.getByTestId('example-pick-wholesale').click();
      await page.getByTestId('example-band').waitFor();
      await page.waitForTimeout(1200);
      const stack = page.getByTestId('rep-stack');
      // Into view from above, as a reader scrolls down to it: frames of the gathering.
      await stack.evaluate((e) => { const r = e.getBoundingClientRect(); scrollBy(0, r.top - 90); });
      for (const t of [150, 500, 900, 1400, 2000, 2800]) {
        await page.waitForTimeout(t - (t === 150 ? 0 : [150, 500, 900, 1400, 2000, 2800][[150, 500, 900, 1400, 2000, 2800].indexOf(t) - 1]));
        await page.screenshot({ path: `${out}/move-${w}-${String(t).padStart(4, '0')}.png` });
      }
      await page.waitForTimeout(800);
      await page.screenshot({ path: `${out}/stack-${w}.png` });
      console.log(w, JSON.stringify(await stack.evaluate((e) => ({ w: Math.round(e.getBoundingClientRect().width), pile: Math.round(e.querySelector('.stack-pile').getBoundingClientRect().width),
        tabs: [...e.querySelectorAll('[data-tab]')].map((t) => t.textContent), say: e.querySelector('[data-testid="rep-stack-at"]').textContent, page: document.documentElement.scrollWidth }))));
      await page.getByTestId('rep-stack-tab').nth(5).click();
      await page.waitForTimeout(700);
      await page.screenshot({ path: `${out}/tab-${w}.png` });
    } finally { await ctx.close(); }
  }
} finally { await browser.close(); server.close(); }
