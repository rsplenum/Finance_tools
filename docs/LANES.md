# How a row is run (Rahul, 30-11-2026: "Simplify")

No orchestrator. One session runs one row from start to merge, then ends. One row at a time. Each row's session, once merged, starts the next row in a fresh session (D-TECH-137, step 8); Rahul can still start one from the app. Each runs at the effort and on the model its handoff row names (D-TECH-135): high, or Extra (xhigh) on Opus for rows that are mostly money maths or design; Opus, or Fable where the row designs the money model others build on.

Why: on 30-11-2026 two rows cost about $280 and a day, nearly all of it in review loops, 24 orchestrator hand-overs in 30 hours and lanes that stayed open all day. The old rules are in git history (`docs/ORCHESTRATOR.md` before this change).

## The row's session, start to end

1. **Read** `CLAUDE.md`, this file, the row's plan, and the rows of `docs/TWINS.md` and `docs/MAP.md` for what it builds (reuse the engine; never build a second copy).
2. **Build** on one branch `<row>-<word>`, one PR. A row should take 2 to 3 hours; a bigger one is split in its plan first.
3. **Check your own work** before review: the skills `money-maths-checks` (every figure worked a second way, by hand), `show-dont-tell`, `smooth-flow`; the repo's checks; your own walk of the preview at 390 dark and 1440 light.
4. **One review, once.** One fresh general-purpose agent, given the diff and the preview link and not your conclusions, reviews the code and walks the preview (390 dark, 1440 light, the risky case first). It marks each finding MUST, SHOULD or MINOR.
5. **MUSTs only.** A MUST is a wrong money or law figure for a customer, a broken path, or private data leaking; in doubt, it is a SHOULD. Fix the MUSTs, then check only those again yourself, by tests and reading. No second full review, ever. SHOULDs and MINORs go in a list under "Carried" in the row's plan, for a later row.
6. **CI.** Push, then wait with one background command (`gh run watch`, or one check after the 6-minute run), never repeated wake-ups. No run 10 minutes after a push: the PR conflicts with main (GitHub runs no CI then); merge origin/main in and push again.
7. **Merge yourself, never waiting for Rahul's word** (Rahul, 06-12-2026, D-TECH-137) once CI's `check` is green on the head with no conflict: mark ready, merge with a merge commit, the full head SHA as `sha`.
8. **End.** Three lines in the row's plan (what merged, what is carried, anything for Rahul), delete your own `send_later` check-ins, and tell Rahul in two lines: what is live, and what is his. **Then start the next row** (Rahul, 06-12-2026: "start the next row without my intervention we already have the todo list"): the top open row of `docs/TODO.md` that does not wait on Rahul (not READ, not a row his own plan says he starts, not one under a question only he can answer), in a fresh cloud session (`create_session`: this repo, the prompt "Build row `<ID>` of docs/TODO.md.", the model and effort on its line). The fresh session is the clear: it starts at about 60k tokens with only the docs. Then this session stops. **The chain stops**, and Rahul is told why in two lines, when no open row is left that does not wait on him, when CI stays red after a real fix, or when Rahul says stop.

## Always

- **Tell Rahul only outcomes:** what merged, what is live, what is truly his (money, law, customers, the name). Never wait on him: decide by the plan and CLAUDE.md, and write what is his under "For Rahul" in the row's plan.
- **Paperwork is small.** `docs/DECISIONS.md` gets only Rahul's own decisions; a lane's choices go in its row's plan. No ledgers, no long commit messages, no notes in `docs/HANDOFF.md` except its state line at the end of a row.
- **TypeScript only** (D-TECH-120): every script, hand check and tool is TypeScript or node, never Python (the one exception is `scripts/make-face.py`).
- **Never push to main**; leave paused PRs alone (#303 HERO3, #302 CMA4, #263 FILM4).
- Start one session only: the next row's, after the merge (step 8). `send_later` into yourself only, and none left behind.

## The start prompt Rahul pastes

> Run row <ROW> from <plan file> by docs/LANES.md, at the effort and on the model its row names. Merge it yourself when it passes, then stop.

## A film row, in addition

First attach the studio: `add_repo` (owner rsplenum, repo video-studio, access push), clone it as the result says beside this repo, then `register_repo_root`. Its CLAUDE.md and skills load from it; the film gate needs its main.
