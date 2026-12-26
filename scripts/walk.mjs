/**
 * The extreme-case walk (SIM0, SIM0b; ledger PR-6, point 5: "extreme and edge cases, every module"). Each tool is opened
 * on absurd cases (nil sales, a loss every year, a 100% loan, a ₹1,000 case and a ₹5,000 Cr one, a 30-year holiday,
 * every benchmark missed, all met at a DSCR near 50, crores beside thousands, a part-filled case), at 390 and 1440 px,
 * light and dark, and every screen is checked by machine:
 *
 *   - nothing pinned (the sliders' score) is covered by the pinned answer bar;
 *   - no line wider than the screen;
 *   - no NaN, ∞, −0, "₹-", undefined or null in the words;
 *   - no negative "largest loan" (the report's carry line, the eligibility's largest loan);
 *   - no verdict against itself: the bar says it works while a benchmark is missed;
 *   - each arrangement and way to repay is taken when tapped, and "As planned" brings the figures back (the report);
 *   - no script error.
 *
 * Each case goes in as the tool keeps a borrower's draft on the device (the page's own store, read back by Carry on),
 * built from the tool's tested worked case in tests/fixtures/drafts.json (tests/draft-seeds.ts). The walk is a tool, not
 * a gate (D-TECH-141): Rahul reads its screenshots by eye.
 *
 * Screenshots go to WALK_OUT (default: walk/ under the system's temp folder) for Rahul, with walk.json of every finding.
 * Every later row walks what it touched (docs/rows/SIM.md). `npm run walk` builds nothing: run `npm run build` first.
 *   npm run walk                       the whole walk
 *   npm run walk -- dscr 390           the tools or cases named, at the widths named
 *   npm run walk -- moradabad          a case by (part of) its name
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './browser.mjs';
import { serveDist } from './serve-dist.mjs';

const OUT = process.env.WALK_OUT || join(tmpdir(), 'walk');
const SEEDS = JSON.parse(await readFile(fileURLToPath(new URL('../tests/fixtures/drafts.json', import.meta.url)), 'utf8'));
const variant = (seed) => (f) => { const s = structuredClone(seed); f(s); return s; };

/** Every whole-rupee figure (Indian digit groups) in a state times `num / den`, exactly, rounded down: a case at another scale. */
const scaled = (x, num, den) => {
  if (typeof x === 'string' && /^-?[\d,]+$/.test(x) && /\d/.test(x)) {
    const n = (BigInt(x.replace(/,/g, '')) * BigInt(num)) / BigInt(den);
    return Number(n).toLocaleString('en-IN');
  }
  if (Array.isArray(x)) return x.map((v) => scaled(v, num, den));
  if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, scaled(v, num, den)]));
  return x;
};

/** The report's cases, as the page keeps them (the saved draft's state: figures as typed). Fictional, every one. */
const report = variant(SEEDS.reportExample.s);
export const REPORT_CASES = {
  typical: report(() => {}),
  // Rahul's invented case of 03-12-2026 (D-BIZ-43; docs/rows/SIM.md, SIM1a "The fixture"): every benchmark but one missed.
  moradabad: report((s) => {
    Object.assign(s, { borrower: 'proprietor', drawings: '0', scheme: '', security: 'property', collateral: '2 Cr', utilisation: '60, 70, 80', variablePct: '60', fixedMonth: '5 L',
      fixedGrowth: '5', wcBy: 'typed', wcLimit: '50 L', wcRate: '9', sellFrom: '2027-12', years: '9', days: { stock: '30', debtors: '30', creditors: '30' },
      products: [{ name: 'Stainless steel handicrafts', units: '100', price: '25,000', unit: '' }], doc: { name: '', activity: '', address: '', lender: '', preparedBy: '' } });
    Object.assign(s.cost, { building: '50 L', machinery: '2 Cr' });
    Object.assign(s.loan, { amount: '2 Cr', ratePct: '9', disbursed: '2026-12', moratoriumMonths: '12' });
  }),
  'nil sales': report((s) => { s.products = s.products.map((p) => ({ ...p, units: '0' })); }),
  'a loss every year': report((s) => { s.variablePct = '97'; }),
  'a 100% loan': report((s) => { s.loan.amount = '26 L'; }),
  '₹1,000 project': report((s) => { Object.assign(s.cost, { building: '', machinery: '1,000' }); s.loan.amount = '500'; s.fixedMonth = '10'; s.products = [{ name: 'Tea', units: '10', price: '10', unit: '' }]; }),
  '₹5,000 Cr project': report((s) => { Object.assign(s.cost, { building: '', machinery: '5,000 Cr' }); s.loan.amount = '3,750 Cr'; s.fixedMonth = '10 Cr'; s.products = [{ name: 'Steel', units: '5,00,000', price: '1,00,000', unit: '' }]; }),
  'a 30-year holiday': report((s) => { s.loan.moratoriumMonths = '360'; }),
  'every benchmark met, a DSCR near 50': report((s) => { s.loan.amount = '1 L'; s.products = s.products.map((p) => ({ ...p, units: '30,000' })); }),
  'crores beside thousands': report((s) => { Object.assign(s.cost, { building: '5,000', machinery: '50 Cr' }); s.loan.amount = '10 L'; s.products = [{ name: 'Rice', units: '10,00,000', price: '60', unit: '' }]; }),
  'part-filled': report((s) => { s.loan.amount = ''; s.variablePct = ''; }),
  'a 3,000-year loan': report((s) => { s.tenure = '36,000'; }),
};

/** The DSCR's cases: Asha Traders as typed on the plan's walk (6 L a year growing 5%, 12 L at 12% over 60 EMIs), then pushed. */
const dscr = variant(SEEDS.dscrExample.c);
export const DSCR_CASES = {
  typical: dscr(() => {}),
  'nil profit': dscr((c) => { c.s.cells.pbdit = ['0']; }),
  'a loss every year': dscr((c) => { c.s.cells.pbdit = ['-5,00,000']; }),
  'profit halving each year': dscr((c) => { c.s.rates.pbdit = '-50'; }),
  '₹1,000 loan': dscr((c) => { c.s.cells.pbdit = ['500']; c.s.loan.amount = '1,000'; }),
  '₹5,000 Cr loan': dscr((c) => { c.s.cells.pbdit = ['20,00,00,00,000']; c.s.loan.amount = '50,00,00,00,000'; }),
  'a 30-year holiday': dscr((c) => { Object.assign(c.s.loan, { moratoriumMonths: '360', tenure: '420' }); }),
  'a DSCR near 50': dscr((c) => { c.s.cells.pbdit = ['1,50,00,000']; }),
  'nil interest': dscr((c) => { c.s.loan.ratePct = '0'; }),
  'a 3,000-year loan': dscr((c) => { Object.assign(c.s.loan, { instalments: '36,000', tenure: '36,000' }); }),
  'part-filled': dscr((c) => { c.s.loan.amount = ''; c.mine = c.mine.filter((id) => id !== 'amount'); }),
};

/** The estimate's cases: home's Pune flat (1,000 sq ft, renovated), then pushed. */
const estimate = variant(SEEDS.estimateHome.s);
export const ESTIMATE_CASES = {
  typical: estimate(() => {}),
  'a 1 sq ft flat': estimate((s) => { s.area = '1'; }),
  'a 10 lakh sq ft flat': estimate((s) => { s.area = '10,00,000'; }),
  'in square metres': estimate((s) => { s.area = '93'; s.unit = 'sqm'; }),
  'part-filled': estimate((s) => { s.area = ''; }),
};

/** The CMA's cases: case K (₹3 crore of sales, three audited years, an estimate and a projection), then pushed. */
const cma = variant(SEEDS.cmaK.s);
const eachYear = (s, f) => { for (const y of Object.values(s.figures)) f(y); };
export const CMA_CASES = {
  typical: cma(() => {}),
  'nil sales': cma((s) => eachYear(s, (y) => { y.sales = '0'; })),
  'a loss every year': cma((s) => eachYear(s, (y) => { y.otherDirect = '5,00,00,000'; })),
  '₹1,000 business': cma((s) => { s.figures = scaled(s.figures, 1, 30000); s.existingLimit = '150'; }),
  '₹5,000 Cr business': cma((s) => { s.figures = scaled(s.figures, 10000, 6); s.existingLimit = scaled(s.existingLimit, 10000, 6); }),
  'crores beside thousands': cma((s) => eachYear(s, (y) => { y.sales = '5,00,00,00,000'; y.cash = '1'; })),
  'part-filled': cma((s) => { s.figures.proj.sales = ''; s.existingLimit = ''; }),
};

/** The projections' cases: case P (Meera Steels, ₹2 crore last year, ₹2.16 crore this year, 10% growth), then pushed. */
const proj = variant(SEEDS.projExample.s);
export const PROJ_CASES = {
  typical: proj(() => {}),
  'nil sales': proj((s) => { s.books.last.sales = '0'; s.estSales = '0'; }),
  'a loss every year': proj((s) => { s.books.last.materials = '3,00,00,000'; }),
  'growth of 500%': proj((s) => { s.growth = '500'; }),
  'sales falling 90% a year': proj((s) => { s.growth = '-90'; }),
  '₹1,000 business': proj((s) => { s.books = scaled(s.books, 1, 20000); s.estSales = '1,080'; s.existingLimit = '175'; }),
  '₹5,000 Cr business': proj((s) => { s.books = scaled(s.books, 2500, 1); s.estSales = scaled(s.estSales, 2500, 1); s.existingLimit = scaled(s.existingLimit, 2500, 1); }),
  'part-filled': proj((s) => { s.estSales = ''; s.growth = ''; }),
};

/** The eligibility's cases (ELIG2's trial cases, fictional, on the day they were worked), kept as the page keeps them. */
const TODAY = '2026-11-28';
const tiers = () => ({ loan: 'home', purpose: 'ready', today: TODAY, joint: true, applicants: [
  { dob: '1976-11-01', incomes: [{ kind: 'business', verifiable: true, continuous: true, amount: 1200000, depreciation: 0 }], itr: { tax: 0 } },
  { dob: '1966-11-01', incomes: [{ kind: 'profession', verifiable: true, continuous: true, amount: 900000, depreciation: 0 }], itr: { tax: 0 } }],
anyRunning: false, letting: false, asset: { value: 50000000, marginPct: 20 }, ratePct: 8.5, wanted: 20000000, stepPct: 5 });
const salaried = () => ({ loan: 'home', purpose: 'resale', today: TODAY, joint: false, applicants: [{ dob: '1991-05-10', retireAge: 60,
  incomes: [{ kind: 'salary', verifiable: true, continuous: true, amount: 200000, deductions: 30000, hasVariable: false, hasBonus: false }] }], anyRunning: false, letting: false, asset: { value: 8000000, marginPct: 20 }, ratePct: 8.5 });
const elig = (make, f = () => {}) => { const I = make(); f(I); return { I, skipped: [] }; };
export const ELIG_CASES = {
  typical: elig(tiers),
  salaried: elig(salaried),
  'nil income': elig(tiers, (I) => { for (const a of I.applicants) for (const i of a.incomes) i.amount = 0; }),
  'aged 80': elig(salaried, (I) => { I.applicants[0].dob = '1946-05-10'; }),
  '₹500 Cr wanted': elig(tiers, (I) => { I.wanted = 5000000000; I.asset.value = 6250000000; }),
  'a ₹1,000 home': elig(tiers, (I) => { I.asset.value = 1000; I.wanted = 800; }),
  'interest at 30%': elig(tiers, (I) => { I.ratePct = 30; }),
  'part-filled': elig(tiers, (I) => { delete I.ratePct; delete I.asset; }),
};

const shaped = (seed, s) => JSON.stringify({ shape: seed.shape, s });
/** Each tool: its page, the key its draft is kept under, the draft as kept, and the heads that open its answer. */
const TOOLS = {
  'project report': { path: '/project-report/', key: 'draft:report:v1', cases: REPORT_CASES, kept: (s) => shaped(SEEDS.reportExample, s) },
  dscr: { path: '/dscr/', key: 'worked:dscr', cases: DSCR_CASES, kept: (c) => JSON.stringify({ v: SEEDS.dscrExample.v, c }), answer: ['dscr-bar-answer', 'dscr-head-answer'] },
  estimate: { path: '/estimate/', key: 'draft:plan:v1', cases: ESTIMATE_CASES, kept: (s) => shaped(SEEDS.estimateHome, s), answer: ['est-bar-cost', 'est-head-cost'] },
  cma: { path: '/cma/', key: 'draft:cma:v1', cases: CMA_CASES, kept: (s) => shaped(SEEDS.cmaK, s), answer: ['cma-bar-check', 'cma-head-check'] },
  projections: { path: '/projections/', key: 'draft:projections:v1', cases: PROJ_CASES, kept: (s) => shaped(SEEDS.projExample, s), answer: ['proj-bar-result', 'proj-head-result'] },
  eligibility: { path: '/eligibility/', key: 'draft:eligibility:v1', cases: ELIG_CASES, kept: (s) => JSON.stringify({ shape: '{draft:}', s: { draft: JSON.stringify(s) } }) },
};

const WIDTHS = [[390, 844], [1440, 900]], SCHEMES = ['light', 'dark'];
const args = process.argv.slice(2), only = args.filter((a) => !/^\d+$/.test(a)).map((a) => a.toLowerCase()), widths = args.filter((a) => /^\d+$/.test(a)).map(Number);
// A word naming a tool picks that tool; any other picks the cases whose names hold it.
const toolWords = only.filter((o) => Object.keys(TOOLS).some((k) => k.includes(o))), caseWords = only.filter((o) => !toolWords.includes(o));
const named = (tool, name) => (!toolWords.length || toolWords.some((o) => tool.includes(o))) && (!caseWords.length || caseWords.some((o) => name.toLowerCase().includes(o)));
const runs = Object.entries(TOOLS).flatMap(([tool, t]) => Object.entries(t.cases).filter(([name]) => named(tool, name)).map(([name, s]) => ({ tool, t, name, s })));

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
  for (const id of ['rep-act', 'elig-verdict', 'elig-largest']) {
    const t = document.querySelector(`[data-testid="${id}"]`)?.textContent ?? '';
    if (/(?<!\d)[−-]\s?₹?\s?\d|₹\s?[−-]/.test(t)) out.push(`a negative largest loan: "${t.trim().slice(0, 90)}"`);
  }
  const said = document.querySelector('[data-testid="rep-answer-bar"]')?.textContent ?? '';
  if (/^Works/.test(said.trim()) && document.querySelector('[data-testid="rep-misses"]')) out.push(`the bar says "${said.trim().slice(0, 40)}" while a benchmark is missed`);
  return out;
}

/** The draft's answers into the page (Carry on), then on to its answer: the report by Next, a tool by its answer's head, the eligibility's walk by Continue. */
async function toAnswer(page, tool, t) {
  const go = page.getByTestId('resume-go');
  await go.waitFor({ timeout: 8000 }).catch(() => {});
  if (await go.count() && await go.first().isVisible()) { await go.first().click(); await page.waitForTimeout(400); }
  if (tool === 'project report') {
    await page.locator('[data-builder]').waitFor();
    // Up to two presses a step: one with a box left empty says so first.
    for (let k = 0; k < 24 && (await page.locator('[data-builder]').getAttribute('data-at')) !== 'check'; k++) {
      const next = page.getByTestId('rep-next');
      if (!(await next.count())) break;
      // The step can change under the press, taking Next with it: the loop reads the step again.
      await next.click({ timeout: 3000 }).catch(() => {});
    }
    const at = await page.locator('[data-builder]').getAttribute('data-at');
    if (at !== 'check') throw new Error(`Next stays on the step "${at}"`);
  } else if (tool === 'eligibility') {
    for (let k = 0; k < 40 && !(await page.locator('[data-testid="elig-largest"], [data-testid="elig-verdict"]').count()); k++) {
      const next = page.getByTestId('walk-next');
      if (!(await next.count()) || !(await next.first().isVisible())) break;
      await next.first().click();
      await page.waitForTimeout(100);
    }
  } else {
    // The head in sight is tapped; on a phone the step bar is put away, so its button is pressed in the page, as Next would reach it.
    for (const id of t.answer) {
      const h = page.getByTestId(id).first();
      if (await h.count() && await h.isVisible()) { await h.click(); break; }
      if (id === t.answer.at(-1)) await page.evaluate((ids) => { for (const x of ids) { const b = document.querySelector(`[data-testid="${x}"]`); if (b) { b.click(); return; } } }, t.answer);
    }
  }
  await page.waitForTimeout(500);
}

const { BASE, server } = await serveDist();
const browser = await launch();
await mkdir(OUT, { recursive: true });
const found = [];
const slug = (k) => k.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase();
for (const { tool, t, name, s } of runs) for (const [w, h] of WIDTHS.filter(([x]) => !widths.length || widths.includes(x))) for (const scheme of SCHEMES) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme });
  // Kept once, as a borrower's draft from an earlier visit: a reload in the walk keeps what the page itself wrote since.
  await ctx.addInitScript(([k, d]) => { if (!sessionStorage.getItem('drafted')) { localStorage.setItem(k, d); sessionStorage.setItem('drafted', '1'); } }, [t.key, t.kept(s)]);
  const raw = await ctx.newPage(), at = `${tool}, ${name}, ${w} px, ${scheme}`, say = (m) => found.push({ tool, case: name, width: w, scheme, finding: m });
  raw.on('pageerror', (e) => say(`script error: ${e.message} (${(e.stack ?? '').split('\n')[1]?.trim() ?? 'no place given'})`));
  raw.on('console', (m) => { if (m.type() === 'error') say(`console error: ${m.text().slice(0, 160)}`); });
  try {
    await raw.goto(`${BASE}${t.path}`, { waitUntil: 'networkidle' });
    await toAnswer(raw, tool, t);
    const file = `${slug(tool)}-${slug(name)}-${w}-${scheme}`;
    (await raw.evaluate(screen)).forEach((m) => say(`at the answer: ${m}`));
    await raw.screenshot({ path: join(OUT, `${file}-answer.png`), fullPage: true });
    // The sliders (Make it work's dock, the estimate's): opened where folded, the first moved one step by the keyboard.
    const fold = raw.locator('details.tune-item:not([open]) > summary').first();
    if (await fold.count() && await fold.isVisible()) { await fold.click().catch(() => {}); await raw.locator('input[type="range"], [role="slider"][tabindex="0"]').first().waitFor({ timeout: 3000 }).catch(() => {}); }
    const slider = raw.locator('input[type="range"]:visible, [role="slider"][tabindex="0"]:visible').first();
    if (await slider.count()) {
      await slider.focus();
      await raw.keyboard.press('ArrowUp');
      await raw.waitForTimeout(400);
      (await raw.evaluate(screen)).forEach((m) => say(`with a slider moved: ${m}`));
      await raw.screenshot({ path: join(OUT, `${file}-sliders.png`) });
    }
    // Each arrangement and each way to repay is taken when tapped, and "As planned" brings the owner's own figures back (one width, one scheme is enough).
    if (tool === 'project report' && w === 390 && scheme === 'light') {
      const planned = raw.getByTestId('rep-pin-planned'), picks = raw.locator('[data-testid^="rep-stance-"][aria-pressed], [data-testid^="rep-way-"][aria-pressed]');
      if (await planned.count()) await planned.click();
      // The slider moved above goes back first; the three arrangements are worked out off the page's own thread.
      await raw.waitForFunction(() => !document.querySelector('[data-testid^="rep-stance-"][data-state="wait"]'), null, { timeout: 20000 }).catch(() => say('an arrangement never finished'));
      const n = await picks.count();
      for (let i = 0; i < n; i++) {
        const p = picks.nth(i), id = await p.getAttribute('data-testid');
        if (!(await p.isVisible()) || await p.isDisabled()) continue;
        await p.click();
        await raw.waitForTimeout(250);
        // One the figures already meet, or can never meet, moves nothing: "As planned" stays picked.
        if (await p.getAttribute('aria-pressed') !== 'true' && await planned.getAttribute('aria-pressed') !== 'true') say(`"${id}" was tapped and is not picked`);
        (await raw.evaluate(screen)).forEach((m) => say(`with ${id}: ${m}`));
        await planned.click();
        await raw.waitForTimeout(150);
        if (await planned.getAttribute('aria-pressed') !== 'true') say(`"As planned" after "${id}" does not bring the figures back`);
      }
    }
  } catch (e) { say(`the walk could not finish: ${String(e.message).split('\n').map((l) => l.trim()).filter((l) => l && !/^Call log/.test(l)).slice(0, 4).join('; ').slice(0, 400)}`); }
  console.log(`${at}: ${found.filter((f) => f.tool === tool && f.case === name && f.width === w && f.scheme === scheme).length} found`);
  await ctx.close();
}
await browser.close();
server.close();
await writeFile(join(OUT, 'walk.json'), JSON.stringify(found, null, 1));
const one = new Map();
for (const f of found) { const k = `${f.tool}, ${f.case}: ${f.finding.replace(/\d+ px/g, 'n px')}`; one.set(k, [...(one.get(k) ?? []), `${f.width} ${f.scheme}`]); }
console.log(`\nThe walk: ${runs.length} cases on ${new Set(runs.map((r) => r.tool)).size} tools, ${found.length} findings, ${one.size} distinct. Screenshots and walk.json in ${OUT}`);
for (const [k, where] of one) console.log(`- ${k} (${where.join('; ')})`);
process.exitCode = found.length ? 1 : 0;
