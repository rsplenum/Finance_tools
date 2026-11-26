/**
 * Runs the checks every change needs (CLAUDE.md), in its order, and prints one line per check with
 * its exit code and the counts it reported, then the end of the output of any check that failed.
 * A session reads a few lines instead of six logs, and never runs a check again to learn its exit
 * code (D-TECH-26). Exits 1 when any check fails. `--quick` (CHK1, D-TECH-63) runs the site check only on the pages
 * this branch's change touches (scripts/site-pages.mjs); `--failed` (SHIP1) only on those its last runs left failing;
 * the full check stays the default before a PR and in CI. The steps that regenerate docs and the fast ones run first
 * (SHIP1), so a slow site check cut short never leaves a generated doc stale for CI's `--check`; it ends with a line
 * naming every generated doc left changed.
 */
import { spawnSync } from 'node:child_process';

const site = ['--quick', '--failed'].filter((f) => process.argv.includes(f));
const GENERATED = ['docs/RULES.md', 'docs/LIBRARY.md', 'docs/REPORT-LIBRARY.md', 'docs/TWINS.md', 'docs/MAP.md'];
const checks = [
  ['rules doc', 'npm run rules-doc'],
  ['twins map', 'npm run twins'],
  ['doc sizes', 'node scripts/doc-sizes.mjs'],
  ['review dates', 'node scripts/review-dates.mjs'],
  ['cost guard', 'node .claude/hooks/cost-guard.mjs --self-test'],
  ['session guard', 'node .claude/hooks/session-guard.mjs --self-test'],
  ['film gate door', 'node .claude/hooks/film-gate.mjs --self-test'],
  ['twins hook', 'node .claude/hooks/twins.mjs --self-test'],
  ['twins map self-test', 'node scripts/twins.mjs --self-test'],
  ['ship self-test', 'node scripts/ship.mjs --self-test'],
  ['site pages self-test', 'node scripts/site-pages.mjs --self-test'],
  ['browser', 'node scripts/browser.mjs'],
  ['tests', 'npm test'],
  ['typecheck', 'npm run typecheck'],
  ['build', 'npm run build'],
  [['site check', ...site].join(' '), ['npm run check:site', ...(site.length ? ['--', ...site] : [])].join(' ')],
  ['simulation', 'npm run sim'],
];

let failed = 0;
let noBrowser = false;
for (const [name, cmd] of checks) {
  if (noBrowser && name.startsWith('site check')) { console.log(`SKIP ${name}: no browser (see the browser line)`); failed++; continue; }
  const start = Date.now();
  const r = spawnSync(cmd, { shell: true, encoding: 'utf8', maxBuffer: 1 << 28 });
  const out = `${r.stdout}${r.stderr}`.replace(/\x1b\[[0-9;]*m/g, '');
  const counts = [...new Set(out.split('\n').filter((l) => /^\s*Tests\s|violation/i.test(l)).map((l) => l.trim().slice(0, 100)))].slice(-2);
  const secs = Math.round((Date.now() - start) / 1000);
  console.log(`${r.status === 0 ? 'ok  ' : 'FAIL'} ${name} (exit ${r.status ?? r.signal}, ${secs} s)${counts.length ? `: ${counts.join(' | ')}` : ''}`);
  if (r.status !== 0) {
    failed++;
    if (name === 'browser') noBrowser = true;
    console.log(out.trimEnd().split('\n').slice(-30).join('\n'));
  }
}
const stale = spawnSync('git', ['status', '--porcelain', '--', ...GENERATED], { encoding: 'utf8' }).stdout.split('\n').filter(Boolean).map((l) => l.slice(3));
if (stale.length) console.log(`generated docs changed: ${stale.join(', ')}: commit them with this change (CI checks them)`);
process.exit(failed ? 1 : 0);
