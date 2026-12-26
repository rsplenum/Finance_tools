/**
 * Everything the film shows, taken from the real Kiran Packaging report (the site's sample project report, engine case
 * `cgtmse`) as it stands in this repo: the PDF's pages at 300 dpi, the Word copy's page, the workbook's cells and check
 * formulas, clean crops of the live tool, and the ratios the tool shows as its Moratorium slider moves. It stops when a
 * figure read one way differs from the same figure read another way, so the film cannot drift from the report.
 *
 *   npm run build                      (in the repo's root, once: the tool is captured from site/dist)
 *   npm run prepare:assets             (in video/; about a minute)
 *
 * Writes public/assets/*.png and src/kiran.json (committed, so a change in the engine shows as a diff).
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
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
  schedule: pageOf(/^\s*G Term loan repayment schedule/m, 'G Term loan repayment schedule'),
};
for (const [name, n] of Object.entries(at)) run('pdftoppm', ['-r', '300', '-png', '-singlefile', '-f', `${n}`, '-l', `${n}`, file('kiran.pdf'), join(OUT, `pdf-${name}`)]);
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

/* ---- the workbook: Annexure D's cells as written, and every formula in the book read for an error ---- */
const xlsx = readFileSync(file('kiran.xlsx')), part = async (p) => String(await zipPart(xlsx, p)), plain = (t) => t.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const strings = [...(await part('xl/sharedStrings.xml')).matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => plain(m[1]));
const names = [...(await part('xl/workbook.xml')).matchAll(/<sheet [^>]*name="([^"]*)"/g)].map((m) => plain(m[1]));
const cellsOf = (xml) => Object.fromEntries([...xml.matchAll(/<c r="([A-Z]+\d+)"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)].map(([, ref, attr, body = '']) => {
  const f = body.match(/<f>([\s\S]*?)<\/f>/)?.[1], v = body.match(/<v>([\s\S]*?)<\/v>/)?.[1];
  return [ref, { ...(f ? { f: `=${plain(f)}` } : {}), v: /t="s"/.test(attr) ? strings[Number(v)] : v !== undefined ? (/t="(str|e)"/.test(attr) ? v : Number(v)) : plain(body), error: /t="e"/.test(attr) }];
}));
let formulas = 0;
/** A second working of the check formulas: ROUND, SUM and the four signs over the sheet's own cells. */
const work = (f, cells) => {
  const val = (ref) => { const v = cells[ref]?.v; return typeof v === 'number' ? v : 0; };
  const js = f.slice(1).replace(/SUM\(([A-Z]+)(\d+):([A-Z]+)(\d+)\)/g, (_, a, b, c, d) => { const col = (t) => [...t].reduce((n, x) => n * 26 + x.charCodeAt(0) - 64, 0), name = (n) => (n > 26 ? String.fromCharCode(64 + Math.floor((n - 1) / 26)) : '') + String.fromCharCode(65 + ((n - 1) % 26)); let s = 0; for (let i = col(a); i <= col(c); i++) for (let r = +b; r <= +d; r++) s += val(`${name(i)}${r}`); return `(${s})`; }).replace(/\b([A-Z]{1,2}\d+)\b/g, (m) => `(${val(m)})`);
  if (!/^[\d\s.()+\-*/,eROUND]*$/.test(js)) return undefined;
  return Function('ROUND', `return ${js}`)((x, d) => Math.round((x + Number.EPSILON) * 10 ** d) / 10 ** d);
};
const sheet = {}, kept = names.indexOf('Annexure D') + 1 || stop('the workbook has no Annexure D');
for (let i = 1; i <= names.length; i++) {
  const cells = cellsOf(await part(`xl/worksheets/sheet${i}.xml`));
  for (const [ref, c] of Object.entries(cells)) {
    if (c.error || (typeof c.v === 'string' && /^#(REF|DIV|VALUE|NAME|N\/A|NUM|NULL)/.test(c.v))) stop(`the workbook holds an error in ${names[i - 1]}!${ref}`);
    if (!c.f) continue;
    formulas++;
    if (names[i - 1] === 'Annexure D') { const w = work(c.f, cells); if (w === undefined || Math.abs(w) > 1e-9 || c.v !== 0) stop(`the check in Annexure D!${ref} (${c.f}) comes to ${w}, not nil`); }
  }
  if (i === kept) for (const [ref, c] of Object.entries(cells)) if (/^[A-E]([6-9]|1\d|2[0-2])$/.test(ref) && c.v !== '') sheet[ref] = c.f ? { v: c.v, f: c.f } : { v: c.v };
}
same('The lowest DSCR', sheet.B18.v.toFixed(2), low);

/* ---- the tool itself, with Kiran loaded: clean crops, no browser around them ---- */
const { serveDist } = await import(pathToFileURL(join(REPO, 'scripts/serve-dist.mjs')).href), { launch } = await import(pathToFileURL(join(REPO, 'scripts/browser.mjs')).href);
const { BASE, server } = await serveDist(), browser = await launch();
const open = async (width) => {
  const p = await (await browser.newContext({ viewport: { width, height: 1400 }, deviceScaleFactor: 3, colorScheme: 'light', reducedMotion: 'reduce' })).newPage();
  p.setDefaultTimeout(10_000);
  await p.goto(`${BASE}/project-report/?example=guide-cgtmse`);
  await p.locator('astro-island:not([ssr]) [data-builder]').first().waitFor();
  await p.waitForFunction(() => !document.body.innerText.includes('Working it out'));
  return p;
};
const shots = {};
let moves = [];
try {
  const p = await open(1440);
  const step = async (id) => { await p.getByTestId(`rep-bar-${id}`).first().click(); await p.locator('[data-step]:not([hidden]) h2').first().waitFor(); await p.waitForTimeout(400); };
  /** One element of the page, alone, with a little of its own ground round it. */
  const crop = (name, target, pad = 6) => cropOf(p, name, target, pad), cropOf = async (p, name, target, pad = 6) => {
    await p.evaluate(() => document.activeElement?.blur()); await p.mouse.move(0, 0);
    const box = (await target.boundingBox()) ?? stop(`the tool does not show ${name}`), y = await p.evaluate(() => scrollY);
    const clip = { x: box.x - pad, y: box.y + y - pad, width: box.width + 2 * pad, height: box.height + 2 * pad };
    await p.screenshot({ path: join(OUT, `ui-${name}.png`), clip, fullPage: true, animations: 'disabled', caret: 'hide' });
    shots[name] = { w: Math.round(clip.width), h: Math.round(clip.height) };
  };
  /** A field with its label, its box and the figure read back in words; what the field explains below is left out. */
  const field = async (name, id) => {
    const box = await p.evaluate((i) => { const el = document.getElementById(i), label = document.querySelector(`label[for="${i}"]`).getBoundingClientRect(), row = el.parentElement.getBoundingClientRect(), said = document.getElementById(`${i}-short`)?.getBoundingClientRect(); return { x: row.left, y: label.top + scrollY, w: row.width, h: (said?.bottom ?? row.bottom) - label.top }; }, id);
    await p.evaluate(() => document.activeElement?.blur());
    const clip = { x: box.x - 6, y: box.y - 6, width: box.w + 12, height: box.h + 12 };
    await p.screenshot({ path: join(OUT, `ui-${name}.png`), clip, fullPage: true, animations: 'disabled', caret: 'hide' });
    shots[name] = { w: Math.round(clip.width), h: Math.round(clip.height) };
  };
  await step('kind'); await crop('activity', p.locator('label:has(#fld-kind-making)'));
  await step('cost'); await field('building', 'fld-cost-building'); await field('machinery', 'fld-cost-machinery');
  await step('loan'); await field('loan', 'fld-tl-amount'); await field('rate', 'fld-tl-rate'); await field('tenure', 'fld-tenure');
  await crop('means', p.locator('[data-step]:not([hidden]) dl').first(), 0);
  { const q = await open(320); await q.getByTestId('rep-bar-loan').first().click(); await q.waitForTimeout(500); await cropOf(q, 'means-narrow', q.locator('[data-step]:not([hidden]) dl').first(), 0); await q.context().close(); }
  // The loan's box before it is filled, for the frames in which it is.
  { const was = await p.inputValue('#fld-tl-amount'); await p.fill('#fld-tl-amount', ''); await p.waitForTimeout(300); await field('loan-empty', 'fld-tl-amount'); await p.fill('#fld-tl-amount', was); await p.waitForTimeout(300); }
  /* the Moratorium slider, a month at a time: the figures the tool shows at each stop */
  await step('check');
  const slider = p.getByTestId('rep-lever-moratorium').first().getByRole('slider'), read = async () => {
    const t = (await p.locator('.cock-ratios').first().innerText()).replace(/\s+/g, ' ');
    const get = (re, what) => t.match(re)?.[1] ?? stop(`the trial shows no ${what}: ${t.slice(0, 300)}`);
    return { months: planned + Number(await slider.getAttribute('aria-valuenow')), cr: get(/Current ratio (?:Meets|Misses): ([\d.]+)/, 'current ratio'), tol: get(/TOL\/TNW (?:Meets|Misses): ([\d.]+)/, 'TOL/TNW'), avg: get(/Average DSCR (?:Meets|Misses): ([\d.]+)/, 'average DSCR'), low: get(/(?:Minimum|Lowest) DSCR (?:Meets|Misses): ([\d.]+)/, 'minimum DSCR') };
  };
  // The slider counts months away from the plan: the head above it says the planned moratorium.
  const planned = Number((await p.getByTestId('rep-lever-moratorium').first().innerText()).match(/(\d+)\s+months/)?.[1] ?? stop('the slider does not say the planned moratorium'));
  await slider.focus(); await crop('moratorium', p.getByTestId('rep-lever-moratorium').first());
  for (let i = 0; i < 4; i++) { if (i) { await slider.focus(); await p.keyboard.press('ArrowUp'); await p.waitForTimeout(900); } moves.push(await read()); }
} finally { await browser.close(); server.close(); }

/* ---- the same moves worked straight through the engine, which also gives the project IRR at each stop ---- */
const { carriedCase } = await e.load('site/src/report/carry.ts'), { preview } = await e.load('site/src/report/model.ts'), { readAll, reportDoc } = await e.load('site/src/report/document.ts');
for (const m of moves) {
  const base = carriedCase('cgtmse', '', TODAY), s = { ...base, loan: { ...base.loan, moratoriumMonths: `${m.months}` } }, p = preview(s), text = JSON.stringify(reportDoc(readAll(s, p), p, DAY));
  const at = (label) => text.match(new RegExp(`"label":"${label}"(?:,"sub":"[^"]*")?,"value":"([\\d.]+%?)"`))?.[1] ?? stop(`the report has no ${label} at ${m.months} months`);
  for (const [label, k] of [['Current ratio', 'cr'], ['TOL/TNW', 'tol'], ['Average DSCR', 'avg'], ['Minimum DSCR', 'low']]) same(`${label} at ${m.months} months`, at(label), m[k]);
  m.irr = at('Project IRR');
}
for (const [k, v] of Object.entries({ cr, tol, avg, low, irr })) same(`${k} in the PDF and the tool`, v, moves[0][k]);
await e.close(); rmSync(TMP, { recursive: true, force: true });

const row = glance.split('\n'), under = (head) => row[row.findIndex((l) => l.includes(head)) + 1].match(/[≥≤]\s*\d+\.\d+/g).map((t) => Number(t.slice(1)));
const [crMark, tolMark, , avgMark] = under('Current ratio'), [lowMark] = under('Minimum DSCR');
const emi = `₹${once(schedule, /Instalment: ₹([\d,]+) a month/, 'the instalment')}`, last = pages.slice(at.schedule - 1).join('\n').match(/[A-Z][a-z]{2} \d{4}\s+(\d+)\s+[\d,]+\s+[\d,]+\s+0\b/)?.[1] ?? stop('the schedule does not end at nil');
const adverse = once(pages[at.sensitivity - 1], /Adverse case · [\s\S]{0,120}?(\d\.\d\d) · 20/, 'the adverse case’s minimum DSCR');
const lakh = `₹${(Math.round(num(outlay) / 1000) / 100).toFixed(2)} lakh`;
const kiran = { day: DAY, pages: pages.length, at, outlay, lakh, emi, instalments: Number(last), adverse, loan, own, rate, marks: { cr: crMark, tol: tolMark, avg: avgMark, low: lowMark }, moves, formulas, sheet, shots };
writeFileSync(join(HERE, 'src/kiran.json'), `${JSON.stringify(kiran, null, 1)}\n`);
console.log(`prepare-assets: ${pages.length}-page PDF, ${formulas} formulas with no error, ${Object.keys(shots).length} crops; outlay ${outlay}, minimum DSCR ${low}, project IRR ${irr}`);
