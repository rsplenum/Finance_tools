/**
 * The film rig: FILM1c's way of filming a page of the site, shared by every tool's film (FILM1f, FILM6, FILM5; D-UX-394:
 * FILM1c, the DSCR film on the home, is the base for every film). One Playwright run, the page at phone width (400 CSS
 * px), time stepped frame by frame (30 fps, 1080 × 1350), a camera over the real page, one plain line at a time in the
 * band under it, a figure in gold only once the box holds it, the PDF the page makes held on film, the closing title.
 *
 * The run stops when: a line is cut short of its reading time; a figure sits outside <b>; a line or the paper says
 * "architect" (rule 21); a frame at rest shows part of a line of words or a box (F-1 point 14; FILM_CUTS=list lists them
 * instead); the page throws. Each film's own script says what it types, what it says and which figures it checks.
 *
 *   const f = await openFilm({ out, clip: 'film6-clip', path: '/repayment-schedule/', time: '2026-10-15T10:00:00+05:30' });
 *   ... f.say(), f.fly(), f.press(), f.type(), f.paper(), f.close() ...
 *   await f.finish({ site: 'schedule', lines: 'site/src/films/schedule.json' });
 */
import { launch } from './browser.mjs';
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, statSync, readFileSync } from 'node:fs';
import { serveDist } from './serve-dist.mjs';

const W = 400, H = 500, BAND = 104, HP = H - BAND; // CSS px: the page shows above the narration band
const DPR = 1080 / W, FPS = 30, DT = 1000 / FPS;
const INK = 'oklch(0.255 0.06 268)', GOLD = 'oklch(0.84 0.14 78)';
export { W, H, BAND, HP, FPS };
/** The close names the site and the launch tools as the site lists them (D-BIZ-31, D-BIZ-32; F-1 point 2). */
const SITE_TS = readFileSync(new URL('../site/src/site.ts', import.meta.url), 'utf8');
export const SITE_NAME = /SITE_NAME = '([^']+)'/.exec(SITE_TS)[1];
export const HOST = new URL(/site: '([^']+)'/.exec(readFileSync(new URL('../site/astro.config.mjs', import.meta.url), 'utf8'))[1]).host;
export const LAUNCH = [...SITE_TS.matchAll(/\{ name: '([^']+)'(?:, short: '([^']+)')?, status: '(Ready|Soon|Later)'/g)]
  .filter((m) => m[3] !== 'Later').map((m) => ({ name: m[2] ?? m[1], soon: m[3] === 'Soon' }));
if (LAUNCH.length < 2) throw new Error('site/src/site.ts: the film could not read the launch tools.');

/** Opens the page at `path` with the clock at `time`, runs `preroll` off film (its own scrolls allowed), then starts
 * filming to <out>/<clip>.mp4. Gives back the film's verbs. */
export async function openFilm({ out: OUT, clip, path, time, preroll }) {
  mkdirSync(OUT, { recursive: true });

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
        const line = (s) => parseFloat(cs[`border${s}Width`]) > 0 && !/, 0\)$/.test(cs[`border${s}Color`]);
        const fill = (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && !/, 0\)$/.test(cs.backgroundColor)) || cs.backgroundImage !== 'none' || cs.boxShadow !== 'none' || line('Left') || line('Right');
        if (!shown(x)) continue;
        // A row of a divided list (only a hairline above or below, no fill) is a rule line, not a box: solid only there.
        if (fill) solid.push([y(r.top), y(r.bottom)]);
        else { if (line('Top')) solid.push([y(r.top) - 1, y(r.top) + 2]); if (line('Bottom')) solid.push([y(r.bottom) - 2, y(r.bottom) + 1]); }
      }
      return solid;
    };
  });
  await p.clock.install({ time: new Date(time) });
  await p.goto(`${BASE}${path}`, { waitUntil: 'networkidle' });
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
  if (preroll) await preroll({ p, btn });
  await p.evaluate(() => { window.__film.keep.to(0, 0); window.__film.still = true; });
  await p.clock.pauseAt(await p.evaluate(() => Date.now() + 200));

  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'png', '-framerate', String(FPS), '-i', '-',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-movflags', '+faststart', `${OUT}/${clip}.mp4`], { stdio: ['pipe', 'ignore', 'inherit'] });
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
    if (frames % 6 === 0) await wordCheck();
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
        // A box with a fill, a shadow or a side border; a divided list's row (a hairline above or below only) is no box.
        const paint = (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && !/^rgba\(.*, 0\)$/.test(cs.backgroundColor)) || cs.backgroundImage !== 'none' || cs.boxShadow !== 'none' || ['Left', 'Right'].some((s) => parseFloat(cs[`border${s}Width`]) > 0 && !/, 0\)$/.test(cs[`border${s}Color`]));
        if (paint && shown(e)) out.push(`box <${e.tagName.toLowerCase()}> "${(e.innerText || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 40)}" at ${Math.round(r.top)} to ${Math.round(r.bottom)}`);
      }
      return out;
    }, [W, HP, BAND]);
    if (!found?.length) return;
    const at = `${(frames / FPS).toFixed(2)} s`;
    if (process.env.FILM_CUTS === 'list') { cuts.push(`${at}: ${found.join('; ')}`); return; }
    throw new Error(`Point 14: at ${at} the frame shows part of ${found.join('; ')}.`);
  };
  /* Rule 21 on screen: no word of the page that shows in the frame says "architect" (the site may, in a hint or a
   * signature line a film never shows). Checked every sixth frame; the run stops at the first. */
  const wordCheck = async () => {
    const hit = await p.evaluate(([W, HP]) => {
      const shown = (e) => { for (let x = e; x && x !== document.documentElement; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.visibility === 'hidden' || +cs.opacity < 0.05 || cs.display === 'none') return false; } return true; };
      const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let t = walk.nextNode(); t; t = walk.nextNode()) {
        if (!/architect/i.test(t.textContent) || !shown(t.parentElement)) continue;
        const rg = document.createRange(); rg.selectNodeContents(t);
        if ([...rg.getClientRects()].some((r) => r.width > 0 && r.bottom > 0 && r.top < HP && r.right > 0 && r.left < W)) return `${t.textContent.trim().slice(0, 60)}" (its line at ${Math.round(rg.getClientRects()[0].top)} px of ${HP}`;
      }
      return null;
    }, [W, HP]);
    if (!hit) return;
    await p.screenshot({ path: `${OUT}/rule21.png` });
    throw new Error(`Rule 21: at ${(frames / FPS).toFixed(2)} s the frame shows "${hit}); the frame is at ${OUT}/rule21.png.`);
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
    const b0 = o.snap === false ? { ...(await spot(el, o)), s } : await snap(el, { ...(await spot(el, o)), s });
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
      await p.evaluate(() => document.getElementById('film-say').animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-10px)' }], { duration: 230, easing: 'ease-in', fill: 'forwards' }));
      await hold(240);
    }
    await p.evaluate((h) => {
      const s = document.getElementById('film-say');
      s.getAnimations().forEach((a) => a.cancel());
      s.innerHTML = `<span>${h}</span>`;
      s.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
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
    await into.evaluate((e) => e.focus({ preventScroll: true }));
    for (const ch of text) { await p.keyboard.type(ch); for (let i = 0; i < every; i++) await step(); }
    await into.dispatchEvent('change');
  };
  const glow = (cls) => p.evaluate((c) => { document.getElementById('film-glow').className = c; }, cls);


  /** The paper (F-1 point 3): the press on the page's own PDF button, the PDF it makes read with pdftotext (the run stops
   * unless its first page shows each of `must`, the whole of it each of `all`, and none says "Provisional" or
   * "architect": every page, or only the first with `shown: 'first'`), its first page risen over the page, then a
   * close-up on the zone `zone` picks from the page's words. `upto` cuts the page on film where it picks, and the checks
   * read only the part shown.
   * `lines` are the two lines said: over the whole page, then over the close-up. */
  const paper = async (button, { must = [], all = [], zone, lines, shown = 'all', upto }) => {
    const download = p.waitForEvent('download', { timeout: 120000 });
    await press(button);
    // The page makes the PDF in its own time; the film waits on the frame it shows, off the record.
    rolling = false;
    let file = null;
    download.then((d) => { file = d; });
    for (let i = 0; !file && i < 1800; i++) await step();
    rolling = true;
    if (!file) throw new Error('The page made no PDF.');
    const PDF = `${OUT}/paper.pdf`;
    await file.saveAs(PDF);
    // The first page's words and where each sits, so the camera goes to the zone and `upto` can pick where the page is cut.
    const bbox = execFileSync('pdftotext', ['-f', '1', '-l', '1', '-bbox', PDF, '-']).toString();
    const pageSize = /<page width="([\d.]+)" height="([\d.]+)"/.exec(bbox).slice(1).map(Number);
    const wordsAt = [...bbox.matchAll(/<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]*)<\/word>/g)].map((m) => ({ x0: +m[1], y0: +m[2], x1: +m[3], y1: +m[4], w: m[5] }));
    // `upto` cuts the first page on film at a height it picks from the page's words (points from the top): the film
    // shows the page down to there, cropped from the real thing, and its checks read only what the film shows.
    const cutAt = upto ? Math.round(upto(wordsAt)) : pageSize[1];
    if (!(cutAt > 0 && cutAt <= pageSize[1])) throw new Error('The paper\'s cut is off its first page.');
    const crop = upto ? ['-x', '0', '-y', '0', '-W', String(Math.ceil(pageSize[0])), '-H', String(cutAt)] : [];
    const pageOne = execFileSync('pdftotext', ['-f', '1', '-l', '1', ...crop, '-layout', PDF, '-']).toString();
    const allPages = execFileSync('pdftotext', ['-layout', PDF, '-']).toString();
    const off = must.filter((x) => !pageOne.includes(x)), gone = all.filter((x) => !allPages.includes(x));
    if (off.length) throw new Error(`The paper's first page does not show ${off.join(', ')}.`);
    if (gone.length) throw new Error(`The paper does not show ${gone.join(', ')}.`);
    if (/Provisional/.test(pageOne)) throw new Error('The paper filmed is provisional: give it every fact it asks for.');
    // Rule 21 holds over every page, or with `shown: 'first'` over the page the film shows, the only one it shows.
    if (/architect/i.test(shown === 'first' ? pageOne : allPages)) throw new Error('Rule 21: the paper says "architect".');
    const z = zone(wordsAt.filter((w) => w.y1 <= cutAt));
    if (!z) throw new Error('The paper\'s first page has no zone to show.');
    const area = { x0: 36, x1: pageSize[0] - 36, ...z }; // a zone may give its own width (x0, x1) for a closer close-up
    const R = 220, px = (pt) => String(Math.round((pt * R) / 72));
    execFileSync('pdftoppm', ['-f', '1', '-l', '1', '-r', String(R), ...(upto ? ['-x', '0', '-y', '0', '-W', px(pageSize[0]), '-H', px(cutAt)] : []), '-png', '-singlefile', PDF, `${OUT}/paper-1`]);
    const aspect = pageSize[0] / cutAt, sheetH = Math.min(HP - 24, (W - 24) / aspect), sheetW = sheetH * aspect;
    const sheet = { left: (W - sheetW) / 2, top: 12, w: sheetW, h: sheetH };
    const k = (W - 24) / ((area.x1 - area.x0) * (sheetW / pageSize[0]));
    const zx = ((area.x0 + area.x1) / 2) * (sheetW / pageSize[0]), zy = ((area.y0 + area.y1) / 2) * (sheetH / cutAt);
    const to = { x: W / 2 - sheet.left - k * zx, y: HP / 2 - sheet.top - k * zy };
    { // Point 14 on the paper: the close-up's top and bottom edges fall between lines of the page, the zone whole in it.
      const ppx = sheetH / cutAt, win = HP / (k * ppx), top0 = (area.y0 + area.y1) / 2 - win / 2;
      const rows = wordsAt.filter((w) => w.y1 <= cutAt).map((w) => [w.y0, w.y1]);
      const free = (v) => !rows.some(([a, z]) => v > a - 2 && v < z + 2);
      const ok = (t) => t <= area.y0 && t + win >= area.y1 && free(t) && free(t + win);
      const best = [top0, ...rows.flatMap(([a, z]) => [a - 3, z + 3, a - 3 - win, z + 3 - win])].filter(ok).sort((m, n) => Math.abs(m - top0) - Math.abs(n - top0))[0];
      if (best === undefined) throw new Error('Point 14: no close-up of the paper has its edges between lines.');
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
    await say(lines[0]);
    await hold(2200);
    await p.evaluate(([to, k, HP]) => {
      document.querySelector('#film-paper .sheet').animate([{ transform: 'none' }, { transform: `translate(${to.x}px,${to.y}px) scale(${k})` }], { duration: 1500, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' });
      // Then a slow push while the close-up is read, about the frame's middle: the hold still moves (film-craft 4).
      const d = document.getElementById('film-paper');
      d.style.transformOrigin = `50% ${HP / 2}px`;
      d.animate([{ scale: '1' }, { scale: '1.035' }], { duration: 5200, delay: 1400, easing: 'cubic-bezier(.3,0,.5,1)', fill: 'forwards' });
    }, [to, k, HP]);
    await hold(800);
    await readOut();
    await say(lines[1]);
    stills.paper = last;
    await readOut();
    await hold(400);
    return { pageOne, allPages };
  };

  /** The close (F-1 point 2): the band grows into the closing title, the name, what it does, the tools, the address. */
  const close = async () => {
    const ready = LAUNCH.filter((t) => !t.soon).map((t) => t.name), soon = LAUNCH.filter((t) => t.soon).map((t) => t.name);
    const list = (xs) => xs.map((x) => `<li>${x}</li>`).join('');
    await title(`<div class="name">${SITE_NAME}</div><div class="big">Loan reports, worked out.</div><ul class="tools">${list(ready)}</ul>${soon.length ? `<ul class="tools soon"><li class="tag">Soon</li>${list(soon)}</ul>` : ''}<div class="url">${HOST}</div>`, true,
      { text: `${SITE_NAME}. Loan reports, worked out.`, sub: `${ready.join(' · ')}${soon.length ? `; soon, ${soon.join(' · ')}` : ''}. ${HOST}` }, 1);
    await hold(5200);
  };

  /** The open: a full title over the page, held, then shrunk into the band. `big` are its lines (html). */
  // The title never stands still while it is read: it drifts up a few px (its own `translate`, apart from the transform
  // its close animates), and with `later` its second line rises in after the first, read first, frame 1 sharp.
  const open = async (big, holdMs = 3200, { later = 0 } = {}) => {
    await p.evaluate(([H]) => { document.getElementById('film-band').style.height = `${H}px`; document.getElementById('film-band').style.backgroundColor = 'oklch(0.255 0.06 268 / .92)'; }, [H]);
    await p.evaluate(([b, ms, later]) => {
      const t = document.getElementById('film-title'); t.innerHTML = b.map((x) => `<div class="big">${x}</div>`).join(''); t.style.opacity = '1';
      t.animate([{ translate: '0 6px' }, { translate: '0 -6px' }], { duration: ms + 900, easing: 'cubic-bezier(.3,0,.5,1)', fill: 'forwards' });
      if (later) [...t.children].slice(1).forEach((c) => c.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: later, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both' }));
    }, [big, holdMs, later]);
    words.push({ at: 0, text: big.map(plain).join(' ') });
    await hold(holdMs);
    await title(`<div class="big">${big[0]}</div>`, false);
    await hold(500);
  };

  /** Ends the film: the clip, its poster (stills.poster, else the last frame) and, with --site, the home's copies:
   * site/public/film/<site>.webm (AV1) and .mp4 (H.264), the still <site>.jpg when `still` is set, and `lines`, the
   * film's lines with their times, which a film card lists as text. */
  const finish = async ({ site, lines, still = false }) => {
    ff.stdin.end(); await encoded;
    writeFileSync(`${OUT}/poster.png`, stills.poster ?? last);
    if (stills.paper) writeFileSync(`${OUT}/paper-still.png`, stills.paper);
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', `${OUT}/poster.png`, '-q:v', '3', `${OUT}/poster.jpg`]);
    await browser.close(); server.close();
    if (errors.length) throw new Error(`the page threw while filming: ${errors[0]}`);
    if (process.argv.includes('--site')) {
      // The home's copies: mostly still frames of text, so a long gap between key frames and a quality that keeps the
      // smallest words sharp at phone size. The AV1 copy is the smaller; the H.264 one plays where AV1 does not.
      const SITE = new URL('../site/public/film/', import.meta.url).pathname;
      mkdirSync(SITE, { recursive: true });
      const src = `${OUT}/${clip}.mp4`;
      execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', src, '-c:v', 'libsvtav1', '-crf', '40', '-preset', '6', '-g', '300', '-pix_fmt', 'yuv420p', '-an', `${SITE}${site}.webm`]);
      execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', src, '-c:v', 'libx264', '-crf', '27', '-preset', 'slow', '-tune', 'stillimage', '-g', '300', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', `${SITE}${site}.mp4`]);
      if (still) execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', `${OUT}/poster.png`, '-q:v', '4', `${SITE}${site}.jpg`]);
      const film = { seconds: +(frames / FPS).toFixed(1), width: 1080, height: 1350, lines: words };
      writeFileSync(new URL(`../${lines}`, import.meta.url), JSON.stringify(film, null, 2) + '\n');
      const kb = (f) => Math.round(statSync(`${SITE}${f}`).size / 1024);
      console.log(`The site's copies: ${site}.webm ${kb(`${site}.webm`)} kB, ${site}.mp4 ${kb(`${site}.mp4`)} kB${still ? `, ${site}.jpg ${kb(`${site}.jpg`)} kB` : ''}; ${words.length} lines in ${lines}.`);
    }
    if (cuts.length) { console.log(`Point 14: ${cuts.length} frames show part of something`); for (const c of cuts) console.log(`  ${c}`); }
    for (const w of words) console.log(`${String(w.at).padStart(5)}  ${w.text}${w.sub ? ` | ${w.sub}` : ''}`);
    return { seconds: frames / FPS, frames };
  };

  const stills = {};
  return {
    p, btn, box, must, step, hold, fly, reach, ring, press, type, glow, say, land, boxHolds, readOut, title, where, saw, seen,
    swipe, top, choose, screen, paper, close, open, finish, stills,
    get last() { return last; }, get frames() { return frames; }, get cam() { return cam; },
  };

}
