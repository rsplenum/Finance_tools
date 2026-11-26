// Remakes the YouTube profile picture and banner from profile.html and banner.html beside this file.
// Run: node docs/brand/youtube/render.mjs   (needs Playwright and the internet for Google Fonts)
// Add #g to banner.html in a browser to see YouTube's crop guides: magenta = what phones show, cyan = desktop.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'); // the pre-installed one, as scripts/ use
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const dir = path.dirname(fileURLToPath(import.meta.url));
const shots = [['profile.html', 800, 800, 'profile-800.png'], ['banner.html', 2560, 1440, 'banner-2560x1440.png']];
const browser = await chromium.launch();
for (const [page, width, height, out] of shots) {
  const p = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  await p.goto('file://' + path.join(dir, page), { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: path.join(dir, out) });
  console.log('wrote', out);
}
await browser.close();
