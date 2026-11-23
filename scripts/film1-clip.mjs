/**
 * FILM1's clip, the third cut (D-UX-388, docs/rows/FILM1.md). Rahul on the second: the camera "crops the frame and cuts
 * important context", and with no narration "the user will be left guessing what is happening … the transitions of the
 * antigravity video are much better than ours." So:
 *   - The page is filmed at phone width (400 CSS px), whole across: nothing cut at the sides, words at phone size.
 *   - A narration band under the page says in plain words what is happening, one line at a time, each held to be read
 *     (characters ÷ 15 s, plus a second; the run stops if a line is cut short). It opens as a full title over the page
 *     and shrinks into the band, and grows back into the closing title: the film's frame never cuts.
 *   - No dissolves. A skipped question screen slides off the way a phone form moves; on the answer the camera pulls back
 *     to show the whole page, then flies to the part that acts.
 *
 * Filmed the studio's way (video-studio, lib/render.mjs): time is stepped, not run. Each frame the page's clock and every
 * Web Animation move 1/30 s, the camera is set, then one sharp frame is taken (1080 × 1350, 4:5). The camera is the only
 * thing that moves the view (the page's own scrolling is held still while filming). The run stops unless every figure on
 * screen agrees with the worked test (rules 12, 15) and no line says "architect" (rule 21).
 *
 *   npm run build && CHROMIUM_PATH=/opt/pw-browsers/chromium node scripts/film1-clip.mjs <out-dir> [--site]
 *
 * Out of git: <out-dir>/film1-clip.mp4 (1080 × 1350, 30 fps), <out-dir>/poster.jpg (the still for reduced motion).
 * With --site it also writes what the home's film card serves (Film.astro): site/public/film/dscr.webm (AV1) and
 * dscr.mp4 (H.264, for browsers without AV1), the still dscr.jpg, and site/src/home/film.json, the film's lines with
 * their times, which the card lists as text. These are in git: the home fetches nothing from another host.
 */
import { chromium } from 'playwright';
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, statSync } from 'node:fs';
import { serveDist } from './serve-dist.mjs';

const OUT = process.argv[2];
if (!OUT) throw new Error('Give the folder for the clip (out of git).');
mkdirSync(OUT, { recursive: true });

/** Case S (tests/dscr-plan.test.ts), as a new firm answers Simple's eleven questions (D-UX-384). */
const CASE = { who: 'Partnership firm or LLP', start: 'A new business', profit: '450000', growth: '0', amount: '1200000', rate: '12', years: '5', month: 'Oct', year: '2026' };
const MUST = {
  profit: ['₹4.5 lakh'],
  amount: ['₹12 lakh'],
  typed: ['₹9.56 lakh', '1.24', '1.00', '2030-31', '7 years 7 months'],
  fixed: ['₹12.52 lakh', '1.63', '1.30'],
  years: ['2033-34', '1.30'],
};
const W = 400, H = 500, BAND = 104, HP = H - BAND; // CSS px: the page shows above the narration band
const DPR = 1080 / W, FPS = 30, DT = 1000 / FPS;
const INK = 'oklch(0.255 0.06 268)', GOLD = 'oklch(0.84 0.14 78)';

const { BASE, server } = await serveDist();
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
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
#film-band b{color:${GOLD};font-weight:700;white-space:nowrap}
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
  last = await p.screenshot({ type: 'png' });
  if (!ff.stdin.write(last)) await new Promise((r) => ff.stdin.once('drain', r));
  frames++;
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
/** Moves the camera to the element in ms, at scale s; dip pulls it back mid-way, so a long move shows where it goes. */
const fly = async (el, s, ms, o = {}) => {
  const b = { ...(await spot(el, o)), s };
  if (!ms) { Object.assign(cam, b); cam.tw = null; return; }
  cam.tw = { a: { cx: cam.cx, cy: cam.cy, s: cam.s }, b, f0: frameNo, n: Math.max(1, Math.round(ms / DT)), dip: o.dip ?? 0 };
};

/* The narration. Each line stays until it can be read once at 15 characters a second, plus a second to take it in; a
 * line changed sooner stops the run. Figures in a line are the page's own, checked by `must` before the line shows. */
let said = null;
/** Every line of words the film shows, with the second it comes in: the card on the home lists them (--site). */
const words = [];
const plain = (html) => html.replace(/<[^>]+>/g, '');
const readFor = (html) => (plain(html).length / 15 + 1) * 1000;
const owed = () => (said ? Math.max(0, said.need - (frames - said.at) * DT) : 0);
const settle = () => { if (said && owed() > 1) throw new Error(`"${plain(said.html)}" was cut ${Math.round(owed())} ms short of its reading time.`); };
/** Rahul: the rupee sign and its amount stay together. A figure in a line sits in <b>, which never wraps. */
const whole = (html) => {
  const loose = html.replace(/<b>[^<]*<\/b>/g, '').match(/₹|\d/);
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
  said = { html, at: frames, need: readFor(html) };
  words.push({ at: +(frames / FPS).toFixed(1), text: plain(html) });
};
/** Holds until the line on screen has had its reading time. */
const readOut = async () => { await hold(owed()); };
/** The band as a full title over the page (open) or back to the band (close is the reverse), in ms. */
const title = async (big, small, open) => {
  if (/architect/i.test(big + small)) throw new Error('Rule 21: no line of the film says "architect".');
  whole(big);
  if (open) words.push({ at: +(frames / FPS).toFixed(1), text: plain(big), sub: small });
  await p.evaluate(([big, small, open, H, BAND]) => {
    const band = document.getElementById('film-band'), t = document.getElementById('film-title'), s = document.getElementById('film-say');
    t.innerHTML = `<div class="big">${big}</div>${small ? `<div class="small">${small}</div>` : ''}`;
    const full = { height: `${H}px`, backgroundColor: 'oklch(0.255 0.06 268 / .9)' }, low = { height: `${BAND}px`, backgroundColor: 'oklch(0.255 0.06 268 / 1)' };
    const o = { duration: 1000, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' };
    if (open) {
      band.animate([low, full], o);
      s.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' });
      t.animate([{ opacity: 0, transform: 'translateY(24px) scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: 450, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both' });
    } else {
      band.style.height = `${H}px`;
      band.animate([full, low], o);
      t.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-16px)' }], { duration: 400, easing: 'ease-in', fill: 'forwards' });
    }
  }, [big, small, open, H, BAND]);
};
/** Which question is on screen ("3 of 11"), or the page when no question shows. */
const where = () => p.evaluate(() => {
  const ov = [...document.querySelectorAll('section.fixed.inset-0')].find((x) => getComputedStyle(x).display !== 'none');
  return ov ? (ov.innerText.match(/\b\d+ of \d+\b/) ?? [ov.innerText.slice(0, 60)])[0] : 'the page';
});
/** A skipped run of screens, the way a phone form moves: the screen on film slides off left, the next slides in. The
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
  await p.evaluate(() => {
    const o = { duration: 560, easing: 'cubic-bezier(.65,0,.35,1)' };
    const i = document.getElementById('film-held');
    i.animate([{ transform: 'none' }, { transform: 'translateX(-104%)' }], { ...o, fill: 'forwards' }).onfinish = () => i.remove();
    const ov = [...document.querySelectorAll('section.fixed.inset-0')].find((x) => getComputedStyle(x).display !== 'none') ?? document.body;
    ov.animate([{ translate: '45% 0', opacity: 0.4 }, { translate: '0 0', opacity: 1 }], o);
  });
  await hold(600);
};
/** A press as a finger makes it: the ring shows where, the button takes the press. It must be on film, above the band. */
const press = async (el) => {
  const r = await el.boundingBox();
  const x = Math.min(W - 14, Math.max(14, r.x + Math.min(r.width / 2, 80))), y = r.y + r.height / 2;
  if (y < 6 || y > HP - 6) throw new Error('A press fell outside the film: move the camera to it first.');
  await p.evaluate(([x, y]) => {
    const d = document.getElementById('film-touch');
    d.style.left = `${x}px`; d.style.top = `${y}px`;
    d.animate([{ opacity: 0, transform: 'scale(.5)' }, { opacity: 1, transform: 'scale(.8)', offset: 0.3 }, { opacity: 0, transform: 'scale(1.25)' }], { duration: 520, easing: 'ease-out' });
  }, [x, y]);
  await step(); await step();
  await p.mouse.move(x, y); await p.mouse.down(); await step(); await step(); await p.mouse.up();
};
/** A choice that answers the question and moves the form on: the finger lands, then the next screen slides in. The press
 * itself happens under the held picture, so the next screen is seen once, as it slides in. */
const choose = async (text, next = () => fly(screen(), 1, 0, { fy: 0, dy: HP / 2 })) => {
  const el = btn(text), r = await el.boundingBox();
  const x = Math.min(W - 14, Math.max(14, r.x + Math.min(r.width / 2, 80))), y = r.y + r.height / 2;
  if (y < 6 || y > HP - 6) throw new Error('A press fell outside the film: move the camera to it first.');
  await p.evaluate(([x, y]) => {
    const d = document.getElementById('film-touch');
    d.style.left = `${x}px`; d.style.top = `${y}px`;
    d.animate([{ opacity: 0, transform: 'scale(.5)' }, { opacity: 1, transform: 'scale(.8)', offset: 0.3 }, { opacity: 0, transform: 'scale(1.25)' }], { duration: 520, easing: 'ease-out' });
  }, [x, y]);
  await hold(300);
  await swipe(async () => { await el.evaluate((e) => e.click()); await hold(500); await next(); });
};
/** Types the way a person does, a key every few frames. */
const type = async (text, every = 4) => {
  await box().evaluate((e) => e.focus());
  for (const ch of text) { await p.keyboard.type(ch); for (let i = 0; i < every; i++) await step(); }
  await box().dispatchEvent('change');
};
const answer = async (text) => { await box().fill(text); await box().dispatchEvent('change'); await tap('Next'); await hold(300); };
const pick = async (text) => { await tap(text); await hold(300); };
/** Off film, a press needs no finger and no view: the button is pressed where it is. */
const tap = (text) => btn(text).evaluate((e) => e.click());
const glow = (cls) => p.evaluate((c) => { document.getElementById('film-glow').className = c; }, cls);
const screen = () => p.locator('section.fixed.inset-0:visible').first();

// 1. The open: the title over the first question, which shrinks into the band. The question shows whole, at phone size.
await fly(screen(), 1, 0, { fy: 0, dy: HP / 2 });
await p.evaluate(([H]) => { document.getElementById('film-band').style.height = `${H}px`; document.getElementById('film-band').style.backgroundColor = 'oklch(0.255 0.06 268 / .9)'; }, [H]);
await p.evaluate(() => { const t = document.getElementById('film-title'); t.innerHTML = '<div class="big">A new firm needs a <b>₹12 lakh</b> loan.</div><div class="big">Can its profit repay it?</div>'; t.style.opacity = '1'; });
words.push({ at: 0, text: 'A new firm needs a ₹12 lakh loan. Can its profit repay it?' });
await hold(3200);
await title('A new firm needs a <b>₹12 lakh</b> loan.', '', false);
await hold(500);
await say('It answers a few plain questions.');
await hold(700);
await choose(CASE.who);
await hold(900);
await choose(CASE.start);
await hold(300);
await readOut();

// 2. Its profit, typed key by key; the page reads it back in words.
await say('First, its profit in a year: <b>₹4.5 lakh</b>.');
await hold(400);
await type(CASE.profit);
await must(MUST.profit, 'The profit as typed');
await readOut();

// 3. The questions on growth, other costs and loans go in off film; the loan asked for, typed the same way.
await swipe(async () => {
  await tap('Next'); await hold(400);
  await answer(CASE.growth);
  await pick('None'); await pick('None'); await pick('None running');
  await fly(screen(), 1, 0, { fy: 0, dy: HP / 2 });
});
await say('No other loans. It asks for <b>₹12 lakh</b>.');
await hold(500);
await type(CASE.amount);
await must(MUST.amount, 'The loan as typed');
await readOut();

// 4. The rate and the years, each its own screen.
await swipe(async () => { await tap('Next'); await hold(500); await fly(screen(), 1, 0, { fy: 0, dy: HP / 2 }); });
await say('At <b>12%</b> a year, repaid over <b>5 years</b>.');
await hold(400);
await type(CASE.rate, 5); await hold(500);
await swipe(async () => { await tap('Next'); await hold(500); await fly(screen(), 1, 0, { fy: 0, dy: HP / 2 }); });
await hold(300);
await type(CASE.years, 5); await hold(500);
await readOut();

// 5. The last answers off film; the press; the glow runs round while the sums are done.
const see = btn('See your answer');
await swipe(async () => {
  await tap('Next'); await hold(500);
  await p.locator('main select:visible').nth(0).selectOption({ label: CASE.month }, { force: true }); await hold(200);
  await p.locator('main select:visible').nth(1).selectOption({ label: CASE.year }, { force: true }); await hold(200);
  await pick('EMI');
  await fly(see, 1, 0, { dy: -HP / 5 });
});
await say('Then it does the sums a bank does.');
await hold(900);
await glow('work');
// 6. The answer slides in as the next screen, the camera pulled back on the whole top of the page, then comes in on
// the verdict. It is set under the held picture, so the page never shows where the question's camera pointed.
const carry = p.getByText('can carry', { exact: false }).first();
const card = carry.locator('xpath=ancestor::*[.//*[contains(., "you asked for")]][1]');
await choose('See your answer', async () => { await carry.waitFor(); await fly(card, 0.72, 0, { fy: 0, dy: 40 }); });
await hold(200);
await fly(card, 1, 1500, { fy: 0.5, dy: 30 });
await hold(900);
await glow('still');
await must(MUST.typed, 'Case S as typed');
await readOut();
await say('It can carry <b>₹9.56 lakh</b>. Not enough.');
await readOut();
const lowest = p.locator('main').getByText('Lowest year', { exact: true }).first();
await fly(lowest, 1, 1300, { fx: 0, dy: 20 });
await say('In its weakest year, cash only just covers what is due.');
await readOut();

// 7. One way that works, and the press.
const use = p.getByTestId('use-longer');
const way = p.locator('main').getByText('Repay over longer', { exact: true }).first();
await fly(way, 1, 1400, { dy: HP / 2 - 40 });
await say('A way that works: repay over <b>7 years 7 months</b>.');
await hold(1200);
await readOut();
await glow('work');
await press(use); await hold(400);

// 8. The camera flies back up to the verdict, pulling back on the way so the eye keeps its place.
await fly(card, 1, 1600, { fy: 0.5, dy: 30, dip: 0.28 });
await hold(1700);
await glow('still');
await must(MUST.fixed, 'Case S over 7 years 7 months');
await say('Now it can carry <b>₹12.52 lakh</b>. Enough.');
await hold(1200);
const poster = last;
await readOut();

// 9. The years: a long move down the page, pulled back mid-way, onto the year chart drawing itself.
const years = p.getByRole('heading', { name: 'Year by year' });
await fly(years, 1, 2200, { fy: 0, dy: HP / 2 - 30, dip: 0.4 });
await hold(1200);
await say('Every year now has the cushion a bank looks for.');
await fly(p.locator('main').getByText('2033-34', { exact: true }).first(), 1, 3000, { dy: -40 });
await hold(3100);
await must(MUST.years, 'The year chart after the change');
await readOut();

// 10. The close: pull back on the page, and the band grows into the closing title.
await fly(years, 0.6, 1600, { fy: 0, dy: 100 });
await hold(800);
await title('Loan papers, worked out.', 'DSCR · Estimate · Project report · CMA data', true);
await hold(3400);

ff.stdin.end(); await encoded;
writeFileSync(`${OUT}/poster.png`, poster);
execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', `${OUT}/poster.png`, '-q:v', '3', `${OUT}/poster.jpg`]);
await browser.close(); server.close();
if (errors.length) throw new Error(`the page threw while filming: ${errors[0]}`);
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
console.log(`FILM1 clip: ${(frames / FPS).toFixed(2)} s, ${frames} frames at ${OUT}/film1-clip.mp4; every figure on screen agrees with the worked test.`);
