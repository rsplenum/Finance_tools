/**
 * Site check (0 violations required): what must hold for any page that does the job (CHECKS1, D-TECH-113). Serves
 * site/dist the way Cloudflare Pages does and opens every built page in Chromium at 390 px, light and dark: no sideways
 * scroll, no input under 16 px, a title, a description and one h1, no script error or missing file, no light flash for a
 * dark-mode visitor. Then each tool's golden cases go in through its fields, found by their labels (`field=`,
 * scripts/field.mjs), and the figures come out: a line holds the figures and the verdict word, never the sentence
 * (`expectFigures`). The three files are downloaded and read back (scripts/read-doc.mjs); the notices, the privacy
 * lines, Undo and reload hold; and no default path asks more fields than Rahul listed (`asked`, and every page's count
 * as it loads in scripts/load-baseline.json: CLAUDE.md rule 17).
 * Then the design checks (scripts/design-checks.mjs: axe, contrast, focus, target sizes, Tab reach, 320 px, every tool
 * state with no word cut from 360 to 1440 px (F-1 point 1), reduced
 * motion) and what a page must never do (scripts/forbidden-checks.mjs). The look is no part of this check: `npm run look`
 * (scripts/look-report.mjs) prints it and never fails.
 * Run after `npm run build`. The browser comes from scripts/browser.mjs (no variable needed). `--quick` (D-TECH-63) opens only
 * the pages this branch's change reaches (scripts/site-pages.mjs: since CHK2, those whose built bytes differ from the
 * merge-base's), and the motion checks only when home is one. `--failed` (SHIP1) opens only the pages the last runs left
 * failing (none on record: every page); with `--quick`, the pages of either. `--shards=N` (CHK2) splits the pages
 * across N runs at once, a browser each. `--shard=i/N --report=<file>` (CHK3) is CI's: part i of N jobs at once, its
 * pages `splitPages`'s i-th, and the file keeps what it opened for CI's last job, which proves the parts opened every page once.
 * CHECKS2: each block is a named check (`check`, `checkAll`); `--again` reruns only the checks the last runs left failing,
 * on their pages (.site-check-checks.json), or `SITE_CHECK_ONLY=dscr-3,cma-2` names them. A page's checks run in
 * SITE_CHECK_TABS tabs at once (3 by default, 1 in CI), and each finding is said as it is met (SITE_CHECK_LOG=0 quiets it;
 * in CI it is off unless SITE_CHECK_LOG=1).
 */
import { AsyncLocalStorage } from 'node:async_hooks';
import { spawn } from 'node:child_process';
import { existsSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { dirname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './browser.mjs';
import { docxLines, docxPart, formulaParts, pdfPages, pdfRepeats, workbook } from './read-doc.mjs';
import { DIST, serveDist } from './serve-dist.mjs';
import { clipSweep, CLIP_WIDTHS, designChecks, eligR1, FIXED_AT, openAt, PROJ_P, projectionsP, walkEligibility } from './design-checks.mjs';
import { questionsCheck } from './load-measure.mjs';
import { ASKING, caseSummary, FIGURE_MAX, measuresOwn, PROPORTION_WIDTHS, proportionFindings, SPACE_WIDTHS, spaceFindings, TITLE_MAX, TOOL_PAGES, wizardWalk } from './wizard-checks.mjs';
import { forbiddenChecks } from './forbidden-checks.mjs';
import './field.mjs';
import { changedFiles, checkKey, endRun, fingerprints, keptPages, pagesReached, pagesToOpen, passesOf, splitPages, startRun } from './site-pages.mjs';
import { repPro, repReady, repSimple, stepped, tapHead, toLast } from './stepped.mjs';
import { say } from './figures.mjs';
import { checkBuiltAds } from './ads-check.mjs';

// The worked cases' figures, read from the map by id (docs/twins.json, held to the engine by tests/map.test.ts; MAP1):
// never typed here, so a figure the engine moves reaches this check with it. `nums` keeps a figure's numbers as
// expectFigures reads them ('6 years 3 months' → '6 3').
const nums = (t) => t.match(/\d[\d,.]*/g).join(' ');
const FIG = {
  aLargest: say('case-a.largest'), aLakh: say('case-a.largest', 'lakh'), exampleLakh: say('example.carries', 'lakh'),
  sLakh: say('case-s.carries', 'lakh'), sLonger: say('case-s.longer-emi'), sLeast: say('case-s.least', 'years'),
  sLeastEmi: say('case-s.least-emi'), sLeastSaved: say('case-s.least-saved'), metalsLoan: say('sample-metals.loan'),
};

const { BASE, server } = await serveDist();

// Every built page, so a new page is checked without being listed here; with --quick, those the change touches; with
// --failed, those the last runs left failing.
const built = (await readdir(DIST, { recursive: true }))
  .filter((f) => f.endsWith('.html'))
  .map((f) => '/' + f.split(sep).join('/').replace(/(^|\/)index\.html$/, '$1'))
  .sort();
const flags = ['--quick', '--failed', '--again'].filter((f) => process.argv.includes(f));
// CHECKS2: the checks the last runs left failing, by name (`check` below), kept beside the pages (.site-check-failed.json).
const LAST_CHECKS = fileURLToPath(new URL('../.site-check-checks.json', import.meta.url));
const lastChecks = () => { try { return JSON.parse(readFileSync(LAST_CHECKS, 'utf8')).checks; } catch { return null; } };
const AGAIN = flags.includes('--again') ? lastChecks() : null;
if (flags.includes('--again') && !AGAIN) console.log('site check --again: no failed check on record, so every check of the failed pages');
const ONLY = process.env.SITE_CHECK_ONLY ? new Set(process.env.SITE_CHECK_ONLY.split(',')) : AGAIN ? new Set(AGAIN) : null;

// A part of a split run (CHK2) opens the pages its parent gives it.
const PART = process.env.SITE_CHECK_PART;
if (ONLY && PART === undefined) console.log(`site check: only ${[...ONLY].join(' ')}`);
// CHK3: CI's full check runs this as N jobs at once, `--shard=i/N`, each on its part of every built page (splitPages, the
// same split as --shards), so the check waits for its slowest part. `--report=<file>` writes what the part opened and
// found; CI's last job reads every part's (`node scripts/site-pages.mjs --shards-cover`) and fails unless each built page
// was opened by exactly one part. A part checks its pages whole, the site-wide checks too, as a part of --shards does.
const T0 = Date.now();
// CHECKS2: each finding said as it is met, and each page as it opens; quiet in CI unless SITE_CHECK_LOG=1, off with 0.
const LOG = process.env.SITE_CHECK_LOG ? process.env.SITE_CHECK_LOG !== '0' : !process.env.CI;
const SHARD_ARG = process.argv.find((a) => a.startsWith('--shard='));
const SHARD = SHARD_ARG ? SHARD_ARG.slice(8).match(/^(\d+)\/(\d+)$/)?.slice(1).map(Number) : null;
const REPORT = process.argv.find((a) => a.startsWith('--report='))?.slice(9);
if (SHARD_ARG && (!SHARD || SHARD[0] < 1 || SHARD[0] > SHARD[1] || flags.length || process.argv.some((a) => a.startsWith('--shards=')))) {
  console.log(`site check: ${SHARD_ARG} wants i/N with 1 ≤ i ≤ N, and opens its part of every page: no --quick, --failed or --shards with it`);
  process.exit(2);
}
// KEEP1: `--keep=<file>` (CI's, with --shard): the pages CI kept as passed. A page of this part that passed before on the same
// built bytes, under the same check, is skipped and reported as kept; the part stays the same split, so a re-run part
// opens its own failed pages again.
const KEEP = SHARD ? process.argv.find((a) => a.startsWith('--keep='))?.slice(7) : undefined;
const FP = SHARD && REPORT ? fingerprints() : null, KEY = FP ? checkKey() : null;
const MINE = SHARD ? splitPages(built, SHARD[1])[SHARD[0] - 1] ?? [] : [];
const PASSED_BEFORE = KEEP ? keptPages(MINE, await readFile(KEEP, 'utf8').then(JSON.parse, () => null), KEY, FP) : [];
const pages = PART !== undefined ? built.filter((p) => PART.split(',').includes(p))
  : SHARD ? MINE.filter((p) => !PASSED_BEFORE.includes(p))
  : pagesToOpen(built, { quick: flags.includes('--quick'), failed: flags.includes('--failed') || flags.includes('--again'), files: flags.includes('--quick') ? changedFiles() : null,
    reach: (files, all) => { const r = pagesReached(all, files); console.log(`site check --quick: ${r.why}`); return r.pages; } });
const quick = pages.length < built.length;
const touched = (path) => pages.includes(path);
// The motion checks wait seconds on each page; a run that leaves home out (--quick) skips them. A part runs them on its pages
// when its whole run would (CHK3): every CI part, and a part of --shards when the run it belongs to holds home.
const MOTION = SHARD ? true : PART !== undefined && process.env.SITE_CHECK_MOTION ? process.env.SITE_CHECK_MOTION === '1' : touched('/');
/** CHK3: a part's report for CI's last job; written only at the part's end, so a part cut short leaves none. */
async function report(found) {
  if (!SHARD || !REPORT) return;
  await mkdir(dirname(REPORT), { recursive: true });
  const passed = FP ? passesOf({ opened: pages, kept: PASSED_BEFORE, violations: found, all: built, fp: FP }) : {};
  await writeFile(REPORT, JSON.stringify({ shard: SHARD[0], of: SHARD[1], built, pages, kept: PASSED_BEFORE, key: KEY, unnamed: FP?.['*'], passed, violations: found, finished: true, motion: MOTION, secs: Math.round((Date.now() - T0) / 1000) }) + '\n');
}
if (!pages.length) {
  await report([]);
  console.log(SHARD ? `site check: part ${SHARD.join(' of ')} has no page to open (${built.length} pages in ${SHARD[1]} parts${PASSED_BEFORE.length ? `; kept, passed before on the same bytes: ${PASSED_BEFORE.join(' ')}` : ''}): 0 violations` : 'site check: --quick, no page touched: 0 violations');
  server.close();
  process.exit(0);
}
// A run that stops before its end leaves every page for --failed; its end writes the pages still failing.
const lastRun = PART === undefined && !SHARD ? startRun() : null;
const RESULT = 'site check part: ';
const shards = PART === undefined ? Number(process.argv.find((a) => a.startsWith('--shards='))?.slice(9) ?? 1) : 1;
// CHK2: `--shards=N` splits the pages across N runs of this check at once, a browser each, so a change that touches
// every page waits for the slowest part, not for the sum. Each part opens its pages and runs every check of those pages,
// the site-wide ones too; this run merges what they find and keeps the record for --failed. A part that stops before its
// end is a violation that names no page, so --failed then opens every page. CI runs the parts as jobs, --shard=i/N (CHK3).
if (shards > 1 && pages.length > 1) {
  server.close();
  const parts = splitPages(pages, shards);
  const results = await Promise.all(parts.map((part) => new Promise((done) => {
    const t0 = Date.now();
    const child = spawn(process.execPath, [fileURLToPath(import.meta.url)], { env: { SITE_CHECK_TABS: '1', ...process.env, SITE_CHECK_PART: part.join(','), SITE_CHECK_MOTION: MOTION ? '1' : '0' }, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { out += d; if (LOG) process.stderr.write(d); });
    child.on('close', (code) => {
      const line = out.split('\n').find((l) => l.startsWith(RESULT));
      let res = null;
      try { res = line ? JSON.parse(line.slice(RESULT.length)) : null; } catch { /* a part cut short mid-line */ }
      done({ part, code, res, out, secs: Math.round((Date.now() - t0) / 1000) });
    });
  })));
  const found = [...new Set(results.flatMap((r) => r.res?.violations
    ?? [`the site check's part on ${r.part.join(' ')} stopped before its end (exit ${r.code}): ${r.out.trim().split('\n').slice(-3).join(' | ').slice(0, 300)}`]))];
  const sum = (k) => results.reduce((t, r) => t + (r.res?.[k] ?? 0), 0), most = (k) => Math.max(0, ...results.map((r) => r.res?.[k] ?? 0));
  const left = endRun({ before: lastRun, checked: pages, all: built, violations: found });
  endChecks(results.flatMap((r) => r.res?.ran ?? []), results.flatMap((r) => r.res?.failed ?? (r.res ? [] : ['?'])));
  console.log(`site check: ${pages.length} pages at 390 px, light and dark: ${found.length} violations${quick ? ` (${flags.join(' ')}: ${pages.join(' ')}; the full check before a PR)` : ''}`);
  console.log(`in ${parts.length} parts at once: ${results.map((r) => `${r.part.join(' ')} ${r.secs} s`).join('; ')}`);
  if (left) console.log(`--failed next opens ${left.pages === 'all' ? `every page (${left.why})` : left.pages.join(' ')}`);
  console.log(`design checks: ${sum('design')} findings; words whole in ${sum('looks')} looks at ${CLIP_WIDTHS.join(', ')} px; questions as each page loads: ${sum('asks')} pages within scripts/load-baseline.json; ${most('weight') ? `home weighs ${most('weight')} KB as it loads` : 'no motion check (home not touched)'}`);
  console.log(`downloads on a slow phone (CPU ×4): ${sum('timed')} timed, slowest ${most('slowest')} ms (cap ${most('cap')} ms)`);
  for (const x of found) console.log(`  - ${x}`);
  if (process.env.GITHUB_ACTIONS) for (const x of found) console.log(`::error title=site check::${String(x).replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A')}`);
  process.exit(found.length ? 1 : 0);
}

// CHECKS2: every finding is pushed inside a named check (AsyncLocalStorage carries the name through its awaits), so the run
// knows which checks failed; a finding outside any check (the built files' sweeps above them) is 'site'.
const inCheck = new AsyncLocalStorage();
const failedChecks = new Set(), ran = [];
class Found extends Array {
  push(...x) { failedChecks.add(inCheck.getStore() ?? 'site'); return super.push(...x); }
}
const violations = new Found();
// A page's checks in TABS tabs at once (CHECKS2): each opens its own context already. CI keeps one, so the downloads'
// timing (Q1) is measured with nothing else running; its five parts already run at once.
const TABS = Math.max(1, Number(process.env.SITE_CHECK_TABS ?? (process.env.CI ? 1 : 3)) || 1);
const running = [];
let free = TABS;
const queue = [];
const slot = () => (free > 0 ? (free--, Promise.resolve()) : new Promise((r) => queue.push(r)));
const release = () => { const next = queue.shift(); if (next) next(); else free++; };
/** Runs `fn` as the check `name` when it is asked for (ONLY) and, for `check`, when its page is opened; a check that throws
 * is a finding on its page, and the run goes on. */
function runCheck(name, page, fn) {
  if (ONLY && !ONLY.has(name)) return;
  ran.push(name);
  running.push(slot().then(() => inCheck.run(name, async () => {
    const t = Date.now();
    try { await fn(); } catch (e) { violations.push(`${page ?? '/'}: the check ${name} stopped: ${String(e?.message ?? e).split('\n')[0].slice(0, 200)}`); }
    finally { release(); if (LOG && Date.now() - t > 500) console.error(`[${Math.round((Date.now() - T0) / 1000)}s] ${name} done in ${Math.round((Date.now() - t) / 1000)} s`); }
  })));
}
const check = (name, page, fn) => { if (touched(page)) runCheck(name, page, fn); };
/** A check that picks its own pages (a loop over several, or every page). */
const checkAll = (name, page, fn) => runCheck(name, page, fn);
/** Keeps the failed checks by name for --again: those failing now, and those failing before that this run did not run. */
function endChecks(names, failed) {
  // A part that stopped before its end names no check: every check of the failed pages next time.
  if (failed.includes('?')) { if (existsSync(LAST_CHECKS)) unlinkSync(LAST_CHECKS); return; }
  const before = lastChecks() ?? [];
  const now = [...new Set([...before.filter((x) => !names.includes(x)), ...failed])].filter((x) => x !== 'site').sort();
  if (now.length) writeFileSync(LAST_CHECKS, JSON.stringify({ checks: now }) + '\n');
  else if (existsSync(LAST_CHECKS)) unlinkSync(LAST_CHECKS);
  if (now.length) console.log(`--again next runs ${now.join(' ')}`);
}

// D-BIZ-03: the brand notice, word for word as rule 4 of docs/TRADEMARKS.md gives it, read below on the planning estimate
// and in its six downloads; and, by rule 1, no logo or product image: site/public and the built site hold no image but the favicon
// and the home films' stills (FILM1, FILM3), frames of our own DSCR and estimate pages that scripts/film1-clip.mjs and film3-clip.mjs take; they show no brand.
// And the sample papers' pages on home (HOME2), the first, one inside and those fanned behind it (HERO2): our own PDFs
// drawn at build time (site/src/home/pictures.ts), no brand.
const TM = await readFile(fileURLToPath(new URL('../docs/TRADEMARKS.md', import.meta.url)), 'utf8');
const NOTICE = TM.slice(TM.indexOf('4. This notice')).split('\n').find((l) => l.trim().startsWith('> '))?.trim().slice(2) ?? '(rule 4 not found)';
const SHORT = NOTICE.split(/(?<=\.) /).slice(0, 2).join(' '); // its first two sentences: the bill names brands but shows none of our prices (D-BIZ-05)
const OURS = ['favicon.svg', 'film/dscr.jpg', 'film/estimate.jpg'];
for (const [dir, label] of [[fileURLToPath(new URL('../site/public/', import.meta.url)), 'site/public'], [DIST, 'the built site']]) {
  const images = (await readdir(dir, { recursive: true })).filter((f) => /\.(png|jpe?g|gif|webp|avif|svg|ico|bmp|tiff?)$/i.test(f) && !OURS.includes(f.replaceAll('\\', '/')) && !/^samples[\\/][a-z-]+-(first|inside|p\d+)-\d+\.webp$/.test(f));
  if (images.length) violations.push(`${label} holds an image besides the favicon (docs/TRADEMARKS.md, rule 1: no logos or product photos): ${images.join(', ')}`);
}
// D-BIZ-07: every page's footer links the policy pages (Refunds only once something has a price); each policy page carries the draft mark while LEGAL_DRAFT
// holds, and no page a draft mark or a gap once it does not; the owner's email and grievance officer show on the Contact
// page only, and no page a PAN or a GSTIN (the owner's word, 18-10-2026). Read from site.ts and the built HTML.
const SITE_TS = await readFile(fileURLToPath(new URL('../site/src/site.ts', import.meta.url)), 'utf8');
const policyHrefs = [...(SITE_TS.match(/export const POLICIES = \[([\s\S]*?)\] as const/)?.[1] ?? '').matchAll(/href: '([^']+)'/g)].map((m) => m[1]);
const legalDraft = /export const LEGAL_DRAFT = true;/.test(SITE_TS);
// H-1 point 8: no Refunds link in any footer while nothing has a price (PAID in site.ts follows Rahul's "go live", `live`
// in engine/data/price.json, PAY1); its page stays built.
const paid = JSON.parse(await readFile(fileURLToPath(new URL('../engine/data/price.json', import.meta.url)), 'utf8')).live === true;
const footerHrefs = policyHrefs.filter((h) => paid || h !== '/refunds/');
const own = (name) => SITE_TS.match(new RegExp(`export const ${name} = '([^']+)'`))?.[1];
const contactOnly = [['the contact email', own('CONTACT_EMAIL')], ['the grievance officer’s name', own('GRIEVANCE_OFFICER')]];
if (policyHrefs.length !== 6 || contactOnly.some(([, v]) => !v)) violations.push('D-BIZ-07: site.ts no longer gives the six POLICIES (About among them, ADS1), CONTACT_EMAIL and GRIEVANCE_OFFICER as the site check reads them');
for (const f of (await readdir(DIST, { recursive: true })).filter((f) => f.endsWith('.html'))) {
  const path = '/' + f.split(sep).join('/').replace(/(^|\/)index\.html$/, '$1');
  const html = await readFile(join(DIST, f), 'utf8');
  const nav = html.match(/<nav[^>]*data-policies[^>]*>([\s\S]*?)<\/nav>/)?.[1] ?? '';
  const unlinked = footerHrefs.filter((h) => !nav.includes(`href="${h}"`));
  if (unlinked.length) violations.push(`${path}: the footer does not link ${unlinked.join(', ')} (D-BIZ-07)`);
  if (!paid && nav.includes('href="/refunds/"')) violations.push(`${path}: the footer links Refunds while nothing has a price (H-1 point 8, PAID in site.ts)`);
  if (legalDraft && policyHrefs.includes(path) && path !== '/about/' && !html.includes('data-draft')) violations.push(`${path}: a policy page without its draft mark while LEGAL_DRAFT holds (D-BIZ-07)`);
  if (!legalDraft && /data-(draft|gap)\b/.test(html)) violations.push(`${path}: a draft mark or a gap left with LEGAL_DRAFT false (D-BIZ-07)`);
  for (const [what, v] of contactOnly) if (v && path !== '/contact/' && html.includes(v)) violations.push(`${path}: shows ${what}, which the owner allowed on the Contact page only (D-BIZ-07)`);
  const text = html.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ');
  if (/[A-Z]{5}\d{4}[A-Z]/.test(text)) violations.push(`${path}: shows a PAN or a GSTIN, which stay off the site until payments (D-BIZ-07)`);
}
// ADS1 (D-BIZ-35): Google's code and its one ad only on a guide page, ads.txt only with Rahul's publisher ID (scripts/ads-check.mjs).
for (const v of await checkBuiltAds(DIST)) violations.push(v);
// MAP1: sitemap.xml lists every built page but 404 and nothing else, at the address in astro.config.mjs; robots.txt
// points to it and blocks nothing (a blocked crawler never reads the noindex header); the /site-map/ page links every
// built page but 404 and itself, and every page's footer links it. Read from the built files.
{
  const CONFIG = await readFile(fileURLToPath(new URL('../site/astro.config.mjs', import.meta.url)), 'utf8');
  const site = CONFIG.match(/site: '([^']+)'/)?.[1]?.replace(/\/$/, '');
  const xml = await readFile(join(DIST, 'sitemap.xml'), 'utf8').catch(() => '');
  const robots = await readFile(join(DIST, 'robots.txt'), 'utf8').catch(() => '');
  const want = built.filter((p) => p !== '/404.html');
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  if (!site) violations.push('MAP1: astro.config.mjs gives no `site` for the site map');
  else if (!xml) violations.push('MAP1: the build wrote no sitemap.xml');
  else {
    const paths = locs.map((l) => (l.startsWith(site + '/') ? l.slice(site.length) : `(another address) ${l}`));
    for (const p of want.filter((p) => !paths.includes(p))) violations.push(`MAP1: ${p} is missing from sitemap.xml`);
    for (const p of paths.filter((p) => !want.includes(p))) violations.push(`MAP1: sitemap.xml lists ${p}, which is not a built page`);
  }
  if (!robots.includes(`Sitemap: ${site}/sitemap.xml`)) violations.push('MAP1: robots.txt does not point to the sitemap');
  if (/^Disallow:\s*\S/m.test(robots)) violations.push('MAP1: robots.txt blocks a path, so crawlers would never read its noindex header');
  const mapHtml = await readFile(join(DIST, 'site-map', 'index.html'), 'utf8').catch(() => '');
  const mapMain = mapHtml.match(/<main[\s\S]*?<\/main>/)?.[0] ?? '';
  if (!mapHtml) violations.push('MAP1: no /site-map/ page was built');
  else for (const p of want.filter((p) => p !== '/site-map/' && !mapMain.includes(`href="${p}"`))) violations.push(`MAP1: the /site-map/ page does not link ${p}`);
  for (const f of (await readdir(DIST, { recursive: true })).filter((f) => f.endsWith('.html'))) {
    const html = await readFile(join(DIST, f), 'utf8');
    const foot = html.match(/<footer[\s\S]*?<\/footer>/)?.[0] ?? '';
    if (!/<a href="\/site-map\/"[^>]*data-site-map/.test(foot)) violations.push(`/${f}: the footer does not link the site map (MAP1)`);
  }
}
const browser = await launch();
/** The worked cases as saved drafts (EMPTY1), held to the cases by tests/drafts.test.ts: [key, on the device, draft]. */
const SEEDS = JSON.parse(await readFile(fileURLToPath(new URL('../tests/fixtures/drafts.json', import.meta.url)), 'utf8'));
const DRAFTS = Object.fromEntries(Object.entries(SEEDS).map(([name, d]) => {
  const [tool, device] = name.startsWith('report') ? ['report', true] : name.startsWith('estimate') ? ['plan', false] : name.startsWith('schedule') ? ['schedule', false] : ['cma', false];
  return [name, [`draft:${tool}:v1`, device, JSON.stringify(d)]];
}));

/** Taps Carry on where kept answers wait on their card (MODE2, worked/Resume.tsx); a page with none goes on. */
async function carryOn(page) {
  const go = page.getByTestId("resume-go");
  await go.waitFor({ timeout: 3000 }).catch(() => {});
  if (!(await go.count())) return;
  await go.first().click();
  // The answers draw with the click; the head or step they open on follows in an effect a frame later (the CMA, the
  // report), so wait for the card to go and the page to settle before anything reads where it stands.
  await page.getByTestId('resume').waitFor({ state: 'detached', timeout: 3000 }).catch(() => {});
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 50)))));
}

/** Opens a page at 390 px. `stored` is a saved theme choice; `blockScripts` loads the page without its script files;
 * `draft` names a worked case in tests/fixtures/drafts.json, put back as the user's saved draft (every tool opens empty, EMPTY1);
 * `device` is what the device already keeps (localStorage, key to value), put there once before the page first loads;
 * `width` another window than the phone's. */
async function open(path, { scheme = 'light', stored, blockScripts = false, at = FIXED_AT, events, userAgent, draft, device, width = 390 } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height: width > 800 ? 900 : 844 }, colorScheme: scheme, userAgent });
  if (device) await ctx.addInitScript((kept) => { if (!sessionStorage.getItem('kept-before')) { for (const [k, val] of Object.entries(kept)) localStorage.setItem(k, val); sessionStorage.setItem('kept-before', '1'); } }, device);
  // Interaction data (UD1): `events` collects each batch the page sends, as the live Worker would get it.
  if (events) {
    await ctx.addInitScript(() => { window.__EVENTS__ = '/api/e'; });
    await ctx.route('**/api/e', (r) => { events.push(r.request().postData() ?? ''); return r.fulfill({ status: 204 }); });
  }
  if (stored) await ctx.addInitScript((v) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('app-theme', v); sessionStorage.setItem('seeded', '1'); } }, stored);
  if (blockScripts) await ctx.route('**/*.js', (r) => r.abort());
  if (draft) await ctx.addInitScript(([key, device, d]) => { if (!sessionStorage.getItem('drafted')) { (device ? localStorage : sessionStorage).setItem(key, d); sessionStorage.setItem('drafted', '1'); } }, DRAFTS[draft]);
  const page = await ctx.newPage();
  // A fixed day, so the front door's "this month" (October 2026) and the documents' dates never depend on when this runs.
  await page.clock.setFixedTime(new Date(at));
  // SITE_CHECK_LOG=1 says each page as it opens and each finding as it is met, with the seconds so far: where a slow or
  // stuck run stands (ANSWER2a: a run on a changed page gave no sign for twenty minutes).
  const say = (m) => { if (LOG) console.error(`[${Math.round((Date.now() - T0) / 1000)}s${inCheck.getStore() ? ` ${inCheck.getStore()}` : ''}] ${m}`); };
  say(`open ${path} (${scheme})`);
  // A finding met in a page event (an error, a missing file) comes outside the check's own awaits: it keeps the check's name.
  const owner = inCheck.getStore();
  const v = (m) => { say(m); return inCheck.run(owner, () => violations.push(`${path} (${scheme}${stored ? `, saved ${stored}` : ''}${blockScripts ? ', no scripts' : ''}): ${m}`)); };
  page.on('pageerror', (e) => v(`script error: ${e.message}`));
  if (!blockScripts) {
    page.on('console', (m) => { if (m.type() === 'error') v(`console error: ${m.text()}`); });
    page.on('response', (r) => { if (r.status() >= 400) v(`missing file ${new URL(r.url()).pathname} (${r.status()})`); });
  }
  const res = await page.goto(BASE + path, { waitUntil: 'networkidle' });
  if (res?.status() !== 200) v(`HTTP ${res?.status()}`);
  // An island behind a closed line wakes when it is opened (client:visible, the typed quotation, UXR7).
  if (!blockScripts) await page.waitForFunction(() => ![...document.querySelectorAll('astro-island[ssr]')].some((i) => !i.closest('details:not([open])')), null, { timeout: 10000 })
    .catch(() => v('an interactive part did not start'));
  const isDark = () => page.evaluate(() => document.documentElement.classList.contains('dark'));
  // A kept draft waits on its card (MODE2): the checks that open a worked case carry on from it, as a returning reader would.
  if (draft && !blockScripts) await carryOn(page);
  // The report opens on its form, one head in hand (MODE3, ledger UX-24.1): no first screen and no walk to pass.
  if (!blockScripts && /^\/project-report\/(\?|$)/.test(path)) await repReady(page).catch(() => v('UX-24.1: the report did not open on its form'));
  return { page: /^\/(project-report|dscr|estimate|cma)\//.test(path) ? stepped(page) : page, ctx, v, isDark };
}


/** Runs in the page: layout, text and contrast facts. */
function audit() {
  const de = document.documentElement;
  const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  cv.canvas.width = cv.canvas.height = 1;
  const rgba = (c) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); return cv.getImageData(0, 0, 1, 1).data; };
  const lum = ([r, g, b]) => [r, g, b].map((x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; })
    .reduce((s, x, i) => s + x * [0.2126, 0.7152, 0.0722][i], 0);
  const bgOf = (el) => { for (let e = el; e; e = e.parentElement) { const c = rgba(getComputedStyle(e).backgroundColor); if (c[3] > 128) return c; } return rgba('Canvas'); };
  const shown = (el) => { const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 && getComputedStyle(el).visibility !== 'hidden'; };
  const lowContrast = [];
  for (const el of document.body.querySelectorAll('*')) {
    const hasText = el.matches('input, textarea, select') || [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!hasText || !shown(el)) continue;
    const s = getComputedStyle(el), a = lum(rgba(s.color)), b = lum(bgOf(el));
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const large = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.66 && +s.fontWeight >= 700);
    if (ratio < (large ? 3 : 4.5)) lowContrast.push(`${el.tagName.toLowerCase()} "${(el.textContent || el.id).trim().slice(0, 30)}" ${ratio.toFixed(1)}:1`);
  }
  // Words run together: in a flex or grid box with no gap each run of text and each child is its own item, and the space
  // at an item's edge is dropped ("View<span> report</span> sample" read "Viewreportsample" at 1440 px, TIERS).
  const joined = [];
  for (const el of document.body.querySelectorAll('*')) {
    const s = getComputedStyle(el);
    if (!/flex|grid/.test(s.display) || parseFloat(s.columnGap) > 0 || !shown(el)) continue;
    const items = [];
    let run = null;
    for (const n of el.childNodes) {
      if (n.nodeType === 3) { if (run === null) items.push((run = { t: '' })); run.t += n.textContent; continue; }
      const k = n.nodeType === 1 && getComputedStyle(n);
      if (!k || ['none', 'contents'].includes(k.display) || ['absolute', 'fixed'].includes(k.position)) continue;
      run = null; items.push({ t: n.textContent, el: true });
    }
    const words = items.filter((i) => i.t.trim());
    if (words.length > 1 && words.some((i) => !i.el) && words.some((a, i) => i < words.length - 1 && (/\s$/.test(a.t) || /^\s/.test(words[i + 1].t)))) joined.push(`${el.tagName.toLowerCase()} "${el.textContent.trim().replace(/\s+/g, ' ').slice(0, 40)}"`);
  }
  // A year broken at its hyphen ("2027-/28", RC-4): each financial year shown stays on one line (keepYears in fields.tsx).
  const brokenYears = [];
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = tw.nextNode());) {
    if (!n.parentElement || !shown(n.parentElement) || n.parentElement.closest(".sr-only")) continue;
    for (const m of n.data.matchAll(/\d{4}-\d{2}\b/g)) {
      const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length);
      const rs = [...r.getClientRects()].filter((x) => x.width > 0);
      if (rs.length > 1 && rs.at(-1).top - rs[0].top > 4) brokenYears.push(`"${n.data.slice(Math.max(0, m.index - 30), m.index + 7).trim()}" in ${n.parentElement.closest("[data-testid]")?.dataset.testid ?? n.parentElement.tagName}`);
    }
  }
  // A heading that skips a level (RC-10, WCAG 1.3.1): an h2 followed by an h4 leaves a screen reader's outline with a hole.
  const skipped = [];
  let was = 0;
  for (const h of document.querySelectorAll('h1, h2, h3, h4, h5, h6')) {
    if (!h.checkVisibility() || h.closest('[aria-hidden="true"]')) continue;
    const n = Number(h.tagName[1]);
    if (was && n > was + 1) skipped.push(`h${was} to h${n}: "${h.textContent.trim().replace(/\s+/g, ' ').slice(0, 40)}"`);
    was = n;
  }
  // A heading smaller than the line right under it (UX-19.4, Rahul, 06-12-2026: "the headings have smaller font sizes than
  // the subheadings"): its largest text against the first text of the next block shown, among its siblings or, when it is
  // the last, its wrapper's (two levels up). A bare figure under its label (the DSCR's "Not yet" over the count "5") is the
  // answer shown large, not a subheading, and passes.
  const smallHeads = [];
  const seen = (e) => e.checkVisibility() && !e.closest('[aria-hidden="true"]') && getComputedStyle(e).clipPath !== 'inset(50%)' && e.getBoundingClientRect().width > 1;
  const texts = (root) => { const out = [], w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); for (let t; (t = w.nextNode());) if (t.data.trim() && seen(t.parentElement)) out.push(t.parentElement); return out; };
  const px = (e) => parseFloat(getComputedStyle(e).fontSize);
  for (const h of document.querySelectorAll('h1, h2, h3, h4, [role="heading"]')) {
    if (!seen(h)) continue;
    const own = texts(h);
    if (!own.length) continue;
    let at = h, next;
    for (let up = 0; up < 3 && !next && at && at !== document.body; up++, at = at.parentElement) {
      for (let s = at.nextElementSibling; s && !next; s = s.nextElementSibling) if (seen(s) && texts(s).length) next = texts(s)[0];
    }
    const big = Math.max(...own.map(px));
    if (next && px(next) > big + 0.5 && !/^[₹\d\s.,%×+−-]+$/.test(next.textContent.trim())) smallHeads.push(`"${h.textContent.trim().replace(/\s+/g, ' ').slice(0, 40)}" ${big} px over "${next.textContent.trim().slice(0, 30)}" ${px(next)} px`);
  }
  return {
    brokenYears, skipped, smallHeads,
    wide: de.scrollWidth > de.clientWidth ? `${de.scrollWidth} px wide at ${de.clientWidth} px` : '',
    title: document.title.trim(),
    description: document.querySelector('meta[name="description"]')?.getAttribute('content')?.trim() ?? '',
    h1: document.querySelectorAll('h1').length,
    smallInputs: [...document.querySelectorAll('input, select, textarea')].filter((el) => parseFloat(getComputedStyle(el).fontSize) < 16).map((el) => el.id || el.tagName),
    lowContrast,
    joined,
  };
}

checkAll('audit', null, async () => {
for (const path of pages) {
  for (const scheme of ['light', 'dark']) {
    const { ctx, page, v, isDark } = await open(path, { scheme });
    const f = await page.evaluate(audit);
    if (f.wide) v(`horizontal scroll: ${f.wide}`);
    if (!f.title) v('no <title>');
    if (!f.description) v('no description');
    if (f.h1 !== 1) v(`${f.h1} h1 headings (want 1)`);
    for (const id of f.smallInputs) v(`input under 16 px: ${id}`);
    for (const t of f.lowContrast) v(`low contrast: ${t}`);
    for (const t of f.joined) v(`words run together: ${t}`);
    for (const t of f.brokenYears) v(`a year broken at its hyphen: ${t}`);
    for (const t of f.skipped) v(`a heading skips a level: ${t}`);
    for (const t of f.smallHeads) v(`a heading smaller than the line under it: ${t}`);
    if ((await isDark()) !== (scheme === 'dark')) v('page does not follow the system theme');
    await ctx.close();
  }
}
});

// No flash: the theme is set before any script file loads (the inline boot script alone).
checkAll('home-1', '/', async () => {
for (const [scheme, stored, want] of touched('/') ? [['dark', undefined, true], ['light', 'dark', true], ['dark', 'light', false]] : []) {
  const { ctx, v, isDark } = await open('/', { scheme, stored, blockScripts: true });
  if ((await isDark()) !== want) v(`theme before scripts is ${want ? 'light' : 'dark'}, want ${want ? 'dark' : 'light'}`);
  await ctx.close();
}
});

// Theme toggle: Auto → Light → Dark → Auto, and the choice survives a reload.
check('home-2', '/', async () => {
  const { ctx, page, v, isDark } = await open('/', { scheme: 'light' });
  const btn = page.getByTestId('theme-toggle');
  const expectState = async (label, dark, step) => {
    if ((await isDark()) !== dark) v(`the theme toggle ${step}: dark is ${!dark}, want ${label}`);
  };
  await expectState('Auto', false, 'at start');
  await btn.click(); await expectState('Light', false, 'after 1 click');
  await btn.click(); await expectState('Dark', true, 'after 2 clicks');
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'));
  await expectState('Dark', true, 'after reload');
  await btn.click(); await expectState('Auto', false, 'after 3 clicks');
  await ctx.close();
});

// DSCR calculator. Expected figures: fictional case A (docs/GOLDEN-CASES.md), worked by hand in tests/dscr.test.ts.
const YEARS_A = ['2026-27', '2027-28', '2028-29', '2029-30'];

/**
 * Reads a test id's (or a locator's) text once it settles on `want`, a text or a pattern (or after 3 s); a violation when it differs.
 * It reads `textContent`, which joins paragraphs with no space ("…wardrobeWhat it is:"): a pattern puts none before a label that
 * starts one (T1, `docs/archive/LESSONS.md`).
 */
/** The report's step `id`, reached as a reader does (FLOW3): its line on the case rail, tapped (on a phone in the bar's sheet). */
async function repTo(page, id) {
  if ((await page.locator('[data-builder]').getAttribute('data-at')) === id) return;
  await tapHead(page, page.getByTestId(`rep-head-${id}`));
  // On a phone the step moves a frame after the bar's sheet closes (CaseRail): wait for it to land.
  await page.waitForFunction((to) => document.querySelector('[data-builder]')?.getAttribute('data-at') === to, id, { timeout: 5000 }).catch(() => { throw new Error(`repTo: did not reach ${id}`); });
}

async function expectText(page, v, what, want, step) {
  const at = typeof what === 'string' ? page.getByTestId(what).first() : what, name = typeof what === 'string' ? what : String(what);
  await toLast(page, at, 3000);
  const read = () => at.textContent({ timeout: 3000 }).then((t) => (t ?? '').replace(/\s+/g, ' ').trim(), () => '(missing)');
  const fits = (t) => (want instanceof RegExp ? want.test(t) : t === want);
  let got = await read();
  for (let i = 0; !fits(got) && i < 30; i++) { await page.waitForTimeout(100); got = await read(); }
  if (!fits(got)) await v(`${step}: ${name} says "${got}", want "${want}"`);
}
/**
 * The figures a result shows, whatever the words around them (D-TECH-111: a check holds on figures, not sentences).
 * A figure is a number with its commas, decimals, year range, % or lakh/crore; the verdict words meets, misses and short
 * count too. `want` lists them in order, a space between; `…` stands for any run of them. No `…` means these and no others.
 */
const TOKEN = /(?<![\d,])(?<!\d\.)[-−]?\d+(?:,\d+)*(?:\.\d+)?(?:-\d\d\b)?(?:%|\s?(?:lakh|crore)\b)?|\b(?:meets|misses|short)\b/gi;
const figures = (t) => (t.replace(/\s+/g, ' ').match(TOKEN) ?? []).map((x) => x.replace(/\s+/g, '').toLowerCase());
async function expectFigures(page, v, what, want, step) {
  const at = typeof what === 'string' ? page.getByTestId(what).first() : what, name = typeof what === 'string' ? what : String(what);
  await toLast(page, at, 3000);
  const fit = new RegExp('^' + want.split(' ').filter(Boolean).map((t) => (t === '…' ? '(?:\\S+ )*' : t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' ')).join('') + '$');
  // Two parts set side by side on the page run together in its text ("2026-27Meets"): read with them apart, then as written.
  const line = (t) => figures(t).map((x) => x + ' ').join('');
  const read = () => at.textContent({ timeout: 3000 }).then((t) => [line((t ?? '').replace(/([a-z\d])([A-Z])|([A-Z])([A-Z][a-z])/g, '$1$3 $2$4')), line(t ?? '')], () => null);
  const ok = (g) => g !== null && g.some((x) => fit.test(x));
  let got = await read();
  for (let i = 0; !ok(got) && i < 30; i++) { await page.waitForTimeout(100); got = await read(); }
  if (!ok(got)) await v(`${step}: ${name} shows the figures "${got === null ? '(missing)' : got[0].trim()}", want "${want}"`);
}
/**
 * Rule 17's count, the same way on every tool: the fields asked inside `scope` and outside More options, the document's
 * facts and write-up (`#words`, in the download before NEW2), the benchmarks and the statement reader; a typed box, a pick or a tick once, a choice once whatever its options.
 * Only Rahul raises a ceiling.
 */
// A slider asks no fact (D-UX-381, Rahul, 22-11-2026): dragging it only previews a figure, and its "Use" writes a fact
// already asked, so `input[type="range"]` is not counted.
// `skip` names containers whose fields are not questions of this count (MODE4: the DSCR's fold of profit parts, another way
// to type the one profit, counted closed; Professional's own boxes, `[data-pro]`, counted apart from Simple's).
const OUTSIDE = '#more-options, #download, #words, #benchmarks, #read';
const asked = (page, scope = 'main', skip) => page.locator(scope).first().evaluate((root, out) => {
  const els = [...root.querySelectorAll('input:not([type="hidden"]):not([type="range"]), select, textarea')].filter((e) => !e.closest(out));
  return new Set(els.map((e) => (e.type === 'radio' ? `radio:${e.name || e.closest('fieldset')?.textContent}` : e))).size;
}, skip ? `${OUTSIDE}, ${skip}` : OUTSIDE);
// MODE4: the DSCR's form is its walk; Simple shows the boxes no one can assume (Rahul, UX-25.7), the walk's twelve at most
// (D-POL-22, Rahul, 22-11-2026: "we cannot take any short cuts"). D-UX-416's eight was for typing on the old report's rows.
const REPORT_ROWS = 12;
// MODE4 (07-12-2026): the boxes Professional adds to the DSCR's form, each a stated assumption shown (rule 14): the tax
// rate's way, the partners' pay, interest and rate, the profit's, depreciation's, working-capital interest's, the asset's
// income's and the non-cash costs' ways, a year's loss, what the loan buys (asked with a holiday), the two targets, the
// bank's method and the promoters' loans: 15 on case A′'s quick path, a firm's loan with a holiday.
const PRO_BOXES = 15;
async function ceiling(page, v, max, what, scope, skip) {
  const n = await asked(page, scope, skip);
  if (n <= max) return;
  const which = await page.locator(scope ?? 'main').first().evaluate((root, out) => [...root.querySelectorAll('input:not([type="hidden"]):not([type="range"]), select, textarea')]
    .filter((e) => !e.closest(out)).map((e) => e.id || e.getAttribute('data-testid') || e.getAttribute('aria-label') || e.type).join(', '), skip ? `${OUTSIDE}, ${skip}` : OUTSIDE);
  v(`${what} asks ${n} fields, over Rahul's ${max} (CLAUDE.md rule 17): ${which}`);
}
/** The same for what a field holds. */
async function expectValue(page, v, sel, want, step) {
  let got = await page.inputValue(sel);
  for (let i = 0; got !== want && i < 30; i++) { await page.waitForTimeout(100); got = await page.inputValue(sel); }
  if (got !== want) v(`${step}: ${sel} holds "${got}", want "${want}"`);
}
/** Q1: each download, timed from the tap to the file on a slow phone (the CPU four times slower, as a low-cost Android).
 * Past SLOW_MS, the aim, it warns; past FAIL_MS it fails. CI-1 (Rahul, 06-12-2026: "wasting time because of 50 ms"): a
 * shared CI machine swings a tap by 100 ms or more, so 1,550 ms is noise, while a real slowdown (a library pulled in
 * whole, a font embedded twice) costs seconds and still fails. Returns the file's name and bytes. */
const SLOW_MS = 1500;
const FAIL_MS = 2000;
const timings = [];
// One timed tap at a time (CHECKS2): two downloads timed at once would each slow the other.
let timing = Promise.resolve();
const timed = (fn) => { const run = timing.then(fn); timing = run.catch(() => {}); return run; };
const saver = (page, v) => async (id) => {
  // The tap alone is timed: a button on another step (BUILD1, scripts/stepped.mjs) is reached first, as the person's own
  // tap; the step's change cost 0.6 s of the 1.6 s CI saw on the report's PDF.
  await toLast(page, `[data-testid="${id}"]`);
  await page.getByTestId(id).scrollIntoViewIfNeeded();
  const tap = async () => {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const t0 = Date.now();
    const [got] = await Promise.all([page.waitForEvent('download', { timeout: 10000 }), page.getByTestId(id).click()]);
    const took = Date.now() - t0;
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    await cdp.detach();
    return [got, took];
  };
  // KEEP1: a machine busy with other work can be slow once (SIM21, SIM22: 1,611 ms under load, passed alone); a second tap
  // decides, so only a download slow twice fails.
  let [file, ms] = await timed(tap);
  if (ms > SLOW_MS) { const again = await timed(tap); if (again[1] < ms) [file, ms] = again; }
  timings.push([id, ms]);
  if (ms > FAIL_MS && TABS === 1) v(`${id} took ${ms} ms on a slow phone, over ${FAIL_MS} (Q1)`);
  else if (ms > FAIL_MS) console.log(`WARN ${id} took ${ms} ms on a slow phone with ${TABS} tabs at once, over ${FAIL_MS} (Q1): SITE_CHECK_TABS=1 or CI decides`);
  else if (ms > SLOW_MS) console.log(`${process.env.CI ? '::warning::' : 'WARN '}${id} took ${ms} ms on a slow phone, over the aim of ${SLOW_MS} (Q1); fails past ${FAIL_MS}`);
  const path = await file.path(), bytes = path ? await readFile(path) : Buffer.alloc(0), name = file.suggestedFilename();
  // Say it once on paper (REP1, docs/DESIGN.md): no word on more than three rows of one PDF page, in every paper the check downloads.
  // REP4: the estimates' papers too, each room and unit said once.
  if (name.endsWith('.pdf')) for (const x of await pdfRepeats(bytes).catch((e) => [`(not read: ${e.message})`])) v(`repeat: ${id}: ${x}`);
  return { name, bytes };
};
// A CMA year's boxes are hidden on a phone until its year is picked (UXR6): the year's button first.
const leave = async (page, sel, value) => {
  const year = /, (\d{4}-\d\d)$/.exec(sel)?.[1], y = /^#fld-cma-(a1|a2|a3|est|proj)-/.exec(sel)?.[1];
  const pick = y ? page.getByTestId(`cma-year-${y}`) : page.locator('[role="group"][aria-label="The year shown"] button:visible', { hasText: year ?? 'none' }).first();
  if ((year || y) && !(await page.locator(sel).isVisible()) && await pick.count()) await pick.click();
  await page.fill(sel, value); await page.press(sel, 'Tab');
};
/** The detailed form sits under the closed "More options" (P1f): the flows below open it first. */
/** The CMA's Professional (MODE4c): one form in heads from the first paint, as the DSCR's; the pill above it turns on the
 * boxes Professional adds (every year, the forms' grids) under the same heads. */
const toPro = async (page) => {
  await page.getByTestId('report').waitFor();
  if (await page.getByTestId('report').getAttribute('data-mode') !== 'pro') await page.getByTestId('mode-pro').click();
  await page.locator('[data-testid="report"][data-mode="pro"]').waitFor();
};
/** A closed line opened by a tap on its summary, unless it is open already. */
/** The papers (the DSCR's statement, its working and files; the estimate's files) are the last head's alone, at the end of
 * the form (UX-29.1): its head is opened, as the person's own tap would, when they are not drawn. */
const openFold = async (page, id) => {
  // UX-19.5 (Demo B): the DSCR's working and what it filled in are closed folds again, each named with what it holds.
  await toLast(page, `details#${id}, [data-testid="${id}"]`);
  const d = page.locator(`details#${id}`);
  if (await d.count() && !(await d.evaluate((x) => x.open))) await d.locator(':scope > summary').click();
};
/** The DSCR is one form in five heads from the first paint (MODE4, site/src/dscr/heads.ts): no first screen and no
 * one-question walk to pass. Simple and Professional are two views of the same answers, the pill above the form. */
const toReport = async (page) => {
  await page.getByTestId('report').waitFor();
};
/** Its detailed checks start from Professional's view of the empty form (the stated assumptions in their boxes), with the
 * working open to read as it comes. */
const fromBlank = async (page) => {
  await toReport(page);
  await page.getByTestId('mode-pro').click();
  // The working waits for the figures (FLOW2, ledger UX-9.4): it is opened, once, as it comes.
  await page.evaluate(() => {
    const open = () => { for (const id of ['working']) { const d = document.getElementById(id); if (d?.tagName === 'DETAILS' && !d.open && !d.dataset.opened) { d.dataset.opened = '1'; d.querySelector(':scope > summary')?.click(); } } };
    open(); new MutationObserver(open).observe(document.body, { childList: true, subtree: true });
  });
};
/** A card saved: its own Save where it stands alone (the one sheet), else, in a step (FLOW3), the step's Continue, which saves it. */
const saveStep = async (page, tid) => { const b = page.locator(`[data-testid="${tid}"]:visible`); return (await b.count()) ? b.first().click() : page.getByTestId('dscr-next').click(); };
/** The audited year's lines as the books card asks them (site/src/dscr/worked.ts SIZING_KEYS). */
const BOOK_KEYS = ['pbt', 'tax', 'depreciation', 'interestTL', 'interestOther', 'principalTL'];
/** The questions asked on a card of their own, saved by the card's button (MODE4). */
const CARDS = ['emis', 'years', 'repayment', 'sizing', 'pl', 'books', 'ahead'];
/** One answer in its box on the form (MODE4), the head that holds it opened first (scripts/stepped.mjs): a choice is
 * picked; a card's fields are filled and the card saved; a figure is typed and left; '' is None where None is offered. */
const answer = async (page, id, value) => {
  const save = () => saveStep(page, `dscr-save-${id}`);
  if (id === 'borrower') return page.check(`#fld-fd-borrower-${value}`);
  // The latest audited year (point 7): the first offered unless given.
  if (id === 'fy') return (value ? page.locator(`#fld-fd-fy-${value}`) : page.locator('input[name="fld-fd-fy"]').first()).check();
  // The years with the holiday inside them (point 12): '5', or '5 6 paid' for a 6-month holiday whose interest is paid.
  if (id === 'years') {
    const [years, holiday = '0', interest] = value.split(' ');
    await page.getByTestId('years-in').fill(years);
    await page.getByTestId('repay-holiday').fill(holiday);
    if (interest) await page.getByTestId(`repay-interest-${interest}`).click();
    return save();
  }
  // The new loan's start and how it is repaid: 'quarterly 2026-04' (drawn this month unless given; EMI unless given).
  if (id === 'repayment') {
    const [how, drawn] = (value || 'emi').split(' ');
    if (drawn) { const [y, m] = drawn.split('-'); await page.selectOption('#repay-drawn-y', y); await page.selectOption('#repay-drawn-m', m); }
    await page.getByTestId(`repay-how-${how}`).click();
    return save();
  }
  // The audited accounts (REV7): each year's six lines, '|' between lines and ';' between years, latest first.
  // FLOW3: the six lines in two steps, profit and tax ('pl', lines 1 to 3) and the loans in the accounts ('books', 4 to 6).
  if (id === 'books' || id === 'pl') {
    const part = id === 'pl' ? [0, 1, 2] : await page.locator('[data-fact="pl"]').count() ? [3, 4, 5] : [0, 1, 2, 3, 4, 5];
    for (const [i, year] of value.split(';').entries()) for (const k of part) { const t = year.split('|')[k]; if (t !== undefined) await page.getByTestId(`size-${i}-${BOOK_KEYS[k]}`).fill(t.trim()); }
    return save();
  }
  // The year ahead (REV7): 'estimate 16.5 L' or 'growth 10'; growth 0 unless given.
  if (id === 'ahead') {
    const [by, ...rest] = (value || 'growth 0').split(' ');
    await page.getByTestId(`ahead-${by}`).click();
    await page.getByTestId(`ahead-${by}-in`).fill(rest.join(' '));
    return save();
  }
  // Sizing on the last three audited years (point 8): No unless given.
  if (id === 'sizing') {
    await page.getByTestId(`size-${value === 'yes' ? 'yes' : 'no'}`).click();
    return save();
  }
  // The loans running now: None unless given.
  if (id === 'emis' && !value) return page.locator('[data-fact="emis"] [data-testid="ask-none"]').click();
  if (value === '' && await page.getByTestId(`dscr-none-${id}`).count()) return page.getByTestId(`dscr-none-${id}`).click();
  await page.fill(`#fld-fd-${id}`, value);
  await page.press(`#fld-fd-${id}`, 'Tab');
};
/** A fact changed in its box on the form (MODE4: the report's sentence is no longer a way in; the box is). */
const typeFact = async (page, id, value) => {
  await answer(page, id, value);
  await page.getByTestId('report').waitFor();
};
/** Every question on the form, head by head in the order shown, each answered from `facts` (a fact not given is None).
 * A box an answer brings (the audited years' after the year) is answered in its turn; those in `done`, answered already,
 * are passed. Returns the questions in the order met and the most fields any one of them showed (a card's are counted apart). */
const answerAll = async (page, facts, done = []) => {
  await toReport(page);
  const seen = [...done];
  let most = 0;
  for (let i = 0; i < 20; i++) {
    const ids = await page.locator('[data-testid="report"] section[data-step] > [data-fact]').evaluateAll((es) => es.map((e) => e.dataset.fact));
    const id = ids.find((x) => !seen.includes(x));
    if (!id) break;
    seen.push(id);
    if (!CARDS.includes(id)) most = Math.max(most, await asked(page, `[data-testid="report"] section[data-step] > [data-fact="${id}"]`));
    await answer(page, id, facts[id] ?? (id === 'pl' ? facts.books : undefined) ?? '');
  }
  return { seen: seen.slice(done.length), most };
};
/**
 * Point 9, on a phone: a quick swipe over a room scrolls the page and leaves the room; a hold lifts the room, which
 * follows the finger, the page still, and lands where it is dropped. Run in a tab of its own, closed after: a browser's
 * touch screen, once switched off, leaves it with no pointer at all (neither finger nor mouse), which no phone or laptop
 * does and which would turn the rest of the walk into a phone's.
 */
async function touchCheck(page, v, t, step) {
  const board = page.getByTestId(`${t}-plan`).locator('svg[data-plan]:visible').first();
  if (!(await board.waitFor({ timeout: 15000 }).then(() => true, () => false))) { v(`NEW4 review 9, ${step}: the rooms are not drawn on a second visit`); return; }
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
  const touch = (type, at) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: at ? [{ x: at[0], y: at[1] }] : [] });
  const mid = async (id) => { const b = await board.locator(`[data-id="${id}"]`).boundingBox(); return b ? [b.x + b.width / 2, b.y + b.height / 2] : [0, 0]; };
  const spot = (id) => board.locator(`[data-id="${id}"]`).evaluate((r) => `${r.getAttribute('x')},${r.getAttribute('y')}`);
  const top = () => page.evaluate(() => Math.round(window.scrollY));
  await board.scrollIntoViewIfNeeded(); await page.evaluate(() => window.scrollBy(0, -100));
  let [fx, fy] = await mid('kitchen');
  const y0 = await top(), was = await spot('kitchen');
  await touch('touchStart', [fx, fy]);
  for (let i = 1; i <= 8; i++) { await touch('touchMove', [fx, fy - 20 * i]); await page.waitForTimeout(16); }
  await touch('touchEnd'); await page.waitForTimeout(300);
  if ((await top()) === y0) v(`NEW4 review 9, ${step}: a swipe over a room does not scroll the page`);
  if ((await spot('kitchen')) !== was) v(`NEW4 review 9, ${step}: a swipe over a room moves the room`);
  // A swipe's fling can coast a few pixels after the page is put back (MODE4b): wait for it to stop, and measure the
  // hold from where the page stands when the finger goes down.
  const still = async () => { let was = -1; for (let i = 0; i < 40; i++) { const y = await top(); if (y === was) return y; was = y; await page.waitForTimeout(50); } return was; };
  await still(); await page.evaluate((y) => window.scrollTo(0, y), y0); const y1 = await still();
  [fx, fy] = await mid('kitchen');
  await touch('touchStart', [fx, fy]); await page.waitForTimeout(260);
  for (let i = 1; i <= 10; i++) { await touch('touchMove', [fx - 6 * i, fy + 3 * i]); await page.waitForTimeout(20); }
  await page.waitForTimeout(100);
  if (!(await board.getByTestId(/-lifted$/).count()) || !(await board.getByTestId(/-land$/).count())) v(`NEW4 review 9, ${step}: a held room does not lift and show where it lands`);
  await expectText(page, v, page.getByTestId(`${t}-plan-hint`), /^Drop it (here|to swap with .+): (every planning rule holds|a rule is broken|\d+ rules are broken)\.$/, `NEW4 review 9, ${step}: what dropping the room does, said while it is held`);
  await touch('touchEnd'); await page.waitForTimeout(300);
  if ((await top()) !== y1) v(`NEW4 review 9, ${step}: the page moves while a room is dragged`);
  if ((await spot('kitchen')) === was) v(`NEW4 review 9, ${step}: a held and dragged room does not move`);
  await cdp.detach();
}

/** A closed line on the planning estimate opened by a tap, as a user would (V1): a section, the other things to check, what the estimate assumes. */
/**
 * What the estimate assumes, drawn (NEW4 review, point 3): the plan to scale with its key, the height as a cut, no
 * paragraph past four lines before a tap, the reasons behind one tap per panel, and every drawing inside its column.
 * Points 5 and 6: the plan laid out by the rules, every rule kept for the usual 2 BHK; a room moved by its keys and by a
 * drag breaks a rule and says so in words and on the plan, the price unmoved; put back, every rule holds again. Point 7:
 * the plan in Colour and in Plain; point 8, the look kept on a new visit. Point 9: on a touch screen (`touchCheck`) a
 * swipe over a room scrolls the page, a held room lifts, says what dropping it does and lands, the page still; a swap
 * by taps alone.
 */
/** UX-30.1: a form in heads gives its verdict a page of its own, the rail's last stop. On `before`, a head that asks,
 * nothing of the verdict shows; `last` opens it, the verdict first, then each of `order` (test ids or ids) in turn, its
 * top in the first half of the screen. Shared by the DSCR, the estimate and the CMA. */
async function verdictPage(page, v, pre, before, last, order, step) {
  await page.getByTestId(`${pre}-head-${before}`).click();
  const shown = (sel) => page.locator(sel).first().evaluate((e) => e.checkVisibility()).catch(() => false);
  const sel = (id) => `[data-testid="${id}"], #${id}`;
  // On a phone the head is tapped in the case bar's sheet (FLOW3): the step changes as the sheet closes, so wait for it.
  await page.locator(sel(order[0])).first().waitFor({ state: 'hidden', timeout: 3000 }).catch(() => {});
  if (await shown(sel(order[0]))) v(`UX-30.1, ${step}: the verdict shows under the ${before} head`);
  await page.getByTestId(`${pre}-head-${last}`).click();
  await page.waitForTimeout(400);
  const tops = await Promise.all(order.map((id) => page.locator(sel(id)).first().evaluate((e) => (e.checkVisibility() ? e.getBoundingClientRect().top + scrollY : null)).catch(() => null)));
  if (tops[0] === null) v(`UX-30.1, ${step}: the ${last} page does not show the verdict`);
  const out = order.filter((id, i) => i && tops[i] !== null && tops[i] < tops[i - 1]);
  if (out.length) v(`UX-30.1, ${step}: on the ${last} page ${out.join(', ')} comes before what it should follow (${order.join(' > ')})`);
  const top = await page.locator(sel(order[0])).first().evaluate((e) => e.getBoundingClientRect().top).catch(() => -1);
  if (top < 0 || top > (page.viewportSize()?.height ?? 800) / 2) v(`UX-30.1, ${step}: the verdict stands ${Math.round(top)} px down the ${last} page`);
}
async function drawnCheck(page, v, t, rooms, step, total) {
  const plan = page.getByTestId(`${t}-plan`), board = plan.locator('svg[data-plan]:visible').first();
  if (!(await board.waitFor({ timeout: 15000 }).then(() => true, () => false))) v(`NEW4 review 3, ${step}: the rooms are not drawn`);
  const rules = page.getByTestId(`${t}-plan-rules`), price = await page.getByTestId(total).innerText();
  await expectText(page, v, rules, 'Every planning rule holds.', `NEW4 review 5, ${step}: the usual 2 BHK laid out by every rule`);
  // Rahul's point 7: the plan in Plain and in Colour, the one chosen said; Colour last, as it opens.
  for (const look of ['plain', 'colour']) {
    const chip = page.getByTestId(`${t}-plan-${look}`);
    if (!(await chip.click().then(() => true, () => false))) { v(`NEW4 review 7, ${step}: no ${look} look for the plan`); continue; }
    if ((await chip.getAttribute('aria-pressed')) !== 'true') v(`NEW4 review 7, ${step}: the ${look} look is not shown as chosen`);
  }
  // Point 8: Plain is kept in this browser between visits, and Colour again once chosen. The visit after is a second
  // tab of Simple, opened from this one so it carries the tab's answers; this tab is left as it was. The same tab, a
  // phone's, holds point 9's touch (the plan is one part on both estimates, so once is enough).
  await page.getByTestId(`${t}-plan-plain`).click();
  if (await page.evaluate(() => localStorage.getItem('plan-look')) !== 'plain') v(`NEW4 review 8, ${step}: Plain is not kept`);
  if (t === 'est-drawn') {
    const [again] = await Promise.all([page.waitForEvent('popup'), page.evaluate(() => { window.open(location.href); })]);
    await again.waitForLoadState('networkidle');
    await carryOn(again); // MODE2: the kept plan waits on its card
    // MODE4b: the visit after opens on the form's first head; the plan is the rooms head's.
    await tapHead(again, again.getByTestId('est-head-rooms')).catch(() => {}); // FLOW3: on a phone, in the case bar's sheet
    const plain = again.getByTestId(`${t}-plan-plain`);
    await plain.waitFor({ timeout: 15000 }).catch(() => {});
    if ((await plain.getAttribute('aria-pressed').catch(() => null)) !== 'true') v(`NEW4 review 8, ${step}: Plain is not kept between visits`);
    await touchCheck(again, v, t, step);
    await again.close();
  }
  await page.getByTestId(`${t}-plan-colour`).click();
  if (await page.evaluate(() => localStorage.getItem('plan-look'))) v(`NEW4 review 8, ${step}: Colour chosen again is not kept`);
  const kitchen = board.locator('[data-id="kitchen"]');
  await kitchen.focus();
  for (let i = 0; i < 30; i++) await page.keyboard.press('Shift+ArrowUp');
  for (let i = 0; i < 30; i++) await page.keyboard.press('Shift+ArrowLeft');
  await expectText(page, v, rules, /^This layout breaks (a rule|\d+ rules):\s*\S[^]*kitchen/i, `NEW4 review 6, ${step}: the kitchen moved by its keys, a broken rule said`);
  if ((await page.getByTestId(total).innerText()) !== price) v(`NEW4 review 6, ${step}: moving a room changed the price`);
  if (!(await board.locator('[data-broken]').count())) v(`NEW4 review 6, ${step}: no room is marked for the broken rule`);
  await page.getByTestId(`${t}-plan-back`).click();
  await expectText(page, v, rules, 'Every planning rule holds.', `NEW4 review 6, ${step}: the rooms put back`);
  // The button to put the rooms back sits under the plan: at 390 px the page has scrolled the living room off the top.
  await board.locator('[data-id="living"]').scrollIntoViewIfNeeded();
  const box = await board.locator('[data-id="living"]').boundingBox(), x0 = await board.locator('[data-id="living"]').getAttribute('x');
  if (box) {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2 + 90, { steps: 6 }); await page.mouse.up();
  }
  if ((await board.locator('[data-id="living"]').getAttribute('x')) === x0) v(`NEW4 review 6, ${step}: the living room does not move by a drag`);
  if ((await page.getByTestId(total).innerText()) !== price) v(`NEW4 review 6, ${step}: dragging a room changed the price`);
  await page.getByTestId(`${t}-plan-back`).click().catch(() => v(`NEW4 review 6, ${step}: no way to put the rooms back after a drag`));
  // A swap without a drag (WCAG 2.5.7): tap the kitchen, "Swap the kitchen with…", tap a bedroom.
  await board.locator('[data-id="kitchen"]').click();
  await page.getByTestId(`${t}-plan-swap`).click().catch(() => v(`NEW4 review 9, ${step}: no Swap with… for a picked room`));
  await expectText(page, v, page.getByTestId(`${t}-plan-hint`), 'Now tap the room to swap the kitchen with.', `NEW4 review 9, ${step}: what to tap to swap`);
  const spot = () => board.locator('[data-id="kitchen"]').evaluate((r) => `${r.getAttribute('x')},${r.getAttribute('y')}`);
  const was = await spot();
  await board.locator('[data-id="bedroom-2"]').click();
  if ((await spot()) === was) v(`NEW4 review 9, ${step}: the kitchen does not swap with the bedroom tapped`);
  if ((await page.getByTestId(total).innerText()) !== price) v(`NEW4 review 9, ${step}: swapping rooms changed the price`);
  await page.getByTestId(`${t}-plan-back`).click().catch(() => v(`NEW4 review 9, ${step}: no way to put the rooms back after a swap`));
  const key = (await page.getByTestId(`${t}-key`).innerText().catch(() => '')).replace(/\s+/g, ' ');
  if (!/^\d+ doors? \d+ windows? (and vents |or vent )\d+ electrical points?$/.test(key)) v(`NEW4 review 3, ${step}: the plan's key reads "${key}"`);
  if (!(await page.getByTestId(`${t}-height`).locator('svg[role="img"]').count())) v(`NEW4 review 3, ${step}: the height is not drawn`);
  const walls = await page.getByTestId(t).locator('p').evaluateAll((ps) => ps.filter((p) => p.offsetParent && p.getBoundingClientRect().height > 80).map((p) => p.textContent));
  if (walls.length) v(`NEW4 review 3, ${step}: a paragraph runs past four lines before a tap: ${walls.join('; ')}`);
  const wide = await page.getByTestId(t).locator('svg[role="img"], svg[data-plan]').evaluateAll((ss) => ss.filter((x) => x.getBoundingClientRect().right > document.documentElement.clientWidth + 1).length);
  if (wide) v(`NEW4 review 3, ${step}: ${wide} drawing(s) run past the screen`);
  // Rahul, 27-11-2026: "Remove the why and the sources link": the rooms read in the plan's own line, no tap for reasons.
  await expectText(page, v, page.getByTestId(`${t}-plan-facts`), rooms, `NEW4 review 3, ${step}: the rooms under the plan's title`);
  const whys = await page.getByTestId(t).locator('[data-testid$="-why"]').count();
  if (whys) v(`NEW4 review 14, ${step}: ${whys} "Why, and the sources" tap(s) still on the drawings`);
  // Rahul: "a full-screen plan on a phone": the plan over the whole screen, Escape back to where it was.
  await page.getByTestId(`${t}-plan-full`).click().catch(() => v(`NEW4 review 17, ${step}: no Full screen for the plan`));
  const fill = await page.getByTestId(`${t}-plan`).boundingBox();
  const vp = page.viewportSize();
  if (!fill || fill.width < vp.width - 1 || fill.height < vp.height - 1) v(`NEW4 review 17, ${step}: the plan in full screen is ${fill?.width}×${fill?.height}, not the whole screen`);
  await page.keyboard.press('Escape');
  if ((await page.evaluate(() => document.activeElement?.dataset.testid)) !== `${t}-plan-full`) v(`NEW4 review 17, ${step}: closing full screen does not return to its button`);
}

const tap = async (page, id) => {
  const d = page.getByTestId(id);
  // Sources, reasons and assumptions sit in one closed "How this is worked out" (WORDS1, D-UX-344): open it to reach one.
  await d.evaluate((x) => { const how = x.closest('[data-testid="how"]'); if (how && how !== x) how.open = true; });
  if (!(await d.evaluate((x) => x.open))) await d.locator(':scope > summary').click();
};

/** Case A from the loan terms, typed the way a user would, with a None or one figure for every year where that is the answer. */
/** Case A typed the way a user would on the form (MODE4): the questions first, then in Professional the figures given a
 * year at a time, as a CA's projection gives them, with a None or one figure for every year where that is the answer.
 * A firm with no audited accounts yet; its tax given as 25% each year. */
async function enterCaseA(page, { drawn = '2026-04', years = YEARS_A, pbdit = ['5,00,000', '7,50,000', '8,00,000', '8,00,000'], depreciation = ['150000', '1.3 L', '1,10,000', '1 L'] } = {}) {
  if (await page.getByTestId('report').getAttribute('data-mode') !== 'pro') await page.getByTestId('mode-pro').click();
  await answer(page, 'borrower', 'firm');
  await answer(page, 'fy', 'new');
  await answer(page, 'amount', '12 L');
  await answer(page, 'rate', '12');
  // 42 months with a 6-month holiday inside them, its interest paid; repaid quarterly.
  await answer(page, 'years', '3.5 6 paid');
  await answer(page, 'repayment', `quarterly ${drawn}`);
  await answer(page, 'emis', '');
  await page.check('#fld-pbdit-years');
  await page.check('#fld-depreciation-years');
  for (const [i, fy] of years.entries()) {
    await leave(page, `#fld-pbdit-${fy}`, pbdit[i]);
    await leave(page, `#fld-depreciation-${fy}`, depreciation[i]);
  }
  await page.check('#fld-nonCash-none');
  // Working-capital interest the same each year: the business's interest box holds it.
  await page.check('#fld-interestOther-same');
  await leave(page, '#fld-fd-interest', '50000');
  await page.check('#fld-taxPct-same');
  await leave(page, '#fld-taxPct-2026-27', '25%');
}
async function layout(page, v, step) {
  // Colours are read at rest: a fade under way (a step coming in, 0.3 s, NEW1e) is not what a reader reads.
  await page.waitForFunction(() => !document.getAnimations().some((a) => a instanceof CSSTransition && a.playState === 'running'), null, { timeout: 3000 }).catch(() => {});
  const f = await page.evaluate(audit);
  if (f.wide) v(`${step}: horizontal scroll: ${f.wide}`);
  for (const id of f.smallInputs) v(`${step}: input under 16 px: ${id}`);
  for (const t of f.lowContrast) v(`${step}: low contrast: ${t}`);
  for (const t of f.joined) v(`${step}: words run together: ${t}`);
  for (const t of f.brokenYears) v(`${step}: a year broken at its hyphen: ${t}`);
  for (const t of f.skipped) v(`${step}: a heading skips a level: ${t}`);
  for (const t of f.smallHeads) v(`${step}: a heading smaller than the line under it: ${t}`);
}

check('dscr-1', '/dscr/', async () => {
  const { ctx, page, v } = await open('/dscr/', { scheme: 'light' });
  await fromBlank(page);
  // The form opens with the assumptions in their boxes (D-UX-08): the method chosen, the loan asked at once, the target
  // filled in. (The old first question, figures from a plan or one's own, went with the Start screen in MODE4.)
  if (!(await page.isChecked('#fld-method-common'))) v('the method is not answered from the assumptions');
  await page.locator('#fld-fd-amount').waitFor({ state: 'attached', timeout: 3000 }).catch(() => v('the loan is not asked at once'));
  await expectValue(page, v, '#fld-targetAverage', '1.50', 'the assumed target');
  // An empty form shows no working, no "what we filled in" and no report yet (FLOW2, ledger UX-9.4): one line says what comes.
  if (await page.locator('[data-flow-working], [data-flow-report]').count()) v('the empty Professional form shows its working or its report before any answer (FLOW2)');
  await toLast(page, '[data-testid="doc-wait"]');
  await page.getByTestId('doc-wait').waitFor({ timeout: 3000 }).catch(() => v('the empty Professional form does not say when the report comes (FLOW2)'));

  // The loan amount's box, kept from P0: read back in figures and words once typed; long words wrap.
  for (const [typed, want] of [['70 L', '₹70,00,000 (Rupees Seventy Lakh Only)'], ['1.2 Cr', '₹1,20,00,000 (Rupees One Crore Twenty Lakh Only)'], ['seventy', 'Not understood. Type 70 L, 1.2 Cr or 70,00,000.']]) {
    await leave(page, '#fld-fd-amount', typed);
    await expectText(page, v, 'fld-fd-amount-said', want, `typed "${typed}"`);
  }
  await leave(page, '#fld-fd-amount', '9,99,99,99,99,99,999');
  await layout(page, v, 'a long amount');

  // One answer for how the loan is repaid (an EMI is monthly), listed once while it is missing.
  await page.getByTestId('repay-how-emi').waitFor({ state: 'attached', timeout: 3000 }).catch(() => v('how the loan is repaid is not asked'));
  if (await page.locator('#fld-frequency-quarterly, #fld-style-emi').count()) v('how the loan is repaid is asked as two questions');
  // How the loan is drawn and repaid is asked, never taken (Rahul, 21-11-2026; D-POL-22): nothing picked on opening.
  if (await page.getByTestId('repay-how-emi').getAttribute('aria-checked') === 'true') v('how the loan is repaid is picked before it is asked');

  await enterCaseA(page);
  // The target listed among the assumptions, with its two levels: once the figures stand (FLOW2).
  await expectFigures(page, v, page.getByTestId('assumed-target').locator('summary, p').first(), '1.50 1.25', 'the assumptions listed');
  // The loan's dates, read under its years (the old Loan section's line, MODE4).
  await expectFigures(page, v, 'years-read', '2026 2029 2026-27 2029-30', 'case A');
  await expectValue(page, v, '#fld-depreciation-2027-28', '1,30,000', '1.3 L read back once the field is left');
  // With the assumed target removed: the figures show, and the preview stays provisional and says what is still needed.
  await leave(page, '#fld-targetAverage', '');
  await leave(page, '#fld-targetMinimum', '');
  await expectFigures(page, v, 'dscr-status', '1', 'case A without a target');
  const needs = await page.getByTestId('dscr-needs').locator('li').allTextContents();
  if (needs.join('|') !== 'A target DSCR for the average, the lowest year, or both') v(`case A without a target: still needed ${JSON.stringify(needs)}`);
  await expectFigures(page, v, 'dscr-average', '1.45', 'case A');
  await expectFigures(page, v, 'dscr-lowest', '1.16', 'case A');
  // A year is named only when it falls below the benchmark (PAPER1e, point 3); with none set, none is named.
  if (await page.getByTestId('dscr-lowest-year').count()) v('case A without a target: a year is named though no benchmark is set');
  // The DSCR statement, as a CA lays it out: profit before tax and tax, cash available (A), debt service (B), DSCR.
  for (const [fy, dscr, cash, service] of [['2026-27', '1.20', '4,10,250', '3,41,000'], ['2027-28', '1.16', '5,83,000', '5,02,000'],
    ['2028-29', '1.33', '6,03,500', '4,54,000'], ['2029-30', '2.82', '5,89,750', '2,09,000']]) {
    await expectText(page, v, `dscr-${fy}`, dscr, `case A, DSCR for ${fy}`);
    await expectText(page, v, `available-${fy}`, cash, `case A, cash available in ${fy}`);
    await expectText(page, v, `service-${fy}`, service, `case A, debt service in ${fy}`);
  }
  await expectFigures(page, v, 'pbt-2026-27', '1,59,000', 'case A, profit before tax in 2026-27');
  await expectFigures(page, v, 'tax-2026-27', '39,750', 'case A, tax in 2026-27');
  // The Total column, by hand: cash available 21,86,500 and debt service 15,06,000 over the four years; DSCR 1.45, the average.
  await expectFigures(page, v, 'available-total', '21,86,500', 'case A, total cash available');
  await expectFigures(page, v, 'service-total', '15,06,000', 'case A, total debt service');
  await expectFigures(page, v, 'dscr-total', '1.45', 'case A, the Total column\'s DSCR');
  // The month-by-month schedule is in the files, no longer on the page (ANSWER2, dropped; the engine's tests hold its figures).
  if (await page.locator('[data-testid^="schedule-20"]').count()) v('the schedule is on the answer page again: it is in the files (ANSWER2)');

  // The common examples as the target, put back from the target's own box (MODE4: "Put it back" in place of the old
  // "Use the examples"): what limits the result, and the loan that meets it.
  await page.getByTestId('dscr-target-reset').click();
  // Assumptions still hold for the method, the target, and the new asset, loans already running
  // and other non-cash charges as answered by the assumptions (tax, profit and depreciation were typed).
  // Working-capital interest chosen as Same every year is a choice since DSCR row C (the assumption grows it with sales): one fewer.
  // No loss carried in from before (TAX1, D-POL-28), on every plan that pays tax: one more.
  // A loan with a holiday: what it buys and how it is drawn are stated assumptions (DSCR8c, D-POL-34, Rahul Q3 and Q5): two more.
  await expectFigures(page, v, 'dscr-status', '7', 'case A with the examples');
  // ANSWER2a: the tiles are the lender's tests now, a row a test: what lenders look for, then yours.
  await expectFigures(page, v, 'dscr-average', '1.45', 'case A with the examples');
  await expectFigures(page, v, 'dscr-average-without', '1.23', 'case A with the examples');
  await expectFigures(page, v, 'dscr-lowest', '1.16', 'case A with the examples');
  await expectFigures(page, v, page.locator('[data-testid="test-minimum"] th'), '2027-28', 'case A with the examples, the lowest year named');
  if (await page.getByTestId('test-average').getAttribute('data-ok') !== 'no') v('case A with the examples: the average test does not say No');
  if (await page.getByTestId('reading').getAttribute('data-state') !== 'short') v('case A with the examples: the reading does not say it falls short');
  // Room to move sits with the ways that work, said once: the most it carries and the year that sets it, a tap away;
  // the shortest repayment only where no way that works already offers a longer term.
  // What sets the largest loan, never the year at it (PAPER1e, point 3: "don't name the tightest year").
  // ANSWER2a: what sets the largest loan is no sentence of its own now; the tests' rows say which test fails and by how much.
  await expectFigures(page, v, 'use-amount', FIG.aLargest, 'case A with the examples');
  if (await page.getByTestId('option-longer').count()) { if (await page.getByTestId('dscr-fewest').count()) v('case A: the shortest repayment is said twice, in the ways that work and under them'); }
  else await expectFigures(page, v, 'dscr-fewest', '14 2029-30', 'case A with the examples');
  // The reading on the first screen: the loan it carries (case-a.largest, in lakh: the average without 2029-30, the last part year, sets it, D-POL-25) beside the one asked, then the banker's terms.
  await expectFigures(page, v, 'reading', `${FIG.aLakh}lakh 12lakh …`, 'case A with the examples');

  // The sum is drawn the same on every screen, without a sideways scroll either way.
  await layout(page, v, 'case A filled, a schedule year open, 390 px');
  // ANSWER2a: the statement is the paper itself, one sheet on every screen, every year and the total, open; on a phone the
  // sheet turns, a row a year (UX-14), and nothing scrolls sideways.
  const statement = page.getByTestId('dscr-statement');
  await openFold(page, 'working');
  if (!(await page.getByTestId('statement-tall').isVisible())) v('390 px: the statement is not shown as the sheet');
  if (await page.locator('[data-testid="year-wheel"], [data-testid^="card-"]').count()) v('390 px: the statement is drawn twice, as cards and as the sheet');
  await page.setViewportSize({ width: 1024, height: 900 });
  if (!(await statement.isVisible())) v('1024 px: the statement is not shown as the sheet');
  await layout(page, v, 'case A filled, 1024 px');
  await page.setViewportSize({ width: 390, height: 844 });

  // Taking the offer enters the amount once, before the next paint (no frame still showing 12 L), and the preview
  // meets the target. Read one task after the click: after the page has re-rendered, before any frame.
  const filled = await page.evaluate(() => new Promise((ok) => {
    const use = document.querySelector('[data-testid="use-amount"]');
    if (!use) return ok('(no Use button)');
    use.click();
    setTimeout(() => ok(document.querySelector('#fld-fd-amount').value));
  }));
  if (filled !== FIG.aLargest) v(`"Use ₹${FIG.aLargest}" shows "${filled}" in the loan amount until the next paint`);
  await expectFigures(page, v, 'fld-fd-amount-said', FIG.aLargest, 'after taking the largest loan');
  await expectFigures(page, v, 'dscr-average', '1.77', 'after taking the largest loan');
  await expectFigures(page, v, 'dscr-average-without', '1.50', 'after taking the largest loan');
  await expectFigures(page, v, 'dscr-lowest', '1.42', 'after taking the largest loan');
  if (await page.locator('[data-testid="tests"] [data-ok="no"]').count()) v('after taking the largest loan: a test still says No');
  if (await page.getByTestId('reading').getAttribute('data-state') !== 'carries') v('after taking the largest loan: the reading does not say it carries the loan');
  if (await page.getByTestId('use-amount').count()) v('the largest loan is still offered after it was taken');

  // A figure that is not understood is flagged and listed as still needed, never taken as zero.
  await leave(page, '#fld-pbdit-2028-29', 'lots');
  await page.waitForSelector('#fld-pbdit-2028-29[aria-invalid="true"]', { timeout: 3000 }).catch(() => v('"lots" in a figure is not flagged'));
  // While the figures wait, the count and the chips stand in the answer's place; the working comes with the figures (FLOW2).
  const LEFT = async () => (await page.getByTestId('todo').first().locator('li').allTextContents()).map((x) => x.replace(/\s*→\s*$/, '').trim());
  await expectFigures(page, v, 'todo-count', '1', 'a figure not understood');
  if (await page.locator('[data-flow-working]').count()) v('a figure not understood: the working shows before the figures stand (FLOW2)');
  const missing = await LEFT();
  // Each as a short chip, the full words in its title (PAPER1e, point 6).
  if (missing.join('|') !== 'Profit · 2028-29') v(`a figure not understood: still needed ${JSON.stringify(missing)}`);
  // No figure shows until every figure is understood (UX8, D-UX-106); in its place, how many boxes are left, each one
  // a chip to its box (Rahul, 21-11-2026, point 2: "find a more intuitive way to communicate it"; D-UX-378).
  const avgNow = page.getByTestId('dscr-average');
  if (await avgNow.count() && /\d/.test((await avgNow.first().textContent()) ?? '')) v('figures shown while a figure is not understood');
  if ((await page.getByTestId('todo-count').first().textContent())?.trim() !== '1') v('a figure not understood: the count of boxes left is not 1');

  // Who the borrower is sets the tax for every year in one tap.
  await page.check('#fld-fd-borrower-company');
  await expectFigures(page, v, 'tax-by', '25.168%', "the company's tax");
  if (await page.locator('#fld-taxPct-2026-27').count()) v('a tax rate is still asked after saying who the borrower is');
  // Empty the form in one tap: the assumptions and nothing typed, as the page opens, with an undo (UXR5b, S16).
  await page.getByTestId('clear').click();
  await expectValue(page, v, '#fld-fd-amount', '', 'Start over empties the loan');
  if (!(await page.isChecked('#fld-method-common'))) v('Start over did not go back to the assumptions');
  await expectValue(page, v, '#fld-targetAverage', '1.50', 'Start over restores the assumed target');
  await page.getByTestId('clear-undo').click();
  if (!(await page.isChecked('#fld-fd-borrower-company'))) v('Undo did not bring back what Start over took (S16)');
  await ctx.close();
});

// The same filled page in dark mode.
check('dscr-2', '/dscr/', async () => {
  const { ctx, page, v } = await open('/dscr/', { scheme: 'dark' });
  await fromBlank(page);
  // The target stays the assumed examples (MODE4: the old "Use the examples" is the box as it opens).
  await enterCaseA(page);
  await expectFigures(page, v, 'dscr-average', '1.45', 'case A, dark');
  await layout(page, v, 'case A filled, dark, 390 px');
  await page.setViewportSize({ width: 1024, height: 900 });
  await layout(page, v, 'case A filled, dark, 1024 px');
  await ctx.close();
});

// A loan drawn in October: 2026-27 has interest only. The figures start in the loan's first year, as assumed and listed,
// and the question offers the later year.
check('dscr-3', '/dscr/', async () => {
  const { ctx, page, v } = await open('/dscr/', { scheme: 'light' });
  await fromBlank(page);
  // Case A drawn in October, only the later years' figures typed; the target the assumed examples.
  await enterCaseA(page, { drawn: '2026-10', years: ['2027-28', '2028-29', '2029-30'], pbdit: ['7,50,000', '8,00,000', '8,00,000'], depreciation: ['1,30,000', '1,10,000', '1,00,000'] });
  // 6 months of interest at 1% of 12,00,000 = 72,000 in 2026-27. The figures start there as assumed, so its profit and
  // depreciation are asked (only the later years were typed).
  await expectFigures(page, v, 'todo-count', '2', 'a first year with interest only');
  if (!(await page.isChecked('#fld-start-2026-27'))) v("the figures do not start in the loan's first year as assumed");
  // What was filled in comes with the figures (FLOW2): with that year's two figures in, the start assumption is listed with its reason.
  await leave(page, '#fld-pbdit-2026-27', '7,00,000');
  await leave(page, '#fld-depreciation-2026-27', '1,00,000');
  await expectText(page, v, 'assumed-start', /^The first year counted ?The year the loan is paid out ?\S.*\. ?(Change: The first year counted)?$/, 'the start assumption listed, with its reason');
  await leave(page, '#fld-pbdit-2026-27', '');
  await leave(page, '#fld-depreciation-2026-27', '');
  await expectFigures(page, v, 'todo-count', '2', 'a first year with interest only, its two figures cleared');
  await expectFigures(page, v, page.getByTestId('start-2026-27'), '2026-27 72,000', 'the first year\'s tile: interest only');
  await page.check('#fld-start-2027-28');
  // A loan with a holiday: what it buys and how it is drawn are stated assumptions (DSCR8c, D-POL-34, Rahul Q3 and Q5): two more.
  await expectFigures(page, v, 'dscr-status', '7', 'figures starting in 2027-28');
  if (await page.getByTestId('assumed-start').count()) v('the start assumption is still listed after choosing 2027-28');
  await expectFigures(page, v, 'dscr-before-start', '2026-27 72,000', 'figures starting in 2027-28');
  await expectValue(page, v, '#fld-pbdit-2027-28', '7,50,000', 'each figure stays under its year');
  if (await page.locator('#fld-pbdit-2026-27').count()) v('2026-27 is still asked after the figures start in 2027-28');
  await layout(page, v, 'figures starting in 2027-28');
  await page.check('#fld-start-2026-27');
  await expectFigures(page, v, 'todo-count', '2', 'figures starting in 2026-27');
  await ctx.close();
});

// A few answers instead of every year: profit grows from one figure and one rate; the rest are one figure or None.
check('dscr-4', '/dscr/', async () => {
  const { ctx, page, v } = await open('/dscr/', { scheme: 'light' });
  await fromBlank(page);
  // A company with no audited accounts yet; the method and the target as assumed.
  await answer(page, 'borrower', 'company');
  await answer(page, 'fy', 'new');
  await answer(page, 'amount', '50 L');
  await answer(page, 'rate', '10');
  await answer(page, 'years', '5');
  await answer(page, 'repayment', 'emi 2027-04');
  if (await page.getByTestId('start-question').count()) v('the first year of figures is asked though the loan has an instalment in its first year');
  // The profit starts as "grows each year": the first year's figure and a rate, the business's two questions.
  await answer(page, 'profit', '18 L');
  await answer(page, 'growth', '10');
  await expectFigures(page, v, 'readback-pbdit', '18,00,000 2027-28 26,35,380 2031-32', 'profit growing 10% a year');
  // This year's depreciation typed once is "as this year, every year"; working-capital interest the same each year.
  await answer(page, 'depreciation', '4 L');
  await page.check('#fld-nonCash-none');
  await page.check('#fld-interestOther-same');
  await answer(page, 'interest', '1 L');
  await answer(page, 'emis', '');
  // Eleven assumptions hold: the profit the tax sees is the books' (taxedAsBooked, LAW1b); the tax rate gives way to a company's regime, the concessional one of section 200 until it is given (Q2,
  // D-POL-30); this year's depreciation typed once is "as this year, every year"; and no loss carried in from before (TAX1).
  await expectFigures(page, v, 'dscr-status', '9', 'a few answers');
  // Four fields for a five-year loan (profit and its rate, depreciation, working-capital interest; the tax from who the
  for (const [fy, want] of [['2027-28', '18,00,000'], ['2028-29', '19,80,000'], ['2031-32', '26,35,380']])
    await expectText(page, v, `pbdit-${fy}`, want, `profit worked out for ${fy}`);
  await layout(page, v, 'a few answers, 390 px');
  await ctx.close();
});

// The owner's quick path: the loan and this year's figures, everything else as assumed and listed (fictional case A′,
// worked by hand in tests/dscr-page.test.ts).
check('dscr-5', '/dscr/', async () => {
  const { ctx, page, v } = await open('/dscr/', { scheme: 'light' });
  await fromBlank(page);
  // MODE4: who borrows and the latest audited year are questions now; a firm (its flat tax, as assumed before), new.
  await answer(page, 'borrower', 'firm');
  await answer(page, 'fy', 'new');
  await answer(page, 'amount', '12 L');
  await answer(page, 'rate', '12');
  await answer(page, 'years', '3.5 6 paid');
  await answer(page, 'repayment', 'quarterly 2026-04');
  await answer(page, 'profit', '5 L');
  await answer(page, 'growth', '10');
  await page.check('#fld-depreciation-same');
  await answer(page, 'depreciation', '1.5 L');
  await page.check('#fld-interestOther-same');
  await answer(page, 'interest', '50,000');
  await answer(page, 'emis', '');
  // A loan with a holiday: what it buys and how it is drawn are stated assumptions (DSCR8c, D-POL-34, Rahul Q3 and Q5): two more.
  await expectFigures(page, v, 'dscr-status', '10', 'the quick path');
  await expectFigures(page, v, 'dscr-average', '1.16', 'the quick path');
  await expectFigures(page, v, 'dscr-lowest', '0.84', 'the quick path');
  // MODE4: the tax stands in Professional's own box (a firm's rate by who borrows), filled from the assumptions.
  if (!(await page.getByTestId('dscr-tax-pro').locator('xpath=..').innerText().catch(() => '')).includes('31.2%')) v('the quick path: the tax box does not show the assumed 31.2%');
  await layout(page, v, 'the quick path, 390 px');

  // The statement to download, at 390 px. Without the borrower's name and the lender it is provisional, and says so.
  await toLast(page, '[data-testid="doc-status"]');
  await expectFigures(page, v, 'doc-status', '2', 'the download before its facts');
  const own = await page.getByTestId('doc-needs').locator('li').allTextContents();
  if (own.join('|') !== "The borrower's name|The lender") v(`the download asks for ${JSON.stringify(own)}`);
  const save = saver(page, v);
  let pdf = await save('download-pdf');
  if (pdf.name !== 'DSCR statement (provisional).pdf') v(`the provisional PDF is named "${pdf.name}"`);
  let pages = await pdfPages(pdf.bytes).catch((e) => [`(not read: ${e.message})`]);
  if (!pages.every((t) => t.startsWith('DSCR statement Provisional\n'))) v('the provisional PDF is not marked provisional on every page');
  if (!pages[0].includes("• The borrower's name\n• The lender")) v('the provisional PDF does not list what is still needed');
  let word = await save('download-docx');
  if (word.name !== 'DSCR statement (provisional).docx') v(`the provisional Word copy is named "${word.name}"`);
  const mark = await docxPart(word.bytes, 'word/header1.xml').catch((e) => `(not read: ${e.message})`);
  if (mark !== 'DSCR statement\tProvisional') v(`the provisional Word copy's header says ${JSON.stringify(mark)}`);
  // A name the PDF cannot print is flagged, and asked for in English letters.
  await leave(page, '#fld-borrower', 'श्री गणेश');
  await expectText(page, v, 'fld-borrower-said', 'The document is in English: type this in English letters.', 'a name in Devanagari');
  await expectText(page, v, page.getByTestId('doc-needs').locator('li').first(), "The borrower's name, in English letters", 'a name in Devanagari');
  await leave(page, '#fld-borrower', 'Asha Traders');
  await leave(page, '#fld-lender', 'Example Bank, Pune branch');
  // The address and the purpose sit under one closed line (D2). No box takes an ID number (IDS1, D-BIZ-39 point 7): there
  // is no GSTIN box, and a PAN typed into the address is refused, said under the box and listed as still needed.
  if (await page.locator('#doc-more').getAttribute('open') !== null) v('the address and purpose line is open by default');
  if (await page.locator('#fld-gstin, #fld-pan, #fld-udyam, #fld-aadhaar').count()) v('the DSCR still has a box for an ID number (D-BIZ-39 point 7)');
  await page.locator('#doc-more summary').click();
  await leave(page, '#fld-address', '12 MIDC Road, Pune, PAN ABCDE1234F');
  await expectText(page, v, 'fld-address-said', 'A PAN, GSTIN, Udyam or Aadhaar number is not kept or printed here. Leave the number out.', 'a PAN in the address');
  // Its need links to its box, opening the closed line on the way (UXR7, as on the CMA and the report).
  await page.locator('#doc-more summary').click();
  await page.getByTestId('doc-needs').getByRole('link', { name: /^The address, without the ID number/ }).click();
  await page.waitForFunction(() => document.activeElement?.id === 'fld-address', null, { timeout: 3000 }).catch(() => v('the statement\'s "The address, without the ID number" does not open its line and land on its box'));
  await leave(page, '#fld-address', '');
  await expectText(page, v, 'doc-status', 'All questions answered', 'the download with its facts');
  if (await page.getByTestId('doc-needs').count()) v('the download still lists needs once its facts are in');
  pdf = await save('download-pdf');
  if (pdf.name !== 'DSCR statement - Asha Traders.pdf') v(`the PDF is named "${pdf.name}"`);
  pages = await pdfPages(pdf.bytes).catch((e) => [`(not read: ${e.message})`]);
  // Page 1 at a glance (D-DOC-18, DSCR-D, PAPER1f): the borrower, the lender, the status, the benchmarks tested with the
  // answer against each, each year's DSCR with the years below the benchmark named and the average at the foot, and how
  // much debt it can service. Page 2, chapter 1: the whole working and the signature (P1g).
  // FLOW2: part one is Your case, from page 2, a table a head; chapter 1 starts on the page after it.
  const first = pages[0].split('\n'), at = pages.findIndex((x) => x.split('\n').includes('1. Can the business repay the loan?'));
  const second = (pages[at] ?? '').split('\n');
  if (!(pages[1] ?? '').split('\n').some((l) => l.startsWith('Your case')) || at < 2) v(`the PDF's second page does not open Your case, or chapter 1 is on page ${at + 1}`);
  for (const want of ['Asha Traders', 'The benchmarks tested Under each figure, its benchmark', 'Falls short ≥ 1.25 Falls short ≥ 1.50', '0.84 1.16',
    'Year by year: cash for the loan, what is due, and the DSCR ₹ lakh, cash / due', '4.23 / 5.02 0.84', 'below the benchmark',
    'How much debt it can service Largest loan, ₹ lakh'])
    if (!first.includes(want)) v(`the PDF's first page has no line "${want}"`);
  // A complete paper says every input is given and what a lender still asks for (DSCR8 B6).
  if (!first.some((l) => l.startsWith('Status Every input given'))) v("the PDF's first page does not say every input is given");
  for (const want of ['1. Can the business repay the loan?', 'For Asha Traders', 'Profit before tax 1,59,000 2,48,000 3,51,000 4,56,500 12,14,500',
    'Cash available (A) 4,00,392 4,22,624 4,45,488 4,73,072 17,41,576', 'DSCR (A ÷ B) 1.17 0.84 0.98 2.26 1.16'])
    if (!second.includes(want)) v(`chapter 1's page of the PDF has no line "${want}"`);
  if (!first.some((l) => l.startsWith('Lender Example Bank, Pune branch Prepared on '))) v("the PDF's first page does not name the lender");
  if (pages.length < 3 || pages.join('\n').includes('Provisional')) v(`the PDF has ${pages.length} pages, or still says provisional`);
  if (!pages.join('\n').includes('3. Where the figures come from') || !pages.join('\n').includes('4. How the loan is repaid')) v('the PDF does not hold its basis and its schedule');
  // What stays on the page only (D-DOC-03, and the owner on 02-10-2026; the answer against each benchmark and the one
  // largest loan went onto page 1 with PAPER1f): the assumptions, the page's own verdict and wording of the largest loan,
  // the fewest instalments, the lender's target, how far the method was checked, and the rules for building the figures.
  // The status went onto page 1 with D-DOC-18.
  // DSCR8 B4 set D-DOC-03 aside for the assumptions: they print in chapter 3, the lender's target among them only as an
  // assumption ("The lender's target: …"), so that line is taken out before looking for the word.
  const ONLY_ON_THE_PAGE = ['Misses', 'largest loan your business', 'The shortest repayment', 'target', 'checked', 'How the figures are built'];
  const bare = (t) => t.replace(/The lender.s target: [^\n]*/g, '');
  for (const not of ONLY_ON_THE_PAGE) if (bare(pages.join('\n')).includes(not)) v(`the PDF says "${not}"`);
  const xlsx = await save('download-xlsx');
  if (xlsx.name !== 'DSCR statement - Asha Traders.xlsx') v(`the Excel copy is named "${xlsx.name}"`);
  const book = await workbook(xlsx.bytes).catch((e) => v(`the Excel copy is not read: ${e.message}`)) ?? [];
  // The PDF's parts as sheets, the engine's figures as numbers, and not one formula (D-DOC-21).
  const cash = book.flatMap((x) => x.data).find((r) => r[0] === 'Cash available (A)' && r.some((c) => typeof c === 'number'))?.filter((c) => typeof c === 'number') ?? [];
  if (book.map((x) => x.sheet).join('|') !== 'At a glance|Your case|DSCR statement|Sensitivity|Basis|Repayment schedule' || JSON.stringify(cash) !== JSON.stringify([400392, 422624, 445488, 473072, 1741576]))
    v(`the Excel copy holds sheets ${JSON.stringify(book.map((x) => x.sheet))} and cash available ${JSON.stringify(cash)}`);
  const withFormulas = await formulaParts(xlsx.bytes);
  if (withFormulas.length) v(`the Excel copy holds formulas in ${withFormulas.join(', ')}`);
  const cells = book.flatMap((x) => x.data.flat()).filter((c) => typeof c === 'string').join('\n');
  for (const not of ONLY_ON_THE_PAGE) if (bare(cells).includes(not)) v(`the Excel copy says "${not}"`);
  word = await save('download-docx');
  if (word.name !== 'DSCR statement - Asha Traders.docx') v(`the Word copy is named "${word.name}"`);
  const { lines: said, messages } = await docxLines(word.bytes).catch((e) => ({ lines: [], messages: [{ message: e.message }] }));
  if (messages.length) v(`the Word copy is not read cleanly: ${JSON.stringify(messages).slice(0, 200)}`);
  for (const want of ['Asha Traders', 'Cash available (A) | 4,00,392 | 4,22,624 | 4,45,488 | 4,73,072 | 17,41,576', 'DSCR (A ÷ B) | 1.17 | 0.84 | 0.98 | 2.26 | 1.16', '3. Where the figures come from', '4. How the loan is repaid'])
    if (!said.includes(want)) v(`the Word copy has no line "${want}"`);
  for (const not of ONLY_ON_THE_PAGE) if (bare(said.join('\n')).includes(not)) v(`the Word copy says "${not}"`);
  if (await docxPart(word.bytes, 'word/header1.xml') !== 'DSCR statement · Asha Traders') v("the Word copy's header does not name the borrower");
  await layout(page, v, 'the download, 390 px');
  await ctx.close();
});

// Who the borrower is, loans already running and the new asset (P1e), on the quick path (fictional case A′, worked by
// hand in tests/dscr-page.test.ts). A proprietor pays no tax on these profits; then the new asset's 3,60,000 a year from
// October 2026 (1,80,000 in 2026-27).
// MODE4: the old board's "EMIs a month" row (20,000 a month running on and 15,000 a month to June 2027: 4,20,000,
// 2,85,000, 2,40,000, 2,40,000 a year; cash 6,30,000 against 7,61,000 in 2026-27: 0.83; average 33,80,500 / 26,91,000 =
// 1.26) went with the board: the loans running are asked on the form as loan cards (LoansAsk), so that part is retired.
check('dscr-6', '/dscr/', async () => {
  const { ctx, page, v } = await open('/dscr/', { scheme: 'light' });
  await fromBlank(page);
  await answer(page, 'borrower', 'proprietor');
  await answer(page, 'fy', 'new');
  await answer(page, 'amount', '12 L');
  await answer(page, 'rate', '12');
  await answer(page, 'years', '3.5 6 paid');
  await answer(page, 'repayment', 'quarterly 2026-04');
  await answer(page, 'profit', '5 L');
  await answer(page, 'growth', '10');
  await page.check('#fld-depreciation-same');
  await answer(page, 'depreciation', '1.5 L');
  await page.check('#fld-interestOther-same');
  await answer(page, 'interest', '50,000');
  await answer(page, 'emis', '');
  await expectFigures(page, v, 'tax-by', '5% 30% 4% 12,00,000', "a proprietor's tax");
  await expectFigures(page, v, 'tax-2026-27', '0', "a proprietor's tax");
  await expectFigures(page, v, 'dscr-average', '1.41', "a proprietor's tax");
  await expectText(page, v, 'assumed-proprietorTax', /^Tax for a proprietor ?The new tax regime’s slab rates, the business the only income ?\S.*\. ?(Change.*)?$/, "a proprietor's tax, with its reason");
  await page.check('#fld-assetIncome-from');
  await leave(page, '#fld-assetIncome-yearly', '3.6 L');
  await leave(page, '#fld-assetIncome-start', '2026-10');
  await expectFigures(page, v, 'asset-2026-27', '1,80,000', 'the new asset from October 2026');
  for (const id of ['assumed-asset', 'assumed-otherLoans', 'assumed-tax']) if (await page.getByTestId(id).count()) v(`${id} is still listed after it was answered`);
  await layout(page, v, 'borrower, no running loans and the new asset, 390 px');
  await ctx.close();
});

// MODE4: own yearly figures (the old first question's "figures of my own", tests/dscr.test.ts "which years count") went
// with the Start screen; the form always works from a plan (model.ts: source is only 'plan'), so that check is retired.

// The DSCR (NEW1b, Rahul's review of 12-11-2026) on a 375 × 667 phone in November 2026, the month of
// tests/dscr-worked.test.ts. MODE4: it opens on its form, the who head in hand, under the lead on what DSCR is; the
// questions are the walk's own (D-UX-10: at most 12 since Rahul raised it on 22-11-2026), head by head. A textbook EMI:
// ₹10,00,000 at 12% for one year is ₹88,848.79 a month; 12 of them less the loan is ₹66,185 of interest. The loan drawn
// in November: 2026-27 holds five of its twelve months.
// Retired with the first screen and the one-question walk (MODE4, deleted on purpose): Start on the first screen, no field
// on opening (EMPTY1's first screen), the first question taking the focus, the box and Next above a phone's keyboard, a
// figure not understood not moving on; and the report's sentence (#front-door) with its count of facts.
const NOV = '2026-11-02T10:00:00+05:30';
check('dscr-7', '/dscr/', async () => {
  const { ctx, page, v } = await open('/dscr/', { scheme: 'light', at: NOV });
  await page.setViewportSize({ width: 375, height: 667 });
  await toReport(page);
  const lead = await page.getByTestId('intro-lead').evaluate((e) => e.getBoundingClientRect().bottom);
  if (lead > 667) v(`375 × 667: the lead is not on the first screen (its foot at ${Math.round(lead)} px)`);
  await expectText(page, v, 'intro-lead', /^Banks check it with the DSCR: .* Most look for 1\.50 or more\.$/, 'what DSCR is, in a few words');
  await layout(page, v, 'the start, 375 px');
  // Empty on opening (EMPTY1, Rahul, 26-11-2026): no example to see, no figure, nothing kept. MODE4: the reading's card
  // is there from the first paint, saying what it still needs, with no figure in it.
  if (await page.locator('[data-testid="see-example"], [data-testid="dscr-intro-example"]').count()) v('the DSCR opens with an example');
  // The count of what is still needed is not a figure of the answer (Rahul, 21-11-2026, point 2: "the count, large"):
  // read apart from the card's other words.
  const bare = await page.getByTestId('reading').evaluate((e) => { const c = e.cloneNode(true); c.querySelector('[data-testid="todo-count"]')?.remove(); return c.textContent; }).catch(() => '');
  if (await page.getByTestId('dscr-average').count() || /\d/.test(bare ?? '')) v(`the DSCR shows a figure before anything is answered: ${JSON.stringify((bare ?? '').replace(/\s+/g, ' ').trim().slice(0, 160))}`);
  await answer(page, 'borrower', 'firm');
  // A new business, no audited accounts (REV7): this year's estimate from its plan, in parts or as one figure.
  await answer(page, 'fy', 'new');
  await leave(page, '#fld-fd-profit', 'lots');
  await page.waitForSelector('#fld-fd-profit[aria-invalid="true"]', { timeout: 3000 }).catch(() => v('"lots" for the profit is not flagged'));
  // The profit in its parts, then one figure, then the parts again: they open as typed (Rahul, 21-11-2026, point 8).
  // MODE4: the parts sit in a fold under the profit's box (net profit, interest, depreciation, tax); "Use this total" puts
  // their sum in the box, and the fold keeps them.
  await page.locator('[data-testid="dscr-parts"] > summary').click();
  for (const [i, t] of ['3 L', '1.5 L', '50,000'].entries()) await leave(page, `#fld-fd-profit-part-${i}`, t);
  await page.getByTestId('dscr-parts-use').click();
  await expectValue(page, v, '#fld-fd-profit', '5,00,000', 'the parts\' sum carried into one figure');
  if (await page.inputValue('#fld-fd-profit-part-1') !== '1.5 L') v('the profit\'s parts are lost going back to them');
  await page.fill('#fld-fd-profit', '5 L');
  await page.press('#fld-fd-profit', 'Enter');
  await expectText(page, v, 'fld-fd-profit-said', 'Reads as ₹5 lakh', 'the profit read back');
  if (!(await page.evaluate(() => document.activeElement?.id === 'fld-fd-profit'))) v('the box loses the focus');
  const walk = await answerAll(page, { growth: '10', amount: '10 L', rate: '12', years: '1' }, ['borrower', 'fy', 'profit']);
  const steps = ['borrower', 'fy', 'profit', ...walk.seen];
  if (steps.join(' ') !== 'borrower fy profit depreciation interest growth emis amount rate years repayment') v(`a new business: the questions asked: ${steps.join(', ')}`);
  if (steps.length > 12) v(`${steps.length} questions, over Rahul's 12 (CLAUDE.md rule 17; points 7 and 8, 22-11-2026)`);
  if (walk.most > 1) v(`a question shows ${walk.most} fields, not one`);
  // Rahul, 05-12-2026: "raise it" (UX-15, D-UX-416): the borrower's own figures are typed or picked on their rows, eight
  // at most, the proposal's count: six figures (profit, growth, working-capital interest, depreciation, loan, rate) and
  // two picks (who borrows, the year of the accounts). Each is an answer already given; the report asks nothing new.
  // MODE4: the report holds the form now; counted over it as it stands (rule 17: only Rahul raises the count), a choice
  // once whatever its options and the profit's parts folded closed, as the project report's count takes its form.
  if (await page.locator('[data-testid="dscr-parts"][open]').count()) await page.locator('[data-testid="dscr-parts"] > summary').click();
  await ceiling(page, v, REPORT_ROWS, 'the report', '[data-testid="report"]', '[data-testid="dscr-parts"]:not([open])');
  if (await page.getByTestId('mark').count()) v('every question answered: the Provisional mark still shows');
  await toLast(page, '[data-testid="paper-sheet"]');
  if (!(await page.getByTestId('paper-sheet').isVisible())) v('every question answered: the paper is not on the page');
  await expectFigures(page, v, 'dscr-instalment', '88,849', 'the textbook EMI'); // ₹88,848.79 to the nearest rupee, as the screen shows it (POL3)
  await expectFigures(page, v, 'dscr-total-interest', '66,185', 'the textbook EMI');
  await openFold(page, 'working');
  await expectFigures(page, v, 'part-2026-27', '5 12', 'the first part-year');
  // Each year against the target is the chart's; the working does not say it again (Rahul, NEW1c: "First time is fine").
  if (await page.getByTestId('dscr-marks').count()) v('the years are marked against the target twice, in the chart and in the working');
  if (await page.getByTestId('report').getAttribute('data-mode') !== 'simple') v('Professional mode opened by itself');
  // Simple mode says what it filled in, under the answer, each with its reason and a way to its field.
  await openFold(page, 'filled-fold');
  if (!(await page.getByTestId('filled').isVisible())) v('Simple mode does not say what it filled in');
  await expectFigures(page, v, page.getByTestId('assumed-target').locator('summary'), '1.50 1.25', 'the target among the assumptions');
  if (!(await page.getByTestId('assumed-target-reason').isVisible())) v('NEW4 review: Simple\'s filled-in line has no reason under it');
  // Asked now, not assumed: the month drawn, the loans running, working-capital interest (points 10, 11, 14).
  for (const id of ['loanStart', 'otherLoans', 'interestNone']) if (await page.getByTestId(`assumed-${id}`).count()) v(`asked, yet still listed as filled in: ${id}`);
  await layout(page, v, 'the questions answered, 375 px');
  // DSCR8d C1: how far the loan reaches (the engine's break points, as on the paper's page 1), beside the lender's lines.
  // ANSWER2a: the room is its own block when the loan carries; when it falls short, the most it carries sits with the fixes.
  if (!(await page.getByTestId('dscr-reach').or(page.getByTestId('fix')).first().isVisible())) v('C1: every question answered, yet no "how far it reaches" block');
  // MEND1c: when the check shows, its cause line says the lowest year's shortfall in its place ("Why not?" said it again).
  else if (!(await page.getByTestId('years-key').or(page.getByTestId('dscr-mend-cause')).count())) v('C1: the lowest year has no key of its cash, its dues and its headroom');
  // D1 (D-UX-47): the lenders' lines in the working, their inputs only in Professional mode; the questions still 8.
  if (!(await page.getByTestId('lender-ask').isVisible())) v('D1: no line asking for sales beside the DSCR');
  const avg = await page.getByTestId('dscr-average').textContent();
  // Opened in place, under the block (Rahul's sixth review, point 6: a tap never moves the reader away from it).
  // In view first: the click would scroll to it, and that scroll is the test's, not the tap's.
  await page.getByTestId('lender-ask').locator('button').scrollIntoViewIfNeeded();
  const askAt = await page.getByTestId('lender-ask').evaluate((el) => el.getBoundingClientRect().top);
  await page.getByTestId('lender-ask').locator('button').click();
  if (await page.getByTestId('report').getAttribute('data-mode') !== 'simple') v('If things go worse: its questions open Professional mode, not in place');
  if (Math.abs((await page.getByTestId('lender-ask').evaluate((el) => el.getBoundingClientRect().top)) - askAt) > 2) v('If things go worse: the tap moved the page');
  await leave(page, '#worse-fld-lender-sales', '50 L');
  if (!/^Sales price 5% lower: average \d\.\d{2,4}, lowest /.test((await page.getByTestId('lender-price').textContent()) ?? '')) v('D1: no line for the sales price 5% lower');
  if (!(await page.getByTestId('lender-costs').count())) v('D1: no line for costs 10% higher');
  if ((await page.getByTestId('dscr-average').textContent()) !== avg) v('D1: the sales changed the borrower\'s DSCR');
  // FLOW1 (Rahul, 28-11-2026): a new business is never asked its last audited year, nor its last balance sheet
  // (site/src/dscr/choices.ts; every rule walked in tests/flow-choices.test.ts).
  if (await page.locator('[data-testid$="check-audited"]').count()) v('FLOW1: a new business is offered the last audited year among the bank\'s other checks');
  if (await page.locator('main').getByText('The last audited year', { exact: false }).count()) v('FLOW1: a new business sees "The last audited year"');
  if (await page.locator('[id$="fld-lender-wc-by"]').count()) v('FLOW1: a new business is asked for working capital from its last balance sheet');
  if (await page.locator('main').getByText('The business is running', { exact: false }).count()) v('FLOW1: a new business is told it is running');
  await layout(page, v, 'the lenders\' tests open, 375 px');
  // FLOW1, point 2: the questions closed, the way back stays on the block: change them, or clear them all.
  await page.getByTestId('lender-change').click();
  if (await page.getByTestId('lender-here').count()) v('FLOW1: "Close these questions" left them open');
  if (!(await page.getByTestId('lender-change').isVisible())) v('FLOW1: once the sales are in and the questions closed, no way back to them');
  await page.getByTestId('lender-clear-all').click();
  if (await page.getByTestId('lender-price').count()) v('FLOW1: "Clear them all" left the stress lines');
  if (!/Add this year/.test((await page.getByTestId('lender-ask').textContent()) ?? '')) v('FLOW1: cleared, the block does not ask for the sales again');
  if ((await page.getByTestId('dscr-average').textContent()) !== avg) v('FLOW1: clearing the checks changed the borrower\'s DSCR');
  // Undo and Start over on top of the report (Rahul: "no option to undo or reset … it's not where it should be").
  if (!(await page.getByTestId('report-undo').isVisible())) v('a change in Professional mode gives no Undo on top of the report');
  if (!(await page.getByTestId('clear').isVisible())) v('no Start over on top of the report');
  await page.setViewportSize({ width: 1280, height: 900 });
  await layout(page, v, 'the questions answered, 1280 px');
  await ctx.close();
});
// The case the DSCR once opened with, now typed in (EMPTY1): a firm, ₹6 lakh a year growing 5%, ₹12 lakh at 12% over 5
// years. The largest loan it carries is solved directly in tests/dscr-worked.test.ts; the map's example.carries is worked
// for November 2026, the month NOV opens it at: move the two together. Its files say Provisional, never Example.
check('dscr-8', '/dscr/', async () => {
  const { ctx, page, v } = await open('/dscr/', { scheme: 'light', at: NOV });
  await answerAll(page, { borrower: 'firm', fy: 'new', profit: '6 L', growth: '5', amount: '12 L', rate: '12', years: '5' });
  await expectFigures(page, v, 'reading', `${FIG.exampleLakh}lakh 12lakh …`, 'the old example, typed');
  if (!(await page.getByTestId('years-chart').isVisible())) v('the old example, typed: no DSCR by year');
  await openFold(page, 'paper');
  const save = saver(page, v);
  const pdf = await save('download-pdf');
  if (!/^DSCR statement( \(provisional\))?\.pdf$/.test(pdf.name)) v(`the typed case's PDF is named "${pdf.name}"`);
  const pages = await pdfPages(pdf.bytes).catch((e) => [`(not read: ${e.message})`]);
  if (pages.some((x) => /^DSCR statement Example\n/.test(x))) v('the typed case\'s PDF is marked Example');
  await ctx.close();
});
// "Load a worked example" (EXAMPLE1, Rahul 28-11-2026: "so that a user can load a worked example and see for himself what
// the product can do"): the same case, loaded on a tap of the one quiet link, with its output at once under a band that
// names it fictional; a grey line under each filled figure; a figure changed moves the answer and is never kept; each
// paper made is marked on every page and sheet; "Clear and start my own" puts the page, its fields and what the device
// keeps back byte for byte, from empty and from a draft. Focus goes to the band on load and back to the link on clear.
check('dscr-9', '/dscr/', async () => {
  const { ctx, page, v } = await open('/dscr/', { scheme: 'light', at: NOV });
  const state = () => page.evaluate(() => ({
    device: JSON.stringify(Object.entries(localStorage).sort()), tab: JSON.stringify(Object.entries(sessionStorage).sort()),
    text: document.querySelector('main')?.innerText ?? '',
    fields: JSON.stringify([...document.querySelectorAll('main input, main select, main textarea')].map((e) => [e.id, e.type === 'radio' || e.type === 'checkbox' ? e.checked : e.value])),
  }));
  const focused = () => page.evaluate(() => { const a = document.activeElement; return a?.getAttribute('data-testid') ?? a?.closest('[data-testid]')?.getAttribute('data-testid') ?? a?.tagName; });
  const settle = () => page.waitForTimeout(1200);
  // MODE4: the line under each box of the form (its hint, or a card's or a choice's line): the example puts its own there,
  // on where each figure comes from, in place of the old report's grey line under each figure (`example-hint`).
  const lines = () => page.locator('[data-testid="report"] section[data-step] > [data-fact]').evaluateAll((bs) => bs.map((b) => (b.querySelector(`[id="fld-fd-${b.dataset.fact}-hint"]`) ?? b.querySelector(':scope > p'))?.textContent?.trim() ?? ''));
  const round = async (from) => {
    const step = `the worked example, loaded from ${from}`;
    await page.getByTestId('example-load').waitFor();
    if ((await page.getByTestId('example-link').innerText()).split('\n').filter(Boolean).length !== 2) v(`${step}: the link is not one line and the case's line`);
    await settle();
    const before = await state(), plain = await lines();
    // UX-8.5: the link opens the cases in groups, each a card; the first is the tool's long-standing case.
    await page.getByTestId('example-load').click();
    await page.getByTestId('example-list').waitFor();
    // KIT1 (UX-20.8): the cases open in the one pop-up, in view, nothing behind them moving.
    if (!(await page.locator('[data-testid="example-sheet"] [data-testid="example-list"]').count())) v(`${step}: the cases do not open in the pop-up`);
    if (await page.locator('[data-testid="example-list"] h3').count() < 2) v(`${step}: the cases are not in groups`);
    if (await page.getByTestId('example-band').count()) v(`${step}: the band showed before a case was picked`);
    await page.getByTestId('example-pick-asha').click();
    await page.getByTestId('example-band').waitFor();
    await settle();
    if (await focused() !== 'example-band') v(`${step}: focus is on ${await focused()}, not the band`);
    if (!/^Worked example: Asha Traders \(fictional\)\s+Load another\s+Clear and start my own$/.test((await page.getByTestId('example-band').innerText()).trim())) v(`${step}: the band reads "${await page.getByTestId('example-band').innerText()}"`);
    await expectFigures(page, v, 'reading', `${FIG.exampleLakh}lakh 12lakh …`, step);
    if (!(await page.getByTestId('years-chart').isVisible())) v(`${step}: no DSCR by year`);
    // UX-29.2, UX-30.1: every answer is in, so it opens on the answer's own page, the rail's last stop, with its statement
    // under the verdict, as the project report opens on its check.
    if (await page.locator('[data-testid="report"] section[data-step]:not([hidden])').getAttribute('data-step') !== 'answer') v(`${step}: it does not open on the answer's page`);
    if (!(await page.getByTestId('paper').count())) v(`${step}: the statement is not on the answer's page`);
    if ((await lines()).filter((t, i) => t && t !== plain[i]).length < 5) v(`${step}: the filled figures carry no line on where each comes from`);
    if ((await state()).device !== before.device) v(`${step}: loading wrote to the device`);
    // A figure changed in place moves the answer, and is never kept.
    await page.getByTestId('dscr-head-loan').click();
    await page.locator('#fld-fd-amount').fill('20 L');
    await page.locator('#fld-fd-amount').press('Enter');
    await expectFigures(page, v, 'reading', `${FIG.exampleLakh}lakh 20lakh …`, `${step}, ₹20 lakh asked`);
    if ((await state()).device !== before.device) v(`${step}: a figure changed in the example was kept on the device`);
    if (!(await page.getByTestId('example-band').isVisible())) v(`${step}: the band went on a change`);
    // Every paper made while it is loaded is marked, and named so.
    await openFold(page, 'paper');
    const save = saver(page, v);
    const pdf = await save('download-pdf');
    if (!pdf.name.startsWith('Worked example - ')) v(`${step}: the PDF is named "${pdf.name}"`);
    const pages = await pdfPages(pdf.bytes).catch((e) => [`(not read: ${e.message})`]);
    for (const [i, t] of pages.entries()) if (!t.includes('Worked example: fictional')) v(`${step}: PDF page ${i + 1} is not marked a worked example`);
    if (from === 'empty') {
      const book = await workbook((await save('download-xlsx')).bytes);
      for (const s of book) if (!s.data.flat().map(String).some((x) => x.includes('Worked example: fictional'))) v(`${step}: the Excel sheet ${s.sheet} is not marked`);
      const word = (await save('download-docx')).bytes;
      if (!(await docxPart(word, 'word/header1.xml'))?.includes('Worked example: fictional')) v(`${step}: the Word copy's header is not marked`);
    }
    await page.getByTestId('example-another').click();
    await page.locator('#example-others [data-testid^="example-pick-"]').first().click();
    await settle();
    if (/^Worked example: (Asha Traders|Meera Foods) \(/.test((await page.getByTestId('example-band').innerText()).trim())) v(`${step}: Load another left the first case on screen`);
    if (await page.getByTestId('example-list').count()) v(`${step}: the list stayed open after a case was picked`);
    await page.getByTestId('example-clear').click();
    await page.getByTestId('example-load').waitFor();
    await settle();
    if (await focused() !== 'example-load') v(`${step}: focus is on ${await focused()} after Clear, not the link`);
    const after = await state();
    for (const [k, what] of [['device', 'the device\'s draft'], ['tab', 'the tab'], ['text', 'the page'], ['fields', 'the fields']]) if (after[k] !== before[k]) v(`${step}: Clear left ${what} changed`);
  };
  await round('empty');
  // A draft of the user's own (the borrower answered), kept on the device and put back by Carry on.
  await answer(page, 'borrower', 'firm');
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('worked:dscr') ?? 'null')?.c?.mine?.includes('borrower'), null, { timeout: 3000 }).catch(() => v('EXAMPLE1: the borrower answered is not kept'));
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'), null, { timeout: 10000 }).catch(() => {});
  if (!(await page.getByTestId('resume').count())) v('EXAMPLE1: the draft typed is not offered to carry on');
  await round('a draft');
  await ctx.close();
});

// When it falls short (D-UX-346): the home page's case S, worked by hand in tests/dscr-worked.test.ts and
// tests/dscr-plan.test.ts, drawn in October 2026 as there (a firm, ₹4,50,000 this year with no growth; ₹12,00,000 at 12% over 5 years; the targets
// 1.50 and 1.25), in the dark. The reading gives the loan it carries beside the one asked; the ways that work stand under
// it with no tap, each as was → becomes; repaying over longer is whole years, as banks write a tenure (F-1 point 6):
// 8 years, 96 EMIs of case-s.longer-emi (P·r ÷ (1 − (1 + r)^−n)), the shortest that works beside it, case-s.least EMIs
// of case-s.least-emi, case-s.least-saved less interest (the average met with and without the last part year, D-POL-25),
// each read from the map (FIG above). Used, each meets; Undo, beside it and on top of the report, puts the loan back.
// The audited years are the base, the years ahead always asked (REV7, Rahul's seventh review, 22-11-2026). Case R of
// tests/dscr-rev7.test.ts: FY 2025-26's six lines give a base of 15,00,000 (worked twice there); an estimate of 16,50,000
// implies 10% a year. The base is shown under the lines and never asked again; a loss offers only the growth; a loan also
// tested on the audited years asks three years, one card each.
const BOOKS_R = '10 L|2.5 L|3 L|1.5 L|50,000|4 L';
check('dscr-10', '/dscr/', async () => {
  const { ctx, page, v } = await open('/dscr/', { scheme: 'light', at: NOV });
  await answer(page, 'borrower', 'firm');
  await answer(page, 'fy', '');
  await answer(page, 'sizing', 'no');
  // FLOW3: the audited year's six lines in two steps, profit and tax, then the loans in the accounts.
  await page.locator('[data-fact="pl"]').waitFor();
  if (await page.locator('[data-fact="pl"] input[id^="size-0-"]').count() !== 3) v('the audited year: profit and tax not three lines');
  if (await page.getByTestId('size-1').count() || await page.getByTestId('pl-1').count()) v('a loan not sized on the audited years: the earlier years asked');
  for (const [k, t] of BOOKS_R.split('|').entries()) {
    if (k === 3) { await saveStep(page, 'dscr-save-pl'); await page.locator('[data-fact="books"]').waitFor(); }
    await page.getByTestId(`size-0-${BOOK_KEYS[k]}`).fill(t);
  }
  await expectText(page, v, 'books-base', /₹15 lakh/, 'the base year from its lines');
  await expectText(page, v, 'books-base', /₹50,000/, 'the working-capital interest from its line');
  await saveStep(page, 'dscr-save-books');
  await page.locator('[data-fact="ahead"]').waitFor();
  await page.getByTestId('ahead-estimate').click();
  await page.getByTestId('ahead-estimate-in').fill('16.5 L');
  await expectText(page, v, page.locator('#ahead-estimate-in-said'), /^10% over FY 2025-26/, 'the growth this year\'s estimate implies');
  await saveStep(page, 'dscr-save-ahead');
  const walk = await answerAll(page, { amount: '10 L', rate: '12', years: '5' }, ['borrower', 'fy', 'sizing', 'pl', 'books', 'ahead']);
  const steps = ['borrower', 'fy', 'sizing', 'books', 'ahead', ...walk.seen];
  if (steps.join(' ') !== 'borrower fy sizing books ahead emis amount rate years repayment') v(`audited accounts: the questions asked: ${steps.join(', ')}`);
  if (walk.seen.some((x) => ['profit', 'growth', 'interest', 'depreciation'].includes(x))) v('audited accounts: a base figure asked again');
  if (walk.most > 1) v(`audited accounts: a question shows ${walk.most} fields, not one`);
  await page.getByTestId('report').waitFor();
  if (await page.getByTestId('mark').count()) v('audited accounts, every question answered: the example mark still shows');
  // A loss in the audited year: nothing to grow from, so only the growth a year is offered. MODE4: the audited year's
  // card and the year ahead's are boxes on the business head (the report's sentence went with the walk).
  await page.getByTestId('size-0-pbt').fill('-12 L');
  await saveStep(page, 'dscr-save-books');
  await page.getByTestId('ahead').waitFor();
  if (await page.getByTestId('ahead-estimate').count()) v('a loss in the audited year: this year\'s estimate still offered');
  await ctx.close();
});
check('dscr-11', '/dscr/', async () => {
  const { ctx, page, v } = await open('/dscr/', { scheme: 'dark', at: NOV });
  await answer(page, 'borrower', 'company');
  await answer(page, 'fy', '');
  await page.locator('[data-fact="sizing"]').waitFor();
  await page.getByTestId('size-yes').click();
  if (await page.getByTestId('size-security').count() !== 1) v('a loan sized on the audited years: the security not asked');
  await ctx.close();
});
// DSCR7 (Rahul's review of 25-11-2026): the seven points walked as a borrower would, on a phone and a computer, so none
// comes back. A firm with three audited years (FY 2023-24 to 2025-26, the latest BOOKS_R), ₹10 lakh at 12% over 5 years
// with a 12-month holiday, interest paid, drawn November 2026; no running loan entered. Worked by hand: FY 2025-26's cash
// 10 − 2.5 + 3 + 1.5 = ₹12 lakh against 1.5 + 4 = ₹5.5 lakh in the books, actual 2.18; the new loan's fullest twelve
// months are 12 EMIs of ₹26,333.84 (P·r ÷ (1 − (1 + r)^−48)) = ₹3,16,006, so pro forma 12 ÷ 8.66006 = 1.39; FY 2023-24's
// pro forma 10.9 ÷ 8.86006 = 1.23, below 1.25 (tests/dscr-proforma.test.ts works the rule twice).
const DSCR7_YEARS = [BOOKS_R, '9 L|2 L|3 L|1.6 L|50,000|4 L', '8 L|1.8 L|3 L|1.7 L|50,000|4 L'];
checkAll('dscr-12', '/dscr/', async () => {
for (const [w, h] of [[390, 844], [1440, 900]]) {
  if (!touched('/dscr/')) break;
  const { ctx, page, v: v0 } = await open('/dscr/', { scheme: 'light', at: NOV });
  const v = (m) => v0(`DSCR7 at ${w} px: ${m}`);
  await page.setViewportSize({ width: w, height: h });
  await answer(page, 'borrower', 'firm');
  await answer(page, 'fy', '');
  await page.locator('[data-fact="sizing"]').waitFor();
  await page.getByTestId('size-yes').click();
  await page.locator('#size-value').fill('80 L');
  await page.locator('#size-ltv').fill('60');
  await saveStep(page, 'dscr-save-sizing');
  // Point 4: the year pills follow the deck as it is swiped, and a pill brings its card. MODE4: the sizing and the audited
  // years are boxes on one form; the books card holds a card a year once the sizing is saved. Without them the walk
  // cannot go on: it stops here, said (a page fault is not walked round).
  if (!(await page.getByTestId('pl-tab-0').waitFor({ timeout: 3000 }).then(() => true, () => false))) {
    v('a loan sized on the audited years: saved, the books card shows no card for each of the three years (the walk stops here)');
    await ctx.close();
    continue;
  }
  const pills = () => page.evaluate(() => [...document.querySelectorAll('[data-testid^="pl-tab-"]')].map((b) => b.getAttribute('aria-selected')).join(' '));
  if (await pills() !== 'true false false') v(`the audited years' pills open on ${await pills()}, not the latest year`);
  // A deck that fits whole (three cards side by side on a desktop) has nothing to swipe; the pills still pick the card.
  if (await page.getByTestId('pl-deck').evaluate((d) => d.scrollWidth > d.clientWidth + 2)) {
    await page.getByTestId('pl-deck').evaluate((d) => d.scrollTo({ left: d.scrollWidth }));
    await page.waitForFunction(() => document.querySelector('[data-testid="pl-tab-2"]')?.getAttribute('aria-selected') === 'true', null, { timeout: 3000 })
      .catch(() => v('point 4: the pills do not follow the deck swiped to its last year'));
  } else if (w < 1000) v('point 4: the audited years do not swipe on a phone');
  await page.getByTestId('pl-tab-1').click();
  await page.waitForFunction(() => document.querySelector('[data-testid="pl-deck"]')?.getAttribute('data-at') === '1', null, { timeout: 3000 })
    .catch(() => v('point 4: a pill does not bring its card'));
  // FLOW3: profit and tax for each year, then the loans in the accounts for each.
  for (const part of [[0, 1, 2], [3, 4, 5]]) {
    for (const [i, year] of DSCR7_YEARS.entries()) for (const k of part) await page.getByTestId(`size-${i}-${BOOK_KEYS[k]}`).fill(year.split('|')[k]);
    await saveStep(page, part[0] ? 'dscr-save-books' : 'dscr-save-pl');
  }
  await answer(page, 'ahead', 'growth 0');
  await answerAll(page, { amount: '10 L', rate: '12', years: '5 12 paid' }, ['borrower', 'fy', 'sizing', 'pl', 'books', 'ahead']);
  await page.waitForTimeout(400);
  // Point 7: the walk ends in Simple, at the answer. MODE4: the form ends on its last head's "See the answer".
  if (await page.getByTestId('report').getAttribute('data-mode') !== 'simple') v('point 7: the walk ends outside Simple');
  await page.getByTestId('dscr-head-repay').click();
  await page.getByTestId('dscr-next').click();
  // A blank box on the step is named on the first press (Rahul's repeat 2); the second carries on.
  await page.waitForTimeout(200);
  if (await page.locator('[data-step="repay"]:not([hidden])').count()) await page.getByTestId('dscr-next').click();
  // FLOW2: Next from the last head lands on Your case; its button says "See the answer".
  if (await page.locator('[data-step="case"]:not([hidden])').count() !== 1) v('FLOW2: Next from the lender\'s head does not land on Your case');
  if ((await page.getByTestId('dscr-next').textContent())?.trim() !== 'See the answer') v('FLOW2: Your case\'s button does not say "See the answer"');
  await page.getByTestId('dscr-next').click();
  await page.waitForTimeout(700);
  const top = await page.evaluate(() => document.querySelector('[data-testid="report"] [data-answer]')?.getBoundingClientRect().top ?? -999);
  // The answer lands under the page's title and the switch (FLOW2, D-UX-414), still within the first third of the screen.
  if (top < 0 || top > h / 3) v(`point 7: the answer lands ${Math.round(top)} px from the top of the screen`);
  // Points 1 and 3: one year by year, the past years first, each pro forma with its actual; then the years ahead, projected.
  const rows = await page.evaluate(() => [...document.querySelectorAll(':is([data-testid="years-band"], [data-testid="dscr-mend-chart"]) [data-testid^="yearbar-"]')].map((r) => r.getAttribute('data-spoken') ?? r.getAttribute('aria-label')));
  const want = ['2023-24, pro forma · actual 1.91', '2024-25, pro forma · actual 2.07', '2025-26, pro forma · actual 2.18'];
  if (rows.slice(0, 3).map((r) => r?.split(':')[0]).join('|') !== want.join('|')) v(`points 1 and 3: the year by year opens on ${rows.slice(0, 3).join(' | ')}`);
  if (!/DSCR 1\.39$/.test(rows[2] ?? '')) v(`point 1: FY 2025-26 pro forma reads "${rows[2]}", want DSCR 1.39`);
  if (!/DSCR 1\.23, below 1\.25$/.test(rows[0] ?? '')) v(`point 1: FY 2023-24 pro forma reads "${rows[0]}", want DSCR 1.23, below 1.25`);
  if (!rows.slice(3).length || !rows.slice(3).every((r) => /^20\d\d-\d\d, projected/.test(r ?? ''))) v(`point 3: the years ahead are not each marked projected: ${rows.slice(3).join(' | ')}`);
  // FLOW1 point 4: "pro forma" and "projected" said once each, above their years, never in every row (the spoken label keeps them).
  const groups = await page.locator(':is([data-testid="years-band"], [data-testid="dscr-mend-chart"]) [data-testid="yeargroup"]').allInnerTexts();
  if (groups.length !== 2 || !/^Pro forma/.test(groups[0]) || groups[1] !== 'Projected') v(`FLOW1 point 4: the year by year's headers read ${groups.join(' | ') || 'none'}`);
  // Rahul, 06-12-2026: "Pro forma" ran into "Projected"; each word stays over its own years, never touching the next.
  const boxes = await page.locator(':is([data-testid="years-band"], [data-testid="dscr-mend-chart"]) [data-testid="yeargroup"]').evaluateAll((els) => els.map((e) => { const r = document.createRange(); r.selectNodeContents(e); const b = r.getBoundingClientRect(); return [b.left, b.right, b.top]; }));
  for (let k = 1; k < boxes.length; k++) if (boxes[k][2] === boxes[k - 1][2] && boxes[k][0] < boxes[k - 1][1] + 2) v(`the year groups' words touch: ${groups.join(' | ')}`);
  // The header sits over the first of its years (ANSWER2a): a year's own text is read without it.
  const shown = await page.locator(':is([data-testid="years-band"], [data-testid="dscr-mend-chart"]) [data-testid^="yearbar-"]').evaluateAll((els) => els.map((e) => { const c = e.cloneNode(true); c.querySelectorAll('[data-testid="yeargroup"], .sr-only').forEach((x) => x.remove()); return c.textContent ?? ''; }));
  if (shown.some((r) => /pro forma|projected/i.test(r))) v('FLOW1 point 4: a year\'s row still says "pro forma" or "projected"');
  // Point 5: the years named, never "your figures start in".
  await expectText(page, v, 'years-run', /^Your DSCR runs from FY 2023-24, from your books\. The loan is drawn in FY 2026-27; repayment starts in FY 2027-28 after a 12-month holiday/, 'point 5');
  if (await page.getByText(/your figures start in/i).count()) v('point 5: "your figures start in" still shows');
  // Point 6: the running loans in the books against those entered, said once.
  await expectText(page, v, 'years-reconcile', /^Your books for FY 2025-26 show ₹5,50,000 paid on term loans \(interest ₹1,50,000, principal ₹4,00,000\)\. No running loan is entered/, 'point 6');
  // Point 2: every Change under "We filled in the rest" opens in place, and Simple stays Simple.
  await openFold(page, 'filled-fold');
  const links = await page.locator('[data-testid^="assumed-"] .terms-why a').count();
  if (links) v(`point 2: ${links} of "We filled in the rest" change somewhere else, not in place`);
  const first = page.locator('[data-testid="dscr-assumed"] [data-testid^="change-"]').first(), id = (await first.getAttribute('data-testid'))?.slice(7);
  await page.locator(`[data-testid="assumed-${id}"] summary`).click();
  await first.click();
  if (!await page.getByTestId(`in-place-${id}`).count()) v(`point 2: Change on ${id} does not open in place`);
  if (await page.getByTestId('report').getAttribute('data-mode') !== 'simple') v(`point 2: Change on ${id} leaves Simple`);
  await page.getByTestId(`done-${id}`).click();
  // Point 7's "back from the questions, the report is where it was" went with the walk's Change answers and Back (MODE4):
  // the questions and the report are one page.
  // Point 1 in the paper: the past year's column, actual, with its pro forma row from the engine.
  await expectText(page, v, 'proforma-dscr-2025-26', '1.39', 'point 1, FY 2025-26 in the statement');
  await expectText(page, v, 'dscr-reconcile', /^Your books for FY 2025-26 show ₹5,50,000/, 'point 6, in the working');
  // Point 7 and 5 in Professional: a step indicator that stays in sight, and the years named in place of the start question.
  // MODE4: the rail of heads (site/src/worked/Rail.tsx) is the step indicator, in place of the old board's `step-now`.
  // RAIL1: what stays pinned is the case so far (worked/CaseRail.tsx): its column from 1024 px, its bar below; the row of
  // heads across the top of a phone now scrolls with the page under that bar.
  const pinned = w < 1024 ? '[data-case-pin]' : '[data-rail-col] > [data-case-rail]';
  await page.getByTestId('mode-pro').click();
  // FLOW3: below 1024 px the slim bar alone says the step and the count left (the strip of steps went: progress said once).
  await page.locator(w < 1024 ? '[data-case-bar]' : 'nav[data-steps]').first().waitFor({ timeout: 3000 }).catch(() => v('point 7: Professional shows no step indicator'));
  await page.evaluate(() => scrollBy(0, 1200));
  await page.waitForTimeout(150);
  const at = await page.locator(pinned).first().boundingBox();
  if (!at || at.y < -1 || at.y > h) v('point 7: the step indicator leaves the screen on scrolling');
  // UX-28: flush under the top bar, reading down (the bar away, the rail at 0) and back up (the rail at the bar's foot),
  // never a strip the page shows through above it nor under the bar. Both ease over 0.25 s.
  for (const dy of [300, -150]) {
    await page.evaluate((dy) => scrollBy(0, dy), dy);
    await page.waitForTimeout(450);
    // Stuck at its own place under the bar (`[data-under-bar]`: the bar's foot and its gap), never under the bar.
    const [bar, rail, own] = await page.evaluate((sel) => { const el = document.querySelector(sel); return [Math.max(0, document.querySelector('[data-header]').getBoundingClientRect().bottom), el.getBoundingClientRect().top, parseFloat(getComputedStyle(el).top) || 0]; }, pinned);
    if (Math.abs(own - rail) > 1 || rail < bar - 1) v(`UX-28: reading ${dy > 0 ? 'down' : 'up'}, the step indicator sits at ${Math.round(rail)} px with the top bar's foot at ${Math.round(bar)} px`);
    // UX-37: on a phone the bar runs across the page, so no gap of its own: a strip above it is the page showing through.
    if (w < 1024 && rail > bar + 1) v(`UX-37: reading ${dy > 0 ? 'down' : 'up'}, a ${Math.round(rail - bar)} px strip of the page shows between the top bar and the case bar`);
  }
  if (await page.getByTestId('dscr-run').count() && !/^Your DSCR runs from FY 2023-24/.test((await page.getByTestId('dscr-run-line').textContent()) ?? '')) v('point 5: Professional does not name the years');
  await ctx.close();
}
});
const CASE_S = { borrower: 'firm', fy: 'new', profit: '4.5 L', growth: '0', amount: '12 L', rate: '12', years: '5' };
// The professional way in (Rahul, 21-11-2026: "the simple and professional mode has become same"): every field, empty
// (EMPTY1), no question put first. MODE4: Professional is the pill's view of the same form, its own boxes under each head
// marked Assumed; Simple puts them away again. Retired with the old board (deleted on purpose): the DSCR kept in sight
// above the fields and in the bar at the foot (`pro-strip`), the five steps of a projection (`steps`, `step-how`,
// `next-how`, `[data-step-panel]`); the heads' rail takes the steps' place and is walked below.
check('dscr-13', '/dscr/', async () => {
  const { ctx, page, v } = await open('/dscr/', { scheme: 'light' });
  await page.setViewportSize({ width: 375, height: 667 });
  await toReport(page);
  await page.getByTestId('mode-pro').click();
  if (await page.getByTestId('ask').count()) v('Professional: a question is put before the form');
  if (await page.getByTestId('report').getAttribute('data-mode') !== 'pro') v('Professional: it does not open on every field');
  await expectValue(page, v, '#fld-fd-amount', '', 'Professional: the loan field empty on opening (EMPTY1)');
  // Case A′'s quick path (tests/dscr-page.test.ts), typed in: the figures the rest of this check reads. MODE4: who
  // borrows, the year of the figures, working-capital interest, depreciation and the loans running are questions now,
  // a firm, new, and None for the rest.
  for (const [id, x] of [['borrower', 'firm'], ['fy', 'new'], ['amount', '12 L'], ['rate', '12'], ['years', '3.5 6 paid'], ['repayment', 'quarterly 2026-04'], ['profit', '5 L'], ['growth', '10'], ['interest', ''], ['depreciation', ''], ['emis', '']]) await answer(page, id, x);
  await expectValue(page, v, '#fld-targetAverage', '1.50', 'Professional: the target filled in');
  // MODE4: Professional is the same form with its own boxes added, each in a slot marked Assumed or Yours (`[data-pro]`):
  // outside them it asks no more than Simple (Rahul's ceiling); its own boxes are counted against their own baseline.
  await ceiling(page, v, REPORT_ROWS, 'the report in Professional mode, outside its own boxes', '[data-testid="report"]', '[data-pro], [data-testid="dscr-parts"]:not([open])');
  {
    const own = await page.locator('[data-testid="report"] [data-pro]').evaluateAll((es) => new Set(es.flatMap((e) => [...e.querySelectorAll('input:not([type="hidden"]):not([type="range"]), select, textarea')]
      .map((x) => (x.type === 'radio' ? `radio:${x.name}` : x.id || x.type)))).size);
    if (own > PRO_BOXES) v(`the report in Professional mode adds ${own} boxes of its own, over its baseline of ${PRO_BOXES} (CLAUDE.md rule 17)`);
  }
  await layout(page, v, 'Professional mode, 375 px');
  // The fields under named heads (NEW1e, Rahul: "grouped in to sensible and reasonable tabs and guided", never a scroll
  // across; MODE4: the five heads of site/src/dscr/heads.ts on the rail): one shown at a time; Next names the next head,
  // moves the rail and takes the focus to it.
  if (await page.locator('[data-testid="report"] section[data-step]:not([hidden])').count() !== 1) v('Professional: not one head shown at a time');
  if (await page.locator('[data-testid^="dscr-head-"]:not([data-testid$="-left"])').count() < 9) v('Professional: not the steps, Your case and the answer\'s page on the DSCR\'s rail (FLOW3)');
  await page.getByTestId('dscr-head-running').click();
  if ((await page.getByTestId('dscr-next').textContent()).replace(/\s+/g, ' ').trim() !== 'Continue') v('Professional: a step\'s way on does not say Continue (FLOW3)');
  // An empty step names its blank boxes on the first press (Rahul's repeat 2); the second carries on.
  await page.getByTestId('dscr-next').click();
  await page.waitForTimeout(200);
  if (await page.locator('[data-step="running"]:not([hidden])').count()) await page.getByTestId('dscr-next').click();
  if (await page.locator('[data-testid="report"] section[data-step]:not([hidden])').getAttribute('data-step') !== 'loan' || await page.getByTestId('dscr-head-loan').getAttribute('aria-current') !== 'step') v('Professional: Next does not move the heads to the new loan');
  await page.waitForFunction(() => document.activeElement?.id === 'step-loan-h', null, { timeout: 2000 }).catch(() => v('Professional: Next does not take the focus to the head'));
  const inSight = (sel) => page.locator(sel).evaluate((e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight; });
  // Change in place in Professional too (PAPER1e, point 4): the benchmark's Change opens its box under the line, focused
  // and in sight, and the answer above moves as it is typed; Done closes it.
  await openFold(page, 'filled-fold');
  await page.getByTestId('assumed-target').locator('summary').click();
  await page.getByTestId('change-target').click();
  await page.waitForFunction(() => document.activeElement?.closest('[data-testid="in-place-target"]'), null, { timeout: 4000 })
    .catch(() => v('Professional: the benchmark\'s Change does not open its box in place, focused'));
  await page.waitForTimeout(700);
  if (!(await inSight('*:focus'))) v('Professional: the box a Change opens is out of sight');
  await layout(page, v, 'Professional mode, 375 px, the benchmark changed in place');
  await page.getByTestId('done-target').click();
  await page.getByTestId('mode-simple').click();
  if (await page.locator('[data-pro]').count()) v('Simple mode still shows every field');
  await openFold(page, 'filled-fold');
  if (!(await page.getByTestId('filled').isVisible())) v('Simple mode does not say what it filled in');
  await ctx.close();
});

check('dscr-14', '/dscr/', async () => {
  const { ctx, page, v } = await open('/dscr/', { scheme: 'dark' });
  await page.setViewportSize({ width: 375, height: 667 });
  // MODE4: the form is the start (the walk's own question screen, laid out apart before, went with it).
  await layout(page, v, 'the start, dark, 375 px');
  await answerAll(page, CASE_S);
  await expectFigures(page, v, 'reading', `${FIG.sLakh}lakh 12lakh …`, 'case S');
  for (const id of ['longer', 'own', 'mix']) if (!(await page.getByTestId(`option-${id}`).isVisible())) v(`case S: no option ${id} under the reading`);
  // MEND1b: the check's count and chart before the plans, the plans least change first, and the locks that set some aside.
  await expectText(page, v, 'dscr-mend-count', /^\d+ of \d+ benchmarks miss\.$/, 'case S, the check');
  if (!(await page.getByTestId('dscr-mend-chart').isVisible())) v('case S: the check draws no year by year');
  const order = await page.$$eval('[data-testid^="option-"]', (e) => e.map((x) => x.dataset.testid));
  if (order.join() !== 'option-own,option-longer,option-mix') v(`case S: the plans are not least change first (${order.join()})`);
  await page.getByTestId('dscr-lock-money').click();
  if (await page.getByTestId('option-own').isVisible() || await page.getByTestId('option-mix').isVisible()) v('case S: “I cannot bring more money” leaves a plan that asks for it');
  await page.getByTestId('dscr-lock-money').click();
  await expectFigures(page, v, 'option-longer', `… 8 ${FIG.sLonger} …`, 'case S, repay over longer'); // the plan is a table row: the loan, own money, the term, then each instalment (POL3)
  await expectFigures(page, v, 'least-longer', `${nums(FIG.sLeast)} ${FIG.sLeastEmi} ${FIG.sLeastSaved}`, 'case S, the shortest that works beside it');
  await layout(page, v, 'case S, the ways that work, dark, 375 px');
  await page.getByTestId('use-longer-least').click();
  await expectText(page, v, 'used', new RegExp(`^Now using “Repay over longer, ${FIG.sLeast}”\\.`), 'case S, the shortest used');
  await expectFigures(page, v, 'dscr-instalment', FIG.sLeastEmi, 'case S, the shortest used');
  await page.getByTestId('undo').click();
  await page.getByTestId('use-longer').click();
  await expectText(page, v, 'used', /^Now using “Repay over longer”\./, 'case S, repay over longer used');
  if (!(await page.locator('[data-testid="case-changed"]').count())) v('case S, repay over longer used: the case does not mark the term as changed at the check');
  await toLast(page, '[data-testid="paper-sheet"]');
  if (!(await page.getByTestId('paper-sheet').isVisible())) v('case S: once it works the paper is not on the page');
  await expectFigures(page, v, 'dscr-instalment', FIG.sLonger, 'case S, repay over longer used');
  if (await page.getByTestId('reading').getAttribute('data-state') !== 'carries') v('case S, repay over longer used: the reading does not say it carries the loan');
  await page.getByTestId('undo').click();
  await expectFigures(page, v, 'reading', `${FIG.sLakh}lakh 12lakh …`, 'case S, undone');
  if (!(await page.getByTestId('option-longer').isVisible())) v('case S: Undo does not bring back the ways that work');
  // One answer changed from the report's sentence, then undone from the top of the report.
  await typeFact(page, 'amount', '9 L');
  await expectFigures(page, v, 'reading', '… 9lakh …', 'case S, the loan changed to 9 lakh');
  await page.getByTestId('report-undo').click();
  await expectFigures(page, v, 'reading', `${FIG.sLakh}lakh 12lakh …`, 'case S, the change undone');
  await ctx.close();
});

// Kept on the device (docs/WORKED-PAGE.md §4): an answer is saved under one versioned key and nothing else; a reload
// comes back to the next question, or to the report once the questions are answered, and a visit from home's link
// (`?case=home`, now an empty page like any other, EMPTY1) keeps them; an old shape is brought forward or dropped, never half-read; Start over removes them, with an undo.
// MODE4: the next question is the box in hand, on its head; the start is the empty form (no first screen).
check('dscr-15', '/dscr/', async () => {
  const { ctx, page, v } = await open('/dscr/', { scheme: 'light', at: NOV });
  if (await page.getByTestId('kept-line').count() !== 1) v('the line on what is kept shows not once');
  const keys = () => page.evaluate(() => ({ l: Object.keys(localStorage), s: Object.keys(sessionStorage).filter((k) => k !== 'seeded'), dscr: localStorage.getItem('worked:dscr') }));
  if ((await keys()).dscr) v('something is saved before anything is answered');
  await answer(page, 'borrower', 'firm');
  await answer(page, 'fy', 'new');
  await answer(page, 'profit', '4.5 L');
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('worked:dscr') ?? 'null')?.c?.mine?.includes('profit'), null, { timeout: 3000 }).catch(() => {});
  let held = await keys();
  const kept = JSON.parse(held.dscr ?? 'null');
  if (kept?.v !== 4 || !kept?.c?.mine?.includes('profit')) v(`an answer is kept as ${String(held.dscr).slice(0, 80)}`);
  if (held.l.some((k) => !['app-theme', 'worked:dscr'].includes(k)) || held.s.length) v(`the device holds ${[...held.l, ...held.s].join(', ')}`);
  if ((held.dscr ?? '').length > 20000 || /data:|blob:|%PDF/.test(held.dscr ?? '')) v('the kept answers hold more than what was typed');
  // Kept answers wait on the start until asked for (Rahul's fifth review, point 1: no form filling itself on opening).
  const resume = async (where) => { if (!(await page.getByTestId('resume').isVisible().catch(() => false))) v(`${where}: the kept answers are not offered on the start`); await page.getByTestId('resume-go').click().catch(() => {}); };
  await page.reload({ waitUntil: 'networkidle' });
  await resume('a reload mid-way');
  // FLOW3: the plan's step asks the profit with its depreciation and interest; the next question is on it.
  if (!(await page.locator('[data-fact="depreciation"]').evaluate((b) => !b.closest('[hidden]')).catch(() => false))) v('a reload does not come back to the next question');
  await answerAll(page, CASE_S);
  const reading = await page.getByTestId('reading').textContent();
  await page.reload({ waitUntil: 'networkidle' });
  await resume('a reload');
  await expectText(page, v, 'reading', (reading ?? '').replace(/\s+/g, ' ').trim(), 'a reload');
  await page.goto(`${BASE}/dscr/?case=home`, { waitUntil: 'networkidle' });
  await page.goto(`${BASE}/dscr/`, { waitUntil: 'networkidle' });
  await resume('a visit with home\'s case');
  await expectText(page, v, 'reading', (reading ?? '').replace(/\s+/g, ' ').trim(), 'a visit with home\'s case');
  // An odd kept shape is dropped and the start shown: the empty form, nothing offered to carry on.
  const atStart = async () => { await toReport(page); await page.waitForTimeout(300); return !(await page.getByTestId('resume').count()) && !(await page.locator('[data-testid="report"] [data-fact] input:checked').count()) && (await page.inputValue('#fld-fd-amount')) === ''; };
  await page.evaluate(() => localStorage.setItem('worked:dscr', '{"v":99,"c":{"s":7}}'));
  await page.reload({ waitUntil: 'networkidle' });
  if (!(await atStart())) v('an unknown kept shape does not open on the start');
  await answerAll(page, { ...CASE_S, amount: '15 L' });
  await page.getByTestId('clear').click();
  if (!(await atStart())) v('Start over does not go back to the start');
  held = await keys();
  if (held.dscr) v('Start over left the kept answers behind');
  await page.getByTestId('clear-undo').click();
  const back = await page.locator('#fld-fd-amount').inputValue({ timeout: 4000 }).catch(() => '');
  if (back !== '15,00,000') v(`Undo after Start over: the loan's row reads "${back}", not 15,00,000`);
  await ctx.close();
});

// MODE4 (site/src/dscr/heads.ts, as MODE3 for the project report): the DSCR is one form in five heads, Simple and
// Professional two views of the same answers by the pill above it. Case S, every question answered: the pill keeps the
// answers, the figures and the head in hand; a reload keeps the view; each head's line in Simple counts the boxes
// Professional shows under it; a box typed over is Yours with "Put it back", which brings the assumption and the first
// figures back; the heads' questions left add up to the count above them.
// FLOW2 (UX-33): Your case lists every fact the form holds, once, each Yours, Assumed or Needed, its count agreeing with
// the rows; a figure changed there in the one sheet reaches the answer. The rail runs across the top at 390 px and down
// the left at 1440 px.
async function yourCase(page, v, step) {
  const w = page.viewportSize()?.width ?? 390;
  const tops = await page.locator('nav[data-steps] li').evaluateAll((es) => es.map((e) => Math.round(e.getBoundingClientRect().top)));
  const across = new Set(tops).size === 1;
  if (w < 1024 && !across) v(`FLOW2, ${step}: the rail does not run across the top`);
  if (w >= 1024 && (across || tops.some((t, i) => i && t <= tops[i - 1]))) v(`FLOW2, ${step}: the rail does not run down the left`);
  await page.getByTestId('dscr-head-case').click();
  await page.waitForTimeout(300);
  const rows = await page.locator('[data-testid="your-case"] tr[data-whose]').evaluateAll((es) => es.map((e) => [e.dataset.testid, e.dataset.whose]));
  const keys = rows.map((r) => r[0]);
  if (!rows.length) v(`FLOW2, ${step}: Your case lists nothing`);
  if (new Set(keys).size !== keys.length) v(`FLOW2, ${step}: Your case lists a fact twice`);
  const count = async (w) => Number((await page.getByTestId(`case-count-${w}`).textContent()).match(/\d+/)?.[0] ?? -1);
  const all = Number((await page.getByTestId('case-count').textContent()).match(/\d+/)?.[0] ?? -1);
  if (all !== rows.length) v(`FLOW2, ${step}: the count says ${all}, the rows are ${rows.length}`);
  for (const k of ['yours', 'assumed', 'needed']) if (await count(k) !== rows.filter((r) => r[1] === k).length) v(`FLOW2, ${step}: the ${k} count disagrees with the rows`);
  // Every question the form asks is a row.
  const asked = await page.locator('[data-testid="report"] [data-fact]').evaluateAll((es) => es.map((e) => e.dataset.fact));
  const missing = asked.filter((id) => !keys.includes(`case-row-${id}`));
  if (missing.length) v(`FLOW2, ${step}: Your case leaves out ${missing.join(', ')}`);
  // A change in place: the amount through the sheet, read on the answer's page.
  await page.getByTestId('case-edit-amount').click();
  const box = page.locator('[data-testid="case-sheet"] #fld-fd-amount');
  if (!(await box.isVisible().catch(() => false))) { v(`FLOW2, ${step}: the sheet does not hold the amount's box`); return; }
  const was = await box.inputValue();
  await box.fill('9 L'); await box.press('Tab');
  await page.getByTestId('case-sheet-done').click();
  const row = (await page.getByTestId('case-row-amount').textContent()) ?? '';
  if (!/9 lakh|9,00,000/.test(row)) v(`FLOW2, ${step}: the amount changed in the sheet does not show on its row (${row.trim()})`);
  await page.getByTestId('dscr-head-answer').click();
  await page.waitForTimeout(300);
  const reading = (await page.getByTestId('reading').first().textContent()) ?? '';
  if (!/9 ?lakh/.test(reading.replace(/\s+/g, ' '))) v(`FLOW2, ${step}: the amount changed in Your case does not reach the answer`);
  // Put it back as it was, for the checks after.
  await page.getByTestId('dscr-head-case').click();
  await page.getByTestId('case-edit-amount').click();
  await box.fill(was); await box.press('Tab');
  await page.getByTestId('case-sheet-done').click();
}

check('dscr-16', '/dscr/', async () => {
  const { ctx, page, v } = await open('/dscr/', { scheme: 'dark', width: 1440 });
  await answerAll(page, CASE_S);
  await yourCase(page, v, 'case S, 1440 px, dark');
  await ctx.close();
});

check('dscr-17', '/dscr/', async () => {
  const { ctx, page, v } = await open('/dscr/', { scheme: 'light' });
  // FLOW3: the steps of the plan's walk (site/src/dscr/steps.ts), as an empty page asks them.
  const HEADS = ['who', 'fy', 'plan', 'growth', 'running', 'loan', 'repay'];
  const at = () => page.locator('nav[data-steps] [aria-current="step"]').getAttribute('data-testid').then((t) => t?.replace(/^dscr-head-/, ''), () => '(none)');
  const said = (id) => page.getByTestId(id).first().textContent({ timeout: 3000 }).then((t) => (t ?? '').replace(/\s+/g, ' ').trim(), () => '(missing)');
  // What the answer says, read on any head from its own page (UX-30.1): the reading and the DSCR. The line on its state is
  // the working's, drawn on the answer's page alone with the statement (UX-29.1): read there.
  const reads = async () => JSON.stringify(await Promise.all(['reading', 'dscr-average'].map(said)));
  const state = async () => { await page.getByTestId('dscr-head-answer').click(); return said('dscr-status'); };
  const way = async () => ((await page.getByTestId('mode-pro').getAttribute('aria-pressed')) === 'true' ? 'pro' : 'simple');
  const turn = async (to) => { await page.getByTestId(`mode-${to}`).click(); await page.locator(`[data-testid="mode-${to}"][aria-pressed="true"]`).waitFor({ timeout: 3000 }).catch(() => {}); };
  const resume = async (where) => {
    if (!(await page.getByTestId('resume').isVisible().catch(() => false))) v(`MODE4, ${where}: the kept answers are not offered`);
    await page.getByTestId('resume-go').click({ timeout: 3000 }).catch(() => {});
  };
  const target = '#fld-targetAverage';
  // The heads on the rail, in their order.
  const heads = await page.locator('nav[data-steps] button[data-testid^="dscr-head-"]:not([data-testid$="-left"])').evaluateAll((es) => es.map((e) => e.dataset.testid.slice(10)));
  if (heads.join() !== [...HEADS, 'case', 'answer'].join()) v(`MODE4, UX-30.1, FLOW2: the rail reads ${heads.join() || 'nothing'}, want ${[...HEADS, 'case', 'answer'].join()}`);
  await answerAll(page, CASE_S);
  await expectText(page, v, 'dscr-left', /^all questions answered/i, 'MODE4, case S');
  await expectFigures(page, v, 'reading', `${FIG.sLakh}lakh 12lakh …`, 'MODE4, case S in Simple');
  await verdictPage(page, v, 'dscr', 'repay', 'answer', ['reading', 'fix', 'paper'], 'the DSCR, case S, 390 px');
  await yourCase(page, v, 'case S, 390 px');
  if (await way() !== 'simple' || await page.locator('[data-pro]').count()) v('MODE4: the DSCR\'s Simple view shows Professional\'s boxes');
  // The pill keeps the answers, the figures and the head in hand, both ways, on two heads.
  const base = await reads(), baseState = await state();
  if (/\(missing\)/.test(base + baseState)) v(`MODE4: case S's answer reads ${base}, its state "${baseState}"`);
  for (const head of ['loan', 'plan']) {
    await page.getByTestId(`dscr-head-${head}`).click();
    const box = head === 'loan' ? '#fld-fd-amount' : '#fld-fd-profit', typed = await page.locator(box).inputValue();
    for (const to of ['pro', 'simple']) {
      await turn(to);
      if (await at() !== head) v(`MODE4: turning ${to === 'pro' ? 'Professional' : 'Simple'} on at the ${head} moved to ${await at()}`);
      if (await page.locator(box).inputValue() !== typed) v(`MODE4: turning ${to} on at the ${head}, ${box} reads ${await page.locator(box).inputValue()}, was ${typed}`);
      if (await reads() !== base) v(`MODE4: in ${to === 'pro' ? 'Professional' : 'Simple'} the answer reads ${await reads()}, first ${base}`);
    }
  }
  // Each head's line in Simple counts what Professional shows under that head: every box, and the reader's own apart.
  const lines = async () => Object.fromEntries(await Promise.all(HEADS.map(async (h) => {
    const t = await page.getByTestId(`dscr-${h}-more`).textContent({ timeout: 500 }).catch(() => '');
    const n = (word) => Number(t.match(new RegExp(`(\\d+) ${word}`))?.[1] ?? 0);
    return [h, { all: n('filled for you') + n('yours') + n('optional'), yours: n('yours'), text: t.replace(/(See|Hide) them$/, '').replace(/^(Also|Added) here: /, '') }];
  })));
  const boxesOf = async () => Object.fromEntries(await Promise.all(HEADS.map(async (h) => [h, {
    all: await page.locator(`section[data-step="${h}"] [data-pro]`).count(), yours: await page.locator(`section[data-step="${h}"] [data-pro="mine"]`).count() }])));
  const countsMatch = async (when) => {
    await turn('simple');
    const simple = await lines();
    await turn('pro');
    const pro = await lines(), boxes = await boxesOf();
    if (!Object.values(boxes).some((b) => b.all)) v(`MODE4, ${when}: Professional shows no box of its own`);
    for (const h of HEADS) {
      if (simple[h].all !== boxes[h].all) v(`MODE4, ${when}: the ${h} head's line in Simple counts ${simple[h].all} ("${simple[h].text}"), Professional shows ${boxes[h].all} boxes under it`);
      if (simple[h].yours !== boxes[h].yours) v(`MODE4, ${when}: the ${h} head's line in Simple counts ${simple[h].yours} yours, Professional marks ${boxes[h].yours} Yours`);
      if (pro[h].text !== simple[h].text) v(`MODE4, ${when}: the ${h} head's line reads "${pro[h].text}" in Professional, "${simple[h].text}" in Simple`);
    }
  };
  await countsMatch('as assumed');
  // A box typed over is Yours, with a way back: the lender's average DSCR, 1.50 as assumed (engine/data/dscr.json).
  await page.getByTestId('dscr-head-repay').click();
  if (await page.inputValue(target) !== '1.50' || await page.locator(`[data-pro="assumed"]:has(${target})`).count() !== 1) v(`MODE4: the lender's average reads ${await page.inputValue(target)}, want 1.50, marked Assumed`);
  await leave(page, target, '1.75');
  const own = page.locator(`[data-pro="mine"]:has(${target})`);
  if (await own.count() !== 1 || !/Yours/.test(await own.first().textContent().catch(() => '')) || await page.getByTestId('dscr-target-reset').count() !== 1) v('MODE4: a box typed over is not marked Yours with "Put it back"');
  const mine175 = await reads();
  if (mine175 === base) v('MODE4: an average of 1.75 in place of 1.50 changed nothing on the answer');
  await countsMatch('with a box typed over');
  await turn('simple');
  if (await reads() !== mine175) v(`MODE4: with the reader's own average, Simple reads ${await reads()}, Professional ${mine175}`);
  await expectText(page, v, 'dscr-repay-more', /\b1 yours\b/, 'MODE4, Simple\'s line on the lender after a box typed over');
  // A reload keeps the view, Simple and Professional, and the reader's own figure with the answers kept.
  await page.reload({ waitUntil: 'networkidle' });
  await resume('a reload in Simple');
  if (await way() !== 'simple') v('MODE4: a reload in Simple opens in Professional');
  await turn('pro');
  await page.reload({ waitUntil: 'networkidle' });
  await resume('a reload in Professional');
  await page.locator('[data-testid="mode-pro"][aria-pressed="true"]').waitFor({ timeout: 5000 }).catch(() => v('MODE4: a reload in Professional opens in Simple'));
  if (await page.evaluate(() => localStorage.getItem('way:dscr')) !== 'pro') v('MODE4: Professional is not kept on the device');
  if (await page.inputValue(target) !== '1.75') v(`MODE4: after a reload the lender's average reads ${await page.inputValue(target)}, want the reader's 1.75`);
  // "Put it back" brings the assumption and the first figures back.
  await page.getByTestId('dscr-target-reset').click();
  if (await page.inputValue(target) !== '1.50' || await page.locator(`[data-pro="assumed"]:has(${target})`).count() !== 1) v(`MODE4: "Put it back" leaves ${await page.inputValue(target)}, want 1.50, marked Assumed`);
  if (await reads() !== base || await state() !== baseState) v(`MODE4: after "Put it back" the answer reads ${await reads()}, "${await state()}", first ${base}, "${baseState}"`);
  // Typing the assumed figure itself is no change: it stays Assumed, and no head counts it.
  await leave(page, target, '1.75');
  await leave(page, target, '1.50');
  if (await page.locator(`[data-pro="assumed"]:has(${target})`).count() !== 1) v('MODE4: the assumed average typed in is marked Yours');
  await turn('simple');
  const yours = (await page.locator('[data-more]').allTextContents()).filter((t) => /yours/.test(t));
  if (yours.length) v(`MODE4: nothing is the reader's own, and a head says: ${yours.join(' | ')}`);
  // The line under a head opens Professional's boxes in place, and puts them away again.
  await page.getByTestId('dscr-head-repay').click();
  await page.getByTestId('dscr-repay-more-see').click();
  if (await way() !== 'pro' || await at() !== 'repay' || !(await page.locator(target).isVisible())) v(`MODE4: "See them" on the lender leaves the ${await way()} view on ${await at()}`);
  await page.getByTestId('dscr-repay-more-hide').click();
  if (await way() !== 'simple' || await at() !== 'repay' || await page.locator('[data-pro]').count()) v(`MODE4: "Hide them" on the lender leaves the ${await way()} view on ${await at()}`);
  await layout(page, v, 'MODE4, the lender in Simple, 390 px');
  await turn('pro');
  await layout(page, v, 'MODE4, the lender in Professional, 390 px');
  await ctx.close();
  // An empty page: the questions left on the rail's heads add up to the count above them; and the form at 1440 px.
  const blank = await open('/dscr/', { scheme: 'light', width: 1440 });
  const lefts = await blank.page.locator('nav[data-steps] [data-testid^="dscr-head-"][data-testid$="-left"]').allTextContents();
  const sum = lefts.reduce((n, t) => n + Number(t.match(/\d+/)?.[0] ?? 0), 0), all = Number((await blank.page.getByTestId('dscr-left').textContent().catch(() => '')).match(/\d+/)?.[0] ?? NaN);
  if (!(sum > 0) || sum !== all) blank.v(`MODE4: the heads' questions left add up to ${sum}, the line above them says ${all}`);
  await layout(blank.page, blank.v, 'MODE4, the empty form in Simple, 1440 px');
  await blank.page.getByTestId('mode-pro').click();
  await layout(blank.page, blank.v, 'MODE4, the empty form in Professional, 1440 px');
  await blank.ctx.close();
});

// The planning estimate (MODE4b, ledger UX-26): one form in four heads (the work, the home, the finish, the rooms), Simple
// and Professional two views of it; six questions and no other field in either view (Professional's own boxes, each
// section's switch and each room's size, counted apart), the verdict on its own page, the rail's last stop (UX-30.1). A 2 BHK flat of
// 1,000 sq ft in Pune renovated at Premium is ₹18,30,111 and at Basic ₹8,40,271 (tests/budget.test.ts, each worked a
// second way by architectCheck); at Basic the living room's floor is 303.03 sq ft of tiles at ₹111.65 = ₹33,833 (worked by
// hand in tests/architect.test.ts and tests/library.test.ts).
const EST_PRO = '.pro-slot, [data-pro], [data-testid="pl-bar"], #pl-rooms';
// UX-38.1: Professional asks the work, the place and the home on one page; Continue only where the next box is not in view.
const estPast = async (page, box) => { if (!(await page.locator(box).isVisible())) await page.getByTestId('est-next').click(); };
const estAnswer = async (page, { work, home, floors, city = 'pune', area, bhk, level }) => {
  await page.getByTestId('est-head-work').click();
  await page.check(`#fld-work-${work}`); await page.check(`#fld-city-${city}`);
  await estPast(page, floors ? `#fld-floors-${floors}` : `#fld-home-${home}`);
  if (floors) await page.check(`#fld-floors-${floors}`); else await page.check(`#fld-home-${home}`);
  await leave(page, '#fld-carpet', area); await page.check(`#fld-bhk-${bhk}`);
  await page.getByTestId('est-next').click();
  await page.check(`#fld-level-${level}`);
  await page.getByTestId('reading-total').waitFor();
};
check('estimate-1', '/estimate/', async () => {
  const { ctx, page, v } = await open('/estimate/', { scheme: 'light' });
  if (await page.getByTestId('reading-total').count()) v('MODE4b: the estimate shows a figure before its six answers');
  const chips = await page.locator('[data-testid^="est-need-"]').count();
  if (chips !== 6) v(`MODE4b: the empty form names ${chips} answers still needed, want 6`);
  await ceiling(page, v, 7, 'the estimate in Simple', '#six-questions', EST_PRO);   // six questions; the size is a box and its unit
  await estAnswer(page, { work: 'renovate', home: 'flat', area: '1,000', bhk: '2', level: '3' });
  await expectText(page, v, 'reading-total', '₹18.3 lakh', 'MODE4b: the Simple verdict on the Pune flat at Premium');
  // UX-26.1 and .2: the verdict is the cost, how much work and how good, each a column to take.
  if (await page.getByTestId('est-levels').getByRole('button').count() !== 5) v('MODE4b: the verdict does not show the five levels to take');
  const tiers = page.getByTestId('est-extent').getByRole('group', { name: /each extent of work/ }).getByRole('button');
  if (await tiers.count() !== 4 || (await tiers.nth(2).getAttribute('aria-pressed')) !== 'true') v('UX-26.2: the verdict does not show the four tiers of work, the third taken');
  await layout(page, v, 'MODE4b: the estimate\'s Simple verdict, 390 px');
  // UX-29.1, UX-30.1: the verdict and the files are the Cost page's alone, the verdict first, never under a head before it.
  await verdictPage(page, v, 'est', 'rooms', 'cost', ['reading', 'est-levels', 'est-download'], 'the estimate, the Pune flat, 390 px');
  await page.getByTestId('est-head-rooms').click();
  await drawnCheck(page, v, 'est-drawn', /^2 bedrooms, living and dining, kitchen, 2 bathrooms, balcony/, 'Simple, 390 px', 'reading-total');
  const said = await page.locator('main').innerText();
  const code = said.match(/.{0,40}(\(D-[A-Z]+-\d|\b[\w/-]+\.(?:md|json)\b|architect).{0,40}/i);
  if (code) v(`NEW4 review: a code, a file name or "architect" on the screen: "${code[0]}"`);
  await page.getByTestId('budget').click();
  await page.getByTestId('budget-in').fill('10 lakh'); await page.getByTestId('budget-see').click();
  await expectText(page, v, 'budget-way-level', /₹18\.3 lakh → ₹8\.4 lakh/, 'NEW4: Fit my budget offers Basic whole');
  await page.getByTestId('budget-take-level').click();
  await expectText(page, v, 'reading-total', '₹8.4 lakh', 'NEW4: a way taken');
  await page.getByTestId('budget-take-level').click();
  await expectText(page, v, 'reading-total', '₹18.3 lakh', 'NEW4: a way undone');
  await page.keyboard.press('Escape');
  await page.getByTestId('mode-pro').click();
  await expectText(page, v, 'reading-total', '₹18.3 lakh', 'MODE4b: Professional on the same answers');
  if (!(await page.locator('h1#est-title').isVisible())) v('NEW4: Professional has no heading');
  await page.getByTestId('pl-strip-1').click();
  await expectText(page, v, 'reading-total', '₹8.4 lakh', 'NEW4: Basic picked on Professional');
  await page.getByTestId('undo').click();
  await expectText(page, v, 'reading-total', '₹18.3 lakh', 'NEW4: an edit on Professional undone');
  await page.getByTestId('mode-simple').click();
  await page.getByTestId('est-head-work').click();
  await page.check('#fld-work-build');
  await page.getByTestId('est-next').click();
  if (!(await page.locator('#fld-floors-2').isVisible()) || await page.locator('#fld-home-flat').count()) v('NEW4: a new house chosen does not ask its floors in place of flat or house');
  else { await page.check('#fld-floors-2'); await page.getByTestId('reading-total').waitFor(); }
  await ctx.close();
});
// UX-29.2: a worked example has every answer in, so it opens on the Cost page (UX-30.1) with the cost in view and its
// files under it, as the DSCR and the project report open on theirs; at 390 px and 1440 px.
checkAll('estimate-2', '/estimate/', async () => {
for (const width of touched('/estimate/') ? [390, 1440] : []) {
  const { ctx, page, v } = await open('/estimate/', { scheme: 'light', width });
  await page.getByTestId('example-load').click();
  await page.locator('[data-testid="example-list"] [data-testid^="example-pick-"]').first().click();
  await page.getByTestId('example-band').waitFor();
  // Long enough for the plan of rooms to draw from its worker above the cost, which once pushed it half a screen down.
  await page.waitForTimeout(2500);
  const at = await page.locator('nav[data-steps] [aria-current="step"]').getAttribute('data-testid').catch(() => '(none)');
  if (at !== 'est-head-cost') v(`UX-29.2, ${width} px: the estimate's worked example opens on ${at}, not the Cost page`);
  if (!(await page.locator('#est-download').count())) v(`UX-29.2, ${width} px: the estimate's worked example has no download under its cost`);
  if (!(await page.getByTestId('reading-total').evaluate((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.top <= innerHeight / 2 && r.bottom <= innerHeight; }).catch(() => false)))
    v(`UX-29.2, ${width} px: the estimate's worked example does not bring the cost to the top half of the screen`);
  await ctx.close();
}
});
checkAll('estimate-3', '/estimate/', async () => {
for (const scheme of touched('/estimate/') ? ['light', 'dark'] : []) {
  const { ctx, page, v } = await open('/estimate/', { scheme });
  // UX-39.4: the contractor's quotation shows only once the walk's case exists; never before, and never asking the work again.
  if (await page.locator('#typed-path').count()) v('UX-39.4: the contractor\'s quotation shows before the walk is answered');
  await page.getByTestId('mode-pro').click();   // NEW4: every room, item and rate
  await ceiling(page, v, 7, 'the estimate in Professional', '#six-questions', EST_PRO);
  await estAnswer(page, { work: 'renovate', home: 'flat', area: '1,000', bhk: '2', level: '1' });
  // The headline as precise as the estimate, the exact total beside it on the strip for the bill and the documents (UX8, D-UX-106).
  const head = ((await page.getByTestId('reading-total').textContent()) ?? '').trim();
  if (!/^₹[\d,]+\.\d (lakh|crore)$/.test(head)) v(`the estimate's headline reads "${head}"`);
  const strip = (await page.getByTestId('pl-strip-1').textContent()) ?? '';
  const exact = /\((₹[\d,]+)\)/.exec(strip)?.[1] ?? '';
  if (!exact || (await page.getByTestId('pl-strip-1').getAttribute('aria-pressed')) !== 'true') v(`the strip does not mark Basic at its exact total: "${strip}"`);
  await expectText(page, v, page.getByTestId('pl-extent-pro'), /^Assumed/, 'UX-26.2: how much work, as assumed, in Professional\'s finish');
  await tap(page, 'pl-card-flooring');
  if (await page.getByTestId('pl-brand-notice-flooring').count()) v('the brand notice shows with the floors\' items, though none names a brand until a drawer opens (D-BIZ-05)');
  const living = page.getByTestId('pl-line-living:floor:floor-skirting');
  await expectFigures(page, v, living.locator('[data-line-figures]'), '303.03 111.65 33,833', 'the living room floor, by hand');
  await page.getByTestId('pl-open-living:floor:floor-skirting').click();
  await expectText(page, v, 'pl-brand-notice-flooring', NOTICE, 'the brand notice once the floor\'s drawer shows its brands, word for word (D-BIZ-03, D-BIZ-05)');
  // L1: the choices at the line's level first, under its name; each other level one tap away, closed.
  await expectFigures(page, v, page.getByTestId('pl-choices-1').locator('p').first(), '5', 'the choices at the line\'s level first');
  await layout(page, v, `the estimate with the drawer open, 390 px, ${scheme}`);
  if (scheme === 'dark') { await ctx.close(); continue; }
  await expectText(page, v, 'pl-rates', /^A planning estimate: rates as reported on \d\d-\d\d-\d{4} for Pune; \d+ of the \d+ rates checked against their source$/, 'the rates as reported, in one line');

  // The downloads, at the package as answered, reached from the form's last Next.
  await page.getByTestId('to-download').click();
  await expectFigures(page, v, 'pl-doc-status', '2', 'the planning estimate before its facts');
  await page.getByTestId('pl-doc-needs').getByRole('link', { name: 'The property’s address' }).click();
  await page.waitForFunction(() => document.activeElement?.id === 'fld-pl-property', null, { timeout: 3000 }).catch(() => v('the planning estimate\'s "The property’s address" does not land on its box'));
  await leave(page, 'field=Owner’s name', 'Asha Rao');
  await leave(page, '#fld-pl-property', 'Flat 4, Example Towers, Pune');
  await expectText(page, v, 'pl-doc-status', 'All questions answered', 'the planning estimate with its facts');
  const save = saver(page, v);
  const pdf = await save('pl-download-pdf');
  if (pdf.name !== 'Planning estimate - Asha Rao.pdf') v(`the planning estimate PDF is named "${pdf.name}"`);
  const pdfText = (await pdfPages(pdf.bytes).catch((e) => [`(not read: ${e.message})`]));
  const figure = exact.replace('₹', '');
  if (!pdfText[0].includes('Estimate of cost of renovation') || !pdfText[0].split('\n').includes(`Total estimated cost ${figure}`)
    || !pdfText.some((x) => x.includes('Annex 1. Detailed estimate')) || !pdfText.join('\n').includes('934.45'))
    v('the planning estimate PDF does not read back its title, total, annex and the floor tiles');
  // UX-26.4: the paper says each line once, without its level or a brand no one chose.
  if (pdfText.length > 4) v(`the planning estimate PDF of a 2 BHK flat runs to ${pdfText.length} pages, over four (UX-26.4)`);
  const book = await workbook((await save('pl-download-xlsx')).bytes).catch((e) => v(`the planning estimate's Excel copy is not read: ${e.message}`)) ?? [];
  // REP4: Annex 1 by item, the floor tiles of every room in one line (tests/plan-page.test.ts, worked by hand):
  // 934.45 sq ft × ₹111.65 = 1,04,331.34.
  const floor = book[1]?.data.find((r) => typeof r[0] === 'string' && r[0].includes('Double-charge vitrified tiles'))?.filter((c) => c !== null);
  if (book.map((x) => x.sheet).join('|') !== 'Estimate|Detailed estimate|Assumptions' || JSON.stringify(floor?.slice(1, 3)) !== JSON.stringify([934.45, 111.65]) || Math.abs(floor[3] - 104331.34) > 0.01)
    v(`the planning estimate's Excel copy holds ${JSON.stringify(book.map((x) => x.sheet))} and the floor ${JSON.stringify(floor)}`);
  const word = await docxLines((await save('pl-download-docx')).bytes).catch((e) => ({ lines: [], messages: [{ message: e.message }] }));
  if (word.messages.length || !word.lines.includes(`Total estimated cost | ${figure}`) || !word.lines.some((l) => l.includes('| 934.45 |') && l.endsWith('| 111.65 | 1,04,331')))
    v(`the planning estimate's Word copy reads back ${JSON.stringify(word.lines.slice(0, 4))} ${JSON.stringify(word.messages).slice(0, 120)}`);
  // E4a: the bill of quantities, its floor tiles one line whose quantity is the detailed estimate's lines of that tile added up.
  const billPdf = await save('pl-bill-pdf');
  const billText = (await pdfPages(billPdf.bytes).catch((e) => [`(not read: ${e.message})`])).join('\n').replace(/\s+/g, ' ');
  if (billPdf.name !== 'Bill of quantities - Asha Rao.pdf' || !billText.includes('Make offered') || !billText.includes('say whether your rates include GST') || billText.includes('111.65') || billText.includes(figure))
    v(`the bill of quantities PDF, "${billPdf.name}", does not read back its columns and top line, or shows a rate or the total`);
  const billBook = await workbook((await save('pl-bill-xlsx')).bytes).catch((e) => v(`the bill's Excel copy is not read: ${e.message}`)) ?? [];
  // REP4: one line, its rooms said in a few words, its quantity the detailed estimate's; the rate blank (columns No., Item,
  // Where, Quantity, Rate, Amount, Make offered).
  const tiles = billBook[0]?.data.filter((r) => typeof r[1] === 'string' && r[1].startsWith('Double-charge vitrified tiles')) ?? [];
  const added = floor?.[1];
  if (billBook.map((x) => x.sheet).join('|') !== 'Bill of quantities' || tiles.length !== 1 || tiles[0][2] !== 'Every room but the bathrooms and balcony' || tiles[0][3] !== added || tiles[0][4] !== null)
    v(`the bill's Excel copy holds ${JSON.stringify(billBook.map((x) => x.sheet))}, its floor tiles ${JSON.stringify(tiles)} (want one line of ${added}, the rate blank)`);
  const billWord = await docxLines((await save('pl-bill-docx')).bytes).catch((e) => ({ lines: [], messages: [{ message: e.message }] }));
  if (billWord.messages.length || !billWord.lines.some((l) => l.startsWith('No. | Item and specification | Where | Quantity') && l.endsWith('| Rate | Amount | Make offered')))
    v(`the bill's Word copy reads back ${JSON.stringify(billWord.lines.slice(0, 4))} ${JSON.stringify(billWord.messages).slice(0, 120)}`);
  // D-BIZ-03, D-BIZ-05: the brand notice, word for word, in each download that names a brand, and in none that does not.
  // The estimate names no brand until one is chosen (UX-26.4: the brands are the bill's); the bill names the makes it offers.
  const noticed = {
    'the planning estimate PDF': !pdfText.join('\n').replace(/\s+/g, ' ').includes(NOTICE), "the planning estimate's Excel copy": !book.some((x) => x.data.some((r) => r.includes(NOTICE))),
    "the planning estimate's Word copy": !word.lines.includes(NOTICE), 'the bill PDF': billText.includes(SHORT) && !billText.includes(NOTICE),
    "the bill's Excel copy": billBook.some((x) => x.data.some((r) => r.includes(SHORT))) && !billBook.some((x) => x.data.some((r) => r.includes(NOTICE))), "the bill's Word copy": billWord.lines.includes(SHORT) && !billWord.lines.includes(NOTICE),
  };
  for (const [what, ok] of Object.entries(noticed)) if (!ok) v(`${what} does not hold the brand notice of docs/TRADEMARKS.md, rule 4, word for word, only where a brand is named`);
  // E4b: the bill taken into the typed path, a card for each of its lines, every one left out until a rate is typed. The
  // floor tiles' band at Basic in Pune, worked again in python from the library's files: the lowest low end is vinyl
  // sheet's ₹50.35 and the highest high end Kota stone's ₹164.78 a sq ft; ₹210 is (210 − 164.78) ÷ 164.78 = 27%
  // above it, past the 20% allowed. "Door" fits more than one family, so it is not matched until the main door is picked;
  // its band at Basic, laminated, ₹5,830.85–32,323.42 each.
  await page.locator('#typed-path > summary').click();
  if (await page.locator('#fld-kind, #fld-area, [name="fld-kind"]').count()) v('UX-39.4: the quotation asks again what the walk knows');
  await page.getByTestId('from-bill').click();
  const billLines = billBook[0]?.data.filter((r) => typeof r[0] === 'string' && /^\d+\.\d+$/.test(r[0])).length ?? 0;
  const checks = await page.locator('[data-testid^="item-"][data-testid$="-check"]').allTextContents();
  if (!billLines || checks.length !== billLines || checks.some((x) => x !== 'Left out of the quotation: no rate.'))
    v(`the bill taken in shows ${checks.length} lines (want ${billLines}), ${checks.filter((x) => x !== 'Left out of the quotation: no rate.').length} not left out`);
  const tileCard = await page.locator('[id$="-description"]').evaluateAll((els) => els.findIndex((e) => e.value.startsWith('Double-charge vitrified tiles, 600 × 600 mm (')) + 1);
  await leave(page, `#fld-item-${tileCard}-rate`, '210');
  await expectFigures(page, v, `item-${tileCard}-check`, '27% 50.35 164.78', 'the floor tiles\' rate against the band');
  await expectFigures(page, v, page.getByTestId('quote-flagged').locator('li'), '… 600 … 600 …', 'the rate to check, listed');
  await expectText(page, v, 'quote-gst', 'Each rate is taken as the price you pay. Where a quotation adds GST on top, add it to each rate before you type it.', 'the one line on GST');
  await expectFigures(page, v, 'quote-rule', '… 20% …', 'the 20% on the page');
  await leave(page, `#fld-item-${tileCard}-rate`, '150');
  await expectFigures(page, v, `item-${tileCard}-check`, '50.35 164.78', 'the floor tiles\' rate within the band');
  await page.getByTestId('add-item').click();
  const door = billLines + 1;
  await leave(page, `#fld-item-${door}-description`, 'Door');
  await expectText(page, v, `item-${door}-check`, 'Not matched to the library: pick what it is to compare its rate.', 'a line typed by hand that fits more than one family');
  await page.selectOption(`#fld-item-${door}-pick`, 'main-door');
  await page.selectOption(`#fld-item-${door}-unit`, 'nos');
  await leave(page, `#fld-item-${door}-rate`, '30,000');
  await expectFigures(page, v, `item-${door}-check`, '5,830.85 32,323.42', 'the door picked and compared');
  if ((await page.inputValue('#fld-carpet')) !== '1,000' || !(await page.isChecked('#fld-bhk-2'))) v('the six answers changed when the bill was taken in');
  await layout(page, v, 'the quotation against the library, 390 px');

  // An item of one's own makes the section Mixed; the slider moves the whole section again; What changed at the form's foot.
  await page.getByTestId('est-head-finish').click();
  await page.getByTestId('pl-choices-1').locator('label', { hasText: 'Kota stone' }).click();
  await expectFigures(page, v, 'pl-level-flooring', '1', 'an item of one\'s own');
  const slider = page.locator('#fld-slider-flooring');
  await slider.focus();
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
  await expectText(page, v, 'pl-level-flooring', 'Luxury', 'the slider moved three stops');
  await expectText(page, v, page.getByTestId('pl-over-flooring'), /^₹[\d,]+ more than Basic$/, 'the change from the package');
  await expectText(page, v, 'pl-what-changed', /^Flooring to Luxury: ₹[\d,]+ more · /, 'what the slider changed, at the foot of the form');
  await page.getByTestId('pl-strip-3').click();
  await expectText(page, v, 'pl-level-flooring', 'Premium', 'the strip switches the package and every slider with it');
  if ((await page.getByTestId('pl-strip-3').getAttribute('aria-pressed')) !== 'true') v('the strip does not mark the package chosen on it');
  await expectText(page, v, 'pl-what-changed', /^Every section to Premium: ₹[\d,]+ more/, 'what the new package changed');
  // UX4 (review finding 3): a new package is undone beside what it changed, and the level already chosen does nothing.
  await page.getByTestId('pl-strip-3').click();
  if (!(await page.getByTestId('pl-change-undo').isVisible())) v('tapping the level already chosen took away the Undo of the last package');
  await page.getByTestId('pl-change-undo').click();
  await expectText(page, v, 'pl-level-flooring', 'Luxury', 'Undo puts back the package and the slider as they were');
  if ((await page.getByTestId('pl-strip-1').getAttribute('aria-pressed')) !== 'true') v('Undo does not put back the package on the strip');
  await page.getByTestId('pl-strip-3').click();
  // Compare (A8): closed in the finish; each section on and the total at the five levels, the package's level marked.
  if (await page.getByTestId('pl-compare').evaluate((d) => d.open)) v('Compare is open on load');
  await page.getByTestId('pl-compare').locator(':scope > summary').click();
  const compared = await page.locator('[data-testid^="pl-compare-"] td').count(), marked = await page.locator('[data-testid="pl-compare-total"] td[aria-label$="your level"]').count();
  if (compared < 40 || marked !== 1 || !((await page.locator('[data-testid="pl-compare-total"] td').nth(2).getAttribute('aria-label')) ?? '').startsWith('Total, Premium: ₹'))
    v(`Compare shows ${compared} amounts with ${marked} total marked`);
  await layout(page, v, 'Compare open, 390 px');
  // The rooms (A8), Professional's under the plan in the rooms head: a size of one's own in feet, and a bathroom at its own level (A4).
  await page.getByTestId('est-head-rooms').click();
  await page.getByTestId('pl-rooms').waitFor();
  // R1: the bar of shares and four size buttons on each room. A word moves the room's share along its range, the other
  // rooms share what is left, and What changed names the knock-on; the arrow keys move along the buttons.
  await expectFigures(page, v, 'pl-share-living', '… 28% …', 'the living room\'s share of the carpet area');
  await expectFigures(page, v, 'pl-share-walls', '… 5% …', 'the inside walls\' share');
  if (!(await page.isChecked('field=Living and dining, size > Medium'))) v('the living room is not Medium on load');
  await page.locator('label[for="fld-roomword-living-spacious"]').click();
  await expectFigures(page, v, 'pl-what-changed', '… 3.2% …', 'what the word changed, and its knock-on');
  await expectFigures(page, v, 'pl-room-size-living', '… 302 …', 'the living room made Spacious');
  await expectFigures(page, v, 'pl-share-living', '… 30% …', 'the bar after the word');
  await page.focus('field=Kitchen, size > Medium');
  await page.keyboard.press('ArrowRight');
  await expectText(page, v, 'pl-what-changed', /^Kitchen to Above medium: the other rooms [\d.]+% smaller, /, 'a word moved by the arrow keys');
  if (!(await page.isChecked('field=Kitchen, size > Above medium'))) v('the arrow key did not check Above medium');
  // A size typed and a level of its own sit behind one line under each room's buttons, closed until one is set.
  if (await page.getByTestId('pl-room-more-living').evaluate((d) => d.open)) v('a room\'s own size and level are open with nothing set');
  await page.getByTestId('pl-room-more-living').locator('summary').click();
  await leave(page, 'field=Living and dining, Length, ft', '16');
  await expectText(page, v, 'pl-room-bad-living', 'One side is missing. Type both sides. Until then the planned size is used.', 'one side of a room typed');
  await leave(page, 'field=Living and dining, Breadth, ft', '20');
  await expectFigures(page, v, 'pl-room-size-living', '20 16 320', 'the living room at its own size');
  await expectFigures(page, v, 'pl-what-changed', '… 16 … 20 …', 'what the size changed');
  if (await page.locator('[name="fld-roomword-living"]:checked').count()) v('a size typed leaves a size word checked');
  await expectText(page, v, 'pl-rooms-note', /^With your sizes the rooms and the passage come to [\d,]+ sq ft/, 'the rooms against the carpet area');
  await page.getByTestId('pl-room-more-bath-1').locator('summary').click();
  await page.selectOption('field=Bathroom 1 (attached), Level', '4');
  await expectFigures(page, v, 'pl-level-bathrooms', '1', 'a bathroom at its own level');
  await expectFigures(page, v, 'pl-what-changed', '… 1 …', 'what the room\'s level changed');
  await layout(page, v, 'the rooms open, 390 px');
  // A word on a room of one's own size puts the size aside: the planned size at that word, the others sharing what is left.
  await page.locator('label[for="fld-roomword-living-medium"]').click();
  await expectFigures(page, v, 'pl-what-changed', '… 3.3% …', 'a word in place of a typed size');
  await expectText(page, v, 'pl-room-size-living', /, 2\d\d sq ft$/, 'the living room planned again');
  // R2: rooms by buttons. A bathroom attached to the second bedroom, one added and taken out again (the other rooms
  // sharing what is left), the balcony taken out and put back, a bedroom added and taken out: back to the plan's 2 BHK.
  await page.locator('label[for="fld-attached-bedroom-2"]').click();
  await expectFigures(page, v, 'pl-what-changed', '… 2 … 2 …', 'a bathroom attached to a bedroom');
  await expectFigures(page, v, page.getByTestId('pl-room-bath-2').locator('h3'), '2 2', 'the bathroom named for its bedroom');
  await page.getByTestId('pl-room-add-bath').click();
  await expectText(page, v, 'pl-what-changed', /^A bathroom added: the other rooms [\d.]+% smaller, ₹[\d,]+ (more|less)/, 'a bathroom added, the others sharing what is left');
  await page.getByTestId('pl-room-out-bath-3').click();
  await expectFigures(page, v, 'pl-what-changed', '… 3 …', 'a bathroom taken out');
  await page.locator('label[for="fld-attached-bedroom-2"]').click();
  await expectFigures(page, v, 'pl-what-changed', '… 2 …', 'the bathroom made common again');
  await page.getByTestId('pl-room-out-balcony').click();
  await expectText(page, v, 'pl-what-changed', /^The balcony taken out: ₹[\d,]+ less/, 'the balcony taken out');
  await page.getByTestId('pl-room-add-balcony').click();
  await expectText(page, v, 'pl-what-changed', /^The balcony put back: ₹[\d,]+ more/, 'the balcony put back');
  await page.getByTestId('pl-room-add-bedroom').click();
  await expectFigures(page, v, 'pl-what-changed', '… 3 …', 'a bedroom added');
  if (!(await page.isChecked('#fld-bhk-3'))) v('the bedrooms answer does not follow the rooms');
  await page.getByTestId('pl-room-out-bedroom-3').click();
  await expectFigures(page, v, 'pl-what-changed', '… 3 … 2 …', 'a bedroom taken out');
  await layout(page, v, 'the rooms by buttons, 390 px');
  // One part on its own (D-UX-276): a chip under the four kinds, the same question; the kitchen's one room, its cost a sq
  // ft of its own floor; painting alone; still six questions. The work is changed on its head, as a reader would.
  await page.getByTestId('est-head-work').click();
  await page.check('#fld-work-kitchen');
  await ceiling(page, v, 7, 'the estimate with one part chosen', '#six-questions', EST_PRO);
  if (await page.isChecked('#fld-work-renovate')) v('with a part chosen, Repair or renovate stays chosen');
  await expectText(page, v, 'est-verdict', /a sq ft of the kitchen’s floor/, 'the kitchen\'s cost a sq ft');
  if (await page.locator('[data-testid="pl-rooms"] li[data-testid^="pl-room-"]').count() !== 1) v('the kitchen alone does not show its one room');
  await layout(page, v, 'the kitchen alone, 390 px');
  await page.check('#fld-work-paint');
  await expectText(page, v, 'est-verdict', /repainting/i, 'painting alone');
  // Interiors: eleven sections on, with Appliances, Smart home, Furniture and Soft furnishings, the movable items apart (D-UX-19).
  await page.check('#fld-work-interiors');
  const onI = await page.locator('[data-testid^="pl-card-"] input[role="switch"]:checked').count();
  const movable = await Promise.all(['appliances', 'smart', 'furniture', 'furnishings'].map((x) => page.isChecked(`#fld-on-${x}`)));
  if (onI !== 11 || movable.includes(false)) v(`interiors show ${onI} sections on, Appliances, Smart home, Furniture and Soft furnishings ${movable.join('/')}`);
  await expectText(page, v, 'pl-split', /^Fixed works ₹[\d,]+ · Movable items ₹[\d,]+ · Equipment ₹[\d,]+$/, 'the movable items apart');
  await layout(page, v, 'the estimate as interiors, 390 px');
  // A new house (A3, D-UX-23): the home head asks the floors and the area is the built-up area, still six questions; the
  // structure the same at every level; the PDF titled for construction, with its stages.
  await page.check('#fld-work-build');
  await estPast(page, '#fld-floors-2');
  await ceiling(page, v, 7, 'the estimate for a new house', '#six-questions', EST_PRO);
  if ((await page.locator('#fld-floors-2').count()) !== 1 || (await page.locator('#fld-home-flat').count())) v('a new house does not ask its floors in place of flat or house');
  await page.check('#fld-floors-2');
  await leave(page, '#fld-carpet', '2,000');
  await page.check('#fld-bhk-3');
  await page.getByTestId('reading-total').waitFor();
  await expectText(page, v, 'est-verdict', /a sq ft of built-up area/, 'a new house\'s cost a sq ft of the built-up area');
  // UX-26.2: a new house's four tiers, from the shell to fitted, the third its own list.
  const tiersB = await page.getByTestId('est-extent').getByRole('group', { name: /each extent of work/ }).getByRole('button').allTextContents();
  if (tiersB.length !== 4) v(`UX-26.2: a new house shows ${tiersB.length} tiers of work, want 4`);
  // UX-27: the parts of the work alone, closed under the tiers; one taken is marked in its fold, and the usual tier takes it back.
  const alone = page.getByTestId('est-extent-just');
  if (await alone.evaluate((d) => d.open)) v('UX-27: the parts of the work alone are open on load');
  await alone.locator(':scope > summary').click();
  const parts = await alone.getByRole('button').count();
  if (parts !== 2) v(`UX-27: a new house offers ${parts} parts of the work alone, want 2`);
  await page.getByTestId('pl-extent-fittings').click();
  if ((await page.getByTestId('pl-extent-fittings').getAttribute('aria-pressed')) !== 'true' || !(await alone.evaluate((d) => d.open))) v('UX-27: the furnishing and fittings, taken, is not marked in its open fold');
  await page.getByTestId('pl-extent-finished').click();
  const pdfB = await pdfPages((await save('pl-download-pdf')).bytes).catch((e) => [`(not read: ${e.message})`]);
  if (!pdfB[0].includes('Estimate of cost of construction') || !pdfB[0].includes('Built-up area 2,000 sq ft')) v(`a new house's PDF reads "${pdfB[0].slice(0, 160)}"`);
  if (!pdfB.join(' ').includes('Stages of construction')) v('a new house\'s PDF has no stages');
  if (pdfB.length > 6) v(`a new house's PDF runs to ${pdfB.length} pages, over six (UX-26.4)`);
  // E5: the stages for a construction loan, closed in the finish, adding up to the total; the plot and the sewer on the
  // home head, each read in What changed.
  await page.getByTestId('est-head-finish').click();
  if (!((await page.getByTestId('pl-card-structure').textContent()) ?? '').includes('The same at every level')) v('the structure is not the same at every level');
  if (await page.getByTestId('pl-stages').evaluate((d) => d.open)) v('the stages are open on load');
  await page.getByTestId('pl-stages').locator(':scope > summary').click();
  // A stage's name, amount, share and share by its end, as drawn beside its bar (O2).
  const cells = async (id) => (await page.getByTestId(id).locator('[data-cell]').allTextContents()).map((t) => t.replace(/\s+/g, ' ').trim());
  const slab2 = await cells('pl-stage-slab-2'), last = await cells('pl-stage-outside');
  if (!slab2[0].startsWith('First floor roof slab') || !/^[\d,]+$/.test(slab2[1]) || !/^\d+\.\d%$/.test(slab2[2]) || !/^\d+\.\d%$/.test(slab2[3])) v(`the second slab's stage reads ${slab2.join(' | ')}`);
  if (!last[0].startsWith('Outside works and water') || last[3] !== '100.0%') v(`the last stage reads ${last.join(' | ')} (want the outside works and water, 100.0% by then)`);
  await page.getByTestId('est-head-home').click();
  await leave(page, '#fld-plot-l', '40');
  await leave(page, '#fld-plot-b', '30');
  await expectFigures(page, v, 'pl-what-changed', '… 40 … 30 …', 'what the plot changed');
  await page.check('#fld-sewer');
  // The septic tank's 84,680 out (tests/architect.test.ts); Pune's own sewer charge is still to be found, so it is said.
  await expectFigures(page, v, 'pl-what-changed', '… 84,680 …', 'what the sewer changed');
  await page.getByTestId('est-head-rooms').click();
  await expectFigures(page, v, 'est-drawn-plot-facts', '40 30 1,200 …', 'the plot of your own, over its drawing');
  if (!(await page.getByTestId('est-drawn-plot-sketch').getAttribute('aria-label'))?.includes('40 ft by 30 ft, your size')) v('the plot of your own is not drawn at its sides');
  await layout(page, v, 'the estimate as a new house, 390 px');
  // E5b: a floor added on the house: the home head asks the floors being added, still six questions; the PDF titled for an
  // extension, its stages from the old terrace taken up to the overhead tank; no plot and no sewer to change.
  await page.getByTestId('est-head-work').click();
  await page.check('#fld-work-extend');
  await estPast(page, '#fld-floors-1');
  await ceiling(page, v, 7, 'the estimate for an extension', '#six-questions', EST_PRO);
  if ((await page.locator('#fld-floors-1').count()) !== 1 || (await page.locator('#fld-floors-3').count())) v('an extension does not offer one floor and no third');
  await page.check('#fld-floors-1');
  await leave(page, '#fld-carpet', '1,000');
  await page.check('#fld-bhk-2');
  await page.getByTestId('reading-total').waitFor();
  const pdfX = await pdfPages((await save('pl-download-pdf')).bytes).catch((e) => [`(not read: ${e.message})`]);
  if (!pdfX[0].includes('Estimate of cost of an extension') || !pdfX.join(' ').includes('Stages of construction')) v(`an extension's PDF reads "${pdfX[0].slice(0, 160)}"`);
  if (await page.locator('#fld-sewer').count() || await page.locator('#fld-plot-l').count()) v('an extension offers the sewer or the plot');
  await page.getByTestId('est-head-finish').click();
  if (!(await page.getByTestId('pl-stages').evaluate((d) => d.open))) await page.getByTestId('pl-stages').locator(':scope > summary').click();
  const stagesX = await page.locator('[data-testid^="pl-stage-"]').count(), firstX = await cells('pl-stage-terrace'), lastX = await cells('pl-stage-water');
  if (stagesX !== 5 || !firstX[0]?.startsWith('Old terrace taken up') || !lastX[0]?.startsWith('Overhead tank') || lastX[3] !== '100.0%') v(`an extension shows ${stagesX} stages (want 5), the first ${firstX.join(' | ')}, the last ${lastX.join(' | ')}`);
  await layout(page, v, 'the estimate as an extension, 390 px');
  await ctx.close();
}
});

// V1 (D-UX-32), T1 (D-UX-34): with the answer only the flags that can change the decision show; a line's and a section's
// Why? says whether its sources are as reported or verified.
check('estimate-4', '/estimate/', async () => {
  const cases = [
    ['a 2 BHK flat\'s interiors', { work: 'interiors', home: 'flat', area: '1,000', bhk: '2', level: '2' },
      1, { cards: ['wardrobes', 'walls'], line: 'pl-why-bedroom-1:wardrobe:wardrobe', section: ['pl-why-section-walls', 'Save here'] }],
    ['a new G+1 house at Luxury', { work: 'build', floors: '2', area: '2,000', bhk: '3', level: '4' },
      0, { cards: ['structure'], line: 'pl-why-flat:steel:struct:steel', own: true, section: ['pl-why-section-structure', 'Spend here'] }],
  ];
  for (const [label, answers, flags, why] of cases) {
    const { ctx, page, v } = await open('/estimate/', { scheme: 'light' });
    await page.getByTestId('mode-pro').click();
    await estAnswer(page, answers);
    await expectText(page, v, 'reading-total', /^₹[\d,]+\.\d+ (lakh|crore)$/, label);
    const shown = await page.locator('[data-testid="pl-flags"] li').count();
    if (shown !== flags) v(`${label}: ${shown} flags with the answer (want ${flags})`);
    for (const c of why.cards) await tap(page, `pl-card-${c}`);
    const reported = `Sources: .+${why.own ? '; and our own rule' : ''}\\. (Needs review: as reported, not yet confirmed at its page|Verified at (its page|their pages))\\.$`;
    for (const id of [why.line, why.section[0]]) {
      await tap(page, id).catch(() => {});
      await expectText(page, v, id, new RegExp(reported), `${label}: T1's Why?`);
    }
    await layout(page, v, `${label}: T1's Why? open, 390 px`);
    await ctx.close();
  }
});

// The construction estimate typed from a quotation (P2), the second path, by hand: excavation 45 cum × 350 = 15,750 and
// RCC 28 cum × 9,500 = 2,66,000; works 2,81,750; GST at 18% 50,715; no contingency; total 3,32,465; per sq ft 3,32,465 ÷
// 1,200 = 277.05. The house is the walk's: new, two floors, 1,200 sq ft built-up (UX-39.4).
check('estimate-5', '/estimate/', async () => {
  const { ctx, page, v } = await open('/estimate/', { scheme: 'light' });
  // UX-39.4: the work and the built-up area come from the walk, never asked again.
  await estAnswer(page, { work: 'build', floors: '2', area: '1,200', bhk: '3', level: '1' });
  await page.locator('#typed-path > summary').click();
  await expectFigures(page, v, 'quote-from-walk', '1,200', 'the quotation reads back the walk\'s area');
  await page.selectOption('#fld-item-1-head', 'earthwork');
  await expectValue(page, v, '#fld-item-1-unit', 'cum', "the head's usual unit");
  await leave(page, '#fld-item-1-description', 'Excavation for foundations');
  await leave(page, '#fld-item-1-quantity', '45');
  await leave(page, '#fld-item-1-rate', '350');
  await page.getByTestId('add-item').click();
  await page.selectOption('#fld-item-2-head', 'rcc');
  await leave(page, '#fld-item-2-description', 'RCC M20 in footings, columns, beams and slabs');
  await leave(page, '#fld-item-2-quantity', '28');
  await leave(page, '#fld-item-2-rate', '9,500');
  await leave(page, 'field=Where the rates come from', 'Contractor’s quotation of 25-09-2026');
  await page.check('field=Add GST to the rates');
  await leave(page, 'field=GST rate (%)', '18');
  await expectFigures(page, v, 'est-status', '1', 'the estimate before contingency');
  await page.check('field=None');
  await expectText(page, v, 'est-status', 'All questions answered', 'the estimate');
  for (const [id, want] of [['est-works', '2,81,750'], ['est-gst', '50,715'], ['est-total', '3,32,465'], ['est-per-sqft', '₹277'], ['item-2-amount', '₹2,66,000']])
    await expectText(page, v, id, want, 'the estimate');
  await layout(page, v, 'the estimate filled, 390 px');
  await expectFigures(page, v, 'est-doc-status', '2', 'the estimate before its facts');
  await page.getByTestId('est-doc-needs').getByRole('link', { name: "The borrower's name" }).click();
  await page.waitForFunction(() => document.activeElement?.id === 'fld-est-borrower', null, { timeout: 3000 }).catch(() => v('the estimate\'s "The borrower\'s name" does not land on its box'));
  await leave(page, 'field=Borrower’s name', 'Asha Traders');
  await leave(page, '#fld-est-property', 'Plot 12, Example Nagar, Pune');
  await expectText(page, v, 'est-doc-status', 'All questions answered', 'the estimate with its facts');
  const save = saver(page, v);
  const pdf = await save('est-download-pdf');
  if (pdf.name !== 'Estimate - Asha Traders.pdf') v(`the estimate PDF is named "${pdf.name}"`);
  const pages = await pdfPages(pdf.bytes).catch((e) => [`(not read: ${e.message})`]);
  if (!pages[0].split('\n').includes('Total estimated cost 3,32,465') || !pages[1]?.includes('Annex 1. Detailed estimate')) v('the estimate PDF does not read back its total and its annex');
  const book = await workbook((await save('est-download-xlsx')).bytes).catch((e) => v(`the estimate's Excel copy is not read: ${e.message}`)) ?? [];
  const total = book[0]?.data.find((r) => r[0] === 'Total estimated cost')?.filter((c) => c !== null);
  if (book.map((x) => x.sheet).join('|') !== 'Estimate|Detailed estimate' || JSON.stringify(total) !== JSON.stringify(['Total estimated cost', 332465]))
    v(`the estimate's Excel copy holds ${JSON.stringify(book.map((x) => x.sheet))} and a total of ${JSON.stringify(total)}`);
  const { lines, messages } = await docxLines((await save('est-download-docx')).bytes).catch((e) => ({ lines: [], messages: [{ message: e.message }] }));
  if (messages.length || !lines.includes('Total estimated cost | 3,32,465') || !lines.includes('2.1 RCC M20 in footings, columns, beams and slabs | 28 | cum | 9,500 | 2,66,000'))
    v(`the estimate's Word copy reads back ${JSON.stringify(lines.slice(0, 6))} ${JSON.stringify(messages).slice(0, 120)}`);
  await layout(page, v, 'the estimate download, 390 px');
  await ctx.close();
});

// The project report (P3), fictional case R worked by hand in tests/report.test.ts: a firm; building 10 L, plant 20 L,
// furniture 2 L, preliminary 1 L; a term loan of 25 L at 10% from April 2026, 60 monthly instalments of equal principal;
// sales 1.2 Cr growing 10%, variable costs 65%, fixed costs 18 L growing 5%; a cash credit of 5 L at 11%. The project
// costs 37,86,301; in 2026-27 the profit after tax is 11,54,407 and the balance sheet totals 55,81,804 on both sides.
// Its sales are typed in expert mode (R3, D-UX-49); the default path asks one line per product instead (D-UX-109).
// The default path's fields, a choice counted once (the mode sits under More options; expert mode asks every figure).
// Raised by Rahul (UX-8.3, 04-12-2026): what the report is for and what kind of business, two choices that decide the rest.
// Lowered by MODE3 (ledger UX-24.3) from 24 to 21: Simple is the form's own short view. The 21: the business's name,
// activity and address, who borrows, what the report is for, what kind of business; building, machinery; the scheme, the
// loan, its rate, the repayment period, what backs the loan, the working-capital limit's way; a product's name, unit,
// units and price; when the sales start, the variable costs, the fixed costs a month. A proprietor's drawings make 22.
const REP_DEFAULT = 21;
// Check and confirm (OR8, D-UX-208): the report's tables and downloads wait for it; a change since asks again, so a flow
// confirms before it reads them (already confirmed, it goes on).
// The rupees short are said once each, under their cause (D-UX-237, CHECK1).
const shortOnce = async (page, v, why) => {
  const ids = await page.locator('[data-testid^="rep-short-"]').evaluateAll((es) => es.map((e) => e.dataset.testid));
  if (!ids.length || new Set(ids).size !== ids.length) v(`the rupees short are not said once each under their cause: ${ids.join(', ') || 'none'} (${why})`);
};
// The mixes of smaller changes: asked by their button, or worked at once when no single way passes (CHECK1).
const mixes = async (page) => {
  await page.locator('[data-testid="rep-fix"], [data-testid="rep-fix-wait"], [data-testid="rep-fix-plans"]').first().waitFor({ state: 'attached' });
  if (await page.getByTestId('rep-fix').count()) await page.getByTestId('rep-fix').click();
};
// CHECK2: "These are right" sits by the downloads alone; once tapped, the downloads stand in its place.
const confirmReport = async (page, v, why) => {
  const yes = page.getByTestId('rep-confirm');
  if (await yes.count()) await yes.click();
  else if (!(await page.getByTestId('rep-download-pdf').count())) return v(`the report has no check to confirm (${why})`);
  await page.getByTestId('rep-download-pdf').waitFor({ state: 'attached', timeout: 5000 }).catch(() => v(`the report's downloads did not come once confirmed (${why})`));
};
// A fold of Fine-tune it yourself (CHECK2: the benchmarks, if things go worse, cases of your own), opened to use what is in it.
const openTune = (page, id) => page.getByTestId(id).evaluate((d) => { d.open = true; });
// The project report's worked example (EXAMPLE1): Meera Foods, the page's own tested case (tests/report-example.test.ts,
// tests/load-example.test.ts), opens on the check with its full paper; a figure changed on the cost step is never kept, the
// paper made is marked on every page, and Clear puts the page and the draft back byte for byte from a draft; from empty it
// leaves the reader on the form at its first head, blank, the device untouched (MODE3, ledger UX-24.1: the report has no
// first screen to go back to, which was UX-8.4's "it should take you back to the first screen").
check('report-1', '/project-report/', async () => {
  const { ctx, page, v } = await open('/project-report/', { scheme: 'light', at: NOV });
  const state = () => page.evaluate(() => ({
    device: JSON.stringify(Object.entries(localStorage).sort()), tab: JSON.stringify(Object.entries(sessionStorage).sort()),
    text: document.querySelector('main')?.innerText ?? '',
    fields: JSON.stringify([...document.querySelectorAll('main input, main select, main textarea')].map((e) => [e.id, e.type === 'radio' || e.type === 'checkbox' ? e.checked : e.value])),
  }));
  const focused = () => page.evaluate(() => { const a = document.activeElement; return a?.getAttribute('data-testid') ?? a?.closest('[data-testid]')?.getAttribute('data-testid') ?? a?.tagName; });
  const settle = () => page.waitForTimeout(1500);
  const round = async (from) => {
    const step = `the project report's worked example, loaded from ${from}`;
    await page.getByTestId('example-load').waitFor();
    if ((await page.getByTestId('example-link').innerText()).split('\n').filter(Boolean).length !== 2) v(`${step}: the link is not one line and the case's line`);
    await settle();
    const before = await state();
    // UX-8.5: the link opens the cases in groups, each a card; the first is the tool's long-standing case.
    await page.getByTestId('example-load').click();
    await page.getByTestId('example-list').waitFor();
    if (await page.locator('[data-testid="example-list"] h3').count() < 2) v(`${step}: the cases are not in groups`);
    if (await page.getByTestId('example-band').count()) v(`${step}: the band showed before a case was picked`);
    await page.getByTestId('example-pick-meera').click();
    await page.getByTestId('example-band').waitFor();
    await settle();
    if (await focused() !== 'example-band') v(`${step}: focus is on ${await focused()}, not the band`);
    if (!/^Worked example: Meera Foods \(fictional\)\s+Load another\s+Clear and start my own$/.test((await page.getByTestId('example-band').innerText()).trim())) v(`${step}: the band reads "${await page.getByTestId('example-band').innerText()}"`);
    if (await page.locator('[data-builder]').getAttribute('data-at') !== 'check') v(`${step}: it does not open on the check`);
    if (await page.getByTestId('example-hint').count() < 15) v(`${step}: the filled figures carry no line on where each comes from`);
    if ((await state()).device !== before.device) v(`${step}: loading wrote to the device`);
    // A figure changed on its step moves the report, and is never kept.
    await repTo(page, 'cost');
    if (await page.locator('[data-testid="example-hint"]:visible').count() < 2) v(`${step}: the cost step's figures carry no line`);
    await leave(page, '#fld-cost-machinery', '30 L');
    if ((await state()).device !== before.device) v(`${step}: a figure changed in the example was kept on the device`);
    if (!(await page.getByTestId('example-band').isVisible())) v(`${step}: the band went on a change`);
    // The paper made while it is loaded is marked on every page, and named so; no payment is asked for it.
    await repTo(page, 'check');
    await confirmReport(page, v, step);
    const save = saver(page, v);
    const pdf = await save('rep-download-pdf');
    if (!pdf.name.startsWith('Worked example - ')) v(`${step}: the PDF is named "${pdf.name}"`);
    const pages = await pdfPages(pdf.bytes).catch((e) => [`(not read: ${e.message})`]);
    for (const [i, t] of pages.entries()) if (!t.includes('Worked example: fictional')) v(`${step}: PDF page ${i + 1} is not marked a worked example`);
    if ((await state()).device !== before.device) v(`${step}: the check or the download wrote to the device`);
    await page.getByTestId('example-another').click();
    await page.locator('#example-others [data-testid^="example-pick-"]').first().click();
    await settle();
    if (/^Worked example: (Asha Traders|Meera Foods) \(/.test((await page.getByTestId('example-band').innerText()).trim())) v(`${step}: Load another left the first case on screen`);
    if (await page.getByTestId('example-list').count()) v(`${step}: the list stayed open after a case was picked`);
    await page.getByTestId('example-clear').click();
    await page.getByTestId('example-load').waitFor();
    await settle();
    if (await focused() !== 'example-load') v(`${step}: focus is on ${await focused()} after Clear, not the link`);
    const after = await state();
    const home = from === 'empty';
    if (home && ((await page.locator('[data-builder]').getAttribute('data-at')) !== 'project' || !(await page.locator('[data-step="project"] input').first().isVisible()) || await page.inputValue('#fld-rep-name') !== ''))
      v(`${step}: Clear did not leave the reader on the form at the first step, the project, blank (ledger UX-24.1, which takes UX-8.4's place: there is no first screen)`);
    for (const [k, what] of [['device', 'the device\'s draft'], ['tab', 'the tab'], ['text', 'the page'], ['fields', 'the fields']]) if (after[k] !== before[k]) v(`${step}: Clear left ${what} changed`);
  };
  await round('empty');
  // Then in Professional, by the pill (ledger UX-24.5): the draft, the example and Clear hold the same with its boxes shown.
  await repPro(page);
  // A draft of the user's own (the business's name typed, then on to the cost), kept on the device and put back on reload.
  await page.getByTestId('rep-head-words').click();   // POL7: the cover's facts are asked with the write-up
  await leave(page, '#fld-rep-name', 'My Unit');
  await repTo(page, 'cost');
  await page.waitForTimeout(800);
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'), null, { timeout: 10000 }).catch(() => {});
  if (!(await page.evaluate(() => Object.keys(localStorage).some((k) => k.includes('report'))))) v('EXAMPLE1: the report\'s draft is not kept');
  await carryOn(page); // MODE2: the kept draft waits on its card
  // UX-40: with the draft open its Clear all takes the worked example's place in the mode row, so the row stays one line on a phone.
  if (await page.getByTestId('example-load').count()) v('UX-40: the worked example is offered beside a draft that is open');
  if (!(await page.getByTestId('rep-clear').count())) v('UX-40: the open draft has no Clear all in the mode row');
  await ctx.close();
});

check('report-2', '/project-report/', async () => {
  const { ctx, page, v } = await open('/project-report/?paper=open', { scheme: 'light' });
  // MODE3 (ledger UX-24.1, Rahul 07-12-2026: "one mode the professional mode with all the fields divided in to five or so
  // heads"; it takes the place of UX-2.1's first screen and UX1c-report's one question a screen): the report opens on the
  // form itself, in Simple, on its first head, under the page's own head; no card to pick a way and no walk of questions.
  if (await page.locator('[data-testid^="rep-door"], [data-testid="ask"]').count()) v('UX-24.1: the report still opens on a first screen or a one-question walk');
  if (!(await page.locator('[data-builder] [data-step="project"] input:visible').count())) v('UX-24.1: the report does not open on its form, the first step\'s choices on the screen');
  if ((await page.locator('[data-builder]').getAttribute('data-at')) !== 'project') v('UX-24.1: the report does not open on its first step, the project');
  if (!(await page.locator('[data-tool-head]').isVisible().catch(() => false)) || !/project report/i.test(await page.locator('h1').first().textContent())) v('UX-24.1: the page head, with its name, does not show over the form');
  // UX-24.2 ("journey breadcrumbs indicator above like we had, just better"): the six heads on a rail above the form, in
  // their order, each a button, the one in hand marked.
  {
    const heads = await page.locator('nav[data-steps] button[data-testid^="rep-head-"]').evaluateAll((es) => es.map((e) => `${e.dataset.testid.slice(9)}${e.getAttribute('aria-current') === 'step' ? '*' : ''}`).join());
    if (heads !== 'project*,kind,who,scheme,cost,loan,security,wc,sales,costs,words,check') v(`FLOW3: the rail of steps reads ${heads || 'nothing'}, want the twelve of the STEP1 demo with the project in hand`);
    if (await page.evaluate(() => { const r = document.querySelector('nav[data-steps]'), f = document.querySelector('[data-step]:not([hidden])'); return !r || !f || !(r.compareDocumentPosition(f) & Node.DOCUMENT_POSITION_FOLLOWING); })) v('UX-24.2: the rail does not stand above the form');
  }
  // SIM0 (ledger PR-6, point 4): the pinned score stands on the answer bar's measured height, from the first paint now
  // that the bar is there from the first paint (read once too early, the height stayed unset and the score sat under the bar).
  {
    const h = await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => {
      const b = document.querySelector('[data-builder-bar]');
      done(b ? [getComputedStyle(document.documentElement).getPropertyValue('--builder-bar-h').trim(), `${b.offsetHeight}px`] : null);
    })));
    if (!h || h[0] !== h[1]) v(`SIM0: as the report opens the pinned score does not stand on the answer bar's height: ${JSON.stringify(h)}`);
  }
  if ((await page.getByTestId('mode-simple').getAttribute('aria-pressed')) !== 'true') v('the project report opens in Professional');
  // UX-24.3: Simple is the same form showing only the boxes that cannot be assumed; none of Professional's is on the page.
  if (await page.locator('[data-pro]').count()) v('UX-24.3: Simple shows a box Professional adds');
  await ceiling(page, v, REP_DEFAULT, 'the project report');
  // DRAW (D-POL-52): Rahul raised the count by one for a proprietor, who is asked what they take a month to live on.
  await page.check('field=Proprietor');
  if (!(await page.locator('#fld-drawings').count())) v('DRAW: a proprietor is not asked their drawings');
  await ceiling(page, v, REP_DEFAULT + 1, 'the project report for a proprietor');
  if (await page.locator('#more-options [name="fld-mode"]').count()) v('UX-2.1: the choice of how much to ask is still under More options');
  if (!(await page.locator('.builder-ask > :first-child [data-mode-switch]').count())) v('UX-2.1, UX-24.5: the switch to Professional is not at the top of the form');
  await page.check('field=Partnership firm or LLP');
  await repPro(page);
  // Case R, a box a fact (MODE3): what backs the loan and the limit's way are asked both ways; 60 monthly instalments
  // are 5 years after the holiday, sales from the month the loan is drawn (April 2026, no months between), and fixed
  // costs of 18 lakh a year 1.5 lakh a month. The repayment period is typed last: until then one answer is waited on.
  await page.check('field=Sales I type, with their growth');
  for (const id of ['field=Neither', 'field=I will type my own', 'field=Equal principal every month']) await page.check(id);
  for (const [id, value] of [['field=Building and civil works', '10 L'], ['field=Plant and machinery', '20 L'], ['field=Furniture and fixtures', '2 L'], ['field=Preliminary and pre-operative expenses', '1 L'],
    ['field=Term loan you will ask for', '25 L'], ['field=Interest rate (% a year)', '10'], ['field=Month the loan is first drawn', '2026-04'], ['#fld-tl-moratorium', '0'], ['field=When will you start selling?', '2026-04'],
    ['field=Sales in a full first year', '1.2 Cr'], ['field=Sales: growth a year (%)', '10'], ['field=Materials and other variable costs (% of sales)', '65'], ['field=Fixed costs a month', '1.5 L'], ['field=Fixed costs: growth a year (%)', '5'], ['field=Working-capital limit you will ask for', '5 L'], ['field=Its interest rate (% a year)', '11']])
    await leave(page, id, value);
  await expectFigures(page, v, 'rep-status', '1', 'the report before the repayment period');
  await leave(page, 'field=Repayment period after the holiday (years)', '5');
  await expectFigures(page, v, 'rep-status', '3', 'the report, before its facts (UXR3, S4)');
  // The first page's questions stand among the others (the owner, 26-10-2026: three left that could not be seen): the
  // status names them, and "answer it" lands on the first, before the check as after it.
  await expectText(page, v, 'rep-doc-left', 'The business’s nameWhat the business doesThe business’s address', 'the questions left, named');
  await expectText(page, v, 'rep-status-go', 'answer it', 'the status link before the check');
  await page.getByTestId('rep-status-go').click();
  if (await page.evaluate(() => document.activeElement?.id) !== 'fld-rep-name') v('"answer it" does not land on the business\'s name (the owner, 26-10-2026)');
  // KIT1 (UX-20.7): from the check, "answer it" opens the words step in the one sheet over it; Done closes it, the check stays.
  if (!(await page.locator('[data-testid="step-pop"] [data-pop="words"] #fld-rep-name').count())) v('KIT1: "answer it" on the check does not open the words step in the sheet over it');
  await page.getByTestId('step-pop-done').click();
  if (await page.getByTestId('step-pop').count()) v('KIT1: Done does not close the step\'s sheet');
  if ((await page.locator('[data-builder]').getAttribute('data-at')) !== 'check') v('KIT1: closing the step\'s sheet leaves the check');
  // Before the check (OR8, the owner's O13): what was collected and the benchmarks, the owner's line; no table, no download.
  if (await page.getByTestId('rep-pl').count() || await page.getByTestId('rep-download-pdf').count()) v('the report shows its tables or downloads before its check (OR8)');
  await expectText(page, v, 'rep-doc-wait', 'The PDF, an Excel copy and a Word copy come here once you confirm your figures.', 'the download before the check');
  // CHECK2 (UX-42.2): the figures are read back by the data review beside the step, never a second summary on the page;
  // the page opens on the verdict, then the At a glance page itself, which lists what the cover still needs.
  await expectFigures(page, v, page.locator('[data-steps]'), '… 37,86,301 …', 'the check: the cost of the project, in the data review');
  await expectFigures(page, v, page.locator('[data-steps]'), '… 1,20,00,000 … 10% …', 'the check: the sales as typed, in the data review');
  if (await page.getByTestId('rep-confirm-cost').count()) v('CHECK2: the check repeats the data review in a summary of its own');
  await expectText(page, v, 'rep-glance', /^Project report.*1\. The project at a glance.*business.s name.*Cost of the project ?₹37,86,301/, 'CHECK2: the At a glance page itself, after the verdict');
  // CHECK2 review: a figure on the glance tiles never spills past its tile and hides a digit, on a phone or a desktop.
  const was = page.viewportSize();
  for (const width of [360, 1440]) {
  await page.setViewportSize({ width, height: was.height }); await page.waitForTimeout(150);
  for (const f of await page.getByTestId('rep-glance').locator('.sheet-figures > div').evaluateAll((ds) => ds.map((d) => {
    const t = d.getBoundingClientRect(), s = d.querySelector('.sheet-figure'), g = document.createRange();
    g.selectNodeContents(s); return { text: s.textContent, out: g.getBoundingClientRect().right - t.right };
  }))) if (f.out > 1) v(`CHECK2: the glance figure ${f.text} spills ${Math.round(f.out)} px past its tile at ${width} px`);
  }
  await page.setViewportSize(was);
  await expectFigures(page, v, 'rep-bm-dscrAverage', '1.50', 'the check: the benchmarks, in the ratio table (D-UX-372)');
  await confirmReport(page, v, 'case R');
  await expectText(page, v, 'rep-status-go', 'answer it', 'the status link after the check');
  const cells = async (table, label) => (await page.getByTestId(table).locator('tr', { has: page.locator('th', { hasText: label }) }).first().locator('td').allTextContents());
  for (const [table, label, want] of [['rep-pl', 'Profit after tax', '11,54,407'], ['rep-bs', 'Total liabilities', '55,81,804'], ['rep-bs', 'Total assets', '55,81,804'], ['rep-dscr', 'DSCR (A ÷ B)', '2.51']]) {
    if (table !== 'rep-dscr') await page.getByTestId(table).evaluate((t) => t.closest('details').open = true);
    const got = await cells(table, label);
    if (got[0] !== want) v(`the report's ${table} "${label}" shows ${JSON.stringify(got.slice(0, 2))}, want ${want} first`);
  }
  // TWIN3: the report's DSCR is the DSCR's own strip, opening on all the years together; its first year's tile carries 2.51.
  if (!(await page.getByTestId('rep-dscr-card-total').isVisible())) v('the report\'s DSCR year by year does not open on all the years together');
  await expectFigures(page, v, page.locator('[data-testid="rep-dscr-year-wheel"] [data-key]').first().locator('.figure'), '2.51', 'the report\'s DSCR, its first year\'s tile');
  // The lender's levels and Make it viable (D-UX-50 to D-UX-52): case R meets every level that can be read, so the button
  // asks how far sales can fall (tests/viable.test.ts by hand); the security cover meets on the project's own assets, read once (UX5b).
  if (await page.getByTestId('rep-misses').count()) v('case R is said to miss a lender\'s level');
  await expectFigures(page, v, 'rep-check-dscrLowest', '… 1.25 … meets … 2.51 … 2026-27 …', 'the lowest DSCR against its benchmark, in the ratio table');
  if (await page.getByTestId('rep-checks').getByText('DSCR in the lowest year').count() > await page.locator('#benchmarks').getByText('DSCR in the lowest year').count()) v('the lowest DSCR is shown twice: on its key figure and as a bar (review finding 9)');
  // A benchmark changes in the table itself (D-UX-372): its box holds the default (OR4, O10); a changed one is tinted,
  // tagged, and says its default with a reset.
  await openTune(page, 'rep-to-benchmarks');
  await page.getByTestId('rep-bm-dscrLowest').click();
  await expectValue(page, v, 'field=DSCR in the lowest year', '1.25', 'the lowest DSCR\'s benchmark box filled with its default');
  await leave(page, 'field=DSCR in the lowest year', '1.5');
  if (await page.locator('#fld-bm-dscrLowest[data-changed="own"]').count() !== 1) v('a changed benchmark box is not marked changed (OR4)');
  await expectFigures(page, v, 'fld-bm-dscrLowest-default', '1.25', 'a changed benchmark says its default');
  await page.getByTestId('fld-bm-dscrLowest-reset').click();
  await expectValue(page, v, 'field=DSCR in the lowest year', '1.25', 'Reset puts the default back');
  if (await page.locator('#fld-bm-dscrLowest[data-changed]').count() || await page.getByTestId('rep-benchmarks-reset').count()) v('a reset benchmark still reads as changed (OR4)');
  await page.getByTestId('rep-bm-done-dscrLowest').click();
  await expectFigures(page, v, 'rep-check-securityCover', '… meets …', 'the security cover before the collateral, on the own assets');
  if (await page.getByTestId('rep-collateral-note').count()) v('the security cover met on the own assets still asks for the collateral (UX5b)');
  // How far it can go sits under each one-thing case in What if (Rahul's review of the check, 16-11-2026, point 3; tests/viable.test.ts
  // by hand): the figure under the case, each figure now and how far it holds under "The figures behind it"; the old "How far" button is gone.
  if (await page.getByTestId('rep-viable').count() || await page.getByTestId('rep-bm-edit').count()) v('the check keeps "How far" or "Change the benchmarks" (Rahul\'s review, 16-11-2026)');
  await openTune(page, 'rep-worse');
  await expectFigures(page, v, 'rep-room-move-sales', '31.5%', 'how far sales can fall, under the sales case');
  await expectFigures(page, v, 'rep-room-move-costs', '13.8%', 'how far the costs can rise, under the costs case');
  await page.getByTestId('rep-room-more').locator('summary').click();
  await expectText(page, v, 'rep-span-to-sales', /^₹82,20,000$/, 'how far sales can fall');
  await expectText(page, v, 'rep-span-to-variable', /^73\.97%$/, 'how far the variable costs can rise');
  await expectText(page, v, 'rep-span-to-fixed', /^₹20,48,400$/, 'how far the fixed costs can rise');
  await expectText(page, v, 'rep-span-to-term', /^40% or more$/, 'how far the term loan\'s rate can climb');
  await expectText(page, v, 'rep-span-to-wcRate', /^41% or more$/, 'how far the working-capital rate can climb');
  if (!(await page.getByTestId('rep-sample').count())) v('the check has no "View report sample" beside the download (Rahul\'s review, 16-11-2026)');
  // Make it work (OR11d, D-UX-249) on case R at 70 lakh (tests/work.test.ts by hand): sales of 82,11,000 keep the loan,
  // with a plant that sells 1,41,43,206 running full, asked inside the card; or 9,35,000 borrowed (fix.ts). "Use this"
  // writes the way, marked, its question left open and the report provisional; Undo puts the figures back. Below, the
  // sliders open on the figures as typed (D-UX-182 retired).
  await leave(page, 'field=Sales in a full first year', '70 L');
  await expectText(page, v, 'rep-cause-earns', /^Earns too little for this loan/, 'Make it work: the cause');
  await expectText(page, v, 'rep-work-keep-h', 'Keep the loan you asked for', 'Make it work: the ways that pass alone, the loan kept first (FIX1, CHECK1)');
  await expectFigures(page, v, 'rep-work-text-sales-0', '70,00,000 82,11,000', 'Make it work: more sales');
  await expectText(page, v, 'rep-work-lead', /^Each way below meets every benchmark/, 'Make it work: each way meets every level missed, said once (CHECK1)');
  await expectFigures(page, v, 'rep-work-ask-sales-0', '1,41,43,206', 'the plant asked inside its card');
  await expectFigures(page, v, 'rep-work-text-fix-0', '25,00,000 9,35,000', 'Make it work: a smaller loan, by fix.ts');
  if (await page.getByTestId('rep-work-not').count() || await page.getByTestId('rep-work-change-not').count()) v('the ways that do not reach are still listed (FIX1, D-UX-352)');
  await shortOnce(page, v, 'case R at 70 lakh of sales');
  if (await page.getByTestId('rep-checks').getByText('Interest cover').count() > await page.locator('#benchmarks').getByText('Interest cover').count()) v('a ratio under a cause is listed again below it (D-UX-237)');
  // The sliders as when it missed (Rahul, 15-11-2026: "there regardless", as they are when the project fails).
  const ranges = page.locator('[data-testid="rep-plan"] input[type="range"]');
  await page.getByTestId('rep-levers').click();
  await ranges.first().waitFor({ timeout: 5000 }).catch(() => {});
  const slid = await ranges.count();
  await page.getByTestId('rep-levers').click();
  await page.getByTestId('rep-work-use-sales-0').click();
  await expectFigures(page, v, 'rep-used', '… 70,00,000 … 82,11,000 …', 'the way used, its question left');
  await page.getByTestId('rep-levers').click();
  await ranges.first().waitFor({ timeout: 5000 }).catch(() => {});
  const after = await ranges.count();
  if (!slid || after !== slid) v(`Fine-tune it yourself: ${slid} sliders while it missed, ${after} once a way is used (Rahul, 15-11-2026: the same, regardless)`);
  await page.getByTestId('rep-levers').click();
  // The figures changed since the check: it asks again; the tables stay, the downloads wait (OR8).
  await expectText(page, v, 'rep-confirm-lapsed', 'Your figures changed since you checked them: check them again.', 'the check after a way is used');
  if (!(await page.getByTestId('rep-pl').count()) || await page.getByTestId('rep-download-pdf').count()) v('after a change the tables went, or the downloads stayed (OR8)');
  await expectFigures(page, v, page.locator('#fld-sales-hint'), '… 70,00,000 …', 'a field the way changed, marked');
  if (await page.getByTestId('rep-misses').count()) v('the way used still misses a level');
  await expectText(page, v, 'rep-needs', /The plant: what it can sell in a year, running full \(₹\)/, 'the question left keeps the report provisional (D-UX-252 (1))');
  await leave(page, '#fld-pending', '1.5 Cr');
  if (await page.getByTestId('rep-pending').count()) v('the plant\'s question answered is still asked');
  await page.getByTestId('rep-undo').click();
  if ([await page.inputValue('field=Term loan you will ask for'), await page.inputValue('field=Sales in a full first year')].join() !== '25,00,000,70,00,000') v('Undo did not put the figures back');
  // What the business can carry (CAP1): the figure beside the loan asked first; a change that closes the gap, used and undone.
  await expectFigures(page, v, 'rep-carry-line', '… 25,00,000 …', 'CAP1: the figure beside the loan asked');
  // The bar says only whether it works; a change that carries the loan but leaves a benchmark short is not offered:
  // every way to mend it sits in Make it work, once (CHECK1).
  await expectText(page, v, 'rep-answer-bar', /^Does not work yet: /, 'CHECK1: the bar says whether it works');
  if (await page.locator('[data-testid^="rep-carry-use-"]:not([data-testid="rep-carry-use-interest"])').count()) v('CHECK1: a change is offered beside the largest loan, outside Make it work');
  if (await page.getByTestId('rep-work').count() !== 1) v('CHECK1: Make it work is not on the step once');
  await expectText(page, v, 'rep-to-work', 'See the ways to make it work', 'CHECK1: the answer leads to the ways');
  await expectFigures(page, v, 'rep-work-ask-sales-0', '1,41,43,206', 'the plant\'s sales, answered, read on the card');
  await page.getByTestId('rep-levers').click();
  if (await page.getByTestId('rep-plan-steps').count()) v('the sliders open with a step said before one is moved (OR11d, FIX1)');
  await expectFigures(page, v, 'rep-plan-line', '… misses … 4 …', 'the sliders\' verdict as typed');
  await page.focus('#rep-slider-sales');
  await page.keyboard.press('ArrowRight');
  // The sliders' score stays on the screen while a slider moves, pinned above the answer bar (CHECK1: the owner, on a phone).
  // Read once the page has settled: the focus scrolls the page, the bar's verdict unfolds and the score follows the bar's
  // height a frame later (a ResizeObserver), so a reading in that frame saw the bar's 12 px margin over the score.
  {
    const off = (at) => !at || at.slider[0] < 0 || at.slider[1] > at.score[0] || at.score[1] > at.bar + 1;
    let at;
    for (let i = 0; i < 10; i++) {
      at = await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => {
        const r = (q) => document.querySelector(q)?.getBoundingClientRect(), s = r('#rep-slider-sales'), l = r('[data-testid="rep-plan-line"]'), b = r('[data-builder-bar]');
        done(s && l && b ? { slider: [Math.round(s.top), Math.round(s.bottom)], score: [Math.round(l.top), Math.round(l.bottom)], bar: Math.round(b.top) } : null);
      }))));
      if (!off(at)) break;
      await page.waitForTimeout(100);
    }
    if (off(at)) v(`CHECK1: the sliders' score is not in view between the slider and the answer bar: ${JSON.stringify(at)}`);
  }
  await expectText(page, v, 'rep-plan-count', /^With these changes: /, 'CHECK1: the sliders\' score, said as the slider moves');
  // A step is a tenth of a per cent: 70,00,000 × 1.001 = 70,07,000.
  await expectFigures(page, v, 'rep-move-sales', '0.1%', 'the sales slider a step on');
  await expectFigures(page, v, 'rep-plan-steps', '70,00,000 70,07,000 0.1%', 'a slider moved');
  await expectFigures(page, v, 'rep-check-dscrLowest', '… misses …', 'the key figures above as typed');
  if (await page.inputValue('field=Sales in a full first year') !== '70,00,000') v('a slider changed a typed figure');
  await leave(page, 'field=The most the promoters can bring in all, if known', '12 L');
  await expectFigures(page, v, 'rep-plan-promoters', '… 12,00,000 …', 'the promoters within their most');
  await expectFigures(page, v, 'rep-move-sales', '0.1%', 'the slider kept when the promoters\' most is typed');
  await page.getByTestId('rep-plan-use').click();
  await expectFigures(page, v, 'rep-used', '… 70,00,000 … 70,07,000 …', 'the sliders used');
  await page.getByTestId('rep-undo').click();
  if (await page.inputValue('field=Sales in a full first year') !== '70,00,000') v('Undo did not put the sales back');
  await leave(page, 'field=Sales in a full first year', '1.2 Cr');
  // The collateral, in expert mode: 3 lakh with a 20 lakh limit misses the security cover (₹4,36,226 needed), which
  // its note says; Make it work sets it aside (engine/work.ts), and the sliders have the collateral.
  await leave(page, 'field=Working-capital limit you will ask for', '20 L');
  // What backs the loan is one choice both ways (MODE3): property, and its value's box shows.
  await page.check('#fld-security-property');
  await leave(page, 'field=Collateral: its market value', '3 L');
  await expectFigures(page, v, 'rep-check-securityCover', '… misses … 1.17 … 2026-27 …', 'the security cover with the collateral');
  await expectFigures(page, v, 'rep-collateral-note', '… 4,36,226 …', 'the collateral that meets');
  if (await page.getByTestId('rep-work').count()) v('Make it work shown for the security cover alone, which the collateral meets');
  await page.getByTestId('rep-levers').click();
  await page.locator('#rep-slider-collateral').waitFor({ timeout: 3000 }).catch(() => v('the sliders have no collateral beside the security cover'));
  await layout(page, v, 'make it viable, 390 px');
  await leave(page, 'field=Collateral: its market value', '');
  await page.check('field=Neither');
  await leave(page, 'field=Working-capital limit you will ask for', '5 L');
  await confirmReport(page, v, 'case R, checked again');
  await layout(page, v, 'the report filled, 390 px');
  await expectFigures(page, v, 'rep-doc-status', '3', 'the report before its facts');
  await leave(page, 'field=Business’s name', 'Asha Packaging');
  await leave(page, 'field=What the business does', 'Manufacture of corrugated boxes');
  await leave(page, 'field=Business’s address', 'Plot 4, Example MIDC, Pune');
  await expectText(page, v, 'rep-doc-status', 'All questions answered', 'the report with its facts');
  const save = saver(page, v);
  if (await page.getByTestId('rep-print').count() !== 1) v('UXR5 (P10): the report has no Print beside its downloads');
  const pdf = await save('rep-download-pdf');
  if (pdf.name !== 'Project report - Asha Packaging.pdf') v(`the report PDF is named "${pdf.name}"`);
  const pages = await pdfPages(pdf.bytes).catch((e) => [`(not read: ${e.message})`]);
  if (!/1\. Who will run the business[ .]*\d/.test(pages.slice(0, 2).join('\n')) || !pages.join('\n').includes('DSCR (A ÷ B) 2.51') || !pages.join('\n').includes('Total assets 55,81,804')) v('the report PDF does not read back its contents, its DSCR and its balance sheet');
  const book = await workbook((await save('rep-download-xlsx')).bytes).catch((e) => v(`the report's Excel copy is not read: ${e.message}`)) ?? [];
  if (!/^Cover\|At a glance\|In brief\|1 Who will run the business\|.*\|Annex A\|Annex A, more$/.test(book.map((x) => x.sheet).join('|'))) v(`the report's Excel copy holds ${JSON.stringify(book.map((x) => x.sheet))}`);
  const { lines, messages } = await docxLines((await save('rep-download-docx')).bytes).catch((e) => ({ lines: [], messages: [{ message: e.message }] }));
  if (messages.length || !lines.some((l) => l.startsWith('Total assets | 55,81,804'))) v(`the report's Word copy reads back ${JSON.stringify(lines.slice(0, 4))} ${JSON.stringify(messages).slice(0, 120)}`);
  // TIERS: how full a report, beside the downloads (inside #download, so the fields' count stands): three levels, each
  // drawn as its chapters; Professional's files carry the first year month by month and are named for their level.
  if (await page.locator('[data-testid="rep-level"] input[type="radio"]').count() !== 3) v('TIERS: the report offers no choice of three levels');
  if (!(await page.locator('#rep-level-advanced').isChecked())) v('TIERS: the report does not start at Advanced');
  // PRICE2: each level's price shows on its choice only while the gate is on (`live`, or ?pay=on); off, no price shows.
  if (!paid && await page.locator('[data-testid^="rep-level-price-"]').count()) v('PRICE2: a level shows a price while the gate is off');
  await page.locator('#rep-level-professional').check();
  const professional = await save('rep-download-pdf'), professionalText = (await pdfPages(professional.bytes).catch(() => [])).join('\n');
  if (professional.name !== 'Project report, Professional - Asha Packaging.pdf') v(`TIERS: the Professional PDF is named "${professional.name}"`);
  if (!professionalText.includes('The first year, month by month') || !professionalText.includes('Each loan and limit')) v('TIERS: the Professional PDF lacks the months or the loans');
  await layout(page, v, 'the report at Professional, 390 px');
  await page.locator('#rep-level-advanced').check();
  // REP2 (D-AI-02): the words, one closed fold. Off, the boxes open to write in; then a reply written by hand for case R
  // (tests/fixtures/draft-r.json) stands in for the AI: two sentences dropped and said, and the words in the PDF and the
  // Word copy only once ticked.
  const reply = JSON.parse(await readFile(new URL('../tests/fixtures/draft-r.json', import.meta.url), 'utf8'));
  if (await page.getByTestId('rep-words').evaluate((d) => d.open)) v('the report’s words are open by default');
  // The Worker answers 503 then; a 200 with the same error keeps the console clean and takes the page's same path.
  await page.route('**/api/draft', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"error":"Drafting the words is not switched on yet: write them yourself."}' }));
  await page.locator('[data-testid="rep-words"] > summary').click();
  await page.getByTestId('rep-words-draft').click();
  await expectText(page, v, 'rep-words-error', 'Drafting the words is not switched on yet: write them yourself.', 'the words while drafting is off');
  await expectText(page, v, 'rep-words-by', 'Your own words: a box left empty stays out.', 'the boxes to write in');
  let asked;
  await page.unroute('**/api/draft');
  // WORDS1: the notes left empty, the AI drafts the process, the market and the promoter from the other answers, with
  // blanks for what only the borrower knows (tests/fixtures/draft-r-blank.json); each blank is a box in its sentence, and
  // the tick waits until all four are filled.
  const blankReply = JSON.parse(await readFile(new URL('../tests/fixtures/draft-r-blank.json', import.meta.url), 'utf8'));
  await page.route('**/api/draft', (r) => { asked = r.request().postDataJSON(); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ draft: blankReply.draft }) }); });
  await page.getByTestId('rep-words-draft').click();
  await expectFigures(page, v, 'rep-words-dropped', '… 3 …', 'WORDS1: three sentences dropped from a draft with the notes empty');
  if (asked?.stage !== 'new' || Object.values(asked?.notes ?? { x: 1 }).some(Boolean)) v(`WORDS1: the words were drafted from ${JSON.stringify(asked).slice(0, 160)}`);
  if (await page.getByTestId('rep-words-blank').count() !== 4) v(`WORDS1: ${await page.getByTestId('rep-words-blank').count()} blanks to fill in, not 4`);
  if (await page.getByText('Drafted from your other answers, as you left its note empty.').count() !== 3) v('WORDS1: the three sections drafted from the other answers do not say so');
  await expectText(page, v, 'rep-words-open', 'Fill in the 4 blanks above first.', 'WORDS1: the blanks to fill before the tick');
  if (!(await page.getByTestId('rep-words-true').isDisabled())) v('WORDS1: the words can be ticked with blanks open');
  await layout(page, v, 'the report’s words with blanks, 390 px');
  for (const t of ['mills in Gujarat', 'visits to packers in Chakan', 'Asha Rao and Ravi Rao', 'eight years in a packaging firm’s stores']) {
    const box = page.getByTestId('rep-words-blank').first();
    await box.fill(t);
    await box.press('Enter');
  }
  if (await page.getByTestId('rep-words-blank').count()) v('WORDS1: blanks left open after all four were filled');
  if (!(await page.locator('#fld-rep-words-promoter').inputValue()).includes('run by Asha Rao and Ravi Rao. They bring eight years in a packaging firm’s stores to the firm.')) v('WORDS1: the filled blanks are not in the promoter’s words');
  if (await page.getByTestId('rep-words-true').isDisabled()) v('WORDS1: the tick stays locked with every blank filled');
  await page.unroute('**/api/draft');
  for (const [id, t] of Object.entries(reply.notes)) await leave(page, `#fld-rep-note-${id}`, t);
  await page.route('**/api/draft', (r) => { asked = r.request().postDataJSON(); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ draft: reply.draft }) }); });
  await page.getByTestId('rep-words-draft').click();
  await expectFigures(page, v, 'rep-words-dropped', '… 2 …', 'the words: two sentences dropped');
  if (asked?.name !== 'Asha Packaging' || asked?.notes?.market !== reply.notes.market || /lakh|₹|\d,\d/.test(JSON.stringify(asked))) v(`the words were drafted from ${JSON.stringify(asked).slice(0, 160)}`);
  await expectFigures(page, v, 'rep-doc-status', '1', 'the words drafted, not yet ticked');
  await page.check('field=I have read these words and they are true');
  await expectText(page, v, 'rep-doc-status', 'All questions answered', 'the words ticked');
  await layout(page, v, 'the report’s words, 390 px');
  const worded = (await pdfPages((await save('rep-download-pdf')).bytes).catch((e) => [`(not read: ${e.message})`])).join('\n').replace(/\s+/g, ' ');
  const own = worded.slice(worded.indexOf('In the owners’ own words'), worded.indexOf('3. Who will buy', worded.indexOf('In the owners’ own words')));
  if (!own.includes('It is in talks with 3 buyers.') || /reputed|lakh/.test(own)) v(`the report PDF holds its words as ${own.slice(0, 200)}`);
  const wordedDocx = await docxLines((await save('rep-download-docx')).bytes).catch((e) => ({ lines: [], messages: [{ message: e.message }] }));
  if (wordedDocx.messages.length || !wordedDocx.lines.some((l) => /^The promoter$/.test(l))) v(`the report's Word copy lacks its words ${JSON.stringify(wordedDocx.messages).slice(0, 120)}`);
  // BUILD1 (D-UX-340), NEW2 (WORKED-PAGE §7): beside the questions the companion, never the paper; the paper is the
  // document's own blocks, never a second copy, one tap away. All answered and worded, at 1280 px the companion stands in
  // its pane and "Open the full report" shows the engine's figures and the words; on a phone one tap opens the companion
  // over the questions, one more the paper, and one closes it.
  // On the check the builder keeps its two columns (Rahul's desktop note, 15-11-2026; D-UX-374): the check page takes the
  // questions' column, and the "Your report" panel keeps its place and width, its top the answer and "See the pages".
  await page.setViewportSize({ width: 1280, height: 900 });
  // FLOW3 (D-UX-433): the case rail keeps its place on the right at every step; the answer heads Your report; the paper is a tap away.
  const panelAt = () => page.evaluate(() => { const r = document.querySelector('.builder-rail')?.getBoundingClientRect(); return r?.width ? `${Math.round(r.left)} px from the left, ${Math.round(r.width)} px wide` : 'hidden'; });
  const panelCheck = await panelAt();
  if (panelCheck === 'hidden') v('FLOW3: the case rail leaves Your report at 1280 px');
  if (await page.locator('.builder-paper').count()) v('FLOW3: a panel of the report still stands beside the questions');
  if (!(await page.locator('[data-step="check"] [data-testid="rep-carry"]').count())) v('FLOW3: Your report does not hold the answer at 1280 px');
  await page.getByTestId('rep-sample').click();
  await page.locator('dialog[open] [data-testid="rep-paper"]').waitFor({ timeout: 5000 }).catch(() => v('FLOW3: the report sample does not open the paper at 1280 px'));
  await expectFigures(page, v, 'rep-paper', '… 37,86,301 …', 'BUILD1, the paper\'s cost of the project');
  await expectFigures(page, v, 'rep-paper', '… 3 …', 'BUILD1, the paper\'s words');
  await page.getByTestId('rep-peek-close').click();
  // "See the report" stands on every step but the Check (Rahul's review of NEW2): the words step for the companion and the phone's walk.
  await repTo(page, 'words');
  if (await panelAt() !== panelCheck) v(`FLOW3: the case rail moves between the write-up and the check at 1280 px (${await panelAt()}, then ${panelCheck})`);
  await page.getByTestId('rep-peek').click();
  await page.locator('dialog[open] [data-testid="rep-companion"]').waitFor({ timeout: 5000 }).catch(() => v('FLOW3: "See the report" does not open the companion at 1280 px'));
  await page.locator('dialog[open] [data-testid="rep-open-paper"]').click();
  await page.locator('dialog[open] [data-testid="rep-paper"]').waitFor({ timeout: 5000 }).catch(() => v('NEW2: "Open the full report" does not open the paper at 1280 px'));
  await page.getByTestId('rep-peek-close').click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByTestId('rep-peek').waitFor({ timeout: 5000 }).catch(() => v('BUILD1: no "See the report" on a phone'));
  if (await page.locator('dialog[open]').count()) v('BUILD1: the report covers the questions on a phone before it is asked for');
  await page.getByTestId('rep-peek').click();
  await page.locator('dialog[open] [data-testid="rep-companion"]').waitFor({ timeout: 5000 }).catch(() => v('NEW2: "See the report" does not open the companion on a phone'));
  await page.getByTestId('rep-open-paper').click();
  await page.locator('dialog[open] [data-testid="rep-paper"]').waitFor({ timeout: 5000 }).catch(() => v('NEW2: "Open the full report" does not open the paper on a phone'));
  await page.getByTestId('rep-peek-close').click();
  await page.waitForFunction(() => !document.querySelector('dialog[open]'), null, { timeout: 5000 }).catch(() => v('BUILD1: the report does not close back to the questions'));
  await ctx.close();
});

// Case P by products (tests/report.test.ts), on the default path with PMEGP: land 2 L, building 6 L, plant 20 L,
// preliminary 50,000; 24 L sanctioned at 10% from October 2026, six months' moratorium, 48 monthly instalments; two
// lines, roasted chana 2,500 a month and roasted peanuts 1,500 a month, both at ₹200; sales three months after the
// loan; general category, a village, manufacturing. The margin money is 25% of PMEGP's cost of 31,23,424.66,
// ₹7,80,856; cash at the end of 2026-27 is 83,272 as cast (row CAST; 83,271.x by hand in tests/report.test.ts, the part first year by D-UX-350).
// With fixed costs of 25 L, the engine's cash (checked by report-check.ts's own route) goes lowest in 2030-31,
// 48,67,333 short (tests/report-page.test.ts).
check('report-3', '/project-report/', async () => {
  const { ctx, page, v } = await open('/project-report/?paper=open', { scheme: 'dark' });
  await repPro(page);
  await page.check('field=Partnership firm or LLP');
  await page.check('field=PMEGP');
  for (const id of ['field=General', 'field=A village', 'field=Manufacturing', 'field=Equal principal every month', 'field=Each of these holds for my project', 'field=Neither', 'field=I will type my own']) await page.check(id);
  await page.getByTestId('rep-product-add').click();
  // Sold by (OR6, D-UX-203): the second line by the kg; its count and price take the unit's words, its sums the piece's.
  await page.selectOption('field=Product or service 2 > Sold by', 'kg');
  for (const [id, want] of [['fld-product-1-units', 'How many kg a month at full running'], ['fld-product-1-price', 'Price a kg'], ['fld-product-0-price', 'Price a piece']]) {
    const said = (await page.locator(`label[for="${id}"]`).textContent())?.trim();
    if (!said?.startsWith(want)) v(`the PMEGP report's ${id} reads "${said}", want "${want}" (OR6)`);
  }
  if (await page.locator('field=Capital subsidy, if any').count()) v('the project report asks a capital subsidy beside PMEGP');
  for (const [id, value] of [['field=Land', '2 L'], ['field=Building and civil works', '6 L'], ['field=Plant and machinery', '20 L'], ['field=Preliminary and pre-operative expenses', '50,000'],
    ['field=Term loan you will ask for', '24 L'], ['field=Interest rate (% a year)', '10'], ['field=Month the loan is first drawn', '2026-10'], ['#fld-tl-moratorium', '6'], ['field=Repayment period after the holiday (years)', '4'],
    ['#fld-product-0-name', 'Roasted chana'], ['#fld-product-0-units', '2,500'], ['#fld-product-0-price', '200'],
    ['field=Product or service 2 > What it is', 'Roasted peanuts'], ['#fld-product-1-units', '1,500'], ['#fld-product-1-price', '200'], ['field=When will you start selling?', '2027-01'], ['field=Materials and other variable costs (% of sales)', '70'], ['field=Fixed costs a month', '1 L'], ['field=Fixed costs: growth a year (%)', '5'],
    ['field=Working-capital limit you will ask for', '3 L'], ['field=Its interest rate (% a year)', '11']])
    await leave(page, id, value);
  await expectText(page, v, 'rep-status', /^\d+ details? for the cover page$/, 'the PMEGP report');
  const tiles = await page.locator('#report dl > div').allTextContents();
  if (!tiles.some((t) => t.startsWith('PMEGP margin money') && t.includes('₹7,80,856'))) v(`the PMEGP report's tiles read ${JSON.stringify(tiles).slice(0, 200)}`);
  await confirmReport(page, v, 'the PMEGP report');
  await page.getByTestId('rep-cf').evaluate((t) => t.closest('details').open = true);
  const cash = await page.getByTestId('rep-cf').locator('tr', { has: page.locator('th', { hasText: 'Cash at the end of the year' }) }).first().locator('td').allTextContents();
  if (cash[0] !== '83,272') v(`the PMEGP report's cash at the end of 2026-27 shows ${cash[0]}, want 83,272`);
  await page.getByTestId('rep-sales').evaluate((t) => t.closest('details').open = true);
  const total = await page.getByTestId('rep-sales').locator('tr', { has: page.locator('th', { hasText: 'Total sales' }) }).first().locator('td').allTextContents();
  if (total[0] !== '14,40,000') v(`the PMEGP report's sales by product total ${total[0]} in 2026-27, want 14,40,000`);
  for (const want of ['Pieces sold', 'Kg sold', 'Price a kg'])
    if (!(await page.getByTestId('rep-sales').locator('th', { hasText: want }).count())) v(`the PMEGP report's sales by product has no "${want}" row (OR6)`);
  await leave(page, 'field=Fixed costs a month', '2,08,333.33');
  // Cash running out names its first year, the amount at its lowest (OR11a2, D-UX-247); a result, said by the verdict,
  // never a question left (OR11a); the document stays provisional.
  await expectFigures(page, v, 'rep-short', '… 2026-27 … 48,67,333 … short … 2030-31 …', 'cash running out');
  await expectFigures(page, v, 'rep-misses-work', '… short … 2026-27 …', 'OR11a2: the first year cash runs out in the verdict');
  await expectFigures(page, v, 'rep-status', '3', 'the report with cash running out');
  await expectFigures(page, v, 'rep-misses', '… misses …', 'the DSCR below the level');
  // Make it work (OR11d, D-UX-251): more use cannot carry it; a higher price or a larger plant at 85% use can, the plant's
  // cost asked inside its card; no change of the loan alone. The larger plant's cost of 40 L, less the building's 6 L,
  // is machinery of 34 L.
  await expectFigures(page, v, 'rep-work-use-cannot', '… 85% … short …', 'more use out of reach, never a use above 100% (FIX1)');
  await expectFigures(page, v, 'rep-work-text-price-0', '… 200 … 200 … 85% …', 'the price, in each line\'s unit');
  await expectText(page, v, 'rep-work-lead', /^Each way below meets every benchmark and keeps the cash/, 'each way meets every level missed and keeps the cash (CHECK1)');
  await expectText(page, v, 'rep-work-ask-capacity-1', /you are asked what the larger plant costs/, 'the plant\'s cost, asked once the way is used, said on its card');
  await shortOnce(page, v, 'the PMEGP report with cash running out');
  await page.getByTestId('rep-work-use-capacity-1').click();
  await expectText(page, v, page.locator('label[for="fld-pending"]'), 'What would the larger plant cost? (₹)', 'the plant\'s cost asked at the top once the way is used (CHECK1)');
  await expectText(page, v, 'rep-needs', /The larger plant: its cost of machinery and building \(₹\)/, 'the plant\'s cost left open keeps it provisional');
  await leave(page, '#fld-pending', '40 L');
  if (await page.inputValue('field=Plant and machinery') !== '34,00,000') v(`the larger plant's cost wrote machinery of ${await page.inputValue('field=Plant and machinery')}, want 34,00,000`);
  await expectFigures(page, v, 'rep-used', '… 34,00,000 …', 'the plant\'s cost under the same undo');
  await page.getByTestId('rep-undo').click();
  if (!['20 L', '20,00,000'].includes(await page.inputValue('field=Plant and machinery'))) v('Undo did not put the machinery back');
  await confirmReport(page, v, 'the PMEGP report with cash running out');
  await expectFigures(page, v, 'rep-doc-why', '2026-27', 'OR11a2: why the file is provisional');
  // A report that misses says so before its file, with the way back to Make it work; the file is not blocked (D-DOC-03, CHECK1).
  await expectText(page, v, 'rep-doc-miss', /^Does not work yet: /, 'CHECK1: the download says the answer first when a check misses');
  await expectText(page, v, 'rep-doc-as', 'Or download it as it stands', 'CHECK1: the file offered second when a check misses');
  if (await page.getByTestId('rep-download-pdf').count() !== 1) v('D-DOC-03: a report that misses has no PDF to download');
  await page.getByTestId('rep-levers').click();
  await page.getByTestId('rep-lever-promoters').waitFor({ timeout: 3000 }).catch(() => v('the sliders: none for a smaller loan'));
  await expectFigures(page, v, 'rep-plan-limits', '… 85% …', 'the sliders\' limits by the drivers');
  await layout(page, v, 'the PMEGP report, 390 px, dark');
  await ctx.close();
});

// Case F (OR2b, tests/fix.test.ts by hand): a building of 50 L and plant of 2.5 Cr, a 2.5 Cr loan at 9.3% over 15 years
// after a month's holiday, misses only the fixed-asset cover. Make it work keeps no loan as asked, and changes it by
// fix.ts: 1,13,10,000 over the 15 years, or 1,75,20,000 over 11 (D-UX-350; since D-POL-47 October's interest sits in the
// assets, so each is a little more: tests/fix.test.ts and facrF in tests/report-page.test.ts by hand); the sliders as typed
// shorten to 17 instalments.
check('report-4', '/project-report/', async () => {
  const { ctx, page, v } = await open('/project-report/');
  await repPro(page);
  for (const id of ['field=Proprietor', 'field=EMI every month', 'field=Neither', 'field=I will type my own']) await page.check(id);
  for (const [id, value] of [['field=Building and civil works', '50 L'], ['field=Plant and machinery', '2.5 Cr'], ['field=Term loan you will ask for', '2.5 Cr'], ['field=Interest rate (% a year)', '9.3'],
    ['field=Month the loan is first drawn', '2026-10'], ['#fld-tl-moratorium', '1'], ['field=Repayment period after the holiday (years)', '15'], ['#fld-product-0-name', 'Widgets'], ['#fld-product-0-units', '10,000'],
    ['#fld-product-0-price', '1,500'], ['field=When will you start selling?', '2026-11'], ['field=Materials and other variable costs (% of sales)', '60'], ['field=Fixed costs a month', '10 L'], ['field=Fixed costs: growth a year (%)', '5'], ['field=Working-capital limit you will ask for', '53 L'], ['field=Its interest rate (% a year)', '9.3'], ['#fld-drawings', '0']])
    await leave(page, id, value);
  await expectText(page, v, 'rep-cause-assets', /^The assets wear out faster than the loan is repaid/, 'case F\'s cause');
  await expectFigures(page, v, 'rep-work-text-fix-0', '2,50,00,000 1,13,10,000', 'case F: the smaller loan over 15 years');
  await expectFigures(page, v, 'rep-work-text-fix-1', '2,50,00,000 1,75,20,000 15 11', 'case F: the smaller loan over 11 years');
  await page.getByTestId('rep-work-use-fix-1').click();
  await expectFigures(page, v, 'rep-used', '… 1,75,20,000 … 180 … 132 …', 'case F\'s change used');
  if (await page.getByTestId('rep-misses').count()) v('case F still misses after Use this');
  await page.getByTestId('rep-undo').click();
  await page.getByTestId('rep-levers').click();
  await page.locator('#rep-slider-instalments').waitFor({ timeout: 3000 }).catch(() => {});
  if (await page.locator('#rep-slider-instalments').getAttribute('min', { timeout: 1000 }).catch(() => null) !== '-163') v('the repayment slider does not shorten to 17 instalments, where the term loan as typed reaches its bound (tests/fix.test.ts)');
  await leave(page, 'field=The most the promoters can bring in all, if known', '2 Cr');
  await expectFigures(page, v, 'rep-plan-promoters', '… 2,00,00,000 …', 'the promoters within their most');
  await ctx.close();
});

// Fix it for me (FIX1, D-UX-346, D-UX-351) on fictional Sample Metals (tests/fixtures/solve-part-year.json; the plans
// by hand in tests/solve.test.ts, the page's words in tests/report-page.test.ts): a new unit whose first year holds
// three months of sales misses four of eight checks and cash runs out. Since D-POL-47 those three months' interest cover
// is shown, not judged, and their interest sits in the assets, so every plan asks less and all three pass; since D-POL-49
// the part year's current ratio sets nothing either, so no plan keeps cash for it: Borrow less (₹54,03,000, a holiday of
// 10 months), Earn more (a holiday of 10 months, the use from 53.6%) and Balanced (a loan of sample-metals.loan, from the
// map, a holiday of 9 months and the use from 55.3%).
// Use this plan writes it, every check then passes, and Undo gives the answers back.
check('report-5', '/project-report/', async () => {
  const { ctx, page, v } = await open('/project-report/');
  await repPro(page);
  for (const id of ['field=Partnership firm or LLP', 'field=Equal principal every month', 'field=Neither', 'field=I will type my own']) await page.check(id);
  for (const [id, value] of [['field=Building and civil works', '30 L'], ['field=Plant and machinery', '60 L'], ['field=Furniture and fixtures', '5 L'], ['field=Preliminary and pre-operative expenses', '2 L'],
    ['field=Term loan you will ask for', '75 L'], ['field=Interest rate (% a year)', '11'], ['field=Month the loan is first drawn', '2026-06'], ['#fld-tl-moratorium', '6'], ['field=Repayment period after the holiday (years)', '6'],
    ['#fld-product-0-name', 'Castings'], ['#fld-product-0-units', '10,000'], ['#fld-product-0-price', '250'], ['field=When will you start selling?', '2027-01'], ['field=Use of the capacity by year (%)', '50, 65, 80'],
    ['field=The price: growth a year (%)', '0'], ['field=Materials and other variable costs (% of sales)', '68'], ['field=Fixed costs a month', '3 L'], ['field=Fixed costs: growth a year (%)', '5'], ['field=Days of debtors', '45'], ['field=Working-capital limit you will ask for', '20 L'], ['field=Its interest rate (% a year)', '11.5']])
    await leave(page, id, value);
  await expectFigures(page, v, 'rep-misses', '… misses … 4 … 8 …', 'FIX1: the case as typed');
  await expectFigures(page, v, 'rep-short', '… 2026-27 …', 'FIX1: cash runs out as typed');
  await mixes(page);
  await expectFigures(page, v, 'rep-fix-moves-earnMore', '… 6 … 10 … 50% … 65% … 80% … 53.6% … 68.6% … 83.6% …', 'FIX1: Earn more');
  await expectFigures(page, v, 'rep-fix-moves-balanced', `… 75,00,000 … ${FIG.metalsLoan} … 6 … 9 … 50% … 65% … 80% … 55.3% … 70.3% … 85% …`, 'FIX1: Balanced');
  await expectFigures(page, v, 'rep-fix-passes-balanced', '8', 'FIX1: a plan passes every check');
  await expectText(page, v, 'rep-fix-brings-balanced', /^You bring ₹[\d,]+ more\.$/, 'FIX1: what the promoters bring');
  if (!await page.getByTestId('rep-fix-plan-borrowLess').count()) v('FIX1: Borrow less, which passes since D-POL-47, is not offered');
  await layout(page, v, 'Fix it for me, the plans');
  await page.getByTestId('rep-fix-use-balanced').click();
  await expectFigures(page, v, 'rep-used-counts', '4 8 8 8', 'FIX1: the checks before and now');
  await expectFigures(page, v, 'rep-used', `… ${FIG.metalsLoan} …`, 'FIX1: the plan written under the undo');
  await expectText(page, v, 'rep-verdict', /./, 'FIX1: the verdict once the plan is used');
  if (await page.getByTestId('rep-misses').count() || await page.getByTestId('rep-short').count() || await page.getByTestId('rep-work').count()) v('FIX1: the plan used still misses a check, runs out of cash or shows Make it work');
  if (await page.inputValue('field=Term loan you will ask for') !== FIG.metalsLoan) v(`FIX1: the plan wrote a term loan of ${await page.inputValue('field=Term loan you will ask for')}, want ${FIG.metalsLoan}`);
  await page.getByTestId('rep-undo').click();
  if (!['75 L', '75,00,000'].includes(await page.inputValue('field=Term loan you will ask for')) || await page.inputValue('field=Use of the capacity by year (%)') !== '50, 65, 80') v('FIX1: Undo did not put the answers back');
  await expectFigures(page, v, 'rep-misses', '… misses … 4 … 8 …', 'FIX1: the case back as typed after Undo');
  // No plan within the limits: one card, the nearest, with what stays short and a button to its box.
  await leave(page, 'field=Materials and other variable costs (% of sales)', '97');
  await mixes(page);
  await expectFigures(page, v, 'rep-fix-nearest', '… short …', 'FIX1: the nearest when no plan passes');
  await page.getByTestId('rep-fix-nearest').locator('a').first().click();
  if (!(await page.evaluate(() => /^fld-/.test(document.activeElement?.id ?? '')))) v('FIX1: the nearest plan\'s button does not reach its box');
  await ctx.close();
});

// Mudra (SCH1), case M of tests/report-page.test.ts on the default path: a 12 L term loan from April 2026 and a 3 L
// limit, 15 L in all, so Tarun Plus, only once a Tarun loan is ticked as repaid. CGFMU's fee in 2026-27 by hand: 1% of
// 12,00,000 and of 3,00,000 for 12 months, 15,000. Above 20 L in all it stops. With no scheme and CGTMSE ticked, its slab
// for 15 L is 0.55%: 6,600 on the term loan and 1,650 on the limit, 8,250.
check('report-6', '/project-report/', async () => {
  const { ctx, page, v } = await open('/project-report/?paper=open', { scheme: 'light' });
  await repPro(page);
  for (const id of ['field=Partnership firm or LLP', 'field=Mudra', 'field=Equal principal every month', 'field=I will type my own']) await page.check(id);
  for (const [id, value] of [['field=Building and civil works', '10 L'], ['field=Plant and machinery', '20 L'], ['field=Furniture and fixtures', '2 L'], ['field=Preliminary and pre-operative expenses', '1 L'],
    ['field=Term loan you will ask for', '12 L'], ['field=Interest rate (% a year)', '10'], ['field=Month the loan is first drawn', '2026-04'], ['#fld-tl-moratorium', '0'], ['field=Repayment period after the holiday (years)', '5'],
    ['#fld-product-0-name', 'Boxes'], ['#fld-product-0-units', '10,000'], ['#fld-product-0-price', '100'], ['field=When will you start selling?', '2026-04'], ['field=Materials and other variable costs (% of sales)', '65'],
    ['field=Fixed costs a month', '1.5 L'], ['field=Fixed costs: growth a year (%)', '5'], ['field=Working-capital limit you will ask for', '3 L'], ['field=Its interest rate (% a year)', '11']])
    await leave(page, id, value);
  await expectFigures(page, v, 'rep-mudra-level', '15,00,000', 'Mudra\'s level');
  await expectFigures(page, v, 'rep-mudra-collateral', '… 20,00,000 …', 'Mudra without collateral');
  await expectFigures(page, v, 'rep-needs', '… 15,00,000 …', 'Tarun Plus unticked');
  await page.check('field=The borrower has taken and repaid a Tarun loan…');
  await expectText(page, v, 'rep-status', /^\d+ details? for the cover page$/, 'the Mudra report');
  await confirmReport(page, v, 'the Mudra report');
  await page.getByTestId('rep-pl').evaluate((t) => t.closest('details').open = true);
  const fee = (name) => page.getByTestId('rep-pl').locator('tr', { has: page.locator('th', { hasText: `Less: guarantee fee (${name})` }) }).first().locator('td').first();
  await expectFigures(page, v, fee('CGFMU'), '15,000', 'CGFMU\'s fee in 2026-27');
  if (await page.locator('#fld-collateral, [name="fld-security"]').count()) v('the Mudra report asks collateral or what backs the loan (CGTMSE among its choices)');
  if (!(await page.locator('field=The guarantee fee, if the lender quotes another rate (% a year)').count())) v('the Mudra report has no box for the lender\'s own fee rate');
  await leave(page, 'field=Term loan you will ask for', '18 L');
  await expectFigures(page, v, 'rep-needs', '… 21,00,000 … 1,00,000 …', 'Mudra above 20 L');
  await leave(page, 'field=Term loan you will ask for', '12 L');
  await page.check('#fld-scheme-');
  await page.check('field=A CGTMSE guarantee…');
  await expectFigures(page, v, fee('CGTMSE'), '8,250', 'CGTMSE\'s fee in 2026-27');
  await layout(page, v, 'the Mudra report, 390 px, light');
  await ctx.close();
});

// Simple mode (REP3, D-UX-112), case S of tests/report-page.test.ts: case P's two products, building 6 L, plant 20 L, a
// 20 L loan at 10% over 4 years, selling from three months after this month, variable costs 70%, fixed costs 1 L a month,
// the limit worked out and nothing behind the loan. The limit by hand: a first year's run of 96 L at 60% is 57,60,000,
// its materials at 70% 40,32,000; 75% of 30 days' debtors and stock, less 30 days' creditors:
// (0.75 x 30 x 57,60,000 + (0.75 x 30 - 30) x 40,32,000) / 365 = 2,72,219, below the turnover method's 11,52,000.
// The questions are in its own words; switching to expert mode writes what it assumed, and back, nothing is listed as changed.
check('report-7', '/project-report/', async () => {
  const { ctx, page, v } = await open('/project-report/', { scheme: 'light' });
  const now = new Date(FIXED_AT), sell = new Date(now.getFullYear(), now.getMonth() + 3, 1), month = `${sell.getFullYear()}-${String(sell.getMonth() + 1).padStart(2, '0')}`;
  for (const id of ['field=Partnership firm or LLP', 'field=Neither', 'field=Work it out for me']) await page.check(id);
  await page.getByTestId('rep-product-add').click();
  for (const [id, value] of [['field=Building and civil works', '6 L'], ['field=Plant and machinery', '20 L'], ['field=Term loan you will ask for', '20 L'], ['field=Interest rate (% a year)', '10'], ['field=Repayment period after the holiday (years)', '4'],
    ['#fld-product-0-name', 'Roasted chana'], ['#fld-product-0-units', '2,500'], ['#fld-product-0-price', '200'],
    ['field=Product or service 2 > What it is', 'Roasted peanuts'], ['#fld-product-1-units', '1,500'], ['#fld-product-1-price', '200'], ['field=When will you start selling?', month], ['field=Materials and other variable costs (% of sales)', '70'], ['field=Fixed costs a month', '1 L']])
    await leave(page, id, value);
  await expectFigures(page, v, 'rep-worked', '… 2,72,219 … 2,72,219 … 11,52,000 …', 'the limit worked out');
  if (await page.getByTestId('rep-needs').count()) v(`simple mode still asks: ${await page.getByTestId('rep-needs').textContent()}`);
  if (await page.locator('#fld-tl-disbursed, #fld-wcRate, #fld-fixedGrowth').count()) v('simple mode shows an expert field');
  // Property for part, CGTMSE for the rest (OR7): its value asked, then the part guaranteed read back: the loans in all,
  // 20 L and the limit's 2,72,219, less the property's 5 L.
  await page.check('field=Property for part, CGTMSE for the rest…');
  await expectText(page, v, 'rep-needs', /The collateral: its market value, for the part CGTMSE does not guarantee/, 'hybrid security, the property\'s value not yet typed');
  await leave(page, 'field=Collateral: its market value', '5 L');
  await expectFigures(page, v, 'rep-hybrid', '22,72,219 5,00,000 17,72,219', 'hybrid security');
  await page.check('field=Neither');
  // The holiday runs to the first sales until typed, and the period reads back in all (D-UX-174). Its box is one of
  // Professional's (MODE3, ledger UX-24.3 and .4): shown there filled in, marked Assumed, with the other figures Simple
  // stands on: the month the loan is drawn (this month), the years, the month the sales start and the fixed costs a month.
  await expectFigures(page, v, 'rep-period', '4 3 3 4 180', 'the loan period');
  await repPro(page);
  const got = await Promise.all(['#fld-tl-moratorium', '#fld-tl-disbursed', '#fld-years', '#fld-sellFrom', '#fld-fixedMonth'].map((id) => page.inputValue(id)));
  const drawn = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  if (got.join('|') !== `3|${drawn}|4|${month}|1,00,000`) v(`Professional after Simple reads ${got.join('|')}, want 3|${drawn}|4|${month}|1,00,000`);
  if (await page.locator('[data-pro="assumed"] #fld-tl-moratorium, [data-pro="assumed"] #fld-tl-disbursed').count() !== 2) v('UX-24.4: the holiday and the month drawn, not typed, are not marked Assumed in Professional');
  // Back in Simple nothing is listed as the reader's own that was never typed (it was "values listed as changed", REP3;
  // since MODE3 each head's line counts what is "yours").
  await repSimple(page);
  const mine = (await page.locator('[data-more]').allTextContents()).filter((t) => /yours/.test(t));
  if (mine.length) v(`back in Simple, a head lists values as yours that were not typed: ${mine.join(' | ')}`);
  // The ways to repay compared (OR5): the cheapest first, EMI in use; the stepped way taken stays through the switch.
  await page.getByTestId('rep-repayment').locator('summary').click();
  const ways = await page.locator('[data-testid^="rep-way-"]:not([data-testid^="rep-way-use-"])').evaluateAll((es) => es.map((e) => e.dataset.testid));
  if (ways.join() !== 'rep-way-monthly,rep-way-emi,rep-way-stepped') v(`the ways to repay read ${ways.join()}`);
  if (!/In use/.test(await page.getByTestId('rep-way-emi').textContent())) v('EMI is not the way in use in simple mode');
  await layout(page, v, 'the report in simple mode, 390 px');
  await page.getByTestId('rep-way-use-stepped').click();
  if (!/In use/.test(await page.getByTestId('rep-way-stepped').textContent())) v('"Use this" did not take the stepped way');
  // The way taken in Simple is the reader's own: Professional shows it ticked, and Simple's line on the loan counts it.
  await repPro(page);
  if (!(await page.isChecked('field=Stepped: less at first, rising each year'))) v('Professional after Simple does not show the stepped way taken');
  await repSimple(page);
  await expectText(page, v, 'rep-loan-more', /\b1 yours\b/, 'the stepped way taken in Simple, counted on the loan\'s line');
  await ctx.close();
});

// MODE3 (ledger UX-24): the report is one form in two views. Simple shows the questions that must be answered;
// Professional shows the same form with every other box in its place, filled in with what Simple stands on and marked
// Assumed, or Yours once the reader types over it. The view changes what shows and nothing else: not the figures, not the
// head in hand, not an answer. Walked with the worked example (tests/fixtures/drafts.json), whose days of stock are 30.
check('report-8', '/project-report/', async () => {
  const { ctx, page, v } = await open('/project-report/', { scheme: 'light', draft: 'reportExample' });
  const at = () => page.locator('[data-builder]').getAttribute('data-at');
  const said = (id) => page.getByTestId(id).first().textContent({ timeout: 3000 }).then((t) => (t ?? '').replace(/\s+/g, ' ').trim(), () => '(missing)');
  // What the check's head says: the reading beside the questions, the verdict and the line on what the cash carries.
  // The reading's first line comes with the carry view, 200 ms after the last answer (Report.tsx): read once it is in.
  const reads = async () => { await repTo(page, 'check'); await page.getByTestId('rep-reading-line').first().waitFor({ state: 'attached', timeout: 5000 }).catch(() => {}); return JSON.stringify(await Promise.all(['rep-reading', 'rep-verdict', 'rep-carry-line'].map(said))); };
  const way = async () => ((await page.getByTestId('mode-expert').getAttribute('aria-pressed')) === 'true' ? 'pro' : 'simple');
  const stock = '#fld-days-stock';
  // UX-24.2: six heads on the rail, and the complete case has no question left.
  const heads = await page.locator('nav[data-steps] button[data-testid^="rep-head-"]').evaluateAll((es) => es.map((e) => e.dataset.testid.slice(9)));
  if (heads.join() !== 'project,kind,who,scheme,cost,loan,security,wc,sales,costs,words,check') v(`FLOW3: the rail's steps read ${heads.join()}`);
  await expectText(page, v, 'rep-left', /^all questions answered/i, 'UX-24.2, the complete case');
  // UX-24.3: Simple shows none of Professional's boxes.
  if (await way() !== 'simple' || await page.locator('[data-pro]').count()) v('UX-24.3: the report\'s Simple view shows Professional\'s boxes');
  // UX-24.5: the same figures in both views, and the head in hand stays, on the check and on the loan.
  const base = await reads();
  if (/\(missing\)/.test(base)) v(`UX-24: the complete case's check reads ${base}`);
  await repPro(page);
  if (await at() !== 'check') v(`UX-24.5: turning Professional on at the check moved to ${await at()}`);
  if (await reads() !== base) v(`UX-24.5: Professional reads ${await reads()}, Simple ${base}`);
  await repSimple(page);
  if (await at() !== 'check') v(`UX-24.5: turning Simple on at the check moved to ${await at()}`);
  await repTo(page, 'loan');
  await repPro(page);
  if (await at() !== 'loan') v(`UX-24.5: turning Professional on at the loan moved to ${await at()}`);
  // UX-24.4: Professional's boxes show, and each one marked Assumed that holds a figure or a month shows it.
  const boxes = await page.locator('[data-pro]').count();
  const empty = await page.locator('[data-pro="assumed"] input:is([type="text"], [type="month"])').evaluateAll((es) => es.filter((e) => !e.value.trim()).map((e) => e.id));
  if (!boxes) v('UX-24.3: Professional shows no box of its own');
  if (empty.length) v(`UX-24.4: marked Assumed and empty, for a complete case: ${empty.join(', ')}`);
  // A box typed over is Yours, with a way back; Simple's line on the head counts it; the figures move, the same in both
  // views; a reload keeps it; "Put it back" brings the assumption and the first figures back.
  if (await page.inputValue(stock) !== '30' || await page.locator(`[data-pro="assumed"] ${stock}`).count() !== 1) v(`UX-24.4: the days of stock read ${await page.inputValue(stock)}, want 30, marked Assumed`);
  await leave(page, stock, '45');
  const own = page.locator(`[data-pro="mine"]:has(${stock})`);
  if (await own.count() !== 1 || !/Yours/.test(await own.first().textContent().catch(() => '')) || await page.getByTestId('fld-days-stock-reset').count() !== 1) v('UX-24.4: a box typed over is not marked Yours with "Put it back"');
  const pro45 = await reads();
  if (pro45 === base) v('UX-24.4: 45 days of stock in place of 30 changed no figure on the check');
  await repSimple(page);
  if (await reads() !== pro45) v(`UX-24.5: with the reader's own days, Simple reads ${await reads()}, Professional ${pro45}`);
  await expectText(page, v, 'rep-wc-more', /\b1 yours\b/, 'UX-24.4, Simple\'s line on the working capital after a box typed over');
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'), null, { timeout: 10000 }).catch(() => {});
  await carryOn(page); // MODE2: the kept draft waits on its card
  await repPro(page);
  if (await page.inputValue(stock) !== '45') v(`UX-24.4: after a reload the days of stock read ${await page.inputValue(stock)}, want the reader's 45`);
  if (await page.evaluate(() => JSON.parse(localStorage.getItem('draft:report:v1') ?? '{}').s?.days?.stock) !== '45') v('UX-24.4: the draft on the device does not hold the reader\'s 45 days');
  await page.getByTestId('fld-days-stock-reset').click();
  if (await page.inputValue(stock) !== '30' || await page.locator(`[data-pro="assumed"] ${stock}`).count() !== 1) v(`UX-24.4: "Put it back" leaves ${await page.inputValue(stock)}, want 30, marked Assumed`);
  if (await reads() !== base) v(`UX-24.4: after "Put it back" the check reads ${await reads()}, first ${base}`);
  // Typing the assumed figure itself is no change: it stays Assumed, and no head counts it.
  await leave(page, stock, '45');
  await leave(page, stock, '30');
  if (await page.locator(`[data-pro="assumed"] ${stock}`).count() !== 1) v('UX-24.4: the assumed figure typed in is marked Yours');
  await repSimple(page);
  const mine = (await page.locator('[data-more]').allTextContents()).filter((t) => /yours/.test(t));
  if (mine.length) v(`UX-24.4: nothing is the reader's own, and a head says: ${mine.join(' | ')}`);
  // The line under a step opens Professional's boxes in place, and puts them away again (the days, on the working capital).
  await repTo(page, 'wc');
  await page.getByTestId('rep-wc-more-see').click();
  if (await way() !== 'pro' || await at() !== 'wc' || !(await page.locator(stock).isVisible())) v(`UX-24.4: "See them" on the working capital leaves the ${await way()} view on ${await at()}`);
  await page.getByTestId('rep-wc-more-hide').click();
  if (await way() !== 'simple' || await at() !== 'wc' || await page.locator('[data-pro]').count()) v(`UX-24.4: "Hide them" on the working capital leaves the ${await way()} view on ${await at()}`);
  await layout(page, v, 'MODE3, the loan in Simple, 390 px');
  await repPro(page);
  await layout(page, v, 'MODE3, the loan in Professional, 390 px');
  await ctx.close();
  // An empty page: the questions left on the rail's heads add up to the count above them.
  const blank = await open('/project-report/', { scheme: 'light' });
  const lefts = await blank.page.locator('nav[data-steps] [data-testid^="rep-head-"][data-testid$="-left"]').allTextContents();
  const sum = lefts.reduce((n, t) => n + Number(t.match(/\d+/)?.[0] ?? 0), 0), all = Number((await blank.page.getByTestId('rep-left').textContent().catch(() => '')).match(/\d+/)?.[0] ?? NaN);
  if (!(sum > 0) || sum !== all) blank.v(`UX-24.2: the heads' questions left add up to ${sum}, the line above them says ${all}`);
  await blank.ctx.close();
  // The view kept by the page before MODE3 is read once and kept as the others are (UX-24.5).
  const old = await open('/project-report/', { scheme: 'light', device: { 'report-mode': 'expert' } });
  await old.page.locator('[data-testid="mode-expert"][aria-pressed="true"]').waitFor({ timeout: 5000 }).catch(() => old.v('UX-24.5: a device that kept Professional before MODE3 opens in Simple'));
  const keys = await old.page.evaluate(() => [localStorage.getItem('report-mode'), localStorage.getItem('way:report')]);
  if (keys[0] !== null || keys[1] !== 'pro') old.v(`UX-24.5: the old key reads ${keys[0]} and way:report ${keys[1]}, want the old key gone and "pro"`);
  await old.ctx.close();
  // At 1440 px the same: Simple without Professional's boxes, the head in hand kept through the switch.
  const wide = await open('/project-report/', { scheme: 'light', draft: 'reportExample', width: 1440 });
  const wideAt = () => wide.page.locator('[data-builder]').getAttribute('data-at');
  if (await wide.page.locator('[data-pro]').count()) wide.v('UX-24.3, 1440 px: Simple shows Professional\'s boxes');
  await wide.page.getByTestId('rep-head-loan').click();
  await repPro(wide.page);
  if (await wideAt() !== 'loan' || !(await wide.page.locator('[data-pro]').count())) wide.v(`UX-24.5, 1440 px: Professional on at the loan shows ${await wideAt()}, with ${await wide.page.locator('[data-pro]').count()} of its boxes`);
  await layout(wide.page, wide.v, 'MODE3, the loan in Professional, 1440 px');
  await repSimple(wide.page);
  if (await wideAt() !== 'loan' || await wide.page.locator('[data-pro]').count()) wide.v(`UX-24.5, 1440 px: Simple on at the loan shows ${await wideAt()}`);
  await wide.ctx.close();
});

// Home (HOME1, Rahul's demo 7a; HOME3): the headline names the report, the DSCR, projections and the eligibility, the
// night band's the CMA, the schedule and the report, as plain words in full ink with no link (UX-20.2); seven tiles, each its tool's sample answer, each
// opening in place with one link to its tool and a close button outside any link; the closing band's sentence alone; the
// footer with no tool links (UX-7.3); no link opens a tool with a case (H-1 point 15). Rahul's cut line is gone (02-12-2026).
check('home-3', '/', async () => {
  const { ctx, page, v } = await open('/', { scheme: 'light' });
  const TOOLS = { report: '/project-report/', dscr: '/dscr/', cma: '/cma/', estimate: '/estimate/', projections: '/projections/', eligibility: '/eligibility/', schedule: '/repayment-schedule/' };
  const order = Object.keys(TOOLS);
  const phrases = (which) => page.locator(`[data-hl="${which}"] [data-to]`).evaluateAll((els) => els.map((a) => [a.dataset.to, a.closest('a')?.getAttribute('href') ?? null]));
  for (const [which, want] of [['hero', ['report', 'dscr', 'projections', 'eligibility']], ['night', ['cma', 'schedule', 'report']]]) {
    const got = await phrases(which);
    if (got.map(([id]) => id).join() !== want.join()) v(`home's ${which} headline names ${got.map(([id]) => id).join(', ') || 'nothing'}; want ${want.join(', ')}`);
    for (const [id, href] of got) if (href) v(`home's ${which} phrase for ${id} links ${href}; want plain words, no link (HOME3, UX-20.2)`);
    if (await page.locator(`[data-hl="${which}"] a`).count()) v(`home's ${which} headline holds a link; want plain words (HOME3, UX-20.2)`);
  }
  if (!(await page.locator('h1[data-hl="hero"]').count())) v('home\'s headline is not its h1');
  // The marks follow the scroll (Rahul's review 1, UX-4.1): nothing plays on landing, so at scroll 0 every --p is 0; the
  // hero's are whole by the time it has been scrolled most of a screen, and rewind to 0 on the way back. The headline
  // goes up the screen with the scroll, read at its pace, never pinned (UX-10).
  const marks = () => page.locator('[data-hl]').evaluateAll((els) => els.map((e) => getComputedStyle(e).getPropertyValue('--p').trim()));
  await page.waitForTimeout(600);
  const at0 = await marks();
  if (at0.some((x) => Number(x) !== 0)) v(`at scroll 0 home's headlines stand at --p ${at0.join(', ')}; want 0, nothing played on landing (UX-4.1)`);
  // No reading light (HOME3, UX-20.2, which took back UX-6.1's): every word stands in full ink, at scroll 0 and when
  // pointed at, and pointing at a phrase dims nothing. Each tool phrase ends on its tool's own object, tied to its last word (UX-6.4, reopened 02-12-2026: room opens
  // in the line with the reading head and the object lands in it; UX-10: each a different thing, never one shape in
  // seven colours). Rooms the head has not reached stand shut.
  const light = await page.locator('[data-hl="hero"] .w').evaluateAll((els) => els.map((e) => Number(getComputedStyle(e).opacity)));
  if (light.some((x) => x < 0.99)) v(`at scroll 0 a word of home's headline stands at opacity ${Math.min(...light)}; want every word in full ink (HOME3, UX-20.2)`);
  await page.locator('[data-hl="hero"] [data-to="dscr"]').hover();
  await page.waitForTimeout(400);
  const lit = await page.locator('[data-hl] .w').evaluateAll((els) => els.map((e) => [Number(getComputedStyle(e).opacity), getComputedStyle(e).color]));
  if (lit.some(([o]) => o < 0.99) || new Set(lit.map(([, c]) => c)).size > 2) v('pointing at a phrase of home\'s headline changes how its words look; want nothing to change (HOME3, UX-20.2)');
  await page.mouse.move(2, 400);
  const icons = await page.locator('[data-hl] [data-to]').evaluateAll((els) => els.map((a) => !!a.querySelector('.whitespace-nowrap > .w + .hl-room > svg.hl-obj > *')));
  if (icons.some((x) => !x)) v("a phrase in home's headlines lacks its tool's object, tied to its last word (UX-6.4)");
  const shapes = await page.locator('[data-hl="hero"] .hl-obj, [data-hl="night"] .hl-room:not([data-obj="report"]) .hl-obj').evaluateAll((els) => els.map((e) => e.innerHTML.replace(/(hero|night)-/g, '')));
  if (new Set(shapes).size !== shapes.length) v("two tools in home's headlines wear the same object; each is its own thing (UX-10)");
  const rooms = () => page.locator('[data-hl] .hl-room').evaluateAll((els) => els.map((r) => {
    const t = r.querySelector('.hl-obj'), cs = getComputedStyle(t), fs = parseFloat(getComputedStyle(r).fontSize);
    return { to: r.closest('[data-to]').dataset.to, hl: r.closest('[data-hl]').dataset.hl, open: r.getBoundingClientRect().width / fs, in: r.hasAttribute('data-in'), shown: Number(cs.opacity) };
  }));
  const shut = (await rooms()).filter((r) => r.hl === 'night' || r.to !== 'report');
  for (const r of shut) if (r.open > 0.02 || r.in) v(`at scroll 0 the ${r.hl} headline's ${r.to} object stands ${r.in ? 'in' : ''} with its room ${r.open.toFixed(2)} em open; want it shut till the reading head reaches it (UX-6.4)`);
  if (await page.locator('[data-hl] .pill').count()) v("home's headlines still carry pills between the words (UX-6.4)");
  // One light ground (UX-6.2): the closing band takes no navy in light mode; the report's tile is no marigold block (UX-6.5).
  const nightBg = await page.locator('[data-home="night"]').evaluate((e) => getComputedStyle(e).backgroundColor);
  if (!/rgba\(0, 0, 0, 0\)|transparent/.test(nightBg)) v(`home's closing band is ${nightBg} in light mode; want the page's own light ground (UX-6.2)`);
  const reportBg = await page.locator('a[data-tile="report"]').evaluate((e) => e.dataset.lookT);
  if (reportBg === 'marigold') v("the report's tile is a marigold block; marigold marks only what opens a tool (UX-6.5)");
  const top0 = await page.locator('[data-hl="hero"]').evaluate((e) => e.getBoundingClientRect().top);
  await page.evaluate(() => scrollTo(0, innerHeight * 0.7));
  await page.waitForTimeout(900);
  const rose = await page.locator('[data-hl="hero"]').evaluate((e, t) => (t - e.getBoundingClientRect().top) / (innerHeight * 0.7), top0);
  if (rose < 0.95) v(`scrolled most of a screen, home's headline has gone up only ${Math.round(rose * 100)}% of the scroll; want it read at the scroll's own pace, never pinned (UX-10)`);
  const down = await page.locator('[data-hl="hero"]').evaluate((e) => Number(getComputedStyle(e).getPropertyValue('--p')));
  if (down < 0.99) v(`scrolled most of a screen, home's headline marks stand at --p ${down}; want 1 once it has been scrolled most of a screen`);
  for (const r of (await rooms()).filter((x) => x.hl === 'hero')) if (r.open < 0.95 || !r.in || r.shown < 0.99) v(`scrolled most of a screen, the hero's ${r.to} object stands ${r.in ? 'in' : 'out'}, room ${r.open.toFixed(2)} em, opacity ${r.shown}; want its room open and the object in (UX-6.4)`);
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(900);
  const back = await marks();
  if (back.some((x) => Number(x) > 0.01)) v(`back at the top, home's headlines stand at --p ${back.join(', ')}; want 0, rewound with the scroll`);
  for (const r of (await rooms()).filter((x) => x.hl === 'hero' && x.to !== 'report')) if (r.open > 0.02 || r.in) v(`back at the top, the hero's ${r.to} object still stands ${r.in ? 'in' : ''} in a room ${r.open.toFixed(2)} em open; want it closed with the scroll (UX-6.4)`);
  // The name and the tools menu, one part on every page (UX-4.2, UX-4.4): "ganit" in the second colour in the top bar and
  // the footer; the menu lists the seven in the tiles' order, each with its chip.
  if ((await page.locator('header [data-logo] .logo-g, footer [data-logo] .logo-g').count()) < 2) v('the name lacks "ganit" in its second colour in the top bar or the footer (UX-4.2)');
  // The name's turn (HOME3, UX-20.3): "ganit" never moves, अर्थ fills Artha's width (within 3%) with its mark above whole
  // inside the box, and pointing at the name holds the word on show, never turns it.
  const name = () => page.locator('header [data-logo]').evaluate((a) => {
    const r = (s) => a.querySelector(s).getBoundingClientRect(), box = r('.logo-a');
    return { g: r('.logo-g').left, en: r('[lang="en"]').width, hi: r('[lang="hi"]').width, top: r('[lang="hi"]').top - box.top, hiOn: a.hasAttribute('data-hi') };
  });
  await page.evaluate(() => document.fonts.ready);
  const n0 = await name();
  await page.evaluate(() => document.querySelectorAll('[data-logo]').forEach((a) => a.toggleAttribute('data-hi')));
  await page.waitForTimeout(800);
  const n1 = await name();
  await page.evaluate(() => document.querySelectorAll('[data-logo]').forEach((a) => a.toggleAttribute('data-hi')));
  await page.waitForTimeout(800);
  if (Math.abs(n1.g - n0.g) > 0.5) v(`"ganit" moves ${(n1.g - n0.g).toFixed(1)} px as the name turns; want it still (HOME3, UX-20.3)`);
  if (Math.abs(n0.hi / n0.en - 1) > 0.03) v(`अर्थ is ${Math.round((n0.hi / n0.en) * 100)}% of Artha's width; want it to fill Artha's space (HOME3, UX-20.3)`);
  if ((n0.hiOn ? n0 : n1).top < 0) v('अर्थ stands above its box, its mark cut; want it whole (HOME3)');
  await page.locator('header [data-logo]').hover();
  await page.waitForTimeout(900);
  if ((await name()).hiOn !== n0.hiOn) v('pointing at the name turns it; want it held on the word on show (HOME3, UX-20.3)');
  await page.mouse.move(2, 400);
  const menu = await page.locator('[data-testid="menu"] a').evaluateAll((els) => els.map((a) => (a.querySelector('.tool-chip svg') ? '' : '!') + a.getAttribute('href')));
  if (menu.join() !== order.map((id) => TOOLS[id]).join()) v(`the tools menu lists ${menu.join(', ')}; want the seven in the tiles' order, each with its chip (UX-4.4)`);
  const body = (await page.locator('main').innerText()).replace(/\s+/g, ' ');
  if (/No sign-up|stay in your browser/i.test(body)) v('home still says "Free. No sign-up. Your figures stay in your browser" (Rahul, 02-12-2026: remove it)');
  if (body.includes('Understand your business')) v('home still shows the line under its headline, which the closing sentence says better (Rahul, UX-7.2)');
  const tiles = await page.locator('a[data-tile]').evaluateAll((els) => els.map((a) => [a.dataset.tile, a.getAttribute('href'), a.querySelector('[data-fig]')?.textContent?.replace(/\s+/g, ' ').trim() ?? '']));
  if (tiles.map(([id]) => id).join() !== order.join()) v(`home shows the tiles ${tiles.map(([id]) => id).join(', ')}; want ${order.join(', ')}`);
  for (const [id, href, f] of tiles) {
    if (href !== TOOLS[id]) v(`home's ${id} tile links ${href}; want ${TOOLS[id]}`);
    if (!/^(about )?(₹[\d.,]+|[\d.]+%?)( (lakh|crore|a year|×))?$/.test(f.replace(/×$/, ' ×'))) v(`home's ${id} tile shows "${f}"; want one figure, its sample's answer`);
  }
  // The bottom, no repeats (Rahul's review 4, UX-7.3): the closing band is its sentence alone, no row of tool buttons;
  // the footer links no tool and no "All tools" (the top bar's menu does), and shows the name once, small.
  if (await page.locator('[data-tool-button], [data-night] ul').count()) v("home's closing band still lists the tools as buttons under its sentence (UX-7.3)");
  if ((await page.locator('footer [data-all-tools]').count()) || (await page.locator(Object.values(TOOLS).map((h) => `footer a[href="${h}"]`).join()).count())) v('the footer links the tools; the top bar\'s menu does that (UX-7.3)');
  if ((await page.locator('footer [data-logo]').count()) !== 1) v('the footer shows the name more or less than once (UX-7.3)');
  if (await page.locator('a[href*="?case="]').count()) v('a link on home opens a tool with a case; each opens empty (H-1 point 15)');
  // A tile opens in place: it stays where it is, marked open, and its panel shows under its row (Rahul's review 6,
  // UX-16.4: no hole, no lone tile), all seven with their drawing and no video (UX-16.5); focus goes in; one link, to
  // its tool; the close button sits in no link; Escape closes it and focus comes back to the tile.
  for (const [how, click, id] of [['tile', 'a[data-tile="cma"]', 'cma']]) {
    await page.locator(click).click();
    const panel = page.locator(`[data-panel="${id}"]`);
    await panel.waitFor({ state: 'visible', timeout: 3000 }).catch(() => v(`a click on home's ${id} ${how} does not open it in place`));
    const s = await panel.evaluate((p) => ({ links: [...p.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')), nested: !!p.querySelector('a [data-close], [data-close] a'), focus: p.contains(document.activeElement), video: !!p.querySelector('video'), tile: (() => { const t = document.querySelector(`[data-tile="${p.dataset.panel}"]`); return !!t && !t.hidden && t.getAttribute('aria-expanded') === 'true' && t.getBoundingClientRect().bottom <= p.getBoundingClientRect().top + 1; })() }));
    if (s.links.join() !== TOOLS[id]) v(`home's open ${id} tile links ${s.links.join(', ') || 'nothing'}; want one link, to ${TOOLS[id]}`);
    if (s.nested) v(`home's open ${id} tile nests its close button in a link`);
    if (!s.focus) v(`opening home's ${id} ${how} leaves focus outside the open tile`);
    if (!s.tile) v(`home's ${id} tile does not stay in its place, marked open, above its open panel (UX-16.4)`);
    if (s.video) v(`home's open ${id} tile shows a video; all seven show their drawing (UX-16.5)`);
    if (/click again/i.test(await panel.innerText())) v(`home's open ${id} tile says "Click again"`);
    await page.keyboard.press('Escape');
    await panel.waitFor({ state: 'hidden', timeout: 3000 }).catch(() => v(`Escape does not close home's open ${id} tile`));
    await page.waitForTimeout(300);
    if (how === 'tile' && !(await page.evaluate((i) => document.activeElement?.getAttribute('data-tile') === i, id))) v(`closing home's ${id} tile does not bring focus back to it`);
  }
  await ctx.close();
});
// Under reduced motion (and without scripts) home stands finished: each headline's marks drawn whole (--p 1), each film on
// its last frame (--fp 1), nothing scrubbed back.
check('home-4', '/', async () => {
  const { ctx, page, v } = await open('/', { scheme: 'dark' });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload({ waitUntil: 'networkidle' });
  const p = await page.locator('[data-hl]').evaluateAll((els) => els.map((e) => getComputedStyle(e).getPropertyValue('--p').trim()));
  if (p.some((x) => x !== '1')) v(`under reduced motion home's headlines stand at --p ${p.join(', ')}; want 1, the marks whole`);
  const fp = await page.locator('[data-f]').evaluateAll((els) => els.map((e) => getComputedStyle(e).getPropertyValue('--fp').trim() || '1'));
  if (fp.some((x) => x !== '1')) v(`under reduced motion a film on home stands at --fp ${fp.find((x) => x !== '1')}; want its last frame`);
  const still = await page.locator('[data-hl] .hl-room').evaluateAll((els) => els.map((r) => { const t = getComputedStyle(r.querySelector('.hl-obj')); return [r.closest('[data-to]').dataset.to, r.getBoundingClientRect().width > 0.5 * parseFloat(getComputedStyle(r).fontSize) && Number(t.opacity) === 1 && t.transform === 'none']; }));
  for (const [to, ok] of still) if (!ok) v(`under reduced motion home's ${to} object is not whole and still in its room (UX-6.4)`);
  await ctx.close();
});
// EMPTY1 (Rahul, 26-11-2026): every tool opens empty: no field holds a value, no example on the page, even from an old
// ?case=home link. Home's cases come back as a saved draft and give the same answers (DSCR's case S: tests/home-story.test.ts).
checkAll('empty-1', null, async () => {
for (const path of ['/dscr/', '/project-report/', '/estimate/', '/cma/'].filter((p) => touched('/') || touched(p))) {
  const { ctx, page, v } = await open(`${path}?case=home`, { scheme: 'light' });
  const filled = await page.evaluate(() => [...document.querySelectorAll('input:not([type=radio]):not([type=checkbox]):not([type=range]):not([type=hidden]), textarea')]
    .filter((x) => x.value.trim()).map((x) => x.id || x.name).slice(0, 3));
  if (filled.length) v(`EMPTY1: opens with ${filled.join(', ')} filled; every tool opens empty`);
  if (await page.locator('[data-testid$="-example"], [data-testid$="intro-example"], [data-testid="home-case"]').count()) v('EMPTY1: an example still shows on opening');
  await ctx.close();
}
});
checkAll('empty-2', null, async () => {
for (const [path, draft, id, want, step] of [['/estimate/', 'estimateHome', 'est-verdict', /A Standard renovation: about ₹[\d.]+ lakh/, 'the Pune flat'],
  ['/project-report/', 'reportHome', 'rep-answer-bar', /^Does not work yet: [^·]+$/, 'case R at 70 lakh of sales, every question answered'], ['/cma/', 'cmaHome', 'cma-left', 'All questions answered', 'case W']]
  .filter(([path]) => touched('/') || touched(path))) {
  const { ctx, page, v } = await open(path, { scheme: 'light', draft });
  if (path === "/estimate/") await page.getByTestId("mode-pro").click(); // NEW4: the figures stand in Professional
  if (path === '/cma/') await toPro(page); // MODE4c: the count stands in both ways; Professional's is the stricter
  if (path === '/project-report/') await repTo(page, 'check'); // FLOW3: the answer stands at the end, on Your report
  await expectText(page, v, id, want, `${step}, a saved draft`);
  await ctx.close();
}
});
// OR11a (D-UX-245): case R all answered. The status counts only questions with a box, the check is a step of its own,
// and cash running out joins the verdict.
check('report-9', '/project-report/', async () => {
  const { ctx, page, v } = await open('/project-report/', { scheme: 'light', draft: 'reportHome' });
  // RC-2: a red answer leads to its way forward: on Your report (the answer at the end, FLOW3) its link lands on Make it work, with the focus.
  await repTo(page, 'check');
  await page.getByTestId('rep-to-work').click();
  // The check opens, scrolls and then takes the focus: wait for it up to 3 s, since a loaded machine is slower than 400 ms.
  for (let i = 0; i < 30 && await page.evaluate(() => document.activeElement?.id) !== 'make-it-work'; i++) await page.waitForTimeout(100);
  if (await page.evaluate(() => document.activeElement?.id) !== 'make-it-work') v('RC-2: "See the ways to make it work" does not land on Make it work');
  await repTo(page, 'check');
  if (await page.getByTestId('rep-status').count()) v('CHECK1: every question answered, and the Check step still counts them');
  await expectText(page, v, 'rep-to-work', 'See the ways to make it work', 'CHECK1: the answer leads to the ways');
  await expectFigures(page, v, 'rep-misses-work', '… short …', 'OR11a: cash running out in the verdict');
  // Rahul's review of NEW2: on the Check step one way on (no "See the report", no More options), and the pages locked by
  // default: the first real, the rest blank, the statements not on the screen even once confirmed (?paper=open shows them).
  if (await page.getByTestId('rep-peek').count()) v('NEW2 review: "See the report" still stands on the Check step');
  // Read in place: the stepped page's isVisible would first walk to the step that holds it (scripts/stepped.mjs).
  if (await page.evaluate(() => !!document.getElementById('more-options')?.checkVisibility())) v('NEW2 review: More options still shows on the Check step');
  if (await page.getByTestId('rep-confirm').textContent() !== 'These are right') v('NEW2 review: the confirm is not "These are right"');
  // Rahul, 15-11-2026: the way to the report from anywhere on the check, the bar's own button, which finds the confirm
  // by the download before it and the download after; What if reads the plan "as planned"; the sliders are always there.
  await page.getByTestId('rep-get').click();
  if (await page.evaluate(() => document.activeElement?.dataset.testid) !== 'rep-confirm') v('the bar\'s "Get the report" does not lead to the confirm (Rahul, 15-11-2026)');
  if (!/^As planned/.test(await page.getByTestId('rep-whatif-typed').locator('[data-case-label]').textContent())) v('What if: the first row is not the plan "as planned" (Rahul, 15-11-2026)');
  if (!(await page.getByTestId('rep-sliders').count())) v('Fine-tune it yourself is missing (Rahul, 15-11-2026: always there)');
  // A scenario's name refuses an ID number as every box of words does (IDS1, D-BIZ-39 point 7): said under the box, never
  // the sheet's title; Done with no lever set keeps nothing (SUBS4). Cases of your own sit in a fold of Fine-tune (CHECK2).
  await openTune(page, 'rep-own');
  await page.getByTestId('scenario-add').first().click();
  await page.locator('#fld-sc-name').fill('PAN ABCDE1234F');
  await expectText(page, v, 'fld-sc-name-said', 'A PAN, GSTIN, Udyam or Aadhaar number is not kept or printed here. Leave the number out.', "a PAN in a scenario's name");
  if ((await page.getByTestId('scenario-sheet').textContent())?.includes('ABCDE1234F')) v("a scenario's sheet shows a PAN typed as its name (IDS1)");
  await page.getByTestId('scenario-done').click();
  if (await page.locator('[data-testid="scenario-sc1"]').count()) v('a scenario with no lever set was kept (SUBS4)');
  // O20's walk (30-11-2026): Done pressed straight from a box that cannot be read, at 390×844. Leaving the box marked it,
  // the words pushed Done down between press and release, and the press did nothing.
  await page.getByTestId('scenario-add').first().click();
  await page.locator('#fld-sc-ratePct').fill('abc');
  await page.getByTestId('scenario-done').click();
  for (let i = 0; i < 10 && await page.evaluate(() => document.activeElement?.id) !== 'fld-sc-ratePct'; i++) await page.waitForTimeout(100);
  if (await page.evaluate(() => document.activeElement?.id) !== 'fld-sc-ratePct' || !(await page.getByTestId('fld-sc-ratePct-said').count())) v('Done pressed from a rate of "abc" did not mark it and go to it (O20, 30-11-2026)');
  await page.locator('#fld-sc-ratePct').fill('');
  await page.getByTestId('scenario-done').click();
  if (await page.locator('[data-testid="scenario-sc1"]').count()) v('a scenario with its one bad box cleared was kept (O20, 30-11-2026)');
  // O17's walk (30-11-2026): a rate that cannot be read is marked under its box once left, and Done waits for it; closed,
  // the scenario stays, its card and its line on the bars saying what to fix. A name of 80 letters with no space keeps 40
  // and stays inside its card, its line and the sheet, at 390 and 1440.
  await page.getByTestId('scenario-add').first().click();
  await page.locator('#fld-sc-ratePct').fill('abc');
  await page.locator('#fld-sc-name').focus();
  await expectText(page, v, 'fld-sc-ratePct-said', 'Type the rate as a number, as 11.', 'a rate of "abc" in a scenario (O17; says it needs a number, O21 W6)');
  if (await page.locator('#fld-sc-ratePct').getAttribute('aria-invalid') !== 'true') v('a scenario\'s rate of "abc" is not marked invalid (O17)');
  await page.getByTestId('scenario-done').click();
  // The box takes the focus a frame on, once its words are drawn (O20's walk, 30-11-2026).
  for (let i = 0; i < 10 && await page.evaluate(() => document.activeElement?.id) !== 'fld-sc-ratePct'; i++) await page.waitForTimeout(100);
  if (!(await page.getByTestId('scenario-sheet').isVisible()) || await page.evaluate(() => document.activeElement?.id) !== 'fld-sc-ratePct') v('Done kept a scenario whose rate cannot be read, or did not go to the rate (O17)');
  await page.getByTestId('scenario-sheet-close').click();
  await expectText(page, v, 'scenario-sc1-fix', 'Needs a fix', 'a scenario kept with a rate of "abc" (O17)');
  const fixLine = page.getByTestId('scenario-line-sc1');
  if (!(await fixLine.count()) || (await fixLine.getAttribute('data-pending')) === null || !(await fixLine.textContent())?.includes('Needs a fix: Rate')) v('a scenario with a rate to fix dropped from the bars, or its line does not say what to fix (O17)');
  await page.getByTestId('scenario-change-sc1').click();
  await page.locator('#fld-sc-ratePct').fill('11');
  await page.locator('#fld-sc-name').fill('W'.repeat(80));
  if ((await page.locator('#fld-sc-name').inputValue()).length !== 40) v("a scenario's name takes more than 40 letters (O17)");
  const shut = await page.getByTestId('scenario-sheet-close').boundingBox();
  if (!shut || shut.x + shut.width > 390) v("a long scenario name pushes the sheet's close button off a phone (O17)");
  // The marigold edge down the sheet's side (D-UX-405: Rahul, 01-12-2026, "Keep yellow edge"), and its head pinned (O19's walk): on a short phone,
  // the sheet scrolled to its foot to type in the lowest box, × stays on screen.
  if (!(await page.getByTestId('scenario-sheet').evaluate((el) => getComputedStyle(el).boxShadow)).includes('inset')) v('the sheet has lost its marigold edge (D-UX-405, Rahul: "Keep yellow edge")');
  await page.setViewportSize({ width: 390, height: 520 });
  await page.locator('#fld-sc-costsPct').focus();
  // The sheet glides to the new height (820 to 496 px tall here, a few hundred ms): measured mid-glide, × read -45 though
  // it settles at 39. Wait for the sheet to fit the screen; one that never fits is said.
  const fits = await page.waitForFunction(() => {
    const r = document.querySelector('[data-testid="scenario-sheet"]').getBoundingClientRect();
    return r.top >= 0 && r.bottom <= innerHeight + 1;
  }, null, { timeout: 3000 }).then(() => true, () => false);
  if (!fits) v('the sheet runs off a 390 × 520 phone (O19)');
  await page.getByTestId('scenario-sheet').evaluate((el) => { el.scrollTop = el.scrollHeight; });
  const [pinned, sheetTop, scrolled] = await page.evaluate(() => {
    const d = document.querySelector('[data-testid="scenario-sheet"]');
    return [document.querySelector('[data-testid="scenario-sheet-close"]').getBoundingClientRect().top, d.getBoundingClientRect().top, d.scrollTop];
  });
  if (!scrolled) v('the sheet did not scroll on a 390 × 520 phone, so its pinned head was not tried (O19)');
  else if (pinned < sheetTop || pinned < 0) v(`the sheet's × scrolls away with the boxes (O19): its top at ${Math.round(pinned)}, the sheet's at ${Math.round(sheetTop)}`);
  // Costs 60% higher put the materials past the sales: the engine refuses, and the Costs box is marked, never the plan,
  // with no limit worked (O19's review, point 1).
  await page.locator('#fld-sc-costsPct').fill('60');
  await page.locator('#fld-sc-name').focus();
  await expectText(page, v, 'fld-sc-costsPct-said', 'Type a smaller rise: at this one materials and other variable costs reach the sales.', 'costs 60% higher in a scenario (O19)');
  if (/limit/i.test(await page.getByTestId('scenario-reading').textContent())) v('a scenario the engine refuses still shows a limit (O19)');
  await page.locator('#fld-sc-costsPct').fill('');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByTestId('scenario-done').click();
  const spill = () => page.evaluate(() => [...document.querySelectorAll('[data-testid="scenario-sc1"], [data-testid="scenario-line-sc1"]')]
    .filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => `${el.dataset.testid} ${el.scrollWidth}/${el.clientWidth}`));
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    const out = await spill();
    if (out.length) v(`a scenario named with 80 letters runs out of its card at ${width} px (O17): ${out.join(', ')}`);
    // The name on the bars keeps one line, an ellipsis past its room, the whole name on hover (O19's walk).
    const [style, lines, title] = await page.locator('[data-testid="scenario-line-sc1"] [data-case-label]').evaluate((el) => {
      const c = getComputedStyle(el);
      return [`${c.whiteSpace} ${c.textOverflow}`, Math.round(el.getBoundingClientRect().height / parseFloat(c.lineHeight)), el.getAttribute('title')];
    });
    if (style !== 'nowrap ellipsis' || lines > 1 || title !== 'W'.repeat(40)) v(`a long name on the bars at ${width} px is not one line with an ellipsis and its whole name on hover (O19): ${style}, ${lines} lines`);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  if (await page.getByTestId('scenario-sc1-fix').count()) v('a scenario still says it needs a fix once its rate reads (O17)');
  await page.getByTestId('scenario-change-sc1').click();
  await page.getByTestId('scenario-sheet-remove').click();
  await confirmReport(page, v, 'NEW2 review, home');
  if (await page.getByTestId('rep-get').textContent() !== 'Download') v('the bar\'s button does not read "Download" once confirmed');
  if (await page.getByTestId('rep-pl').count()) v('NEW2 review: the statements show on the screen while the pages are locked');
  await page.setViewportSize({ width: 1280, height: 900 });
  // The rail stands clear of the bar on a laptop (Rahul's desktop notes, 15-11-2026: the outline ran under the bar; FLOW3).
  const [panel, bar] = await page.evaluate(() => [document.querySelector('.builder-rail').getBoundingClientRect().toJSON(), document.querySelector('[data-builder-bar]').getBoundingClientRect().toJSON()]);
  if (bar.right > panel.left + 1 && bar.top < panel.bottom) v(`the bar runs ${Math.round(bar.right - panel.left)} px under the case rail on the check at 1280 × 900`);
  for (const t of (await page.evaluate(audit)).joined) v(`the check at 1280 px: words run together: ${t}`);
  await page.getByTestId('rep-sample').click();
  await page.locator('dialog[open] [data-testid="rep-paper"]').waitFor({ timeout: 5000 }).catch(() => v('NEW2 review: the report sample on the check does not open the paper'));
  const sheets = await page.locator('dialog[open] [data-testid="rep-paper"] .sheet').count(), blank = await page.locator('dialog[open] [data-locked-sheet]').count();
  if (sheets < 5 || blank !== sheets - 3) v(`the locked paper shows ${sheets - blank} of ${sheets} pages, want the first three (Rahul's review, 16-11-2026)`);
  // The sample's third page, at a glance, quotes the profit and the DSCR (Rahul's review, 16-11-2026); the balance sheet stays locked.
  if (/Total assets|Total liabilities/.test(await page.getByTestId('rep-paper').textContent())) v('NEW2 review: the locked paper still holds the statements');
  await page.getByTestId('rep-peek-close').click();
  await repTo(page, 'words');
  await expectText(page, v, 'rep-locked', /^Pages 1 to 3 show here\. The other \d+ open with the download\.$/, 'NEW2 review: the pages locked by default');
  await ctx.close();
});
// BUILD1 (D-UX-340 to D-UX-342): the builder. Six steps on the progress line and one shown; Next and Back walk them and
// the step's heading takes the focus; what is typed shows on the paper, marked a draft; the answers and the step come
// back after a reload, saved on the device (D-UX-341); the worked example passes every check (D-UX-342); Clear all
// empties the device's copy.
check('report-10', '/project-report/', async () => {
  const { ctx, page, v } = await open('/project-report/', { scheme: 'light' });
  // A step tapped on the bar's sheet moves a frame after it closes (CaseRail): read once the steps settle.
  const shown = async () => { await page.waitForTimeout(150); return page.evaluate(() => [...document.querySelectorAll('[data-step]')].filter((x) => !x.hidden).map((x) => x.dataset.step).join()); };
  const kept = () => page.evaluate(() => [localStorage.getItem('draft:report:v1') !== null, sessionStorage.getItem('draft:report:v1') !== null, localStorage.getItem('report-step')]);
  const names = await page.locator('[data-steps] button').allTextContents();
  if (await shown() !== 'project' || (await page.locator('[data-builder]').getAttribute('data-at')) !== 'project') v(`FLOW3: the page opens on ${await shown()}, want the project alone`);
  if (await page.getByTestId('rep-back').count()) v('BUILD1: Back shows on the first step');
  // Ledger UX-24.1 and .2 (they take the place of UX-18.1's Back at the top left to the first screen): no first screen
  // stands behind the form, so the first head has no Back at the top either; the rail above the form leads to any head
  // and back to the first, as Back did.
  if (await page.locator('[data-testid="rep-back-top"], [data-testid^="rep-door"]').count()) v('UX-24.1: the first head still offers a way back to a first screen');
  await page.getByTestId('rep-head-sales').click();
  if (await shown() !== 'sales') v(`UX-24.2: the rail's sales button shows ${await shown()}`);
  await page.getByTestId('rep-head-project').click();
  if (await shown() !== 'project') v(`UX-24.2: the rail's first step shows ${await shown()}`);
  await page.getByTestId('rep-head-words').click();   // POL7: the cover's facts are asked with the write-up
  await leave(page, 'field=Business’s name', 'Meera Foods');
  await page.getByTestId('rep-peek').click();
  await expectText(page, v, 'rep-thumbs', /Meera Foods/, 'BUILD1, the name typed on the pages');
  await expectText(page, v, 'rep-thumbs', /Draft/, 'BUILD1, the pages marked a draft before the check');
  await page.getByTestId('rep-peek-close').click();
  // FLOW3 (walk-and-space, repeat 2): Continue names the step's empty boxes first, one tap to each; a second press carries on.
  await page.getByTestId('rep-head-cost').click();
  await page.getByTestId('rep-next').click();
  if (await shown() !== 'cost' || !(await page.getByTestId('rep-empty').count())) v(`FLOW3: Continue on an empty cost step shows ${await shown()}, with ${await page.getByTestId('rep-empty').count()} list of the empty boxes`);
  if ((await page.getByTestId('rep-next').textContent()) !== 'Carry on anyway') v(`FLOW3: after the empty boxes are named, Continue reads ${await page.getByTestId('rep-next').textContent()}`);
  await page.getByTestId('rep-next').click();
  await page.waitForFunction(() => document.activeElement?.id === 'step-loan-h', null, { timeout: 5000 }).catch(() => v('BUILD1: Continue does not take the focus to the next step\'s heading'));
  if (await shown() !== 'loan') v(`FLOW3: Carry on anyway from the cost shows ${await shown()}`);
  await page.getByTestId('rep-back').click();
  if (await shown() !== 'cost') v(`BUILD1: Back from the loan shows ${await shown()}`);
  await repTo(page, 'loan');
  await page.reload({ waitUntil: 'networkidle' });
  await carryOn(page); // MODE2: the kept draft waits on its card, and Carry on opens the step left
  await page.waitForFunction(() => document.querySelector('#fld-rep-name')?.value === 'Meera Foods', null, { timeout: 5000 }).catch(() => v('D-UX-341: a reload lost the report\'s answers'));
  if (await shown() !== 'loan') v(`D-UX-341: a reload opens on ${await shown()}, want the loan, the step left`);
  if (JSON.stringify(await kept()) !== '[true,false,"loan"]') v(`D-UX-341: the device keeps ${JSON.stringify(await kept())}, want the draft on the device, none in the tab, the step`);
  await ctx.close();
});
// D-UX-342: the report's worked example, put back as a saved draft (EMPTY1), passes every check; Clear all empties the device.
check('report-11', '/project-report/', async () => {
  const { ctx, page, v } = await open('/project-report/', { scheme: 'light', draft: 'reportExample' });
  const kept = () => page.evaluate(() => localStorage.getItem('draft:report:v1') !== null);
  await repTo(page, 'check');
  await expectText(page, v, 'rep-verdict', /./, 'D-UX-342, the worked example\'s verdict');
  if (await page.getByTestId('rep-misses').count()) v('D-UX-342: the worked example misses a check');
  await expectFigures(page, v, 'rep-reading', '… 2.31 …', 'D-UX-342, the example\'s lowest DSCR beside the questions');
  await page.getByTestId('rep-clear').click();
  if (await kept()) v('D-UX-341: Clear all leaves the answers on the device');
  // Ledger UX-24.1 (it takes the place of UX-8.4's first screen after Clear): the reader is left on the form, at its
  // first head, blank.
  await page.waitForFunction(() => document.querySelector('[data-builder]')?.getAttribute('data-at') === 'project' && document.querySelector('#fld-rep-name')?.value === '', null, { timeout: 5000 })
    .catch(() => v('UX-24.1: Clear all does not leave the reader on the form\'s first head, blank'));
  if (await page.locator('[data-testid^="rep-door"], [data-testid="ask"]').count()) v('UX-24.1: Clear all leads to a first screen');
  await ctx.close();
});
// UX-30.1 (in place of MODE4b's verdict beside the form): on a desktop too the verdict has its own page, the rail's last
// stop, first on it; a head before it asks its questions alone.
check('estimate-7', '/estimate/', async () => {
  const { ctx, page, v } = await open('/estimate/', { scheme: 'light', draft: 'estimateHome' });
  await page.setViewportSize({ width: 1280, height: 900 });
  // On a desktop the download stands beside the verdict, after it in reading order (UX-30.1); the column below runs in turn.
  await verdictPage(page, v, 'est', 'finish', 'cost', ['reading', 'est-levels'], 'the estimate, a saved draft, 1280 px');
  const beside = await page.evaluate(() => { const r = document.querySelector('[data-testid="reading"]')?.getBoundingClientRect(), d = document.getElementById('est-download')?.getBoundingClientRect();
    return !!r && !!d && d.left >= r.right - 1 && d.top < innerHeight; });
  if (!beside) v('UX-30.1, the estimate, a saved draft, 1280 px: the download is not beside the verdict on the first screen');
  await layout(page, v, 'the estimate\'s Cost page, 1280 px');
  await ctx.close();
});
// MODE4c (ledger UX-24): case W all answered. The CMA is one form in heads, the answer the last; the answer bar, its sheet
// and its rail went with the views (UXR5 retired on purpose). A kept draft with nothing left opens at the answer, never
// scrolled; a link to a box in a hidden head opens the head and lands on the box; a box only Professional shows turns it on.
check('cma-1', '/cma/', async () => {
  const { ctx, page, v } = await open('/cma/', { scheme: 'dark', draft: 'cmaHome' });
  await page.getByTestId('report').waitFor();
  await expectText(page, v, 'cma-left', 'All questions answered', 'MODE4c: case W, a saved draft, in Simple');
  if (await page.locator('[data-testid="cma-answer-bar"], [data-testid="cma-rail"], [data-testid="start"], [data-testid="start-pro"], [data-testid="to-pro"], [data-testid="pro"]').count()) v('MODE4c: the answer bar, its rail, a way in or the old Professional view is still drawn');
  for (let i = 0; i < 30 && await page.locator('[data-step="check"]').isHidden(); i++) await page.waitForTimeout(100);
  if (await page.locator('[data-step="check"]').isHidden()) v('MODE4c: case W, every question answered, does not open at the answer');
  if (await page.evaluate(() => scrollY) > 0) v('MODE4c: a kept draft scrolls the page on opening (smooth-flow 1)');
  await layout(page, v, 'MODE4c: the CMA\'s answer, case W, 390 px, dark');
  await tap(page, 'cma-assumed');
  await page.locator('[data-testid="cma-assumed"] a[href="#fld-cma-quasi"]').click();
  await page.waitForFunction(() => document.activeElement?.id === 'fld-cma-quasi', null, { timeout: 5000 }).catch(() => v('MODE4c: a link to the promoters\' loans does not open the limit head and land on its box'));
  if (await page.getByTestId('report').getAttribute('data-mode') !== 'pro') v('MODE4c: a box only Professional shows did not turn Professional on');
  if (await page.locator('[data-step="limit"]').isHidden()) v('MODE4c: the promoters\' loans\' head is still hidden');
  await page.setViewportSize({ width: 1440, height: 900 });
  await layout(page, v, 'MODE4c: the CMA\'s limit head in Professional, 1440 px, dark');
  await ctx.close();
});

// Projections (PROJ1), fictional cases P and Q of tests/proj-cases.ts, worked by hand in tests/projections.test.ts: P's
// audited 2025-26 books, run by its proprietor, 2.16 crore expected this year and 10% after give the limit for 2027-28 of
// 32,29,086 and meet every benchmark; Q, the same business as a firm on thin capital and 58 lakh of bank borrowing, its
// books not audited (two years, typed both), misses
// the current ratio and TOL/TNW, needs funds beyond the limit, and meets all with 6,79,510 of capital, its limit
// 48,40,000. Four questions on the default path: Rahul's three (27-11-2026) and who runs the business, which sets the tax
// (PROJ1b, approved by the orchestrator; the load baseline 28 kept).
check('projections-1', '/projections/', async () => {
  const { ctx, page, v } = await open('/projections/', { scheme: 'light' });
  const P = PROJ_P;
  const Q = { wcInterest: 580000, tax: 307500, drawings: 645750, capital: 500000, reserves: 300000, promoterLoans: 200000, bankWc: 5800000, cash: 500000 };
  // Case Q's books are not audited: the year before as well, as tests/proj-cases.ts holds it (its rates read both years).
  const QB = { sales: 18500000, otherIncome: 45000, materials: 12025000, otherDirect: 1850000, employees: 1300000, sga: 950000,
    depreciation: 700000, wcInterest: 540000, tlInterest: 280000, tax: 225000, drawings: 472500, capital: 500000, reserves: 23250,
    promoterLoans: 200000, termLoans: 2800000, tlDue12: 400000, bankWc: 5400000, creditors: 2000000, otherCl: 380000, netBlock: 4000000,
    nonCurrent: 100000, stock: 3100000, debtors: 3300000, cash: 53250, otherCa: 750000 };
  if (await page.getByTestId('proj-verdict').count() || await page.getByTestId('proj-limit').count()) v('PROJ1: a limit or verdict shows before the books are in');
  // Case P's path is shared with the design review (projectionsP); the checks between its steps read the page it leaves.
  await projectionsP(page, leave, {
    books: () => expectFigures(page, v, 'proj-balance-last', '1,15,00,000', 'PROJ1: case P\'s books balance'),
    growth: async () => { if (await page.getByTestId('proj-limit').count()) v('PROJ1b: a limit shows before who runs the business is chosen (it sets the tax)'); },
  });
  await ceiling(page, v, 4, 'PROJ1: the projections');
  await expectFigures(page, v, 'proj-limit', '32,29,086', 'PROJ1: case P\'s limit for 2027-28');
  if (!(await page.getByTestId('proj-verdict').count())) v('PROJ1: case P meets every benchmark, but no verdict says so');
  await layout(page, v, 'PROJ1: case P, 390 px');
  await page.getByText('Not audited yet', { exact: true }).click();
  for (const [h, x] of Object.entries(QB)) await leave(page, `#fld-proj-before-${h}`, String(x));
  for (const [h, x] of Object.entries(Q)) await leave(page, `#fld-proj-last-${h}`, String(x));
  await leave(page, '#fld-proj-est', '');
  await page.getByText('Partnership firm or LLP', { exact: true }).click();
  await expectFigures(page, v, 'proj-limit', '48,40,000', 'PROJ1: case Q\'s limit for 2027-28');
  if (!(await page.getByTestId('proj-misses').count())) v('PROJ1: case Q misses two benchmarks, but the verdict does not say so');
  await expectFigures(page, v, 'proj-gap', '… 2027-28 … 6,53,683 …', 'PROJ1b: case Q\'s funds to find beyond the limit, never borrowed');
  // MEND1d: the check's count and cause (TOL/TNW's net worth short, worked twice in tests/mend-proj.test.ts), the plan.
  await expectFigures(page, v, 'proj-mend-count', '2 8 …', 'MEND1d: case Q misses 2 of the 8 benchmarks read');
  await expectFigures(page, v, 'proj-mend-cause', '… 2026-27 … 9.61 … 6.00 … 6,79,510 …', 'MEND1d: case Q\'s cause, TOL/TNW\'s net worth short');
  // UX-41.1: the cause a ledger, the short on its own row, never an equation in a sentence.
  await expectFigures(page, v, 'proj-mend-short', '… 6,79,510', 'UX-41.1: case Q\'s short on its own row');
  await expectFigures(page, v, 'option-capitalIn', '… 6,79,510 …', 'PROJ1: case Q\'s capital, worked in closed form');
  await page.getByTestId('proj-lock-money').click().catch(() => v('MEND1d: no lock "I cannot bring more money" on the projections'));
  if (await page.getByTestId('option-capitalIn').count()) v('MEND1d: the money held, more capital is still offered');
  if (!(await page.getByTestId('proj-mend-none').count())) v('MEND1d: the money held, the check does not say no plan is left');
  await page.getByTestId('proj-lock-money').click().catch(() => {});
  await page.getByTestId('use-capitalIn').click();
  if (!(await page.getByTestId('proj-verdict').count())) v('PROJ1: the capital used, case Q still misses');
  await expectFigures(page, v, 'proj-used', '6,79,510', 'PROJ1: the change in use');
  // The mark on the rail stays across a reload (MEND1d): Carry on brings the case and the mark back.
  await page.waitForTimeout(300);
  await page.reload();
  await page.getByTestId('resume-go').click({ timeout: 5000 }).catch(() => v('MEND1d: the projections are not offered back after a reload'));
  if (!(await page.getByTestId('case-changed').count())) v('MEND1d: "Changed at the check" is gone from the projections\' rail after a reload');
  await leave(page, '#fld-proj-name', 'Sample Metals');
  const save = saver(page, v);
  const pdf = await save('proj-download-pdf');
  if (pdf.name !== 'Projections - Sample Metals.pdf') v(`PROJ1: the PDF is named "${pdf.name}"`);
  const pages = await pdfPages(pdf.bytes).catch((e) => [`(not read: ${e.message})`]);
  if (!pages[0].includes('48,40,000') || !pages[0].includes('Capital brought in this year: ₹6,79,510')) v('PROJ1: the PDF\'s first page does not carry the limit and the change used');
  await page.setViewportSize({ width: 1440, height: 900 });
  await layout(page, v, 'PROJ1: case Q with the capital, 1440 px');
  await ctx.close();
});

// MODE4c (ledger UX-24): the CMA is one form in heads from the first paint, as the DSCR's (MODE4): where the figures are,
// the books, the sales, the limit, and the check. Walked the Simple way from a blank page with fictional case K's latest
// audited year (tests/fixtures/drafts.json): Next goes head to head, the count at the top falls as each is answered, the
// form never asks more than Rahul's two boxes (the sales expected and the limit today: the books are the card's or the
// reader's own, a choice is a tap), and the check is the verdict's page. Fresh or renewal is Professional's box (rule 17).
// C1, D-UX-46: case K worked outside the engine in tests/cma.test.ts; the short CMA's 127 boxes are Professional's.
const CMA_SIMPLE = 2;
const CMA_SKIP = '[data-testid="cma-gst"], [data-testid="cma-books-gaps"]';
const cmaOpen = (page) => page.locator('[data-testid="report"] section[data-step]:not([hidden])').evaluateAll((es) => es.map((e) => e.dataset.step).join());
check('cma-2', '/cma/', async () => {
  const { ctx, page, v } = await open('/cma/', { scheme: 'light' });
  await page.getByTestId('report').waitFor();
  for (const id of ['start', 'start-pro', 'cma-answer-bar', 'ask-field']) if (await page.getByTestId(id).count()) v(`MODE4c: the CMA still shows ${id}, from before its one form`);
  if (await page.getByTestId('report').getAttribute('data-mode') !== 'simple') v('MODE4c: the blank CMA does not open in Simple');
  const heads = await page.locator('[data-testid^="cma-head-"]:not([data-testid$="-left"])').evaluateAll((es) => es.map((e) => e.dataset.testid.slice(9)).join());
  if (heads !== 'figures,books,sales,limit,check') v(`MODE4c: the CMA's heads are ${heads}, want figures,books,sales,limit,check`);
  if (await cmaOpen(page) !== 'figures') v(`MODE4c: the blank CMA opens on ${await cmaOpen(page)}, want figures`);
  if (await page.getByTestId('reading').count()) v('NEW3: the CMA page shows a reading before any fact (EMPTY1)');
  await expectFigures(page, v, 'cma-left', '3', 'MODE4c: the blank CMA (where the figures are, the sales, the limit today)');
  await ceiling(page, v, CMA_SIMPLE, 'MODE4c: the blank CMA, Simple', '[data-testid="report"]', CMA_SKIP);
  // The books wait on the way: their head says so and links back to it.
  await page.getByTestId('cma-next').click();
  if (await cmaOpen(page) !== 'books' || !(await page.getByTestId('cma-books-way').isVisible())) v('MODE4c: the books head, before the way, does not send back to it');
  await page.getByTestId('cma-back').click();
  await page.getByTestId('cma-way-type').click();
  await page.getByTestId('cma-next').click();
  const K = SEEDS.cmaK.s;
  for (const [h, x] of Object.entries(K.figures.a3)) await leave(page, `#fld-cma-a3-${h}`, x);
  await expectText(page, v, 'cma-books-balance', /^✓/, 'MODE4c: case K\'s 2025-26 balances');
  await ceiling(page, v, CMA_SIMPLE, 'MODE4c: case K\'s books typed, Simple', '[data-testid="report"]', CMA_SKIP);
  await page.getByTestId('cma-next').click();
  if (await cmaOpen(page) !== 'sales') v(`MODE4c: Next from the books opens ${await cmaOpen(page)}, want sales`);
  await leave(page, '#fld-cma-proj-sales', '5.2 Cr');
  await expectValue(page, v, '#fld-cma-proj-sales', '5,20,00,000', 'MODE4c: case K\'s sales expected, typed in crore');
  await page.getByTestId('cma-next').click();
  await leave(page, '#fld-cma-existing', '70 L');
  await layout(page, v, 'MODE4c: the CMA\'s limit head, 390 px');
  // What is left is fresh or renewal, Professional's box: its line turns Professional on and lands on it.
  await expectFigures(page, v, 'cma-left', '1', 'MODE4c: case K in Simple, fresh or renewal left');
  await toPro(page);
  await page.locator('#fld-cma-case-fresh, [name="fld-cma-case"][value="fresh"]').first().check();
  await expectText(page, v, 'cma-left', 'All questions answered', 'MODE4c: case K answered');
  await page.getByTestId('mode-simple').click();
  await verdictPage(page, v, 'cma', 'limit', 'check', ['reading', 'cma-front-limit', 'cma-assumed', 'download'], 'MODE4c: case K by the form');
  await ceiling(page, v, CMA_SIMPLE, 'MODE4c: case K answered, Simple', '[data-testid="report"]', `${CMA_SKIP}, [data-step="check"]`);
  await layout(page, v, 'MODE4c: the CMA\'s check, 390 px');
  await page.getByTestId('cma-back').click();
  if (await cmaOpen(page) !== 'limit') v(`MODE4c: Back from the check opens ${await cmaOpen(page)}, want limit`);
  await page.setViewportSize({ width: 1440, height: 900 });
  await layout(page, v, 'MODE4c: the CMA\'s limit head, 1440 px');
  await ctx.close();
});
// Professional on the blank CMA: the books' years and the years ahead each under their own head, a card a year on a phone
// (UXR6, UXR1's S20), picked by its button; "Next year" goes on to the next one's first box; a link to a missing figure
// opens its head and its year and lands on the box.
check('cma-3', '/cma/', async () => {
  const { ctx, page, v } = await open('/cma/', { scheme: 'light' });
  await toPro(page);
  await page.getByTestId('cma-way-type').click();
  await page.getByTestId('cma-head-books').click();
  // The books head names the audited years; the years ahead are the sales head's (MODE4c).
  await expectFigures(page, v, 'cma-years', '… 2023-24 … 2024-25 … 2025-26 …', 'the CMA years');
  const shown = () => page.evaluate(() => ['II', 'III'].map((f) => [...document.querySelectorAll(`[data-testid^="cma-input-${f}-"]`)].filter((e) => /-(a\d|est|proj)$/.test(e.dataset.testid) && e.checkVisibility()).map((e) => e.dataset.testid.split('-').at(-1)).join('+')).join(' '));
  const focused = () => page.evaluate(() => document.activeElement?.id);
  if (await shown() !== 'a3 a3') v(`UXR6: the CMA's books on a phone show ${await shown()}, want a3 a3, the latest year first`);
  await page.getByTestId('cma-year-a1').click();
  if (await shown() !== 'a1 a1' || await page.getByTestId('cma-year-a1').getAttribute('aria-current') !== 'true') v(`UXR6: the CMA's 2023-24 button shows ${await shown()}, want a1 a1 and itself current`);
  await page.getByTestId('cma-year-III-a2').click();
  if (await shown() !== 'a2 a2' || await page.getByTestId('cma-year-a2').getAttribute('aria-current') !== 'true') v(`the CMA's balance-sheet year buttons show ${await shown()}, want a2 a2 with Form II's in step`);
  await page.getByTestId('cma-year-a1').click();
  await page.getByTestId('cma-next-year').click();
  await page.waitForFunction(() => document.activeElement?.id === 'fld-cma-a2-sales', null, { timeout: 3000 }).catch(() => v('UXR6: the CMA\'s "Next year" does not land on 2024-25\'s net sales'));
  await page.getByTestId('cma-head-sales').click();
  await page.getByTestId('cma-year-proj').click();
  if (await shown() !== 'proj proj') v(`UXR6: the CMA's years ahead on a phone show ${await shown()} for 2027-28, want proj proj`);
  await page.getByTestId('cma-head-check').click();
  await page.locator('[data-testid="cma-key-0"] a').first().click();
  await page.waitForTimeout(300);
  const at = await focused(), seen = await page.evaluate(() => document.activeElement?.checkVisibility() ?? false);
  if (!/^fld-cma-/.test(at ?? '') || !seen) v(`UXR6, MODE4c: the CMA's link to a missing figure lands on ${at} (${seen ? 'shown' : 'hidden'}), want its box, its head and year open`);
  await layout(page, v, 'MODE4c: the CMA\'s years in Professional, 390 px');
  await ctx.close();
});
// Case K as a saved draft (EMPTY1): the limit, the flags, Form III's totals, the benchmarks and how far sales can fall.
check('cma-4', '/cma/', async () => {
  const { ctx, page, v } = await open('/cma/', { scheme: 'light', draft: 'cmaK' });
  // MODE4c: a whole draft opens on its check, in Simple, never scrolled; the forms stand on the check in both ways.
  await page.getByTestId('report').waitFor();
  await expectText(page, v, 'cma-left', 'All questions answered', 'the CMA example');
  if (await cmaOpen(page) !== 'check') v(`MODE4c: case K's draft opens on ${await cmaOpen(page)}, want check`);
  if (await page.evaluate(() => scrollY) > 0) v('MODE4c: case K\'s draft opens scrolled (smooth-flow 1)');
  await verdictPage(page, v, 'cma', 'limit', 'check', ['reading', 'cma-front-limit', 'cma-assumed', 'download'], 'MODE4c: case K\'s draft');
  await expectFigures(page, v, 'cma-front-limit', '1.04crore', 'the CMA limit'); // ₹1,04,00,000, in the headline's crore to two places (POL3)
  if (await page.getByTestId('cma-to-download').getAttribute('href') !== '#download') v('UXR6: the CMA\'s answer card has no jump to the download');
  const flags = await page.getByTestId('cma-flags').locator('li').count();
  if (flags !== 3) v(`the CMA example shows ${flags} things to look at, want 3 (the growth and the two short margins)`);
  await page.getByTestId('cma-form3').evaluate((t) => t.closest('details').open = true);
  for (const label of ['Total liabilities', 'Total assets']) {
    const got = await page.getByTestId('cma-form3').locator('tr', { has: page.locator('th', { hasText: label }) }).first().locator('td').allTextContents();
    if (got.at(-1) !== '2,96,80,000') v(`the CMA Form III "${label}" ends ${JSON.stringify(got.at(-1))}, want 2,96,80,000`);
  }
  // TWIN3: the DSCR year by year is the strip the DSCR and the report draw. It opens on the projection, (54 − 26) ÷ 9 = 3.11 (DRAW3: after the drawings)
  // (tests/cma.test.ts by hand); each tile carries its year's DSCR, and 2023-24, with no year before it, is left out.
  const dscrTiles = await page.locator('[data-testid="cma-dscr-year-wheel"] [data-key]').evaluateAll((xs) => xs.map((x) => `${x.dataset.key} ${x.querySelector('.figure')?.textContent}`));
  if (dscrTiles.join() !== 'a2 2.24,a3 2.58,est 2.90,proj 3.11') v(`case K's DSCR tiles read ${JSON.stringify(dscrTiles)}, want a2 2.24, a3 2.58, est 2.90, proj 3.11`);
  if (!(await page.getByTestId('cma-dscr-card-proj').isVisible())) v('case K\'s DSCR year by year does not open on the projection');
  await page.getByTestId('cma-dscr-year-est').click();
  await expectFigures(page, v, page.getByTestId('cma-dscr-card-est').locator('[data-line="dscr"]'), '2.90', 'case K\'s DSCR in 2026-27, on its card');
  await expectFigures(page, v, page.getByTestId('cma-dscr-card-est').locator('dd[data-line="service"]'), '8,00,000', 'case K\'s debt service in 2026-27: 2 L of interest and the 6 L due a year before');
  // MV4 (D-UX-56): case K is fresh and meets every level in its worse year; the room is how far its sales can fall.
  const misses = await page.locator('[data-testid^="cma-check-"]', { hasText: 'Misses:' }).count();
  if (misses || await page.getByTestId('cma-misses').count()) v(`the CMA example misses ${misses} of the default benchmark ratios, want none`);
  await expectFigures(page, v, 'cma-check-dscrAverage', '… meets … 3.01 … 2026-27 … 2027-28 …', 'case K\'s average DSCR');
  // RATIOS fix 4: the ratios block leads with the seven read against a level, its other nine under one closed fold; the
  // audited years stand for the trend, muted and not judged, so the count names the first year read (2026-27).
  await expectFigures(page, v, 'cma-ratio-years-count', 'meets 2026-27', 'RATIOS: case K\'s ratios, every one met from the first year read');
  const ledBy = await page.locator('[data-testid="cma-ratio-years-lead"] li[data-verdict]').count(), folded = await page.getByTestId('cma-ratio-years-more').evaluate((d) => d.open);
  if (ledBy !== 7 || folded) v(`RATIOS: case K's ratios lead with ${ledBy} rows, want 7, and the other ratios' fold is ${folded ? 'open' : 'closed'}, want closed`);
  await expectText(page, v, 'cma-ratio-years-currentRatio-2024-25', '1.097', 'RATIOS fix 2: an audited 1.0966 against at least 1.10 prints enough places to read below it');
  await page.getByTestId('cma-viable').click();
  await expectFigures(page, v, 'cma-move-sales', '8.4%', 'how far case K\'s sales can fall');
  await expectFigures(page, v, 'cma-text-sales', '… 5,20,00,000 … 4,76,32,000 …', 'case K\'s sales at the edge');
  await layout(page, v, 'the CMA example, 390 px');
  const viable = page.getByTestId('cma-viable');
  if (await viable.getAttribute('aria-expanded') !== 'true') v('the CMA\'s "How far can sales fall?" does not stay open');
  await viable.click();
  if (await page.getByTestId('cma-viable-box').count() || await viable.textContent() !== 'How far can sales fall?') v('the CMA\'s "Close" does not close the room');
  await viable.click();
  await page.getByTestId('cma-doc-needs').getByRole('link', { name: 'The business’s name' }).click();
  await page.waitForFunction(() => document.activeElement?.id === 'fld-cma-name', null, { timeout: 3000 }).catch(() => v('the CMA document\'s "The business’s name" does not land on its box'));
  await expectFigures(page, v, 'cma-doc-status', '1', 'the CMA document before its name');
  await leave(page, 'field=Business’s name', 'K Steel Furniture Pvt Ltd');
  await expectText(page, v, 'cma-doc-status', 'All questions answered', 'the CMA document');
  const save = saver(page, v);
  const pdf = await save('cma-download-pdf');
  if (pdf.name !== 'CMA data - K Steel Furniture Pvt Ltd.pdf') v(`the CMA PDF is named "${pdf.name}"`);
  const text = (await pdfPages(pdf.bytes).catch((e) => [`(not read: ${e.message})`])).join('\n');
  if (!text.includes('1,04,00,000') || !text.includes('2,96,80,000')) v('the CMA PDF does not read back its limit and its balance sheet');
  if (/DSCR|benchmark|viable/i.test(text)) v('the CMA PDF carries the levels or the plan (MV4 keeps them on the page)');
  const xlsx = (await save('cma-download-xlsx')).bytes;
  const book = await workbook(xlsx).catch((e) => v(`the CMA Excel copy is not read: ${e.message}`)) ?? [];
  if (book.map((x) => x.sheet).join('|') !== 'Summary|Forms II and III|Forms IV to VI|Ratios') v(`the CMA Excel copy holds ${JSON.stringify(book.map((x) => x.sheet))}`);
  const formulas = await formulaParts(xlsx);
  if (formulas.length) v(`the CMA Excel copy holds formulas in ${formulas.join(', ')}`);
  // The Word copy, as on the other tools (UXR5b, P10).
  const word = await docxLines((await save('cma-download-docx')).bytes).catch((e) => ({ lines: [], messages: [{ message: e.message }] }));
  if (word.messages.length || !word.lines.some((l) => l.includes('1,04,00,000'))) v(`the CMA Word copy reads back ${JSON.stringify(word.lines.slice(0, 4))} ${JSON.stringify(word.messages).slice(0, 120)}`);
  await ctx.close();
});

// The CMA from one fact, then from the books (NEW3), on the one form the Simple way (MODE4c). The turnover method's public
// worked example: ₹100 lakh of sales needs ₹25 lakh, the borrower brings ₹5 lakh, the bank ₹20 lakh (tests/cma-ahead.test.ts);
// here typed as ₹1.18 crore with GST at 18%, which the engine takes back to ₹100 lakh (tests/gst.test.ts, by hand both
// ways). Then fictional case M of the same test, one audited year typed: at ₹121 lakh the business's own working capital
// (₹37.445 lakh) covers the need of ₹30.25 lakh, so no limit; the 49 other figures of the two years ahead are in pencil.
// The sales head asks one box; its GST parts are another way to type the same figure, counted closed (as the DSCR's profit's).
check('cma-5', '/cma/', async () => {
  const { ctx, page, v } = await open('/cma/', { scheme: 'light' });
  await page.getByTestId('cma-way-none').click();
  const heads = await page.locator('[data-testid^="cma-head-"]:not([data-testid$="-left"])').evaluateAll((es) => es.map((e) => e.dataset.testid.slice(9)).join());
  if (heads !== 'figures,sales,check') v(`MODE4c: with no audited books the CMA's heads are ${heads}, want figures,sales,check`);
  await page.getByTestId('cma-next').click();
  await expectFigures(page, v, 'cma-left', '1', 'MODE4c: no audited books, the sales alone left (UX1b)');
  // The box says back what it cannot take, and no reading rests on it (the DSCR's class; NEW3 review, 27-11-2026).
  for (const [t, want] of [['-5', /more than 0/], ['0', /more than 0/], ['99999999999999999999', /more than this page takes/]]) {
    await leave(page, '#fld-cma-proj-sales', t);
    await expectText(page, v, 'fld-cma-proj-sales-said', want, `NEW3: the sales box given ${t}`);
    if (await page.getByTestId('reading').count()) v(`NEW3: the CMA shows a reading from sales of ${t}`);
  }
  // Above ₹5 crore of limit the turnover method is not the lender's: ₹30 crore of sales gives ₹6 crore by it, never "may lend".
  await leave(page, '#fld-cma-proj-sales', '30 Cr');
  await page.getByTestId('cma-next').click();
  await expectText(page, v, 'reading-text', /^By the turnover method about ₹6,00,00,000, but this business needs ₹7,50,00,000 of working capital, over ₹5 crore/, 'NEW3: the first limit above ₹5 crore');
  if (!(await page.getByTestId('cma-above').count())) v('NEW3: above ₹5 crore the CMA does not say it works the turnover method only');
  // A figure is changed where it is asked: the sales head again, by its GST parts this time; Next comes back to the answer.
  await page.getByTestId('cma-head-sales').click();
  await page.locator('[data-testid="cma-gst"] > summary').click();
  await leave(page, '#fld-cma-gst-0', '1.18 Cr');
  await leave(page, '#fld-cma-gst-1', '18');
  await expectFigures(page, v, 'cma-gst-total', '1,00,00,000', 'CMA2: ₹1.18 crore with GST at 18%');
  await ceiling(page, v, 1, 'MODE4c: the sales head, its GST parts counted closed', '[data-step="sales"]', CMA_SKIP);
  await page.getByTestId('cma-gst-use').click();
  await expectValue(page, v, '#fld-cma-proj-sales', '1,00,00,000', 'CMA2: the sales without GST, in the one box');
  await page.getByTestId('cma-next').click();
  await expectFigures(page, v, 'reading-text', '20,00,000', 'NEW3: the first limit from ₹100 lakh of sales');
  await expectFigures(page, v, 'reading-banker', '… 25,00,000 … 5% … 5,00,000 …', 'NEW3: the turnover method worked');
  if (!(await page.getByTestId('cma-first-leaves').count())) v('NEW3: the first limit does not say what it leaves out (D-UX-358)');
  await layout(page, v, 'CMA2: the first limit, 390 px');
  // The books: the check offers them; once typed, the limit today is asked beside them.
  await page.getByTestId('cma-to-type').click();
  // KIT1 (UX-20.7): the books open over the check in the one sheet, the check staying behind; Done goes back to it.
  if (await page.locator('[data-testid="step-pop"] [data-pop="books"]').count() !== 1) v(`KIT1: "type the books" from the check does not open them in the sheet (open: ${await cmaOpen(page)})`);
  const M = { sales: 100, otherIncome: 1, materials: 60, otherDirect: 10, employees: 8, sga: 6, depreciation: 2, wcInterest: 2, tlInterest: 1, tax: 3,
    drawings: 3, capital: 20, reserves: 10, promoterLoans: 5, termLoans: 10, tlDue12: 2, bankWc: 20, creditors: 15, otherCl: 5, netBlock: 18,
    nonCurrent: 2, stock: 24, debtors: 20, cash: 17, otherCa: 4 };
  for (const [h, x] of Object.entries(M)) await leave(page, `#fld-cma-a3-${h}`, `${x} L`);
  await expectText(page, v, 'cma-books-balance', /^✓/, 'CMA2: case M\'s year balances');
  await ceiling(page, v, CMA_SIMPLE, 'CMA2: the audited year typed', '[data-testid="step-pop"]', CMA_SKIP);
  await page.getByTestId('step-pop-done').click();
  if (await page.getByTestId('step-pop').count()) v('KIT1: Done does not close the books\' sheet');
  // Back on the check; the sales head, a step of the rail, moves to it as before.
  await page.getByTestId('cma-head-sales').click();
  await leave(page, '#fld-cma-proj-sales', '121 L');
  await page.getByTestId('cma-next').click();
  if (!(await page.locator('#fld-cma-existing').isVisible())) v('NEW3: the limit today is not asked once the books are in');
  await page.getByTestId('cma-none-existing').click();
  await page.getByTestId('cma-next').click();
  await expectText(page, v, 'reading-text', /no bank limit/, 'NEW3: case M from its books');
  if (await page.getByTestId('cma-above').count()) v('CMA3: case M, a need of ₹30.25 lakh, says the ₹5 crore line');
  await expectFigures(page, v, 'cma-pencil', '49', 'NEW3: case M\'s years ahead in pencil');
  await layout(page, v, 'NEW3: the CMA from the books, 390 px');
  await toPro(page);
  await expectValue(page, v, '#fld-cma-proj-cash', '25,62,167', 'NEW3: case M\'s 2027-28 cash, in pencil');
  // Ink wins at speed too: a cell typed after the render of the one before it, but before the page writes its pencil,
  // keeps its figure (CI, 27-11-2026: case M lost a typed cell to the pencil this way and missed 3 levels, not 5).
  await page.getByTestId('cma-head-sales').click();
  if (!(await page.locator('#fld-cma-proj-sales').isVisible())) await page.getByTestId('cma-year-proj').click();
  const quick = await page.evaluate(async () => {
    const set = (id, t) => { const e = document.getElementById(id); e.focus(); e.value = t; e.dispatchEvent(new Event('input', { bubbles: true })); e.blur(); };
    set('fld-cma-proj-sales', '150 L');
    await new Promise((r) => setTimeout(r, 0));
    set('fld-cma-proj-materials', '70 L');
    await new Promise((r) => setTimeout(r, 600));
    const e = document.getElementById('fld-cma-proj-materials');
    return `${e.value}${e.dataset.pencil ? ' in pencil' : ''}`;
  });
  if (quick !== '70,00,000') v(`NEW3: a figure typed just after the sales ahead came back as ${quick}, want 70,00,000 in ink`);
  await ctx.close();
});

// CMA3: the ₹5 crore line is tested on the need, not the limit. Fictional case N (tests/cma-ahead.test.ts): case M's audited
// year × 500, ₹500 crore of sales, and ₹560 crore expected: the need is ₹140 crore, the firm's own working capital
// (₹181.63 crore) covers it, so no bank limit by the turnover method; but a lender sizes a business this big by the gap,
// so the reading is provisional and says so, never "no bank limit" as final.
check('cma-6', '/cma/', async () => {
  const { ctx, page, v } = await open('/cma/', { scheme: 'dark' });
  await page.getByTestId('cma-way-type').click();
  await page.getByTestId('cma-next').click();
  const N = { sales: 100, otherIncome: 1, materials: 60, otherDirect: 10, employees: 8, sga: 6, depreciation: 2, wcInterest: 2, tlInterest: 1, tax: 3,
    drawings: 3, capital: 20, reserves: 10, promoterLoans: 5, termLoans: 10, tlDue12: 2, bankWc: 20, creditors: 15, otherCl: 5, netBlock: 18,
    nonCurrent: 2, stock: 24, debtors: 20, cash: 17, otherCa: 4 };
  for (const [h, x] of Object.entries(N)) await leave(page, `#fld-cma-a3-${h}`, `${x * 5} Cr`);
  await expectText(page, v, 'cma-books-balance', /^✓/, 'CMA3: case N\'s year balances');
  // From a fresh start the books come first, then the sales expected, then the limit today.
  await page.getByTestId('cma-next').click();
  if (await cmaOpen(page) !== 'sales') v(`CMA3: Next from the books opens ${await cmaOpen(page)}, want the sales`);
  await leave(page, '#fld-cma-proj-sales', '560 Cr');
  await page.getByTestId('cma-next').click();
  await page.getByTestId('cma-none-existing').click();
  await page.getByTestId('cma-next').click();
  await expectText(page, v, 'reading-text', /^By the turnover method no bank limit for 2027-28, but the business needs ₹1,40,00,00,000, over ₹5 crore/, 'CMA3: case N, a nil limit on a need of ₹140 crore');
  if ((await page.getByTestId('reading').getAttribute('data-state')) !== 'wait') v(`CMA3: case N's reading is ${await page.getByTestId('reading').getAttribute('data-state')}, want provisional (wait)`);
  if (!(await page.getByTestId('cma-above').count())) v('CMA3: case N, a need of ₹140 crore, does not say it works the turnover method only');
  await layout(page, v, 'CMA3: a big business with no bank limit, 390 px');
  await ctx.close();
});

// Make it viable on the CMA (MV4, D-UX-56): fictional case M worked by hand in tests/cma-plan.test.ts, a fresh limit with
// no collateral. It misses six levels (DRAW3: both DSCRs after drawings); the plan counts the promoters' loans, raises 2027-28's sales 11.2% to 2,66,88,000
// and asks collateral of 3,11,112, still short on the current ratio; with the promoters' most at 10 L it brings 5,45,455
// of capital instead of the collateral and meets every level. "Use this plan" writes the cells; Undo puts them back.
check('cma-7', '/cma/', async () => {
  const { ctx, page, v } = await open('/cma/', { scheme: 'light' });
  await toPro(page);
  const M = { sales: [150, 165, 180, 200, 240], otherIncome: [0, 0, 0, 0, 0], materials: [103, 114, 126, 140, 170], otherDirect: [15, 17, 18, 20, 25],
    employees: [9, 10, 11, 12, 14], sga: [6, 7, 7, 8, 10], depreciation: [5, 5, 5, 5, 5], wcInterest: [7.5, 8, 8.5, 9, 12.5], tlInterest: [4.5, 4, 3.5, 3, 2.5],
    tax: [0, 0, 0.25, 0.75, 0.25], drawings: [0, 0, 0.75, 1.25, 0.75], capital: [20, 20, 20, 20, 20], reserves: [4, 4, 4, 5, 5], promoterLoans: [10, 10, 10, 10, 10],
    termLoans: [36, 32, 28, 24, 20], tlDue12: [4, 4, 4, 4, 4], bankWc: [55, 60, 65, 70, 80], creditors: [24, 26, 28, 30, 34], otherCl: [2, 2, 2, 2, 2],
    netBlock: [55, 50, 45, 40, 35], nonCurrent: [10, 10, 10, 10, 10], stock: [32, 35, 38, 40, 48], debtors: [24, 26, 28, 30, 36], cash: [3, 3, 3, 3, 2], otherCa: [27, 30, 33, 38, 40] };
  for (const [i, y] of ['a1', 'a2', 'a3', 'est', 'proj'].entries()) for (const [h, xs] of Object.entries(M)) await leave(page, `#fld-cma-${y}-${h}`, `${xs[i]} L`);
  await leave(page, 'field=Limit you have today, from all banks', '60 L');
  await expectText(page, v, 'cma-levels-ask', /whether the limit is fresh or enhanced, or a renewal/, 'case M before fresh or renewal');
  await page.locator('field=A fresh or enhanced limit…').check();
  await leave(page, 'field=Collateral’s market value (0 if none)', '0');
  await page.getByTestId('cma-head-check').click();
  await expectFigures(page, v, 'cma-misses', '… misses … 6 … 8 …', 'case M fresh');
  await expectFigures(page, v, 'cma-short-currentRatio', '… short … 5,60,000 …', 'case M\'s current ratio');
  // RC-2: the red verdict leads to its way forward, Make it viable, opened with its plan at the top.
  await page.getByTestId('cma-to-viable').click();
  await expectFigures(page, v, 'cma-plan-steps', '… 2027-28 … 11.2% … 2,40,00,000 … 2,66,88,000 … 3,11,112 …', 'case M\'s plan');
  await expectFigures(page, v, 'cma-plan-verdict', 'misses', 'case M\'s plan without the promoters\' most');
  if (await page.getByTestId('cma-plan-use').count()) v('RC-2: a plan that still misses offers "Use this plan"');
  await leave(page, 'field=The most the promoters can bring as capital, if known', '10 L');
  await expectFigures(page, v, 'cma-plan-steps', '… 5,45,455 … 2026-27 …', 'case M\'s plan with 10 L from the promoters');
  await expectFigures(page, v, 'cma-plan-verdict', 'meets', 'case M\'s plan with 10 L from the promoters');
  await layout(page, v, 'case M\'s plan, 390 px');
  await page.getByTestId('cma-plan-use').click();
  await expectValue(page, v, 'field=Net sales (without GST), 2027-28', '2,66,88,000', 'case M\'s plan used');
  await expectValue(page, v, 'field=Capital, 2026-27', '25,45,455', 'case M\'s plan used');
  const marked = await page.locator('[data-changed="plan"]').count();
  if (!marked) v('the plan used marks no cell it changed');
  if (await page.getByTestId('cma-misses').count()) v('case M still misses a level after its plan is used');
  await page.getByTestId('cma-undo').click();
  await expectValue(page, v, 'field=Net sales (without GST), 2027-28', '2,40,00,000', 'case M\'s plan undone');
  if (await page.getByTestId('cma-used').count()) v('Undo left the banner of the plan used');
  await ctx.close();
});

// Reading an audited statement (U1, D-UX-48): the fictional statement K (tests/fixtures/statement-k.ts), read on the
// phone; a pretend Worker answers with the pointers tests/read.test.ts made, as an honest reader would. Only the text
// lines may leave the page, all eight checks must tie, and nothing may reach the forms until the borrower ticks it.
check('cma-8', '/cma/', async () => {
  const { ctx, page, v } = await open('/cma/', { scheme: 'dark' });
  const fixture = (f) => fileURLToPath(new URL(`../tests/fixtures/${f}`, import.meta.url));
  const answer = await readFile(fixture('statement-k.answer.json'), 'utf8');
  let sent;
  await page.route('**/api/read', (r) => { sent = r.request().postDataJSON(); return r.fulfill({ status: 200, contentType: 'application/json', body: `{"answer":${answer}}` }); });
  // Ink only: the years ahead the page pencils in from a whole audited year (NEW3) are not the borrower's figures.
  const filled = () => page.locator('[id^="fld-cma-"]').evaluateAll((es) => es.filter((e) => /^fld-cma-(a\d|est|proj)-/.test(e.id) && e.value.trim() && !e.dataset.pencil).length);
  // MODE4c: the reader is the books head's when the way is a statement; nothing ticked, Simple asks only its two boxes.
  await page.getByTestId('cma-way-read').click();
  await page.getByTestId('cma-next').click();
  await page.setInputFiles('#read-file', fixture('statement-k.pdf'));
  if (!(await page.getByTestId('read-result').waitFor({ timeout: 15000 }).then(() => true, () => false))) v('statement K was not read');
  else {
    const keys = Object.keys(sent ?? {}), lines = sent?.lines ?? [];
    if (keys.join() !== 'lines' || !lines.length || lines.some((l) => Object.keys(l).join() !== 'page,line,text')) v(`the page sent ${JSON.stringify(keys)} to the reader, want only the lines`);
    if (!lines.some((l) => l.text === 'Share capital 1 30.00 30.00')) v('the lines sent do not hold "Share capital 1 30.00 30.00"');
    const ties = await page.locator('[data-testid^="read-checks-"] li[data-state="ties"]').count();
    if (ties !== 8) v(`${ties} of statement K's 8 checks tie`);
    await expectFigures(page, v, 'cma-left', '3', 'statement K read, nothing ticked');
    await ceiling(page, v, CMA_SIMPLE, 'the CMA page with a statement read', '[data-testid="report"]', CMA_SKIP);
    await toPro(page); // CMA2: the reader with every year, in Professional
    if (await filled()) v(`${await filled()} CMA cells were filled before any tick`);
    await page.getByTestId('read-a3-sales').check();
    await expectValue(page, v, 'field=Net sales (without GST), 2025-26', '3,90,00,000', 'one figure ticked');
    if (await filled() !== 1) v(`one tick filled ${await filled()} cells`);
    await page.getByTestId('read-all-a3').click();
    await page.getByTestId('read-all-a2').click();
    if (await filled() !== 50) v(`confirming both years filled ${await filled()} cells, want 50`);
    await expectValue(page, v, 'field=Reserves and surplus, 2024-25', '11,20,000', 'the year before confirmed');
    await layout(page, v, 'statement K read, 390 px, dark');
  }
  // A PDF with no text, as a scan has: asked to be typed, and nothing sent.
  sent = undefined;
  const scan = '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n';
  await page.setInputFiles('#read-file', { name: 'scan.pdf', mimeType: 'application/pdf', buffer: Buffer.from(scan) });
  await expectText(page, v, 'read-said', 'This looks scanned: type the figures, or upload the text PDF your CA sends.', 'a scanned statement');
  if (sent) v('a scanned statement was sent to the reader');
  await ctx.close();
});

// Reading statement K from Excel (SUBS5, D-UX-406): on the phone, by the page alone (nothing leaves it), each sheet in
// its own units (the balance sheet in crore, the profit and loss in thousand, the notes in lakh), every check tied,
// and nothing in the forms until ticked. The workbooks are kept by tests/read-sheet.test.ts.
check('cma-9', '/cma/', async () => {
  const { ctx, page, v } = await open('/cma/', { scheme: 'light' });
  const fixture = (f) => fileURLToPath(new URL(`../tests/fixtures/${f}`, import.meta.url));
  let sent = 0;
  await page.route('**/api/**', (r) => { sent++; return r.fulfill({ status: 404, body: '' }); });
  const filled = () => page.locator('[id^="fld-cma-"]').evaluateAll((es) => es.filter((e) => /^fld-cma-(a\d|est|proj)-/.test(e.id) && e.value.trim() && !e.dataset.pencil).length);
  await page.getByTestId('cma-way-read').click();
  await toPro(page);
  await page.getByTestId('cma-head-books').click();
  await page.setInputFiles('#read-file', fixture('sheet-k-units.xlsx'));
  if (!(await page.getByTestId('read-result').waitFor({ timeout: 15000 }).then(() => true, () => false))) v('statement K\'s workbook was not read');
  else {
    const ties = await page.locator('[data-testid^="read-checks-"] li[data-state="ties"]').count();
    if (ties !== 8) v(`${ties} of statement K's 8 checks tie, read from Excel`);
    if (await filled()) v(`${await filled()} CMA cells were filled from Excel before any tick`);
    await page.getByTestId('read-all-a3').click();
    await page.getByTestId('read-all-a2').click();
    if (await filled() !== 50) v(`confirming both years of the workbook filled ${await filled()} cells, want 50`);
    await expectValue(page, v, 'field=Reserves and surplus, 2025-26', '23,60,000', 'the workbook\'s balance sheet, in crore'); // 0.236 Cr
    await expectValue(page, v, 'field=Net sales (without GST), 2025-26', '3,90,00,000', 'the workbook\'s profit and loss, in thousand');
    await layout(page, v, 'statement K from Excel, 390 px, light');
  }
  if (sent) v(`reading a workbook sent ${sent} request(s): it is read on the device alone`);
  await ctx.close();
});
// Beside a Simple read, the heads the file did not give are typed in rupees (Orchestrator 24's MUST on #344): each box
// says so, and a bare 18 beside a statement in lakh is said back as ₹18, with how to type 18 lakh.
check('cma-10', '/cma/', async () => {
  const { ctx, page, v } = await open('/cma/', { scheme: 'dark' });
  const fixture = (f) => fileURLToPath(new URL(`../tests/fixtures/${f}`, import.meta.url));
  await page.route('**/api/**', (r) => r.fulfill({ status: 404, body: '' }));
  await page.getByTestId('cma-way-read').click();
  await page.getByTestId('cma-next').click();
  await page.setInputFiles('#read-file', fixture('sheet-k-gaps.xlsx'));
  if (!(await page.getByTestId('read-result').waitFor({ timeout: 15000 }).then(() => true, () => false))) v('statement K without its dividend was not read');
  else {
    for (const s of await page.locator('select[id^="read-unit"]').all()) await s.selectOption('100000'); // the two sheets that do not say
    const box = page.locator('#read-type-a3-drawings');
    if ((await box.getAttribute('aria-label').catch(() => null)) !== 'Drawings or dividend, 2025-26, in rupees') v('the drawings box beside the read is not named "in rupees"');
    await box.fill('18');
    await box.press('Enter');
    await expectText(page, v, 'read-type-a3-drawings-unit', '₹18 as typed. The statement is in lakh: for 18 lakh, type 18 L.', 'a bare 18 beside a statement in lakh');
    await box.fill('18 L');
    await box.press('Enter');
    await expectValue(page, v, '#read-type-a3-drawings', '18,00,000', '18 L typed beside the read');
    if (await page.getByTestId('read-type-a3-drawings-unit').count()) v('the unit line stayed once 18 L was typed');
    await layout(page, v, 'the boxes beside a Simple read, 390 px, dark');
  }
  await ctx.close();
});

// Review-by dates (Q2, D-DATA-19): nothing is flagged while in time; a year on, dscr.json's and tax.json's passed dates show beside their sources.
check('dscr-19', '/dscr/', async () => {
  const { ctx, page, v } = await open('/dscr/', { scheme: 'light' });
  await toReport(page);
  await page.getByTestId('mode-pro').click(); // the sources sit beside the fields, in Professional mode (NEW1c)
  if (await page.getByTestId('review-due').count()) v('a source is flagged due for review on 02-10-2026');
  await ctx.close();
});
check('dscr-20', '/dscr/', async () => {
  const { ctx, page, v } = await open('/dscr/', { scheme: 'light', at: '2027-10-01T10:00:00+05:30' });
  await toReport(page);
  await page.getByTestId('mode-pro').click();
  const due = await page.getByTestId('review-due').allTextContents();
  if (!due.includes('Due for review since 30-09-2027.')) v(`dscr.json's passed review-by date is not flagged on 01-10-2027 (seen: ${due.join(' | ') || 'none'})`);
  await ctx.close();
});

// Interaction data (UD1, D-TECH-37): the steps only, never what is typed. Case S answered question by question, one of
// the ways that work used, the paper by the next step, Professional mode opened, a PDF and an Excel copy, a figure not understood, then leaving: every batch has the
// Worker's shape, holds each step, and holds none of the typed figures in any form. Built without the Worker's address
// (as now), a page sends nothing.
check('dscr-21', '/dscr/', async () => {
  const { check } = await import('../worker/src/event-shape.ts');
  const events = [];
  const { ctx, page, v } = await open('/dscr/', { scheme: 'light', events });
  await answerAll(page, { ...CASE_S, rate: '12.25' });
  // MODE4: the form ends on its last head's Next, "See the answer" (the walk's own Next went with it).
  await page.getByTestId('dscr-head-repay').click();
  await page.getByTestId('dscr-next').click();
  await page.locator('[data-testid="options"] button[data-testid^="use-"]').first().click({ timeout: 3000 }).catch(() => v('UD1: case S offers no way that works'));
  await page.getByTestId('mode-pro').click();
  // MODE4: the paper is the answer's last part, no fold to open; its downloads stand once every question is answered.
  for (const kind of ['pdf', 'xlsx']) {
    const saved = page.waitForEvent('download');
    await page.getByTestId(`download-${kind}`).click();
    await saved;
  }
  // The facts as a sentence to tap are Simple mode's; Professional mode has the fields themselves.
  await page.getByTestId('mode-simple').click();
  await typeFact(page, 'amount', '1,23,45,678');
  await page.locator('#fld-fd-rate').fill('twelve');
  await page.locator('#fld-fd-rate').press('Enter');
  // The error is a step once the page marks the field and its next frame has read the mark (`site/src/events.ts`):
  // wait for both, never a fixed time, which a loaded runner outlasts (#385). The mark waited for is the rate's own, and
  // a rate never marked is said as that, never left to read as a step the page lost (#433: a loaded runner, 08-12-2026).
  await page.locator('#fld-fd-rate[aria-invalid="true"]').waitFor({ state: 'attached', timeout: 20000 }).catch(() => v('UD1: a rate typed as a word is not marked wrong within 20 s'));
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  // Leaving sends the batch; the page reads the mark a frame later, which a loaded runner can delay past one leave
  // (#454, 09-12-2026: passed here, failed on CI). So leave again until the error and a leave after it are both sent,
  // for up to 10 s: an error the page never sends still fails below.
  const sentSteps = () => events.flatMap((b) => { try { return JSON.parse(b).ev ?? []; } catch { return []; } });
  for (let i = 0; i < 20; i++) {
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    await page.waitForTimeout(500);
    const now = sentSteps();
    if (now.some((e) => e.e === 'error' && e.f === 'fld-fd-rate') && now.at(-1)?.e === 'leave' && now.at(-1)?.f?.startsWith('error-')) break;
  }
  const batches = events.map((b) => { try { return JSON.parse(b); } catch { return b; } });
  for (const b of batches) { const r = check(b); if (!r.ok) v(`UD1: a batch the Worker would refuse (${r.why}): ${String(JSON.stringify(b)).slice(0, 120)}`); }
  const steps = batches.flatMap((b) => b.ev ?? []).map((e) => (e.f ? `${e.e} ${e.f}` : e.e));
  // MODE4: each step named by the form's own boxes and buttons: the choice's group, the boxes' ids, the form's Next
  // (the walk's Start went with it, deleted on purpose: the form is the start).
  for (const want of ['open', 'field fld-fd-borrower', 'field fld-fd-profit', 'field fld-fd-amount', 'tap dscr-next', 'result dscr-status-ready',
    'tap mode-pro', 'download pdf', 'download xlsx', 'error fld-fd-rate']) if (!steps.includes(want)) v(`UD1: no "${want}" in the batches (seen: ${steps.join(', ').slice(-300)})`);
  if (!steps.some((x) => /^tap use-/.test(x))) v(`UD1: using a way that works is not a step (seen: ${steps.join(', ').slice(-300)})`);
  if (!steps.at(-1)?.startsWith('leave error-')) v(`UD1: leaving does not name the last step, an error (seen: ${steps.at(-1)})`);
  // The figures as typed, in digits, and as the page shows them; the times are left out, being the page's own.
  const said = events.join('\n').replace(/"t":\d+/g, '');
  for (const x of ['4.5 L', '450000', '4,50,000', '12 L', '1200000', '12,00,000', '12.25', '12345678', '1,23,45,678', 'twelve'])
    if (said.includes(x)) v(`UD1: the typed or shown figure ${x} is in a batch`);
  if (await page.getByTestId('counted').count()) v('UD1: the footer says steps are counted on a build without the Worker');
  await ctx.close();
  // A build without the Worker's address sends nothing.
  const { ctx: c2, page: p2, v: v2 } = await open('/dscr/', { scheme: 'dark' });
  let sent = 0;
  p2.on('request', (r) => { if (r.method() === 'POST') sent++; });
  await answer(p2, 'borrower', 'firm');
  await p2.evaluate(() => dispatchEvent(new Event('pagehide')));
  await p2.waitForTimeout(200);
  if (sent) v2(`UD1: ${sent} requests sent while the Worker is not live`);
  await c2.close();
});

// Q1: in WhatsApp's own browser the downloads carry the way out to the phone's: on Android a link to the same page.
check('estimate-8', '/estimate/', async () => {
  const UA = 'Mozilla/5.0 (Linux; Android 13; SM-A145F; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/129.0.0.0 Mobile Safari/537.36 WhatsApp/2.24.21.80';
  const { ctx, page, v } = await open('/estimate/', { userAgent: UA });
  await estAnswer(page, { work: 'renovate', home: 'flat', area: '1,000', bhk: '2', level: '1' });
  await toLast(page, '[data-testid="pl-in-app"]');
  const href = await page.getByTestId('pl-in-app').locator('a').getAttribute('href', { timeout: 3000 }).catch(() => null);
  if (href !== 'intent://' + new URL(BASE).host + '/estimate/#Intent;scheme=http;end') v(`Q1: in WhatsApp the downloads' way out reads ${href}`);
  await ctx.close();
  const plain = await open('/estimate/');
  if (await plain.page.getByTestId('pl-in-app').count()) plain.v('Q1: the in-app line shows in a phone\'s own browser');
  await plain.ctx.close();
});

// Linked assumptions (MODE1b, ledger UX-39.3, D-UX-435): Professional shows the home's assumptions on its step; a figure of
// the reader's own that a later answer leaves outside the usual rules is never enforced on the step (Rahul, 09-12-2026,
// UX-39.6: "just inform them in the end"): the estimate's page lists each, in both ways, with the usual figure to take.
// Rahul's example: one floor to three, the steel typed for one floor is outside the band for three.
check('estimate-9', '/estimate/', async () => {
  const { ctx, page, v } = await open('/estimate/');
  await page.getByTestId('mode-pro').click();
  await estAnswer(page, { work: 'build', floors: '1', area: '5,000', bhk: '3', level: '1' });
  if (!(await page.locator('[data-testid^="est-where-row-"]').count())) v('UX-39.2: Professional shows no assumption on the where step');
  await page.getByTestId('est-head-home').click();
  for (const id of ['#fld-steel', '#fld-lift', '#fld-height']) if (!(await page.locator(id).count())) v(`UX-39.2: Professional's home step has no ${id}`);
  await leave(page, '#fld-steel', '3.2');
  await page.check('#fld-floors-3');
  if (await page.locator('[data-step="home"] [data-testid^="pl-misfit-"]').count()) v('UX-39.6: a figure outside the usual rules is flagged on the step, not only at the end');
  const all = page.getByTestId('est-misfits');
  await page.getByTestId('est-head-cost').click();
  if (!(await page.getByTestId('pl-misfit-steel').waitFor({ timeout: 5000 }).then(() => true, () => false))) v('UX-39.3: three floors leave 3.2 kg of steel unsaid on the estimate\'s page');
  else {
    await page.getByTestId('pl-misfit-steel-take').click();
    if (await all.waitFor({ state: 'detached', timeout: 5000 }).then(() => false, () => true)) v('UX-39.3: the steel note stays after taking the usual figure');
  }
  await page.getByTestId('est-head-home').click();
  if (await page.inputValue('#fld-steel') !== '3.5') v(`UX-39.3: the usual figure took ${await page.inputValue('#fld-steel')} kg, not 3.5`);
  await page.check('#fld-floors-5'); await page.uncheck('#fld-lift'); await leave(page, '#fld-height', '3.5');
  await page.getByTestId('mode-simple').click();
  await page.getByTestId('est-head-cost').click();
  if (!(await all.waitFor({ timeout: 5000 }).then(() => true, () => false))) v('UX-39.6: Simple\'s estimate page does not list the figures outside the usual rules');
  else {
    const n = await all.locator('[role="status"]').count();
    if (n !== 2) v(`UX-39.6: the estimate's page lists ${n} figures outside the usual rules, want 2 (the lift and the ceiling)`);
    const flags = await page.getByTestId('pl-flags').innerText().catch(() => '');
    if (/lift is switched off|risers come to/.test(flags)) v('UX-39.6: the lift or the stairs are said twice on the estimate\'s page');
    await page.getByTestId('est-misfits-all').click();
    if (await all.waitFor({ state: 'detached', timeout: 5000 }).then(() => false, () => true)) v('UX-39.6: taking every usual figure leaves one outside the rules');
  }
  await ctx.close();
});

// Answers kept in the tab (UXR2, D-UX-157 to D-UX-162; the DSCR, now kept on the device, is checked with its page above): each tool, typed into, reloaded and opened from home's fictional
// case keeps its filled fields; Clear all empties the draft. A field is filled when it holds text, a choice or a tick.
const filledCount = (page) => page.evaluate(() => [...document.querySelectorAll('main input, main select, main textarea')]
  .filter((e) => (e.type === 'radio' || e.type === 'checkbox' ? e.checked : e.value.trim() !== '')).length);
// What the browser holds (D-UX-173; one store on the device since MODE1, ledger UX-20.4b): the drafts (the estimate's two
// islands keep one each, D-UX-171), each small and holding no document; beside them only the theme, the way chosen
// (Simple or Professional) and the step the project report was left on. The tab holds nothing.
const DRAFT_KEY = /^draft:(dscr|cma|cma-pencil|cma-way|report|plan|quote):v1$/;
const stored = (page) => page.evaluate(() => ({ s: Object.keys(sessionStorage).map((k) => [k, sessionStorage.getItem(k) ?? '']), l: Object.keys(localStorage).map((k) => [k, localStorage.getItem(k) ?? '']) }));
const KEPT = [
  { path: '/cma/', key: 'cma', clear: ['pl-clear'], device: true, fill: async (page) => { await page.getByTestId('cma-way-type').click(); await page.getByTestId('cma-next').click(); const boxes = page.locator('[data-step="books"] input[type="text"]:visible'); for (let i = 0; i < 4; i++) { await boxes.nth(i).fill('5'); await boxes.nth(i).press('Tab'); } } }, // CMA2: Start over, in the bar
  { path: '/project-report/', key: 'report', clear: ['rep-clear'], device: true, fill: async (page) => { await page.getByTestId('rep-head-words').click(); await page.fill('#fld-rep-name', 'My Unit'); await page.press('#fld-rep-name', 'Tab'); } }, // POL7: the first step has no text box now; the cover facts sit in the write-up
  { path: '/estimate/', key: 'plan', device: true, fill: async (page) => { await page.check('#fld-work-renovate'); await page.check('#fld-city-pune'); } }, // MODE4b: the form's first head
];
checkAll('kept', null, async () => {
for (const t of KEPT.filter((t) => touched(t.path))) {
  const { ctx, page, v } = await open(t.path);
  if (await page.getByTestId('kept-line').count() !== 1) v('UXR2: the line on what is kept shows not once');
  const blank = await filledCount(page);
  if (t.fill) await t.fill(page);
  else {
    const boxes = page.locator('main input[type="text"]:visible:not(#more-options input):not(#read input)');
    for (let i = 0, n = Math.min(await boxes.count(), 4); i < n; i++) { await boxes.nth(i).fill('5'); await boxes.nth(i).press('Tab'); }
  }
  const typed = await filledCount(page);
  if (typed <= blank) v(`UXR2: typing filled no field (${blank} → ${typed})`);
  const held = await stored(page);
  if (!(t.device ? held.l : held.s).some(([k]) => k === `draft:${t.key}:v1`)) v(`UXR2: typing kept no draft:${t.key}:v1 ${t.device ? 'on the device' : 'in the tab'}`);
  const own = t.device ? held.l.filter(([k]) => k === `draft:${t.key}:v1`) : [];
  for (const [k, val] of [...held.s, ...own]) {
    if (k === 'seeded') continue;
    if (!DRAFT_KEY.test(k) || (t.device && !own.some(([o]) => o === k))) v(`UXR2: the tab holds ${k}, not a draft`);
    else if (val.length > 20000 || /data:|blob:|%PDF/.test(val)) v(`UXR2: ${k} holds more than typed answers (${val.length} characters)`);
  }
  // MODE1 (ledger UX-20.4b): one store on the device: the drafts, the way chosen (Simple or Professional) and the report's step.
  // MODE3 (ledger UX-24.5): the report's way is kept as the others' are, under way:report; its old key is gone.
  if (held.l.some(([k]) => k !== 'app-theme' && k !== 'report-step' && !/^way:(estimate|cma|report)$/.test(k) && !DRAFT_KEY.test(k))) v(`UXR2: localStorage holds ${held.l.map(([k]) => k).join(', ')}`);
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'), null, { timeout: 10000 }).catch(() => {});
  // MODE2 (smooth-flow 1): the kept answers wait on their card, the page blank, until Carry on brings them back.
  if (!(await page.getByTestId('resume').count())) v('MODE2: a reload with kept answers shows no Carry on card');
  else if (await filledCount(page) !== blank) v('MODE2: kept answers filled the page before Carry on');
  await carryOn(page);
  const back = await filledCount(page);
  if (back !== typed) v(`UXR2: a reload kept ${back} of ${typed} filled fields`);
  await page.goto(`${BASE}${t.path}?case=home`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'), null, { timeout: 10000 }).catch(() => {});
  await carryOn(page);
  if (await filledCount(page) !== typed) v('UXR2: an old ?case=home link lost the kept answers');
  if (t.clear) {
    for (const id of t.clear) await page.getByTestId(id).click({ timeout: 3000 }).catch(() => v(`UXR2: no ${id} to tap`));
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'), null, { timeout: 10000 }).catch(() => {});
    // A cleared report opens on its form's first head, with no first screen to pass (MODE3, ledger UX-24.1).
    if (t.key === 'report' && (await page.locator('[data-builder]').getAttribute('data-at').catch(() => null)) !== 'project') v('UX-24.1: a cleared report does not open on its first step');
    const after = await filledCount(page);
    if (after !== blank) v(`UXR2: after Clear all and a reload ${after} fields are filled, not ${blank}`);
    const left = await stored(page);
    if ([...left.s, ...left.l].some(([k]) => k === `draft:${t.key}:v1`)) v(`UXR2: Clear all left draft:${t.key}:v1 behind`);
  }
  await ctx.close();
}
});

// UXR5's "Done when" (UXR5b, the UXR1 report): on the other three tools one closed More options (S19); with a case in (a saved
// draft since EMPTY1) the same four downloads (P10); Clear all takes it in one tap, with an undo. The report's downloads wait for its check (OR8).
const SAME = [['/cma/', 'cma', 'cma-', 'cmaK'], ['/project-report/', 'rep', 'rep-', 'reportExample'], ['/estimate/', 'pl', 'pl-', 'estimateHome']];
// The answers are in: a box holds a value, or the estimate's summary (its answers fold once complete) or its reading names the city.
const anyTyped = (page) => page.evaluate(() => [...document.querySelectorAll('main input:not([type=radio]):not([type=checkbox]):not([type=range]), main textarea')].some((x) => x.value.trim())
  || [...document.querySelectorAll('main select')].some((x) => x.value) // MODE4b: the estimate's city
  || /Pune/.test(document.querySelector('[data-testid="report"]')?.textContent ?? '')); // NEW4: Undo of Start over opens the reading
checkAll('same-papers', null, async () => {
for (const [path, pre, dl, draft] of SAME.filter(([p]) => touched(p))) for (const width of [390, 1280]) {
  const { ctx, page, v } = await open(path, { draft });
  if (width !== 390) await page.setViewportSize({ width, height: 900 });
  if (pre === 'pl') await page.getByTestId('mode-pro').click(); // NEW4: a whole draft opens on its reading; the boxes are in Professional
  if (pre === 'cma') await toPro(page); // CMA2: the same, and Start over in the bar is its Clear all
  const clr = pre === 'cma' ? 'pl' : pre;
  const more = await page.evaluate(() => [...document.querySelectorAll('main details')].filter((d) => !d.parentElement?.closest('details')).filter((d) => /^(More options|Check a contractor’s quotation)/.test(d.querySelector(':scope > summary')?.textContent.trim() ?? '')).map((d) => d.open));
  // The estimate's one closed extra is named for what it holds since MODE1b (UX-39.4: "More options what is this estimate for").
  // The report and the CMA (MODE4c) have none: their every figure is in Professional, behind the switch at the top (UX-2.1), as the DSCR.
  const meant = pre === 'rep' || pre === 'cma' ? 0 : 1;
  if (more.length !== meant || more.some(Boolean)) v(`UXR5 (S19): ${more.length} More options, ${more.filter(Boolean).length} open on load; ${meant ? 'one, closed,' : 'none'} is meant`);
  if (!(await anyTyped(page))) v('EMPTY1: the saved draft did not come back');
  if (pre !== 'rep') await toLast(page, `[data-testid="${dl}download-pdf"]`);
  if (pre !== 'rep') for (const id of [`${dl}download-pdf`, `${dl}download-xlsx`, `${dl}download-docx`, `${dl}print`]) {
    if (await page.getByTestId(id).count() !== 1) v(`UXR5 (P10): no ${id} once a case is in`);
  }
  if (!(await page.getByTestId(`${clr}-clear`).isVisible())) await page.getByTestId(width < 1024 ? `${pre}-edit` : `${pre}-rail-change`).click({ timeout: 3000 }).catch(() => {});
  await page.getByTestId(`${clr}-clear`).click({ timeout: 3000 }).catch(() => v(`UXR5 (S16): no ${clr}-clear to tap`));
  await page.getByTestId(`${clr}-clear-undo`).click({ timeout: 3000 }).catch(() => v(`UXR5 (S16): Clear all gave no undo`));
  if (!(await anyTyped(page))) v('UXR5 (S16): Undo did not bring back the answers');
  // A quick tap (S16): Clear all, Undo and Clear all again before the page has painted between them, so any work queued
  // after paint runs last. An effect that dropped the Undo once a figure was typed took the new Undo with it, about one
  // run in twelve when the check tapped at its own pace; this order makes it every time.
  const quickUndo = await page.evaluate(async (p) => {
    const tap = (id) => document.querySelector(`[data-testid="${p}-${id}"]`)?.click();
    const settle = async () => { for (let i = 0; i < 3; i++) await Promise.resolve(); };
    tap('clear'); await settle(); tap('clear-undo'); await settle(); tap('clear'); await settle();
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done, 50))));
    return !!document.querySelector(`[data-testid="${p}-clear-undo"]`);
  }, clr);
  if (!quickUndo) v('UXR5 (S16): a quick Clear all, Undo, Clear all lost the Undo');
  await ctx.close();
}
});

// PAY1: the gate at a paid paper's downloads, on a preview with ?pay=on (`live` false in engine/data/price.json keeps every
// download free). The CMA, end to end with a stand-in for Razorpay's window and our Worker: the engine's price plus GST and
// the sum to pay (hand-worked in tests/price.test.ts: Rs. 499 + Rs. 89.82 = Rs. 588.82), a lock on every file, the free
// preview (a PDF marked PREVIEW on every page), the borrower's name asked before a payment, then paid: the files open for
// that borrower only, and another name is a new paper. A free tool (the estimate, the schedule) shows no gate.
const PAY_DAY = 86_400_000;
checkAll('pay', null, async () => {
for (const [path, pre, dl, draft] of [['/cma/', 'cma', 'cma-', 'cmaK'], ['/estimate/', 'pl', 'pl-', 'estimateHome'], ['/repayment-schedule/', 'schedule', 'schedule-', 'scheduleExample']].filter(([p]) => touched(p))) for (const width of [390, 1440]) {
  const { ctx, page, v } = await open(`${path}?pay=on`, { draft });
  if (width !== 390) await page.setViewportSize({ width, height: 900 });
  if (pre === 'pl') await page.getByTestId('mode-pro').click();
  const gate = page.getByTestId(`${pre}-pay`);
  if (pre !== 'cma') {
    await toLast(page, `[data-testid="${dl}download-pdf"]`);
    await page.getByTestId(`${dl}download-pdf`).waitFor({ timeout: 5000 }).catch(() => v('PAY1: no downloads to check'));
    if (await gate.count()) v(`PAY1: a free tool's downloads show the gate`);
    await ctx.close();
    continue;
  }
  await ctx.route('**/api/pay/order', (r) => r.fulfill({ json: { order: 'order_T', amount: 58882, currency: 'INR', key: 'rzp_test_T' } }));
  const pass = Buffer.from(JSON.stringify({ tool: 'cma', until: new Date(FIXED_AT).getTime() + 30 * PAY_DAY, order: 'order_T' })).toString('base64');
  // The first check fails after Razorpay took the money: an answer with no pass, as from a line cut mid-reply (an error
  // status would trip this check's own watch on failed requests); the next check passes.
  let checks = 0;
  await ctx.route('**/api/pay/done', (r) => r.fulfill({ json: ++checks === 1 ? {} : { pass: `${pass}.sig` } }));
  await page.evaluate(() => {
    window.Razorpay = class { constructor(o) { this.o = o; window.__paid = o; } on() {} open() { window.__opens = (window.__opens ?? 0) + 1; this.o.handler({ razorpay_order_id: 'order_T', razorpay_payment_id: 'pay_T', razorpay_signature: 'sig_T' }); } };
    window.open = (u) => { window.__opened = u; return null; };
  });
  // From CMA2 the CMA's files stand in Professional, with every figure by year and the forms.
  await toPro(page);
  await gate.waitFor({ timeout: 5000 }).catch(() => v('PAY1: the CMA shows no gate with ?pay=on'));
  await expectText(page, v, `${pre}-pay-price`, 'Rs. 499 + GST', 'PAY1: the price, plus GST');
  const sum = (await page.getByTestId(`${pre}-pay-sum`).textContent()) ?? '';
  for (const want of ['Rs. 499', 'GST at 18%', 'Rs. 89.82', 'To pay', 'Rs. 588.82']) if (!sum.includes(want)) v(`PAY1: the sum to pay leaves out "${want}": ${sum}`);
  await layout(page, v, `PAY1: the gate, ${width} px`);
  // The free preview: the paper, every page marked.
  await page.getByTestId(`${pre}-pay-preview`).click();
  const shown = await page.waitForFunction(() => window.__opened, null, { timeout: 5000 }).then(() => page.evaluate(async () => {
    const b = new Uint8Array(await (await fetch(window.__opened)).arrayBuffer()); let t = ''; for (const x of b) t += String.fromCharCode(x); return btoa(t);
  })).catch(() => '');
  const preview = shown ? await pdfPages(Buffer.from(shown, 'base64')).catch((e) => [`(not read: ${e.message})`]) : [];
  if (!preview.length || !preview.every((t) => /PREVIEW/.test(t))) v(`PAY1: the free preview is not marked PREVIEW on every page (${preview.length} pages)`);
  // No name: the files stay shut and the gate says what to add, without opening the payment.
  await page.getByTestId(`${dl}download-pdf`).click();
  if (!/Add the borrower's name/.test((await gate.textContent()) ?? '') || await page.evaluate(() => !!window.__paid)) v('PAY1: a paper with no name went to pay, or did not say to add the name');
  await leave(page, 'field=Business’s name', 'K Steel Furniture Pvt Ltd');
  await page.getByTestId(`${pre}-pay-button`).click();
  // Paid, but the check failed: the payment's number shows, the button checks it again, and no second payment opens.
  await page.getByRole('alert').filter({ hasText: 'pay_T' }).waitFor({ timeout: 5000 }).catch(() => v('PAY1: a payment whose check failed does not give its number'));
  if (!/Open the paper you paid for/.test((await page.getByTestId(`${pre}-pay-button`).textContent()) ?? '')) v('PAY1: after a failed check, the button still asks to pay');
  await page.getByTestId(`${pre}-pay-button`).click();
  await page.getByTestId(`${pre}-paid`).waitFor({ timeout: 5000 }).catch(() => v('PAY1: once paid, no line says until when'));
  if ((await page.evaluate(() => window.__opens)) !== 1) v('PAY1: a check that failed opened a second payment');
  const paid = (await page.getByTestId(`${pre}-paid`).textContent().catch(() => '')) ?? '';
  // The pass ends 30 days after the check's fixed day, 02-10-2026 at 10 am: 01-11-2026.
  if (!paid.includes('Paid for K Steel Furniture Pvt Ltd') || !paid.includes('until 01-11-2026')) v(`PAY1: the paid line reads "${paid}"`);
  if (await gate.count()) v('PAY1: the gate stays once paid');
  const [file] = await Promise.all([page.waitForEvent('download', { timeout: 5000 }).catch(() => undefined), page.getByTestId(`${dl}download-pdf`).click()]);
  if (!file) v('PAY1: once paid, Download PDF gives no file');
  await layout(page, v, `PAY1: paid, ${width} px`);
  // Another borrower is another paper: the gate comes back, and the one paid for is named.
  await leave(page, 'field=Business’s name', 'Asha Traders');
  await gate.waitFor({ timeout: 3000 }).catch(() => v('PAY1: another borrower\'s paper opened on the first one\'s payment'));
  if (!/K Steel Furniture Pvt Ltd/.test((await page.getByTestId(`${pre}-paid-others`).textContent().catch(() => '')) ?? '')) v('PAY1: the paper paid for is not named beside the gate');
  await ctx.close();
}
});

// The repayment schedule (REPAY1): eight facts at most on the default path, then the worked example's EMI. ₹25 L at 10.5% over
// 84 months with a 6-month holiday, interest paid: 78 instalments, EMI 44,358.10 by the annuity formula, 44,359 rounded up.
check('schedule-1', '/repayment-schedule/', async () => {
  const { ctx, page, v } = await open('/repayment-schedule/');
  await page.getByTestId('schedule-needs').waitFor();
  await ceiling(page, v, 8, 'the repayment schedule');
  await ctx.close();
  // EMPTY1: the page opens empty, so the worked case comes back as a saved draft.
});
check('schedule-2', '/repayment-schedule/', async () => {
  const { ctx, page, v } = await open('/repayment-schedule/', { draft: 'scheduleExample' });
  await page.locator('#answer').getByText('78 instalments').first().waitFor({ timeout: 10000 }).catch(() => {});
  const level = await page.locator('#answer').innerText();
  if (!level.includes('₹44,359 a month for 77 months')) v('repayment schedule: the example does not read "₹44,359 a month for 77 months"');
  if (!level.includes('78 instalments')) v('repayment schedule: the example does not read "78 instalments"');
  // RC-8: the EMI is the answer's one large figure, and a bar under the questions carries it on a phone.
  await expectFigures(page, v, 'schedule-hero', '44,359 77', 'RC-8: the EMI as the hero');
  await expectFigures(page, v, 'schedule-bar', '44,359 77 …', 'RC-8: the answer bar');
  // MODE2 (ledger UX-24): Professional is the same form with every box shown; the answer stays the same.
  await page.getByTestId('mode-pro').click();
  if (!(await page.locator('#fld-holiday').count())) v('MODE2: Professional shows no holiday box on the schedule');
  await expectFigures(page, v, 'schedule-hero', '44,359 77', 'MODE2: the example in Professional');
  await page.getByTestId('mode-simple').click();
  await ctx.close();
});
// MODE2 (smooth-flow 1): kept answers wait on their card; Start fresh removes them, and the next visit opens blank.
check('schedule-3', '/repayment-schedule/', async () => {
  const [key, , d] = DRAFTS.scheduleExample;
  const { ctx, page, v } = await open('/repayment-schedule/', { device: { [key]: d } });
  if (!(await page.getByTestId('resume').count())) v('MODE2: kept answers show no Carry on card');
  if (await page.locator('#answer').getByText('78 instalments').count()) v('MODE2: the schedule worked the kept answers before Carry on');
  await page.getByTestId('resume-fresh').click();
  if (await page.getByTestId('resume').count()) v('MODE2: Start fresh left the card');
  if (await page.evaluate((k) => localStorage.getItem(k), key)) v('MODE2: Start fresh left the kept answers on the device');
  await ctx.close();
});

/** Add, change and remove after the answer (ELIG13, EL-17: "a user ... will want to go back and amend what he entered or
 * add more things or delete things"): case R1 answered, then a rent added to applicant 1 and ticked (its boxes open, each
 * saying a month or a year, the answer stands so far and says what is left), removed (R1's answer again); a profit
 * changed and put back; a running loan added and removed. */
async function editsAfter(page, v, lists, when) {
  const sheet = page.getByTestId('elig-sheet'), sec = sheet.locator('#sec-applicant1'), wide = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  await sec.getByTestId('sheet-add-income').click(); await sec.getByTestId('stream-rent').click();
  const rent = sec.locator('[data-testid="sheet-income"][data-kind="rent"]');
  await rent.getByTestId('sheet-verifiable').check(); await rent.getByTestId('sheet-continuous').check();
  const boxes = await rent.locator('[data-cell]').evaluateAll((r) => r.map((x) => `${x.dataset.cell.split('|')[0]} ${x.dataset.per ?? ''}`.trim()));
  for (const want of ['amount a month', 'taxes a year', 'upkeep a year']) if (!boxes.includes(want)) v(`a rent added ${when} asks ${JSON.stringify(boxes)}, without "${want}" (EL-21: rent less municipal taxes and maintenance)`);
  if (!(await page.getByTestId('elig-provisional').count()) || !(await page.getByTestId('elig-open').count())) v(`with a rent's boxes still to fill ${when}, the answer is not marked provisional with the way to them`);
  lists(await sheet.evaluate((s) => { const n = (q) => s.querySelectorAll(q).length; return { boxes: [...s.querySelectorAll('[data-cell]')].map((x) => ({ k: x.dataset.cell, box: x.dataset.box, per: x.dataset.per ?? '', said: x.querySelector('[data-testid="cell-per"]')?.textContent?.trim() ?? '', income: !!x.closest('[data-testid="sheet-income"]') })),
    applicants: n('section[data-section="applicant"]'), addApplicant: n('[data-testid="elig-add-applicant"]'), removeApplicant: n('[data-testid="sheet-remove-applicant"]'), addIncome: n('[data-testid="sheet-add-income"]'), incomes: n('[data-testid="sheet-income"]'), removeIncome: n('[data-testid="sheet-remove-income"]'),
    loans: 0, sections: n('section[data-section]'), links: document.querySelectorAll('[data-testid="sheet-nav"] a').length }; }), `a rent added ${when}`);
  if (await wide() > 0) v(`the eligibility's sheet is wider than the screen ${when}, a rent added`);
  await rent.getByTestId('sheet-remove-income').click();
  await expectFigures(page, v, 'elig-largest', '1,40,52,000', `case R1 ${when}, the rent removed`);
  if (await page.getByTestId('elig-provisional').count()) v(`the answer stays provisional ${when} once the rent is removed`);
  // A box changed and put back: what is typed is kept as it reads, the answer follows both ways.
  const profit = sheet.locator('[data-cell="profit|1|0|"] input');
  await profit.fill('1500000'); await profit.press('Tab');
  if (/1,40,52,000/.test((await page.getByTestId('elig-largest').first().textContent().catch(() => '')) ?? '')) v(`the answer does not move ${when} when applicant 1's profit is changed`);
  await profit.fill('1200000'); await profit.press('Tab');
  await expectFigures(page, v, 'elig-largest', '1,40,52,000', `case R1 ${when}, the profit put back`);
  // A running loan added and removed.
  await sheet.locator('[data-cell="anyRunning|0||"] [data-v="true"]').click();
  if (!(await sheet.getByTestId('sheet-loan').count()) || !(await sheet.getByTestId('elig-add-loan').count()) || !(await sheet.getByTestId('sheet-remove-loan').count())) v(`"running loans: yes" ${when} opens no loan with Add and Remove`);
  await sheet.locator('[data-cell="anyRunning|0||"] [data-v="false"]').click();
  await expectFigures(page, v, 'elig-largest', '1,40,52,000', `case R1 ${when}, the running loan taken out`);
}

// Loan eligibility (ELIG1, ELIG3, D-BIZ-32), Rahul's two-applicant case R1, worked outside the engine in tests/eligibility.test.ts
// and by the twin in tests/eligibility-twin.ts: a home loan at 8.5%, applicant 1 aged 50 with business income of 12,00,000 a year,
// applicant 2 aged 60 with professional income of 9,00,000, no running EMIs. Both count 1,75,000 a month for 15 years, the
// first 50,000 kept: room 1,25,000; then applicant 1 alone for 10 years, 40% kept: room 60,000. Tiers carry 1,40,52,000
// (1,25,000 for months 1 to 180, then 59,999), 13,59,000 more than one EMI's 1,26,93,000, 10.7%: so tiers lead; at 9.30% the
// tiers carry 1,32,75,000 (EL-7 point 1). The page is one sheet of boxes (ELIG13, EL-17); the default path asks R1 20 questions
// plus the tenure and the loan wanted, Rahul's ceiling of 22 (rule 17): the rows marked asked, and those two. ELIG6c (D-POL-40)
// raised it from 20: each applicant's business tax became the tick and the last ITR's tax (Rahul, 01-12-2026: "we need the
// customer to tick that the income is available for last three years or not", "tax is also taken from that").
check('eligibility-1', '/eligibility/', async () => {
  const { ctx, page, v } = await open('/eligibility/', { scheme: 'light' });
  if (await page.getByTestId('elig-largest').count()) v('the eligibility shows a loan before anything is typed');
  // R1 box by box on the sheet (eligR1 and walkEligibility, shared with the design review).
  await walkEligibility(page, eligR1(), { unknown: (step) => v(`the eligibility asks "${step}" of case R1, a question the walk does not know`) });
  // The sheet (ELIG13, EL-17): every box the engine asks for stays on the page. Rule 17's count for case R1 is what it
  // was on the cards: the boxes that must be filled, each applicant's incomes as one, and the three it has always held
  // though they may be left blank (the year before, the tenure, the loan wanted). Rahul's 22.
  const sheetOf = () => page.getByTestId('elig-sheet').evaluate((s) => {
    const n = (q) => s.querySelectorAll(q).length;
    return { boxes: [...s.querySelectorAll('[data-cell]')].map((x) => ({ k: x.dataset.cell, optional: x.dataset.optional !== undefined, box: x.dataset.box, per: x.dataset.per ?? '',
      said: x.querySelector('[data-testid="cell-per"]')?.textContent?.trim() ?? '', income: !!x.closest('[data-testid="sheet-income"]') })),
      applicants: n('section[data-section="applicant"]'), addApplicant: n('[data-testid="elig-add-applicant"]'), removeApplicant: n('[data-testid="sheet-remove-applicant"]'),
      addIncome: n('[data-testid="sheet-add-income"]'), incomes: n('[data-testid="sheet-income"]'), removeIncome: n('[data-testid="sheet-remove-income"]'),
      loans: n('[data-testid="sheet-loan"]'), addLoan: n('[data-testid="elig-add-loan"]'), removeLoan: n('[data-testid="sheet-remove-loan"]'),
      sections: n('section[data-section]'), links: document.querySelectorAll('[data-testid="sheet-nav"] a').length };
  });
  const sheet = await sheetOf();
  const asked = sheet.boxes.filter((x) => !x.optional || /^(priorProfit|years|wanted)\|/.test(x.k)).length + sheet.applicants;
  if (asked > 22) v(`the eligibility asks case R1 ${asked} questions on its default path, over Rahul's 22 (CLAUDE.md rule 17)`);
  // Every list has Add and Remove (EL-17: "add more things or delete things"), and every section its link.
  const lists = (s, when) => {
    if (s.addApplicant !== 1 || s.removeApplicant !== s.applicants) v(`the eligibility's sheet, ${when}: ${s.applicants} applicants, ${s.addApplicant} Add and ${s.removeApplicant} Remove`);
    if (s.addIncome !== s.applicants || s.removeIncome !== s.incomes) v(`the eligibility's sheet, ${when}: ${s.incomes} incomes of ${s.applicants} applicants, ${s.addIncome} Add and ${s.removeIncome} Remove`);
    if (s.loans && (s.addLoan !== 1 || s.removeLoan !== s.loans)) v(`the eligibility's sheet, ${when}: ${s.loans} running loans, ${s.addLoan} Add and ${s.removeLoan} Remove`);
    if (s.links !== s.sections) v(`the eligibility's sheet, ${when}: ${s.sections} sections and ${s.links} links to them`);
    // A month or a year, said on the box (EL-17: "It should be made clear whether we are asking for monthly or annual").
    for (const x of s.boxes) if (x.box === 'money' && x.income && (!x.per || x.said !== x.per)) v(`the eligibility's sheet, ${when}: the box ${x.k} of an income does not say a month or a year`);
  };
  lists(sheet, 'case R1');
  await expectFigures(page, v, 'elig-largest', '1,40,52,000', 'case R1');
  await layout(page, v, 'case R1\'s answer, 390 px'); // UX-19.4: the answer's headline over the lines under it, among the rest
  // RC-2: R1 wants 2 Cr, more than any way carries: the answer lists what could carry it, each opening its question.
  // MEND1c (RC-2 carried): the check that makes it work, the DSCR's carried; the count, the cause drawn (the 2 Cr as one
  // EMI over the one-EMI tenure, 180 months, 1,96,948 against the room of 1,25,000: 71,948 short, and again 112.5% less
  // 71.4% of 1,75,000), the plans least change first (the smaller loan last, as the answer repays it), a lock.
  await expectText(page, v, 'elig-mend-count', /^1 of 2 limits missed: what your income supports\.$/, 'MEND1c: case R1 short of the loan wanted');
  if (!(await page.getByTestId('elig-mend-chart').count())) v('MEND1c: case R1\'s check draws no room against the EMI');
  await expectText(page, v, 'elig-mend-cause', /^Why: Years 1 to 15, the tightest stretch/, 'MEND1c: case R1\'s cause, a ledger (UX-41.1)');
  await expectFigures(page, v, 'elig-mend-cause', '… 1,96,948 … 71,948', 'MEND1c: case R1\'s EMI and its room short');
  const plansOf = () => page.locator('[data-testid="elig-fix"] [data-testid^="use-"]').evaluateAll((b) => b.map((x) => x.dataset.testid));
  const ids = await plansOf();
  if (ids.at(-1) !== 'use-smaller') v(`MEND1c: case R1's plans read ${ids.join(', ')}, the smaller loan not last`);
  await page.getByTestId('elig-lock-money').click();
  if ((await plansOf()).includes('use-smaller')) v('MEND1c: "I cannot bring more money" leaves the smaller loan');
  await page.getByTestId('elig-lock-money').click();
  const text = async (l) => ((await l.first().textContent({ timeout: 3000 }).catch(() => '')) ?? '').replace(/\s+/g, ' ');
  const tiers = await text(page.getByTestId('elig-tiers'));
  if (!/Months 1 to 180.*1,25,000 a month.*Months 181 to 300.*59,999 a month.*The last EMI is ₹59,809/.test(tiers)) v(`case R1's tiers read "${tiers.slice(0, 200)}"`);
  // EL-15 point 2 ("Why are we telling the user up to four? Does the user need to know?"): the answer says what is paid and when, never how many tiers the engine may draw.
  if (/tiers here|up to four, one where|room your income leaves/i.test(await text(page.locator('main')))) v('the eligibility tells the user how many tiers it may draw, or the room its income leaves (EL-15 point 2)');
  const one = await text(page.locator('[data-testid="elig-ways"] [data-way="emi"]'));
  if (!/1,26,93,000/.test(one)) v(`case R1's one EMI reads "${one.slice(0, 160)}", want 1,26,93,000`);
  // ELIG8 (EL-14 point 2, "tapping One EMI did nothing"): one list, a tap makes the way the answer, the headline follows;
  // each row says what it gives and costs against one EMI, and the map names the ways beaten on both.
  await page.locator('[data-testid="elig-ways"] [data-key="emi"] button').click();
  await expectFigures(page, v, 'elig-largest', '1,26,93,000', 'case R1 with one EMI tapped');
  if ((await page.locator('[data-testid="elig-ways"] [data-key="emi"] button').getAttribute('aria-pressed')) !== 'true') v('ELIG8: the way tapped is not marked as the answer');
  if (!/₹13\.59 lakh more loan for/.test(await text(page.locator('[data-testid="elig-ways"] [data-key="tiered-2"]')))) v('ELIG8: the tiers do not say what they give against one EMI');
  await page.locator('[data-testid="elig-ways"] [data-key="tiered-2"] button').click();
  await expectFigures(page, v, 'elig-largest', '1,40,52,000', 'case R1 with the tiers tapped back');
  // The rate moves the loan (EL-7 point 1): at 9.30% the tiers carry 1,32,75,000, 7,77,000 less.
  await page.locator('#elig-rate').evaluate((el) => { el.value = '9.3'; el.dispatchEvent(new Event('input', { bubbles: true })); });
  await expectFigures(page, v, 'elig-rate-largest', '1,32,75,000', 'case R1 at 9.30%');
  if (!/−₹7,77,000/.test(await text(page.getByTestId('elig-rate-change')))) v(`case R1 at 9.30% changes by "${await text(page.getByTestId('elig-rate-change'))}", want −₹7,77,000`);
  // No list repeats a button or link (EL-7 point 2, "Why so many change buttons"): at most two of one name in a list.
  const repeats = await page.locator('main').evaluate((m) => [...m.querySelectorAll('ul, ol')].flatMap((l) => {
    const n = {};
    for (const b of l.querySelectorAll('button, a[href]')) if (b.closest('ul, ol') === l) { const k = (b.getAttribute('aria-label') ?? b.textContent ?? '').replace(/\s+/g, ' ').trim(); n[k] = (n[k] ?? 0) + 1; }
    return Object.entries(n).filter(([, c]) => c > 2).map(([k, c]) => `"${k}" ${c} times`);
  }));
  if (repeats.length) v(`a list on the eligibility repeats a button or link: ${repeats.join('; ')}`);
  await editsAfter(page, v, lists, 'at 390 px');
  // The paper, read back: each tier's months and EMI, PDF, Excel and Word alike (lender-documents).
  const save = saver(page, v);
  const pdf = await save('elig-download-pdf');
  if (pdf.name !== 'home-loan-eligibility.pdf') v(`the eligibility PDF is named "${pdf.name}"`);
  const paper = (await pdfPages(pdf.bytes).catch((e) => [`(not read: ${e.message})`])).join('\n');
  if (!/1,40,52,000/.test(paper) || !/181 to 300/.test(paper) || !/59,999/.test(paper) || !/3,75,00,000/.test(paper)) v(`the eligibility PDF does not read back case R1's tiers and limits: ${paper.slice(0, 160)}`);
  const book = await workbook((await save('elig-download-xlsx')).bytes).catch((e) => v(`the eligibility's Excel copy is not read: ${e.message}`)) ?? [];
  if (book.map((x) => x.sheet).join('|') !== 'Eligibility|Asked|Income') v(`the eligibility's Excel copy holds ${JSON.stringify(book.map((x) => x.sheet))}`);
  const { lines, messages } = await docxLines((await save('elig-download-docx')).bytes).catch((e) => ({ lines: [], messages: [{ message: e.message }] }));
  if (messages.length || !lines.some((l) => /Tier 2 \| 181 to 300 \| ₹59,999 a month \| 10 years, from applicant 1’s business profit/.test(l))) v(`the eligibility's Word copy reads back ${JSON.stringify(lines.slice(0, 6))} ${JSON.stringify(messages).slice(0, 120)}`);
  await ctx.close();
});

// The same edits on a desktop (EL-17, D-8: a point holds on both screens), and no box wider than the screen.
check('eligibility-2', '/eligibility/', async () => {
  const { ctx, page, v } = await open('/eligibility/', { scheme: 'light', width: 1440 });
  await walkEligibility(page, eligR1(), { unknown: (step) => v(`the eligibility at 1440 px asks "${step}" of case R1, a question the walk does not know`) });
  await expectFigures(page, v, 'elig-largest', '1,40,52,000', 'case R1 at 1440 px');
  await editsAfter(page, v, () => {}, 'at 1440 px');
  await ctx.close();
});

// The pension loan (ELIG9, D-POL-55), case PL of tests/eligibility.test.ts: born 62 years before the fixed day, a pension
// of 60,000 a month before tax (under the rebate, so no tax), the loan to end by 75, 10% over 10 years: 40% of the gross
// kept, 24,000; room 36,000; 36,000 × a(120) at 10/1200 = 27,24,161.88 → 27,24,000. Rahul's questions for it: the loan,
// the date of birth, the pension, the age the loan ends by, the running EMIs, the rate and the tenure; the tax rate, the
// take-home and the loan wanted may be skipped: ten at most (rule 17).
check('eligibility-3', '/eligibility/', async () => {
  const { ctx, page, v } = await open('/eligibility/', { scheme: 'light' });
  const now = new Date(FIXED_AT), born = `01-${String(now.getMonth() + 1).padStart(2, '0')}-${now.getFullYear() - 62}`;
  await walkEligibility(page, { loan: 'pension', dob: born, pension: '60000', pensionTaxPct: null, exitAge: '75', anyRunning: 'false', rate: '10', years: '10', takeHome: null, wanted: null },
    { unknown: (step) => v(`the pension loan asks "${step}", a question the walk does not know`) });
  const asked = await page.locator('[data-testid="elig-sheet"] [data-cell]').count();
  if (asked > 10) v(`the pension loan asks ${asked} questions on its default path, over Rahul's 10 (CLAUDE.md rule 17, D-POL-55)`);
  await expectFigures(page, v, 'elig-largest', '27,24,000', 'case PL, the pension loan');
  await ctx.close();
});

// WIZ1 (Rahul, 09-12-2026: "make it a test that has to be passed"; docs/DESIGN.md "The wizard test", scripts/wizard-checks.mjs).
// The case so far on every page that asks, after its first answer: beside the step at 1440 px and in view to the step's
// end, reading the answer back and counting what is left; a bar at 390 px that stays in view and opens the entries. Written
// to the contract ([data-case-rail], [data-case-bar], [data-case-entry], [data-case-left]): a page without it fails plainly.
for (const [path, { name }] of Object.entries(ASKING)) check(name, path, async () => {
  let said = () => {};
  await caseSummary(path, async (width) => { const o = await open(path, { scheme: 'light', width }); said = o.v; return o; }, (m) => said(`the case so far, ${m}`));
});
// The eligibility's Simple steps walked with case R1 at 1440 px (ELIG18), as the sheet is walked above: progress said on
// every step, at most four boxes a step, every entry read back, a figure changed three steps back with every later answer
// kept, and an income added and deleted after the answer, the delete undone (the wizard test, points 2 and 5 to 9).
check('wizard-eligibility', '/eligibility/', async () => {
  const { ctx, page, v } = await open('/eligibility/', { scheme: 'light', width: 1440 });
  await wizardWalk(page, (m) => v(`the wizard test: ${m}`));
  await ctx.close();
});

// The site-wide checks, each a named check too, in the same tabs.
const siteWide = (name, fn, none) => { let got = none; checkAll(name, null, async () => { got = await fn(); }); return () => got; };
// The design team's measured checks (docs/DESIGN.md): every page at 360 and 1280 px, light and dark, 320 px, reduced motion.
const designOf = siteWide('design', () => designChecks({ browser, BASE, pages, violations }), { lines: 0 });
// F-1 point 1: no word on a tool page shows in part, in any state, at any width from 360 to 1440 px. WIZ1: the room and the
// proportion read the same states as the window widens, each its own named check (`space`, `proportion`), so a state is
// set once for the three: `space` on every tool page and the home at 1024, 1440 and 1920 px, light (docs/DESIGN.md "Room on
// purpose": nothing with a surface, no control or bar across the window, none past the page's measure); `proportion` on
// every tool page at 390 to 1920 px (Rahul's repeat 7: a figure at most 56 px, a page title at most 36).
const SWEEP = ['clips', 'space', 'proportion'].filter((n) => !ONLY || ONLY.has(n));
let clipsGot = { looks: 0 };
if (SWEEP.length) {
  const as = (name, x) => inCheck.run(name, () => violations.push(x));
  const also = [];
  if (SWEEP.includes('space')) {
    const said = new Set();
    also.push({ widths: SPACE_WIDTHS, on: (p) => p === '/' || TOOL_PAGES.includes(p), measure: async (page, { path, state, width }) => {
      // A part said once a state, at the narrowest window it fails at.
      for (const x of await page.evaluate(spaceFindings)) if (!said.has(`${path}|${state}|${x.sel}`)) { said.add(`${path}|${state}|${x.sel}`); as('space', `space: ${path} ${state} ${width} px: ${x.text}`); }
    } });
  }
  if (SWEEP.includes('proportion')) {
    const said = new Set();
    also.push({ widths: PROPORTION_WIDTHS, on: (p) => TOOL_PAGES.includes(p), measure: async (page, { path, state, width }) => {
      for (const x of await page.evaluate(proportionFindings, [FIGURE_MAX, TITLE_MAX])) if (!said.has(`${path}|${state}|${x}`)) { said.add(`${path}|${state}|${x}`); as('proportion', `proportion: ${path} ${state} ${width} px: ${x}`); }
    } });
  }
  ran.push(...SWEEP.slice(1));
  runCheck(SWEEP[0], null, async () => {
    if (also.length) for (const x of await measuresOwn(browser)) { const name = x.startsWith('space') ? 'space' : 'proportion'; if (SWEEP.includes(name)) as(name, x); }
    clipsGot = await clipSweep({ browser, BASE, pages, violations, clips: SWEEP.includes('clips'), also });
  });
}
const clipsOf = () => clipsGot;
const asksOf = siteWide('asks', () => questionsCheck({ browser, BASE, pages, violations }), { pages: 0 });
const forbiddenOf = siteWide('forbidden', () => forbiddenChecks({ browser, BASE, pages, motion: MOTION, violations }), {});
await Promise.all(running);
const design = designOf(), clips = clipsOf(), asks = asksOf(), forbidden = forbiddenOf();
await browser.close();
server.close();
if (PART !== undefined) {
  console.log(RESULT + JSON.stringify({ violations, ran, failed: [...failedChecks], design: design.lines, looks: clips.looks, asks: asks.pages, weight: forbidden.weight ?? 0,
    timed: timings.length, slowest: Math.max(0, ...timings.map((t) => t[1])), cap: FAIL_MS }));
  process.exit(0);
}
await report(violations);
const left = SHARD ? null : endRun({ before: lastRun, checked: pages, all: built, violations });
if (!SHARD) endChecks(ran, [...failedChecks]);
console.log(`site check: ${pages.length} pages at 390 px, light and dark: ${violations.length} violations${SHARD ? ` (part ${SHARD.join(' of ')}: ${pages.join(' ')}; ${Math.round((Date.now() - T0) / 1000)} s)` : quick ? ` (${flags.join(' ')}: ${pages.join(' ')}; the full check before a PR)` : ''}`);
if (left) console.log(`--failed next opens ${left.pages === 'all' ? `every page (${left.why})` : left.pages.join(' ')}`);
console.log(`design checks: ${design.lines} findings; words whole in ${clips.looks} looks at ${CLIP_WIDTHS.join(', ')} px; questions as each page loads: ${asks.pages} pages within scripts/load-baseline.json; ${forbidden.weight ? `home weighs ${forbidden.weight} KB as it loads` : 'no motion check (home not touched)'}`);
console.log(`downloads on a slow phone (CPU ×4): ${timings.length} timed, slowest ${Math.max(0, ...timings.map((t) => t[1]))} ms (aim ${SLOW_MS} ms, fails past ${FAIL_MS} ms)`);
for (const x of violations) console.log(`  - ${x}`);
// In CI each violation is also an annotation, readable where the job's log is not (UX4).
if (process.env.GITHUB_ACTIONS) for (const x of violations) console.log(`::error title=site check::${String(x).replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A')}`);
process.exit(violations.length ? 1 : 0);
