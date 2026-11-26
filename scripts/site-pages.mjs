/**
 * The pages a site check opens. `--quick` (CHK1, D-TECH-63): the pages a change touches. `--failed` (SHIP1): the pages
 * the last runs left failing, kept in LAST_RUN, a file git ignores; with both, the pages of either. For the local loop
 * only: CI's full check decides done (D-TECH-68).
 * Cautious: a file is one page's only when it sits in that page's own place; anything shared (Base, the engine, the
 * data, the checks themselves, a file this table does not know) means every page. A tool's folder is home's too, since
 * home imports each tool's model and case. Files the built site and the site check never read touch no page.
 * The full check stays the default before a PR and in CI.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const LAST_RUN = fileURLToPath(new URL('../.site-check-failed.json', import.meta.url));

const POLICIES = ['/privacy/', '/terms/', '/not-advice/', '/refunds/', '/contact/'];
const OWN = [
  [/^site\/src\/home\//, ['/']],
  [/^site\/src\/dscr\//, ['/dscr/', '/']],
  [/^site\/src\/estimate\//, ['/estimate/', '/']],
  [/^site\/src\/report\//, ['/project-report/', '/']],
  [/^site\/src\/cma\//, ['/cma/', '/']],
  [/^site\/src\/(Policy\.astro|policy\.ts)$/, POLICIES],
  [/^site\/src\/privacy\.ts$/, ['/privacy/']],
  [/^site\/sitemap\.mjs$/, ['/site-map/']],
];
// Never read by the build or the site check. docs/TRADEMARKS.md and tests/fixtures/ are (the brand notice, U1, REP2).
const NONE = [
  /^docs\/(?!TRADEMARKS\.md$)/, /^tests\/(?!fixtures\/)/, /^\.claude\//, /^portable\//, /^\.github\//, /^[^/]+\.md$/,
  /^worker\/(?!src\/event-shape\.ts$)/,
  /^scripts\/(verify|ship|doc-sizes|review-dates|rules-doc|hosts|usage|design-review|words-dump|look-report)\.mjs$/,
];
/** Whether the build or the site check reads a file: verify keeps their pass across a change only to files they never read. */
export const readBySite = (f) => !NONE.some((r) => r.test(f));

/** The pages among `all` that `files` touch; `all` itself when any file is shared or unknown. */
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

/** The pages a run opens: the change's (`--quick`, null files for every page), the last failures' (`--failed`), or both. */
export function pagesToOpen(all, { quick = false, failed = false, files = null, file = LAST_RUN } = {}) {
  const picks = [quick && (files ? pagesFor(files, all) : all), failed && (failedPages(all, file) ?? all)].filter(Boolean);
  return picks.length ? all.filter((p) => picks.some((w) => w.includes(p))) : all;
}

function selfTest() {
  const dir = mkdtempSync(join(tmpdir(), 'site-failed-')), file = join(dir, 'last.json');
  const all = ['/', '/cma/', '/dscr/', '/estimate/', '/project-report/', '/404.html'];
  const cases = [];
  const check = (name, got, want) => cases.push({ name, ok: JSON.stringify(got) === JSON.stringify(want), got });
  const run = (checked, violations) => endRun({ file, before: startRun(file), checked, all, violations });
  const open = (o) => pagesToOpen(all, { failed: true, file, ...o });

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
  rmSync(dir, { recursive: true, force: true });

  const bad = cases.filter((c) => !c.ok);
  for (const c of bad) console.log(`FAIL ${c.name}: ${JSON.stringify(c.got)}`);
  console.log(`site pages self-test: ${cases.length - bad.length} of ${cases.length} cases, ${bad.length} violations`);
  return bad.length;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url) && process.argv.includes('--self-test')) process.exitCode = selfTest() ? 1 : 0;
