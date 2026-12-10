/**
 * UX-41's look (Rahul, 10-12-2026): the eligibility's check for case R1, the cause a ledger and the locks switch rows,
 * at 390 px dark and 1440 px light. `SHOOT_OUT=<dir> node scripts/ux41-shots.mjs` after `npm run build`.
 */
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { launch } from './browser.mjs';
import { serveDist } from './serve-dist.mjs';
import { eligR1, openAt, walkEligibility } from './design-checks.mjs';

const out = resolve(process.env.SHOOT_OUT ?? 'docs/rows/mend1d');
mkdirSync(out, { recursive: true });
const { BASE, server } = await serveDist();
const browser = await launch();
try {
  for (const [w, size, scheme] of [['390', 'phone', 'dark'], ['1440', { width: 1440, height: 900 }, 'light']]) {
    const { ctx, page } = await openAt(browser, BASE + '/eligibility/', { width: size, scheme });
    try {
      await walkEligibility(page, eligR1());
      const at = page.getByTestId('elig-mend-count').locator('xpath=..');
      await at.waitFor({ timeout: 10000 }); await page.addStyleTag({ content: '[data-dock], .fixed { visibility: hidden !important; }' });
      await at.scrollIntoViewIfNeeded(); await page.waitForTimeout(600);
      await at.screenshot({ path: `${out}/elig-${w}.jpg`, type: 'jpeg', quality: 78 });
      console.log('shot', `elig-${w}.jpg`);
    } catch (e) { console.log('FAILED', w, String(e).split('\n')[0]); }
    await ctx.close();
  }
} finally { await browser.close(); server.close(); }
