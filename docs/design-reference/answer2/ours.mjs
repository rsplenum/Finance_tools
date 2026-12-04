// The benchmark's "ours" pictures: crops of this page as it renders, beside each outside piece. Run after `node build.mjs`, then build again.
import { chromium } from 'playwright';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const here = fileURLToPath(new URL('.', import.meta.url));
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox'] });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: 'light', reducedMotion: 'reduce' });
const p = await ctx.newPage();
const open = async (c) => { await p.goto(`file://${here}index.html?case=${c}`); await p.waitForTimeout(500); };
const save = async (name, clip) => { await p.screenshot({ path: `${here}shots/${name}.png`, fullPage: true, clip }); execSync(`ffmpeg -loglevel error -y -i ${here}shots/${name}.png -q:v 5 ${here}shots/${name}.jpg && rm ${here}shots/${name}.png`); };
const box = (sel) => p.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { x: 0, y: r.top + scrollY - 12, width: 390, height: r.height + 24 }; }, sel);
const span = async (a, z) => { const A = await box(a), Z = await box(z); return { x: 0, y: A.y, width: 390, height: Z.y + Z.height - A.y }; };
await open(0); await save('ours-answer', await box('#main')); await save('ours-facts', await box('#side'));
await open(1); await save('ours-why', await span('#h-why', '.key'));
await b.close();
