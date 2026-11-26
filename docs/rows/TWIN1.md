# TWIN1: the map of repeated parts

The row: `docs/HANDOFF.md`. Written 26-11-2026 from Rahul's idea that day: "instead of going through the whole entire repo, claude can just go through the architecture and find other places where a fix, that just applied, is also applicable."

**Why.** The skills say how to fix a kind of problem; nothing says where else that kind lives. So a session either reads the whole repo or misses the copies, and Rahul raises the point again on another page (the ledger's repeats: "More options", the tenure and holiday line, the download shown while a benchmark is missed). The map is a list of copies, not an architecture write-up: one row per repeated part, every place it appears, its file.

**Deliverable.** `docs/TWINS.md`, the map Rahul can open; the check that keeps it true; the hook that shows a row at the moment a file on it is edited; `take-a-review` reading it after every fix.

## Plan
1. **The parts.** Start from the ledger's repeats (`docs/REVIEW-LEDGER.md`, rows marked repeat) and the shared parts in `site/src/` (`CheckStep`, `MakeItWork`, `Downloads`, `Paper`, `Fold`, `verdict.ts`, `download.ts`, `fields.tsx`). At least: the verdict; "Make it work" and its fixes; the year by year table; the repayment schedule; the download and its gate; pop-ups and sheets; the tenure and holiday question; "More options"; Simple and Expert; the running summary; headings and the line under each; motion. Rahul's list is examples, not the set (CLAUDE.md 16).
2. **The places.** For each part, every place across the home, the four tools (and ELIG1, REPAY1 when they land), both modes, and the PDF, Word and Excel copies, with its file. Mark each place *shared* (uses the one part) or *copy* (its own code doing the same job).
3. **One source.** The rows live in one data file (`docs/twins.json` or next to the site check); `docs/TWINS.md` is generated from it, as `docs/RULES.md` is. The check and the hook read the same file, never the Markdown.
4. **The check** (in `npm run verify -- --quick` and CI): each part carries signatures (its component or function name, its CSS class or data attribute, its words on screen such as "Make it work"). Every file under `site/src/` that matches a part's signature must be on that part's row; every file on a row must still match (no stale rows). It fails with the file and the part. Test: a planted fixture copy fails it; the real tree passes.
5. **The hook** (HOOK1 folded in): one PostToolUse script on Edit and Write, `.claude/hooks/twins.mjs`. When the edited file is on a row, it returns one line as `additionalContext`: "<part> is also in: a, b, c". In the same script, HOOK1's reminder: a page file (`site/src/**/*.tsx`, page models) without show-dont-tell and smooth-flow loaded, `engine/**` without money-maths-checks and loan-cash-model, `site/src/doc/**` or `*/document.ts` without lender-documents (it reads the transcript for the Skill call). Each line once a session per part or skill; never blocks; silent otherwise. Test: a script feeds sample hook input for each kind, on the map and off, skill loaded and not.
6. **Merges proposed, not made.** The map ranks the *copy* places by how often the ledger repeated them; the top ones become rows ("one shared part, one change lands everywhere"). TWIN1 merges none unless it is a few lines.
7. **The skills.** `take-a-review` step 4: after any fix, read the part's row in `docs/TWINS.md` and fix every place on it; `smooth-flow` and `show-dont-tell` sweeps start from the map, not a grep of the repo. The maths keeps its own table (`loan-cash-model`, "Carry it across"); the map links to it, never copies it. Regenerate `portable/` (`portable/pack.mjs`).

## Traps
- A copy shares no import with the part it copies, so names alone miss it: a part's signatures include its words on screen and its class.
- The papers (`site/src/doc/`, each `document.ts`) are places too: a fix on the page that never reaches the PDF is the commonest repeat.
- Keep the check about places, never taste (CLAUDE.md 18): it says where a part is, not whether it looks right.
- A hook that speaks on every edit is noise and gets ignored: once per part per session.
