# SHIP1: ship in one command, rerun only what failed

The row: `docs/HANDOFF.md`. Written 26-11-2026.

**Why** (Rahul, 26-11-2026, yes to adding the row): a task that repeats with the same steps each time becomes code that prints one line, called by verify or a hook, never left to memory. Two such tasks are still done by hand each session. No study of repeated tasks first: the ledger's overruns are already fixed (`npm run map:take`, `npm run twins`, `scripts/browser.mjs`), and "what is out of date" is MAP1's `twins`.

**1. `npm run ship -- "<message>"`** (`scripts/ship.mjs`): runs `npm run verify -- --quick` and stops on a violation, printing only the failing lines; commits only the files the change touched: tracked changes and new files under the repo's own folders, never `git add -A`, never `.env`, scratch or `.claude/settings.local.json`; pushes the current branch with up to 4 retries on network errors, backing off 2, 4, 8, 16 s; a rejected push (the remote has commits this branch lacks) stops with one line and never forces; prints one line: the commit, the branch, and "open the draft PR" (the PR goes through GitHub's tools; the script cannot open it).

**2. `npm run check:site -- --failed`**: the site check runs only the pages that failed on its last run, kept in a file git ignores; no file, or a run that passed, means every page. `--quick` and `--failed` together take the pages in both.

**Traps.** `scripts/verify.mjs` runs the fast steps that regenerate files (`rules-doc`, `twins`) after the site check, so a site check that times out skips them, and CI's `rules-doc -- --check` then fails on a generated doc never rebuilt (POL25R, `docs/REPORT-LIBRARY.md`): run the fast and regenerating steps first, and warn on every generated doc left changed, not only `docs/RULES.md`. Each violation must carry its page; one with none means every page next time, so a fix never hides a failure elsewhere. CI's full site check still decides done (D-TECH-68): `--failed` is for the local loop only. The commit message's attribution lines are the session's to give, so the script takes the message whole.

**Tests.** A self-test for each, run by `npm run verify`: a planted repo where ship commits the touched files only and stops on a planted violation; a push that fails twice on the network and then passes; a rejected push that stops; a last run with two failed pages that reruns just those two, and a violation without a page that reruns all.
