// No bank or lender is named anywhere in this repo: not on a page, a paper, a film's text, a data file's source or a note
// (Rahul, 29-11-2026: "Don't use any bank name at all"; CLAUDE.md 19 and 20, D-BIZ-01). The regulator is the one
// exception: the Reserve Bank of India and its directions are the law the engine cites. A source that is a bank's page
// is cited as "a bank's published policy", with its date, never its name or address. Text files only; binaries are skipped.
// Rahul's own reference material under docs/design-reference/ is kept as given, names and all (Rahul, 10-12-2026, D-BIZ-51):
// a bank's name is not unlawful, and it never reaches a page or a paper from there.
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BANK } from '../scripts/bank-names.mjs';

const BINARY = /\.(png|jpe?g|webp|gif|avif|ico|mp4|webm|mov|pdf|woff2?|ttf|otf|zip|gz|docx|xlsx|pptx)$/i;
// The font index lists font names (a type foundry's "Axis" and the like), not lenders.
const SKIP = new Set(['.claude/skills/impeccable/scripts/data/font-index.json', 'tests/no-bank-name.test.ts', 'scripts/bank-names.mjs']);

describe('no bank is named', () => {
  it('in any tracked text file', () => {
    const files = execSync('git ls-files', { encoding: 'utf8' }).split('\n').filter((f: string) => f && !BINARY.test(f) && !SKIP.has(f) && !f.startsWith('docs/design-reference/'));
    const hits: string[] = [];
    for (const f of files) {
      let text: string;
      try { text = readFileSync(f, 'utf8'); } catch { continue; }
      if (text.includes('\0')) continue;
      // A run of 40 or more base64 characters is an embedded image or font, not words (a bundled mock-up's "…0stPNbzuW…").
      text.split('\n').forEach((line, i) => { const m = line.replace(/[A-Za-z0-9+/=]{40,}/g, ' ').match(BANK); if (m) hits.push(`${f}:${i + 1} names "${m[0]}"`); });
    }
    expect(hits, 'write "a bank" or "the lender" instead; the RBI is the only bank a file may name').toEqual([]);
  });
});
