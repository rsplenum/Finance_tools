/**
 * Everything the film shows, taken from the site's own writers and engine as they stand in this repo: the real Kiran
 * Packaging report (engine case `cgtmse`) as a PDF at 300 dpi, a Word copy and a workbook; one page of each of the seven
 * documents; the sheet whose check formula the film dives into; and what the engine gives at every stop of the film's
 * scrubber. It stops when a figure read one way differs
 * from the same figure read another way, so the film cannot drift from the report.
 *
 *   npm run build                      (in the repo's root, once: the tool's own slider is read from site/dist)
 *   npm run prepare:assets             (in video/; about half a minute)
 *
 * Writes public/assets/*.png and src/kiran.json (committed, so a change in the engine shows as a diff).
 */
import { execFile, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { engine, REPO } from './engine.mjs';

/** The day the report is dated, held still so that two runs write the same pages. */
const DAY = '2026-12-26', TODAY = new Date(`${DAY}T10:00:00+05:30`);
const HERE = fileURLToPath(new URL('../', import.meta.url)), OUT = join(HERE, 'public/assets'), TMP = mkdtempSync(join(tmpdir(), 'kiran-'));
const stop = (why) => { throw new Error(`prepare-assets: ${why}`); };
const same = (what, a, b) => { if (a !== b) stop(`${what} reads ${a} in one place and ${b} in another`); };
const once = (text, re, what) => text.match(re)?.[1] ?? stop(`${what} is not where it was`);
if (!existsSync(join(REPO, 'site/dist/project-report/index.html'))) stop('site/dist is missing: run `npm run build` in the repo root first');
rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true });

/* ---- the three files, written by the site's own writers ---- */
const e = await engine();
const { reportSample } = await e.load('site/src/guide/samples.ts');
const doc = reportSample(TODAY).doc, file = (n) => join(TMP, n);
writeFileSync(file('kiran.pdf'), (await e.load('site/src/doc/pdf.ts')).pdfOf(doc, TODAY));
writeFileSync(file('kiran.docx'), (await e.load('site/src/doc/docx.ts')).docxOf(doc, TODAY));
writeFileSync(file('kiran.xlsx'), (await e.load('site/src/doc/xlsx.ts')).xlsxOf(doc, TODAY));
const { zipPart } = await import(pathToFileURL(join(REPO, 'scripts/read-doc.mjs')).href);

/* ---- the PDF: each page found by its heading, never by its number ---- */
const run = (cmd, args) => execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 26 });
const pages = run('pdftotext', ['-layout', file('kiran.pdf'), '-']).split('\f').slice(0, -1);
const pageOf = (re, what) => { const i = pages.findIndex((t) => re.test(t)); return i < 0 ? stop(`the PDF has no page "${what}"`) : i + 1; };
const at = {
  cover: 1,
  glance: pageOf(/^Project at a glance$/m, 'Project at a glance'),
  sensitivity: pageOf(/^08 Sensitivity analysis/m, '08 Sensitivity analysis'),
  dscr: pageOf(/^07 Debt service coverage and financial ratios/m, '07 Debt service coverage and financial ratios'),
  projections: pageOf(/^\s*A Projected statement of profit and loss/m, 'A Projected statement of profit and loss'),
  schedule: pageOf(/^\s*G Term loan repayment schedule/m, 'G Term loan repayment schedule'),
};
const later = promisify(execFile), draw = (pdf, n, dpi, name) => later('pdftoppm', ['-r', `${dpi}`, '-png', '-singlefile', '-f', `${n}`, '-l', `${n}`, pdf, join(OUT, name)]);
/* the seven documents: four are parts of Kiran's own report, the other three are the site's samples of those tools */
const { papers } = await e.load('tests/papers.ts'), { pdfOf } = await e.load('site/src/doc/pdf.ts'), all = new Map(papers());
const OTHERS = [['cma', 'sample cma', /^Forms IV to VI/m], ['eligibility', 'sample eligibility', /./], ['estimate', 'sample estimate', /./]];
const others = OTHERS.map(([id, key, head]) => {
  writeFileSync(file(`${id}.pdf`), pdfOf(all.get(key) ?? stop(`tests/papers.ts has no "${key}"`), TODAY));
  const i = run('pdftotext', ['-layout', file(`${id}.pdf`), '-']).split('\f').findIndex((t) => head.test(t)); if (i < 0) stop(`${key} has no page ${head}`);
  return draw(file(`${id}.pdf`), i + 1, 300, `doc-${id}`);
});
await Promise.all([...['cover', 'glance', 'dscr', 'projections', 'schedule'].map((name) => draw(file('kiran.pdf'), at[name], 300, `pdf-${name}`)), ...others]);
/* where the parts filmed close stand on their page, as shares of its width and height */
const wordsOn = (n) => { const x = run('pdftotext', ['-bbox', '-f', `${n}`, '-l', `${n}`, file('kiran.pdf'), '-']), [, w, h] = x.match(/<page width="([\d.]+)" height="([\d.]+)"/); return [...x.matchAll(/<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]*)</g)].map((m) => ({ t: m[5], x0: m[1] / w, y0: m[2] / h, x1: m[3] / w, y1: m[4] / h })); };
const spot = (n, t, i = 0) => { const w = wordsOn(n).filter((x) => x.t === t)[i] ?? stop(`page ${n} has no word "${t}" (${i})`), r = (v) => Math.round(v * 1e4) / 1e4; return { x0: r(w.x0), y0: r(w.y0), x1: r(w.x1), y1: r(w.y1) }; };
const glance = pages[at.glance - 1], cover = pages[0], schedule = pages[at.schedule - 1];
const [cr, tol, , avg] = once(glance, /Current ratio\s+TOL\/TNW.*\n([^\n]+)/, 'the first row of ratios').match(/\d+\.\d+(?=\s+[≥≤])/g);
const [low] = once(glance, /Minimum DSCR\s+Interest coverage.*\n([^\n]+)/, 'the second row of ratios').match(/\d+\.\d+(?=\s+[≥≤])/g);
const irr = once(glance, /Annual sales\s+Project IRR.*\n\S+\s+([\d.]+%)/, 'the project IRR');
const [outlay, loan, own] = once(cover, /PROJECT OUTLAY.*\n\s*([^\n]+)/, 'the cover’s figures').match(/₹[\d,]+/g);
same('The outlay', outlay, `₹${once(glance, /Total project cost\s+([\d,]+)/, 'the total cost')}`);
same('The means of finance', outlay, `₹${once(glance, /Total means of finance\s+([\d,]+)/, 'the total means')}`);
const num = (t) => Number(t.replace(/[₹,]/g, ''));
same('The outlay less the loan', num(outlay) - num(loan), num(own));
const rate = once(cover, /Total outlay\s+([\d.]+% p\.a\.)/, 'the rate');

/* ---- the Word copy's second page, drawn by LibreOffice ---- */
try { run('soffice', ['--headless', '--convert-to', 'pdf:writer_pdf_Export', '--outdir', join(TMP, 'word'), file('kiran.docx')]); } catch { stop('LibreOffice (soffice) is needed to draw the Word copy'); }
run('pdftoppm', ['-r', '200', '-png', '-singlefile', '-f', '2', '-l', '2', join(TMP, 'word/kiran.pdf'), join(OUT, 'word-glance')]);

/* ---- the workbook: "Project at a glance" as written, and every formula in the book read for an error ---- */
const xlsx = readFileSync(file('kiran.xlsx')), part = async (p) => String(await zipPart(xlsx, p)), plain = (t) => t.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const strings = [...(await part('xl/sharedStrings.xml')).matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => plain(m[1]));
const names = [...(await part('xl/workbook.xml')).matchAll(/<sheet [^>]*name="([^"]*)"/g)].map((m) => plain(m[1]));
const cellsOf = (xml) => Object.fromEntries([...xml.matchAll(/<c r="([A-Z]+\d+)"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)].map(([, ref, attr, body = '']) => {
  const f = body.match(/<f>([\s\S]*?)<\/f>/)?.[1], v = body.match(/<v>([\s\S]*?)<\/v>/)?.[1];
  return [ref, { ...(f ? { f: `=${plain(f)}` } : {}), v: /t="s"/.test(attr) ? strings[Number(v)] : v !== undefined ? (/t="(str|e)"/.test(attr) ? v : Number(v)) : plain(body), error: /t="e"/.test(attr) }];
}));
let formulas = 0; const book = [];
/** A second working of the check formulas: ROUND, SUM and the four signs over the sheet's own cells. */
const work = (f, cells) => {
  const val = (ref) => { const v = cells[ref]?.v; return typeof v === 'number' ? v : 0; };
  const js = f.slice(1).replace(/SUM\(([A-Z]+)(\d+):([A-Z]+)(\d+)\)/g, (_, a, b, c, d) => { const col = (t) => [...t].reduce((n, x) => n * 26 + x.charCodeAt(0) - 64, 0), name = (n) => (n > 26 ? String.fromCharCode(64 + Math.floor((n - 1) / 26)) : '') + String.fromCharCode(65 + ((n - 1) % 26)); let s = 0; for (let i = col(a); i <= col(c); i++) for (let r = +b; r <= +d; r++) s += val(`${name(i)}${r}`); return `(${s})`; }).replace(/\b([A-Z]{1,2}\d+)\b/g, (m) => `(${val(m)})`);
  if (!/^[\d\s.()+\-*/,eROUND]*$/.test(js)) return undefined;
  return Function('ROUND', `return ${js}`)((x, d) => Math.round((x + Number.EPSILON) * 10 ** d) / 10 ** d);
};
const annexure = {}, sheet = {}, SHEET = 'Project at a glance'; for (const n of ['Annexure D', SHEET]) if (!names.includes(n)) stop(`the workbook has no "${n}"`);
for (let i = 1; i <= names.length; i++) {
  const cells = cellsOf(await part(`xl/worksheets/sheet${i}.xml`));
  for (const [ref, c] of Object.entries(cells)) {
    if (c.error || (typeof c.v === 'string' && /^#(REF|DIV|VALUE|NAME|N\/A|NUM|NULL)/.test(c.v))) stop(`the workbook holds an error in ${names[i - 1]}!${ref}`);
    if (!c.f) continue;
    formulas++; if (c.f.length > 9 && c.f.length < 30) book.push(c.f);
    if (names[i - 1] === 'Annexure D' || (names[i - 1] === SHEET && /^=ROUND\([A-Z]+\d+-SUM/.test(c.f))) { const w = work(c.f, cells); if (w === undefined || Math.abs(w) > 1e-9 || c.v !== 0) stop(`the check in ${names[i - 1]}!${ref} (${c.f}) comes to ${w}, not nil`); }
  }
  if (names[i - 1] === 'Annexure D') Object.assign(annexure, cells);
  if (names[i - 1] === SHEET) for (const [ref, c] of Object.entries(cells)) if (/^[ABC](1[4-9]|2\d|3[0-2])$/.test(ref) && c.v !== '') sheet[ref] = c.f ? { v: c.v, f: c.f } : { v: c.v };
}
same('The lowest DSCR', annexure.B18.v.toFixed(2), low);
/* the film's formula: the total less its five lines, nil */
const LINES = ['B17', 'B18', 'B19', 'B20', 'B21'], CHECK = Object.entries(sheet).find(([, c]) => c.f === '=ROUND(B22-SUM(B17:B21),0)') ?? stop('the cost of project has no check formula');
same('The total cost in the workbook and the PDF', sheet.B22.v, num(outlay)); same('The total less its lines', sheet.B22.v - LINES.reduce((t, r) => t + sheet[r].v, 0), 0); same('The check', CHECK[1].v, 0);

/* ---- the tool itself, with Kiran loaded: clean crops, no browser around them ---- */
const { serveDist } = await import(pathToFileURL(join(REPO, 'scripts/serve-dist.mjs')).href), { launch } = await import(pathToFileURL(join(REPO, 'scripts/browser.mjs')).href);
const { BASE, server } = await serveDist(), browser = await launch();
const open = async (width) => {
  const p = await (await browser.newContext({ viewport: { width, height: 1400 }, colorScheme: 'light', reducedMotion: 'reduce' })).newPage();
  p.setDefaultTimeout(10_000);
  await p.goto(`${BASE}/project-report/?example=guide-cgtmse`);
  await p.locator('astro-island:not([ssr]) [data-builder]').first().waitFor();
  await p.waitForFunction(() => !document.body.innerText.includes('Working it out'));
  return p;
};
const moves = [];
try {
  const p = await open(1440);
  const step = async (id) => { await p.getByTestId(`rep-bar-${id}`).first().click(); await p.locator('[data-step]:not([hidden]) h2').first().waitFor(); await p.waitForTimeout(400); };
  /* the Moratorium slider, a month at a time: the figures the tool shows at each stop */
  await step('check');
  const slider = p.getByTestId('rep-lever-moratorium').first().getByRole('slider'), read = async () => {
    const t = (await p.locator('.cock-ratios').first().innerText()).replace(/\s+/g, ' ');
    const get = (re, what) => t.match(re)?.[1] ?? stop(`the trial shows no ${what}: ${t.slice(0, 300)}`);
    return { months: planned + Number(await slider.getAttribute('aria-valuenow')), cr: get(/Current ratio (?:Meets|Misses): ([\d.]+)/, 'current ratio'), tol: get(/TOL\/TNW (?:Meets|Misses): ([\d.]+)/, 'TOL/TNW'), avg: get(/Average DSCR (?:Meets|Misses): ([\d.]+)/, 'average DSCR'), low: get(/(?:Minimum|Lowest) DSCR (?:Meets|Misses): ([\d.]+)/, 'minimum DSCR') };
  };
  // The slider counts months away from the plan: the head above it says the planned moratorium.
  const planned = Number((await p.getByTestId('rep-lever-moratorium').first().innerText()).match(/(\d+)\s+months/)?.[1] ?? stop('the slider does not say the planned moratorium'));
  for (let i = 0; i < 9; i++) { if (i) { await slider.focus(); await p.keyboard.press('ArrowUp'); await p.waitForTimeout(700); } moves.push(await read()); }
  if (moves.some((m, i) => m.months !== 4 + i)) stop(`the tool’s slider gave ${moves.map((m) => m.months)} months, not 4 to 12`);
} finally { await browser.close(); server.close(); }

/* ---- the scrubber: every stop worked straight through the engine, and its loan worked a second time here ---- */
const { carriedCase } = await e.load('site/src/report/carry.ts'), { preview } = await e.load('site/src/report/model.ts'), { readAll, reportDoc } = await e.load('site/src/report/document.ts');
/** The month-wise loan by plain arithmetic: interest only for the moratorium, then equal instalments. */
const byHand = (loan, months, count) => { const r = 0.1025 / 12, emi = (loan * r) / (1 - (1 + r) ** -count), out = []; let owed = loan; for (let m = 0; m < months; m++) out.push([owed * r, 0]); for (let k = 1; k <= count; k++) { const i = owed * r, p = k === count ? owed : emi - i; out.push([i, p]); owed -= p; } return out; };
const share = byHand(1, 0, 84).map(([i, p]) => Math.round((i / (i + p)) * 1e4) / 1e4);
const base = carriedCase('cgtmse', '', TODAY), CASES = ['Base case', 'Adverse case', 'Severe case'];
/** One stop: the loan, with the cost, the sales, the fixed costs and the drawings grown in the same proportion. */
const stopAt = (months, lakhs) => {
  const k = lakhs / 40, s = { ...base, loan: { ...base.loan, moratoriumMonths: `${months}`, amount: `${lakhs} L` }, cost: { ...base.cost, building: `${12 * k} L`, machinery: `${38 * k} L` }, products: [{ ...base.products[0], units: `${500000 * k}` }], fixedMonth: `${1.6 * k} L`, drawings: `${20000 * k}` };
  const p = preview(s), doc = reportDoc(readAll(s, p), p, DAY), text = JSON.stringify(doc), here = `${months} months, ₹${lakhs} lakh`;
  const at = (label) => text.match(new RegExp(`"label":"${label}"(?:,"sub":"[^"]*")?,"value":"([\\d.]+%?)"`))?.[1] ?? stop(`the report has no ${label} at ${here}`);
  const years = p.schedule.years.map((y) => ({ fy: y.fy, i: Math.round(y.n.interest), p: Math.round(y.n.principal) })), hand = {};
  byHand(lakhs * 1e5, months, p.schedule.count).forEach(([i, pr], m) => { const d = new Date(Date.UTC(2026, 11 + m, 1)), y = d.getUTCFullYear() - (d.getUTCMonth() < 3 ? 1 : 0), fy = `${y}-${String(y + 1).slice(2)}`; (hand[fy] ??= [0, 0])[0] += i; hand[fy][1] += pr; });
  same(`The years of the loan at ${here}`, years.map((y) => y.fy).join(), Object.keys(hand).join());
  for (const y of years) if (Math.abs(y.i - hand[y.fy][0]) > 2 || Math.abs(y.p - hand[y.fy][1]) > 2) stop(`${y.fy} at ${here}: the engine has ${y.i} and ${y.p}, by hand ${hand[y.fy]}`);
  const chart = JSON.parse(`{${text.match(/"rows":\[\{"label":"[^"]*","values":\[[^\]]*\],"texts":\[[^\]]*\],"group":"Base case"\}[\s\S]*?\]\}/)?.[0].replace(/\}$/, '') ?? stop('the report has no sensitivity chart')}}`).rows;
  const cases = CASES.map((c) => chart.filter((r) => r.group === c).map((r) => [r.label, r.values[0]]));
  /* the report's own minimum of each case: a part first year of sales (the severe case starts three months late) sets none (D-POL-58) */
  const table = text.slice(text.indexOf('Case and change assumed')), lows = CASES.map((c) => table.slice(table.indexOf(c)).match(/(\d+\.\d\d) · 20\d\d-\d\d/)?.[1] ?? stop(`no minimum for the ${c} at ${here}`));
  cases.forEach((c, i) => same(`The ${CASES[i]}’s minimum at ${here}`, Math.min(...c.slice(i === 2 ? 1 : 0).map((x) => x[1])).toFixed(2), lows[i]));
  /* the instalment as the schedule says it, and by hand */
  const emi = p.schedule.level.match(/₹([\d,]+) a month/)?.[1] ?? stop(`no instalment at ${here}`), flows = byHand(lakhs * 1e5, months, p.schedule.count);
  same(`The instalment at ${here}`, num(emi), Math.round(flows[months][0] + flows[months][1])); same(`The instalments at ${here}`, p.schedule.count, 84);
  /* the share of each instalment that is interest, the same whatever the loan: read off the engine's own months */
  const paid = p.schedule.years.flatMap((y) => y.months).slice(months), part = paid.map((m) => num(m.interest) / num(m.paid));
  if (paid.length !== 84 || part.some((x, i) => i < 83 && Math.abs(x - share[i]) > 2e-3)) stop(`the split of the instalments at ${here} is not the one drawn`);
  const out = { months, lakhs, emi, lows, cr: at('Current ratio'), tol: at('TOL/TNW'), avg: at('Average DSCR'), low: at('Minimum DSCR'), irr: at('Project IRR'), years, cases: cases.map((c) => c.map((x) => x[1])) };
  same(`The lowest DSCR at ${here}`, lows[0], out.low);
  return out;
};
const stops = [];
for (let m = 4; m <= 12; m++) stops.push(stopAt(m, 40));
for (let l = 45; l <= 285; l += 5) stops.push(stopAt(12, l));
for (const [i, m] of moves.entries()) for (const k of ['cr', 'tol', 'avg', 'low']) same(`${k} at ${m.months} months, in the tool and the engine`, m[k], stops[i][k]);
for (const [k, v] of Object.entries({ cr, tol, avg, low, irr })) same(`${k} in the PDF and at the scrubber’s first stop`, v, stops[0][k]);
await e.close();

const row = glance.split('\n'), under = (head) => row[row.findIndex((l) => l.includes(head)) + 1].match(/[≥≤]\s*\d+\.\d+/g).map((t) => Number(t.slice(1)));
const [crMark, tolMark, , avgMark] = under('Current ratio'), [lowMark] = under('Minimum DSCR');
const emi = `₹${once(schedule, /Instalment: ₹([\d,]+) a month/, 'the instalment')}`, last = pages.slice(at.schedule - 1).join('\n').match(/[A-Z][a-z]{2} \d{4}\s+(\d+)\s+[\d,]+\s+[\d,]+\s+0\b/)?.[1] ?? stop('the schedule does not end at nil');
const adverse = once(pages[at.sensitivity - 1], /Adverse case · [\s\S]{0,120}?(\d\.\d\d) · 20/, 'the adverse case’s minimum DSCR');
const [costAt, meansAt] = [0, 1].map((i) => spot(at.glance, num(outlay).toLocaleString('en-IN'), i)).sort((a, b) => a.x0 - b.x0), totals = { cost: costAt, means: meansAt };
const kiran = { day: DAY, pages: pages.length, outlay, emi, instalments: Number(last), adverse, loan, own, rate, marks: { cr: crMark, tol: tolMark, avg: avgMark, low: lowMark }, share, stops, formulas, book: [...new Set(book)].filter((_, i, all) => i % Math.ceil(all.length / 44) === 0), check: CHECK[0], sheet, spots: { totals } };
writeFileSync(join(HERE, 'src/kiran.json'), JSON.stringify(kiran).replace(/\},\{"months"/g, '},\n{"months"').replace(/,"(share|stops|sheet|spots|formulas)"/g, ',\n"$1"') + '\n');
rmSync(TMP, { recursive: true, force: true });
console.log(`prepare-assets: ${pages.length}-page PDF, ${formulas} formulas with no error, ${stops.length} scrubber stops; outlay ${outlay}, minimum DSCR ${low}, project IRR ${irr}`);
