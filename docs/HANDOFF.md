# Handoff — start here in a new session
State at 20-12-2026: Stage 0 row 1 done (SEO5 + SEO11 + ANALYTICS1, D-TECH-152): the private page `/counts/` shows page views a day, those from a search, where searches land and each paid paper's four steps, from the D1 events, behind the Worker secret `STATS_KEY` (Rahul sets it once: `docs/OWNER.md`). Before it, **SEO-READY done (D-BIZ-80 to 82, D-DATA-34, D-UX-452, D-TECH-150): the repo is ready for the topic shortlist. One page register, `site/src/seo/catalog.ts`, lists every page, live and planned, with its batch, keyword and archetype, and drives the hubs' guide lists, `/site-map/`, `sitemap.xml`, `llms.txt` and `noindex`; the build stops on a page missing from it. The three archetypes are contracts with shells: IndustryWorkbench (`engine/data/industries/types.ts`, `engine/industries.ts`, `guide/IndustryWorkbench.astro`; the dairy page runs on it), RuleWorkbench (`RuleBench`, `ruleBenchProblems`), FormatShowcase (`guide/format-showcase.ts`, `guide/FormatShowcase.astro`, not yet on a page). New CI guards: `npm run seo-guard` (credential on /about/ alone, no real firm, street or bank, self-canonical, static h1 and h2, static table rows, a link from its hub, sitemap equal to the register) and the masked twin check in `npm run thin`. Score: `docs/seo/score-2026-12-20.md`.**

## Next: Stage 0 row 2, WB2, then Batch 1 (`docs/SEO-TODO.md`)
Stage 0 runs first (D-BIZ-83): row 2 WB2, row 3 DSCR-WB, row 4 TRUST. Then Batch 1:
One row a session, each on its own branch, in this order. Every path is already in the register's `PLANNED`; building one moves it to live.
1. `/cma/excel/`: FormatShowcase. M, high, Opus.
2. `/cma/cc-limit/`: RuleWorkbench. M, high, Opus.
3. `/project-report/excel/`: FormatShowcase. M, high, Opus.
4. `/dscr/excel/` upgrade onto FormatShowcase, with the workbook. S, high, Opus.
5. `/samples/project-report/` and `/samples/cma-data/`, with the `/samples/` hub: FormatShowcase. M, high, Opus.
6. `/projections/balance-sheet-for-bank-loan/`: RuleWorkbench. M, high, Opus.
7. `/for-cas/` and `/methodology/`: landing pages. M, high, Opus.
Then Batch 2 and Batch 3 (`docs/SEO-TODO.md`). The rest of the repo's rows wait in `docs/TODO.md`.

**Start prompt for Stage 0 row 2** (Opus, effort high; M, about 120 steps):
> Build Stage 0 row 2 of docs/SEO-TODO.md: WB2, the rule workbench (A2, `RuleWorkbench.astro` with a `RuleBench`) on `/project-report/mudra/`, `/project-report/pmegp/`, `/project-report/pmfme/`, `/project-report/odop/` and `/project-report/msme-loan/`, and a shared query reader so `/project-report/` opens on the guide's figures from its CTA. Read docs/HANDOFF.md, the row in full, CLAUDE.md's "ArthaGanit SEO Page Standard", `site/src/guide/` and those five pages. Every figure from the engine, rules from dated files in `engine/data/`. Pass `npm test`, `npm run build`, `npm run thin` and `npm run seo-guard`, then `npm run ship`, a draft PR, and merge it when CI is green.

**Start prompt for Batch 1 Step 1**, after Stage 0 (Opus, effort high; M, about 120 steps):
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
