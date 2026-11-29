# Lanes: how the orchestrator starts and runs sessions

Rahul, 27-11-2026: "You are the orchestrator and they are your Minions... whatever they need, if it's justified for high quality work, you give them." "Run three sessions at a time so that you can better oversee them... later sessions build on the work of earlier sessions, no conflicts and no chicken and egg." Later, 27-11-2026: "Don't run more than 2 sessions at once."

## The rules

- **Two at a time** (Rahul, 27-11-2026: "Don't run more than 2 sessions at once"). A new lane starts only when fewer than two are working (running, or idle with work left). Starting many at once hits the five-hour limit and halts them all.
- **Order by what builds on what.** A film starts after its page has merged; a review of a PR before the row that builds on it; the roll-up last.
- **Never two lanes on the same files** (MERGE1). Before a lane starts, list the code files its plan changes (engine, page, test, script) beside each running lane's; when they share one, the new lane waits for that one to merge. On 28 and 29-11-2026, 15 of 58 merges of main into a branch stopped on a conflict, and the 7 that touched code were pairs of lanes on the same files: TAX1b and PROJ1b on `engine/tax.ts`, PROJ1b and FLOW1 on the projections, TAX1 and PROJ1 on the report's tests. The notes' conflicts git now merges itself (`.gitattributes`).
- **Everything before the start:** the row's effort (docs/HANDOFF.md: Extra is xhigh, else high), every tool it must call in `extra_allowed_tools` (the session guard checks the effort, and add_repo for a film), the kit below in the prompt.
- **One branch, one lane.** A branch passes to a new lane only once the old lane is stopped, its check-ins (`send_later`) removed or rewritten, and the new lane is told the last commit to pull (28-11-2026: ELIG2 pushed notes and kept a check-in on `elig2-loans` after ELIG3 had started on it).
- **Merging:** Rahul, 28-11-2026: "you can merge PRs automatically, I am keeping tabs at all previews." A PR whose full check is green on its latest commit, with no conflict and the orchestrator's read of its diff, is marked ready and merged with a merge commit; behind main with no file in common, it merges as it is.
- **Check in every 30 to 40 minutes:** a lane idle with work left and no progress is stuck: read its last events, give it what it lacks, or restart it clean. Merge what is green and reviewed. Read `rate_limit_info`.

## The kit: the start of every lane's prompt

Fill the angle brackets; leave nothing out.

> You are a lane under the orchestrator session. Rahul has given his word for this whole lane: work it through to merged PRs without stopping.
>
> - **Your rows**, in order: `<ROWS>`. Do only these. Plans: `<docs/rows/... and the HANDOFF rows>`. The quality bar: CLAUDE.md, the row's plan and the skills it names (brief-first, money-maths-checks for any figure, lender-documents for papers, show-dont-tell, smooth-flow), at 390 and 1440 px with extreme cases first.
> - **The twins and the map first** (Rahul, 28-11-2026: "so that we don't redo the same work just at some other part again"): before planning, read the rows of `docs/TWINS.md` for every block your row builds and of `docs/MAP.md` for every figure, rule and sentence it changes. Build on the shared part, widening it (and its other places) when it cannot serve, never a new copy under other names; the hook lists, before your first edit to a tool, the parts that tool is not on yet, and before your first edit to engine code, the maths the engine already has (Rahul, 28-11-2026: "reusing the deterministic engine … not creating separate engine for every module"): import it, never a module's own copy. Each new place goes into `docs/twins.json` in the same commit (`npm run twins`, `npm run map:take`).
> - **Branches:** you have Rahul's explicit permission to push to `<BRANCHES>` (PRs `<NUMBERS>`) and to make row branches named `<row>-<word>`. Never push to main. Leave other lanes' branches and PRs alone: `<LIST>`.
> - **Merging:** Rahul's standing word is to merge green PRs. When your PR's full check is green on its latest commit, it has no conflict and your review is done, mark it ready and merge it with a merge commit. Behind main: merge origin/main in, run the checks, wait for CI again.
> - **No conflicts:** docs/HANDOFF.md belongs to the roll-up; write your notes and anything for Rahul in `docs/rows/<ROW>.md`. A decision or a trap goes straight into `docs/DECISIONS.md` or `docs/GOTCHAS.md`, the decision with the next free number after main's: git merges those files line by line (MERGE1), and verify's `doc ids` names a number taken twice, which the later PR renumbers.
> - **Never wait on anyone.** Nobody answers AskUserQuestion. Decide by the plan and CLAUDE.md; what is truly Rahul's (money, law, customers, the name) goes under "For Rahul" in the row file, and the work carries on around it. The cost guard's "wait for their word" is answered: the word is given. At the budget plus a quarter, push what works and write the rest in the row file.
> - **Tools are pre-approved.** If a call is refused, take the allowed route (git through Bash, say) and name the refusal in your report.
> - **TypeScript only** (Rahul, 29-11-2026, D-TECH-120): every script, hand check, second computation and tool is TypeScript or node, never Python, not even in the scratchpad; the one exception is a font cut with fontTools in `scripts/make-face.py`. A hook refuses the rest. With no node route, write it under "For Rahul".
> - Start no sessions and no scheduled tasks; `send_later` into yourself is fine.
> - **Report:** end with your PRs and their state, what merged, what is left, and anything for Rahul.

For a film, add:

> First attach the studio: `add_repo` (owner rsplenum, repo video-studio, access push), clone it as the result says, beside this repo, then `register_repo_root`. Its CLAUDE.md and skills load from it; the film gate needs its main.

And pass in `extra_allowed_tools`: `mcp__claude-code-remote__add_repo`, `mcp__claude-code-remote__register_repo_root`, `mcp__Claude_Code_Remote__add_repo`, `mcp__Claude_Code_Remote__register_repo_root`, `mcp__github__create_pull_request`, `mcp__github__update_pull_request`, `mcp__github__merge_pull_request`, `mcp__github__pull_request_read`, `mcp__github__subscribe_pr_activity`, `mcp__github__get_job_logs`, `mcp__github__actions_list`.
