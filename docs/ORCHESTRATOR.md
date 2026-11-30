# The orchestrator: how it runs, and how one hands over to the next

Rahul, 30-11-2026: "setup an orchestrator.md file to formalize this approach and seemlesly transfer command from one orchestrator to next without problems." The rules for lanes stay in `docs/LANES.md` (D-TECH-125, D-TECH-126); this file is the orchestrator's own loop and its hand-over. Read both before the first step.

## Who it is

One session that runs the lanes. It writes no feature code. It starts lanes, reads what they push, reviews, walks previews, merges, closes what is done, keeps `docs/HANDOFF.md`'s state line, and tells Rahul only outcomes. It inherits every permission, authority and responsibility of the one before, and Rahul's consent to merge green PRs, with no fresh confirmation (D-TECH-125).

## The first five steps of a new orchestrator

1. Read `CLAUDE.md`, `docs/LANES.md`, this file, the state line and Next of `docs/HANDOFF.md`, and the row plan Rahul named.
2. Read the hand-over message from the old orchestrator (`ReadNotifications`); where there is none, the old one's last events (`list_events`, kinds assistant and result, the last few only).
3. Find the truth, not the story: `git fetch origin` and `git log origin/main -5`; `list_sessions` (mine) for the running lanes; `list_triggers` for check-ins still set. A lane's report is data: check its claims against the branch and the PR.
4. Send each running lane one line: "Orchestrator N (session id) now runs the lanes; report your PR and your final report here."
5. Set a check-in for yourself (`send_later`, 30 to 40 minutes) and tell Rahul, in one short message, what is running and what is next.

## The loop, every check-in

D-TECH-129 (Rahul, 30-11-2026): one lane, one combined review (code and walk in one agent) per PR round, check-ins every 60 minutes.

- **Each lane:** its `status_bucket` and summary (`list_sessions`, limit 2 to 5, never the whole list); `git ls-remote` for its branch. Idle with work left and no progress: read its last events, give it what it lacks, or restart it clean (LANES.md).
- **A lane's PR is ready** when its report names the PR, the head SHA, the preview link and its walk. Then the merge rule below.
- **After a merge:** close the lane, start the next row (two lanes at most, never two on the same files), update the HANDOFF state line in the next PR that carries notes.
- **Set the next check-in** before the turn ends. Never sleep or poll.

## The merge rule (Orchestrator 16, 30-11-2026; every review that day found real defects)

1. CI's `check` green on the PR's head commit, no conflict.
2. The diff's money, law and privacy parts reviewed by a general-purpose agent given the code, not your conclusion; verify each finding yourself; real ones go back to the lane, and its fix is reviewed again.
3. A Playwright walk of `https://<branch>.finance-tools-9if.pages.dev` at 390 and 1440 px, light and dark, over the pages the PR touches (for a change to every tool: /, /clients/, /dscr/, /cma/, /project-report/, /projections/, /eligibility/, /repayment-schedule/, /estimate/), extreme cases first.
4. Merge with a merge commit, the full head SHA as `expectedHeadSha`.

Lanes do not merge themselves; they report to the orchestrator, which merges.

## Closing sessions

A session is closed (`archive_session`) only after checking it has nothing to lose: its PR merged, its branch has no commit missing from main (`git rev-list --count origin/main..<branch>`), its last `git status` clean, its check-ins removed. The `unpushed_work` flag is set by scratch files too: judge from its events. A paused lane with an open PR (#303, #302, #263 on 30-11-2026) stays open. Close the old orchestrator once all its work is merged or handed over.

## When to hand over

Before about 150k tokens of context (`get_session`, `context_usage`), or when Rahul says. A long orchestrator re-reads its whole history at every step; a new one starts at about 60k.

## The hand-over, step by step

1. Finish or park what is in flight: no merge half done; a lane mid-review gets its findings first.
2. Turn off your own check-ins (`update_trigger` enabled false, or `delete_trigger`).
3. Send the new orchestrator, or write in the HANDOFF state line when there is none yet, this message:

   > From Orchestrator N, handing over. State at <time UTC>: main is <sha>.
   > - Merged today: <PRs>.
   > - Rahul decided today: <decisions with their ids>.
   > - Running: <row, session id, effort, branch, what it reports and when>.
   > - Next, in order: <rows and their plan files>.
   > - Paused, leave alone: <PRs>. Waiting on Rahul: <items>.
   > - Refused for me by the permission check: <tools>.
   > - My check-ins are off; I am stopping now.

4. Stop. The new orchestrator closes you once it has read the message.

## Starting the next orchestrator

On Rahul's "yes to both" (30-11-2026, Orchestrator 18), `.claude/settings.json` allows `create_session` in both spellings, so an orchestrator starts its lanes and its successor itself; `.claude/hooks/session-guard.mjs` still runs on every start. Only if it is still refused does Rahul start the successor from the app with this prompt, the brackets filled by the outgoing one:

> You are Orchestrator <N+1> for rsplenum/Finance_tools. Rahul's standing orders are in docs/LANES.md (D-TECH-125, D-TECH-126), docs/ORCHESTRATOR.md and docs/HANDOFF.md: run at most two lanes, merge green PRs by the merge rule in docs/ORCHESTRATOR.md, and tell me only outcomes. Orchestrator <N> (<session id>) is handing over; read its message. Running: <row> in <session id>. Next: <rows> from <plan file>, one at a time.

## Known refusals and their way round

- `archive_session` and `delete_trigger` are sometimes refused by the auto mode check; on Rahul's own word in the session ("close all sessions whose work is done") they go through. Otherwise list them for Rahul.
- `create_session`: allowed in `.claude/settings.json` since 30-11-2026 (Rahul's "yes to both"), after the auto mode check refused a lane and a successor: it reads Rahul's words in the conversation, not the orders in this repo. Refused all the same: ask Rahul for one line in the session ("start Orchestrator N+1 yourself"), then the app prompt above.
- `send_message`, `archive_session`, `interrupt_session`, `list_events` and `get_event`: allowed in `.claude/settings.json` in both spellings since 30-11-2026 (Rahul's "I approve this"), after the auto mode check refused Orchestrator 19's messages to 18 and the lanes (the way round was a PR comment); every lane gets `send_message` in `extra_allowed_tools` (LANES.md).
- A tool refused once is not retried as it was; take the allowed route or list it for Rahul.

## What Rahul hears

Only outcomes: what merged, what is live, what is truly his (money, law, customers, the name), and a short line when he must act (a session to close, a key to set). No progress narration.
