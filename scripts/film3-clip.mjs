/**
 * FILM3: the estimate's film (D-UX-394), made FILM1c's way (`scripts/film-rig.mjs`): the live page at `/estimate/`, one
 * case answered as a person would, a camera over the real page, one plain line at a time. One idea: what the work will
 * cost, trade by trade, before anyone quotes.
 *
 * The case (the home's estimate case on the map, `docs/twins.json`; `site/src/home/story.ts`): a 2 BHK flat in Pune,
 * 1,000 sq ft, renovated at Standard; then, for a budget of 12 lakh, the two bedrooms at Basic. Every figure in the band
 * is the map's (`say`), which `tests/map.test.ts` holds to the engine, and the run stops unless the page shows each one
 * as the band says it (rules 12 and 15). The rig stops on any frame or paper page on film that says "architect" (rule 21).
 *
 *   npm run build && node scripts/film3-clip.mjs <out-dir> [--site]
 *   --site also writes site/public/film/estimate.webm, .mp4 and .jpg and the lines, site/src/films/estimate.json.
 *   FILM_CUTS=list lists the frames that cut a line or a box (point 14) instead of stopping at the first.
 */
import { openFilm, HP } from './film-rig.mjs';
import { say as fig, figure } from './figures.mjs';

const OUT = process.argv[2];
if (!OUT) throw new Error('Usage: node scripts/film3-clip.mjs <out-dir> [--site]');
const total = figure('home-estimate.total').value;
const F = {
  about: `₹${(total / 1e5).toFixed(1)} lakh`, // the page's own rounding of the headline: "about ₹12.5 lakh"
  exact: `₹${fig('home-estimate.total')}`, sqft: `₹${fig('home-estimate.sqft')}`, fixed: `₹${fig('home-estimate.fixed')}`,
};
const CASE = { area: '1000', owner: 'Meera Joshi', address: 'Flat 4, Kothrud, Pune' }; // fictional (rule 15)

const f = await openFilm({
  out: OUT, clip: 'film3-clip', path: '/estimate/', time: '2026-11-30T10:00:00+05:30',
  // Off film: the door's Simple button, so the film opens on the first of its questions.
  preroll: async ({ p }) => { await p.getByTestId('start').click(); await p.waitForTimeout(900); },
});
const { p, hold, fly, press, type, say, land, readOut, must, choose, top, where, saw, seen } = f;
const id = (x) => p.getByTestId(x);

// 1. The open: the case over its first question, which shrinks into the band.
await top();
saw(await where());
const asked = seen[0]?.[1];
if (asked !== 6) throw new Error(`The first screen does not count six questions ("${await where()}").`);
// Its letters ÷ 15 s + 1 s: the two lines, 64 letters, held 5.3 s with the shrink into the band.
await f.open(['A <b>2 BHK</b> flat in Pune.', 'What will it cost, before anyone quotes?'], 4900, { later: 900 });
await say('Six plain questions. A flat in Pune, to renovate.');
await hold(600);
await choose(id('ask-choice-renovate'));
await hold(700);
await choose(id('ask-choice-flat'));
await hold(700);
await choose(id('ask-choice-pune'));
await hold(300);
await readOut();

// 2. Its size, typed key by key; the figure lands once the box holds it. Then two bedrooms and the finish.
await say('<b class="later">1,000 sq ft</b> of carpet, two bedrooms.');
await hold(400);
await type(CASE.area, 5, p.locator('#ask-area'));
await land(async () => (await p.locator('#ask-area').inputValue()).replace(/\D/g, '') === CASE.area);
await hold(500);
await choose(id('ask-next'));
await hold(500);
await choose(id('ask-choice-2'));
await hold(300);
await readOut();
await say('Finished at Standard, the middle of five levels.');
await hold(900);
const reading = id('reading-total');
await choose(id('ask-choice-2'), async () => { await reading.waitFor(); await fly(reading, 1, 0, { fy: 0, dy: 150 }); });
const missed = Array.from({ length: asked }, (_, k) => k + 1).filter((n) => !seen.some(([at, of]) => at === n && of === asked));
if (missed.length) throw new Error(`The film skips question ${missed.join(', ')} of ${asked}.`);

// 3. The answer, before anyone quotes.
await must([`about ${F.about}`, `${F.sqft} a sq ft`], 'The estimate');
await hold(400);
await readOut();
await say(`About <b>${F.about}</b>: <b>${F.sqft}</b> a sq ft.`);
await readOut();

// 4. Trade by trade: the camera runs down the bars, largest first.
const bars = id('est-picture');
const order = (await bars.innerText()).split('\n').map((x) => x.trim()).filter((x) => /^[A-Z][a-z]/.test(x));
if (!/^Kitchen/.test(order[1] ?? order[0])) throw new Error(`The bars do not start with the kitchen: ${order.slice(0, 4).join(', ')}.`);
await fly(bars, 1, 1300, { fy: 0, dy: 160 });
await say('Trade by trade: the kitchen first, then doors and windows.');
await hold(1200);
await fly(bars, 1, 2600, { fy: 1, dy: -160 });
await readOut();

// 5. The five levels, section by section.
const compare = p.locator('#est-compare > summary');
await fly(compare, 1, 1100, { dy: -60 });
await say('Every section at each of the five levels.');
await hold(400);
await press(compare);
await hold(120); // the section opens under the camera: leave at once, never resting across its new lines
await fly(p.locator('#est-compare'), 1, 1500, { fy: 0.55 });
await readOut();

// 6. What it assumed, drawn: the rooms to scale, with their doors and windows.
const assumed = p.locator('#est-assumed > summary');
await fly(assumed, 1, 1300, { dip: 0.12 });
await say('And what it assumed, drawn: the rooms, doors and windows.');
await hold(400);
await press(assumed);
await hold(800);
await fly(id('est-drawn'), 1, 1500, { fy: 0.25 });
await hold(1200);
await readOut();

// 7. A budget of 12 lakh: Professional, room by room, the two bedrooms at Basic.
const toPro = id('to-pro');
await fly(toPro, 1, 1700, { dip: 0.2 });
await say('A budget of <b>₹12 lakh</b>? Go room by room.');
await hold(500);
await press(toPro); // the page becomes Professional under the camera: it leaves on the same frame
const rooms = p.locator('details[data-testid=pl-rooms]');
await fly(rooms.locator('summary').first(), 1, 900, { fy: 0, dy: HP / 2 - 60 });
await readOut();
if (!(await rooms.evaluate((d) => d.open))) { await press(rooms.locator('summary').first()); await hold(700); }
await say('The two bedrooms at Basic.');
for (const room of ['bedroom-1', 'bedroom-2']) {
  const more = id(`pl-room-more-${room}`);
  await fly(more, 1, 900, { dy: 40 });
  await hold(300);
  if (!(await more.evaluate((d) => d.open))) await press(more.locator('summary').first());
  // Opened, the room grows under the camera: it moves on the same frame, to the level.
  const pick = p.locator(`#fld-roomlevel-${room}`);
  await fly(pick, 1, 600, { dy: 20 });
  await hold(300);
  await press(pick);
  await pick.selectOption('1');
  await hold(200);
  // The level re-lays the rows under it: the camera settles again, its edges back between lines.
  await fly(pick, 1, 400, { dy: 20 });
  await hold(300);
}
await readOut();
await must([F.fixed.slice(1)], 'The two bedrooms at Basic');
const exact = p.getByText(F.fixed.slice(1), { exact: false }).first();
await fly(exact, 1, 1400, { dip: 0.15, dy: 40 });
await say(`Now <b>${F.fixed}</b>, inside the budget.`);
await readOut();

// 8. The paper: the owner and the address, then the page's own PDF, held on film, a close-up on its total. The hint
// under "Prepared by" names the professional who may adopt the estimate, an engineer or an architect: fine on the site,
// never on film (rule 21). So the frame stops above it while the owner and address are typed, and the camera passes it
// under a held frame that slides up, as a thumb flicks a phone; it lands below the hint, on the PDF button.
const flick = async (to, o) => {
  const hide = (v) => p.evaluate((v) => { for (const x of ['film-band', 'film-glow', 'film-touch']) document.getElementById(x).style.visibility = v; }, v);
  const flat = await hide('hidden').then(() => p.screenshot({ type: 'png' })).finally(() => hide(''));
  await p.evaluate((src) => new Promise((res) => {
    const i = Object.assign(document.createElement('img'), { id: 'film-held', src });
    Object.assign(i.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', zIndex: '2147483644', pointerEvents: 'none', boxShadow: '0 12px 28px rgb(0 0 0/.14)' });
    i.onload = res; document.documentElement.append(i);
  }), `data:image/png;base64,${flat.toString('base64')}`);
  await fly(to, 1, 0, o);
  await f.step();
  await p.evaluate(() => {
    const o = { duration: 620, easing: 'cubic-bezier(.65,0,.35,1)' };
    const i = document.getElementById('film-held');
    i.animate([{ transform: 'none' }, { transform: 'translateY(-104%)' }], { ...o, fill: 'forwards' }).onfinish = () => i.remove();
  });
  await hold(700);
};
const lender = p.locator('label[for=fld-pl-lender]');
await flick(lender, { fy: 0, dy: -HP / 2 - 24 });
await say('The owner and the address, for the paper.');
await hold(400);
await type(CASE.owner, 2, p.locator('#fld-pl-owner'));
await hold(300);
await type(CASE.address, 2, p.locator('#fld-pl-property'));
await hold(300);
await readOut();
await flick(id('pl-doc-status'), { fy: 0, dy: HP / 2 - 14, snap: false });
const pdf = id('pl-download-pdf');
await hold(500);
await f.paper(pdf, {
  must: [F.fixed.slice(1)], shown: 'first',
  // The page on film stops above its signature line, which names who may adopt the estimate (rule 21: never on film).
  upto: (w) => {
    const sign = w.find((x) => x.w === 'adopts');
    if (!sign) throw new Error('The paper\'s first page has no signature line to stop above.');
    return sign.y0 - 14;
  },
  zone: (w) => {
    // The total in figures and in words: the line that holds it and the two below.
    // As wide as the words on the page, never its margins: a closer close-up, no line cut at either side.
    const at = w.find((x) => x.w.includes(F.fixed.slice(1)));
    const x0 = Math.min(...w.map((x) => x.x0)) - 8, x1 = Math.max(...w.map((x) => x.x1)) + 8;
    return at && { y0: at.y0 - 26, y1: at.y1 + 30, x0, x1 };
  },
  lines: ['The estimate as a PDF, every line priced.', 'The total, in figures and in words.'],
});

await f.close();
const r = await f.finish({ site: 'estimate', lines: 'site/src/films/estimate.json', still: true });
console.log(`FILM3 clip: ${r.seconds.toFixed(2)} s, ${r.frames} frames at ${OUT}/film3-clip.mp4; questions seen ${seen.map(([a]) => a).join(',')} of ${asked}; every figure in the band is on the page as the map gives it.`);
