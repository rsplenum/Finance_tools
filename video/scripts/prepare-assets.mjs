/**
 * Everything the film shows, taken from the site's own writers and engine as they stand in this repo: the real Kiran
 * Packaging report (engine case `cgtmse`) as a PDF at 300 dpi, a Word copy and a workbook; one page of each of the seven
 * documents; the sheet whose check formula the film dives into; and what the engine gives at every stop of the film's
 * sliders, from a loan that misses its benchmarks to Kiran's own case. It stops when a figure read one way differs
 * from the same figure read another way, so the film cannot drift from the report.
 *
 *   npm run build                      (in the repo's root, once)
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
  cashflow: pageOf(/^\s*C Projected cash flow statement/m, 'C Projected cash flow statement'),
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
await Promise.all([...['cover', 'glance', 'dscr', 'projections', 'cashflow', 'schedule'].map((name) => draw(file('kiran.pdf'), at[name], 300, `pdf-${name}`)), ...others]);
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

/* ---- the sliders: every stop worked straight through the tool's own preview, and worked a second time here ---- */
const { carriedCase } = await e.load('site/src/report/carry.ts'), { preview, withTenure } = await e.load('site/src/report/model.ts'), { readAll, reportDoc } = await e.load('site/src/report/document.ts');
/** The month-wise loan by plain arithmetic: interest only for the moratorium, then equal instalments. */
const byHand = (loan, months, count) => { const r = 0.1025 / 12, emi = (loan * r) / (1 - (1 + r) ** -count), out = []; let owed = loan; for (let m = 0; m < months; m++) out.push([owed * r, 0]); for (let k = 1; k <= count; k++) { const i = owed * r, p = k === count ? owed : emi - i; out.push([i, p]); owed -= p; } return out; };
const base = carriedCase('cgtmse', '', TODAY), CASES = ['Base case', 'Adverse case', 'Severe case'], HOLIDAY = 4, USER = 1.5;
if (base.loan.moratoriumMonths && Number(base.loan.moratoriumMonths) !== HOLIDAY) stop(`Kiran’s moratorium is ${base.loan.moratoriumMonths} months, not ${HOLIDAY}`);
/** One stop: the loan in lakhs, the fixed costs in lakhs a month, the tenure in months with the moratorium inside it; the rest is Kiran's own case. */
const stopAt = ([lakhs, fixed, tenure]) => {
  const s = withTenure({ ...base, fixedMonth: `${fixed} L`, loan: { ...base.loan, amount: `${lakhs} L` } }, `${tenure}`), p = preview(s), text = JSON.stringify(reportDoc(readAll(s, p), p, DAY)), here = `₹${lakhs} lakh, ₹${fixed} lakh a month, ${tenure} months`, count = tenure - HOLIDAY;
  same(`The instalments at ${here}`, p.schedule.count, count);
  const table = (id) => p.view.tables.find((x) => x.id === id)?.rows ?? stop(`no table ${id} at ${here}`), of = (id, re) => (table(id).find((r) => re.test(r.label)) ?? stop(`no row ${re} in ${id} at ${here}`)).n;
  const check = (id) => p.checks.find((c) => c.id === id) ?? stop(`no check ${id} at ${here}`);
  /* the loan by hand, year by year, against the engine's profit and loss and its cash flow */
  const flows = byHand(lakhs * 1e5, HOLIDAY, count), year = [0, 1, 2].map((y) => flows.slice(HOLIDAY + y * 12, HOLIDAY + y * 12 + 12).reduce(([a, b], [i, r]) => [a + i, b + r], [0, 0]));
  const pl = { sales: of('pl', /^Sales$/), fixed: of('pl', /^Less: fixed costs/), interest: of('pl', /^Less: interest on the term loan/), pat: of('pl', /^Profit after tax/), dep: of('pl', /^Less: depreciation/), off: of('pl', /^Less: preliminary/) };
  const bs = { worth: of('bs', /^Net worth/), loan: of('bs', /^Term loan/), cash: of('bs', /^Cash and bank/), total: of('bs', /^Total assets/), owed: of('bs', /^Total liabilities/) };
  const cf = { pat: of('cf', /^Profit after tax/), dep: of('cf', /^Depreciation/), repaid: of('cf', /^Term loan repaid/), drawn: of('cf', /drawings/), net: of('cf', /^Net cash flow/), end: of('cf', /^Cash at the end/) };
  let owed = lakhs * 1e5, held = 0;
  for (let y = 0; y < 3; y++) {
    const near = (what, a, b, by = 3) => { if (Math.abs(a - b) > by) stop(`${what} in year ${y + 1} at ${here}: ${a} and ${b}`); };
    owed -= year[y][1]; held += cf.net[y];
    near('The interest', pl.interest[y], year[y][0]); near('The principal', cf.repaid[y], year[y][1]); near('The term loan left', bs.loan[y], owed);
    near('The profit in two statements', pl.pat[y], cf.pat[y]); near('The cash in two statements', bs.cash[y], cf.end[y]); near('The cash from its flows', held, cf.end[y]); near('The two sides of the balance sheet', bs.total[y], bs.owed[y]);
    near('The DSCR', of('dscr', /^DSCR/)[y], (pl.pat[y] + pl.dep[y] + pl.off[y] + year[y][0] - cf.drawn[y]) / (year[y][0] + year[y][1]), 5e-5);
  }
  const lowest = check('dscrLowest'), low = lowest.value; if (!lowest.worst.includes('2027-28')) stop(`the lowest DSCR at ${here} is not the first year’s`);
  same(`The verdict on the DSCR at ${here}`, lowest.verdict, of('dscr', /^DSCR/)[0] >= 1.25 ? 'meets' : 'misses');
  same(`The verdict against the user’s own benchmark at ${here}`, preview({ ...s, benchmarks: { dscrLowest: `${USER}` } }).checks.find((c) => c.id === 'dscrLowest').verdict, of('dscr', /^DSCR/)[0] >= USER ? 'meets' : 'misses');
  /* the three cases: each case's own minimum as the report prints it, found again among its years (a part first year of sales sets none, D-POL-58) */
  const chart = JSON.parse(`{${text.match(/"rows":\[\{"label":"[^"]*","values":\[[^\]]*\],"texts":\[[^\]]*\],"group":"Base case"\}[\s\S]*?\]\}/)?.[0].replace(/\}$/, '') ?? text.match(/"rows":\[\{"label":"[^"]*","values":\[[^\]]*\],"texts":\[[^\]]*\],[^{}]*"group":"Base case"[\s\S]*?\]\}/)?.[0].replace(/\}$/, '') ?? stop('the report has no sensitivity chart')}}`).rows;
  const cases = CASES.map((c) => chart.filter((r) => r.group === c).map((r) => r.values[0])), words = text.slice(text.indexOf('Case and change assumed')), lows = CASES.map((c) => words.slice(words.indexOf(c)).match(/(-?\d+\.\d+) · 20\d\d-\d\d/)?.[1] ?? stop(`no minimum for the ${c} at ${here}`));
  cases.forEach((c, i) => { if (!c.some((v) => Math.abs(v - Number(lows[i])) < 0.006)) stop(`the ${CASES[i]}’s minimum ${lows[i]} at ${here} is none of its years: ${c}`); });
  if (Math.abs(Number(lows[0]) - Number(low)) > 0.006) stop(`the lowest DSCR at ${here}: ${low} and ${lows[0]}`);
  const emi = num(p.schedule.level.match(/₹([\d,]+) a month/)?.[1] ?? stop(`no instalment at ${here}`)); same(`The instalment at ${here}`, emi, Math.round(flows[HOLIDAY][0] + flows[HOLIDAY][1]));
  const r = (a) => a.slice(0, 3).map(Math.round);
  return { lakhs, fixed, tenure, emi, low, lows, ok: ['dscrLowest', 'dscrAverage', 'currentRatio', 'tolTnw'].map((id) => check(id).verdict === 'meets'), cr: check('currentRatio').value, tol: check('tolTnw').value, avg: check('dscrAverage').value, pl: { sales: r(pl.sales), fixed: r(pl.fixed), interest: r(pl.interest), pat: r(pl.pat) }, bs: { worth: r(bs.worth), loan: r(bs.loan), cash: r(bs.cash), total: r(bs.total) }, cf: { pat: r(cf.pat), dep: r(cf.dep), repaid: r(cf.repaid), end: r(cf.end) }, checks: p.checks.map((c) => ({ id: c.id, label: c.label, level: c.level, value: Number(c.value).toFixed(2), meets: c.verdict === 'meets' })) };
};
/* the way the film's hand goes: the loan, the fixed costs, the tenure, then the last two together */
const steps = (n, f) => Array.from({ length: n }, (_, i) => f(i + 1).map((v) => Math.round(v * 100) / 100));
const way = [[45, 2.5, 60], ...steps(10, (i) => [45 - i * 0.5, 2.5, 60]), ...steps(6, (i) => [40, 2.5 - i * 0.05, 60]), ...steps(8, (i) => [40, 2.2, 60 + i * 2]), ...steps(12, (i) => [40, 2.2 - i * 0.05, 76 + i])];
const worked = way.map(stopAt), end = worked.at(-1), rules = worked[0].checks, stops = worked.map(({ checks, ...x }) => x);
for (const [k, v] of Object.entries({ cr, tol, avg, low })) same(`${k} in the PDF and at the sliders’ last stop`, v, end[k]);
if (stops[0].low !== '1.18') stop(`the first stop’s DSCR is ${stops[0].low}, and the film says 1.18`);
await e.close();

const row = glance.split('\n'), under = (head) => row[row.findIndex((l) => l.includes(head)) + 1].match(/[≥≤]\s*\d+\.\d+/g).map((t) => Number(t.slice(1)));
const [crMark, tolMark, , avgMark] = under('Current ratio'), [lowMark] = under('Minimum DSCR');
const emi = `₹${once(schedule, /Instalment: ₹([\d,]+) a month/, 'the instalment')}`, last = pages.slice(at.schedule - 1).join('\n').match(/[A-Z][a-z]{2} \d{4}\s+(\d+)\s+[\d,]+\s+[\d,]+\s+0\b/)?.[1] ?? stop('the schedule does not end at nil');
same('The adverse case in the PDF and at the last stop', once(pages[at.sensitivity - 1], /Adverse case · [\s\S]{0,120}?(\d\.\d\d) · 20/, 'the adverse case’s minimum DSCR'), end.lows[1]);
const [costAt, meansAt] = [0, 1].map((i) => spot(at.glance, num(outlay).toLocaleString('en-IN'), i)).sort((a, b) => a.x0 - b.x0), totals = { cost: costAt, means: meansAt };
const kiran = { day: DAY, pages: pages.length, outlay, emi, instalments: Number(last), loan, own, moratorium: HOLIDAY, rate, marks: { cr: crMark, tol: tolMark, avg: avgMark, low: lowMark, user: USER }, rules, stops, formulas, book: [...new Set(book)].filter((_, i, all) => i % Math.ceil(all.length / 44) === 0), check: CHECK[0], sheet, spots: { totals } };
writeFileSync(join(HERE, 'src/kiran.json'), JSON.stringify(kiran).replace(/\},\{"lakhs"/g, '},\n{"lakhs"').replace(/,"(rules|stops|sheet|spots|formulas)"/g, ',\n"$1"') + '\n');
rmSync(TMP, { recursive: true, force: true });
console.log(`prepare-assets: ${pages.length}-page PDF, ${formulas} formulas with no error, ${stops.length} slider stops; outlay ${outlay}, minimum DSCR ${low}, project IRR ${irr}`);
