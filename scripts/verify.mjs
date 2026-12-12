/**
 * Runs the checks every change needs (CLAUDE.md 18) and prints one line per check with its exit code and the counts it
 * reported, then the end of the output of any check that failed. A session reads a few lines instead of six logs, and
 * never runs a check again to learn its exit code (D-TECH-26). Exits 1 when any check fails.
 * Fail fast (Rahul, 26-11-2026, D-TECH-118): three tiers, cheapest first. The instant checks (the generated docs, the
 * map, doc sizes, the self-tests, the browser, the typecheck), then the tests, then the build and the site check. A
 * failure lets its own tier finish, so every cheap failure shows at once, and stops before the next tier.
 * Remembers passes (D-TECH-118): each slow check's last outcome sits in .git/verify-last.json, never committed, with a
 * snapshot of the files it ran on (a git tree). A check that passed is skipped, and says so, when every file changed
 * since is one it never reads: the build and the site check never read what scripts/site-pages.mjs lists as never read
 * (docs/ but TRADEMARKS.md and twins.json, tests/ but the fixtures, .claude/, …).
 * `--quick` (CHK1, D-TECH-63, CHK2) runs only the tests the change can reach (scripts/test-pick.mjs: vitest's import
 * graph and a table of what reads by path) and opens only the pages whose build differs from the merge-base's;
 * `--failed` (SHIP1) reruns only what failed, the site check only on the pages it left failing and those the change
 * since reaches. The site check runs in parts at once (CHK2). The full run, every test and every page, stays the
 * default before a PR and in CI (D-TECH-68). The steps that regenerate docs run first, so a check cut short never leaves a
 * generated doc stale for CI's `--check`; it ends with a line naming every generated doc left changed.
 *   --self-test  its cases, the checks stood in for, and a planted repo for the snapshot.
 */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { changedFiles, readBySite } from './site-pages.mjs';
import { pickTests } from './test-pick.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const GENERATED = ['docs/RULES.md', 'docs/LIBRARY.md', 'docs/REPORT-LIBRARY.md'];
const EVERY = () => true;
const SIM = 'tests/dscr.sim.test.ts';
// CHK2: the site check in parts at once, a browser each; CI runs its parts as jobs (CHK3). CHECKS2: one browser now runs
// a page's checks in tabs at once (SITE_CHECK_TABS), which shares the slowest page's work too, so here one part does.
const SHARDS = 1;

/** The checks in their tiers, cheapest first. A slow check keeps its last pass in `memo` (the build and the site check
 * share one) and names the files it reads; `needs` names checks that must pass in this run before it runs. */
const INSTANT = [
  ['rules doc', 'npm run rules-doc'],
  ['twins map', 'npm run twins'],
  ['doc sizes', 'node scripts/doc-sizes.mjs', { warn: true }],
  ['doc ids', 'node scripts/doc-ids.mjs'],
  ['doc ids self-test', 'node scripts/doc-ids.mjs --self-test'],
  ['review dates', 'node scripts/review-dates.mjs', { warn: true }],
  ['cost guard', 'node .claude/hooks/cost-guard.mjs --self-test'],
  ['session guard', 'node .claude/hooks/session-guard.mjs --self-test'],
  ['film gate door', 'node .claude/hooks/film-gate.mjs --self-test'],
  ['film skills door', 'node .claude/hooks/studio-skills.mjs --self-test'],
  ['twins hook', 'node .claude/hooks/twins.mjs --self-test'],
  ['no python hook', 'node .claude/hooks/no-python.mjs --self-test'],
  ['no python files', 'node .claude/hooks/no-python.mjs --tracked'],
  ['mockup build self-test', 'node scripts/mockup-build.mjs --self-test'],
  ['twins map self-test', 'node scripts/twins.mjs --self-test'],
  ['ship self-test', 'node scripts/ship.mjs --self-test'],
  ['preflight self-test', 'node scripts/preflight.mjs --self-test'],
  ['verify self-test', 'node scripts/verify.mjs --self-test'],
  ['site pages self-test', 'node scripts/site-pages.mjs --self-test'],
  ['test pick self-test', 'node scripts/test-pick.mjs --self-test'],
  ['browser', 'node scripts/browser.mjs'],
  ['typecheck', 'npm run typecheck'],
];
export const TIERS = [
  { name: 'instant', checks: INSTANT.map(([name, cmd, o]) => ({ name, cmd, ...o })) },
  { name: 'tests', checks: [
    // The simulation is one of the tests (fixed seeds), so the full run leaves it to its own line, never runs it twice (CHK2).
    { name: 'tests', cmd: `npx vitest run --exclude ${SIM}`, memo: 'tests', reads: EVERY, pick: true },
    { name: 'simulation', cmd: 'npm run sim', memo: 'simulation', reads: EVERY, inQuickTests: true },
  ] },
  { name: 'site', checks: [
    { name: 'build', cmd: 'npm run build', memo: 'site', reads: readBySite, keepsAlone: false },
    { name: 'site check', cmd: 'npm run check:site', memo: 'site', reads: readBySite, needs: ['browser', 'build'], site: true },
  ] },
];

const brief = (files) => `${files.slice(0, 3).join(', ')}${files.length > 3 ? ` and ${files.length - 3} more` : ''}`;

/**
 * Runs the tiers. `run(check, env)` runs one and gives back { status, out, secs }; `snapshot()` takes a snapshot of the
 * files; `since(tree, now)` lists the files changed between two, or null when it cannot tell; `print` gets each line as
 * it comes and `save` the memory after each slow check. `pick(files)` gives the tests those files can reach
 * (scripts/test-pick.mjs) and `branch()` the files this branch changes against origin/main, or null. Gives back
 * { memory, failed }: the names that failed.
 */
export function runTiers({ tiers = TIERS, last = {}, quick = false, failed = false, noSite = false, run, snapshot, since, pick = pickTests, branch = changedFiles, print = console.log, save = () => {} }) {
  const memory = { ...last }, passed = {}, failedNames = [];
  const scope = quick ? 'quick' : 'full';
  let now;
  for (let t = 0; t < tiers.length; t++) {
    for (const c of tiers[t].checks) {
      const need = (c.needs ?? []).find((n) => passed[n] === false);
      if (need) { print(`SKIP ${c.name}: not run, ${need} failed`); passed[c.name] = false; continue; }
      // KEEP1 (Rahul, 05-12-2026): ship leaves the site check to CI, every page in parts at once, each page that passed
      // before on the same bytes kept; a session never waits on it here.
      if (noSite && c.site) { print(`skip ${c.name}: CI runs it, every page in parts at once, keeping the pages that passed (KEEP1)`); continue; }
      let cmd = c.cmd, env, name = c.name, runScope = scope;
      const rec = c.memo ? last[c.memo] : null;
      if (c.memo) {
        now ??= snapshot();
        const changed = rec?.tree && now ? since(rec.tree, now) : null;
        const stands = rec?.ok && (rec.scope === 'full' || scope === 'quick') && changed && !changed.some(c.reads);
        if (stands) {
          print(`skip ${c.name}: passed on these files; ${changed.length ? `changed since, none it reads: ${brief(changed)}` : 'nothing changed since'}`);
          passed[c.name] = true;
          memory[c.memo] = { ...rec, tree: now };
          save(memory);
          continue;
        }
        if (quick && c.inQuickTests) {
          print(`skip ${c.name}: --quick runs it inside the tests, when the change reaches it`);
          passed[c.name] = true;
          continue;
        }
        if (quick && c.pick) {
          // CHK2: only the tests the change can reach. The change is the one since this check last passed, quick or full
          // (that pass held every test, by the same argument back to main, which CI keeps green), else the branch's.
          const files = rec?.ok && changed ? changed : branch();
          const p = pick(files);
          const what = rec?.ok && changed ? 'since its last pass' : 'on this branch';
          if (p.all) {
            cmd = 'npm test';
            name += ` (every test: ${p.why})`;
          } else if (!p.related.length) {
            print(`skip ${c.name}: --quick, no test imports or reads a file changed ${what}${files?.length ? `: ${brief(files)}` : ''}`);
            passed[c.name] = true;
            memory[c.memo] = { ok: true, tree: now, scope: 'quick' };
            save(memory);
            continue;
          } else {
            cmd = `npx vitest related --run --passWithNoTests ${p.related.map((f) => JSON.stringify(f)).join(' ')}`;
            name += ` --quick (those reached by ${p.related.length} files changed ${what} or reading them)`;
          }
        }
        if (c.site) {
          if (failed && rec && !rec.ok && changed) {
            cmd += ` -- --quick --failed${SHARDS > 1 ? ` --shards=${SHARDS}` : ''}`;
            env = { CHANGED_FILES: changed.join(',') };
            runScope = rec.scope;
            name += ' --failed';
          } else {
            const flags = [quick && '--quick', failed && '--failed'].filter(Boolean);
            if (flags.length) name += ` ${flags.join(' ')}`;
            if (SHARDS > 1) flags.push(`--shards=${SHARDS}`);
            if (flags.length) cmd += ` -- ${flags.join(' ')}`;
          }
        }
      }
      const r = run({ ...c, cmd }, env);
      passed[c.name] = r.status === 0;
      // KEEP1: a warning check (a doc's size, a data file's review date) says what to tidy and never stops a change.
      if (c.warn && r.status !== 0) {
        print(`WARN ${name} (exit ${r.status}): ${r.out.trim().split('\n').slice(-3).join(' | ').slice(0, 300)}`);
        passed[c.name] = true;
        continue;
      }
      const counts = [...new Set(r.out.split('\n').filter((l) => /^\s*Tests\s|violation/i.test(l)).map((l) => l.trim().slice(0, 100)))].slice(-2);
      print(`${r.status === 0 ? 'ok  ' : 'FAIL'} ${name} (exit ${r.status}, ${r.secs} s)${counts.length ? `: ${counts.join(' | ')}` : ''}`);
      if (r.status !== 0) {
        failedNames.push(c.name);
        print(r.out.trimEnd().split('\n').slice(-30).join('\n'));
      }
      if (c.memo && now && (r.status !== 0 || c.keepsAlone !== false)) {
        memory[c.memo] = { ok: r.status === 0, tree: now, scope: runScope };
        save(memory);
      }
    }
    if (failedNames.length && t < tiers.length - 1) {
      print(`stop: ${failedNames.join(', ')} failed; not run: ${tiers.slice(t + 1).flatMap((x) => x.checks.map((c) => c.name)).join(', ')}`);
      break;
    }
  }
  return { memory, failed: failedNames };
}

/** A snapshot of the working tree as git sees it (tracked and new files, never the ignored ones): a tree id, written
 * through a copy of the index so the real one is untouched. Null when git cannot. */
export function snapshot(cwd = ROOT) {
  const dir = mkdtempSync(join(tmpdir(), 'verify-')), index = join(dir, 'index');
  const git = (args) => spawnSync('git', args, { cwd, encoding: 'utf8', env: { ...process.env, GIT_INDEX_FILE: index } });
  try {
    const real = spawnSync('git', ['rev-parse', '--git-path', 'index'], { cwd, encoding: 'utf8' }).stdout.trim();
    const from = isAbsolute(real) ? real : join(cwd, real);
    if (existsSync(from)) copyFileSync(from, index);
    if (git(['add', '-A']).status !== 0) return null;
    const tree = git(['write-tree']);
    return tree.status === 0 ? tree.stdout.trim() : null;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** The files that differ between two snapshots, or null when one is gone. */
export function changedSince(tree, now, cwd = ROOT) {
  const r = spawnSync('git', ['diff', '--name-only', '--no-renames', tree, now], { cwd, encoding: 'utf8' });
  return r.status === 0 ? r.stdout.split('\n').filter(Boolean) : null;
}

const memoryFile = (cwd = ROOT) => {
  const p = spawnSync('git', ['rev-parse', '--git-path', 'verify-last.json'], { cwd, encoding: 'utf8' }).stdout.trim();
  return isAbsolute(p) ? p : join(cwd, p);
};
const readJson = (file) => { try { return JSON.parse(readFileSync(file, 'utf8')); } catch { return null; } };

function runCheck(c, env) {
  const start = Date.now();
  const r = spawnSync(c.cmd, { shell: true, cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28, env: env ? { ...process.env, ...env } : process.env });
  return { status: r.status ?? r.signal, out: `${r.stdout}${r.stderr}`.replace(/\x1b\[[0-9;]*m/g, ''), secs: Math.round((Date.now() - start) / 1000) };
}

function selfTest() {
  const cases = [];
  const check = (name, got, want) => cases.push({ name, ok: JSON.stringify(got) === JSON.stringify(want), got });
  const names = TIERS.map((t) => t.checks.map((c) => c.name));
  check('the instant checks first, the tests next, the site check last',
    [['rules doc', 'twins map', 'doc sizes', 'typecheck'].every((n) => names[0].includes(n)), names[1][0], names.at(-1).at(-1)], [true, 'tests', 'site check']);

  // The pick stood in for: every test when it cannot tell, none for robots.txt, else the files themselves (scripts/test-pick.mjs has its own cases).
  const pickStub = (files) => (files == null || files.includes('package.json') ? { all: true, why: files ? 'a shared file: package.json' : 'cannot tell what changed' }
    : { all: false, related: files.filter((x) => x !== 'site/public/robots.txt'), why: '' });
  const sim = ({ fail = [], last = {}, changed = [], quick = true, failed = false, noSite = false, branchFiles = ['engine/dscr.ts'] } = {}) => {
    const runs = [], printed = [];
    const res = runTiers({ last, quick, failed, noSite, pick: pickStub, branch: () => branchFiles, print: (l) => printed.push(l), snapshot: () => 'NOW', since: (tree) => (tree === 'GONE' ? null : changed),
      run: (c, env) => (runs.push({ name: c.name, cmd: c.cmd, env }), { status: fail.includes(c.name) ? 1 : 0, out: 'planted\n', secs: 0 }) });
    return { ran: runs.map((r) => r.name), runs, printed, ...res };
  };
  const ok = (scope = 'quick', tree = 'T') => ({ ok: true, tree, scope });
  const passedBefore = { tests: ok(), simulation: ok(), site: ok() };

  let r = sim({ fail: ['twins map'] });
  check('a failing instant check lets its tier finish, then stops before the tests',
    [r.ran.includes('typecheck'), r.ran.includes('tests'), r.printed.at(-1)], [true, false, 'stop: twins map failed; not run: tests, simulation, build, site check']);
  r = sim({ fail: ['doc sizes', 'review dates'], noSite: true });
  check('KEEP1: a doc too long or a review date due warns and never stops; --no-site leaves the site check to CI',
    [r.failed, r.printed.filter((l) => l.startsWith('WARN ')).length, r.ran.includes('build'), r.ran.includes('site check'), r.printed.some((l) => l.startsWith('skip site check: CI runs it'))], [[], 2, true, false, true]);
  r = sim({ fail: ['tests'] });
  check('a failing test stops before the build and the site check; --quick runs the simulation inside the tests', [r.ran.includes('simulation'), r.ran.includes('build'), r.failed], [false, false, ['tests']]);
  r = sim({ last: passedBefore, changed: ['docs/HANDOFF.md'] });
  check('a change only to docs skips the passed build and site check, and says so; the tests read docs, so they run',
    [r.ran.includes('build'), r.ran.includes('site check'), r.ran.includes('tests'), r.printed.find((l) => l.startsWith('skip site check')), r.memory.site.tree],
    [false, false, true, 'skip site check: passed on these files; changed since, none it reads: docs/HANDOFF.md', 'NOW']);
  r = sim({ last: passedBefore, changed: [] });
  check('nothing changed since: every remembered pass stands', ['tests', 'simulation', 'build', 'site check'].filter((n) => r.ran.includes(n)), []);
  r = sim({ last: passedBefore, changed: ['docs/HANDOFF.md', 'site/src/dscr/Schedule.tsx'] });
  check('a change to a file the site reads runs the build and the site check', [r.ran.includes('build'), r.ran.includes('site check')], [true, true]);
  r = sim({ last: { ...passedBefore, site: { ok: false, tree: 'T', scope: 'quick' } }, changed: ['docs/a.md'] });
  check('a check that failed always reruns', r.ran.includes('site check'), true);
  r = sim({ last: passedBefore, changed: [], quick: false });
  check('a quick pass never stands for the full check', r.runs.find((x) => x.name === 'site check')?.cmd, `npm run check:site${SHARDS > 1 ? ` -- --shards=${SHARDS}` : ''}`);
  r = sim({ last: { ...passedBefore, site: ok('full', 'GONE') } });
  check('a snapshot gone: it runs', r.ran.includes('site check'), true);
  const failedSite = { ...passedBefore, site: { ok: false, tree: 'T', scope: 'quick' } };
  r = sim({ last: failedSite, failed: true, changed: [] });
  const slow = (x) => x.ran.filter((n) => ['tests', 'simulation', 'build', 'site check'].includes(n));
  check('--failed, nothing changed since: only the failed site check reruns, on the pages it left failing',
    [slow(r), r.runs.find((x) => x.name === 'site check')?.env], [['build', 'site check'], { CHANGED_FILES: '' }]);
  r = sim({ last: failedSite, failed: true, changed: ['site/src/dscr/X.tsx', 'docs/a.md'] });
  const site = r.runs.find((x) => x.name === 'site check');
  check('--failed after a fix: the pages it left failing and those the change since touches; the tests read the fix too',
    [site?.cmd, site?.env, slow(r)], [`npm run check:site -- --quick --failed${SHARDS > 1 ? ` --shards=${SHARDS}` : ''}`, { CHANGED_FILES: 'site/src/dscr/X.tsx,docs/a.md' }, ['tests', 'build', 'site check']]);

  // CHK2: --quick runs only the tests the change can reach; the full run every test, the simulation once.
  const cmdOf = (x, n) => x.runs.find((y) => y.name === n)?.cmd;
  r = sim({ quick: false });
  check('the full run: every test but the simulation, then the simulation once on its own line',
    [cmdOf(r, 'tests'), cmdOf(r, 'simulation')], [`npx vitest run --exclude ${SIM}`, 'npm run sim']);
  r = sim({ branchFiles: ['engine/dscr.ts', 'site/public/robots.txt'] });
  check('--quick, no pass on record: the tests the branch reaches, the simulation among them if reached',
    [cmdOf(r, 'tests'), r.ran.includes('simulation'), r.printed.includes('skip simulation: --quick runs it inside the tests, when the change reaches it')],
    ['npx vitest related --run --passWithNoTests "engine/dscr.ts"', false, true]);
  r = sim({ last: passedBefore, changed: ['site/src/cma/Read.tsx'], branchFiles: ['engine/dscr.ts'] });
  check('--quick after a pass: only the change since that pass', cmdOf(r, 'tests'), 'npx vitest related --run --passWithNoTests "site/src/cma/Read.tsx"');
  r = sim({ last: { ...passedBefore, tests: { ok: false, tree: 'T', scope: 'quick' } }, changed: ['site/src/cma/Read.tsx'], branchFiles: ['engine/dscr.ts', 'site/src/cma/Read.tsx'] });
  check('--quick after a failure: the whole branch again, never only the fix', cmdOf(r, 'tests'), 'npx vitest related --run --passWithNoTests "engine/dscr.ts" "site/src/cma/Read.tsx"');
  r = sim({ branchFiles: ['package.json'] });
  check('--quick, a shared file: every test, the simulation with them, and why', [cmdOf(r, 'tests'), r.printed.some((l) => l.includes('tests (every test: a shared file: package.json)'))], ['npm test', true]);
  r = sim({ branchFiles: null });
  check('--quick, cannot tell what changed: every test', cmdOf(r, 'tests'), 'npm test');
  r = sim({ branchFiles: ['site/public/robots.txt'] });
  check('--quick, a change no test can reach: the tests skip, say so, and keep a quick pass',
    [r.ran.includes('tests'), r.printed.find((l) => l.startsWith('skip tests')), r.memory.tests], [false, 'skip tests: --quick, no test imports or reads a file changed on this branch: site/public/robots.txt', { ok: true, tree: 'NOW', scope: 'quick' }]);
  r = sim({ last: { tests: ok('quick') }, changed: [], quick: false });
  check('a quick pass of the tests never stands for the full run', cmdOf(r, 'tests'), `npx vitest run --exclude ${SIM}`);
  r = sim({ fail: ['build'] });
  check('a failed build: no site check, and the failure kept', [r.ran.includes('site check'), r.printed.includes('SKIP site check: not run, build failed'), r.memory.site.ok], [false, true, false]);
  r = sim({ fail: ['site check'] });
  check('a failed site check is kept', [r.memory.site, r.failed], [{ ok: false, tree: 'NOW', scope: 'quick' }, ['site check']]);
  const saves = [];
  try {
    runTiers({ quick: true, print: () => {}, save: (m) => saves.push(JSON.parse(JSON.stringify(m))), snapshot: () => 'NOW', since: () => [],
      run: (c) => { if (c.name === 'site check') throw new Error('cut short'); return { status: 0, out: '', secs: 0 }; } });
  } catch { /* the run cut short */ }
  check('a run cut short after the build keeps no pass of the site check', [saves.length > 0, saves.at(-1)?.site], [true, undefined]);

  // The snapshot, in a planted repo: tracked and new files count, ignored ones never, and the real index is untouched.
  const dir = mkdtempSync(join(tmpdir(), 'verify-snap-'));
  const git = (...args) => spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', ...args], { cwd: dir, encoding: 'utf8' });
  const put = (f, t = 'x\n') => { mkdirSync(join(dir, f, '..'), { recursive: true }); writeFileSync(join(dir, f), t); };
  git('init', '-q');
  put('docs/a.md'); put('site/b.ts'); put('.gitignore', 'dist/\n');
  git('add', '.'); git('commit', '-qm', 'start');
  const t1 = snapshot(dir);
  put('docs/a.md', 'changed\n'); put('site/c.ts'); put('dist/x.html');
  const t2 = snapshot(dir);
  check('the files changed since a snapshot: an edit and a new file, never an ignored one', changedSince(t1, t2, dir), ['docs/a.md', 'site/c.ts']);
  check('the same files: the same snapshot', snapshot(dir), t2);
  check('the real index untouched', git('status', '--porcelain').stdout.split('\n').filter(Boolean).sort(), [' M docs/a.md', '?? site/c.ts']);
  check('a snapshot gone: cannot tell', changedSince('0'.repeat(40), t2, dir), null);
  rmSync(dir, { recursive: true, force: true });

  const bad = cases.filter((c) => !c.ok);
  for (const c of bad) console.log(`FAIL ${c.name}: ${String(JSON.stringify(c.got)).slice(0, 300)}`);
  console.log(`verify self-test: ${cases.length - bad.length} of ${cases.length} cases, ${bad.length} violations`);
  return bad.length;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--self-test')) process.exitCode = selfTest() ? 1 : 0;
  else {
    const file = memoryFile();
    const { failed } = runTiers({
      last: readJson(file) ?? {}, quick: process.argv.includes('--quick'), failed: process.argv.includes('--failed'), // D-TECH-140 (Rahul, 12-12-2026): no full site check while coding; it runs once, in CI at ship. `--site` asks for it here;
      // one page or a few checks: SITE_CHECK_PART=/dscr/ or SITE_CHECK_ONLY=dscr-13 node scripts/site-check.mjs.
      noSite: !process.argv.includes('--site'),
      run: runCheck, snapshot: () => snapshot(), since: (a, b) => changedSince(a, b),
      save: (m) => { try { writeFileSync(file, JSON.stringify(m, null, 1) + '\n'); } catch { /* memory is a convenience: a run never fails on it */ } },
    });
    const stale = spawnSync('git', ['status', '--porcelain', '--', ...GENERATED], { cwd: ROOT, encoding: 'utf8' }).stdout.split('\n').filter(Boolean).map((l) => l.slice(3));
    if (stale.length) console.log(`generated docs changed: ${stale.join(', ')}: commit them with this change (CI checks them)`);
    process.exitCode = failed.length ? 1 : 0;
  }
}
