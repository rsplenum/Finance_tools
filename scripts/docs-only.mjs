/**
 * Whether a pull request changes only notes (Rahul, 06-12-2026, D-TECH-138): every file under docs/, or a .md file at the
 * root, in .claude/ or in portable/. Two files under docs/ are read by the build or the site check, so they count as code:
 * docs/TRADEMARKS.md (the brand notice) and docs/twins.json (the worked figures). Such a PR skips the full tests and the
 * site check in CI; it still runs the docs' own checks (the bank and privacy sweep, the decision numbers, the maps).
 *   git diff --name-only A B | node scripts/docs-only.mjs   prints docs_only=true or docs_only=false (for $GITHUB_OUTPUT)
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const READ_BY_SITE = new Set(['docs/TRADEMARKS.md', 'docs/twins.json']);

/** One changed path is a note: never read by the build, the site check or a test beyond the docs' own checks. */
export const isNote = (f) =>
  !READ_BY_SITE.has(f) && (f.startsWith('docs/') || /^[^/]+\.md$/.test(f) || /^(\.claude|portable)\/.*\.md$/.test(f));

/** A list of changed paths is docs-only when it has at least one path and every one is a note. */
export const docsOnly = (files) => {
  const list = files.map((f) => f.trim()).filter(Boolean);
  return list.length > 0 && list.every(isNote);
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  console.log(`docs_only=${docsOnly(readFileSync(0, 'utf8').split('\n'))}`);
}
