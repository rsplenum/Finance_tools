/**
 * `npm run ship -- "<message>"` (SHIP1): the end of every change in one command, never left to memory (CLAUDE.md 18).
 *   0. Writes the maps afresh (`npm run twins`, `npm run rules-doc`), so a map CI checks is never stale: CI-1 (Rahul,
 *      06-12-2026, "wasting time"): two red runs in a week were maps the change had moved and nobody rewrote.
 *   0b. `npm run slop -- --new` (SLOP6, O23): every user-facing string the branch adds against main must have been read
 *      by the slop-reader agent (skill no-slop) and be free of the marks the rules find; it stops while one is unread.
 *   1. `npm run verify`: no Python, the typecheck and every test (CHK5, D-TECH-141: money, privacy and law, never the
 *      look); on a failure it stops and prints only the failing lines. `--site` adds the build and the smoke check.
 *   2. Commits only the files the change touched: tracked changes, and new files under a folder the repo already
 *      tracks; never `git add -A`, never `.env`, `.dev.vars`, a key, scratch or `.claude/settings.local.json`. The
 *      message is taken whole, so the session gives its own attribution lines. A file taken off git but kept on disk
 *      (`git rm --cached`, as for a page now written on each machine) is committed as taken off: the commit takes the
 *      index whole then, and stops if the index holds anything beyond the change.
 *   3. Pushes the branch (never main, never forced), retrying a network error 4 times after 2, 4, 8 and 16 s; a push
 *      the remote rejects (it holds commits this branch lacks) stops with one line.
 *   4. Prints one line: the commit, the branch, "open the draft PR" (GitHub's tools open it; this script cannot), and
 *      the checks it skipped, passed on these files.
 *   --self-test  its cases in a planted repo, run by `npm run verify`.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const NEVER = [/(^|\/)\.env(\.|$)/, /(^|\/)\.dev\.vars/, /^\.claude\/settings\.local\.json$/, /(^|\/)scratch(pad)?(\/|$)/i, /\.(pem|key|p12|pfx)$/, /(^|\/)credentials[^/]*\.json$/];
const REJECTED = /\[rejected\]|non-fast-forward|fetch first|updates were rejected because/i;
const NETWORK = /could not resolve|unable to access|connection (reset|refused|timed out|closed)|timed? ?out|rpc failed|early eof|hung up|failed to connect|network is unreachable|gnutls|ssl_|tls|returned error: 5\d\d|http[/ ]\S* 5\d\d|unexpected disconnect/i;
const BACKOFF = [2, 4, 8, 16];

const gitIn = (cwd) => (...args) => spawnSync('git', args, { cwd, encoding: 'utf8' });
const lines = (t) => (t ?? '').split('\n').filter(Boolean);
const lastLine = (r) => lines(`${r.stderr}\n${r.stdout}`).filter((l) => !/^(To |hint:)/.test(l)).at(-1) ?? `exit ${r.status}`;

/** The files to commit, the new ones left out (a root file or an unknown folder: scratch, until a folder is made), and
 *  the ones taken off git but kept on disk (a commit naming them would put them back). */
export function touchedFiles(cwd) {
  const git = gitIn(cwd);
  const own = new Set(lines(git('ls-tree', '-d', '--name-only', 'HEAD').stdout));
  const untrack = lines(git('diff', '--cached', '--name-only', '--diff-filter=D', 'HEAD').stdout).filter((f) => existsSync(join(cwd, f)));
  const kept = (f) => !untrack.includes(f);
  const tracked = lines(git('diff', '--name-only', 'HEAD').stdout).filter(kept);
  const fresh = lines(git('ls-files', '--others', '--exclude-standard').stdout).filter(kept);
  const safe = (f) => !NEVER.some((r) => r.test(f));
  const under = (f) => f.includes('/') && own.has(f.split('/')[0]);
  return {
    files: [...new Set([...tracked.filter(safe), ...fresh.filter((f) => safe(f) && under(f))])].sort(),
    left: [...tracked.filter((f) => !safe(f)), ...fresh.filter((f) => !safe(f) || !under(f))].sort(),
    untrack,
  };
}

/** Pushes `branch`, retrying network errors; gives back { ok, line }. `push` and `wait` stand in for git and the clock. */
export function pushWithRetries(cwd, branch, { push = (b) => gitIn(cwd)('push', '-u', 'origin', b), wait = (s) => spawnSync('sleep', [String(s)]) } = {}) {
  for (let i = 0; ; i++) {
    const r = push(branch);
    if (r.status === 0) return { ok: true, tries: i + 1 };
    const out = `${r.stderr}\n${r.stdout}`;
    if (REJECTED.test(out)) return { ok: false, line: `push rejected: origin/${branch} has commits this branch lacks; nothing forced. Run git fetch origin ${branch} && git merge --no-edit FETCH_HEAD, then ship again` };
    if (!NETWORK.test(out)) return { ok: false, line: `push failed: ${lastLine(r)}` };
    if (i === BACKOFF.length) return { ok: false, line: `push failed on the network ${i + 1} times: ${lastLine(r)}` };
    wait(BACKOFF[i]);
  }
}

/** The flags and the message: `--failed` anywhere, the rest taken whole as the message. */
export const parseArgs = (args) => ({ failed: args.includes('--failed'), site: args.includes('--site'), message: args.filter((a) => a !== '--failed' && a !== '--site').join(' ') });

/** The whole ship; gives back { code, out } for the caller to print. `verify` stands in for the checks. */
// A map that fails to write stops the ship with its last line: EST10 found `rules-doc` failing since EST9 unseen, `docs/LIBRARY.md` stale.
const REGEN = (cwd) => {
  for (const s of ['twins', 'rules-doc']) {
    const r = spawnSync('npm', ['run', '-s', s], { cwd, encoding: 'utf8', maxBuffer: 64 << 20 });
    if (r.status !== 0) return `ship: npm run ${s} failed: ${lines(`${r.stdout}${r.stderr}`).filter((l) => /Error/.test(l)).pop() ?? 'see its output'}`;
  }
  return null;
};
// The words new work adds, read by the slop-reader before they ship (SLOP6): its output when it stops, else null.
const SLOP_NEW = (cwd) => {
  const r = spawnSync('node', ['scripts/slop.mjs', '--new'], { cwd, encoding: 'utf8', maxBuffer: 64 << 20 });
  return r.status === 0 ? null : `${r.stdout}${r.stderr}`.trim();
};
export function ship({ cwd = ROOT, regen = cwd === ROOT ? REGEN : () => {}, slopNew = cwd === ROOT ? SLOP_NEW : () => null, message, failed = false, site = false, verify = () => spawnSync('npm', ['run', '-s', 'verify', ...(site ? ['--', '--smoke'] : [])], { cwd, encoding: 'utf8', maxBuffer: 1 << 28 }), push, wait } = {}) {
  if (!message?.trim()) return { code: 2, out: 'ship: give the commit message whole: npm run ship -- "<message>"' };
  const git = gitIn(cwd);
  const branch = git('rev-parse', '--abbrev-ref', 'HEAD').stdout.trim();
  if (!branch || branch === 'HEAD') return { code: 1, out: 'ship: not on a branch; check out the row\'s branch first' };
  if (/^(main|master)$/.test(branch)) return { code: 1, out: `ship: never from ${branch}; make the row's branch first (the PR merges when CI is green, D-TECH-137)` };

  const stale = regen(cwd);
  if (stale) return { code: 1, out: stale };
  const unread = slopNew(cwd);
  if (unread) return { code: 1, out: `${unread}
ship: stopped on the new words above; nothing committed` };
  const v = verify();
  const said = lines(`${v.stdout}${v.stderr}`.replace(/\x1b\[[0-9;]*m/g, ''));
  if (v.status !== 0) {
    const failing = said.filter((l) => !/^(ok  |skip |WARN |> )/.test(l));
    return { code: 1, out: [...failing, 'ship: stopped on the checks above; nothing committed'].join('\n') };
  }

  const { files, left, untrack } = touchedFiles(cwd);
  const kept = said.filter((l) => l.startsWith('skip ')).map((l) => l.slice(5).split(':')[0]);
  const note = `${kept.length ? `; skipped, passed on these files: ${kept.join(', ')}` : ''}${left.length ? ` (left out: ${left.join(', ')})` : ''}`;
  let made = '';
  if (files.length || untrack.length) {
    // A file deleted by `git rm` is neither on disk nor in the index: its removal is staged already, and `git add`
    // of it fails (TS1), so it is left out of the add and still counted as the change's.
    const adding = files.filter((f) => existsSync(join(cwd, f)) || git('ls-files', '--error-unmatch', '--', f).status === 0);
    const add = adding.length ? git('add', '--', ...adding) : { status: 0 };
    if (add.status !== 0) return { code: 1, out: `ship: git add failed: ${lastLine(add)}` };
    const extra = untrack.length ? lines(git('diff', '--cached', '--name-only', 'HEAD').stdout).filter((f) => !files.includes(f) && !untrack.includes(f)) : [];
    if (extra.length) return { code: 1, out: `ship: staged beyond the change, so ${untrack.join(', ')} cannot be taken off git in this commit: ${extra.join(', ')}; git restore --staged them first` };
    const commit = git('commit', '-q', '-m', message, ...(untrack.length ? [] : ['--', ...files]));
    if (commit.status !== 0) return { code: 1, out: `ship: commit failed: ${lastLine(commit)}` };
    made = git('rev-parse', '--short', 'HEAD').stdout.trim();
  }
  const upstream = git('rev-parse', '--verify', '-q', `origin/${branch}`).status === 0;
  const ahead = upstream ? Number(git('rev-list', '--count', `origin/${branch}..HEAD`).stdout.trim()) : 1;
  if (!made && !ahead) return { code: 0, out: `ship: nothing to commit or push on ${branch}${left.length ? ` (left out: ${left.join(', ')})` : ''}` };

  const p = pushWithRetries(cwd, branch, { push, wait });
  const head = made || git('rev-parse', '--short', 'HEAD').stdout.trim();
  if (!p.ok) return { code: 1, out: `${made ? `committed ${made} on ${branch}; ` : ''}${p.line}${note}` };
  return { code: 0, out: `shipped ${head} on ${branch}${p.tries > 1 ? ` (pushed on try ${p.tries})` : ''}: open the draft PR${note}` };
}

function selfTest() {
  const dir = mkdtempSync(join(tmpdir(), 'ship-')), remote = join(dir, 'remote.git'), work = join(dir, 'work'), other = join(dir, 'other');
  const run = (cwd, ...args) => spawnSync('git', args, { cwd, encoding: 'utf8' });
  const put = (root, f, t = 'x\n') => { mkdirSync(join(root, f, '..'), { recursive: true }); writeFileSync(join(root, f), t); };
  const quiet = ['-c', 'commit.gpgsign=false', '-c', 'user.name=t', '-c', 'user.email=t@t'];
  const setUp = (root) => { for (const [k, x] of [['commit.gpgsign', 'false'], ['user.name', 't'], ['user.email', 't@t']]) run(root, 'config', k, x); };
  run(dir, 'init', '-q', '--bare', '-b', 'main', remote);
  run(dir, 'clone', '-q', remote, work); setUp(work);
  put(work, 'docs/a.md'); put(work, 'site/b.ts'); put(work, 'site/gone.ts'); put(work, '.gitignore', '.env\n');
  run(work, 'add', '.'); run(work, ...quiet, 'commit', '-qm', 'start'); run(work, 'push', '-q', 'origin', 'main');
  run(work, 'checkout', '-qb', 'row1-thing');

  const cases = [];
  const check = (name, got, want) => cases.push({ name, ok: JSON.stringify(got) === JSON.stringify(want), got });
  const pass = () => ({ status: 0, stdout: 'ok   tests (exit 0, 1 s)\n', stderr: '' });
  const waits = [];
  const wait = (s) => waits.push(s);
  const committed = () => lines(run(work, 'show', '--no-renames', '--name-only', '--format=', 'HEAD').stdout).sort();

  // A change: an edit, a deletion, new files in the repo's folders, and what must never go in.
  put(work, 'docs/a.md', 'changed\n'); rmSync(join(work, 'site/gone.ts')); put(work, 'site/new.ts'); put(work, 'docs/rows/R.md');
  put(work, '.env', 'KEY=1\n'); put(work, '.env.local', 'KEY=1\n'); put(work, '.dev.vars', 'KEY=1\n'); put(work, '.claude/settings.local.json', '{}');
  put(work, 'notes.txt'); put(work, 'scratch/try.mjs'); put(work, 'site/scratch/try.mjs'); put(work, 'site/deploy.pem');

  const planted = () => ({ status: 1, stdout: 'ok   tests (exit 0, 1 s)\nFAIL site check (exit 1, 9 s): 1 violations\n  - /dscr/ (light): planted\n', stderr: '' });
  const stop = ship({ cwd: work, message: 'R1: a change', verify: planted, wait });
  check('a planted violation stops it, printing only the failing lines', [stop.code, stop.out.includes('planted'), stop.out.includes('ok   tests'), lines(run(work, 'log', '--format=%s').stdout)], [1, true, false, ['start']]);

  const unreadWords = ship({ cwd: work, message: 'R1: a change', slopNew: () => 'slop --new: 2 new strings unread: hand them to the slop-reader agent', verify: pass, wait });
  check('new words the slop-reader has not read stop it before the checks and the commit', [unreadWords.code, unreadWords.out.includes('slop-reader'), lines(run(work, 'log', '--format=%s').stdout)], [1, true, ['start']]);

  const logged = lines(run(work, 'log', '--format=%s').stdout);
  const stale = ship({ cwd: work, message: 'R1: a change', regen: () => 'ship: npm run rules-doc failed: Error: planted', verify: pass, wait });
  check('a map that fails to write stops it before the checks and the commit', [stale.code, stale.out.includes('rules-doc'), lines(run(work, 'log', '--format=%s').stdout)], [1, true, logged]);

  let tries = 0;
  const flaky = (b) => ++tries <= 2 ? { status: 128, stdout: '', stderr: "fatal: unable to access 'https://github.com/x/y/': Could not resolve host: github.com\n" } : run(work, 'push', '-q', '-u', 'origin', b);
  const msg = 'R1: a change\n\nCo-Authored-By: Someone <s@example.com>';
  const ok = ship({ cwd: work, message: msg, verify: pass, push: flaky, wait });
  check('it commits the touched files only', committed(), ['docs/a.md', 'docs/rows/R.md', 'site/gone.ts', 'site/new.ts']);
  check('it names what it left out', ok.out.split('left out: ')[1], '.claude/settings.local.json, .dev.vars, .env.local, notes.txt, scratch/try.mjs, site/deploy.pem, site/scratch/try.mjs)');
  check('the message is taken whole', run(work, 'log', '-1', '--format=%B').stdout.trim(), msg);
  check('a push that fails twice on the network and then passes', [ok.code, tries, waits, run(work, 'rev-parse', 'HEAD').stdout === run(remote, 'rev-parse', 'row1-thing').stdout], [0, 3, [2, 4], true]);
  check('one line: the commit, the branch and the draft PR', [lines(ok.out).length, /^shipped [0-9a-f]{7,} on row1-thing \(pushed on try 3\): open the draft PR/.test(ok.out)], [1, true]);

  waits.length = 0;
  const down = ship({ cwd: work, message: 'R1: more', verify: pass, push: () => ({ status: 128, stdout: '', stderr: 'error: RPC failed; curl 56 Recv failure: Connection reset by peer\n' }), wait });
  check('the network down: nothing to push stops at once', [down.code, down.out.startsWith('ship: nothing to commit or push')], [0, true]);
  put(work, 'docs/a.md', 'a doc fixed\n');
  const remembered = () => ({ status: 0, stdout: 'ok   doc sizes (exit 0, 0 s)\nskip build: passed on these files; changed since, none it reads: docs/a.md\nskip site check --quick: passed on these files; changed since, none it reads: docs/a.md\n', stderr: '' });
  const again = ship({ cwd: work, message: 'R1: a doc fixed', verify: remembered, push: (b) => run(work, 'push', '-q', '-u', 'origin', b), wait });
  check('it names the checks it skipped, passed on these files', [again.code, again.out.split(': open the draft PR')[1].split(' (left out')[0]], [0, '; skipped, passed on these files: build, site check --quick']);
  check('--failed and --site anywhere are flags, the rest the message', [parseArgs(['--failed', 'R1: x', 'y']), parseArgs(['R1: --failed-ish', '--site'])], [{ failed: true, site: false, message: 'R1: x y' }, { failed: false, site: true, message: 'R1: --failed-ish' }]);
  put(work, 'site/b.ts', 'again\n');
  const gaveUp = ship({ cwd: work, message: 'R1: more', verify: pass, push: () => ({ status: 128, stdout: '', stderr: 'error: RPC failed; curl 56 Recv failure: Connection reset by peer\n' }), wait });
  check('the network down: 5 tries over 2, 4, 8, 16 s, then one line', [gaveUp.code, waits, /^committed \w+ on row1-thing; push failed on the network 5 times/.test(gaveUp.out)], [1, [2, 4, 8, 16], true]);

  run(dir, 'clone', '-q', '-b', 'row1-thing', remote, other); setUp(other);
  put(other, 'docs/theirs.md'); run(other, 'add', '.'); run(other, 'commit', '-qm', 'theirs'); run(other, 'push', '-q', 'origin', 'row1-thing');
  put(work, 'site/b.ts', 'once more\n');
  waits.length = 0;
  const rejected = ship({ cwd: work, message: 'R1: once more', verify: pass, wait });
  const remoteLog = lines(run(remote, 'log', '--format=%s', 'row1-thing').stdout);
  check('a rejected push stops with one line, never forced', [rejected.code, waits.length, lines(rejected.out).length, rejected.out.includes('push rejected'), remoteLog[0]], [1, 0, 1, true, 'theirs']);

  run(work, 'checkout', '-qb', 'row2-untrack', 'origin/main');
  put(work, '.gitignore', '.env\ndocs/a.md\n'); run(work, 'rm', '-q', '--cached', 'docs/a.md'); put(work, 'site/b.ts', 'row2\n');
  const untracked = ship({ cwd: work, message: 'R2: a page off git', verify: pass, wait });
  check('a file taken off git but kept on disk is committed as taken off', [untracked.code, committed(), run(work, 'ls-files', 'docs/a.md').stdout, existsSync(join(work, 'docs/a.md'))], [0, ['.gitignore', 'docs/a.md', 'site/b.ts'], '', true]);

  run(work, 'checkout', '-qb', 'row3-rm', 'origin/main');
  run(work, 'rm', '-q', 'site/gone.ts'); put(work, 'docs/c.md', 'row3\n');
  const removed = ship({ cwd: work, message: 'R3: a file git rm-ed', verify: pass, wait });
  check('a file deleted by git rm is committed as deleted', [removed.code, committed(), run(work, 'ls-files', 'site/gone.ts').stdout], [0, ['docs/c.md', 'site/gone.ts'], '']);

  run(work, 'checkout', '-q', 'main');
  check('never from main', ship({ cwd: work, message: 'x', verify: pass, wait }).out.includes('never from main'), true);
  check('no message: it asks for one', ship({ cwd: work, message: ' ', verify: pass, wait }).code, 2);
  rmSync(dir, { recursive: true, force: true });

  const bad = cases.filter((c) => !c.ok);
  for (const c of bad) console.log(`FAIL ${c.name}: ${JSON.stringify(c.got).slice(0, 300)}`);
  console.log(`ship self-test: ${cases.length - bad.length} of ${cases.length} cases, ${bad.length} violations`);
  return bad.length;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.includes('--self-test')) process.exitCode = selfTest() ? 1 : 0;
  else {
    const { code, out } = ship(parseArgs(args));
    console.log(out);
    process.exitCode = code;
  }
}
