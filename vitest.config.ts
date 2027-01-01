// The agents' worktrees (.claude/worktrees/, gitignored) hold whole copies of the repo: their tests are theirs, never this
// checkout's (FLOW1, 28-11-2026: a local run read them and failed on their paths).
import { configDefaults, defineConfig } from 'vitest/config';
import { exactCaseResolve } from './scripts/exact-case-vite.mjs';

export default defineConfig({
  plugins: [exactCaseResolve()],
  // A test gets 30 s, not vitest's 5: one that builds a whole paper and reads it back takes 2 to 4 s alone and ran past
  // 5 s when CI ran every file at once, a different test each time (PR #689, 24-12-2026). A wrong result still fails
  // at once; only a test that hangs waits the 30 s.
  // Every test runs on one day (tests/day.ts): quoted figures count from this month, and the new year turned 15 files red.
  test: { setupFiles: ['./tests/day.ts'], exclude: [...configDefaults.exclude, '.claude/**'], testTimeout: 30_000 },
});
