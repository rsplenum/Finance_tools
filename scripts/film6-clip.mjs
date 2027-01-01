/**
 * FILM6: the repayment schedule's film (D-UX-390, D-UX-394), made FILM1c's way (`scripts/film-rig.mjs`): the live page
 * at `/repayment-schedule/`, one case typed as a person would, a camera over the real page, one plain line at a time.
 *
 * The case (case R on the map, `docs/twins.json`): a shop borrows ₹10 lakh at 12% a year, 18 months in all, the first
 * 6 a holiday whose interest is added to the loan, an instalment every month; first as an EMI, then as equal principal.
 * Every figure in the band is the map's (`say`), which `tests/map.test.ts` holds to the engine, and the run stops
 * unless the page shows each one as the band says it (rule 12).
 *
 *   npm run build && node scripts/film6-clip.mjs <out-dir> [--site]
 *   --site also writes site/public/film/schedule.webm and .mp4 and the lines, site/src/films/schedule.json.
 *   FILM_CUTS=list lists the frames that cut a line or a box (point 14) instead of stopping at the first.
 */
import { openFilm, HP } from './film-rig.mjs';
import { say as fig } from './figures.mjs';

const OUT = process.argv[2];
if (!OUT) throw new Error('Usage: node scripts/film6-clip.mjs <out-dir> [--site]');
const rs = (id) => `₹${fig(id)}`;
const F = {
  added: rs('case-r.added'), emi: rs('case-r.emi'), emiLast: rs('case-r.emi-last'), interest: rs('case-r.interest'),
  first: rs('case-r.ep-first'), last: rs('case-r.ep-last'), less: rs('case-r.ep-less'),
};

const f = await openFilm({ out: OUT, clip: 'film6-clip', path: '/repayment-schedule/', time: '2026-11-30T10:00:00+05:30' });
const { p, hold, fly, press, type, say, land, readOut, must } = f;
const field = (id) => p.locator(`#${id}`);
const holds = (id, value, readBack) => async () => (await field(id).inputValue()) === value
  && (!readBack || (await p.locator('main').innerText()).includes(readBack));
const ans = p.locator('#answer');

// The open: the case in two lines over the page, then the page.
await f.open(['A shop borrows <b>₹10 lakh</b> at <b>12%</b>.', 'Nothing to pay for the first six months.']);
await say('How is it repaid? This page shows every instalment.');
await hold(600);
await readOut();

// The facts, typed into the page's own boxes; each figure lands in the band once its box holds it.
await fly(field('fld-amount'), 1, 900, { dy: 60 });
await hold(300);
await say('<b class="later">₹10 lakh</b> at <b class="later">12%</b> a year.');
await type('10 L', 4, field('fld-amount'));
await land(holds('fld-amount', '10 L', '10,00,000'));
// The read-back under the box re-lays the page: the camera leaves at once, never resting across the next box.
await fly(field('fld-rate'), 1, 600, { dy: 60 });
await type('12', 5, field('fld-rate'));
await land(holds('fld-rate', '12'));
await readOut();

await fly(field('fld-tenure'), 1, 700, { dy: 40 });
await say('<b class="later">18 months</b> in all, the first <b class="later">6</b> a holiday.');
await type('18', 5, field('fld-tenure'));
await land(holds('fld-tenure', '18', '18 months'));
await hold(400);
await type('6', 5, field('fld-holiday'));
await land(holds('fld-holiday', '6', '6 months'));
await readOut();

const added = p.locator('#fld-holidayInterest-added');
await fly(added, 1, 700, { dy: 30 });
await say('Its interest is added to the loan; an instalment every month.');
await press(added);
await hold(500);
await press(field('fld-every'));
await field('fld-every').selectOption('1');
await hold(600);
await readOut();

// A retake needs this walk redrawn: since UX-124 the types sit in the closed library behind "You know the type" (#door-own, then library-level).
// The kinds: EMI first, then the camera runs down the eight shapes on its way to the answer.
const emi = p.locator('#fld-kind-emi');
await fly(emi, 1, 800, { fy: 0, dy: 150 });
await say('Eight ways to repay, each drawn as it runs. First, an EMI.');
await hold(600);
await press(emi);
await hold(900);
await fly(p.getByTestId('kind-chosen'), 1, 3200, { fy: 1, dy: -150 }); // POL7: the chosen way stands alone
await hold(400);
await readOut();

// The answer as an EMI.
await must([F.added, `${F.emi} per month for 11 months, then ${F.emiLast}`, F.interest], 'The EMI');
await fly(ans, 1, 1400, { fy: 0, dy: 150, dip: 0.15 });
await say(`The holiday adds <b>${F.added}</b> to the loan.`);
await hold(400);
await readOut();
await say(`Then <b>${F.emi}</b> a month; the last <b>${F.emiLast}</b>.`);
await readOut();
await fly(p.getByTestId('life-cost'), 1, 700);
await say(`<b>${F.interest}</b> of interest in all.`);
await readOut();

// The loan's life: a finger runs along the chart, and the reading above it says each month what is paid and still owed.
const life = p.getByTestId('life');
await fly(p.getByTestId('life-reading'), 1, 1000, { fy: 0, dy: 188 });
await say('Any month: what is paid, and what is still owed.');
await hold(700);
{
  const n = Number(await life.getAttribute('aria-valuemax'));
  const at = async (k) => { const r = await life.boundingBox(); return { x: r.x + ((k + 0.5) / n) * r.width, y: r.y + r.height * 0.55 }; };
  const from = await at(6), to = await at(12);
  if (from.y > HP - 6) throw new Error('The chart is below the film: frame it first.');
  const touch = (x, y, o) => p.evaluate(([x, y, o]) => { const d = document.getElementById('film-touch'); d.style.left = `${x}px`; d.style.top = `${y}px`; d.style.opacity = String(o); }, [x, y, o]);
  await touch(from.x, from.y, 1); await p.mouse.move(from.x, from.y); await p.mouse.down(); await hold(300);
  for (let i = 1; i <= 45; i++) { const t = i / 45, x = from.x + (to.x - from.x) * t; await p.mouse.move(x, from.y); await touch(x, from.y, 1); await f.step(); }
  await p.mouse.up(); await hold(300); await touch(to.x, to.y, 0);
}
if (!/^Month 13\b/.test(await p.getByTestId('life-reading').innerText())) throw new Error('The slide along the chart did not end on month 13.');
await hold(1200);
await readOut();

await fly(p.getByText('Year by year', { exact: true }), 1, 1000, { fy: 0, dy: 120 });
await say('And year by year.');
await hold(800);
await readOut();

// Equal principal: back up to the kinds, then the answer again.
await press(p.getByTestId('kind-change'));
const ep = p.locator('#fld-kind-equal-principal');
await fly(ep, 1, 1600, { dip: 0.25 });
await say('Now the same loan as equal principal.');
await hold(400);
await press(ep);
await hold(800);
await readOut();
await must([`${F.first} at first, falling to ${F.last} at the last`, `${F.less} less interest than an EMI on this loan (${F.interest})`], 'Equal principal');
await fly(ans, 1, 1600, { fy: 0, dy: 150, dip: 0.25 });
await say(`<b>${F.first}</b> at first, falling to <b>${F.last}</b>.`);
await readOut();
await say(`<b>${F.less}</b> less interest than the EMI.`);
await readOut();

// The paper: the page's own PDF, held on film, a close-up on its schedule.
const pdf = p.getByTestId('schedule-download-pdf');
await fly(pdf, 1, 1200, { dy: -40 });
await say('And the paper for the bank, in one press.');
await hold(500);
await readOut();
await f.paper(pdf, {
  must: [F.first, F.last], all: ['Month 18'],
  zone: (w) => {
    // The loan's facts from its instalments to the interest against an EMI: the figures the film has said.
    const row = (word) => w.find((x) => x.w === word), from = row('Instalments'), to = row('Against');
    return from && to && { y0: from.y0 - 4, y1: to.y1 + 14 };
  },
  lines: ['The schedule as a PDF, ready for the bank.', 'Each instalment, and the interest against an EMI.'],
});

await f.close();
const r = await f.finish({ site: 'schedule', lines: 'site/src/films/schedule.json' });
console.log(`FILM6 clip: ${r.seconds.toFixed(2)} s, ${r.frames} frames at ${OUT}/film6-clip.mp4; every figure in the band is on the page as the map gives it.`);
