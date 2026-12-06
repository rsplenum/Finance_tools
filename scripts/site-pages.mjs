/**
 * The pages a site check opens. `--quick` (CHK1, D-TECH-63; CHK2): the pages a change reaches, read from the build: those
 * whose built bytes differ from the merge-base's (pagesReached), the hand-kept table below only when the base cannot be built. `--failed` (SHIP1): the pages
 * the last runs left failing, kept in LAST_RUN, a file git ignores; with both, the pages of either. For the local loop
 * only: CI's full check decides done (D-TECH-68).
 * Cautious: a file is one page's only when it sits in that page's own place; anything shared (Base, the engine, the
 * data, the checks themselves, a file this table does not know) means every page. A tool's folder is home's too, since
 * home imports each tool's model and case. Files the built site and the site check never read touch no page.
 * The full check stays the default before a PR and in CI.
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join, posix, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const LAST_RUN = fileURLToPath(new URL('../.site-check-failed.json', import.meta.url));

const POLICIES = ['/privacy/', '/terms/', '/not-advice/', '/refunds/', '/contact/', '/about/'];
const OWN = [
  [/^site\/src\/home\//, ['/']],
  [/^site\/src\/dscr\//, ['/dscr/', '/']],
  [/^site\/src\/estimate\//, ['/estimate/', '/']],
  [/^site\/src\/report\//, ['/project-report/', '/']],
  [/^site\/src\/cma\//, ['/cma/', '/']],
  [/^site\/src\/clients\//, ['/clients/', '/dscr/', '/project-report/', '/cma/', '/projections/', '/eligibility/']],
  [/^site\/src\/(Policy\.astro|policy\.ts)$/, POLICIES],
  [/^site\/src\/privacy\.ts$/, ['/privacy/']],
  [/^site\/sitemap\.mjs$/, ['/site-map/']],
];
// Never read by the build or the site check. docs/TRADEMARKS.md, docs/twins.json and tests/fixtures/ are (the brand
// notice, U1; the worked figures, through figures.mjs, MAP1; the drafts, REP2).
const NONE = [
  /^docs\/(?!(TRADEMARKS\.md|twins\.json)$)/, /^tests\/(?!fixtures\/)/, /^\.claude\//, /^portable\//, /^\.github\//, /^[^/]+\.md$/,
  /^worker\/(?!src\/event-shape\.ts$)/,
  /^scripts\/(verify|ship|preflight|test-pick|doc-ids|doc-sizes|review-dates|rules-doc|hosts|usage|design-review|words-dump|look-report|docs-only)\.mjs$/,
];
/** Whether the build or the site check reads a file: verify keeps their pass across a change only to files they never read. */
export const readBySite = (f) => !NONE.some((r) => r.test(f));

/** The pages among `all` that `files` touch by the hand-kept table; `all` itself when any file is shared or unknown.
 * Since CHK2 only the stand-in when the base cannot be built (pagesReached). */
export function pagesFor(files, all) {
  const out = new Set();
  for (const f of files) {
    if (NONE.some((r) => r.test(f))) continue;
    const page = f.match(/^site\/src\/pages\/([^/]+)\.astro$/)?.[1];
    const own = page ? [page === 'index' ? '/' : page === '404' ? '/404.html' : `/${page}/`] : OWN.find(([r]) => r.test(f))?.[1];
    if (!own) return all;
    for (const p of own) out.add(p);
  }
  return all.filter((p) => out.has(p));
}

/** The files this branch changes against origin/main, committed or not; null when that base is not here. CHANGED_FILES
 * (comma-separated, empty for none) stands in for them: to try the mapping, and for verify --failed, the files changed
 * since the last run. */
export function changedFiles() {
  if (process.env.CHANGED_FILES !== undefined) return process.env.CHANGED_FILES.split(',').filter(Boolean);
  const git = (args) => spawnSync('git', args, { encoding: 'utf8' });
  const base = git(['merge-base', 'HEAD', 'origin/main']);
  if (base.status !== 0) return null;
  const lists = [['diff', '--name-only', base.stdout.trim()], ['ls-files', '--others', '--exclude-standard']].map((a) => git(a).stdout);
  return [...new Set(lists.join('\n').split('\n').filter(Boolean))];
}

/** The page a violation names at its start (`/dscr/ (light): …`, `/cma/?case=home (dark): …`, `design: /cma/ 320 px: …`), or null: none of `all`. */
export function pageOf(violation, all) {
  const text = String(violation).replace(/^design: /, '');
  return [...all].sort((a, b) => b.length - a.length).find((p) => text.startsWith(p) && /^($|[\s:(?#])/.test(text.slice(p.length))) ?? null;
}

const read = (file) => { try { return JSON.parse(readFileSync(file, 'utf8')); } catch { return null; } };

/** The built pages the last runs left failing, or null for every page: no record, a run that passed, one that stopped
 * before its end, or a violation that named no page. */
export function failedPages(all, file = LAST_RUN) {
  const pages = read(file)?.pages;
  const left = Array.isArray(pages) ? all.filter((p) => pages.includes(p)) : [];
  return left.length ? left : null;
}

/** Before a run: a run that stops before its end leaves every page for next time. Gives back what was on record. */
export function startRun(file = LAST_RUN) {
  const before = read(file);
  writeFileSync(file, JSON.stringify({ pages: 'all', why: 'the last run stopped before its end' }) + '\n');
  return before;
}

/** After a run that opened `checked`: the pages failing now, and those failing before that this run did not open, so a
 * fix on one page never hides a failure on another; none left removes the record (every page next time). A violation
 * that names no page means every page. Gives back the record written, or null. */
export function endRun({ file = LAST_RUN, before, checked, all, violations }) {
  const now = violations.map((x) => pageOf(x, all));
  const whole = all.every((p) => checked.includes(p));
  const why = now.includes(null) ? `a violation names no page: ${String(violations[now.indexOf(null)]).slice(0, 80)}`
    : before?.pages === 'all' && !whole ? before.why : null;
  const kept = Array.isArray(before?.pages) ? before.pages.filter((p) => all.includes(p) && !checked.includes(p)) : [];
  const record = why ? { pages: 'all', why } : { pages: [...new Set([...kept, ...now])].sort() };
  if (record.pages.length) writeFileSync(file, JSON.stringify(record) + '\n');
  else if (existsSync(file)) unlinkSync(file);
  return record.pages.length ? record : null;
}

const DIST = fileURLToPath(new URL('../site/dist/', import.meta.url));
const ROOT = fileURLToPath(new URL('..', import.meta.url));
// What a build makes afresh each time, and no check reads: an island's id, a PDF's dates.
const FRESH = { '.html': [/ uid="[^"]*"/g], '.pdf': [/\/(CreationDate|ModDate) \(D:[^)]*\)/g] };
const REF = /["'`(=,]\s*(\.{0,2}\/(?:[\w@~.-]+\/)*[\w@~.-]+\.[A-Za-z0-9]{1,5})(?=[?#"'`)\s,])/g;

/**
 * CHK2: each built page's fingerprint, from the build itself: a hash of its HTML and of every built file it loads,
 * followed through the scripts and styles (names and `./` imports alike), with what a build makes afresh taken out.
 * '*' is the hash of the built files no page names, which a page may still fetch by a name it puts together.
 */
export function fingerprints(dist = DIST) {
  const files = new Set(readdirSync(dist, { recursive: true }).map((f) => String(f).split('\\').join('/')).filter((f) => !existsDir(join(dist, f))));
  const memo = new Map();
  const body = (f) => {
    if (!memo.has(f)) {
      const ext = posix.extname(f), text = readFileSync(join(dist, f), 'latin1');
      memo.set(f, (FRESH[ext] ?? []).reduce((t, r) => t.replace(r, ''), text));
    }
    return memo.get(f);
  };
  const refs = (f) => {
    if (!/\.(html|m?js|css|json|svg|webmanifest)$/.test(f)) return [];
    return [...body(f).matchAll(REF)].map((m) => (m[1].startsWith('/') ? m[1].slice(1) : posix.normalize(posix.join(posix.dirname(f), m[1])))).filter((x) => files.has(x));
  };
  const hash = (list) => createHash('sha256').update(list.map((x) => `${x}\0${createHash('sha256').update(body(x), 'latin1').digest('hex')}`).join('\n')).digest('hex');
  const out = {}, named = new Set();
  for (const html of [...files].filter((f) => f.endsWith('.html'))) {
    const seen = new Set([html]), todo = [html];
    while (todo.length) for (const r of refs(todo.pop())) if (!seen.has(r) && !r.endsWith('.html')) { seen.add(r); todo.push(r); }
    for (const x of seen) named.add(x);
    out['/' + html.replace(/(^|\/)index\.html$/, '$1')] = hash([...seen].sort());
  }
  out['*'] = hash([...files].filter((f) => !named.has(f)).sort());
  return out;
}
const existsDir = (p) => { try { readdirSync(p); return true; } catch { return false; } };

/** The built pages' fingerprints at the merge-base with origin/main, built once in a worktree beside this one and kept in
 * .git/site-base.json against that commit; null when the base or its build is not to be had. */
export function baseFingerprints(cwd = ROOT) {
  const git = (args, at = cwd) => spawnSync('git', args, { cwd: at, encoding: 'utf8' });
  const sha = git(['merge-base', 'HEAD', 'origin/main']).stdout.trim();
  if (!sha) return null;
  const p = git(['rev-parse', '--git-path', 'site-base.json']).stdout.trim(), file = isAbsolute(p) ? p : join(cwd, p);
  const kept = read(file);
  if (kept?.sha === sha && kept.fp) return kept.fp;
  const dir = mkdtempSync(join(tmpdir(), 'site-base-'));
  try {
    if (git(['worktree', 'add', '--detach', '--force', dir, sha]).status !== 0) return null;
    symlinkSync(join(cwd, 'node_modules'), join(dir, 'node_modules'));
    if (spawnSync('npm', ['run', '-s', 'build'], { cwd: dir, encoding: 'utf8', stdio: 'ignore' }).status !== 0) return null;
    const fp = fingerprints(join(dir, 'site', 'dist'));
    try { writeFileSync(file, JSON.stringify({ sha, fp }) + '\n'); } catch { /* a convenience: the next run builds the base again */ }
    return fp;
  } finally {
    git(['worktree', 'remove', '--force', dir]);
    rmSync(dir, { recursive: true, force: true });
    git(['worktree', 'prune']);
  }
}

// Files whose every effect on a page shows in the build. The site check reads site.ts and price.json itself too.
const BUILT = [/^site\/src\/(?!site\.ts$)/, /^site\/public\//, /^engine\/(?!data\/price\.json$)/];

/**
 * CHK2 (Rahul, 29-11-2026): the pages a change reaches, mapped from the code at each run: those whose built bytes differ
 * from the same page built at the merge-base, which CI keeps green. A mention, a source or a date no page shows leaves
 * every page the same. Every page when a changed file is one the site check reads besides the build (its scripts, the
 * fixtures, the config, the lockfile), or the built files no page names differ; the hand-kept table when the base cannot
 * be built. Gives back { pages, why }.
 */
export function pagesReached(all, files, { now = () => fingerprints(), base = () => baseFingerprints() } = {}) {
  const read = files.filter(readBySite);
  if (!read.length) return { pages: [], why: 'no file the site reads changed' };
  const input = read.find((f) => !BUILT.some((r) => r.test(f)));
  if (input) return { pages: all, why: `the site check reads ${input} besides the build` };
  const b = base(), n = now();
  if (!b) return { pages: pagesFor(files, all), why: 'the base could not be built: the hand-kept table' };
  if (b['*'] !== n['*']) return { pages: all, why: 'a built file no page names changed' };
  const pages = all.filter((p) => b[p] !== n[p]);
  return { pages, why: `built against the merge-base: ${pages.length} of ${all.length} pages differ` };
}

/** About how many seconds each page's checks take in CI, against 10 for a page this table does not name: only to balance
 * the parts of a split run (CHK2, CHK3), never to choose what is checked. Measured 29-11-2026 in CI run 46310776022, one page a
 * part; a wrong figure makes a part slower, never a check fewer. */
const WEIGHT = { '/project-report/': 180, '/dscr/': 124, '/estimate/': 107, '/cma/': 75, '/': 61, '/project-report/specimen/': 37,
  '/projections/': 19, '/eligibility/': 18, '/repayment-schedule/': 14 };
const LIGHT = 10;

/** `pages` split into at most `n` parts of about equal weight, the heaviest first, each page in exactly one part. */
export function splitPages(pages, n) {
  const parts = Array.from({ length: Math.max(1, n) }, () => ({ pages: [], w: 0 }));
  for (const p of [...pages].sort((a, b) => (WEIGHT[b] ?? LIGHT) - (WEIGHT[a] ?? LIGHT) || a.localeCompare(b))) {
    const least = parts.reduce((m, x) => (x.w < m.w ? x : m));
    least.pages.push(p);
    least.w += WEIGHT[p] ?? LIGHT;
  }
  return parts.filter((x) => x.pages.length).map((x) => x.pages.sort());
}

/** CHK3: CI's full check runs the site check as N jobs at once, each `--shard=i/N` (its part of `splitPages`), each
 * writing what it opened. Gives every gap, none when the parts together are the whole check: each part 1 to N reported
 * once and ran to its end, all built the same pages, and every built page was opened by exactly one part, so a page
 * added later can never fall between the parts. */
/** A part re-run in CI writes `<part>-a<attempt>.json` beside its earlier attempts' files (a re-run keeps the run's
 * artifacts): of each part only the latest attempt's report counts, so a part that passed on its re-run is not failed by
 * its first attempt (PR #390). A file without an attempt counts as attempt 0. */
export function latestAttempts(files) {
  const at = (name) => Number(/-a(\d+)\.json$/.exec(name)?.[1] ?? 0), last = new Map();
  for (const f of files) { const k = f.report.shard, held = last.get(k); if (!held || at(f.name) > at(held.name)) last.set(k, f); }
  return [...last.values()].map((f) => f.report);
}
export function shardsCover(reports) {
  if (!reports.length) return ['no part of the site check reported'];
  const gaps = [], n = reports[0].of, built = reports[0].built ?? [], key = JSON.stringify(built);
  if (!Number.isInteger(n) || n < 1) gaps.push(`a part says it is one of ${n} parts`);
  if (!built.length) gaps.push('the parts built no page');
  for (const r of reports) {
    if (r.of !== n) gaps.push(`part ${r.shard} is one of ${r.of} parts, the others of ${n}`);
    if (JSON.stringify(r.built ?? []) !== key) gaps.push(`part ${r.shard} built other pages: ${(r.built ?? []).join(' ')}`);
    if (r.finished !== true) gaps.push(`part ${r.shard} stopped before its end`);
    if (r.motion !== true) gaps.push(`part ${r.shard} left out the motion checks (forbidden-checks.mjs) on its pages`);
    if (!Number.isInteger(r.shard) || r.shard < 1 || r.shard > n) gaps.push(`a part numbered ${r.shard} of ${n}`);
  }
  for (let i = 1; i <= n; i++) {
    const c = reports.filter((r) => r.shard === i).length;
    if (c !== 1) gaps.push(`part ${i} of ${n} reported ${c} times, want once`);
  }
  // KEEP1: a page a part kept (it passed before on the same bytes and the same check) counts as that part's, as if opened.
  const opened = reports.flatMap((r) => [...(r.pages ?? []), ...(r.kept ?? [])]);
  for (const p of built) {
    const c = opened.filter((x) => x === p).length;
    if (c !== 1) gaps.push(`${p} was opened by ${c} parts, want 1`);
  }
  for (const p of new Set(opened)) if (!built.includes(p)) gaps.push(`${p} was opened but is not a built page`);
  return gaps;
}

/**
 * KEEP1 (Rahul, 05-12-2026: "what was passed in that check will stay passed"): CI keeps each page that passed, by its
 * fingerprint, under a key for the check itself: a hash of every tracked file the site check reads besides the build (its
 * scripts, the fixtures, the configs, the lockfile and so the browser), the same files that make `pagesReached` open
 * every page. A later run skips a page whose fingerprint and key both match, so a fix re-checks only the pages it moved
 * and those that failed. Null when git cannot list the files.
 */
export function checkKey(cwd = ROOT) {
  const r = spawnSync('git', ['ls-files', '-s'], { cwd, encoding: 'utf8', maxBuffer: 1 << 26 });
  if (r.status !== 0) return null;
  const read = r.stdout.split('\n').filter(Boolean).map((l) => l.split('\t')).filter(([, f]) => readBySite(f) && !BUILT.some((x) => x.test(f)));
  return createHash('sha256').update(read.map(([meta, f]) => `${meta.split(' ')[1]} ${f}`).join('\n')).digest('hex');
}

/** The pages of `part` a run may skip: those `memory` holds as passed under the same key, on the same bytes. */
export function keptPages(part, memory, key, fp) {
  if (!memory || !key || memory.key !== key || !fp || memory.unnamed !== fp['*']) return [];
  return part.filter((p) => fp[p] && memory.pages?.[p] === fp[p]);
}

/** A part's passes: the fingerprint of each page it kept or opened with no violation naming it; none when a violation
 * names no page (it may be any page's). */
export function passesOf({ opened, kept, violations, all, fp }) {
  const named = violations.map((v) => pageOf(v, all));
  if (named.some((p) => !p)) return Object.fromEntries(kept.map((p) => [p, fp[p]]));
  return Object.fromEntries([...kept, ...opened.filter((p) => !named.includes(p))].filter((p) => fp[p]).map((p) => [p, fp[p]]));
}

/** CI's next memory from the parts' latest reports: one key and the passes of all; null when the parts disagree on either. */
export function memoryOf(reports) {
  const keys = new Set(reports.map((r) => r.key)), unnamed = new Set(reports.map((r) => r.unnamed));
  if (!reports.length || keys.size !== 1 || unnamed.size !== 1 || !reports[0].key) return null;
  return { key: reports[0].key, unnamed: reports[0].unnamed, pages: Object.assign({}, ...reports.map((r) => r.passed ?? {})) };
}

/** The pages a run opens: the change's (`--quick`, null files for every page), the last failures' (`--failed`), or both. */
export function pagesToOpen(all, { quick = false, failed = false, files = null, file = LAST_RUN, reach = (f, a) => pagesReached(a, f).pages } = {}) {
  const picks = [quick && (files ? reach(files, all) : all), failed && (failedPages(all, file) ?? all)].filter(Boolean);
  return picks.length ? all.filter((p) => picks.some((w) => w.includes(p))) : all;
}

function selfTest() {
  const dir = mkdtempSync(join(tmpdir(), 'site-failed-')), file = join(dir, 'last.json');
  const all = ['/', '/cma/', '/dscr/', '/estimate/', '/project-report/', '/404.html'];
  const cases = [];
  const check = (name, got, want) => cases.push({ name, ok: JSON.stringify(got) === JSON.stringify(want), got });
  const run = (checked, violations) => endRun({ file, before: startRun(file), checked, all, violations });
  const open = (o) => pagesToOpen(all, { failed: true, file, reach: pagesFor, ...o });

  check('no record: every page', open(), all);
  run(all, ['/dscr/ (light): the average reads 1.44', '/cma/ at 390 px: ANIM1: still moves', 'design: /dscr/ 320 px: scrolls sideways']);
  check('a last run with two failed pages reruns just those two', open(), ['/cma/', '/dscr/']);
  check('with --quick, the pages of either', open({ quick: true, files: ['site/src/pages/estimate.astro'] }), ['/cma/', '/dscr/', '/estimate/']);
  check('with --quick and no file changed, the failed pages alone', open({ quick: true, files: [] }), ['/cma/', '/dscr/']);
  check('what the site never reads, and what it does', ['docs/HANDOFF.md', 'docs/TRADEMARKS.md', 'tests/x.test.ts', 'tests/fixtures/a.ts', 'site/src/x.ts'].map(readBySite), [false, true, false, true, true]);
  check('/ is its own page, never the start of every path', [pageOf('/ (dark): no h1', all), pageOf('/dscr/: x', all), pageOf('/404.html: x', all), pageOf('/cma/?case=home (dark): x', all)], ['/', '/dscr/', '/404.html', '/cma/']);
  run(['/dscr/'], []);
  check('a fix on one page keeps the other failing page', open(), ['/cma/']);
  run(['/estimate/'], ['/estimate/ (dark): a title missing']);
  check('a narrow run that fails keeps the earlier failures', open(), ['/cma/', '/estimate/']);
  run(['/cma/', '/estimate/'], []);
  check('a run that passed: every page', [existsSync(file), open()], [false, all]);
  run(all, ['/dscr/ (light): x', 'MAP1: sitemap.xml lists /old/, which is not a built page']);
  check('a violation without a page reruns all', open(), all);
  run(['/dscr/'], []);
  check('every page stays until a whole run', open(), all);
  startRun(file);
  check('a run that stopped before its end: every page', open(), all);
  run(all, ['/cma/ (light): x']);
  check('a whole run replaces every page by its failures', open(), ['/cma/']);
  writeFileSync(file, JSON.stringify({ pages: ['/gone/'] }));
  check('a failed page no longer built: every page', open(), all);
  // CHK2: the pages a change reaches, from the build. A planted site: two pages sharing a script, one with its own.
  const site = join(dir, 'dist'), put = (f, t) => { mkdirSync(dirname(join(site, f)), { recursive: true }); writeFileSync(join(site, f), t); };
  put('index.html', '<astro-island uid="a1" component-url="/_astro/Home.js"></astro-island><a href="/dscr/">x</a>');
  put('dscr/index.html', '<script type="module" src="/_astro/Dscr.js"></script><link rel="stylesheet" href="/_astro/base.css">');
  put('_astro/Home.js', 'import{a}from"./shared.js";'); put('_astro/Dscr.js', 'import{a}from"./shared.js";import"./own.js";');
  put('_astro/shared.js', 'export const a=1;'); put('_astro/own.js', 'x'); put('_astro/base.css', 'body{background:url(/fonts/a.woff2)}');
  put('fonts/a.woff2', 'f'); put('samples/a.pdf', '/CreationDate (D:20261129084611Z) body'); put('robots.txt', 'r');
  const fp0 = fingerprints(site), differ = (a, b) => Object.keys(a).filter((k) => a[k] !== b[k]).sort();
  const after = (f, t) => { const old = readFileSync(join(site, f), 'utf8'); put(f, t); const d = differ(fp0, fingerprints(site)); put(f, old); return d; };
  check('a page\'s own script, followed through ./ imports: that page only', after('_astro/own.js', 'y'), ['/dscr/']);
  check('a script both pages load: both', after('_astro/shared.js', 'export const a=2;'), ['/', '/dscr/']);
  check('a font named in a style sheet: the page that loads the style', after('fonts/a.woff2', 'g'), ['/dscr/']);
  check('an island\'s fresh id and a PDF\'s fresh date: no page', [after('index.html', '<astro-island uid="zz9" component-url="/_astro/Home.js"></astro-island><a href="/dscr/">x</a>'), after('samples/a.pdf', '/CreationDate (D:20270101000000Z) body')], [[], []]);
  check('a file no page names: the "every page" mark', [after('samples/a.pdf', 'other'), after('robots.txt', 's')], [['*'], ['*']]);
  const fp = { '/': 'h', '/dscr/': 'd', '*': 'x' }, reached = (files, base, now = fp) => pagesReached(all, files, { base: () => base, now: () => now });
  check('reached from the build: only the page whose bytes differ', reached(['engine/data/defaults.json'], { ...fp, '/dscr/': 'old' }), { pages: ['/dscr/'], why: 'built against the merge-base: 1 of 6 pages differ' });
  check('a mention no page shows: no page', reached(['engine/data/defaults.json'], fp).pages, []);
  check('a file the site check reads itself: every page', ['tests/fixtures/drafts.json', 'docs/twins.json', 'scripts/design-checks.mjs', 'site/src/site.ts', 'engine/data/price.json', 'site/astro.config.mjs', 'package-lock.json']
    .map((f) => reached([f], fp).pages.length), [6, 6, 6, 6, 6, 6, 6]);
  check('a file no page names changed: every page', reached(['site/public/robots.txt'], { ...fp, '*': 'old' }).pages, all);
  check('no base: the hand-kept table', reached(['site/src/dscr/X.tsx'], null), { pages: ['/', '/dscr/'], why: 'the base could not be built: the hand-kept table' });
  check('notes only: no page, and no build', pagesReached(all, ['docs/HANDOFF.md'], { base: () => { throw new Error('built'); } }).pages, []);

  const parts = splitPages(all, 3);
  check('a split run: every page in exactly one part, the heavy tools apart', [parts.flat().sort().join(' '), parts.length, parts.filter((x) => x.includes('/dscr/') || x.includes('/project-report/') || x.includes('/estimate/')).length],
    [[...all].sort().join(' '), 3, 3]);
  check('one part, or more parts than pages: no part empty', [splitPages(all, 1), splitPages(['/a/', '/b/'], 4)], [[[...all].sort()], [['/a/'], ['/b/']]]);
  // CHK3: the parts' union is the whole check, or the gap is named.
  const rep = (shard, of, pages, o = {}) => ({ shard, of, built: all, pages, violations: [], finished: true, motion: true, ...o });
  const whole = splitPages(all, 4).map((p, i) => rep(i + 1, 4, p));
  check('CI\'s parts from splitPages cover every page once', shardsCover(whole), []);
  check('a part with no page still reports, and covers', shardsCover([...splitPages(all, 6).map((p, i) => rep(i + 1, 7, p)), rep(7, 7, [])]), []);
  check('a page built since the split falls between the parts: named', shardsCover(whole.map((r) => ({ ...r, built: [...all, '/new/'] }))), ['/new/ was opened by 0 parts, want 1']);
  check('a part re-run: only its latest attempt counts', latestAttempts([
    { name: '1-a1.json', report: rep(1, 2, ['/a/'], { violations: ['slow'] }) }, { name: '1-a2.json', report: rep(1, 2, ['/a/']) }, { name: '2-a1.json', report: rep(2, 2, ['/b/']) }])
    .map((r) => [r.shard, r.violations.length]).sort(), [[1, 0], [2, 0]]);
  check('a part missing, twice, cut short, without the motion checks, or of another split: named', [
    shardsCover(whole.slice(1)).length > 0, shardsCover([...whole, whole[0]]).some((g) => g.startsWith('part 1 of 4 reported 2')),
    shardsCover(whole.map((r, i) => (i ? r : { ...r, finished: false }))), shardsCover(whole.map((r, i) => (i ? r : { ...r, motion: false }))), shardsCover([rep(1, 1, all), rep(1, 2, [])]).length > 0, shardsCover([])],
  [true, true, ['part 1 stopped before its end'], ['part 1 left out the motion checks (forbidden-checks.mjs) on its pages'], true, ['no part of the site check reported']]);
  check('a page opened twice, or not built: named', [shardsCover([rep(1, 2, all), rep(2, 2, ['/cma/'])]), shardsCover([rep(1, 1, [...all, '/x/'])])],
    [['/cma/ was opened by 2 parts, want 1'], ['/x/ was opened but is not a built page']]);
  // KEEP1: passes kept across runs, by fingerprint and the check's key.
  const kfp = { '/': 'h0', '/cma/': 'c1', '/dscr/': 'd1', '*': 'u' }, mem = { key: 'k', unnamed: 'u', pages: { '/': 'h0', '/cma/': 'c0', '/dscr/': 'd1' } };
  check('kept: only pages passed on the same bytes under the same key', [keptPages(['/', '/cma/', '/dscr/'], mem, 'k', kfp), keptPages(['/'], mem, 'k2', kfp),
    keptPages(['/'], { ...mem, unnamed: 'v' }, 'k', kfp), keptPages(['/'], null, 'k', kfp)], [['/', '/dscr/'], [], [], []]);
  check('passes: kept and clean opened pages; none opened when a violation names no page', [
    passesOf({ opened: ['/cma/', '/dscr/'], kept: ['/'], violations: ['/cma/ (light): x'], all, fp: kfp }),
    passesOf({ opened: ['/cma/'], kept: ['/'], violations: ['the site map is missing'], all, fp: kfp })], [{ '/': 'h0', '/dscr/': 'd1' }, { '/': 'h0' }]);
  check('a kept page covers its part; the next memory merges the parts', [shardsCover([rep(1, 2, ['/', '/cma/', '/dscr/']), rep(2, 2, ['/estimate/'], { kept: ['/project-report/', '/404.html'] })]),
    memoryOf([{ key: 'k', unnamed: 'u', passed: { '/': 'a' } }, { key: 'k', unnamed: 'u', passed: { '/cma/': 'b' } }]), memoryOf([{ key: 'k', unnamed: 'u' }, { key: 'k2', unnamed: 'u' }])],
  [[], { key: 'k', unnamed: 'u', pages: { '/': 'a', '/cma/': 'b' } }, null]);
  check('the check key is a hash git can give', /^[0-9a-f]{64}$/.test(checkKey() ?? ''), true);
  rmSync(dir, { recursive: true, force: true });

  const bad = cases.filter((c) => !c.ok);
  for (const c of bad) console.log(`FAIL ${c.name}: ${JSON.stringify(c.got)}`);
  console.log(`site pages self-test: ${cases.length - bad.length} of ${cases.length} cases, ${bad.length} violations`);
  return bad.length;
}

// CHK3: `--shards-cover <dir>`, in CI's last job: reads every part's report in <dir> and fails on a gap or a violation.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url) && process.argv.includes('--shards-cover')) {
  const dir = process.argv[process.argv.indexOf('--shards-cover') + 1];
  const reports = latestAttempts((existsSync(dir) ? readdirSync(dir, { recursive: true }) : []).filter((f) => String(f).endsWith('.json'))
    .map((f) => ({ name: String(f), report: JSON.parse(readFileSync(join(dir, String(f)), 'utf8')) }))).sort((a, b) => a.shard - b.shard);
  const gaps = shardsCover(reports), found = reports.flatMap((r) => r.violations ?? []);
  console.log(`site check in ${reports.length} parts: ${reports.map((r) => `${r.shard}: ${r.pages.join(' ') || '(no page)'} ${r.secs} s`).join('; ')}`);
  console.log(`the parts cover ${reports[0]?.built?.length ?? 0} built pages: ${gaps.length} gaps; ${found.length} violations`);
  for (const g of [...gaps, ...found]) console.log(`  - ${g}`);
  // KEEP1: `--memory <file>` writes the passes for CI's cache, whatever the outcome, so the next run re-checks only the rest.
  const out = process.argv.includes('--memory') ? process.argv[process.argv.indexOf('--memory') + 1] : null;
  const memory = out ? memoryOf(reports) : null;
  if (out && memory) { writeFileSync(out, JSON.stringify(memory) + '\n'); console.log(`kept for the next run: ${Object.keys(memory.pages).length} pages passed`); }
  const kept = reports.flatMap((r) => r.kept ?? []);
  if (kept.length) console.log(`skipped, passed before on the same bytes and check: ${kept.length} pages (${kept.join(' ')})`);
  process.exitCode = gaps.length || found.length ? 1 : 0;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url) && process.argv.includes('--self-test')) process.exitCode = selfTest() ? 1 : 0;
