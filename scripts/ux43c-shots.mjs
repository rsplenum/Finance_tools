/**
 * UX-43c's demos: the answer card and Fine-tune's desk on the project report's worked example (Patil Grain Traders), at rest and with a
 * slider held, at 390 px dark and 1440 px light; and how wide the open report paper is on a 390 px phone.
 * `node scripts/ux43c-shots.mjs <dir>` after `npm run build`.
 */
import { mkdirSync } from 'node:fs';
import { launch } from './browser.mjs';
import { serveDist } from './serve-dist.mjs';
import { openAt } from './design-checks.mjs';

const out = process.argv[2] ?? 'docs/rows/ux43c/after';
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
      await page.waitForTimeout(1500);
      // The answer card, at the head of Your report.
      const card = page.locator('[data-step="check"] .paper').first();
      await card.scrollIntoViewIfNeeded(); await page.waitForTimeout(600);
      await card.screenshot({ path: `${out}/answer-${w}.png` });
      // The open report paper (Every page): as wide as the phone, or wider.
      const sample = page.getByTestId('rep-sample').first();
      if (await sample.count()) {
        await sample.click();
        await page.locator('dialog[open]').first().waitFor();
        await page.waitForTimeout(800);
        const m = await page.evaluate(() => {
          const d = document.querySelector('dialog[open]'), wide = [...d.querySelectorAll('*')].map((e) => e.getBoundingClientRect())
            .filter((r) => r.width).reduce((a, r) => Math.max(a, r.right), 0);
          return { view: innerWidth, dialog: Math.round(d.getBoundingClientRect().width), scroll: d.scrollWidth, client: d.clientWidth, right: Math.round(wide), page: document.documentElement.scrollWidth };
        });
        console.log('paper', w, JSON.stringify(m));
        await page.screenshot({ path: `${out}/paper-${w}.png` });
        await page.keyboard.press('Escape');
      } else console.log('paper', w, 'no Every page button on this step');
      const levers = page.getByTestId('rep-levers').first();
      await levers.click();
      await page.getByTestId('rep-plan').first().waitFor();
      // The desk as the screen shows it: its top under the heading, whatever stays pinned over it in view too.
      const desk = page.locator('.fader-desk, .dock, [data-testid="rep-plan"] ul').first();
      const shoot = async (name) => {
        await desk.evaluate((e) => { const r = e.getBoundingClientRect(); scrollBy(0, r.top - 120); });
        await page.waitForTimeout(500);
        await page.screenshot({ path: `${out}/${name}-${w}.png` });
        // All in one screen (Rahul's seven sliders): the desk inside the window, and no figure or name wider than its column.
        console.log(name, w, JSON.stringify(await desk.evaluate((e) => { const r = e.getBoundingClientRect(), cols = [...e.querySelectorAll('.fader')];
          return { levers: cols.length, top: Math.round(r.top), bottom: Math.round(r.bottom), vh: innerHeight, width: Math.round(r.width),
            col: Math.round(cols[0]?.getBoundingClientRect().width ?? 0),
            over: cols.flatMap((c) => [...c.querySelectorAll('.fader-val,.fader-name')].filter((t) => t.scrollWidth > c.clientWidth + 1).map((t) => t.textContent)) }; })));
      };
      await shoot('sliders');
      // Held: the pointer down on the first rail and drawn a little lower; the zoom shows while it is held.
      const rail = page.locator('.fader-rail, .dock-range, [data-testid="rep-plan"] input[type=range]').first(), r = await rail.boundingBox();
      if (r) {
        const tall = r.height > r.width, at = (k) => (tall ? [r.x + r.width / 2, r.y + r.height * k] : [r.x + r.width * (1 - k), r.y + r.height / 2]);
        await page.mouse.move(...at(0.02)); await page.mouse.down();
        await page.mouse.move(...at(0.35), { steps: 4 });
        await page.waitForTimeout(400);
        await page.mouse.up();
        await shoot('sliders-moved');
        // Eight levers (collateral shown): a copy of the widest money column added, then nothing may spill.
        console.log('eight', w, JSON.stringify(await desk.evaluate((e) => {
          const cols = [...e.querySelectorAll('.fader')], wide = cols.find((c) => c.textContent.includes('₹1')) ?? cols[0];
          wide.parentElement.appendChild(wide.cloneNode(true)); e.style.setProperty('--n', String(cols.length + 1));
          const all = [...e.querySelectorAll('.fader')];
          return { levers: all.length, col: Math.round(all[0].getBoundingClientRect().width), right: Math.round(e.getBoundingClientRect().right), vw: innerWidth,
            over: all.flatMap((c) => [...c.querySelectorAll('.fader-val,.fader-name')].filter((t) => t.scrollWidth > c.clientWidth + 1).map((t) => t.textContent)) };
        })));
        await page.screenshot({ path: `${out}/sliders-eight-${w}.png` });
      }
      console.log('shot', w);
    } catch (e) { console.log('FAILED', w, String(e).split('\n')[0]); }
    await ctx.close();
  }
} finally { await browser.close(); server.close(); }
