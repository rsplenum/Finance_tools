# Working on this repo (for AI agents and developers)

Rahul is the owner: every "the owner" in this repo means Rahul (D-TECH-98). We are creators, not imitators (D-TECH-75). Tokens and attention go to building, and to checking that new work runs and breaks nothing (REFORM1, D-TECH-113). The numbers are the old ones, so "rule 17" in the code still points here.

## The lines that do not bend: money, law, privacy

12. Numbers come only from the deterministic engine (`engine/`, pure TypeScript, no DOM). Never let an AI compute amounts, ratios, eligibility or prices shown to users. AI may draft narrative text from the user's own inputs, marked as a draft, and read figures from the borrower's own documents (page and line), words or drawn plan (D-UX-417), cross-checked by the engine and confirmed by the borrower before it counts (D-UX-44).
12a. A sentence with figures is made by a function that is given the facts, and says every amount it compares. Each one stands finished in `docs/copy/deck.txt` (`npm run deck`), whose test stops a sentence that its own figures contradict. Read the deck’s diff before you ship. A note or warning gives the rule and why, the reader’s own figures, then what they can do (`docs/copy/indian-credit-language-reference.md`; `npm run hygiene`, D-UX-468).
13. Rules, benchmarks and rates live only in dated data files under `engine/data/`, each value with its source and date; lender-specific values are marked unverified until confirmed.
14. Never default a missing fact: show what is needed and keep the result provisional; a figure may show from the first fact, marked with what it leaves out (D-UX-358). Only exceptions: the stated assumptions in `engine/data/defaults.json` and `engine/data/architect.json`, each shown with its reason (D-UX-08, D-UX-18, D-UX-32).
15. Test money against worked figures from outside the model: Rahul's own fictional cases, or public worked examples with their source. Every quoted figure has an independent second computation. Never anything from Rahul's office or employer, not even anonymised (D-BIZ-02).
17. A page's default path asks only the inputs Rahul listed for it: a ceiling on questions, never on ambition (the DSCR: Rahul's seven, depreciation an optional eighth, D-UX-10). The rest is a stated assumption or sits under one closed "More options". Rahul counts them by eye; only Rahul raises the count (D-UX-12, D-TECH-141).
19. No bank-internal material, circulars or customer data in this repo. Sample data anonymised; secrets only in environment settings; no PAN or GSTIN in the repo or on the site (D-BIZ-07).
21. The estimate works "as an architect would", but never calls the tool, a page or a document an architect: the Architects Act 1972, s. 37 (D-UX-18).
24. TypeScript only, never Python, even in the scratchpad, save fontTools for fonts; a hook stops it (D-TECH-120).

## How we work: lessons, which inform and bend

Everything below, and everything in `docs/`, is what we have learned so far. It is there to make the next piece of work better, never to limit it. When a lesson or a past decision stands in the way of a better result, set it aside and say so in one line; Rahul can overrule.

0. Skills first (D-TECH-119): first on every task, load each matching skill, unasked, and always `plain-finance-copy` before writing or editing any word a website reader sees: a page, a heading, an Answer Box, a question, a calculator’s label (mandatory; Rahul, 29-12-2026, D-UX-463) (`.claude/skills/`); none fits and one would help: ask Rahul to fetch one. Only a film’s first draft starts with none: it is free, from `docs/rows/FILMS.md` alone (D-UX-469).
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
18. Every row: preflight first, the tests it names while coding, then one `npm run ship` at the end, which stops until the `slop-reader` agent has read every user-facing string the branch adds (`npm run slop -- --new`, skill no-slop, D-TECH-149); CI runs every test, the build and the smoke check (`npm run smoke`: each page opens with no error, fetches from no other host, makes its files, passes axe and runs past no screen's edge), draft PR; then the merge gate below; end by giving Rahul the next row's start prompt, with its model and effort; Rahul starts every session (`docs/LANES.md` steps 7 and 8; D-TECH-137, D-TECH-138). Checks guard money, law, privacy, accessibility (WCAG 2.2 AA by axe), nothing cut off at a screen's edge, no disclaimer on a tool, and that each page opens: never the look, the words (save the marks of AI slop: `npm run slop`, skill `no-slop`, D-TECH-144), the layout or the count of questions, which Rahul reviews by eye (D-TECH-141, D-TECH-142). What Rahul sees is done when they say it is better (D-UX-307). A line in `docs/DECISIONS.md` only when Rahul decides something, or for a choice on money, law or the product's shape.
   **The merge gate: mechanical PRs merge themselves, visual PRs wait for Rahul** (Rahul, 21-12-2026):
   - *Self-merge* (CI green, no conflict: mark ready, merge) only for a mechanical PR: docs, tests, sitemap or robots, data with no change on screen, a bug fix that moves no layout and changes no words a user reads.
   - *Stop at the draft PR and wait for Rahul's review* for any PR that adds or redesigns (a) an A1, A2 or A3 SEO page, (b) a PDF template or export layout (PDF, Excel, Word), or (c) checkout, pricing or the counts funnel. Its description carries 390 and 1440 px screenshots in light and dark (the paper's pages for (b)) and three lines: the custom visual, the unit economics of its worked case, and what Rahul should look at first. Rahul says "merge".
   - In doubt, or when a mechanical PR turns out to move a layout: treat it as visual. For visual PRs this gate overrides `docs/LANES.md` step 7 and D-TECH-137.
22. Build for Cloudflare Pages + Workers (D-TECH-02); every branch gets a preview deploy.
23. Rahul's note is a class: fix it wherever it applies; walk it at 390 and 1440 px with extreme cases first (`lessons/rahul.md`).
26. A table says a unit once, in its column's header, never in every row: `Flock size (birds)` over `1,000 / 2,000 / 5,000`, `Herd size (buffaloes)` over `2 / 5 / 10`, `Seats` over `20 / 40 / 60`; the same for years, sq ft, days and "a month", so a pinned phone column stays narrow (Rahul, 21-12-2026; `industryProblems` checks the industry tables).
25. Every screen that asks passes the wizard test (`docs/DESIGN.md`, D-UX-429): a conversation in steps, only what the answers call for, the case so far in view, progress said, every entry read back, changed, added to or deleted at any time. Rahul reviews it; no check yet.

## ArthaGanit SEO Page Standard (Mandatory for Every Guide & Industry Page)

Every SEO page must earn a second visit and outperform generic AI Mode calculators in Indian banking depth. Build every page using these rules:

1. **Three Workbench-First Archetypes (choose one per page):**
   - **Archetype 1 — Industry Workbench** (Dairy Farm master template): 2-col live workbench (scale presets + 3–5 sector-specific sliders ↔ live DSCR bars & 8 lender checks) + 1 domain mechanism visual + 1 clickable 5-row scale table + Scheme Fit + CTA carrying inputs into `/project-report/`.
   - **Archetype 2 — Compact Rule Workbench** (`RuleWorkbench`): 2-col live calculator pre-loaded with the worked case above the fold (left inputs ↔ right verdict + 1 proportional rule bar + CTA carrying inputs into the full tool) + 1 clickable slab/scenario table + worked formula.
   - **Archetype 3 — Format Showcase / Directory** (`FormatShowcase`): Live search/filter bar (directories) or crisp static HTML preview of real bank tables + downloadable `.xlsx`/watermarked `.pdf` specimen + CTA to browser generator.

2. **Plain Finance Copy (mandatory skill `.claude/skills/plain-finance-copy/SKILL.md`):**
   - Open every page with an Answer Box, no paragraph of it over 75 words (two short paragraphs, or a lead and 2–3 bullets; no limit on the box, D-UX-466), that answers the question first, then gives the cause or the official limit, then the decision, with no step skipped: each number, limit and term has its reason beside it (Rule A). It stands alone if Google quotes it: no "below" or "above", no figure from the page’s example. Use the standard terms (variable cost, principal, existing EMI, loan-to-value). Never use the phrase "first principles" in user-facing copy.
   - Beat generic calculators by surfacing real Indian underwriting edge cases (moratorium / part-year distortion, CC vs. term-loan interest, 5% NWC shortfall, PMEGP ₹3L/₹4.5L per-worker cap, non-linear herd/capacity steps).

3. **One Signature Visual Mechanism + One Clickable Table:**
   - Every Archetype 1 & 2 page includes **one custom visual** that proves the core credit rule in 3 seconds (e.g., 24-month lactation stagger vs. all-at-once red EMI-shortfall months; revenue tank showing break-even wall; cash-cycle bridge; moratorium vs. post-moratorium obligation bars).
   - Include **one tight 4–5 row static pre-JS HTML table** (scale/slab/comparison) with a sticky opaque left column on mobile; tapping any row snaps the top workbench to that scenario.

4. **Shareable Workflow State & Tool Carry-In:**
   - Sync active inputs to URL query params via `history.replaceState` with a `Copy link` action (keeping `<link rel="canonical">` pinned to the clean base URL).
   - Primary CTA must carry the user's current figures via URL params into the full generator (`/project-report/`, `/dscr/`, `/cma/`, `/projections/`).

5. **Strict YMYL, Sourcing, Privacy & Layout Hygiene:**
   - **Sourcing:** Statutory rules (RBI, PMEGP O.M. 07-12-2023, CGTMSE, PMFME, Income-tax Act 2025 TY 2026-27) require dated primary sources in `engine/data/`. Industry capex/commodity prices use ONE editable 2026 illustrative baseline clearly marked for local quotation replacement (no legacy 2016 toggles).
   - **Math & Jurisdiction:** Every number is computed by `engine/` (keep core math jurisdiction-agnostic; isolate India rules in `engine/data/`) and independently verified in tests. Prose figures must bind to engine outputs so prose and tables never drift.
   - **Credentials & Entities:** Show only `Reviewed by Rahul Sharma` linked to `/about/` on guide pages (NIBM Pune credential & `Person` JSON-LD live ONLY on `/about/`; zero bank/employer references anywhere). Never a real firm’s name or address, and never an invented business or person name on a page, a calculator or a table: name the type ("a dairy farm", "a salaried borrower"). Invented names stay only in the issued sample documents and `/project-report/specimen/`.
   - **HTML & Layout:** All H2s, answer capsules, scheme boxes, and reference tables render in pre-JS static HTML (`dist/`). No lopsided sidebars, no stretched fraction bars (`width: fit-content`), no clipped table columns, zero horizontal overflow at `360px`/`390px`/`1440px`. Register every live URL in its module hub, `sitemap.xml`, and `/site-map/`.

6. **One plan, one list, one scoreboard:** the strategy is `docs/SEO-PLAN.md`; which pages and what each holds is the topic shortlist (`docs/seo/arthaganit-seo-topic-shortlist-2026-12.md`); the order and each row's state (`[ ]`/`[x]`, archetype `A1`/`A2`/`A3`, URL) is `docs/SEO-TODO.md` alone (D-BIZ-81, D-BIZ-83). No other plan file.

7. **Walk the topic's own chain, never a template** (Rahul, 20-12-2026, D-UX-453):
   - **Never skip a link.** Each topic has its own chain: three links for the ISCR, five for the DSCR, three competing ceilings for home-loan eligibility, the cash cycle for working capital. Walk every link in order and never assume the reader knows the formula in between. No fixed number of steps, no word cap per step, no structure borrowed from another guide.
   - **The standard term where it belongs.** Each step says what happens to the cash, stock, assets or repayments and uses the term a banker would, glossed once beside it where it needs one. Never a riddle to avoid a normal term ("the costs that rise with sales" for variable costs) (D-UX-463).
   - **One job per page.** Fix duplicate content by giving each page its own job, never by renaming the business. Before writing, name what this page owns and which sibling owns the rest, then link to that sibling in one line instead of retelling it. Example: the CMA guide owns the limit (turnover and second methods); the working-capital guide owns the cash cycle and drawing power.
   - **Universal subjects.** Explanations say "a business", "the owner", "a borrower", "a family", or the industry itself ("a dairy farm") on an industry page. A worked figure belongs to a type too ("Example: a cloth shop"); an invented name lives only in an issued sample document.

## Compact Instructions
When compacting, keep: Rahul's latest request in their words; the branch, the PR's number and state, and what is committed, pushed or only on disk; decisions, figures and errors met this session that are not yet in `docs/`; the next step. Leave out what a new session reads anyway: CLAUDE.md, the skills and `docs/` (name the file), file contents and tool output (name the path), and finished work (give the commit).
