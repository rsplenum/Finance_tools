// The agents' worktrees (.claude/worktrees/, gitignored) hold whole copies of the repo: their tests are theirs, never this
// checkout's (FLOW1, 28-11-2026: a local run read them and failed on their paths).
import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({ test: { exclude: [...configDefaults.exclude, '.claude/**'] } });
