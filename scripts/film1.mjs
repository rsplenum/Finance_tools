/**
 * FILM1 (D-UX-388, docs/rows/FILM1.md): the 15 s intro film's beat sheet as code. It walks the live pages (site/dist,
 * served as Pages serves it) with fictional case S, refuses to go on if a figure on screen differs from the worked test
 * (tests/home-story.test.ts; rule 12, 15), takes the paper's first page from the real PDF, the four example cards as they
 * act, and composes each frame of the contact sheet on the dark stage. The render (later) plays the same beats.
 *
 *   npm run build && node scripts/film1.mjs <out-dir>
 *
 * Out of git: <out-dir>/shots (the pages), <out-dir>/frames (the stage, 1920×1080), <out-dir>/frames.json.
 */
import { launch } from './browser.mjs';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { serveDist } from './serve-dist.mjs';
import { say } from './figures.mjs';

const OUT = process.argv[2];
if (!OUT) throw new Error('Give the folder for the shots and frames (out of git).');
const SHOTS = `${OUT}/shots`, FRAMES = `${OUT}/frames`;
mkdirSync(SHOTS, { recursive: true }); mkdirSync(FRAMES, { recursive: true });

/** Case S (tests/dscr-plan.test.ts), as a new firm answers Simple's eleven questions (D-UX-384). */
const CASE = { who: 'Partnership firm or LLP', start: 'A new business', profit: '4,50,000', growth: '0', amount: '12,00,000', rate: '12', years: '5', month: 'Oct', year: '2026' };
/** What the page must show: case S's figures from the map (docs/twins.json, held to the engine by tests/map.test.ts), never
 * typed here; the second computation of each is in docs/rows/FILM1.md. */
const MUST = {
  typed: [`₹${say('case-s.carries', 'lakh')} lakh`, say('case-s.average', 'ratio'), say('case-s.lowest', 'ratio'), `₹${say('case-s.emi', 'paise')}`,
    `₹${say('case-s.interest')}`, say('case-s.longer', 'years')],
  fixed: [`₹${say('case-s.longer-carries', 'lakh')} lakh`, say('case-s.longer-average', 'ratio'), say('case-s.longer-lowest', 'ratio'),
    `₹${say('case-s.longer-emi', 'paise')}`, `₹${say('case-s.longer-interest')}`],
};
const PAPER = { name: 'Asha Traders', lender: 'Example Bank, Pune' };

const { BASE, server } = await serveDist();
const browser = await launch();
const VIEW = { width: 1440, height: 900 };
const boxes = {};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- The DSCR, walked as a borrower walks it ----
const p = await browser.newPage({ viewport: VIEW, colorScheme: 'light', acceptDownloads: true });
await p.clock.install({ time: new Date('2026-10-15T10:00:00+05:30') });
await p.goto(`${BASE}/dscr/`, { waitUntil: 'networkidle' });
const btn = (text) => p.locator('main button:visible', { hasText: text }).first();
const shot = (name) => p.screenshot({ path: `${SHOTS}/${name}.png` });
const fill = async (v) => { const el = p.locator('main input:visible').first(); await el.fill(v); await el.dispatchEvent('change'); };
const settle = () => wait(450);
const must = async (list, what) => {
  const text = await p.locator('main').innerText();
  const gone = list.filter((x) => !text.includes(x));
  if (gone.length) throw new Error(`${what}: the page does not show ${gone.join(', ')}; the film stops until the figures agree with the worked test.`);
};

await btn('Simple').click(); await wait(1600);
await btn(CASE.who).hover(); await shot('q01'); await btn(CASE.who).click(); await settle();
await btn(CASE.start).click(); await settle();
await fill(CASE.profit); await shot('q03'); await btn('Next').click(); await settle();
await fill(CASE.growth); await btn('Next').click(); await settle();
await btn('None').click(); await settle();
await btn('None').click(); await settle();
await btn('None running').click(); await settle();
await fill(CASE.amount); await shot('q08'); await btn('Next').click(); await settle();
await fill(CASE.rate); await btn('Next').click(); await settle();
await fill(CASE.years); await btn('Next').click(); await settle();
await p.locator('main select:visible').nth(0).selectOption({ label: CASE.month });
await p.locator('main select:visible').nth(1).selectOption({ label: CASE.year });
await btn('EMI').click(); await btn('See your answer').hover(); await shot('q11');
boxes.see = await btn('See your answer').boundingBox();
await btn('See your answer').click();
await wait(120); await shot('a0');
await wait(1700); await shot('a1');
await must(MUST.typed, 'Case S as typed');
const use = p.getByTestId('use-longer'), fix = use.locator('xpath=..');
if (!(await fix.innerText()).includes('8 years')) throw new Error('The longer repayment is not 8 years.');
boxes.fix = await fix.boundingBox();
boxes.use = await use.boundingBox();
boxes.carry = await p.getByText('can carry', { exact: false }).first().boundingBox();
await use.click();
await wait(150); await shot('f0');
await wait(1700); await shot('f1');
await must(MUST.fixed, 'Case S over 8 years');
const years = p.getByRole('heading', { name: 'Year by year' });
await years.evaluate((e) => e.scrollIntoView({ block: 'start' }));
await wait(900); await shot('y0');
await wait(1600); await shot('y1');
await must(['2033-34', '1.36'], 'The year chart after the change');

// The paper: the real PDF's first page, its two facts given (no figure typed by us).
await btn('The report').evaluate((e) => e.scrollIntoView({ block: 'start' }));
await btn('The report').click(); await settle();
await p.getByLabel('Borrower’s name').fill(PAPER.name);
await p.getByLabel('Lender').fill(PAPER.lender);
await p.getByLabel('Lender').dispatchEvent('change'); await settle();
const [dl] = await Promise.all([p.waitForEvent('download'), btn('Download PDF').click()]);
await dl.saveAs(`${SHOTS}/paper.pdf`);
execFileSync('pdftoppm', ['-png', '-r', '120', '-f', '1', '-l', '1', '-singlefile', `${SHOTS}/paper.pdf`, `${SHOTS}/paper`]);
const paperText = execFileSync('pdftotext', ['-layout', `${SHOTS}/paper.pdf`, '-']).toString();
for (const x of [PAPER.name, '1.36', '1.60']) if (!paperText.includes(x)) throw new Error(`The paper does not say ${x}.`);
await p.close();

// ---- The four tools' example cards, each acting out its own worked case (ANIM1) ----
const TOOLS = [['dscr', '/dscr/'], ['estimate', '/estimate/'], ['report', '/project-report/'], ['cma', '/cma/']];
for (const [id, path] of TOOLS) {
  const q = await browser.newPage({ viewport: VIEW, colorScheme: 'light' });
  await q.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded' });
  const card = q.locator('[data-aura]').first();
  await card.waitFor();
  await card.screenshot({ path: `${SHOTS}/card-${id}-0.png` });
  await wait(2200);
  await card.screenshot({ path: `${SHOTS}/card-${id}-1.png` });
  if (/architect/i.test(await card.innerText())) throw new Error(`The ${id} card says "architect" (rule 21).`);
  await q.close();
}
server.close();

// ---- The stage: each frame of the contact sheet (the beat sheet in docs/rows/FILM1.md) ----
const img = (name) => `data:image/png;base64,${readFileSync(`${SHOTS}/${name}.png`).toString('base64')}`;
const mid = (b) => [b.x + b.width / 2, b.y + b.height / 2];
const C = {
  1: 'A few plain answers',
  2: 'It does the sums',
  3: 'It finds the way to pass',
  4: 'A paper for the bank',
  5: 'Loan papers, worked out.',
};
/** Each frame: its second, its beat, the page shot, the camera (zoom, the page point at the stage's centre), the glow. */
const F = [
  { t: 0.3, beat: 1, page: 'q01', zoom: 0.56, at: [720, 430], enter: true },
  { t: 1.3, beat: 1, page: 'q03', zoom: 0.6, at: [720, 400] },
  { t: 2.3, beat: 1, page: 'q08', zoom: 0.64, at: [720, 380] },
  { t: 3.1, beat: 2, page: 'q11', zoom: 0.66, at: [720, 420], glow: 30, press: mid(boxes.see) },
  { t: 4.2, beat: 2, page: 'a0', zoom: 0.66, at: [720, 450], glow: 250 },
  { t: 5.2, beat: 3, page: 'a1', zoom: 0.92, at: mid(boxes.carry).map((v, i) => v + [140, 120][i]), still: true },
  { t: 6.3, beat: 3, page: 'a1', zoom: 0.92, at: mid(boxes.fix), press: mid(boxes.use), still: true },
  { t: 7.3, beat: 3, page: 'f1', zoom: 0.88, at: mid(boxes.carry).map((v, i) => v + [140, 120][i]), still: true },
  { t: 8.3, beat: 3, page: 'y0', zoom: 0.74, at: [720, 470], still: true },
  { t: 9.2, beat: 4, page: 'y1', zoom: 0.6, at: [720, 470], paper: 0.25, still: true },
  { t: 10.2, beat: 4, page: 'y1', zoom: 0.52, at: [720, 470], paper: 0.7, still: true },
  { t: 11.2, beat: 4, page: 'y1', zoom: 0.48, at: [720, 470], paper: 1, still: true },
  { t: 12.2, beat: 5, cards: 0, paper: 'slot' },
  { t: 13.4, beat: 5, cards: 1, paper: 'slot', land: 2 },
  { t: 14.8, beat: 5, cards: 1, paper: 'slot', land: 4 },
];
const W = 1920, H = 1080, CX = 960, CY = 500;
const CSS = `
*{box-sizing:border-box;margin:0}
body{width:${W}px;height:${H}px;overflow:hidden;font-family:Figtree,system-ui,sans-serif;
 background:radial-gradient(120% 90% at 50% 40%, oklch(0.30 0.07 270), oklch(0.20 0.06 270) 60%, oklch(0.16 0.05 270));}
.panel{position:absolute;border-radius:40px;overflow:hidden;box-shadow:0 40px 120px -30px rgb(0 0 0/.7)}
.panel img{display:block;width:100%;height:100%}
.glow{position:absolute;border-radius:60px;filter:blur(30px);opacity:.75}
.press{position:absolute;width:54px;height:54px;margin:-27px 0 0 -27px;border-radius:50%;border:3px solid oklch(0.82 0.15 76);
 box-shadow:0 0 0 10px color-mix(in oklch, oklch(0.82 0.15 76) 30%, transparent)}
.dim{position:absolute;inset:0;background:oklch(0.16 0.05 270/.55)}
.paper{position:absolute;border-radius:6px;overflow:hidden;background:#fff;box-shadow:0 50px 120px -20px rgb(0 0 0/.75)}
.paper img{display:block;width:100%}
.row{position:absolute;left:0;right:0;top:290px;display:flex;justify-content:center;align-items:flex-start;gap:40px}
.item{position:relative;height:380px}
.item img{display:block;height:100%;width:auto;position:relative;box-shadow:0 30px 80px -20px rgb(0 0 0/.7)}
.item.card img{border-radius:22px}
.item.paper img{border-radius:4px}
.halo{position:absolute;inset:-16px;border-radius:36px;filter:blur(26px)}
.pill{position:absolute;left:50%;bottom:64px;transform:translateX(-50%);padding:18px 34px;border-radius:9999px;white-space:nowrap;
 background:oklch(0.975 0.012 85/.96);color:oklch(0.255 0.06 268);font-size:38px;font-weight:600;letter-spacing:-.01em;
 box-shadow:0 12px 40px -10px rgb(0 0 0/.5)}
`;
const conic = (deg, o = 1) => `background:conic-gradient(from ${deg}deg, oklch(0.5 0.12 268/${0.9 * o}), oklch(0.82 0.15 76/${o}), oklch(0.56 0.2 27/${0.7 * o}), oklch(0.5 0.12 268/${0.9 * o}))`;

function stage(f) {
  let h = '';
  if (f.page) {
    const s = f.zoom, w = VIEW.width * s, hh = VIEW.height * s;
    // The camera never lets the panel leave the stage or slide under the caption.
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const x = clamp(CX - f.at[0] * s, 60, 1860 - w), y = clamp(CY - f.at[1] * s, Math.min(50, 900 - hh), 900 - hh);
    const lift = f.enter ? 40 : 0;
    if (f.glow !== undefined) h += `<div class="glow" style="left:${x - 26}px;top:${y - 26}px;width:${w + 52}px;height:${hh + 52}px;${conic(f.glow)}"></div>`;
    else if (f.still) h += `<div class="glow" style="left:${x - 18}px;top:${y - 18}px;width:${w + 36}px;height:${hh + 36}px;${conic(200, 0.45)}"></div>`;
    h += `<div class="panel" style="left:${x}px;top:${y + lift}px;width:${w}px;height:${hh}px;opacity:${f.enter ? 0.9 : 1}"><img src="${img(f.page)}">${f.paper ? `<div class="dim" style="opacity:${Math.min(1, f.paper * 1.4)}"></div>` : ''}</div>`;
    if (f.press) h += `<div class="press" style="left:${x + f.press[0] * s}px;top:${y + f.press[1] * s}px"></div>`;
    if (typeof f.paper === 'number') {
      // The paper grows and rises; its foot stays above the caption.
      const k = f.paper, pw = 300 + 250 * k, px = CX - pw / 2 + (1 - k) * 120, py = 880 - pw * 1.414 - 20 * k, rot = (1 - k) * -7;
      h += `<div class="glow" style="left:${px - 20}px;top:${py - 20}px;width:${pw + 40}px;height:${pw * 1.414 + 40}px;${conic(200, 0.35 * k)}"></div>`;
      h += `<div class="paper" style="left:${px}px;top:${py}px;width:${pw}px;transform:rotate(${rot}deg)"><img src="${img('paper')}"></div>`;
    }
  }
  if (f.cards !== undefined) {
    // The paper of case S takes the first place; the other three tools' example cards land beside it, one after another,
    // all at one height in one row.
    const items = [['paper', 'paper']].concat(['estimate', 'report', 'cma'].map((id) => ['card', id]));
    h += '<div class="row">' + items.map(([kind, id], i) => {
      const landed = i === 0 || (f.land ?? 0) > i, arriving = !landed && (f.land ?? 0) === i;
      const dy = landed ? 0 : arriving ? 40 : f.cards === 0 ? 160 + i * 40 : 120, op = landed ? 1 : arriving ? 0.8 : f.cards === 0 ? 0.5 - i * 0.12 : 0.3;
      const src = kind === 'paper' ? img('paper') : img(`card-${id}-${landed ? 1 : 0}`);
      return `<div class="item ${kind}" style="transform:translateY(${dy}px);opacity:${op}">${landed ? `<div class="halo" style="${conic(200, 0.4)}"></div>` : ''}<img src="${src}"></div>`;
    }).join('') + '</div>';
  }
  h += `<div class="pill">${C[f.beat]}</div>`;
  return `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${h}</body></html>`;
}

const sb = await launch();
const sp = await sb.newPage({ viewport: { width: W, height: H } });
for (const [i, f] of F.entries()) {
  await sp.setContent(stage(f), { waitUntil: 'load' });
  await sp.screenshot({ path: `${FRAMES}/${String(i + 1).padStart(2, '0')}.jpg`, type: 'jpeg', quality: 74 });
}
writeFileSync(`${OUT}/frames.json`, JSON.stringify({ captions: C, frames: F.map(({ t, beat, page, zoom }) => ({ t, beat, page, zoom })), boxes }, null, 1));
await sb.close(); await browser.close();
console.log(`FILM1: ${F.length} frames in ${FRAMES}; every figure on screen agrees with the worked test.`);
