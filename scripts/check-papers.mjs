#!/usr/bin/env node
/**
 * `npm run check-papers`: every issued paper, byte for byte the same as on main.
 *
 * Builds each paper's PDF, Word and Excel file twice, once from the base commit and once from the working tree, and
 * compares the bytes. The papers are the ones tests/prove/issue-papers.run.test.ts lists; the bank's own are 73 (219
 * files) since the eligibility's bonus and books cases joined on 30-12-2026, 71 (213 files) before them.
 *
 *   npm run check-papers                     against origin/main
 *   npm run check-papers -- --base <ref>     against another commit
 *   npm run check-papers -- --fresh          builds the base again instead of taking the copy kept for that commit
 *   npm run check-papers -- --keep <folder>  leaves both sides' files there, to open a paper that changed
 *
 * It fails when a file differs, when a paper the base has is gone, or when the bank's papers fall under LEAST: a list
 * that quietly gets shorter would otherwise pass. A paper only the working tree has is named and never fails. Meant to
 * change a paper? Then the paths it prints are the ones to look at and to show Rahul.
 */
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, symlinkSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url)), HARNESS = 'tests/prove/issue-papers.run.test.ts';
/** The bank's papers the check must never see fewer of. Raise it when a paper joins; never lower it to pass. */
const LEAST = 73;
const KINDS = ['pdf', 'docx', 'xlsx'];

const args = process.argv.slice(2), flag = (n) => { const i = args.indexOf(n); return i < 0 ? undefined : args[i + 1]; };
const stop = (why) => { console.error(`check-papers: ${why}`); process.exit(1); };
const git = (...a) => { const r = spawnSync('git', a, { cwd: ROOT, encoding: 'utf8' }); return r.status === 0 ? r.stdout.trim() : undefined; };

/** Two runs a side where the machine has four cores, one where it has not. */
const PARTS = availableParallelism() >= 4 ? 2 : 1;
const run = (tree, out, part) => new Promise((done) => {
  let said = '';
  const p = spawn('npx', ['vitest', 'run', HARNESS, '--root', tree], { cwd: tree, env: { ...process.env, PAPERS_OUT: out, PAPERS_PART: `${part}/${PARTS}`, TZ: 'Asia/Kolkata' } });
  for (const o of [p.stdout, p.stderr]) o.on('data', (d) => { said += d; });
  p.on('error', (e) => done(String(e))); p.on('exit', (code) => done(code === 0 ? '' : said || `it stopped with ${code}`));
});
/** Writes a tree's papers to `out`. The clock's zone is fixed, so a paper's hour never depends on the machine. */
async function build(tree, out, what) {
  mkdirSync(out, { recursive: true });
  const t0 = Date.now(), bad = (await Promise.all(Array.from({ length: PARTS }, (_, i) => run(tree, out, i)))).filter(Boolean);
  if (bad.length || !existsSync(join(out, 'papers.json'))) stop(`the papers of ${what} were not built.\n${bad.join('\n').trim().split('\n').slice(-25).join('\n')}`);
  const list = JSON.parse(readFileSync(join(out, 'papers.json'), 'utf8'));
  console.log(`${what}: ${list.length} papers built in ${Math.round((Date.now() - t0) / 1000)} s`);
  return list;
}

/** The base's papers, built once a commit: the folder is named by the commit and by this harness. */
async function base(sha, work) {
  const key = createHash('sha256').update(readFileSync(join(ROOT, HARNESS))).digest('hex').slice(0, 12);
  const kept = join(tmpdir(), 'arthaganit-check-papers', `${sha.slice(0, 12)}-${key}`);
  if (args.includes('--fresh')) rmSync(kept, { recursive: true, force: true });
  if (existsSync(join(kept, 'papers.json'))) { console.log(`base ${sha.slice(0, 8)}: its papers were built before, taken from ${kept}`); return [kept, JSON.parse(readFileSync(join(kept, 'papers.json'), 'utf8'))]; }
  const tree = join(work, 'base'); mkdirSync(tree);
  const tar = spawnSync('bash', ['-c', 'set -o pipefail; git -C "$1" archive "$2" -- . ":(exclude)video" | tar -x -C "$3"', '-', ROOT, sha, tree], { encoding: 'utf8' });
  if (tar.status !== 0) stop(`the base could not be read: ${tar.stderr}`);
  for (const m of ['node_modules', 'site/node_modules']) if (existsSync(join(ROOT, m)) && !existsSync(join(tree, m))) symlinkSync(join(ROOT, m), join(tree, m));
  // Always this branch's harness: an older base has none, and both sides must be asked for the same list.
  cpSync(join(ROOT, HARNESS), join(tree, HARNESS));
  const half = `${kept}.part-${process.pid}`;
  const list = await build(tree, half, `base ${sha.slice(0, 8)}`);
  rmSync(kept, { recursive: true, force: true }); renameSync(half, kept);
  return [kept, list];
}

const ref = flag('--base') ?? 'origin/main', sha = git('rev-parse', '--verify', `${ref}^{commit}`);
if (!sha) stop(`no commit "${ref}": run git fetch origin main first`);
const work = mkdtempSync(join(tmpdir(), 'check-papers-'));
process.on('exit', () => rmSync(work, { recursive: true, force: true }));

const after = join(work, 'now'), [[before, was], now] = await Promise.all([base(sha, work), build(ROOT, after, 'this working tree')]);
const names = new Set(now.map((x) => x.name)), had = new Set(was.map((x) => x.name));
const gone = was.filter((x) => !names.has(x.name)), added = now.filter((x) => !had.has(x.name)), differ = [];
let same = 0;
for (const p of now.filter((x) => had.has(x.name))) for (const k of KINDS) {
  const a = readFileSync(join(before, was.find((x) => x.name === p.name).dir, `paper.${k}`)), b = readFileSync(join(after, p.dir, `paper.${k}`));
  if (a.equals(b)) same++; else differ.push(`${p.name}: ${k} (${a.length} bytes, now ${b.length})`);
}
const keep = flag('--keep');
if (keep) { cpSync(before, join(keep, 'base'), { recursive: true }); cpSync(after, join(keep, 'now'), { recursive: true }); console.log(`both sides' files are in ${keep}`); }

const n = (g) => now.filter((x) => x.group === g).length, bank = n('bank');
console.log(`bank papers ${bank} (${bank * KINDS.length} files), other schedule shapes ${n('schedule')} (${n('schedule') * KINDS.length}), served samples ${n('served')} (${n('served') * KINDS.length})`);
if (added.length) console.log(`new here, not on the base: ${added.map((x) => x.name).join(', ')}`);
const faults = [
  ...gone.map((x) => `gone: ${x.name}`), ...differ.map((d) => `differs: ${d}`),
  ...(bank < LEAST ? [`only ${bank} bank papers were built; there are at least ${LEAST}`] : []),
];
if (faults.length) { console.error(faults.join('\n')); stop(`${differ.length} of ${same + differ.length} files differ from ${ref} (${sha.slice(0, 8)})${keep ? '' : '; --keep <folder> leaves both sides to open'}`); }
console.log(`check-papers: all ${same} files are byte for byte the same as on ${ref} (${sha.slice(0, 8)})`);
