/**
 * The journeys (FLOW2; Rahul, 04-12-2026, ledger UX-9.7: "is there a way for you to do these journeys a 100 times with
 * different cases and see where the UI breaks"). A robot uses every tool as a reader would, both ways in (Simple and
 * Professional), at 390 and 1440 px, hundreds of times: each journey is a seeded run of taps and typed answers (plain,
 * extreme and messy ones), and after every step the screen is held against the flow's rules (`site/src/worked/Flow.tsx`,
 * `docs/DESIGN.md`, "The flow's rules"):
 *
 *   map      every screen says where it stands: one `[data-flow]` mark;
 *   switch   past the first screen, Simple | Professional is on the screen, once; on arriving, in view and not under the top bar;
 *   turn     a tap on the switch changes the way, never leaves a dead page, and there and back keeps the answers;
 *            on a tool that is one form from the first paint (the project report, MODE3, ledger UX-24) the switch is
 *            on the first screen, in view, and a tap on it keeps the head in hand;
 *   early    while the figures wait on answers, no way to the report and nothing "filled in" or "how it adds up";
 *   home     a way home on every screen;
 *   wide     nothing wider than the screen;
 *   title    one main heading, as a screen reader reads it (an sr-only h1 counts);
 *   words    no NaN, undefined, Infinity or [object Object] in the words;
 *   silent   a Next that refuses an answer says why;
 *   error    no script error.
 *
 * It builds nothing: `npm run build` first. Findings print one line each, the same fault once with how often it was
 * met and the first journey that met it; `journeys.json` and a picture of each (the window as the reader sees it,
 * never the whole page stitched) go to JOURNEYS_OUT (default: journeys/ under the system's temp folder).
 *   npm run journeys                       every tool, both ways, both widths, 13 journeys each (208)
 *   npm run journeys -- n=3                3 each
 *   npm run journeys -- dscr pro 390 seed=7   one journey again, as a finding names it
 * Exit 1 on any finding.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { launch } from './browser.mjs';
import { serveDist } from './serve-dist.mjs';

const OUT = process.env.JOURNEYS_OUT || join(tmpdir(), 'journeys');
// A tool's page, and its first screen's two buttons. The project report, the DSCR and the estimate have no first screen
// (MODE3, ledger UX-24.1; MODE4; MODE4b): each opens on its form in Simple, and a Professional journey starts as a reader would, by the switch at the top of the form.
const TOOLS = { dscr: ['/dscr/'], report: ['/project-report/'], estimate: ['/estimate/'], cma: ['/cma/'] };
const oneForm = (tool) => TOOLS[tool].length === 1;
const WIDTHS = { 390: 844, 1440: 900 };
const STEPS = 28;

const args = process.argv.slice(2), pick = (all) => { const got = args.filter((a) => all.includes(a)); return got.length ? got : all; };
const num = (k, d) => { const a = args.find((x) => x.startsWith(`${k}=`)); return a ? Number(a.slice(k.length + 1)) : d; };
const tools = pick(Object.keys(TOOLS)), ways = pick(['simple', 'pro']), widths = pick(Object.keys(WIDTHS)), only = num('seed'), each = num('n', 13);

/** A seeded dice: the same seed walks the same journey. */
const dice = (seed) => { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const VALUES = {
  plain: { n: ['5', '12', '60', '8.5', '1200', '25000', '5 L', '12,50,000', '40 L', '1.5 Cr'], t: ['Asha Stores', 'Box making', 'Pune'], m: ['04-2027', '10-2028'] },
  extreme: { n: ['0', '1', '100', '0.01', '99,99,99,99,999', '5000 Cr', '999'], t: ['A', 'Shri Ganesh Corrugated Box and Packaging Industries Private Limited, Unit 2, Phase 3'.repeat(2)], m: ['01-2026', '12-2099'] },
  messy: { n: ['-5', 'abc', '', '1e9', '  7  ', '१२', '5,,0', '12.5.6'], t: ['', '<b>x</b> & "q"', '🏠'], m: ['13-2027', '4/27', ''] },
};

/** What stands on the screen, read in the page: the place, the switch, what the rules look for. */
const look = (page) => page.evaluate(() => {
  const vis = (el) => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return r.width > 1 && r.height > 1 && cs.visibility !== 'hidden' && cs.display !== 'none' && !el.closest('[hidden]'); };
  // A heading a screen reader reads (FIND6): every tool's h1 is sr-only, 1 px by 1 px, the step's question the visible h2,
  // so the main heading is counted by what is read out, page-wide, never by its size on the screen.
  const read = (el) => { const cs = getComputedStyle(el); return cs.visibility !== 'hidden' && cs.display !== 'none' && !el.closest('[hidden], [aria-hidden="true"], [inert]'); };
  const text = (el) => (el.innerText || el.textContent || '').trim().replace(/\s+/g, ' ');
  const sheet = [...document.querySelectorAll('dialog[open], [aria-modal="true"]:not([data-testid="ask"])')].pop(), ask = document.querySelector('section[data-testid="ask"][role="dialog"]');
  const scope = sheet ?? ask ?? document.querySelector('main') ?? document.body, all = (q, root = scope) => [...root.querySelectorAll(q)].filter(vis);
  const marks = [...document.querySelectorAll('[data-flow]')], m = marks[0]?.dataset;
  // In view: inside the window, and the thing the reader's finger would meet there (never under the pinned top bar).
  const inView = (el) => { const r = el.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) return false; const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!hit && el.contains(hit); };
  const sw = all('[data-mode-switch]');
  const early = [...all('[data-flow-report]'), ...all('[data-flow-working]'), ...all('button, a[href]').filter((b) => /^(get the report|download\b|print$)/i.test(text(b)))];
  const words = text(scope).match(/\bNaN\b|\bundefined\b|\bInfinity\b|\[object Object\]|₹-/);
  return {
    marks: marks.length, at: m?.flowAt, way: m?.flowWay, left: m ? Number(m.flowLeft) : undefined, sheet: !!sheet,
    step: ask?.dataset.step ?? document.querySelector('[data-builder]')?.dataset.at ?? document.querySelector('nav[data-steps] [aria-current="step"]')?.dataset.testid?.replace(/^dscr-head-/, '') ?? '',
    switches: sw.length, switchSeen: sw.length > 0 && inView(sw[0]), switchAt: sw[0] ? Math.round(sw[0].getBoundingClientRect().top) : undefined,
    early: [...new Set(early.map((e) => e.dataset.testid || text(e).slice(0, 40)))],
    home: all('a[href="/"]', ask ?? document).length > 0,
    wide: Math.max(document.documentElement.scrollWidth - innerWidth, ask ? ask.scrollWidth - ask.clientWidth : 0),
    h1: [...document.querySelectorAll('h1')].filter(read).length, words: words?.[0], y: Math.round(ask ? ask.scrollTop : scrollY), focus: document.activeElement?.id || document.activeElement?.tagName,
    said: all('[role="alert"], [aria-invalid="true"], [data-testid$="-error"], [data-testid="ask-said"], .text-bad').some((e) => e.matches('[aria-invalid]') || text(e) !== ''),
  };
});

/** One step a reader might take here: what was done, in a few words, or undefined when nothing could be. */
async function act(page, s, roll, kind, way) {
  const one = (xs) => xs[Math.floor(roll() * xs.length)], id = (t) => page.getByTestId(t).first();
  const tap = async (loc, name) => { if (!(await loc.count()) || !(await loc.isVisible()) || !(await loc.isEnabled())) return undefined; await loc.click({ timeout: 2000 }).catch(() => {}); return name; };
  const valueFor = async (box) => {
    const k = await box.evaluate((el) => (el.placeholder === 'mm-yyyy' || el.type === 'month' ? 'm' : el.inputMode === 'decimal' || el.inputMode === 'numeric' || el.type === 'number' || el.type === 'range' ? 'n' : 'text' === el.type || el.tagName === 'TEXTAREA' ? 't' : 'n'));
    return one(VALUES[roll() < 0.75 ? kind : 'plain'][k]);
  };
  const fill = async (root) => {
    const boxes = root.locator('input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=file]):not([type=range]):not([disabled]):not([readonly]), textarea:not([disabled])');
    const n = await boxes.count(); if (!n) return undefined;
    const box = boxes.nth(Math.floor(roll() * n)); if (!(await box.isVisible())) return undefined;
    const v = await valueFor(box); await box.fill(v, { timeout: 2000 }).catch(() => {}); await box.press('Tab').catch(() => {});
    return `type "${v.slice(0, 16)}" in ${(await box.getAttribute('id')) ?? 'a box'}`;
  };
  const turn = () => tap(page.locator('[data-mode-switch] button[aria-pressed="false"]').first(), 'switch');
  const main = page.locator('main');
  if (s.sheet) { const d = page.locator('dialog[open], [aria-modal="true"]:not([data-testid="ask"])').last(); return roll() < 0.5 ? (await fill(d)) ?? (await page.keyboard.press('Escape'), 'Escape') : (await page.keyboard.press('Escape'), 'Escape'); }
  if (s.at === 'door') return tap(id(TOOLS[s.tool][way === 'simple' ? 1 : 2]), `door: ${way}`);
  if (s.at === 'ask' || s.at === 'edit') {
    const ask = page.locator('section[data-testid="ask"]'), r = roll();
    if (r < 0.08 && s.at === 'ask') return turn();
    if (r < 0.16) return tap(id('ask-back'), 'Back');
    if (r < 0.2) return tap(ask.locator('[data-row], [data-testid^="ask-answer"] button, [data-testid$="-row"]').first(), 'an answer given');
    if (r < 0.22) return tap(id('ask-over'), 'Start over');
    if (r < 0.27) return (await tap(id('ask-none'), 'None')) ?? (await tap(id('ask-later'), 'Later'));
    // MODE1: in Professional the questions carry their extra fields, and a way to every field on one page.
    if (r < 0.33 && s.way === 'pro') return (await tap(id('ask-form'), 'All fields on one page')) ?? (await tap(ask.locator('[data-pro-fields] button').first(), 'a Professional field'));
    const choices = ask.locator('[data-testid^="ask-choice-"]'), c = await choices.count();
    if (c) { const one = choices.nth(Math.floor(roll() * c)), done = await tap(one, `choose ${((await one.getAttribute('data-testid').catch(() => '')) ?? '').replace('ask-choice-', '')}`); await page.waitForTimeout(60); if (await id('ask-next').isVisible().catch(() => false)) await tap(id('ask-next'), 'Next'); return done; }
    const first = await fill(ask), typed = roll() < 0.35 ? (await fill(ask)) ?? first : first;
    return `${typed ?? 'nothing typed'}, ${(await tap(id('ask-next'), 'Next')) ?? 'no Next'}`;
  }
  // The form and the answer: a box filled, a choice made, a step taken, the switch, or any button a reader might press.
  const r = roll();
  if (r < 0.1) return turn();
  if (r < 0.5) { const done = await fill(main); if (done) return done; }
  if (r < 0.6) { const pick = main.locator('select:not([disabled]), input[type=radio]:not([disabled]), input[type=checkbox]:not([disabled])'), n = await pick.count();
    if (n) { const el = pick.nth(Math.floor(roll() * n)); if (await el.isVisible()) { if ((await el.evaluate((e) => e.tagName)) === 'SELECT') { const o = await el.locator('option').count(); await el.selectOption({ index: Math.floor(roll() * o) }).catch(() => {}); } else await el.click({ timeout: 2000 }).catch(() => {}); return `choose in ${(await el.getAttribute('id')) ?? (await el.getAttribute('name')) ?? 'a choice'}`; } } }
  // Any button but the ones that leave the page, pay, or hand a file.
  const buttons = main.locator('button:not([disabled]), summary'), n = await buttons.count(), order = Array.from({ length: Math.min(n, 12) }, () => Math.floor(roll() * n));
  for (const k of order) { const b = buttons.nth(k); if (!(await b.isVisible().catch(() => false))) continue;
    const name = ((await b.getAttribute('data-testid')) ?? (await b.innerText().catch(() => '')).trim().slice(0, 30)) || 'a button';
    if (/download|print|pay|share|copy|whatsapp|mail|upload|read-|file|example|sample|client/i.test(name)) continue;
    await b.click({ timeout: 2000 }).catch(() => {}); return `tap ${name}`; }
  return undefined;
}

const served = await serveDist(), browser = await launch(), found = new Map();
await mkdir(OUT, { recursive: true });
let journeys = 0, screens = 0;
const combos = []; for (const tool of tools) for (const way of ways) for (const w of widths) for (let k = 0; k < (only === undefined ? each : 1); k++) combos.push({ tool, way, w: Number(w), seed: only ?? k + 1 });

async function journey({ tool, way, w, seed }) {
  const roll = dice(seed * 7919 + tool.length * 131 + (way === 'pro' ? 17 : 0) + w), kind = ['plain', 'extreme', 'messy'][seed % 3];
  const ctx = await browser.newContext({ viewport: { width: w, height: WIDTHS[w] }, reducedMotion: 'reduce', hasTouch: w < 800 });
  await ctx.addInitScript(() => { window.print = () => {}; window.open = () => null; });
  const page = await ctx.newPage(), errors = [], trail = [];
  page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errors.push(m.text().split('\n')[0].slice(0, 160)); });
  const say = async (rule, note, s) => {
    const key = `${rule}|${tool}|${s?.way ?? way}|${s?.at ?? '?'}|${note}`, was = found.get(key);
    if (was) { was.met++; if (!was.widths.includes(w)) was.widths.push(w); return; }
    const shot = `${rule}-${tool}-${way}-${w}-${seed}-${trail.length}.png`;
    await page.screenshot({ path: join(OUT, shot) }).catch(() => {});
    found.set(key, { rule, tool, way: s?.way ?? way, at: s?.at, note, met: 1, widths: [w], again: `npm run journeys -- ${tool} ${way} ${w} seed=${seed}`, step: trail.length, trail: trail.slice(-6), shot });
  };
  await page.goto(served.BASE + TOOLS[tool][0], { waitUntil: 'networkidle' });
  let s = { ...(await look(page)), tool }, before, stuck = 0;
  if (oneForm(tool)) {
    if (s.at === 'door' || s.at === 'ask') await say('map', 'a tool that is one form opens on a first screen or a question', s);
    if (s.switches !== 1 || !s.switchSeen) await say('switch', s.switches === 1 ? `on opening, the switch is out of view or under the top bar (${s.switchAt} px from the top)` : `on opening, ${s.switches} switches on the screen`, s);
    if (way === 'pro') {
      await page.locator('[data-mode-switch] button[aria-pressed="false"]').first().click({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(140);
      const on = { ...(await look(page)), tool }; trail.push('way: pro');
      if (on.way !== 'pro') await say('turn', 'the switch to Professional changed nothing', s);
      else if (on.step !== s.step) await say('turn', `the switch moved the reader from ${s.step} to ${on.step}`, s);
      s = on;
    }
  }
  for (let i = 0; i < STEPS; i++) {
    const did = await act(page, s, roll, kind, way).catch((e) => `failed: ${String(e.message).split('\n')[0].slice(0, 80)}`);
    if (!did) { if (++stuck > 3) break; continue; }
    trail.push(did); await page.waitForTimeout(140);
    if (new URL(page.url()).pathname !== TOOLS[tool][0]) { await page.goBack({ waitUntil: 'networkidle' }).catch(() => {}); await page.waitForTimeout(100); }
    before = s; s = { ...(await look(page)), tool }; screens++;
    if (only !== undefined) console.log(`  ${String(trail.length).padStart(2)} ${did.slice(0, 60).padEnd(60)} -> ${s.at} ${s.way} left ${s.left} y ${s.y} focus ${s.focus}`);
    // On one form the way changes in place, wherever the reader stands on it: that is no arrival.
    const landed = before.at !== s.at || before.way !== s.way, came = before.at === 'door' || before.at === 'ask' || (before.way !== s.way && !oneForm(tool));
    if (s.marks !== 1) await say('map', s.marks ? 'two places marked at once' : 'a screen with no place in the flow', s);
    if (!s.sheet && s.at && s.at !== 'door' && s.at !== 'edit') {
      if (s.switches !== 1) await say('switch', s.switches ? `${s.switches} switches on one screen` : 'no Simple | Professional on this screen', s);
      else if (landed && came && !s.switchSeen) await say('switch', `on arriving, the switch is out of view or under the top bar (${s.switchAt} px from the top)`, s);
    }
    if (did === 'switch') {
      if (before.way === s.way) await say('turn', `the switch to ${before.way === 'simple' ? 'Professional' : 'Simple'} changed nothing`, before);
      else if (s.at === 'door') await say('turn', 'the switch led back to the first screen', before);
      else if (oneForm(tool) && before.step !== s.step) await say('turn', `the switch moved the reader from ${before.step} to ${s.step}`, before);
      else if (!oneForm(tool) && s.way === 'simple' && s.left > 0 && s.at !== 'ask') await say('turn', `to Simple with ${s.left > 1 ? 'answers' : 'an answer'} still open, and no question asked`, s);
      else {
        // There and back: the answers are kept, so the count the figures wait on is what it was. Held where the reader
        // is back on the screen they left: on a question the switch turns in place (MODE1), and a question counts
        // the questions left, not the form's fields.
        await page.locator('[data-mode-switch] button[aria-pressed="false"]').first().click({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(140);
        const back = { ...(await look(page)), tool }; trail.push('switch back');
        if (back.way === before.way && back.at === before.at && before.at !== 'ask' && back.left !== before.left) await say('turn', `there and back changed what is left (${before.left} before, ${back.left} after)`, before);
        s = back;
      }
    }
    if (s.left > 0 && s.early.length) await say('early', `shows before the figures stand: ${s.early.join(', ')}`, s);
    if (!s.home) await say('home', 'no way home on this screen', s);
    if (s.wide > 1) await say('wide', `wider than the screen by ${s.wide} px`, s);
    if (!s.sheet && s.h1 !== 1) await say('title', `${s.h1} main headings`, s);
    if (s.words) await say('words', `"${s.words}" in the words`, s);
    if (/, Next$/.test(did) && !landed && before.step === s.step && !s.said) await say('silent', `Next refused the answer and said nothing (${s.step || 'a question'})`, s);
    for (const e of errors.splice(0)) await say('error', e.slice(0, 120), s);
  }
  journeys++; await ctx.close();
}
// Four at a time: the journeys share nothing. A journey that hangs or throws (a page that died) is named and left: it
// never holds the run, and never counts as walked.
const lost = [];
const guarded = (c) => { let t; return Promise.race([journey(c), new Promise((_, no) => { t = setTimeout(() => no(new Error('no end in 90 s')), 90000); })])
  .catch((e) => { lost.push(`${c.tool} ${c.way} ${c.w} seed=${c.seed}: ${String(e.message).split('\n')[0].slice(0, 80)}`); }).finally(() => clearTimeout(t)); };
for (let i = 0; i < combos.length; i += 4) { await Promise.all(combos.slice(i, i + 4).map(guarded)); if ((i + 4) % 52 === 0) console.error(`${Math.min(i + 4, combos.length)} of ${combos.length}`); }
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 5000))]); served.server.close();

const list = [...found.values()].sort((a, b) => a.rule.localeCompare(b.rule) || a.tool.localeCompare(b.tool) || b.met - a.met);
await writeFile(join(OUT, 'journeys.json'), JSON.stringify({ journeys, screens, findings: list }, null, 1));
for (const f of list) console.log(`${f.rule.padEnd(7)} ${f.tool.padEnd(8)} ${f.way.padEnd(6)} ${String(f.at ?? '?').padEnd(6)} ×${String(f.met).padEnd(4)} ${f.widths.join('+').padEnd(8)} ${f.note}  [${f.again}]`);
console.log(`journeys: ${journeys} walked, ${screens} screens held against the rules, ${list.length} ${list.length === 1 ? 'finding' : 'findings'}${list.length ? ` (pictures and journeys.json in ${OUT})` : ''}.`);
for (const l of lost) console.log(`not walked: ${l}`);
process.exit(list.length || lost.length ? 1 : 0);
