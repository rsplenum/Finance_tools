// A notes-only pull request skips the full tests and the site check (D-TECH-138); a file the site reads never does.
import { describe, expect, it } from 'vitest';
// @ts-expect-error plain JavaScript, no types
import { docsOnly } from '../scripts/docs-only.mjs';

describe('docs-only pull requests', () => {
  it('are notes under docs/ and .md files at the root, in .claude/ and in portable/', () => {
    expect(docsOnly(['docs/TODO.md', 'docs/rows/SIM.md', 'CLAUDE.md', '.claude/skills/lessons/SKILL.md', 'portable/README.md'])).toBe(true);
    expect(docsOnly(['docs/design-reference/answer2/shots/a.png', ''])).toBe(true);
  });
  it('never include a file the build, the site check or the code reads', () => {
    expect(docsOnly(['docs/TODO.md', 'docs/twins.json'])).toBe(false);
    expect(docsOnly(['docs/TRADEMARKS.md'])).toBe(false);
    expect(docsOnly(['docs/TODO.md', 'scripts/ship.mjs'])).toBe(false);
    expect(docsOnly(['.claude/hooks/session-guard.mjs'])).toBe(false);
    expect(docsOnly(['.github/workflows/ci.yml'])).toBe(false);
    expect(docsOnly(['site/src/notes.md'])).toBe(false);
  });
  it('an empty list is not docs-only, so the full check runs', () => {
    expect(docsOnly([])).toBe(false);
    expect(docsOnly(['', ' '])).toBe(false);
  });
});
