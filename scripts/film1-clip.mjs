/**
 * FILM1's clip, the fourth cut (FILM1c, docs/rows/FILM1.md; the outside review F-1 in docs/REVIEW-LEDGER.md). Rahul on
 * the second cut: the camera "crops the frame and cuts important context", and with no narration "the user will be left
 * guessing what is happening". F-1 then asked that:
 *   - a caption land only once its figure is whole: a figure the user types stays hidden in its line until the box holds
 *     the whole of it (point 5);
 *   - the counter run 1 to 11 on film: every question screen is seen, 4 to 7 as a quick flick, each with its answer
 *     pressed, and the run stops if a counter is skipped (points 4, 10);
 *   - the film show the real paper: the PDF the page makes is downloaded and its first page held on film (point 3);
 *   - it end on the name, the address and all six tools, read from site/src/site.ts and the site's address (point 2).
 * Every figure the film says is the map's (docs/twins.json, held to the engine by tests/map.test.ts), never typed here.
 *
 * The page is filmed at phone width (400 CSS px), whole across. A narration band under the page says in plain words what
 * is happening, one line at a time, each held to be read (characters ÷ 15 s, plus a second; the run stops if a line is
 * cut short). It opens as a full title over the page, shrinks into the band, and grows back into the closing title.
 * A question screen slides off the way a phone form moves; on the answer the camera pulls back, then flies to the part
 * that acts.
 *
 * Filmed the studio's way (video-studio, lib/render.mjs): time is stepped, not run. Each frame the page's clock and every
 * Web Animation move 1/30 s, the camera is set, then one sharp frame is taken (1080 × 1350, 4:5). The camera is the only
 * thing that moves the view (the page's own scrolling is held still while filming). The run stops unless every figure on
 * screen and on the paper agrees with the map (rules 12, 15) and no line says "architect" (rule 21).
 *
 *   npm run build && node scripts/film1-clip.mjs <out-dir> [--site]
 *
 * Out of git: <out-dir>/film1-clip.mp4 (1080 × 1350, 30 fps), <out-dir>/poster.jpg (the still for reduced motion),
 * <out-dir>/paper.pdf (the paper filmed). With --site it also writes what the home's film card serves (Film.astro):
 * site/public/film/dscr.webm (AV1) and dscr.mp4 (H.264, for browsers without AV1), the still dscr.jpg, and
 * site/src/home/film.json, the film's lines with their times, which the card lists as text. These are in git: the home
 * fetches nothing from another host.
 */
import { launch } from './browser.mjs';
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, statSync, readFileSync } from 'node:fs';
import { serveDist } from './serve-dist.mjs';
import { say as fig } from './figures.mjs';

const OUT = process.argv[2];
if (!OUT) throw new Error('Give the folder for the clip (out of git).');
mkdirSync(OUT, { recursive: true });

/** Case S (site/src/dscr/home-case.ts), as a new firm answers Simple's eleven questions (D-UX-384): what it types. */
const CASE = { who: 'Partnership firm or LLP', start: 'A new business', profit: '450000', growth: '0', amount: '1200000', rate: '12', years: '5', month: 'Oct', year: '2026' };
/** The paper's made-up names (fictional, rule 19). */
const PAPER = { name: 'Asha Traders', lender: 'Example Bank, Pune' };
/** What the engine gives for it, from the map: the film quotes these and checks the page and the paper show them. */
const lakhOf = (id) => `₹${fig(id, 'lakh')} lakh`;
const F = {
  carries: lakhOf('case-s.carries'), average: fig('case-s.average', 'ratio'), lowest: fig('case-s.lowest', 'ratio'),
  longer: fig('case-s.longer', 'years'), longerCarries: lakhOf('case-s.longer-carries'), longerLargest: fig('case-s.longer-carries'),
  longerAverage: fig('case-s.longer-average', 'ratio'), longerWithout: fig('case-s.longer-without', 'ratio'), longerLowest: fig('case-s.longer-lowest', 'ratio'),
};
const MUST = {
  profit: ['₹4.5 lakh'],
  amount: ['₹12 lakh'],
  typed: [F.carries, F.average, F.lowest, '2030-31', F.longer],
  fixed: [F.longerCarries, F.longerAverage, F.longerWithout, F.longerLowest],
  years: ['2033-34', F.longerLowest],
  paper: [PAPER.name, PAPER.lender, F.longerLowest, F.longerAverage, F.longerWithout, 'Meets'],
};
/** The close names the site and the six launch tools as the site lists them (D-BIZ-31, D-BIZ-32; F-1 point 2). */
const SITE_TS = readFileSync(new URL('../site/src/site.ts', import.meta.url), 'utf8');
const SITE_NAME = /SITE_NAME = '([^']+)'/.exec(SITE_TS)[1];
const HOST = new URL(/site: '([^']+)'/.exec(readFileSync(new URL('../site/astro.config.mjs', import.meta.url), 'utf8'))[1]).host;
const LAUNCH = [...SITE_TS.matchAll(/\{ name: '([^']+)'(?:, short: '([^']+)')?, status: '(Ready|Soon|Later)'/g)]
  .filter((m) => m[3] !== 'Later').map((m) => ({ name: m[2] ?? m[1], soon: m[3] === 'Soon' }));
if (LAUNCH.length < 2) throw new Error('site/src/site.ts: the film could not read the launch tools.');
const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen'];
const W = 400, H = 500, BAND = 104, HP = H - BAND; // CSS px: the page shows above the narration band
const DPR = 1080 / W, FPS = 30, DT = 1000 / FPS;
const INK = 'oklch(0.255 0.06 268)', GOLD = 'oklch(0.84 0.14 78)';

const { BASE, server } = await serveDist();
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR, colorScheme: 'light' });
const p = await ctx.newPage();
const errors = [];
p.on('pageerror', (e) => errors.push(e.message));
// While filming, only the camera moves the view: the page's own scrolls are kept for the pre-roll, then held still.
await p.addInitScript(() => {
  const keep = { into: Element.prototype.scrollIntoView, to: window.scrollTo.bind(window) };
  window.__film = { keep, still: false };
  Element.prototype.scrollIntoView = function (...a) { if (!window.__film.still) keep.into.apply(this, a); };
  for (const k of ['scrollTo', 'scrollBy', 'scroll']) {
    const w = window[k].bind(window), e = Element.prototype[k];
    window[k] = (...a) => { if (!window.__film.still) w(...a); };
    Element.prototype[k] = function (...a) { if (!window.__film.still) e.apply(this, a); };
  }
});
// What the camera must not cut (point 14): each line of words and each box with its own fill, border or shadow on a
// layer, as [top, bottom] in the layer's own CSS px; a box taller than the window h counts only through its words.
await p.addInitScript(() => {
  window.__filmSolid = (L, h) => {
    const k = new DOMMatrix(getComputedStyle(L).transform).a || 1, bb = L.getBoundingClientRect();
    const y = (v) => (v - bb.top) / k;
    const shown = (x) => { for (; x && x !== document.documentElement; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.visibility === 'hidden' || +cs.opacity < 0.05 || cs.display === 'none' || (cs.position === 'absolute' && (cs.clip === 'rect(0px, 0px, 0px, 0px)' || parseFloat(cs.width) <= 1)) || (x.parentElement?.matches('details:not([open])') && x.tagName !== 'SUMMARY')) return false; } return true; };
    const solid = [];
    const walk = document.createTreeWalker(L, NodeFilter.SHOW_TEXT);
    for (let t = walk.nextNode(); t; t = walk.nextNode()) {
      if (!t.textContent.trim() || !shown(t.parentElement)) continue;
      const rg = document.createRange(); rg.selectNodeContents(t);
      for (const r of rg.getClientRects()) if (r.height > 0) solid.push([y(r.top) - 2.5, y(r.bottom) + 2.5]);
    }
    for (const x of L.querySelectorAll('*')) {
      const r = x.getBoundingClientRect();
      if (!r.height || r.height / k > h * 0.95) continue;
      const cs = getComputedStyle(x);
      const paint = (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && !/, 0\)$/.test(cs.backgroundColor)) || cs.backgroundImage !== 'none' || cs.boxShadow !== 'none' || ['Top', 'Bottom', 'Left', 'Right'].some((s) => parseFloat(cs[`border${s}Width`]) > 0 && !/, 0\)$/.test(cs[`border${s}Color`]));
      if (paint && shown(x)) solid.push([y(r.top), y(r.bottom)]);
    }
    return solid;
  };
});
await p.clock.install({ time: new Date('2026-10-15T10:00:00+05:30') });
await p.goto(`${BASE}/dscr/`, { waitUntil: 'networkidle' });
const btn = (text) => p.locator('main button:visible', { hasText: text }).first();
const box = () => p.locator('main input:visible').first();
const must = async (list, what) => {
  const text = await p.locator('main').innerText();
  const gone = list.filter((x) => !text.includes(x));
  if (gone.length) throw new Error(`${what}: the page does not show ${gone.join(', ')}; the clip stops until the figures agree with the worked test.`);
};

// The film's own layer, outside <body> so the camera never moves it: the narration band, the glow, the touch.
await p.addStyleTag({ content: `html{overflow:hidden!important;background:var(--canvas,#f7f7f4)}
body,section.fixed.inset-0{transform-origin:0 0}
section.fixed.inset-0{overflow:visible!important;bottom:auto!important;min-height:100vh}
#film-band{position:fixed;left:0;right:0;bottom:0;height:${BAND}px;z-index:2147483646;pointer-events:none;box-sizing:border-box;
 background:${INK};color:#fff;font-family:Figtree,'Anek Figtree',system-ui,sans-serif;overflow:hidden}
#film-band::before{content:'';position:absolute;left:0;right:0;top:0;height:3px;background:linear-gradient(90deg,oklch(0.82 0.15 76),oklch(0.62 0.2 27),oklch(0.72 0.13 180),oklch(0.62 0.2 290))}
#film-say{position:absolute;left:24px;right:24px;top:0;bottom:0;display:flex;align-items:center;font-size:23px;line-height:1.28;font-weight:600;letter-spacing:-.005em}
#film-title{position:absolute;left:30px;right:30px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center;gap:18px;opacity:0}
#film-title .big{font-size:38px;line-height:1.12;font-weight:700;letter-spacing:-.02em}
#film-title .small{font-size:19px;line-height:1.35;font-weight:500;opacity:.8}
#film-band b{color:${GOLD};font-weight:700;white-space:nowrap;display:inline-block}
#film-band b.later{color:transparent;border-bottom:2px dashed oklch(0.84 0.14 78/.6)}
#film-title .name{font-size:22px;font-weight:700;letter-spacing:.01em;color:${GOLD}}
#film-title .tools{display:flex;flex-wrap:wrap;gap:4px 16px;margin:0;padding:0;list-style:none;font-size:18px;line-height:1.3;font-weight:500}
#film-title .tools li{white-space:nowrap}#film-title .tools.soon{margin-top:-10px;opacity:.66}#film-title .tools .tag{font-weight:700}
#film-title .url{font-size:24px;font-weight:700;color:${GOLD};letter-spacing:.005em}
#film-paper{position:fixed;left:0;right:0;top:0;height:${HP}px;z-index:2147483643;pointer-events:none;overflow:hidden}
#film-paper .shade{position:absolute;inset:0;background:oklch(0.255 0.06 268/.42)}
#film-paper .sheet{position:absolute;transform-origin:0 0;background:#fff;box-shadow:0 18px 40px rgb(0 0 0/.35),0 2px 6px rgb(0 0 0/.2)}
#film-paper img{display:block;width:100%;height:100%}
@property --film-a{syntax:'<angle>';inherits:false;initial-value:0deg}
@keyframes film-spin{to{--film-a:360deg}}
#film-glow{position:fixed;left:0;right:0;top:0;height:${HP}px;z-index:2147483645;pointer-events:none;opacity:0;transition:opacity .6s ease;border:14px solid transparent;
 border-image:conic-gradient(from var(--film-a),oklch(0.82 0.15 76),oklch(0.62 0.2 27),oklch(0.72 0.13 180),oklch(0.62 0.2 290),oklch(0.82 0.15 76)) 1;
 filter:blur(7px);animation:film-spin 3.2s linear infinite}
#film-glow.work{opacity:1}#film-glow.still{opacity:.5}
#film-touch{position:fixed;z-index:2147483647;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;pointer-events:none;opacity:0;
 background:${INK.replace(')', '/.16)')};border:2px solid ${INK.replace(')', '/.45)')}}` });
await p.evaluate(() => {
  const band = Object.assign(document.createElement('div'), { id: 'film-band', innerHTML: '<div id="film-say"></div><div id="film-title"></div>' });
  for (const id of ['film-glow', 'film-touch']) { const d = document.createElement('div'); d.id = id; document.documentElement.append(d); }
  document.documentElement.append(band);
});

// The pre-roll, off film: the clock stops and time moves only frame by frame.
await btn('Simple').click(); await p.waitForTimeout(1500);
await p.evaluate(() => { window.__film.keep.to(0, 0); window.__film.still = true; });
await p.clock.pauseAt(await p.evaluate(() => Date.now() + 200));

const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'png', '-framerate', String(FPS), '-i', '-',
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-movflags', '+faststart', `${OUT}/film1-clip.mp4`], { stdio: ['pipe', 'ignore', 'inherit'] });
const encoded = new Promise((res, rej) => ff.on('close', (c) => (c === 0 ? res() : rej(new Error(`ffmpeg ended with ${c}`)))));
process.on('uncaughtException', async (e) => { console.error(e); await p.screenshot({ path: `${OUT}/failed.png` }).catch(() => {}); process.exit(1); });

/* The camera: a focus point (cx, cy, in the layer's own CSS px) and a scale, eased between shots by this script, frame by
 * frame. The layer is Simple's question screen while it shows, else the page. Below scale 1 the page sits centred, so a
 * pull-back shows the whole width with canvas round it; at scale 1 or more it fills the width. */
const cam = { cx: W / 2, cy: HP / 2, s: 1, tw: null };
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const camNow = () => {
  const w = cam.tw;
  if (!w) return cam;
  const t = Math.min(1, (frameNo - w.f0) / w.n), e = ease(t);
  const v = { cx: w.a.cx + (w.b.cx - w.a.cx) * e, cy: w.a.cy + (w.b.cy - w.a.cy) * e, s: w.a.s + (w.b.s - w.a.s) * e - w.dip * Math.sin(Math.PI * t) };
  if (t >= 1) { Object.assign(cam, w.b); cam.tw = null; } else Object.assign(cam, v);
  return v;
};
let frameNo = 0, frames = 0, rolling = true, last;
/** One frame: the clock and every animation move 1/30 s, the camera is set, then the frame is taken. */
const step = async () => {
  await p.clock.runFor(DT);
  frameNo++;
  const c = camNow();
  await p.evaluate(([dt, c, W, HP]) => {
    for (const a of document.getAnimations()) {
      const end = a.effect?.getComputedTiming().endTime;
      a.pause();
      const t = (a.currentTime ?? 0) + dt;
      if (Number.isFinite(end) && t >= end) { a.currentTime = end; try { a.finish(); } catch {} } else a.currentTime = t;
    }
    const ov = [...document.querySelectorAll('section.fixed.inset-0')].find((x) => getComputedStyle(x).display !== 'none');
    const b = ov ?? document.body;
    if (ov) document.body.style.transform = '';
    const bw = b.scrollWidth, bh = Math.max(b.scrollHeight, b.offsetHeight);
    const fit = (view, size, at) => (size * c.s <= view ? (view - size * c.s) / 2 : Math.min(0, Math.max(view - size * c.s, view / 2 - at * c.s)));
    b.style.transform = `translate(${fit(W, bw, c.cx)}px,${fit(HP, bh, c.cy)}px) scale(${c.s})`;
  }, [DT, c, W, HP]);
  if (!rolling) return;
  await cutCheck();
  last = await p.screenshot({ type: 'png' });
  if (!ff.stdin.write(last)) await new Promise((r) => ff.stdin.once('drain', r));
  frames++;
};
/* Point 14 (F-1, Rahul): "If a frame is shown, make sure there is nothing important that is cropped." On every frame
 * at rest (no camera move, no slide, no title over the page, no paper), each line of words and each box with its own
 * fill, border or shadow on the layer on film is whole inside the frame (0 to the band's top) or wholly out of it. A box
 * taller or wider than the frame counts only through its words. The run stops at the first frame that shows part of one. */
const cuts = [];
const cutCheck = async () => {
  if (cam.tw) return;
  const found = await p.evaluate(([W, HP, BAND]) => {
    if (document.getElementById('film-held') || document.getElementById('film-paper')) return null;
    if (document.getElementById('film-band').getBoundingClientRect().height > BAND + 1) return null;
    const ov = [...document.querySelectorAll('section.fixed.inset-0')].find((x) => getComputedStyle(x).display !== 'none');
    const root = ov ?? document.querySelector('main') ?? document.body;
    if (root.getAnimations({ subtree: false }).some((a) => a.playState === 'running' && a.effect?.getKeyframes?.().some((k) => k.translate || k.transform))) return null;
    const shown = (e) => { for (let x = e; x && x !== document.documentElement; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.visibility === 'hidden' || +cs.opacity < 0.05 || cs.display === 'none' || (cs.position === 'absolute' && (cs.clip === 'rect(0px, 0px, 0px, 0px)' || parseFloat(cs.width) <= 1)) || (x.parentElement?.matches('details:not([open])') && x.tagName !== 'SUMMARY')) return false; } return true; };
    const clip = root.dataset.filmClip ? root.getBoundingClientRect().top + +root.dataset.filmClip * (new DOMMatrix(getComputedStyle(root).transform).a || 1) : Infinity;
    const foot = Math.min(HP, clip);
    const cut = (r) => r.width > 0 && r.height > 0 && r.bottom > 1 && r.top < foot - 1 && r.right > 1 && r.left < W - 1 && (r.top < -1 || r.bottom > foot + 1 || r.left < -1 || r.right > W + 1);
    const out = [];
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let t = walk.nextNode(); t && out.length < 3; t = walk.nextNode()) {
      if (!t.textContent.trim() || !shown(t.parentElement)) continue;
      const rg = document.createRange(); rg.selectNodeContents(t);
      for (const r of rg.getClientRects()) if (cut(r)) { out.push(`words "${t.textContent.trim().slice(0, 40)}" at ${Math.round(r.top)} to ${Math.round(r.bottom)}`); break; }
    }
    for (const e of root.querySelectorAll('*')) {
      if (out.length >= 3) break;
      const r = e.getBoundingClientRect();
      if (r.height > HP * 0.9 || r.width > W + 2 || !cut(r)) continue;
      const cs = getComputedStyle(e);
      const paint = (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && !/^rgba\(.*, 0\)$/.test(cs.backgroundColor)) || cs.backgroundImage !== 'none' || cs.boxShadow !== 'none' || ['Top', 'Bottom', 'Left', 'Right'].some((s) => parseFloat(cs[`border${s}Width`]) > 0 && !/, 0\)$/.test(cs[`border${s}Color`]));
      if (paint && shown(e)) out.push(`box <${e.tagName.toLowerCase()}> "${(e.innerText || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 40)}" at ${Math.round(r.top)} to ${Math.round(r.bottom)}`);
    }
    return out;
  }, [W, HP, BAND]);
  if (!found?.length) return;
  const at = `${(frames / FPS).toFixed(2)} s`;
  if (process.env.FILM_CUTS === 'list') { cuts.push(`${at}: ${found.join('; ')}`); return; }
  throw new Error(`Point 14: at ${at} the frame shows part of ${found.join('; ')}.`);
};
const hold = async (ms) => { for (let i = Math.round(ms / DT); i > 0; i--) await step(); };
/** Where the point fx across, fy down the element (moved dy CSS px) lies in its layer's own coordinates. */
const spot = (el, { fx = 0.5, fy = 0.5, dy = 0 } = {}) => el.evaluate((e, [fx, fy, dy]) => {
  const ov = [...document.querySelectorAll('section.fixed.inset-0')].find((x) => getComputedStyle(x).display !== 'none' && x.contains(e));
  const b = ov ?? document.body;
  const k = new DOMMatrix(getComputedStyle(b).transform).a || 1;
  const r = e.getBoundingClientRect(), bb = b.getBoundingClientRect();
  return { cx: (r.left + r.width * fx - bb.left) / k, cy: (r.top + r.height * fy - bb.top) / k + dy };
}, [fx, fy, dy]);
/* Where the camera rests (point 14): the frame's top and bottom edges fall in gaps of the layer on film, never across a
 * line of words or a box with its own fill, border or shadow, and the element flown to stays whole in it (when it fits).
 * From the focus asked for, the rest slides to the nearest place that does both; the check on every frame holds it. */
const snap = (el, b) => el.evaluate((e, [b, W, HP]) => {
  const ov = [...document.querySelectorAll('section.fixed.inset-0')].find((x) => getComputedStyle(x).display !== 'none' && x.contains(e));
  const L = ov ?? document.body;
  const k = new DOMMatrix(getComputedStyle(L).transform).a || 1, bb = L.getBoundingClientRect();
  const bh = Math.max(L.scrollHeight, L.offsetHeight), h = HP / b.s;
  if (bh * b.s <= HP) return b;
  const y = (v) => (v - bb.top) / k;
  const solid = window.__filmSolid(L, h);
  const free = (v) => !solid.some(([a, z]) => v > a + 0.5 && v < z - 0.5);
  const r = e.getBoundingClientRect(), ta = y(r.top), tz = y(r.bottom), keep = tz - ta < h - 8;
  const max = bh - h, t0 = Math.min(max, Math.max(0, b.cy - h / 2));
  const ok = (t) => t >= 0 && t <= max && (t === 0 || free(t)) && (t === max || free(t + h)) && (!keep || (ta >= t + 2 && tz <= t + h - 2));
  const tries = [t0, 0, max];
  for (const [a, z] of solid) tries.push(a - 4, z + 4, a - 4 - h, z + 4 - h, a, z, a - h, z - h);
  const best = tries.filter(ok).sort((m, n) => Math.abs(m - t0) - Math.abs(n - t0))[0];
  if (best === undefined || Math.abs(best - t0) > h * 0.6) return { ...b, miss: `${e.tagName.toLowerCase()} "${(e.innerText || '').trim().slice(0, 30)}"` };
  return { ...b, cy: best + h / 2 };
}, [b, W, HP]);
/** Moves the camera to the element in ms, at scale s; dip pulls it back mid-way, so a long move shows where it goes. */
const fly = async (el, s, ms, o = {}) => {
  let b0 = o.snap === false ? { ...(await spot(el, o)), s } : await snap(el, { ...(await spot(el, o)), s });
  // A part as tall as the frame with its neighbour close below (the plans under "Ways that work"): no rest at s has both
  // edges in gaps, so the camera stands back a touch, at most a tenth, until one does, rather than cut the neighbour.
  for (let s2 = s - 0.02; b0.miss && o.snap !== false && s2 >= s * 0.9 - 1e-9; s2 -= 0.02) {
    const tried = await snap(el, { ...(await spot(el, o)), s: s2 });
    if (!tried.miss) b0 = tried;
  }
  const { miss, ...b } = b0;
  if (miss) console.log(`snap: no rest with both edges in gaps near ${miss} at ${(frames / FPS).toFixed(2)} s`);
  // A question screen's curtain (top) opens with any later move on it, so what the camera goes to is there to see and press.
  await el.evaluate((e, ms) => {
    const L = [...document.querySelectorAll('section.fixed.inset-0')].find((x) => getComputedStyle(x).display !== 'none' && x.contains(e));
    if (!L?.dataset.filmClip) return;
    const from = L.style.clipPath;
    delete L.dataset.filmClip; L.style.clipPath = '';
    L.animate([{ clipPath: from }, { clipPath: 'inset(0 0 0px 0)' }], { duration: Math.max(1, ms), easing: 'cubic-bezier(.65,0,.35,1)' });
  }, ms);
  if (!ms) { Object.assign(cam, b); cam.tw = null; return; }
  cam.tw = { a: { cx: cam.cx, cy: cam.cy, s: cam.s }, b, f0: frameNo, n: Math.max(1, Math.round(ms / DT)), dip: o.dip ?? 0 };
};

/* The narration. Each line stays until it can be read once at 15 characters a second, plus a second to take it in; a
 * line changed sooner stops the run. A figure the user types sits in its line as <b class="later">, hidden, and lands
 * (`land`) only once the box holds the whole of it (F-1 point 5); the line then owes the figure its own reading time. */
let said = null;
/** Every line of words the film shows, with the second it comes in: the card on the home lists them (--site). */
const words = [];
const plain = (html) => html.replace(/<[^>]+>/g, '');
const readFor = (html) => (plain(html).length / 15 + 1) * 1000;
const owed = () => (said ? Math.max(0, said.need - (frames - said.at) * DT, said.landNeed - (frames - said.landAt) * DT) : 0);
const settle = () => { if (said && owed() > 1) throw new Error(`"${plain(said.html)}" was cut ${Math.round(owed())} ms short of its reading time.`); };
/** Rahul: the rupee sign and its amount stay together. A figure in a line sits in <b>, which never wraps. */
const whole = (html) => {
  const loose = html.replace(/<b[^>]*>[^<]*<\/b>/g, '').match(/₹|\d/);
  if (loose) throw new Error(`"${plain(html)}": a figure sits outside <b>, so it could break across lines.`);
};
const say = async (html) => {
  if (/architect/i.test(html)) throw new Error('Rule 21: no line of the film says "architect".');
  whole(html);
  settle();
  const hadLine = await p.evaluate(() => document.getElementById('film-say').textContent !== '');
  if (hadLine) {
    // The line's own span fades, never the band's box: a cancelled fade on the box could stay painted at nothing in
    // Chrome's layers while the page said 1, and the band showed empty for 16 s (FILM1f, 18 to 34 s of the retake).
    await p.evaluate(() => document.querySelector('#film-say > span')?.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-10px)' }], { duration: 230, easing: 'ease-in', fill: 'forwards' }));
    await hold(240);
  }
  await p.evaluate((h) => {
    const s = document.getElementById('film-say');
    s.replaceChildren(Object.assign(document.createElement('span'), { innerHTML: h }));
    s.firstChild.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
  }, html);
  said = { html, at: frames, need: readFor(html), landAt: frames, landNeed: 0 };
  words.push({ at: +(frames / FPS).toFixed(1), text: plain(html) });
};
/** The line's next hidden figure lands, once `ready` says the box holds the whole of it. */
const land = async (ready) => {
  if (!(await ready())) throw new Error(`"${plain(said.html)}": its figure would land before the box holds the whole of it.`);
  const text = await p.evaluate(() => {
    const b = document.querySelector('#film-say b.later');
    if (!b) return null;
    b.classList.remove('later');
    b.animate([{ opacity: 0, transform: 'translateY(6px) scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
    return b.textContent;
  });
  if (text === null) throw new Error(`"${plain(said.html)}" has no figure left to land.`);
  said.landAt = frames; said.landNeed = (text.length / 15) * 1000 + 1200;
};
/** Whether the box on screen holds the whole answer, as typed and as the page reads it back. */
const boxHolds = (value, readBack) => async () => (await box().inputValue()).replace(/[^\d.]/g, '') === value && (!readBack || (await p.locator('main').innerText()).includes(readBack));
/** Holds until the line on screen has had its reading time. */
const readOut = async () => { await hold(owed()); };
/** The band as a full title over the page (open), or from a full title back to the band (close), in ms. */
const title = async (html, open, line = null, alpha = 0.92) => {
  if (/architect/i.test(plain(html))) throw new Error('Rule 21: no line of the film says "architect".');
  whole(html.replace(/<(div|ul|li|i)[^>]*>|<\/(div|ul|li|i)>/g, ' '));
  if (open && line) words.push({ at: +(frames / FPS).toFixed(1), ...line });
  await p.evaluate(([html, open, H, BAND, alpha]) => {
    const band = document.getElementById('film-band'), t = document.getElementById('film-title'), s = document.getElementById('film-say');
    t.innerHTML = html;
    const full = { height: `${H}px`, backgroundColor: `oklch(0.255 0.06 268 / ${alpha})` }, low = { height: `${BAND}px`, backgroundColor: 'oklch(0.255 0.06 268 / 1)' };
    const o = { duration: 1000, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' };
    if (open) {
      t.getAnimations().forEach((a) => a.cancel());
      band.animate([low, full], o);
      s.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' });
      [...t.children].forEach((c, i) => c.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 650, delay: 450 + i * 260, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both' }));
      t.style.opacity = '1';
    } else {
      band.style.height = `${H}px`;
      band.animate([full, low], o);
      t.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-16px)' }], { duration: 400, easing: 'ease-in', fill: 'forwards' });
    }
  }, [html, open, H, BAND, alpha]);
};
/** Which question is on screen ("3 of 11"), or the page when no question shows. */
const where = () => p.evaluate(() => {
  const ov = [...document.querySelectorAll('section.fixed.inset-0')].find((x) => getComputedStyle(x).display !== 'none');
  return ov ? (ov.innerText.match(/\b\d+ of \d+\b/) ?? [ov.innerText.slice(0, 60)])[0] : 'the page';
});
/** Every counter the film shows: the run stops unless they run 1 to the last with none skipped (F-1 points 4, 10). */
const seen = [];
const saw = (at) => { const m = /^(\d+) of (\d+)$/.exec(at); if (m) seen.push([+m[1], +m[2]]); };
/** A move to the next screen, the way a phone form moves: the screen on film slides off left, the next slides in. The
 * screen is held as a picture before `work` runs, so anything that moves the page (a press that answers the question
 * too) happens under it; the run stops if the screen that slides in is the one that slid off (Rahul, 23-11-2026: the
 * second and third screens showed twice, a press moved the page on, then the slide played the same screen again). */
const swipe = async (work) => {
  const from = await where();
  const flat = await p.evaluate(() => { for (const id of ['film-band', 'film-glow', 'film-touch']) document.getElementById(id).style.visibility = 'hidden'; })
    .then(() => p.screenshot({ type: 'png' }))
    .finally(() => p.evaluate(() => { for (const id of ['film-band', 'film-glow', 'film-touch']) document.getElementById(id).style.visibility = ''; }));
  await p.evaluate((src) => new Promise((res) => {
    const i = Object.assign(document.createElement('img'), { id: 'film-held', src });
    Object.assign(i.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', zIndex: '2147483644', pointerEvents: 'none', boxShadow: '12px 0 28px rgb(0 0 0/.14)' });
    i.onload = res; document.documentElement.append(i);
  }), `data:image/png;base64,${flat.toString('base64')}`);
  rolling = false; await work(); await step(); rolling = true;
  const to = await where();
  if (to === from) throw new Error(`A slide from "${from}" to the same screen: a screen would show twice.`);
  saw(to);
  await p.evaluate(() => {
    const o = { duration: 560, easing: 'cubic-bezier(.65,0,.35,1)' };
    const i = document.getElementById('film-held');
    i.animate([{ transform: 'none' }, { transform: 'translateX(-104%)' }], { ...o, fill: 'forwards' }).onfinish = () => i.remove();
    const ov = [...document.querySelectorAll('section.fixed.inset-0')].find((x) => getComputedStyle(x).display !== 'none') ?? document.body;
    ov.animate([{ translate: '45% 0', opacity: 0.4 }, { translate: '0 0', opacity: 1 }], o);
  });
  await hold(600);
};
/** Brings an element below or above the film into view, as a thumb scrolls a phone: the camera moves, the page does not. */
const reach = async (el) => {
  while (cam.tw) await step(); // a finger lands only on a still page
  const r = await el.boundingBox();
  if (!r) throw new Error('A press on something not on the page.');
  const foot = await el.evaluate((e, HP) => {
    const L = [...document.querySelectorAll('section.fixed.inset-0')].find((x) => getComputedStyle(x).display !== 'none' && x.contains(e));
    return L?.dataset.filmClip ? Math.min(HP, L.getBoundingClientRect().top + +L.dataset.filmClip) : HP;
  }, HP);
  if (r.y > 8 && r.y + r.height < foot - 8) return;
  await fly(el, cam.s, 650, { dy: -HP * 0.18 });
  await hold(800);
};
/** The ring where a finger lands, at an element that must be on film, above the band. */
const ring = async (el) => {
  await reach(el);
  const r = await el.boundingBox();
  if (!r) throw new Error('A press on something not on the page.');
  const x = Math.min(W - 14, Math.max(14, r.x + Math.min(r.width / 2, 80))), y = r.y + r.height / 2;
  if (y < 6 || y > HP - 6) throw new Error('A press fell outside the film: move the camera to it first.');
  await p.evaluate(([x, y]) => {
    const d = document.getElementById('film-touch');
    d.style.left = `${x}px`; d.style.top = `${y}px`;
    d.animate([{ opacity: 0, transform: 'scale(.5)' }, { opacity: 1, transform: 'scale(.8)', offset: 0.3 }, { opacity: 0, transform: 'scale(1.25)' }], { duration: 520, easing: 'ease-out' });
  }, [x, y]);
  return { x, y };
};
/** A press as a finger makes it: the ring shows where, the button takes the press. */
const press = async (el) => {
  const { x, y } = await ring(el);
  await step(); await step();
  await p.mouse.move(x, y); await p.mouse.down(); await step(); await step(); await p.mouse.up();
};
const screen = () => p.locator('section.fixed.inset-0:visible').first();
/** A question screen from its top, at phone size. What runs past the band ends at the last gap above it: a help picture
 * that would be cut by the frame's edge is not shown at all (point 14), the screen's own fill below it. */
const top = async () => {
  await fly(screen(), 1, 0, { fy: 0, dy: HP / 2, snap: false });
  await screen().evaluate((L, HP) => {
    L.style.clipPath = ''; delete L.dataset.filmClip;
    const solid = window.__filmSolid(L, HP), hit = solid.filter(([a, z]) => a < HP - 1 && z > HP + 1);
    if (!hit.length) return;
    const g = Math.min(...hit.map(([a]) => a));
    const above = solid.filter(([, z]) => z <= g).reduce((m, [, z]) => Math.max(m, z), 0);
    L.dataset.filmClip = String(Math.ceil(above + 6));
    L.style.clipPath = `inset(0 0 calc(100% - ${L.dataset.filmClip}px) 0)`;
  }, HP);
};
/** A press that answers the question and moves the form on: the finger lands, then the next screen slides in. The press
 * itself happens under the held picture, so the next screen is seen once, as it slides in. */
const choose = async (el, next = top, wait = 300) => {
  if (typeof el === 'string') el = btn(el);
  await ring(el);
  await hold(wait);
  await swipe(async () => { await el.evaluate((e) => e.click()); await hold(500); await next(); });
};
/** Types the way a person does, a key every few frames, into the box on screen or the one given. */
const type = async (text, every = 4, into = box()) => {
  await into.evaluate((e) => e.focus());
  for (const ch of text) { await p.keyboard.type(ch); for (let i = 0; i < every; i++) await step(); }
  await into.dispatchEvent('change');
};
const glow = (cls) => p.evaluate((c) => { document.getElementById('film-glow').className = c; }, cls);

// 1. The open: the title over the first question, which shrinks into the band. The question shows whole, at phone size.
await top();
const first = await where(); saw(first);
const asked = seen[0]?.[1];
if (!asked || !WORDS[asked]) throw new Error(`The first screen shows no count of the questions ("${first}").`);
const OPEN = `A new firm needs a <b>₹12 lakh</b> loan.`;
await p.evaluate(([H]) => { document.getElementById('film-band').style.height = `${H}px`; document.getElementById('film-band').style.backgroundColor = 'oklch(0.255 0.06 268 / .92)'; }, [H]);
await p.evaluate((o) => { const t = document.getElementById('film-title'); t.innerHTML = `<div class="big">${o}</div><div class="big">Can its profit repay it?</div>`; t.style.opacity = '1'; }, OPEN);
words.push({ at: 0, text: `${plain(OPEN)} Can its profit repay it?` });
await hold(3200);
await title(`<div class="big">${OPEN}</div>`, false);
await hold(500);
await say(`It answers ${WORDS[asked]} plain questions.`);
await hold(700);
await choose(CASE.who);
await hold(900);
await choose(CASE.start);
await hold(300);
await readOut();

// 2. Its profit, typed key by key; the figure lands in the line once the box holds it and the page reads it back.
await say('First, its profit in a year: <b class="later">₹4.5 lakh</b>.');
await hold(400);
await type(CASE.profit);
await must(MUST.profit, 'The profit as typed');
await land(boxHolds(CASE.profit, MUST.profit[0]));
await readOut();

// 3. Growth, other interest, depreciation and running loans: four screens as a quick flick, each answer pressed on film.
await choose('Next');
await say('Sales stay flat. No other interest, no depreciation, no running loans.');
await hold(300);
await type(CASE.growth, 3);
await hold(250);
await choose('Next');
await hold(450);
await choose('None');
await hold(450);
await choose('None');
await hold(450);
await choose('None running');
await readOut();

// 4. The loan asked for, typed the same way.
await say('It asks for <b class="later">₹12 lakh</b>.');
await hold(400);
await type(CASE.amount);
await must(MUST.amount, 'The loan as typed');
await land(boxHolds(CASE.amount, MUST.amount[0]));
await readOut();

// 5. The rate and the years, each its own screen; each figure lands once typed.
await choose('Next');
await say('At <b class="later">12%</b> a year, over <b class="later">5 years</b>.');
await hold(400);
await type(CASE.rate, 5);
await land(boxHolds(CASE.rate));
await hold(600);
await choose('Next');
await hold(300);
await type(CASE.years, 5);
await land(boxHolds(CASE.years));
await readOut();

// 6. When it is drawn and how repaid: the month the page offers, and EMI pressed.
await choose('Next');
const [month, year] = await Promise.all([0, 1].map((n) => p.locator('main select:visible').nth(n).evaluate((e) => e.selectedOptions[0]?.textContent?.trim())));
if (month !== CASE.month || year !== CASE.year) throw new Error(`The last screen offers ${month} ${year}, not ${CASE.month} ${CASE.year}: the film's line would be wrong.`);
await say('Drawn in October <b>2026</b>, repaid in monthly EMIs.');
await hold(700);
await press(btn('EMI'));
await hold(500);
const see = btn('See your answer');
await fly(see, 1, 700, { dy: -HP / 5 });
await hold(800);
await readOut();
await say('Then it does the sums a bank does.');
await hold(900);
await glow('work');
// 7. The answer slides in as the next screen, the camera pulled back on the whole top of the page, then comes in on
// the verdict. It is set under the held picture, so the page never shows where the question's camera pointed.
const carry = p.getByText('can support', { exact: false }).first();
const card = carry.locator('xpath=ancestor::*[.//*[contains(., "you asked for")]][1]');
// The page's top shows above the verdict as it opens (the film merged in #276, 34.5 s): the camera rests with the top at
// the frame's top, standing back from 0.72 as far as 0.6 until the frame's foot also falls in a gap.
await choose(see, async () => {
  await carry.waitFor();
  const { cx } = await spot(card);
  let s0 = 0.72;
  for (let s = 0.72; s >= 0.6 - 1e-9; s -= 0.02) { const b = await snap(card, { cx, cy: HP / 2 / s, s }); if (!b.miss && Math.abs(b.cy - HP / 2 / s) < 1) { s0 = s; break; } }
  const { cy } = await spot(card, { fy: 0 });
  await fly(card, s0, 0, { fy: 0, dy: HP / 2 / s0 - cy });
});
const missed = Array.from({ length: asked }, (_, k) => k + 1).filter((n) => !seen.some(([at, of]) => at === n && of === asked));
if (missed.length) throw new Error(`The film skips question${missed.length > 1 ? 's' : ''} ${missed.join(', ')} of ${asked}: the counter must run 1 to ${asked} on film.`);
await hold(200);
await fly(card, 1, 1500, { fy: 0.5, dy: 30 });
await hold(900);
await glow('still');
await must(MUST.typed, 'Case S as typed');
await readOut();
await say(`It can support <b>${F.carries}</b>. Not enough.`);
await readOut();
const lowest = p.locator('main').getByText('Lowest year', { exact: true }).first();
await fly(lowest, 1, 1300, { fx: 0, dy: 20 });
await say('In its weakest year, cash only just covers what is due.');
await readOut();

// 8. One way that works, and the press.
const use = p.getByTestId('use-longer');
const way = p.locator('main').getByText('Repay over longer', { exact: true }).first();
await fly(way, 1, 1400, { dy: HP / 2 - 40 });
await say(`A way that works: repay over <b>${F.longer}</b>.`);
await hold(1200);
await readOut();
await glow('work');
await press(use); // the press re-lays the page: the camera leaves at once, never resting on it mid-change

// 9. The camera flies back up to the verdict, pulling back on the way so the eye keeps its place.
await fly(card, 1, 1600, { fy: 0.5, dy: 30, dip: 0.28 });
await hold(1700);
await glow('still');
await must(MUST.fixed, `Case S over ${F.longer}`);
await say(`Now it can support <b>${F.longerCarries}</b>. Enough.`);
await hold(1200);
const poster = last;
await readOut();

// 10. The years: a long move down the page, pulled back mid-way, onto the year chart drawing itself.
const years = p.getByRole('heading', { name: 'Year by year' });
await fly(years, 1, 2200, { fy: 0, dy: HP / 2 - 30, dip: 0.4 });
await hold(1200);
await say('Every year now has the cushion a bank looks for.');
await fly(p.locator('main').getByText('2033-34', { exact: true }).first(), 1, 3000, { dy: -40 });
await hold(3100);
await must(MUST.years, 'The year chart after the change');
await readOut();
await glow('');

// 11. The paper (F-1 point 3): the report's names typed on film, the PDF made by the page itself, its first page held.
const get = btn('Get the report');
await fly(get, 1, 1800, { dip: 0.3 });
await hold(500);
await say('Then the paper to hand the bank.');
const paper = p.locator('#paper');
const nameBox = paper.getByLabel('Borrower’s name'), lenderBox = paper.getByLabel('Lender', { exact: true });
await press(get); // the press opens the form below and re-lays the page: the camera leaves for it at once
await nameBox.waitFor();
await fly(nameBox, 1, 900, { dy: 70 });
await hold(1000);
await type(PAPER.name, 2, nameBox);
await hold(300);
await type(PAPER.lender, 2, lenderBox);
// The box keeps its words on leaving it, and the form below re-lays: that happens here, under a still camera on the
// boxes, not under the press on the PDF button, so the camera flies to where the button is after it.
await lenderBox.evaluate((e) => e.blur());
await hold(400);
const pdfButton = p.getByTestId('download-pdf');
await fly(pdfButton, 1, 800, { dy: -40 });
await hold(500);
await readOut();
const download = p.waitForEvent('download', { timeout: 120000 });
await press(pdfButton);
// The page makes the PDF in its own time; the film waits on the frame it shows, off the record.
rolling = false;
let file = null;
download.then((d) => { file = d; });
for (let i = 0; !file && i < 1800; i++) await step();
rolling = true;
if (!file) throw new Error('The page made no PDF.');
const PDF = `${OUT}/paper.pdf`;
await file.saveAs(PDF);
const pageOne = execFileSync('pdftotext', ['-f', '1', '-l', '1', '-layout', PDF, '-']).toString();
const allPages = execFileSync('pdftotext', ['-layout', PDF, '-']).toString();
const off = MUST.paper.filter((x) => !pageOne.includes(x));
if (off.length) throw new Error(`The paper's first page does not show ${off.join(', ')}.`);
if (/Provisional/.test(pageOne)) throw new Error('The paper filmed is provisional: give it every fact it asks for.');
if (!allPages.includes(F.longerLargest)) throw new Error(`The paper does not give the largest loan, ₹${F.longerLargest}.`);
if (/architect/i.test(allPages)) throw new Error('Rule 21: the paper says "architect".');
// Where the benchmarks sit on the page, from the PDF's own words, so the camera goes to them.
const bbox = execFileSync('pdftotext', ['-f', '1', '-l', '1', '-bbox', PDF, '-']).toString();
const pageSize = /<page width="([\d.]+)" height="([\d.]+)"/.exec(bbox).slice(1).map(Number);
const wordsAt = [...bbox.matchAll(/<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]*)<\/word>/g)].map((m) => ({ x0: +m[1], y0: +m[2], x1: +m[3], y1: +m[4], w: m[5] }));
const head = wordsAt.find((w) => w.w === 'benchmarks'), meets = wordsAt.filter((w) => w.w === 'Meets');
if (!head || !meets.length) throw new Error('The paper\'s first page has no benchmarks to show.');
const zone = { x0: 36, x1: pageSize[0] - 36, y0: head.y0 - 8, y1: Math.max(...meets.map((m) => m.y1)) + 10 };
execFileSync('pdftoppm', ['-f', '1', '-l', '1', '-r', '220', '-png', '-singlefile', PDF, `${OUT}/paper-1`]);
const sheetH = HP - 24, sheetW = sheetH * (pageSize[0] / pageSize[1]);
const sheet = { left: (W - sheetW) / 2, top: 12, w: sheetW, h: sheetH };
const k = (W - 24) / ((zone.x1 - zone.x0) * (sheetW / pageSize[0]));
const zx = ((zone.x0 + zone.x1) / 2) * (sheetW / pageSize[0]), zy = ((zone.y0 + zone.y1) / 2) * (sheetH / pageSize[1]);
const to = { x: W / 2 - sheet.left - k * zx, y: HP / 2 - sheet.top - k * zy };
{ // Point 14 on the paper: the close-up's top and bottom edges fall between lines of the page, the benchmarks whole in it.
  const ppx = sheetH / pageSize[1], win = HP / (k * ppx), top0 = (zone.y0 + zone.y1) / 2 - win / 2;
  const rows = wordsAt.map((w) => [w.y0, w.y1]);
  const free = (v) => !rows.some(([a, z]) => v > a - 2 && v < z + 2);
  // Never above the paper's top: the form behind it would show over the close-up, its last box cut in half.
  const ok = (t) => t >= 0 && t + win <= pageSize[1] && t <= zone.y0 && t + win >= zone.y1 && free(t) && free(t + win);
  const best = [top0, 0, ...rows.flatMap(([a, z]) => [a - 3, z + 3, a - 3 - win, z + 3 - win])].filter(ok).sort((m, n) => Math.abs(m - top0) - Math.abs(n - top0))[0];
  if (best === undefined) throw new Error('Point 14: no close-up of the paper\'s benchmarks has its edges between lines.');
  to.y = -sheet.top - k * ppx * best;
}
await p.evaluate(([src, s, HP]) => new Promise((res) => {
  const d = Object.assign(document.createElement('div'), { id: 'film-paper', innerHTML: '<div class="shade"></div><div class="sheet"><img alt=""></div>' });
  const sh = d.querySelector('.sheet');
  Object.assign(sh.style, { left: `${s.left}px`, top: `${s.top}px`, width: `${s.w}px`, height: `${s.h}px` });
  d.querySelector('img').onload = res;
  d.querySelector('img').src = src;
  document.documentElement.append(d);
  d.querySelector('.shade').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, fill: 'both' });
  sh.animate([{ transform: `translateY(${HP}px) rotate(3deg)` }, { transform: 'none' }], { duration: 900, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both' });
}), [`data:image/png;base64,${readFileSync(`${OUT}/paper-1.png`).toString('base64')}`, sheet, HP]);
await say(`The statement as a PDF, for ${PAPER.name}.`);
await hold(2200);
await p.evaluate(([to, k]) => {
  document.querySelector('#film-paper .sheet').animate([{ transform: 'none' }, { transform: `translate(${to.x}px,${to.y}px) scale(${k})` }], { duration: 1500, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' });
}, [to, k]);
await hold(800);
await readOut();
await say(`Lowest year <b>${F.longerLowest}</b>, average <b>${F.longerAverage}</b>: both pass.`);
const paperStill = last;
await readOut();
await hold(400);

// 12. The close (F-1 point 2): the band grows into the closing title, the name, what it does, the six tools, the address.
const ready = LAUNCH.filter((t) => !t.soon).map((t) => t.name), soon = LAUNCH.filter((t) => t.soon).map((t) => t.name);
const list = (xs) => xs.map((x) => `<li>${x}</li>`).join('');
await title(`<div class="name">${SITE_NAME}</div><div class="big">Loan reports, worked out.</div><ul class="tools">${list(ready)}</ul>${soon.length ? `<ul class="tools soon"><li class="tag">Soon</li>${list(soon)}</ul>` : ''}<div class="url">${HOST}</div>`, true,
  { text: `${SITE_NAME}. Loan reports, worked out.`, sub: `${ready.join(' · ')}${soon.length ? `; soon, ${soon.join(' · ')}` : ''}. ${HOST}` }, 1);
await hold(5200);

ff.stdin.end(); await encoded;
writeFileSync(`${OUT}/poster.png`, poster);
writeFileSync(`${OUT}/paper-still.png`, paperStill);
execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', `${OUT}/poster.png`, '-q:v', '3', `${OUT}/poster.jpg`]);
await browser.close(); server.close();
if (errors.length) throw new Error(`the page threw while filming: ${errors[0]}`);
// Every line is on film, not only set: the band of the film as encoded shows white words through each line's reading
// time (FILM1f: a run set every line, yet the band showed empty from 18 to 34 s). Five frames a second, at half size.
{
  const bh = Math.round((BAND - 12) * 1080 / W / 2), raw = execFileSync('ffmpeg', ['-v', 'error', '-i', `${OUT}/film1-clip.mp4`, '-vf', `fps=5,scale=540:-2,crop=540:${bh}:0:ih-${bh},format=gray`, '-f', 'rawvideo', '-'], { maxBuffer: 1 << 28 });
  const size = 540 * bh, n = Math.floor(raw.length / size);
  const lit = (t) => { const f = Math.min(n - 1, Math.floor(t * 5)); let c = 0; for (let i = f * size; i < (f + 1) * size; i++) if (raw[i] > 200) c++; return c; };
  const blank = [];
  words.forEach((w, i) => {
    if (!w.at || w.sub || !words[i + 1]) return;
    const end = Math.min(w.at + readFor(w.text) / 1000, words[i + 1].at);
    for (let t = w.at + 0.6; t < end - 0.3; t += 0.2) if (lit(t) < 300) { blank.push(`"${w.text}" at ${t.toFixed(1)} s`); break; }
  });
  if (blank.length) throw new Error(`The band shows no words for ${blank.join('; ')}: a line set is not on film.`);
}
if (process.argv.includes('--site')) {
  // The home's copies: mostly still frames of text, so a long gap between key frames and a quality that keeps the
  // smallest words sharp at phone size. The AV1 copy is the smaller; the H.264 one plays where AV1 does not.
  const SITE = new URL('../site/public/film/', import.meta.url).pathname;
  mkdirSync(SITE, { recursive: true });
  const src = `${OUT}/film1-clip.mp4`;
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', src, '-c:v', 'libsvtav1', '-crf', '40', '-preset', '6', '-g', '300', '-pix_fmt', 'yuv420p', '-an', `${SITE}dscr.webm`]);
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', src, '-c:v', 'libx264', '-crf', '27', '-preset', 'slow', '-tune', 'stillimage', '-g', '300', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', `${SITE}dscr.mp4`]);
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', `${OUT}/poster.png`, '-q:v', '4', `${SITE}dscr.jpg`]);
  const film = { seconds: +(frames / FPS).toFixed(1), width: 1080, height: 1350, lines: words };
  writeFileSync(new URL('../site/src/home/film.json', import.meta.url), JSON.stringify(film, null, 2) + '\n');
  const kb = (f) => Math.round(statSync(`${SITE}${f}`).size / 1024);
  console.log(`The home's copies: dscr.webm ${kb('dscr.webm')} kB, dscr.mp4 ${kb('dscr.mp4')} kB, dscr.jpg ${kb('dscr.jpg')} kB; ${words.length} lines in site/src/home/film.json.`);
}
if (cuts.length) { console.log(`Point 14: ${cuts.length} frames show part of something`); for (const c of cuts) console.log(`  ${c}`); }
for (const w of words) console.log(`${String(w.at).padStart(5)}  ${w.text}${w.sub ? ` | ${w.sub}` : ''}`);
console.log(`FILM1 clip: ${(frames / FPS).toFixed(2)} s, ${frames} frames at ${OUT}/film1-clip.mp4; questions seen ${seen.map(([a]) => a).join(',')} of ${asked}; every figure on screen and on the paper agrees with the map.`);
