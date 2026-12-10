# Handoff — start here in a new session
State at 10-12-2026: **MEND1d is built (#477): the projections have the check that makes it work (count, cause, plans least strain first, locks, "Changed at the check"), its marks kept across a reload on every tool; and Rahul's UX-41 on every check: the cause a ledger (a figure a row, the short under a rule), never an equation in a sentence, the locks rows with a switch (`Cause`, `Locks` in `site/src/worked/Mend.tsx`). Next: COVER1, REVIEW.md "The plan" 4.**

## Where things are
- Live site: https://arthaganit.com (www too; also https://finance-tools-9if.pages.dev, Pages project `finance-tools`, built from `main`); each branch previews at `https://<branch>.finance-tools-9if.pages.dev`, linked on its pull request. Worker `finance-tools-api`: https://api.arthaganit.com (also https://finance-tools-api.rsplenum.workers.dev) (`/health`, `POST /api/e` for the site's batches, origins in `READ_ORIGINS`); its `POST /read` (U1) and `POST /draft` (REP2) answers "not switched on" until the `ANTHROPIC_API_KEY` secret is set. Repo: rsplenum/Finance_tools.
- Progress tracker (D-TECH-30): https://claude.ai/artifact/AneLbpPmUys3AiqwdirfnZ, private to the owner. Rows in its store (`rows`, `waiting`), by ArtifactData.
- Read order: `CLAUDE.md` → this file → what the row touches: its topic file from `docs/lessons/README.md`, a grep of `docs/GOTCHAS.md` for the files and tools, a grep of `docs/DECISIONS.md` by id or word; `docs/PROJECT.md` only for the why. What waits on the owner: `docs/OWNER.md`. The rules in plain words: `docs/RULES.md`; the estimate's library: `docs/LIBRARY.md` (both generated). Cloudflare settings: `docs/CLOUDFLARE.md`.

## Next: `docs/TODO.md`
Every row left and every question that waits on Rahul are in `docs/TODO.md`, in order (Rahul, 05-12-2026). Build its top open row; start a session with "Build row `<ID>` of docs/TODO.md." The row's size, effort and model are on its line (D-TECH-135): S about 60 steps, M about 120, L about 200; at the size plus a quarter, stop, ship what works and write the rest as a row there.

## End of every session
1. `docs/TODO.md`: tick off the row, add any new row or question for Rahul; this file's state line. A trap into `docs/GOTCHAS.md`, a lesson into its skill (the `lessons` skill), Rahul's own decision into `docs/DECISIONS.md`.
2. One `npm run ship -- "<message>"`: quick checks, commit, push. It leaves the site check to CI, which keeps the pages that passed (KEEP1). Then the draft PR; when CI is green with no conflict, mark it ready and merge it (D-TECH-137).
3. Tell Rahul in a few plain lines what is live, then give the next row's start prompt with its model and effort (`docs/LANES.md` step 8, D-TECH-138). Rahul starts it; never start a session yourself.
