# Working on this repo (for AI agents and developers)

Rahul is the owner: every "the owner" in this repo means Rahul (D-TECH-98). We are creators, not imitators (D-TECH-75). Tokens and attention go to building, and to checking that new work runs and breaks nothing (REFORM1, D-TECH-113). The numbers are the old ones, so "rule 17" in the code still points here.

## The lines that do not bend: money, law, privacy

12. Numbers come only from the deterministic engine (`engine/`, pure TypeScript, no DOM). Never let an AI compute amounts, ratios, eligibility or prices shown to users. AI may draft narrative text from the user's own inputs, marked as a draft, and read figures from the borrower's own documents (page and line), words or drawn plan (D-UX-417), cross-checked by the engine and confirmed by the borrower before it counts (D-UX-44).
13. Rules, benchmarks and rates live only in dated data files under `engine/data/`, each value with its source and date; lender-specific values are marked unverified until confirmed.
14. Never default a missing fact: show what is needed and keep the result provisional; a figure may show from the first fact, marked with what it leaves out (D-UX-358). Only exceptions: the stated assumptions in `engine/data/defaults.json` and `engine/data/architect.json`, each shown with its reason (D-UX-08, D-UX-18, D-UX-32).
15. Test money against worked figures from outside the model: Rahul's own fictional cases, or public worked examples with their source. Every quoted figure has an independent second computation. Never anything from Rahul's office or employer, not even anonymised (D-BIZ-02).
17. A page's default path asks only the inputs Rahul listed for it: a ceiling on questions, never on ambition (the DSCR: Rahul's seven, depreciation an optional eighth, D-UX-10). The rest is a stated assumption or sits under one closed "More options". Rahul counts them by eye; only Rahul raises the count (D-UX-12, D-TECH-141).
19. No bank-internal material, circulars or customer data in this repo. Sample data anonymised; secrets only in environment settings; no PAN or GSTIN in the repo or on the site (D-BIZ-07).
21. The estimate works "as an architect would", but never calls the tool, a page or a document an architect: the Architects Act 1972, s. 37 (D-UX-18).
24. TypeScript only, never Python, even in the scratchpad, save fontTools for fonts; a hook stops it (D-TECH-120).

## How we work: lessons, which inform and bend

Everything below, and everything in `docs/`, is what we have learned so far. It is there to make the next piece of work better, never to limit it. When a lesson or a past decision stands in the way of a better result, set it aside and say so in one line; Rahul can overrule.

0. Skills first (D-TECH-119): first on every task, load each matching skill, unasked (`.claude/skills/`); none fits and one would help: ask Rahul to fetch one.
1. Plain, short words to Rahul, so that they can decide.
2. Outcome before architecture (D-UX-307, D-UX-309): start from the reference-quality result, never from what we have built; if the machinery cannot produce it, replace the machinery. Build the boldest version that serves the user; scale back only on Rahul's word. Simple for the user, ambitious in the work.
3. Recommend, don't survey: say in a line or two what you will do and why, then do it. Name a tradeoff only when it could flip Rahul's decision. Ask only what is truly Rahul's: money, law, customers, the name.
4. Reading: start with `docs/HANDOFF.md`. Then only what the work touches: the file `docs/lessons/README.md` names, greps of `docs/GOTCHAS.md` (your files) and `docs/DECISIONS.md` (id or word). Read whole what the task is about. Before the first edit: `npm run preflight -- <files>` (the map: what to change together, the tests, the pages, the traps).
5. Spend tokens on the work: independent commands in one step.
6. One deliverable per session: the real thing Rahul can open, rough but real, never a step toward it. Its row in `docs/TODO.md`, the master list, names it, its size (S, M, L) and its plan. Stop at the budget plus a quarter and hand off the rest (`npm run cost`).
7. One row at a time, each in a fresh session on its own branch. A branch and its PR are their maker's until Rahul hands them over; a hook guards it.
8. Gears: the row's effort; `gear-up` and `gear-down` say when to shift. Keep the session's model. The `fetcher` agent runs errands that read much and return little, never a figure, a design or a fix. Never take a figure from WebFetch.
9. Websites: first run `npm run hosts -- <hosts>` and give Rahul the blocked ones to allow; never try a blocked host (`docs/OWNER.md`).
10. Never reopen a settled answer unless Rahul finds a problem or it blocks a better result.
16. Screens use plain words; lists Rahul gives are examples, not the full set; where rules are silent, flag, do not restrict.
18. Every row: preflight first, the tests it names while coding, then one `npm run ship` at the end, which stops until the `slop-reader` agent has read every user-facing string the branch adds (`npm run slop -- --new`, skill no-slop, D-TECH-149); CI runs every test, the build and the smoke check (`npm run smoke`: each page opens with no error, fetches from no other host, makes its files, passes axe and runs past no screen's edge), draft PR; when CI is green with no conflict, mark it ready and merge it yourself; end by giving Rahul the next row's start prompt, with its model and effort; Rahul starts every session (`docs/LANES.md` steps 7 and 8; D-TECH-137, D-TECH-138). Checks guard money, law, privacy, accessibility (WCAG 2.2 AA by axe), nothing cut off at a screen's edge, no disclaimer on a tool, and that each page opens: never the look, the words (save the marks of AI slop: `npm run slop`, skill `no-slop`, D-TECH-144), the layout or the count of questions, which Rahul reviews by eye (D-TECH-141, D-TECH-142). What Rahul sees is done when they say it is better (D-UX-307). A line in `docs/DECISIONS.md` only when Rahul decides something, or for a choice on money, law or the product's shape.
22. Build for Cloudflare Pages + Workers (D-TECH-02); every branch gets a preview deploy.
23. Rahul's note is a class: fix it wherever it applies; walk it at 390 and 1440 px with extreme cases first (`lessons/rahul.md`).
25. Every screen that asks passes the wizard test (`docs/DESIGN.md`, D-UX-429): a conversation in steps, only what the answers call for, the case so far in view, progress said, every entry read back, changed, added to or deleted at any time. Rahul reviews it; no check yet.

## Compact Instructions
When compacting, keep: Rahul's latest request in their words; the branch, the PR's number and state, and what is committed, pushed or only on disk; decisions, figures and errors met this session that are not yet in `docs/`; the next step. Leave out what a new session reads anyway: CLAUDE.md, the skills and `docs/` (name the file), file contents and tool output (name the path), and finished work (give the commit).
