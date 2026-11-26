/**
 * The one browser every Playwright script in this repo launches (Rahul, 26-11-2026: "this happens a lot"). Its path:
 * CHROMIUM_PATH when set; else the cloud container's own Chromium at /opt/pw-browsers/chromium when it exists (the
 * repo's Playwright looks for another build there and fails with "Executable doesn't exist"); else Playwright's own,
 * which CI installs. No variable is ever needed.
 *
 *   import { launch } from './browser.mjs';  const browser = await launch();
 *
 * `node scripts/browser.mjs` starts the browser and closes it: verify's first check, so a missing browser fails in
 * seconds, before the build, and the site check is not run at all.
 */
import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const CONTAINER = '/opt/pw-browsers/chromium';
export const CHROMIUM = process.env.CHROMIUM_PATH || (existsSync(CONTAINER) ? CONTAINER : undefined);
export const launch = (options = {}) => chromium.launch({ ...options, ...(CHROMIUM ? { executablePath: CHROMIUM } : {}) });

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const b = await launch();
    console.log(`browser: Chromium ${b.version()} from ${CHROMIUM ?? "Playwright's own install"}`);
    await b.close();
  } catch (e) {
    console.error(`browser: Chromium does not start (${String(e.message).split('\n')[0]}). Here, set CHROMIUM_PATH to a Chromium; in CI, run \`npx playwright install chromium\`.`);
    process.exit(1);
  }
}
