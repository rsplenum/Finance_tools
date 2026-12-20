# Handoff — start here in a new session
State at 20-12-2026: Stage 0 done; Batch 1 Steps 1 and 2 (B1-1, B1-2) done. `/cma/excel/` is the first format page (Archetype 3, `site/src/guide/FormatShowcase.astro`, `site/src/guide/cma-excel.ts`). `/cma/cc-limit/` is a RuleWorkbench page (`site/src/guide/cc-limit.ts`, island `CcLimitBench.tsx`): case K's 2027-28 by the turnover method (₹1,04,00,000, ₹2,20,000 short of the 5% margin) and the second method (`engine/cma.ts` `secondLimit`, ₹73,60,000, ₹21,40,000 short of the 25% margin, both through `ccLimit` in `engine/guide-schemes.ts`, each worked two ways); `/cma/` now opens `?example=k` and takes `?sales=` (`site/src/cma/carry.ts`). Tests `tests/cma-excel.test.ts`, `tests/cc-limit.test.ts`. Row 6a done: `/cma/working-capital/` is a RuleWorkbench on the cash cycle (`site/src/guide/wc-cycle.ts`, island `CycleBench.tsx`; engine `engine/cash-cycle.ts` `cashCycle`, `cycleGrowth`, `daysOf`, `drawingPower`; rules `engine/data/working-capital.json`, drawing-power margins unverified, a question in `docs/OWNER.md`); the distributor locks ₹45,36,986 over 75 days, ₹9,07,397 more at 20% growth; its button carries the sales and three days into `/projections/` (`site/src/projections/carry.ts`). Tests `tests/cash-cycle.test.ts`.

## Next: Batch 1 (`docs/SEO-TODO.md`)
Stage 0 is done. Batch 1:
One row a session, each on its own branch, in this order. Every path is already in the register's `PLANNED`; building one moves it to live.
1. [x] `/cma/excel/`: FormatShowcase (20-12-2026).
2. [x] `/cma/cc-limit/`: RuleWorkbench (20-12-2026).
3. `/project-report/excel/`: FormatShowcase. M, high, Opus.
4. `/dscr/excel/` upgrade onto FormatShowcase, with the workbook. S, high, Opus.
5. `/samples/project-report/` and `/samples/cma-data/`, with the `/samples/` hub: FormatShowcase. M, high, Opus.
6. `/projections/balance-sheet-for-bank-loan/`: RuleWorkbench. M, high, Opus.
Then Batch 2 and Batch 3 (`docs/SEO-TODO.md`). The rest of the repo's rows wait in `docs/TODO.md`.

**Start prompt for Batch 1 Step 3** (Opus, effort high; M, about 120 steps):
> Build row B1-3 of docs/SEO-TODO.md: `/project-report/excel/`, "Project report for bank loan in Excel", on the FormatShowcase archetype (D-BIZ-80). Read docs/HANDOFF.md, then `site/src/guide/FormatShowcase.astro` and `site/src/guide/cma-excel.ts` (how `/cma/excel/` shows a tool's sheets and its workbook), the `/project-report/excel/` entry in `site/src/seo/catalog.ts` and its row in the shortlist, and how the project report makes its Excel copy (`site/src/doc/xlsx.ts` and the report's download; skill lender-documents). Show one fictional case's cost and means of finance, profit and loss, and DSCR as static tables worked by the engine at build, with the formula behind each total, and the report tool's own `.xlsx` of that case to download (numbers only, D-DOC-21); the button opens `/project-report/` on the case. Check each quoted figure a second way in a test. Move the entry from `PLANNED` to live and pass `npm test`, `npm run build`, `npm run thin` and `npm run seo-guard`. Then `npm run ship`, a draft PR, and merge it when CI is green.

## Where things are
- Live site: https://arthaganit.com (www too; also https://finance-tools-9if.pages.dev, Pages project `finance-tools`, built from `main`); each branch previews at `https://<branch>.finance-tools-9if.pages.dev`, linked on its pull request. Worker `finance-tools-api`: https://api.arthaganit.com (also https://finance-tools-api.rsplenum.workers.dev) (`/health`, `POST /api/e` for the site's batches, origins in `READ_ORIGINS`); its `POST /read` (U1) and `POST /draft` (REP2) answers "not switched on" until the `ANTHROPIC_API_KEY` secret is set. Repo: rsplenum/Finance_tools.
- Progress tracker (D-TECH-30): https://claude.ai/artifact/AneLbpPmUys3AiqwdirfnZ, private to the owner. Rows in its store (`rows`, `waiting`), by ArtifactData.
- Read order: `CLAUDE.md` → this file → what the row touches: its topic file from `docs/lessons/README.md`, a grep of `docs/GOTCHAS.md` for the files and tools, a grep of `docs/DECISIONS.md` by id or word; `docs/PROJECT.md` only for the why. What waits on the owner: `docs/OWNER.md`. The rules in plain words: `docs/RULES.md`; the estimate's library: `docs/LIBRARY.md` (both generated). Cloudflare settings: `docs/CLOUDFLARE.md`.

## The other rows: `docs/TODO.md`
Every row outside SEO and every question that waits on Rahul are in `docs/TODO.md`, in order (Rahul, 05-12-2026). Start a session with "Build row `<ID>` of docs/TODO.md." The row's size, effort and model are on its line (D-TECH-135): S about 60 steps, M about 120, L about 200; at the size plus a quarter, stop, ship what works and write the rest as a row there.

## End of every session
1. `docs/TODO.md`: tick off the row, add any new row or question for Rahul; this file's state line. A trap into `docs/GOTCHAS.md`, a lesson into its skill (the `lessons` skill), Rahul's own decision into `docs/DECISIONS.md`.
2. One `npm run ship -- "<message>"`: the typecheck and every test, commit, push. CI adds the build and the smoke check (D-TECH-141). Then the draft PR; when CI is green with no conflict, mark it ready and merge it (D-TECH-137).
3. Tell Rahul in a few plain lines what is live, then give the next row's start prompt with its model and effort (`docs/LANES.md` step 8, D-TECH-138). Rahul starts it; never start a session yourself.
