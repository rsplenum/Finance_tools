/**
 * The checks every change needs, and nothing else (CHK5, Rahul, 12-12-2026: "only the minimum no of tests that keep the
 * system functioning well ... The arithmetic, accounting, formulas, math tests are important"; D-TECH-141).
 *   1. no Python tracked (CLAUDE.md 24);
 *   2. the typecheck;
 *   3. every test (vitest): the engine's money, the papers' figures, privacy and law;
 *   4. with `--smoke`: the build, then every built page opened once (scripts/smoke.mjs).
 * One line per check with its exit code and seconds, then the end of the output of any that failed. Exits 1 on a failure.
 * The look, the words and the layout are never checked here: Rahul reviews them by eye.
 */
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

export const CHECKS = [
  ['no python files', 'node .claude/hooks/no-python.mjs --tracked'],
  ['typecheck', 'npm run -s typecheck'],
  ['tests', 'npx vitest run'],
];
const SMOKE = [
  ['build', 'npm run -s build'],
  ['smoke', 'node scripts/smoke.mjs'],
];

function run(cmd) {
  const start = Date.now();
  const r = spawnSync(cmd, { shell: true, cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 });
  return { status: r.status ?? r.signal, out: `${r.stdout}${r.stderr}`.replace(/\x1b\[[0-9;]*m/g, ''), secs: Math.round((Date.now() - start) / 1000) };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const checks = [...CHECKS, ...(process.argv.includes('--smoke') ? SMOKE : [])];
  let failed = 0;
  for (const [name, cmd] of checks) {
    const r = run(cmd);
    const counts = [...new Set(r.out.split('\n').filter((l) => /^\s*Tests\s|pages? opened/i.test(l)).map((l) => l.trim().slice(0, 100)))].slice(-2);
    console.log(`${r.status === 0 ? 'ok  ' : 'FAIL'} ${name} (exit ${r.status}, ${r.secs} s)${counts.length ? `: ${counts.join(' | ')}` : ''}`);
    if (r.status !== 0) {
      failed++;
      console.log(r.out.trimEnd().split('\n').slice(-30).join('\n'));
      if (name === 'build') break;
    }
  }
  process.exitCode = failed ? 1 : 0;
}
