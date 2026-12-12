// The agents' worktrees (.claude/worktrees/, gitignored) hold whole copies of the repo: their tests are theirs, never this
// checkout's (FLOW1, 28-11-2026: a local run read them and failed on their paths).
import { configDefaults, defineConfig } from 'vitest/config';
import { exactCaseResolve } from './scripts/exact-case-vite.mjs';

export default defineConfig({
  plugins: [exactCaseResolve()],
  test: { exclude: [...configDefaults.exclude, '.claude/**'] },
});
