/**
 * Runs the checks every change needs (CLAUDE.md), in its order, and prints one line per check with
 * its exit code and the counts it reported, then the end of the output of any check that failed.
 * A session reads a few lines instead of six logs, and never runs a check again to learn its exit
 * code (D-TECH-26). Exits 1 when any check fails. `--quick` (CHK1, D-TECH-63) runs the site check only on the pages
 * this branch's change touches (scripts/site-pages.mjs); the full check stays the default before a PR and in CI.
 */
import { spawnSync } from 'node:child_process';

const checks = [
  ['browser', 'node scripts/browser.mjs'],
  ['tests', 'npm test'],
  ['typecheck', 'npm run typecheck'],
  ['build', 'npm run build'],
  ...(process.argv.includes('--quick') ? [['site check --quick', 'npm run check:site -- --quick']] : [['site check', 'npm run check:site']]),
  ['simulation', 'npm run sim'],
  ['cost guard', 'node .claude/hooks/cost-guard.mjs --self-test'],
  ['session guard', 'node .claude/hooks/session-guard.mjs --self-test'],
  ['film gate door', 'node .claude/hooks/film-gate.mjs --self-test'],
  ['twins hook', 'node .claude/hooks/twins.mjs --self-test'],
  ['twins map self-test', 'node scripts/twins.mjs --self-test'],
  ['doc sizes', 'node scripts/doc-sizes.mjs'],
  ['review dates', 'node scripts/review-dates.mjs'],
  ['rules doc', 'npm run rules-doc'],
  ['twins map', 'npm run twins'],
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
if (spawnSync('git status --porcelain docs/RULES.md', { shell: true, encoding: 'utf8' }).stdout.trim()) console.log('docs/RULES.md changed: commit it.');
process.exit(failed ? 1 : 0);
