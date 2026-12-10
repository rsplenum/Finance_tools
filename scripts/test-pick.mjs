/**
 * The tests a change can reach (CHK2), for `npm run verify -- --quick`: vitest's own `related` for the files a test
 * imports, and this table for the files a test reads by path, which no import graph shows. Cautious, D-TECH-63's way:
 * a shared file (the config, the lockfile, the check scripts themselves), a code file gone, or a file that reads by path
 * and is not in the table means the whole suite. The full suite stays in `npm run verify` and CI's `npm test` (D-TECH-68).
 *   --self-test  its cases, and the walk over this repo: every file a test reaches that reads by path is in the table.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const ANY = () => true;
const under = (...dirs) => (f) => dirs.some((d) => f.startsWith(d));

/** Shared: any change here means every test. */
const SHARED = [
  /^package(-lock)?\.json$/, /^vitest\.config\./, /^tsconfig[^/]*\.json$/, /^site\/tsconfig[^/]*\.json$/, /^tests\/[^/]+\.d\.ts$/,
  /^scripts\/(test-pick|verify|site-pages)\.mjs$/, /^\.github\/workflows\//,
];

/** The files that read other files by path, from a test or a module a test imports, and what each reads. A test runs
 * itself; a module runs every test that imports it (vitest's `related` on the module). */
export const READERS = {
  'tests/no-bank-name.test.ts': ANY, // every tracked file (git ls-files)
  'scripts/twins.mjs': ANY, // figureQuotes sweeps the repo for every quote of a figure (map.test.ts)
  'scripts/figures.mjs': (f) => f === 'docs/twins.json',
  'tests/map.test.ts': (f) => f === 'docs/twins.json', // MAP_TAKE writes the map back
  'scripts/docs-only.mjs': () => false, // reads the changed paths from stdin, never a file (D-TECH-138)
  'tests/drafts.test.ts': (f) => f === 'tests/fixtures/drafts.json',
  'tests/eligibility-twin.test.ts': (f) => f === 'tests/eligibility-twin.ts',
  'tests/eligibility-sheet.test.ts': (f) => f === 'docs/rows/elig13/case-four-applicants.json', // the extreme case (EL-18)
  'tests/report-compose.test.ts': (f) => f === 'engine/report-compose.ts',
  'tests/sure.test.ts': under('engine/data/'),
  'tests/json-keys.test.ts': (f) => f.endsWith('.json') && ['engine/data/', 'site/src/', 'docs/', 'tests/prove/', 'tests/fixtures/'].some((d) => f.startsWith(d)), // a key twice (DUP1)
  'tests/verdict.test.ts': under('site/src/'),
  'tests/keypad.test.ts': under('site/src/'), // every .tsx's inputMode and hints (RC-1)
  'tests/rahul-repeats.test.ts': under('site/src/'), // every .tsx's date boxes and buttons (EL-28)
  'tests/no-disclaimers.test.ts': under('site/src/', 'engine/'), // every source line for a disclaimer (UX-42.4, D-UX-439)
  'tests/no-equation-in-sentence.test.ts': (f) => /\.tsx?$/.test(f) && under('site/src/', 'engine/')(f), // every template's figures weighed in words (EQN1, UX-42.1)
  'tests/one-language.test.ts': under('site/src/'), // every .ts, .tsx, .astro and .css for the one number style (KIT2)
  'tests/privacy.test.ts': under('site/', 'worker/', 'engine/'),
  'site/src/home/films.ts': under('site/src/films/', 'site/public/film/'),
  'scripts/ads-check.mjs': (f) => f === 'site/src/ads.json' || f === 'site/src/site.ts', // and the built site (ADS1)
  'site/ads.mjs': (f) => f === 'site/src/ads.json', // ads.txt at build (ADS1)
  'tests/ads.test.ts': (f) => ['site/src/site.ts', 'site/public/_headers', 'site/sitemap.mjs'].includes(f),
  'site/csp.mjs': (f) => f === 'site/src/ads.json', // and the built pages, for the CSP (ACCT2)
  'scripts/serve-dist.mjs': () => false, // the built site only (site/dist), no file of the repo
  'tests/csp.test.ts': (f) => ['site/src/account/api.ts', 'site/src/pay.ts', 'site/astro.config.mjs', 'site/public/_headers'].includes(f),
};

/** Writes only, or reads only what it wrote itself (a temporary folder): no file of the repo. */
const NO_READS = new Set(['tests/read.test.ts', 'tests/home-films.test.ts']);

const READS = /\b(readFileSync|readFile|readdirSync|readdir|existsSync|statSync|lstatSync|opendirSync|createReadStream|execSync|execFileSync|spawnSync|globSync)\s*\(|import\.meta\.glob|\bimport\s*\(\s*`|\brequire\s*\(|['"]\.{1,2}\/[^'"]*\?(raw|url)['"]/;
const NOTE = /\.md$/;

/**
 * The tests for `files`, or the whole suite: { all: true, why } or { all: false, related, why }, where `related` is
 * what to give `vitest related` (each changed file still there, since a test may import any of them, and each file that reads a changed one by path) and is
 * empty when no test can reach the change. `exists(f)` says whether a file is still there; `unknown` lists the files a
 * test reaches that read by path and are in no table (the walk below), any of which means the whole suite.
 */
export function testsFor(files, { exists = (f) => existsSync(join(ROOT, f)), unknown = [] } = {}) {
  if (files == null) return { all: true, why: 'cannot tell what changed' };
  if (unknown.length) return { all: true, why: `reads by path and is in no table of scripts/test-pick.mjs: ${unknown.join(', ')}` };
  const shared = files.find((f) => SHARED.some((r) => r.test(f)));
  if (shared) return { all: true, why: `a shared file: ${shared}` };
  const gone = files.find((f) => !NOTE.test(f) && !exists(f));
  if (gone) return { all: true, why: `a file gone: ${gone}` };
  const related = new Set();
  for (const f of files) {
    if (exists(f)) related.add(f);
    for (const [reader, reads] of Object.entries(READERS)) if (reader !== f && reads(f)) related.add(reader);
  }
  return { all: false, related: [...related].sort(), why: related.size ? '' : 'no test imports or reads these files' };
}

/** The files the tests reach through their static imports (relative ones; packages are the lockfile's), from `root`. */
export function reached(root = ROOT) {
  const seen = new Set(), todo = readdirSync(join(root, 'tests')).filter((f) => /\.test\.tsx?$/.test(f)).map((f) => `tests/${f}`);
  const IMPORT = /(?:\bfrom\s*|\bimport\s*\(?\s*)['"](\.{1,2}\/[^'"]+)['"]/g;
  const find = (from, spec) => {
    const base = normalize(join(dirname(from), spec.replace(/\?.*$/, '')));
    const tries = [base, ...['.ts', '.tsx', '.mts', '.mjs', '.js', '.json'].map((x) => base + x), ...['ts', 'tsx', 'js'].map((x) => `${base}/index.${x}`),
      base.replace(/\.js$/, '.ts'), base.replace(/\.js$/, '.tsx')];
    return tries.find((p) => existsSync(join(root, p)) && /\.\w+$/.test(p) && !readdirSafe(join(root, p)));
  };
  while (todo.length) {
    const f = todo.pop();
    if (seen.has(f)) continue;
    seen.add(f);
    if (!/\.(ts|tsx|mts|mjs|js)$/.test(f)) continue;
    for (const m of readFileSync(join(root, f), 'utf8').matchAll(IMPORT)) {
      const next = find(f, m[1]);
      if (next && !seen.has(next)) todo.push(next);
    }
  }
  return [...seen].sort();
}
const readdirSafe = (p) => { try { readdirSync(p); return true; } catch { return false; } };

/** The files the tests reach that read by path and that neither table knows. */
export function unknownReaders(root = ROOT) {
  return reached(root).filter((f) => /\.(ts|tsx|mts|mjs|js)$/.test(f) && !(f in READERS) && !NO_READS.has(f)
    && READS.test(readFileSync(join(root, f), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '')));
}

/** The pick for `files` in this repo, the walk included. */
export const pickTests = (files) => testsFor(files, { unknown: files == null ? [] : unknownReaders() });

function selfTest() {
  const cases = [];
  const check = (name, got, want) => cases.push({ name, ok: JSON.stringify(got) === JSON.stringify(want), got });
  const here = () => true;
  check('a data file: vitest finds the tests that import it; sure.test reads every data file; privacy and no-disclaimers read engine/',
    testsFor(['engine/data/defaults.json'], { exists: here }).related, ['engine/data/defaults.json', 'scripts/twins.mjs', 'tests/json-keys.test.ts', 'tests/no-bank-name.test.ts', 'tests/no-disclaimers.test.ts', 'tests/privacy.test.ts', 'tests/sure.test.ts']);
  check('a test changed: that test, and the two that read every file',
    testsFor(['tests/dscr.test.ts'], { exists: here }).related, ['scripts/twins.mjs', 'tests/dscr.test.ts', 'tests/no-bank-name.test.ts']);
  check('a note only: no import reaches it, but the bank-name and figure sweeps read it',
    testsFor(['docs/HANDOFF.md'], { exists: here }).related, ['docs/HANDOFF.md', 'scripts/twins.mjs', 'tests/no-bank-name.test.ts']);
  check('a style sheet goes to vitest too: a test may import it (?raw)', testsFor(['site/src/x.css'], { exists: here }).related.includes('site/src/x.css'), true);
  check('any file gone but a note means every test: a test may have read it', testsFor(['site/src/x.css'], { exists: () => false }).all, true);
  check('the map of figures: the tests of figures, through figures.mjs and twins.mjs',
    testsFor(['docs/twins.json'], { exists: here }).related.filter((f) => f.startsWith('scripts/')), ['scripts/figures.mjs', 'scripts/twins.mjs']);
  check('a fixture read by path: its test', testsFor(['tests/fixtures/drafts.json'], { exists: here }).related.includes('tests/drafts.test.ts'), true);
  check('a film added: films.ts, and so every test that imports it', testsFor(['site/public/film/new.mp4'], { exists: here }).related.includes('site/src/home/films.ts'), true);
  check('a page of the site: verdict.test and privacy.test read site/src by path',
    ['tests/verdict.test.ts', 'tests/privacy.test.ts'].every((t) => testsFor(['site/src/cma/Read.tsx'], { exists: here }).related.includes(t)), true);
  for (const f of ['package.json', 'package-lock.json', 'vitest.config.ts', 'tsconfig.json', 'scripts/test-pick.mjs', 'scripts/verify.mjs', 'tests/node-fs.d.ts'])
    check(`a shared file means every test: ${f}`, testsFor(['docs/a.md', f], { exists: here }).all, true);
  check('a code file gone means every test', testsFor(['engine/old.ts'], { exists: () => false }), { all: true, why: 'a file gone: engine/old.ts' });
  check('a note gone needs no test of its own', testsFor(['docs/old.md'], { exists: () => false }).all, false);
  check('cannot tell what changed: every test', testsFor(null).all, true);
  check('a file that reads by path in no table: every test', testsFor(['docs/a.md'], { unknown: ['tests/new.test.ts'] }).all, true);
  check('nothing changed: no test', testsFor([]), { all: false, related: [], why: 'no test imports or reads these files' });
  check('a reader changed is related once, as itself', testsFor(['scripts/twins.mjs'], { exists: here }).related.filter((f) => f === 'scripts/twins.mjs').length, 1);

  // This repo: the walk reaches the tests, and every file there that reads by path is in a table.
  const walked = reached();
  check('the walk reaches the tests and what they import', ['tests/dscr.test.ts', 'tests/map.test.ts', 'scripts/twins.mjs', 'site/src/home/films.ts'].every((f) => walked.includes(f)), true);
  check('every file the tests reach that reads by path is in a table', unknownReaders(), []);
  check('every reader in the table is still there and still reached', Object.keys(READERS).filter((f) => !walked.includes(f)), []);
  const planted = readFileSync(join(ROOT, 'tests/dscr.test.ts'), 'utf8');
  check('a new test that reads by path would be caught', [`readFileSync('docs/x.md', 'utf8')`, 'await import(`../engine/data/${name}.json`)', "import css from './a.css?raw'", 'import.meta.glob("./films/*.json")']
    .map((l) => READS.test(`${planted}\n${l};`)), [true, true, true, true]);
  check('a package\'s ?url and a comment are no read of the repo', ["import('pdfjs-dist/build/pdf.worker.min.mjs?url')", '// readFileSync( in a comment'.replace(/\/\/[^\n]*/g, '')].map((l) => READS.test(l)), [false, false]);

  const bad = cases.filter((c) => !c.ok);
  for (const c of bad) console.log(`FAIL ${c.name}: ${String(JSON.stringify(c.got)).slice(0, 300)}`);
  console.log(`test pick self-test: ${cases.length - bad.length} of ${cases.length} cases, ${bad.length} violations`);
  return bad.length;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--self-test')) process.exitCode = selfTest() ? 1 : 0;
  else console.log(JSON.stringify(pickTests(process.argv.slice(2)), null, 1));
}
