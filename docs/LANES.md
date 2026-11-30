# Lanes: how the orchestrator starts and runs sessions

The orchestrator's own loop, its merge rule and how one orchestrator hands over to the next: `docs/ORCHESTRATOR.md`.

Rahul, 27-11-2026: "You are the orchestrator and they are your Minions... whatever they need, if it's justified for high quality work, you give them." "Run three sessions at a time so that you can better oversee them... later sessions build on the work of earlier sessions, no conflicts and no chicken and egg." Later, 27-11-2026: "Don't run more than 2 sessions at once."

## Standing orders: the orchestrator and its successors (D-TECH-125)

Rahul, 29-11-2026, in Orchestrator 13's session: "yes to all here as well and don't do that again and again, understand my spirit and intent, we renew orchestrator to save time and tokens, the old orchestrator (every permission, authority, responsibility and my consent to merge green PRs automaticlly should be inherited by new orchestrator) and all sessions should be granted proper permissions, suthority and proper effort level corresponding to the work they are doing high or extra. the old orchestrator should be closed after all its work is merged. all sessions whose work is successfully merge should be closed, only two sessions at a time. record this so i dont have to remind you again and again"

- **A new orchestrator inherits everything, with no fresh confirmation:** every permission, authority and responsibility of the one before, and Rahul's consent to merge green PRs by the merge rule below. The hand-over prompt quotes this section; the new orchestrator acts on it from its first turn and never asks Rahul to confirm it again. Orchestrators are renewed (before about 150k tokens) to save time and tokens, never to reset authority.
- **Every session it starts** gets the effort its work needs (high; Extra, that is xhigh, for rows heavy in maths or design), every tool it must call in `extra_allowed_tools`, and this section quoted in its first message.
- **Close what is done:** the old orchestrator is archived once all its work is merged; every lane is archived once its PR is merged and it has no open work.
- **Two sessions at a time:** lanes, not counting the orchestrator.
- **Tell Rahul only outcomes** (Rahul, 29-11-2026: "carry on, tell me only outcomes"): what merged, what is live, what is truly his (money, law, customers, the name). No progress narration, no asking leave for what these orders already cover.
- **Every session has what it needs to work** (Rahul, 29-11-2026: "new orchestrator should need packages then it should have it", D-TECH-126): a start hook in `.claude/settings.json` runs `npm ci` (about 12 s) whenever `node_modules` is missing, so `npm run ship` and its checks run from the first step. Anything else a session lacks, the orchestrator gives it in the hand-over or lane prompt.

## The rules

- **Weekly limit first (D-TECH-129, Rahul, 30-11-2026):** one lane at a time (this overrides "two" below), new lanes at high effort (xhigh only for money maths), one combined review per PR round, check-ins every 60 minutes.
- **No review loops (Rahul, 30-11-2026):** before reporting a PR, a lane reviews its own diff against `money-maths-checks`, `show-dont-tell` and `smooth-flow` and walks its own preview at 390 and 1440, light and dark. The orchestrator then runs two rounds at most and blocks only on MUSTs; SHOULDs and MINORs go to the next row (`docs/ORCHESTRATOR.md`, "No review loops"). Each report says "round N of 2".

- **Two at a time** (Rahul, 27-11-2026: "Don't run more than 2 sessions at once"). A new lane starts only when fewer than two are working (running, or idle with work left). Starting many at once hits the five-hour limit and halts them all.
- **Order by what builds on what.** A film starts after its page has merged; a review of a PR before the row that builds on it; the roll-up last.
- **Never two lanes on the same files** (MERGE1). Before a lane starts, list the code files its plan changes (engine, page, test, script) beside each running lane's; when they share one, the new lane waits for that one to merge. On 28 and 29-11-2026, 15 of 58 merges of main into a branch stopped on a conflict, and the 7 that touched code were pairs of lanes on the same files: TAX1b and PROJ1b on `engine/tax.ts`, PROJ1b and FLOW1 on the projections, TAX1 and PROJ1 on the report's tests. The notes' conflicts git now merges itself (`.gitattributes`).
- **Everything before the start:** the row's effort (docs/HANDOFF.md: Extra is xhigh, else high), every tool it must call in `extra_allowed_tools`, always with `mcp__claude-code-remote__send_message` and `mcp__Claude_Code_Remote__send_message` so it can report to the orchestrator (Rahul, 30-11-2026), (the session guard checks the effort, and add_repo for a film), the kit below in the prompt.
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
