/**
 * FILM1's rough clip (D-UX-388, docs/rows/FILM1.md, "the redo"): the live DSCR filmed while case S is typed in, the
 * answer arrives, one press makes it pass and the year chart draws. Judged against the Antigravity SDK film: a square
 * card the product fills, opening close on one figure being typed, pulling back, the glow while the engine answers.
 *
 * Filmed the studio's way (video-studio, lib/render.mjs): time is stepped, not run. Each frame the page's clock moves
 * 1/30 s and every Web Animation (the camera, the glow, the page's own motion) is moved the same, then one sharp
 * 1080 px frame is taken. So no frame is dropped and no word is soft. The camera lives in the page (an eased CSS
 * transform on <body>). It stops unless every figure on screen agrees with the worked test (rules 12, 15).
 *
 *   npm run build && CHROMIUM_PATH=/opt/pw-browsers/chromium node scripts/film1-clip.mjs <out-dir>
 *
 * Out of git: <out-dir>/film1-clip.mp4 (1080 × 1080, 30 fps), <out-dir>/poster.jpg.
 */
import { chromium } from 'playwright';
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { serveDist } from './serve-dist.mjs';

const OUT = process.argv[2];
if (!OUT) throw new Error('Give the folder for the clip (out of git).');
mkdirSync(OUT, { recursive: true });

/** Case S (tests/dscr-plan.test.ts), as a new firm answers Simple's eleven questions (D-UX-384). */
const CASE = { who: 'Partnership firm or LLP', start: 'A new business', profit: '450000', growth: '0', amount: '1200000', rate: '12', years: '5', month: 'Oct', year: '2026' };
const MUST = {
  typed: ['₹9.56 lakh', '1.24', '1.00', '7 years 7 months'],
  fixed: ['₹12.52 lakh', '1.63', '1.30'],
  years: ['2033-34', '1.30'],
};
const SIDE = 540, FPS = 30, DT = 1000 / FPS; // CSS px, shot at twice that

const { BASE, server } = await serveDist();
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const ctx = await browser.newContext({ viewport: { width: SIDE, height: SIDE }, deviceScaleFactor: 2, colorScheme: 'light' });
const p = await ctx.newPage();
const errors = [];
p.on('pageerror', (e) => errors.push(e.message));
await p.clock.install({ time: new Date('2026-10-15T10:00:00+05:30') });
await p.goto(`${BASE}/dscr/`, { waitUntil: 'networkidle' });
const btn = (text) => p.locator('main button:visible', { hasText: text }).first();
const box = () => p.locator('main input:visible').first();
const q = () => p.locator('main h2:visible, main h1:visible, main legend:visible').first();
const must = async (list, what) => {
  const text = await p.locator('main').innerText();
  const gone = list.filter((x) => !text.includes(x));
  if (gone.length) throw new Error(`${what}: the page does not show ${gone.join(', ')}; the clip stops until the figures agree with the worked test.`);
};

// The camera's room, the glow and the touch, put into the page outside <body> so the camera never moves them.
await p.addStyleTag({ content: `html{overflow:hidden!important;background:var(--canvas,#fff)}
body,section.fixed.inset-0{transform-origin:0 0}
section.fixed.inset-0{overflow:visible!important;bottom:auto!important;min-height:100vh}
@property --film-a{syntax:'<angle>';inherits:false;initial-value:0deg}
@keyframes film-spin{to{--film-a:360deg}}
#film-glow{position:fixed;inset:0;z-index:2147483646;pointer-events:none;opacity:0;transition:opacity .6s ease;border:16px solid transparent;
 border-image:conic-gradient(from var(--film-a),oklch(0.82 0.15 76),oklch(0.62 0.2 27),oklch(0.72 0.13 180),oklch(0.62 0.2 290),oklch(0.82 0.15 76)) 1;
 filter:blur(7px);animation:film-spin 3.2s linear infinite}
#film-glow.work{opacity:1}#film-glow.still{opacity:.55}
#film-touch{position:fixed;z-index:2147483647;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;pointer-events:none;opacity:0;
 background:oklch(0.255 0.06 268/.16);border:2px solid oklch(0.255 0.06 268/.45)}` });
await p.evaluate(() => { for (const id of ['film-glow', 'film-touch']) { const d = document.createElement('div'); d.id = id; document.documentElement.append(d); } });

// The pre-roll, off film: the first two answers, then the clock stops and time moves only frame by frame.
await btn('Simple').click(); await p.waitForTimeout(1200);
await btn(CASE.who).click(); await p.waitForTimeout(500);
await btn(CASE.start).click(); await p.waitForTimeout(1500);
await p.clock.pauseAt(await p.evaluate(() => Date.now() + 200));

const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'png', '-framerate', String(FPS), '-i', '-',
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-movflags', '+faststart', `${OUT}/film1-clip.mp4`], { stdio: ['pipe', 'ignore', 'inherit'] });
const encoded = new Promise((res, rej) => ff.on('close', (c) => (c === 0 ? res() : rej(new Error(`ffmpeg ended with ${c}`)))));
let frames = 0, last;
/** One frame: the clock and every animation move 1/30 s, then the frame is taken. */
const step = async () => {
  await p.clock.runFor(DT);
  await p.evaluate((dt) => {
    for (const a of document.getAnimations()) {
      const end = a.effect?.getComputedTiming().endTime;
      a.pause();
      const t = (a.currentTime ?? 0) + dt;
      if (Number.isFinite(end) && t >= end) { a.currentTime = end; try { a.finish(); } catch {} } else a.currentTime = t;
    }
  }, DT);
  if (!rolling) return;
  last = await p.screenshot({ type: 'png' });
  if (!ff.stdin.write(last)) await new Promise((r) => ff.stdin.once('drain', r));
  frames++;
};
let rolling = true;
/** Off film, behind the last frame held still; then that frame dissolves into the new screen. Each screen on film gets time to read (D-UX-255). */
const offFilm = async (work) => {
  await p.evaluate((src) => new Promise((res) => {
    const i = Object.assign(document.createElement('img'), { id: 'film-held', src });
    Object.assign(i.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', zIndex: '2147483645', pointerEvents: 'none' });
    i.onload = res; document.documentElement.append(i);
  }), `data:image/png;base64,${last.toString('base64')}`);
  rolling = false; await work(); rolling = true;
  await p.evaluate(() => { const i = document.getElementById('film-held'); i.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 600, easing: 'ease-in-out', fill: 'forwards' }).onfinish = () => i.remove(); });
  await hold(650);
};
process.on('uncaughtException', async (e) => { console.error(e); await p.screenshot({ path: `${OUT}/failed.png` }).catch(() => {}); process.exit(1); });
const hold = async (ms) => { for (let i = Math.round(ms / DT); i > 0; i--) await step(); };

/** Eases the camera so the point fx across, fy down the element (shifted dy CSS px) sits mid-frame at scale s, never past the page's edges. */
const cam = (el, s, ms = 700, { fx = 0.5, fy = 0.5, dy = 0 } = {}) => el.evaluate((e, [s, ms, fx, fy, dy, W]) => {
  // The questions sit in their own full-screen layer (Simple's overlay); the camera moves whichever layer is showing.
  const ov = [...document.querySelectorAll('section.fixed.inset-0')].find((x) => getComputedStyle(x).display !== 'none' && x.contains(e));
  const b = ov ?? document.body;
  if (ov) document.body.style.transform = '';
  const k = new DOMMatrix(getComputedStyle(b).transform).a || 1;
  const r = e.getBoundingClientRect(), bb = b.getBoundingClientRect();
  const cx = (r.left + r.width * fx - bb.left) / k, cy = (r.top + r.height * fy - bb.top) / k + dy;
  const bw = b.scrollWidth, bh = Math.max(b.scrollHeight, b.offsetHeight);
  const tx = Math.min(0, Math.max(W - bw * s, W / 2 - cx * s)), ty = Math.min(0, Math.max(W - bh * s, W / 2 - cy * s));
  window.scrollTo(0, 0);
  b.style.transition = ms ? `transform ${ms}ms cubic-bezier(.65,0,.35,1)` : 'none';
  b.style.transform = `translate(${tx}px,${ty}px) scale(${s})`;
}, [s, ms, fx, fy, dy, SIDE]);
/** A press as a finger makes it: the ring shows where, the button takes the press. */
const press = async (el) => {
  let r = await el.boundingBox();
  if (r.y < 8 || r.y + r.height > SIDE - 8) { // follow it: the camera keeps its scale and brings the button in
    const k = await el.evaluate((e) => new DOMMatrix(getComputedStyle(e.closest('section.fixed.inset-0') ?? document.body).transform).a || 1);
    await cam(el, k, 380, { fx: 0, dy: -SIDE / (3 * k) }); await hold(420);
    r = await el.boundingBox();
  }
  const x = Math.min(SIDE - 12, Math.max(12, r.x + Math.min(r.width / 2, 60))), y = r.y + r.height / 2;
  if (y < 0 || y > SIDE || r.x + r.width < 12 || r.x > SIDE - 12) throw new Error('A press fell outside the frame: move the camera to it first.');
  await p.evaluate(([x, y]) => {
    const d = document.getElementById('film-touch');
    d.style.left = `${x}px`; d.style.top = `${y}px`;
    d.animate([{ opacity: 0, transform: 'scale(.5)' }, { opacity: 1, transform: 'scale(.8)', offset: 0.3 }, { opacity: 0, transform: 'scale(1.25)' }], { duration: 520, easing: 'ease-out' });
  }, [x, y]);
  await step(); await step();
  await p.mouse.move(x, y); await p.mouse.down(); await step(); await step(); await p.mouse.up();
};
/** Types the way a person does, a key every few frames. */
const type = async (text, every = 3) => {
  await box().evaluate((e) => e.focus());
  for (const ch of text) { await p.keyboard.type(ch); for (let i = 0; i < every; i++) await step(); }
  await box().dispatchEvent('change');
};
const answer = async (text, every = 2) => { await type(text, every); await hold(130); await press(btn('Next')); await hold(230); };
const glow = (cls) => p.evaluate((c) => { document.getElementById('film-glow').className = c; }, cls);
const pick = async (text) => { await press(btn(text)); await hold(260); };

// 0–4 s: open close on the business's own figure, typed key by key; the page reads it back in words.
await cam(box(), 2.4, 0, { fx: 0, dy: -10 });
await hold(600);
await type(CASE.profit, 5);
await hold(1600);

// 4–8 s: the other answers go in off film; the loan asked for, typed the same way.
await offFilm(async () => {
  await press(btn('Next')); await hold(400);
  await answer(CASE.growth);
  await pick('None'); await pick('None'); await pick('None running');
  await cam(box(), 2.4, 0, { fx: 0, dy: -10 }); await hold(300);
});
await hold(400);
await type(CASE.amount, 4);
await hold(1600);

// 8–13 s: the last answers off film; the press; the glow sweeps while the engine answers, then stills round the answer.
const see = btn('See your answer');
await offFilm(async () => {
  await press(btn('Next')); await hold(400);
  await answer(CASE.rate); await answer(CASE.years);
  await p.locator('main select:visible').nth(0).selectOption({ label: CASE.month }, { force: true }); await hold(200);
  await p.locator('main select:visible').nth(1).selectOption({ label: CASE.year }, { force: true }); await hold(200);
  await pick('EMI');
  await cam(see, 1.75, 0); await hold(300);
});
await hold(700);
await glow('work');
await press(see); await hold(150);
const carry = p.getByText('can carry', { exact: false }).first();
await carry.waitFor(); await cam(carry, 1.7, 0, { dy: 110 }); await step();
await cam(carry, 1.4, 1100, { dy: 110 }); await hold(1000);
await glow('still'); await hold(2600);
await must(MUST.typed, 'Case S as typed');

// 13–19 s: the miss has one way out; one press and it passes.
const use = p.getByTestId('use-longer');
const longer = p.locator('main').getByText('7 years 7 months', { exact: false }).locator('visible=true').first();
await cam(longer, 1.5, 1200, { fx: 0.1 }); await hold(2400);
await glow('work');
await press(use);
await offFilm(async () => { await hold(200); await cam(carry, 1.4, 0, { dy: 110 }); await hold(100); });
await hold(800);
await glow('still'); await hold(2400);
await must(MUST.fixed, 'Case S over 7 years 7 months');

// 19–25 s: the years draw; the camera drifts down them to the lowest.
const years = p.getByRole('heading', { name: 'Year by year' });
await cam(years, 1.0, 1300, { fy: 0, dy: 235 }); await hold(2000);
await cam(years, 1.0, 3000, { fy: 0, dy: 520 }); await hold(3600);
await must(MUST.years, 'The year chart after the change');

ff.stdin.end(); await encoded;
writeFileSync(`${OUT}/poster.png`, last);
execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', `${OUT}/poster.png`, '-q:v', '3', `${OUT}/poster.jpg`]);
await browser.close(); server.close();
if (errors.length) throw new Error(`the page threw while filming: ${errors[0]}`);
console.log(`FILM1 clip: ${(frames / FPS).toFixed(2)} s, ${frames} frames at ${OUT}/film1-clip.mp4; every figure on screen agrees with the worked test.`);
