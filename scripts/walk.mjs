/**
 * The extreme-case walk (SIM0; ledger PR-6, point 5: "extreme and edge cases, every module"). Each tool is opened on
 * absurd cases (nil sales, a loss every year, a 100% loan, a ₹1,000 project and a ₹5,000 Cr one, a 30-year holiday,
 * every benchmark missed, all met at a DSCR near 50, crores beside thousands, a part-filled case), at 390 and 1440 px,
 * light and dark, and every screen is checked by machine:
 *
 *   - nothing pinned (the sliders' score) is covered by the pinned answer bar;
 *   - no line wider than the screen;
 *   - no NaN, ∞, −0, "₹-", undefined or null in the words;
 *   - no negative "largest loan";
 *   - no verdict against itself: the bar says it works while a benchmark is missed;
 *   - no offer that cannot change the result: each "Use this" changes the answer, or it should not be offered;
 *   - no script error.
 *
 * Screenshots go to WALK_OUT (default: walk/ under the system's temp folder) for Rahul, with walk.json of every finding.
 * Every later row walks what it touched (docs/rows/SIM.md). `npm run walk` builds nothing: run `npm run build` first.
 *   npm run walk                    the whole walk
 *   npm run walk -- moradabad 390   the cases and widths named
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './browser.mjs';
import { serveDist } from './serve-dist.mjs';
import { repReady, stepped } from './stepped.mjs';

const OUT = process.env.WALK_OUT || join(tmpdir(), 'walk');
const SEEDS = JSON.parse(await readFile(fileURLToPath(new URL('../tests/fixtures/drafts.json', import.meta.url)), 'utf8'));
const base = () => structuredClone(SEEDS.reportExample.s);
const with_ = (f) => { const s = base(); f(s); return s; };

/** The report's cases, as the page keeps them (the saved draft's state: figures as typed). Fictional, every one. */
export const REPORT_CASES = {
  typical: base(),
  // Rahul's invented case of 03-12-2026 (D-BIZ-43; docs/rows/SIM.md, SIM1a "The fixture"): every benchmark but one missed.
  moradabad: with_((s) => {
    Object.assign(s, { borrower: 'proprietor', drawings: '0', scheme: '', security: 'property', collateral: '2 Cr', utilisation: '60, 70, 80', variablePct: '60', fixedMonth: '5 L',
      fixedGrowth: '5', wcBy: 'typed', wcLimit: '50 L', wcRate: '9', sellFrom: '2027-12', years: '9', days: { stock: '30', debtors: '30', creditors: '30' },
      products: [{ name: 'Stainless steel handicrafts', units: '100', price: '25,000', unit: '' }], doc: { name: '', activity: '', address: '', lender: '', preparedBy: '' } });
    Object.assign(s.cost, { building: '50 L', machinery: '2 Cr' });
    Object.assign(s.loan, { amount: '2 Cr', ratePct: '9', disbursed: '2026-12', moratoriumMonths: '12' });
  }),
  'nil sales': with_((s) => { s.products = s.products.map((p) => ({ ...p, units: '0' })); }),
  'a loss every year': with_((s) => { s.variablePct = '97'; }),
  'a 100% loan': with_((s) => { s.loan.amount = '26 L'; }),
  '₹1,000 project': with_((s) => { Object.assign(s.cost, { building: '', machinery: '1,000' }); s.loan.amount = '500'; s.fixedMonth = '10'; s.products = [{ name: 'Tea', units: '10', price: '10', unit: '' }]; }),
  '₹5,000 Cr project': with_((s) => { Object.assign(s.cost, { building: '', machinery: '5,000 Cr' }); s.loan.amount = '3,750 Cr'; s.fixedMonth = '10 Cr'; s.products = [{ name: 'Steel', units: '5,00,000', price: '1,00,000', unit: '' }]; }),
  'a 30-year holiday': with_((s) => { s.loan.moratoriumMonths = '360'; }),
  'every benchmark met, a DSCR near 50': with_((s) => { s.loan.amount = '1 L'; s.products = s.products.map((p) => ({ ...p, units: '30,000' })); }),
  'crores beside thousands': with_((s) => { Object.assign(s.cost, { building: '5,000', machinery: '50 Cr' }); s.loan.amount = '10 L'; s.products = [{ name: 'Rice', units: '10,00,000', price: '60', unit: '' }]; }),
  'part-filled': with_((s) => { s.loan.amount = ''; s.variablePct = ''; }),
  'a 3,000-year loan': with_((s) => { s.years = '3,000'; }),
};

const WIDTHS = [[390, 844], [1440, 900]], SCHEMES = ['light', 'dark'];
const args = process.argv.slice(2), only = args.filter((a) => !/^\d+$/.test(a)), widths = args.filter((a) => /^\d+$/.test(a)).map(Number);
const cases = Object.entries(REPORT_CASES).filter(([k]) => !only.length || only.some((o) => k.includes(o)));

/** Runs in the page: what a reader would trip on, on the screen as it stands. */
function screen() {
  const out = [], W = innerWidth;
  const shown = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };
  const bar = [...document.querySelectorAll('[data-builder-bar]')].find(shown)?.getBoundingClientRect();
  for (const p of document.querySelectorAll('[data-pinned-score]')) {
    const r = p.getBoundingClientRect();
    if (bar && shown(p) && r.bottom > bar.top + 1 && r.top < bar.bottom) out.push(`a pinned block is covered by the answer bar: its foot at ${Math.round(r.bottom)}, the bar's top at ${Math.round(bar.top)}`);
  }
  if (document.documentElement.scrollWidth > W + 1) {
    const wide = [...document.body.querySelectorAll('*')].filter((el) => shown(el) && el.getBoundingClientRect().right > W + 1
      && ![...function* up(e) { for (; e; e = e.parentElement) yield e; }(el.parentElement)].some((a) => /auto|scroll|hidden|clip/.test(getComputedStyle(a).overflowX)));
    out.push(`the page is ${document.documentElement.scrollWidth} px wide on a ${W} px screen: ${wide.slice(0, 3).map((e) => `${e.tagName.toLowerCase()}${e.dataset.testid ? `[${e.dataset.testid}]` : ''} "${(e.textContent ?? '').trim().slice(0, 30)}"`).join(', ')}`);
  }
  const text = document.querySelector('main')?.innerText ?? document.body.innerText;
  for (const [re, what] of [[/\bNaN\b/, 'NaN'], [/Infinity|∞/, '∞'], [/(^|[\s(₹])[−-]0(?![\d.,])/m, '−0'], [/₹\s?[−-]/, '₹-'], [/\bundefined\b/, 'undefined'], [/\bnull\b/, 'null']]) {
    const m = text.match(re);
    if (m) out.push(`"${what}" on the screen: …${text.slice(Math.max(0, m.index - 50), m.index + 30).replace(/\s+/g, ' ')}…`);
  }
  const carry = document.querySelector('[data-testid="rep-carry-line"]')?.textContent ?? '';
  if (/[−-]\s?₹?\s?\d|₹\s?[−-]/.test(carry)) out.push(`a negative largest loan: "${carry.trim().slice(0, 90)}"`);
  const said = document.querySelector('[data-testid="rep-answer-bar"]')?.textContent ?? '';
  if (/^Works/.test(said.trim()) && document.querySelector('[data-testid="rep-misses"]')) out.push(`the bar says "${said.trim().slice(0, 40)}" while a benchmark is missed`);
  return out;
}

const { BASE, server } = await serveDist();
const browser = await launch();
await mkdir(OUT, { recursive: true });
const found = [];
const slug = (k) => k.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase();
for (const [name, s] of cases) for (const [w, h] of WIDTHS.filter(([x]) => !widths.length || widths.includes(x))) for (const scheme of SCHEMES) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme });
  const draft = JSON.stringify({ ...SEEDS.reportExample, s });
  await ctx.addInitScript((d) => { if (!sessionStorage.getItem('drafted')) { localStorage.setItem('draft:report:v1', d); sessionStorage.setItem('drafted', '1'); } }, draft);
  const raw = await ctx.newPage(), at = `${name}, ${w} px, ${scheme}`, say = (m) => found.push({ tool: 'project report', case: name, width: w, scheme, finding: m });
  raw.on('pageerror', (e) => say(`script error: ${e.message}`));
  raw.on('console', (m) => { if (m.type() === 'error') say(`console error: ${m.text().slice(0, 160)}`); });
  try {
    await raw.goto(`${BASE}/project-report/`, { waitUntil: 'networkidle' });
    // The page opens on the form itself, the draft's answers in it (MODE3, ledger UX-24.1): no first screen to pass.
    await repReady(raw);
    const page = stepped(raw);
    for (let k = 0; k < 8 && (await raw.locator('[data-builder]').getAttribute('data-at')) !== 'check'; k++) {
      const next = raw.getByTestId('rep-next');
      if (!(await next.count())) break;
      await next.click();
    }
    await raw.waitForTimeout(300);
    const file = `${slug(name)}-${w}-${scheme}`;
    (await raw.evaluate(screen)).forEach((m) => say(`at the check: ${m}`));
    await raw.screenshot({ path: join(OUT, `${file}-check.png`) });
    if (await raw.getByTestId('rep-levers').count()) {
      await page.getByTestId('rep-levers').click();
      const slider = raw.locator('#rep-slider-sales');
      if (await slider.count()) {
        await raw.focus('#rep-slider-sales');
        await raw.keyboard.press('ArrowRight');
        await raw.waitForTimeout(400);
        (await raw.evaluate(screen)).forEach((m) => say(`with a slider moved: ${m}`));
        await raw.screenshot({ path: join(OUT, `${file}-sliders.png`) });
      }
      await page.getByTestId('rep-levers').click();
    }
    // Each offer in Make it work changes the answer, or it should not be on the screen (one width, one scheme is enough).
    if (w === 390 && scheme === 'light') {
      const uses = raw.locator('[data-testid^="rep-work-use-"]:not([data-testid="rep-work-use-cannot"]), [data-testid^="rep-way-use-"]');
      const n = await uses.count();
      for (let i = 0; i < n; i++) {
        const b = uses.nth(i), id = await b.getAttribute('data-testid');
        if (!(await b.isVisible())) continue;
        const was = await raw.getByTestId('rep-answer-bar').textContent();
        await b.click();
        await raw.waitForTimeout(250);
        const now = await raw.getByTestId('rep-answer-bar').textContent();
        if (now === was) say(`"${id}" was used and the answer did not change: "${was.trim().slice(0, 80)}"`);
        if (await raw.getByTestId('rep-undo').count()) await raw.getByTestId('rep-undo').click();
        await raw.waitForTimeout(150);
      }
    }
  } catch (e) { say(`the walk could not finish: ${String(e.message).split('\n')[0]}`); }
  console.log(`${at}: ${found.filter((f) => f.case === name && f.width === w && f.scheme === scheme).length} found`);
  await ctx.close();
}
await browser.close();
server.close();
await writeFile(join(OUT, 'walk.json'), JSON.stringify(found, null, 1));
const one = new Map();
for (const f of found) { const k = `${f.case}: ${f.finding.replace(/\d+ px/g, 'n px')}`; one.set(k, [...(one.get(k) ?? []), `${f.width} ${f.scheme}`]); }
console.log(`\nThe walk: ${cases.length} cases, ${found.length} findings, ${one.size} distinct. Screenshots and walk.json in ${OUT}`);
for (const [k, where] of one) console.log(`- ${k} (${where.join('; ')})`);
process.exitCode = found.length ? 1 : 0;
