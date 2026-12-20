# Handoff — start here in a new session
State at 20-12-2026: Stage 0 done. Row 4 (TRUST): `/methodology/` lists all 61 rule files in `engine/data/`, read at build by `site/src/trust/rules.ts` (dates, review dates, status, the kinds of source each cites; never typed), and draws one loan calculated two ways by `engine/twice.ts` (EMI ₹13,215.07 both, largest gap under one paisa); `/for-cas/` reads the tests’ made-up statement K from a PDF made at build (`site/src/trust/read-sample.ts`, the CMA’s own reader), shows the client book, PDF, Excel and Word, the firm’s name on every report and the Pro plan from `price.json`. Both in the register, the footer and About. Tests `tests/trust.test.ts`.

## Next: Batch 1 (`docs/SEO-TODO.md`)
Stage 0 is done. Batch 1:
One row a session, each on its own branch, in this order. Every path is already in the register's `PLANNED`; building one moves it to live.
1. `/cma/excel/`: FormatShowcase. M, high, Opus.
2. `/cma/cc-limit/`: RuleWorkbench. M, high, Opus.
3. `/project-report/excel/`: FormatShowcase. M, high, Opus.
4. `/dscr/excel/` upgrade onto FormatShowcase, with the workbook. S, high, Opus.
5. `/samples/project-report/` and `/samples/cma-data/`, with the `/samples/` hub: FormatShowcase. M, high, Opus.
6. `/projections/balance-sheet-for-bank-loan/`: RuleWorkbench. M, high, Opus.
Then Batch 2 and Batch 3 (`docs/SEO-TODO.md`). The rest of the repo's rows wait in `docs/TODO.md`.

**Start prompt for Batch 1 Step 1** (Opus, effort high; M, about 120 steps):
> Build row B1-1 of docs/SEO-TODO.md: `/cma/excel/`, "CMA data format in Excel with formula", on the FormatShowcase archetype (D-BIZ-80). Read docs/HANDOFF.md, then `site/src/guide/format-showcase.ts`, `site/src/guide/FormatShowcase.astro`, the `/cma/excel/` entry in `site/src/seo/catalog.ts` and how the CMA tool makes its Excel copy (`site/src/cma/`, skill lender-documents). The preview tables are the six CMA forms of a fictional firm (Asha Traders), worked by the engine at build time, never typed; the download is a real `.xlsx` from the same case with its formulas; the button opens `/cma/` on the reader's own figures, says they stay in the browser and links the audited-PDF reader. Add a test that runs `formatProblems` on the page's showcase, move the entry from `PLANNED` to live, and pass `npm test`, `npm run build`, `npm run thin` and `npm run seo-guard`. Then `npm run ship`, a draft PR, and merge it when CI is green.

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
