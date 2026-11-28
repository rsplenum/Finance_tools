/**
 * FILM4: the CMA data's film (D-UX-394), made FILM1c's way on the shared rig (`scripts/film-rig.mjs`): the live page at
 * `/cma/`, one case typed as a person would, a camera over the real page, one plain line at a time in the band.
 *
 * The case is the CMA page's worked example, case W, the electrical trader (`site/src/cma/home-case.ts`, held by
 * `tests/home-story.test.ts`): its rows are read from that file and put in the boxes, and the run stops unless every one
 * of the 125 boxes holds the case's figure, each year balances, and the page shows the worked test's figures: the limit
 * ₹62,00,000 by the turnover method, the current ratio 1.04 in 2026-27 against a fresh limit's 1.10, the plan's capital
 * ₹5,55,000 (the map's `home-cma.capital`), then "Meets: 1.10". The paper's first page must show the name, the lender
 * and ₹62,00,000 and not be provisional. The film computes no figure (rules 12, 15).
 *
 * One fact is added on film: the most the promoters can bring, ₹6 lakh (typed), so the engine's plan has room to find
 * ₹5,55,000 itself. It is an input, not a figure of the engine's.
 *
 *   npm run build && node scripts/film4-clip.mjs <out-dir> [--site]
 *   --site also writes site/public/film/cma.webm, .mp4, .jpg and the lines, site/src/films/cma.json.
 *   FILM_CUTS=list lists the frames that cut a line or a box (point 14) instead of stopping at the first.
 */
import { readFileSync } from 'node:fs';
import { openFilm, HP, W } from './film-rig.mjs';
import { say as fig, figure } from './figures.mjs';

const OUT = process.argv[2];
if (!OUT) throw new Error('Usage: node scripts/film4-clip.mjs <out-dir> [--site]');

/** Case W, read from the page's own worked example: its rows in lakh, oldest year first, the limit today, the name. */
const HOME = readFileSync(new URL('../site/src/cma/home-case.ts', import.meta.url), 'utf8');
const ROWS = Function(`return ${/const ROWS[^=]*=\s*(\{[\s\S]*?\});/.exec(HOME)[1]}`)();
const LIMIT = String(Number(/existingLimit: inr\(([\d_]+)\)/.exec(HOME)[1].replace(/_/g, '')));
const NAME = /name: '([^']+)'/.exec(HOME)[1];
const YEARS = ['a1', 'a2', 'a3', 'est', 'proj'];
const P_AND_L = ['sales', 'otherIncome', 'materials', 'otherDirect', 'employees', 'sga', 'depreciation', 'wcInterest', 'tlInterest', 'tax', 'drawings'];
const SHEET = Object.keys(ROWS).filter((k) => !P_AND_L.includes(k));
const rupees = (lakh) => String(Math.round(lakh * 100_000));
/** The most the promoters can bring: a round figure above what the plan needs, typed as the borrower would. */
const MOST = '600000';
const LENDER = 'Example Bank, Pune';
const grouped = (n) => Number(n).toLocaleString('en-IN');
/** The figures the film says, each from the case's worked test (tests/home-story.test.ts) or the map. */
const CAPITAL = figure('home-cma.capital').value;
const F = { limit: '₹62 lakh', limitRs: '₹62,00,000', today: `₹${grouped(LIMIT)}`, ratio: '1.04', level: '1.10', capital: `₹${fig('home-cma.capital', 'lakh')} lakh`, capitalRs: `₹${grouped(CAPITAL)}`, sales: '₹2 crore' };
if (F.capitalRs !== '₹5,55,000' || F.today !== '₹65,00,000' || ROWS.sales[0] !== 200 || ROWS.sales[4] !== 310) throw new Error('The case has changed: check the film\'s lines against tests/home-story.test.ts.');

const f = await openFilm({ out: OUT, clip: 'cma', path: '/cma/', time: '2026-11-28T10:00:00+05:30' });
const { p, step, hold, fly, press, ring, say, land, readOut, must, glow, paper, close, open, finish, stills } = f;
const $ = (id) => p.locator(`#${id}`);
const tid = (id) => p.getByTestId(id);
/** Types the way a person does, a key every few frames, the page held still (no scroll on focus). */
const typeIn = async (el, text, every = 3) => {
  await el.evaluate((e) => e.focus({ preventScroll: true }));
  for (const ch of text) { await p.keyboard.type(ch); for (let i = 0; i < every; i++) await step(); }
  await el.dispatchEvent('change');
};
/** A box filled the quick way, as a flick: the whole figure at once, then a frame or two. Not fill(): Playwright scrolls a
 * box into view before filling it, past the film's scroll guard, and the camera would lose its place. */
const put = async (el, v, frames = 2) => {
  const before = await el.evaluate((e, v) => {
    const y = e.getBoundingClientRect().top;
    e.focus({ preventScroll: true });
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(e, v);
    e.dispatchEvent(new Event('input', { bubbles: true }));
    e.dispatchEvent(new Event('change', { bubbles: true }));
    return y;
  }, v);
  await follow(el, before);
  for (let i = 0; i < frames; i++) await step();
};
/** The camera keeps to what it watches when the page grows above it: the third audited year in, the answer appears at the
 * page's head and every form below moves down (894 px at 400 wide). The camera moves with them before the next frame, so
 * the viewer sees no jump. */
const follow = async (el, before) => {
  const d = (await el.evaluate((e) => e.getBoundingClientRect().top)) - before;
  if (Math.abs(d) < 0.5) return;
  const c = f.cam, k = c.s || 1;
  c.cy += d / k;
  if (c.tw) { c.tw.a.cy += d / k; c.tw.b.cy += d / k; }
};
const holds = (el, value, readBack) => async () => (await el.inputValue()).replace(/[^\d.]/g, '') === value && (!readBack || (await p.locator('main').innerText()).includes(readBack));
const settled = async () => { while (f.cam.tw) await step(); };
const cardOf = (form, y) => tid(`cma-input-${form}-${y}`);

// 1. The open: the question over the page's first screen, shrunk into the band; the page's two ways in under it.
await open(['An electrical trader asks its bank for a larger cash credit.', 'Will its figures pass the CMA forms?'], 3600);
await fly(tid('start'), 1, 900, { fy: 0, dy: HP / 2 - 40 });
await say('Two ways in. The bank wants every form, so the whole CMA.');
await hold(1400);
await press(tid('start-pro'));
// 2. The limit today, typed key by key, and the kind of limit asked for. The camera moves at once: the page changes under it.
const existing = $('fld-cma-existing');
await fly(p.getByText('Limit you have today', { exact: false }).first(), 1, 1000, { fy: 0, dy: HP / 2 - 60 });
await hold(400);
await readOut();
await hold(300);
await say(`Today it has a limit of <b class="later">${F.today.replace(',00,000', ' lakh').replace(/^₹(\d+) lakh$/, '₹$1 lakh')}</b>.`);
await hold(300);
await ring(existing); await hold(200);
await typeIn(existing, LIMIT, 3);
await hold(200);
await land(holds(existing, LIMIT));
await readOut();
await say('It asks for more: a fresh limit.');
await hold(400);
await press(p.locator('label', { hasText: 'A fresh or enhanced limit' }).first());
await hold(700);
await readOut();

// 3. The first audited year: sales typed, the rest of the profit and loss and then the balance sheet as a flick.
await fly(tid('cma-year-pick'), 1, 1500, { fy: 0, dy: HP / 2 - 20, dip: 0.15 });
await hold(500);
await say(`First the audited years. Sales in <b>2023-24</b>: <b class="later">${F.sales}</b>.`);
await hold(400);
const sales = $('fld-cma-a1-sales');
await ring(sales); await hold(200);
await typeIn(sales, rupees(ROWS.sales[0]), 2);
await land(holds(sales, rupees(ROWS.sales[0])));
await hold(300);
for (const h of P_AND_L.slice(1)) { await fly($(`fld-cma-a1-${h}`), 1, 230, { dy: 60 }); await put($(`fld-cma-a1-${h}`), rupees(ROWS[h][0]), 6); }
await fly(tid('cma-sum-II-a1-0'), 1, 500, { dy: -40 });
await hold(700);
await readOut();
await say('Then its balance sheet. The page checks that it balances.');
await fly($('fld-cma-a1-capital'), 1, 1300, { dy: 60, dip: 0.15 });
await hold(900);
for (const h of SHEET) { await fly($(`fld-cma-a1-${h}`), 1, 200, { dy: 60 }); await put($(`fld-cma-a1-${h}`), rupees(ROWS[h][0]), 5); }
await hold(300);
await settled();
if (!(await tid('cma-balance-a1').innerText()).includes('Balances')) throw new Error('2023-24 does not balance: the case was typed wrong.');
await fly(tid('cma-balance-a1'), 1, 900, { dy: -HP / 2 + 80 });
await hold(1100);
await readOut();

// 4. The other four years, each a quick flick: the year pressed, its two forms filled, its balance shown.
await say('Two more audited years, this year’s estimate and next year’s projection.');
for (let k = 1; k < 5; k++) {
  const y = YEARS[k];
  await fly(tid('cma-year-pick'), 1, 900, { fy: 0, dy: 60, dip: 0.12 });
  await hold(300);
  await press(tid(`cma-year-${y}`));
  await hold(250);
  await fly(cardOf('II', y), 1, 500, { fy: 0, dy: HP / 2 - 30 });
  await hold(100);
  // Form II whole before the camera leaves it: its sums grow the card, and Form III below would move under a camera at rest.
  for (const h of P_AND_L) await put($(`fld-cma-${y}-${h}`), rupees(ROWS[h][k]), 2);
  await fly(cardOf('III', y), 1, 1500, { fy: 1, dy: -HP / 2 + 90, dip: 0.4 });
  for (const h of SHEET) await put($(`fld-cma-${y}-${h}`), rupees(ROWS[h][k]), 1);
  await settled();
  if (!(await tid(`cma-balance-${y}`).innerText()).includes('Balances')) throw new Error(`${y} does not balance: the case was typed wrong.`);
  // Where the year's sheet ends once its figures are in: the page can grow above it while the camera travels.
  if (process.env.FILM_DEBUG && k === 2) process.exit(0);
  const bal = await tid(`cma-balance-${y}`).boundingBox();
  if (bal.y < 0 || bal.y + bal.height > HP) { await fly(tid(`cma-balance-${y}`), 1, 500, { fy: 1, dy: -HP / 2 + 70 }); await settled(); }
  await hold(700);
  if (k === 2) { await readOut(); await say('Each balance sheet balances.'); }
}
await readOut();
// The case on the page is the case of the worked test: every box holds its figure.
for (let k = 0; k < 5; k++) for (const h of Object.keys(ROWS)) {
  const v = (await $(`fld-cma-${YEARS[k]}-${h}`).inputValue()).replace(/[^\d.]/g, '');
  if (v !== rupees(ROWS[h][k])) throw new Error(`${YEARS[k]} ${h} holds ${v}, not the case's ${rupees(ROWS[h][k])}.`);
}

// 5. The answer: the camera flies back up to the reading, which the engine has worked out.
await say('Then it works out the bank’s forms.');
await hold(600);
await glow('work');
const verdict = tid('cma-status');
await fly(verdict, 1, 2400, { fy: 0, dy: HP / 2 - 24, dip: 0.4 });
await hold(1600);
await glow('still');
await must([F.limitRs], 'Case W as typed');
await readOut();
await say(`The limit it can have: <b>${F.limit}</b>, by the turnover method.`);
await fly(tid('cma-key-0'), 1, 900, { dy: 40 });
await readOut();
await hold(300);
const cr = tid('cma-check-currentRatio');
await fly(cr, 1, 1300, { dy: 30 });
await must([`${F.ratio} in 2026-27`, F.level], 'The current ratio as typed');
await say(`One ratio falls short: current ratio <b>${F.ratio}</b>; a bank looks for <b>${F.level}</b>.`);
await hold(800);
await readOut();

// 6. Make it viable: the most the promoters can bring, the engine's plan, used.
const viable = tid('cma-viable');
await fly(viable, 1, 1300, { dy: -40 });
await hold(300);
await say('What would make it work?');
const most = $('fld-cma-promotersMost');
await press(viable);
await fly(most, 1, 1200, { dy: 40 }); // at once: the box opens under the camera
await hold(400);
await readOut();
await say('Its owners can bring up to <b class="later">₹6 lakh</b> more.');
await hold(300);
await ring(most); await hold(200);
await typeIn(most, MOST, 3);
await land(holds(most, MOST));
await hold(500);
await glow('work');
await readOut();
await fly(tid('cma-plan-steps'), 1, 900, { dy: 30 });
await hold(600);
await glow('still');
await must([`Capital of ${F.capitalRs} more`], 'The plan');
await say(`The engine’s plan: bring <b>${F.capital}</b> as capital.`);
await hold(800);
await readOut();
// The plan used: the page's own before and after (capital was, capital is) and, under it, the ratio that now meets, in one
// frame: proof beside the claim.
// The button framed with its plan above it; the frame's foot falls in the gap above the plan's preview of the ratio.
await fly(tid('cma-plan-use'), 1, 700, { fy: 1, dy: -HP / 2 + 106 });
await hold(400);
await press(tid('cma-plan-use'));
await fly(cr, 1, 1200, { fy: 1, dy: -HP / 2 + 0.5, dip: 0.2, snap: false }); // the checks sit edge to edge: the foot on their seam // at once: the box closes under the camera
await glow('work');
await hold(1000);
await glow('still');
await must([`Meets: ${F.level} in 2026-27`, F.limitRs], 'Case W with the plan');
if (!(await tid('cma-used').innerText()).includes(`${grouped(rupees(ROWS.capital[4]))} →`)) throw new Error('The plan used does not show the capital it changes.');
await say('The plan goes into the figures, each change shown.');
await hold(1200);
await readOut();
await say(`Now the current ratio is <b>${F.level}</b>. It works.`);
await hold(1500);
stills.poster = f.last;
await readOut();
await glow('');

// 7. The forms themselves: on a phone they lie closed under the answer; Form I, the limit, is opened.
const sums = p.locator('#cma-forms summary');
await fly(sums.first(), 1, 2400, { fy: 0, dy: HP / 2 - 60, dip: 0.4 });
await hold(900);
await say('Forms I to VI, each tied to the figures typed.');
await hold(600);
const formI = sums.filter({ hasText: 'Form I.' });
await press(formI);
await fly(formI, 1, 1400, { fy: 0, dy: HP / 2 - 30 }); // at once: the form opens under the camera
await hold(600);
if (!(await tid('cma-form1').innerText()).includes(F.limitRs.slice(1))) throw new Error(`Form I does not show the limit ${F.limitRs}.`);
await hold(1400);
await readOut();

// 8. The paper: the business's name and the lender typed, the PDF made by the page, its first page held.
const nameBox = $('fld-cma-name'), lenderBox = $('fld-cma-lender');
await fly(nameBox, 1, 1800, { dy: 70, dip: 0.3 });
await hold(400);
await say('Then the papers to hand the bank.');
await hold(300);
await typeIn(nameBox, NAME, 2);
await hold(300);
await typeIn(lenderBox, LENDER, 2);
await hold(400);
const pdfButton = tid('cma-download-pdf');
await fly(pdfButton, 1, 800, { dy: -40 });
await hold(500);
await readOut();
await paper(pdfButton, {
  must: [NAME, LENDER, '62,00,000'], all: [F.level],
  zone: (ws) => {
    const lim = ws.find((w) => w.w.includes('62,00,000'));
    if (!lim) return null;
    const near = ws.filter((w) => w.y0 > lim.y0 - 70 && w.y1 < lim.y1 + 110);
    return { y0: Math.min(...near.map((w) => w.y0)) - 8, y1: Math.max(...near.map((w) => w.y1)) + 8 };
  },
  lines: [`The CMA data as a PDF, for ${NAME}.`, `A limit of <b>${F.limit}</b>, each form tied to the next. Also in Excel.`],
});

// 9. The close: the band grows into the closing title.
await close();
const { seconds, frames } = await finish({ site: 'cma', lines: 'site/src/films/cma.json', still: true });
console.log(`FILM4: ${seconds.toFixed(2)} s, ${frames} frames at ${OUT}/cma.mp4; every figure on screen and on the paper agrees with the case's worked test.`);
void W;
