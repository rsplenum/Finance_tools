/**
 * Say it once (REP1, docs/DESIGN.md): `npm run repeats [-- /dscr/ /cma/ …]` counts, alone and fast, what the site check's
 * clip sweep counts in each tool state: every word on more than three rows of a list, at 390 and 1440 px. Reads the built
 * site (`npm run build` first). Prints each one; exits 1 when any is found.
 */
import { launch, whyStopped } from './browser.mjs';
import { serveDist } from './serve-dist.mjs';
import { openAt, repeatedWords, REPEAT_MOST, REPEAT_WIDTHS, settled, STATES } from './design-checks.mjs';

const only = process.argv.slice(2).filter((a) => a.startsWith('/'));
const { BASE, server } = await serveDist();
const browser = await launch();
const found = [];
for (const [path, states] of Object.entries(STATES)) {
  if (only.length && !only.includes(path)) continue;
  for (const [state, set] of Object.entries(states)) {
    const { ctx, page } = await openAt(browser, BASE + path, { width: { width: 360, height: 800 }, reducedMotion: 'reduce' });
    try { await set(page); } catch (e) { found.push(`${path} ${state}: the state could not be set (${whyStopped(e)})`); await ctx.close(); continue; }
    for (const width of REPEAT_WIDTHS) {
      await page.setViewportSize({ width, height: 800 });
      await page.evaluate(settled);
      for (const x of await page.evaluate(repeatedWords, REPEAT_MOST)) found.push(`${path} ${state} ${width} px: ${x}`);
    }
    await ctx.close();
  }
}
await browser.close();
server.close();
console.log(found.length ? found.join('\n') : 'repeats: none above three');
process.exit(found.length ? 1 : 0);
