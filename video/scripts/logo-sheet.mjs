// The three logo concepts as files, and one sheet that shows each in the four places it must work. Run: node scripts/logo-sheet.mjs
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const at = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const data = (p, type) => `data:${type};base64,${readFileSync(at(p)).toString('base64')}`;
const NAVY = '#0E2442', OK = '#10B981', PAPER = '#FAF9F6', NIGHT = '#091422';

// Every point is a whole number on a 64-unit square, and every level edge sits on a multiple of 4: a whole pixel at 16, 48 and 96.
// `sits`: beside the name the A stands on the same baseline; B and C centre on the capitals.
const MARKS = {
  a: { sits: 3.75, name: 'Balanced A-Prism', says: 'The crossbar of the A is an equals sign: two sides that agree, the difference nil.',
    ink: 'M24 4H40L61 60H50L47 52H17L14 60H3ZM32 12L26 28H38ZM23 36L20 44H44L41 36Z', accent: 'M20 44H44L47 52H17Z' },
  b: { sits: 8.25, name: 'Precision Ledger Columns', says: 'A square cut corner to corner. Three years rise and meet the line exactly.',
    ink: 'M4 4H52L4 52ZM4 60L20 44V60ZM24 40L40 24V60H24Z', accent: 'M44 20L60 4V60H44Z' },
  c: { sits: 8.25, name: 'Equilibrium Monogram', says: 'An equals sign held in brackets. Turned upside down, it reads the same.',
    ink: 'M16 4H24V12H20L12 20V52H24V60H4V16ZM48 60H40V52H44L52 44V12H40V4H60V48Z', accent: 'M20 20H44V28H20ZM20 36H44V44H20Z' },
};
const THEMES = { light: [NAVY, OK], dark: ['#FFFFFF', OK], mono: [NAVY, NAVY] };
const paths = (m, ink, accent) => `<path fill="${ink}" fill-rule="evenodd" d="${m.ink}"/><path fill="${accent}" d="${m.accent}"/>`;
const svg = (m, theme, size, attrs = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${size}" height="${size}" ${attrs}>${paths(m, ...THEMES[theme])}</svg>`;

mkdirSync(at('public/assets/logo-concepts'), { recursive: true });
for (const [k, m] of Object.entries(MARKS)) for (const t of Object.keys(THEMES)) writeFileSync(at(`public/assets/logo-concepts/concept-${k}-${t}.svg`), svg(m, t, 64) + '\n');

const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
// The favicon as a plain screen draws it: 16 by 16 real pixels, then enlarged without smoothing.
const small = await browser.newPage({ viewport: { width: 16, height: 16 }, deviceScaleFactor: 1 });
const pixels = {};
for (const [k, m] of Object.entries(MARKS)) for (const [t, bg] of [['light', '#FFFFFF'], ['dark', '#1B2B42']]) {
  await small.setContent(`<body style="margin:0;background:${bg};line-height:0">${svg(m, t, 16)}`);
  pixels[k + t] = `data:image/png;base64,${(await small.screenshot()).toString('base64')}`;
}

const lockup = (m, theme) => `<div class="tile ${theme}"><div class="lock">${svg(m, theme, 60, `style="top:${m.sits}px"`)}<b>Arthaganit</b></div></div>`;
const tab = (k, m, theme) => `<div class="tile tabs ${theme}"><div class="strip"><div class="tab">${svg(m, theme, 16)}<span>arthaganit.com</span><i>×</i></div></div><div class="zoom"><img src="${pixels[k + theme]}"><small>The same 16 × 16 pixels, enlarged</small></div></div>`;
// Pressed into the board: a darker floor, a shadow under the upper edge, light caught on the lower one.
const pressed = (k, m) => `<svg viewBox="0 0 64 64" width="104" height="104" style="overflow:visible"><defs><filter id="p${k}" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">
  <feOffset in="SourceAlpha" dy="1.1" result="low"/><feComposite in="low" in2="SourceAlpha" operator="out" result="lip"/><feFlood flood-color="#A9C6EE" flood-opacity=".55"/><feComposite in2="lip" operator="in" result="light"/>
  <feOffset in="SourceAlpha" dy="1.5" result="d"/><feGaussianBlur in="d" stdDeviation=".9" result="b"/><feComposite in="SourceAlpha" in2="b" operator="out" result="edge"/><feFlood flood-color="#030A14" flood-opacity=".85"/><feComposite in2="edge" operator="in" result="shade"/>
  <feMerge><feMergeNode in="light"/><feMergeNode in="SourceGraphic"/><feMergeNode in="shade"/></feMerge></filter></defs><g filter="url(#p${k})">${paths(m, '#0F2747', '#0F2747')}</g></svg>`;
const dossier = (k, m) => `<div class="tile scene"><div class="back"></div><img class="sheet" src="${cover}"><div class="pocket">${pressed(k, m)}</div></div>`;
const cover = data('public/assets/pdf-cover.png', 'image/png');

const row = (title, note, cells) => `<div class="label"><h2>${title}</h2><p>${note}</p></div>${cells.map((c) => `<div class="cell">${c}</div>`).join('')}`;
const all = Object.entries(MARKS), each = (f) => all.map(([k, m]) => f(k, m));
const page = await browser.newPage({ viewport: { width: 1960, height: 1200 }, deviceScaleFactor: 2 });
await page.setContent(`<style>
@font-face{font-family:Inter;src:url(${data('../site/public/fonts/inter-latin.woff2', 'font/woff2')});font-weight:100 900}
*{box-sizing:border-box;margin:0}body{font:500 16px/1.45 Inter;color:${NIGHT};background:#E7E6E1;padding:56px 60px 60px;width:1960px}
.grid{display:grid;grid-template-columns:190px repeat(3,1fr);gap:28px 30px}svg{display:block;flex:none}
.head{display:flex;gap:16px;align-items:baseline;padding-bottom:4px}.head strong{font-size:54px;line-height:1;font-weight:700;letter-spacing:-.03em}.head h1{font-size:23px;line-height:1.25;font-weight:700;letter-spacing:-.015em}.head p{color:#3D4A5C;margin-top:4px}
.label{padding-top:6px}.label h2{font-size:19px;font-weight:700;letter-spacing:-.01em;line-height:1.25}.label p{font-size:15px;color:#4B5766;margin-top:6px}
.cell{display:flex;border-radius:14px;overflow:hidden;box-shadow:0 1px 2px rgba(9,20,34,.12),0 12px 28px -12px rgba(9,20,34,.25)}.stack{flex-direction:column}
.tile{flex:1;display:flex;align-items:center;justify-content:center}.light{background:${PAPER};color:${NIGHT}}.dark{background:${NIGHT};color:#fff}
.big .tile{height:208px}.wide .cell{flex-direction:column}.wide .tile{height:128px;flex:none}
.lock{display:flex;align-items:baseline;gap:15px}.lock svg{position:relative}.lock b{font-size:60px;line-height:1;font-weight:700;letter-spacing:-.03em}
.tabs{flex-direction:column;align-items:stretch;justify-content:flex-start;height:196px}.strip{height:44px;padding:8px 0 0 12px;background:#D9DCE1}.dark .strip{background:#050B14}
.tab{display:flex;align-items:center;gap:8px;width:196px;height:36px;padding:0 12px;border-radius:9px 9px 0 0;background:#fff;font-size:13px;font-weight:500}.dark .tab{background:#1B2B42}.tab i{margin-left:auto;font-style:normal;font-size:16px;opacity:.6}
.zoom{flex:1;display:flex;align-items:center;gap:16px;padding:0 20px;background:#fff}.dark .zoom{background:#1B2B42}.zoom img{width:112px;height:112px;image-rendering:pixelated;flex:none}.zoom small{font-size:14px;line-height:1.4;opacity:.78}
.scene{height:400px;position:relative;background:radial-gradient(90% 80% at 30% 0,#fff,#F1F0EC 70%,#E6E4DE)}.scene>*{position:absolute}
.back{left:76px;right:76px;top:86px;height:250px;border-radius:16px;background:linear-gradient(170deg,#24476F,#14304F 60%,#10263F);box-shadow:0 34px 50px -22px rgba(9,20,34,.45)}
.sheet{width:270px;left:50%;margin-left:-135px;top:34px;border-radius:3px;box-shadow:0 0 0 1px rgba(9,20,34,.08),0 10px 24px -6px rgba(9,20,34,.45);transform:rotate(-.8deg);clip-path:inset(-30px -30px 90px -30px)}
.pocket{left:68px;right:68px;top:188px;height:172px;border-radius:16px;display:flex;align-items:center;justify-content:center;background:linear-gradient(170deg,#31598F 0%,#1E3A5F 42%,#162F50 100%);box-shadow:inset 0 1.5px 0 rgba(255,255,255,.38),inset 0 -1px 0 rgba(3,10,20,.5),0 -10px 22px -8px rgba(9,20,34,.45),0 2px 3px rgba(9,20,34,.3),0 26px 40px -16px rgba(9,20,34,.5)}
</style><div class="grid"><div></div>${each((k, m) => `<div class="head"><strong>${k.toUpperCase()}</strong><div><h1>${m.name}</h1><p>${m.says}</p></div></div>`).join('')}
<div class="big" style="display:contents">${row('Large mark', '96 px, as on the closing frame', each((k, m) => ['light', 'dark'].map((t) => `<div class="tile ${t}">${svg(m, t, 96)}</div>`).join('')))}</div>
<div class="wide" style="display:contents">${row('With the name', 'Inter bold', each((k, m) => lockup(m, 'light') + lockup(m, 'dark')))}</div>
${row('Browser tab', '16 px', each((k, m) => tab(k, m, 'light') + tab(k, m, 'dark')))}
${row('Opening dossier', 'Pressed into the pocket, one colour', each(dossier))}</div>`);
await page.evaluate(() => document.fonts.ready);
const over = await page.evaluate(() => [...document.querySelectorAll('.cell,.lock,.tab,.zoom,.head')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.className));
if (over.length) throw new Error(`cut off: ${over}`);
await page.screenshot({ path: at('public/assets/logo-concepts-sheet.png'), fullPage: true });
await browser.close();
