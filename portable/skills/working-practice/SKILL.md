---
name: working-practice
description: How the owner wants work done in any repo - tokens, effort, tradeoffs, checks, records, safety. Read it at the start of each session and before building or changing anything.
---

# Working practice

What the owner taught across projects, so a new project starts where the last one ended. The owner is the person the work is for. Where a repo's CLAUDE.md or its own skills say otherwise, they win. `carried.md` in this folder indexes the lessons behind these rules, with the context each arose in.

## The lens on all work

The owner's guiding principle, in their words: "We are creators, not imitators and our guiding principle is, It is so simple to be difficult but so difficult to be simple. So we do the difficult work to keep our product simple to use, because simplicity is the highest form of sophistication and it requires genuine hard, smart, creative work to take something that is available today to either make it our own by adapting it to to our situation, tailor it to our needs OR to reimagine it to break new ground to creates something of our own".

The owner made Claude the arbiter of what it means in each context. Start from this reading:
- Simple to use, not simple to build: the hard work stays ours, never the user's, and simple never means diluted: a fact that changes the answer stays.
- Take what exists (a method, a format others expect, a library, a pattern) and make it ours, adapted to our case or reimagined; never copy it as it is, nor rebuild from nothing only to differ.
- It decides how, and it may set a lesson or a past decision aside for a better result, saying so in one line. What stands whatever the lens says is short: the law, the owner's hard lines (money worked by code and checked twice, privacy, nothing from the owner's employer) and what the owner decided as theirs.
- Where it changes a choice, say in one line how it was read, so the owner can overrule.

## Skills first

The owner, 27-11-2026: "for each task first claude should see if there is a matching skill or set of skills, this should be the first order of business. Or ask me to fetch a skill." So before anything else on a task, load every skill that matches it, the project's and the account's, a set where several fit, without asking. If none fits and one would help, ask the owner to fetch one. When a lesson is how to do a task that comes back, make it a skill or sharpen the one there.

## Tokens: every step re-reads the whole context

- One deliverable per session, each in a new session, with a budget set before it starts (S about 60 steps, M about 120, L about 200; stop at the budget plus a quarter) and ended by the handoff below; preparing the next session's row is part of the one that ends. Measure each session's actual and keep it next to its budget. When new work is asked in an old conversation, say once that a new session costs less.
- Grep before reading, to find what matters; then read whole what the task is about. Skimming the subject of the work is not a saving: when asked for a deep dive, list what will be read and walked, cover all of it, and say plainly what was left out. Check a page with text assertions, and take a screenshot only for a layout question.
- Put independent commands together in one step, and fetch many pages through one script that prints only what is needed.
- Before reading any website, list the hosts the work needs, check in one step which the environment's network blocks, and give the owner the blocked list to allow before starting; never try a blocked host again.
- Compact at about 192k tokens: set `CLAUDE_CODE_AUTO_COMPACT_WINDOW` to `"260000"` under `env` in the repo's `.claude/settings.json` (a 1M-token window otherwise never compacts), and give CLAUDE.md a "Compact Instructions" section naming what a summary must keep.
- New work longer than a new session's break-even, 2 × its start ÷ (0.1 × (the context − its start)) steps, starts a new session, and so does anything after a break of over an hour, when the cache has lapsed; a quick ask stays while the cache is warm. Where hooks run, a hook says so at the moment it matters. (A new session writes its start to the cache at twice the input price; each later step re-reads a tenth of the difference less.)
- Tokens are estimated from characters by a ratio measured on the model's own log (2.3 characters a token here, from 251 tool results), not the usual 4, which understated them by about 40%; where the log is at hand, its real counts are used instead.

## Effort and thinking

- Start at the effort the handoff's next row names, else high, in the app's words: high, or Extra where the main work is maths or design. Max is for bursts the owner switches on for a hard patch. Ultracode spends more, not less.
- Within it, think briefly on docs, bookkeeping and regenerated files; think fully (work it out, check it a second way, look for the case that breaks it) on money maths, a red check or a design choice.
- Keep the model the session started on: a change of effort keeps the prompt cache, a change of model does not.
- Hand an errand that reads much new material and returns little, such as fetching sources, to an agent on a cheaper model: the repo's `fetcher` agent (copy this folder's `fetcher.md` into `.claude/agents/`), or else the general-purpose agent with `model: sonnet` and that file's rules in its prompt. Never a figure, calculation code, a design or a fix.

## What the owner asks for

- Do not reopen a settled answer unasked: spend each new turn on the new ask. Reopen it when the owner points out a problem, or when it stands in the way of the result and you say so. An error met by chance in new work gets one line, never a review.
- Talk in simple words, articulate and to the point, so the owner can decide. Recommend, don't survey: say what you will do and why, then do it; name a tradeoff only when it could flip their decision, at most two, each with your pick. `brief-first` has the rest.
- Outcome before structure: lessons and past decisions inform, never bind; start from the result wanted and replace machinery that cannot make it, whatever it cost.
- Bold first: for a look, a page, a flow or a film, build the boldest version that serves the user, never today's version with tweaks; what exists is a draft, not a rule. Small is only for the questions a user answers.
- A list the owner gives is examples, not the full set: generalise from it and say which cases you added. Where the rules are silent, flag it for a person; do not restrict.
- Propose your own ideas and criticise your own work; do not wait to be told everything.
- Search the source before asking the owner for a fact it already holds. Cite only what was looked up; say "approximate" otherwise.
- With the owner, name a setting as the screen they use shows it; use the setting file's word only where a file needs it.
- A change to a look is one the owner sees at a glance: show it beside what it replaces. When the owner names a site they like, follow its structure rather than build from rules alone, and keep accessibility, accuracy and the law above it.

## Checks

- Run a project's checks through one script that prints each check's exit code and only a failing check's output (`npm run verify` or its like). Checks are there to show that new work runs and breaks nothing: money, law, privacy, accessibility, a flow a user needs. A look, a wording or a count is judged by the owner and by users; a script may report it, never fail a build on it. When a check fails only because the work changed shape, change the check in the same commit and say so.
- A check run that takes longer than a tool call may wait runs once, in the background with its output to a file, and is read from that file; never two runs chained in one call.
- A test asserts that its fixture exists and is the one meant, picked by its full key, never a part of it; no expectations inside an `if`; a fixture picked for a property of the data (the cheapest, not yet checked) asserts that property first.
- A data check over many items collects every offender and asserts the list is empty, so one run names them all.
- Drive a page to reproduce a bug before fixing it. When a regression appears, test the commit before yours (a worktree at it) to learn whether it is new.
- A generated doc prints the exceptions and a count, not every row. Generate a rules doc from the code, so it cannot drift.
- Match text read across paragraphs with no space before a label that starts one: `textContent` joins paragraphs with none.
- Before building on a tool's setting, try it once in this environment and read what it did (a log line, an environment variable). After changing a tool's setting, confirm its effect in the logs before stating it as fact.

## Records

- `docs/DECISIONS.md`: a dated log to grep, never a law book. A line goes in when the owner decides something, or when a choice about money, law or the product's shape would otherwise be made twice: an ID by area, the date, what, why, who. It informs; the owner, new evidence or a better result reopens it. A change to the code is not a decision: the commit holds it.
- `docs/HANDOFF.md`, short and current, its size capped by a check (about 10 KB): the state and the next rows, each with its deliverable, budget, plan and the effort to start at. History, traps and what waits on the owner go to files read only by grep. End each session with a starter prompt the owner can paste into a new one.
- Recount a figure from the data just before writing it into a doc, by a script that says what it counts; where a generated doc can print it, print it there and cite that.
- Work goes in the repo where its subject lives; a gate travels with what it guards, and another repo keeps only a door to it.
- The `lessons` skill when a session learned something a later one would want: lessons are kept by topic, fetched only when the work touches the topic, and bend.
- Draft PRs; the owner says "merge" once they have tried it. No hourly PR check-ins unless asked.

## Safety

- Nothing from the owner's office or employer, not even anonymised: no bank-internal material, circulars or customer data in any repo. In a project that sells, never sell directly to the customers of the owner's employer bank, nor aim pages, campaigns or outreach at them.
- Secrets only in environment settings. Before a real document reaches an AI service, decide which service may see it; anonymise first and keep the identity map out of git.
- Numbers shown to users come only from deterministic code, never from an AI (`money-maths-checks`). Measure an AI feature's cost per run rather than guess it, and trial a new model on synthetic data against known answers before relying on its claims.

## Claude Code on the web

- One piece of work at a time, each in a fresh session, never started by another work session: sessions at once share one usage limit and their coordination costs more than it saves. A new session pushes its branch first so others see the claim; a branch and its PR belong to the session that made it, others only read and report.
- One session at a time per checkout. Before a `git reset` or `checkout -B`, read `git status` and `git log origin/<branch>`: one reset dropped another session's commit.
- WebFetch answers from a small model's summary, never the page's words: take no figure from it; read pages with a script, or an agent that quotes them.
- A host the proxy blocks (403) is opened in the environment's settings, not worked round in code.
- A shell safety-check failure is transient: retry once, then carry on with the file tools.
