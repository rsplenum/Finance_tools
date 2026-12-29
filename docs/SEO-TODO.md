# SEO to-do, Q4 FY 2026-27: the one scoreboard to 31 March 2027

**The one place an SEO or workbench row is tracked** (D-BIZ-81, D-BIZ-83). Strategy: `docs/SEO-PLAN.md`. What each page holds: the topic shortlist (`docs/seo/arthaganit-seo-topic-shortlist-2026-12.md`, same `[ ]`/`[x]` and archetype columns, kept in lockstep). How each is built: CLAUDE.md, "ArthaGanit SEO Page Standard". `docs/TODO.md` holds no SEO row. One row a session, top to bottom; tick a row here and in the shortlist in the same commit.

**Archetypes** (D-BIZ-80): **A1** IndustryWorkbench (`IndustryWorkbench.astro` over `engine/data/industries/<slug>.ts`), **A2** RuleWorkbench (`RuleWorkbench.astro` with a `RuleBench`), **A3** FormatShowcase (`FormatShowcase.astro` with a `FormatShowcase`). Prices: one illustrative 2026 baseline; rules only from dated primary sources in `engine/data/` (D-DATA-34).

**Every page is already in the page register** (`site/src/seo/catalog.ts`, `PLANNED`, with its batch, keyword and archetype; D-TECH-150). Building one: make the page, move its entry from `PLANNED` to live, and the hub, `/site-map/`, `sitemap.xml` and `llms.txt` list it. `npm run seo-guard` stops a page with no static h1 or h2, no self-canonical, no link from its hub, or the reviewer's credential off `/about/` (D-BIZ-82).

**The count.** The shortlist's heading says 35 new pages; its tables hold 41 rows, 39 new pages plus 2 upgrades (`/project-report/dairy-farm/`, `/dscr/excel/`), so Stage 3 holds 24 pages, not 18 ("Remaining 7" flagship lists 8). The register holds all 41 (`tests/catalog.test.ts`).

**Search Console baseline, 16 to 17 December 2026** (`docs/seo/gsc-2026-12-19.md`, lines 47 and 56): 24 impressions; 83.3% (20 of 24) on MSME, DSCR and project report pages, at a weighted average position of 9.35. The score of 20-12-2026 is `docs/seo/score-2026-12-20.md`.

## The commercial gate: the active queue (Rahul, 21-12-2026)

Rows 16 on (the remaining industry pages and spokes) are **PAUSED — UNLOCKS AFTER COMMERCIAL GATE**. Pages without paying buyers add traffic we cannot yet turn into money; the gate makes the papers worth buying, switches on payment and proves the funnel, then asks real CAs before more pages are built. Work it in this order; each PR that changes a page, a paper or checkout stops at draft for Rahul's review (CLAUDE.md 18, the merge gate).

1. *Optional:* row 15, `/project-report/hotel/`: built, draft PR for Rahul’s review.
2. [ ] **PDF-REDESIGN** (built 22-12-2026, draft PR for Rahul's review; before and after pages in `docs/paper-design/before-after/redesign/`): rebuild the PDF report templates, the project report, the CMA data and the DSCR statement first, in one calm editorial A4 portrait system: warm off-white `#fffefa` page, deep slate-navy `#203c50` text and a left navy spine, steel-blue `#6f8798` for secondary lines, muted terracotta `#a86b50` only for risk callouts; serif section numbers and headings; KPIs as figures under a top border; no table split mid-row or orphaned header, no tail page holding a line or two, no statement printed twice, the full financial annexures worked by the engine, and specimen names all fictional, with no real bank or person named. L, Extra, Opus. Skill `lender-documents`; the before and after pages in the PR. Starts from `site/src/doc/` and the earlier pass in `docs/paper-design/` (PAPER2).
3. [ ] **P1d, live Razorpay checkout**: switch the Worker from test to live keys (Rahul's, in the environment, never the repo), one real paid order end to end, and the D1 `ANALYTICS1` funnel read back on `/counts/` in order: search landing, preview, checkout started, paid, downloaded. M, high, Opus. Row P1d and D-TECH-31 in `docs/TODO.md` and `docs/DECISIONS.md`; RZP1 proved the test keys. **Built 22-12-2026, draft PR for Rahul's review**: the Worker opens a paper only on a captured payment and finds a UPI payment again after the tab reloads; nothing changes for visitors while `live` is false. Still open, after the merge: Rahul's live keys, one real ₹199 order and the funnel read back (`docs/rows/RAZORPAY.md`, "Going live").
4. [ ] **CA-SEED**: Rahul's own outreach to 30 to 50 CAs and DSAs, with `/for-cas/` and `/cma/excel/`, each on a real client file of theirs: what the bank sent back, what they would pay. No code; Claude may draft the note. Findings go in this file under the row. Rows 16 on unlock when Rahul says the gate is passed.

## The checklist

Size, effort, model: M, high, Opus for each page row unless it says otherwise.

### Stage 0: measure and plumb (first)

1. [x] **SEO5 + SEO11 + ANALYTICS1**, measure. S then M. Done 21-12-2026; the weekly exports go on under SEO5 below.
   - [x] Log the Search Console **Indexing → Pages** export: `docs/seo/gsc-pages-2026-12-18.md` (34 indexed; 4 not: 3 http/www redirects, 1 Cloudflare `/cdn-cgi/` 404), 21-12-2026. Later exports save the CSV beside it.
   - [x] `/account/` out of `sitemap.xml` (`unlisted`, 19-12-2026, #655); `/account/` and `/clients/` `noindex` and off `sitemap.xml` and `/site-map/`, and `Disallow: /cdn-cgi/` in `robots.txt` (21-12-2026).
   - [x] Cookie-free counts in D1: search landing page, paper preview, checkout started, paid, downloaded; a private page for Rahul (D-TECH-37, D-TECH-38; nothing typed is kept, UD1). Done 20-12-2026 (D-TECH-152): `/counts/`, private, behind the Worker secret `STATS_KEY`; landings come from the `open` rows whose referrer was a search engine, the paper steps are the new `paper` kind.
2. [x] **WB2**, A2: the rule workbench (inputs on the worked case, a live verdict, one proportional rule bar, the table whose rows snap it, `Copy link`) on `/project-report/mudra/`, `/project-report/pmegp/`, `/project-report/pmfme/`, `/project-report/odop/`, `/project-report/msme-loan/`; and `/project-report/` reads the guide's figures from its query string (a shared query reader), so the CTA opens the report filled. CGTMSE's cover % waits for a dated source. Moved from `docs/TODO.md`. Skills show-dont-tell, smooth-flow, walk-and-space, money-maths-checks. Done 20-12-2026: `guide/SchemeBench.tsx` on the five pages (default inputs: PMEGP 5, the other four 3), `report/carry.ts` the shared reader (`?example=guide-<id>&machinery=…`), `Copy link` on every bench.
3. [x] **DSCR-WB**, A2: upgrade the shared `site/src/pages/dscr/[guide].astro` once, for all 8 DSCR guides: the calculator above the fold, a 2×2 readout grid, a `fit-content` fraction bar, scroll tables with no clipped column, the answer capsule, and an "ISCR vs DSCR" comparison table. `/dscr/excel/` moves to A3 in Stage 1. Done 20-12-2026: `site/src/guide/DscrBench.tsx` over `dscr-bench.ts`; the CTA opens `/dscr/` on the guide's case with the changed figures (`site/src/dscr/carry.ts`, `?example=guide-<slug>`).
4. [x] **TRUST**, landing pages. Done 20-12-2026: register at build in `site/src/trust/rules.ts`, the loan calculated two ways in `engine/twice.ts`, the statement K read at build in `site/src/trust/read-sample.ts`; footer links both; slop idioms "route", "the way lenders expect" banned.
   - [x] `/for-cas/` (SEO8): the CMA read from an audited PDF and confirmed, client data in the browser, editable Excel and Word, the firm's name on every paper, the Pro plan from `price.json`.
   - [x] `/methodology/` (SEO10): every rule's data file with its source and date, generated from `engine/data/`, and how each figure is worked twice.
   - [x] The two homepage hero typos ("sanction a loan", "in a few minutes"; 19-12-2026, #655).

### Gate 1C and Gate 2: AI answers and the pages with the most impressions (Rahul, 28-12-2026)

G1C. [x] `robots.txt` names each search and AI crawler; `npm run indexnow` sends the sitemap's addresses to IndexNow (`-- --dry-run` sends nothing); `npm run seo-guard` reads every page's structured data against its visible words and stops `nosnippet`.
G2. [x] Five pages to one pattern (answer box, calculator, tables, bank queries, the full tool), all in static HTML: `/dscr/iscr/`, `/cma/working-capital/`, `/eligibility/loan-against-property/`, `/dscr/gross-and-net/`, `/dscr/excel/`. Words and tables: `site/src/guide/rule-pages.ts`; sums: `engine/cover.ts`, `engine/lap.ts`, `engine/wc-limit.ts`; draft PR for Rahul's review. Open: a published source for the ISCR range and the LAP LTV and tenure (`engine/data/norms.json`, unverified).

### Stage 1: Batch 1, the CA's money pages (7 pages, weeks 1 to 3)

5. [x] A3 `/cma/excel/`: the six forms and the ratios of case K (Kiran Steel Furniture, the CMA tool's own example; Asha Traders has no balance sheet) as tabbed static tables worked by the engine at build, the formula behind each total with the case's figures, the limit by the turnover method drawn to scale, the CMA page's own `.xlsx` (numbers only, D-DOC-21), the CMA tool and the audited-PDF reader (20-12-2026).
6. [x] A2 `/cma/cc-limit/`: case K's projection year by the turnover method and the second method (`engine/cma.ts` `secondLimit`, its 25% in `engine/data/cma.json` `second`, illustrative), each margin shortfall drawn on one scale, a table of five sizes that sets the workbench, inputs in the URL, the button opening `/cma/?example=k` or `/cma/?sales=` (only the sales carry; the rest come from the books). The drawing power waits for its own page, `/cma/drawing-power-and-mpbf/` (20-12-2026).
6a. [x] A2 `/cma/working-capital/` (20-12-2026: `site/src/guide/wc-cycle.ts`, island `CycleBench.tsx`, engine `engine/cash-cycle.ts`) (rewrite, D-UX-453): the cash conversion cycle (stock days + debtor days − creditor days → the days money stays locked → the rupees locked), why a growing, profitable business still runs short of cash, and the sanctioned limit against drawing power; "a business" throughout, the turnover and second methods left to `/cma/cc-limit/` with one link. Also takes the keyword "working capital days calculation" from row 43, dropped (Rahul, 20-12-2026). Outline: `docs/rows/wc-rewrite.md`. M.
7. [x] A3 `/project-report/excel/`: the report's worked example, Meera Foods (`?example=meera`, the report tool's own case), its cost and means of finance, profit and loss and DSCR as tabbed static tables worked by the engine at build (`site/src/guide/report-excel.ts`), the formula behind each total with the case's figures, its years' cash against debt service drawn to scale, the report page's own `.xlsx` marked as the example (numbers only, D-DOC-21), every figure checked by a second five-year computation (`tests/report-excel.test.ts`) (20-12-2026).
8. [x] A3 `/dscr/excel/` (upgrade): a case the DSCR page opens, Ravi Auto Spares (`?example=guide-excel`, a firm with a loan running to June 2027 as the new one starts), its profit, cash available and debt service as tabbed static tables worked by the engine at build (`site/src/guide/dscr-excel.ts`), the formula behind each total with the case’s figures, the sheet cell by cell, the bars a year (`site/src/guide/CoverBars.astro`, shared with row 7), the AVERAGE() trap and the part years kept, the DSCR page’s own `.xlsx` marked as the example (numbers only, D-DOC-21), every figure worked a second way (`tests/dscr-excel.test.ts`) (20-12-2026). The page left the guides’ shared template; the guides link to it.
9. [x] A3 `/samples/project-report/`: the `/samples/` hub and the specimen of Kiran Packaging: first tables in HTML, a watermarked PDF.
10. [x] A3 `/samples/cma-data/`: Forms I to VI as a specimen, the audited-PDF workflow shown.
11. [x] A2 `/projections/balance-sheet-for-bank-loan/`: the first projections spoke, so the projections hub lists guides (21-12-2026). Meera Steels, the projections tool’s own example (case P), three years ahead at a growth the reader drags; each year’s two sides drawn as a pair of columns, the first year’s cash worked as a funds flow, the whole sheet beneath; at 30% the cash falls ₹74,552 below nil in 2029-30, shown as the funding gap, never plugged. Engine `engine/balance-sheet.ts` (reads `project()`, withholds the years when the sides or the cash bridge disagree); page `site/src/guide/bs-projected.ts`, island `BsBench.tsx`; the button opens `/projections/?example=meera-steels` with the growth and levers (`bsHref`, `carriedCaseOf` in `projections/carry.ts`). Every figure worked again by hand in `tests/bs-projected.test.ts`.

### Stage 2: Batch 2, the March sanction and CC-renewal rush (10 pages, weeks 4 to 6)

12. [x] A1 `/project-report/dairy-farm/`: live, the master template (DAIRY2, 19-12-2026); lock it before row 13.
13. [x] A1 `/project-report/poultry-farm/`: live (21-12-2026), layers and broilers, five flock sizes from 1,000 to 20,000 birds, the flock cycle drawn month by month (`engine/poultry.ts`, `engine/data/businesses/poultry-farm.json`).
14. [x] A1 `/project-report/restaurant/`: live (21-12-2026), five places from 20 to 150 seats on the guests each seat serves, the bill, the food cost and the rent, the guests a day that pay the loan drawn on one line (`engine/restaurant.ts`, `engine/data/businesses/restaurant.json`, `site/src/report/GuestLine.tsx`).
15. [x] A1 `/project-report/hotel/`: owned or leased, 10 to 60 rooms, the 12-month season with the break-even occupancy line and the lean-month cash; its PR stops at draft for Rahul’s review (CLAUDE.md 18, merge gate)
16. [ ] A1 `/project-report/garments/` **PAUSED — UNLOCKS AFTER COMMERCIAL GATE**
17. [ ] A1 `/project-report/kirana/` **PAUSED — UNLOCKS AFTER COMMERCIAL GATE**
18. [ ] A1 `/project-report/bakery/` **PAUSED — UNLOCKS AFTER COMMERCIAL GATE**
19. [ ] A1 `/project-report/cold-storage/` **PAUSED — UNLOCKS AFTER COMMERCIAL GATE**
20. [ ] A2 `/projections/provisional-vs-projected/` **PAUSED — UNLOCKS AFTER COMMERCIAL GATE**
21. [ ] A2 `/projections/cc-renewal/` **PAUSED — UNLOCKS AFTER COMMERCIAL GATE**

### Stage 3: Batch 3, the remaining moat and spokes (24 pages, weeks 7 to 10)

22. [ ] A1 `/project-report/flour-mill/` **PAUSED — UNLOCKS AFTER COMMERCIAL GATE**
23. [ ] A1 `/project-report/oil-mill/` **PAUSED — UNLOCKS AFTER COMMERCIAL GATE**
24. [ ] A1 `/project-report/medical-store/` **PAUSED — UNLOCKS AFTER COMMERCIAL GATE**
25. [ ] A1 `/project-report/hospital-clinic/` **PAUSED — UNLOCKS AFTER COMMERCIAL GATE**
26. [ ] A1 `/project-report/automobile-workshop/` **PAUSED — UNLOCKS AFTER COMMERCIAL GATE**
27. [ ] A1 `/project-report/fly-ash-bricks/` **PAUSED — UNLOCKS AFTER COMMERCIAL GATE**
28. [ ] A1 `/project-report/rice-dal-mill/` **PAUSED — UNLOCKS AFTER COMMERCIAL GATE**
29. [ ] A1 `/project-report/beauty-parlour/` **PAUSED — UNLOCKS AFTER COMMERCIAL GATE**
30. [ ] A1 `/project-report/cbg-biomass-pellets/` **PAUSED — UNLOCKS AFTER COMMERCIAL GATE**
31. [ ] A1 `/project-report/solar-rooftop-ev-charging/` **PAUSED — UNLOCKS AFTER COMMERCIAL GATE**
32. [ ] A1 `/project-report/paper-plate-packaging/` **PAUSED — UNLOCKS AFTER COMMERCIAL GATE**
33. [ ] A1 `/project-report/cattle-feed-masala/` **PAUSED — UNLOCKS AFTER COMMERCIAL GATE**
34. [ ] A2 `/dscr/how-to-improve-low-dscr/` **PAUSED — UNLOCKS AFTER COMMERCIAL GATE**
35. [ ] A2 `/dscr/moratorium-and-part-year/` **PAUSED — UNLOCKS AFTER COMMERCIAL GATE**
36. [ ] A2 `/dscr/proprietorship-and-partnership/` **PAUSED — UNLOCKS AFTER COMMERCIAL GATE**
37. [ ] A2 `/dscr/vs-foir/` **PAUSED — UNLOCKS AFTER COMMERCIAL GATE**
38. [ ] A2 `/cma/term-loan/` **PAUSED — UNLOCKS AFTER COMMERCIAL GATE**
39. [ ] A2 `/cma/trading-or-manufacturing/` **PAUSED — UNLOCKS AFTER COMMERCIAL GATE**
40. [ ] A2 `/cma/proprietorship-and-service/` **PAUSED — UNLOCKS AFTER COMMERCIAL GATE**
41. [ ] A2 `/cma/drawing-power-and-mpbf/` **PAUSED — UNLOCKS AFTER COMMERCIAL GATE**
42. [ ] A2 `/projections/profit-and-loss-and-cash-flow/` **PAUSED — UNLOCKS AFTER COMMERCIAL GATE**
43. Dropped (Rahul, 20-12-2026): "working capital days calculation" is folded into row 6a, `/cma/working-capital/`. The URL was never live, so no redirect.
44. [ ] A2 `/projections/bank-ratios-benchmark/` **PAUSED — UNLOCKS AFTER COMMERCIAL GATE**
45. [ ] A2 `/project-report/cm-yuva/` (optional UP wedge) **PAUSED — UNLOCKS AFTER COMMERCIAL GATE**
46. [ ] A2 **HUB2** `/estimate/cost-per-sq-ft/` as an interactive hub with quick-answer tables (off the shortlist; "house construction estimate" scores 3,750). **PAUSED — UNLOCKS AFTER COMMERCIAL GATE**

### Running alongside

- **SEO5** weekly: a dated `docs/seo/gsc-<date>.md` from the Performance exports. S, low, Sonnet.
- **SEO24** monthly: the same eight questions to ChatGPT, Perplexity, Gemini and Claude; who is named, which sources. S, low, Sonnet; skill seo-ai-visibility.
- **P1d** checkout live: now step 3 of the commercial gate above (row in `docs/TODO.md`).
- **Ride-alongs inside each row:** share cards from the page's case; `lastmod` from git, IndexNow; links between guides from each case's facts; question-led sections under `<h2 data-qa>` (12 words or fewer, in an `.astro` file, D-UX-452); `FAQPage` data only with a visible question block that matches it word for word (D-BIZ-85).

## Parked (after 31 March 2027)

| Row | Why parked |
|---|---|
| SEO15 The 45-page home loan rollout | Closed: one calculator at `/home-loan/` with quick-answer tables (D-BIZ-72) |
| EDU1 Education loan in the eligibility engine | Consumer loan; intent 0.2, winnability 0.3 |
| SEO17 Car, gold, personal and education loan waves | Bank and aggregator head terms; Search Console puts retail EMI at pages 7 to 9 |
| SEO19 bulk (with FINSIGHT1) Salary and tax clones for salaried people | Consumer volume, not our buyer; TAX1 keeps the borrower's side of tax |
| SEO4 Businesses 11 to 60, SEO3b the other 19 of the first 30 | After the shortlist's 20 industry pages show what ranks |
| SEO13 LRD eligibility | In no export |
| ADS3 AdSense | Never on a business-loan tool or guide page: a rival's ₹5 advert can take a ₹199 to ₹4,999 buyer |
| `/us/` pilot | Not before the Indian ground is won; the engine stays jurisdiction-agnostic for it (D-TECH-151) |
| SEO9 construction estimate and DSCR samples | The shortlist keeps the project report and CMA samples (Stage 1); the other two after March |
| SEO16 Hindi, SEO18 widgets, SEO14 films, TAX1 | After the 41 shortlist rows (D-BIZ-81) |

## Rahul's own to-dos (no code)

Each week, from week 1:
- **Search Console:** the Performance exports (Pages, Queries, Devices, Countries) into `docs/seo/`; this week also **Indexing → Pages, Export CSV** as `gsc-pages-<date>.csv`. Link Search Console to Google Ads (Tools, Linked accounts) so Keyword Planner shows our position.
- **Beta outreach:** now CA-SEED, step 4 of the commercial gate: 30 to 50 CAs and DSAs (about 4 a week): the tool on their own client's case, free while in beta, asking what the bank sent back.
- **One worked-case post a week**, 4 a month, on CAclubindia, TaxGuru and LinkedIn: a fictional case through the tool, never a bank's material (CLAUDE.md 19).
- **One short YouTube demo a week**, 4 in all to start (DSCR, CMA, project report, construction estimate); the channel and LinkedIn page then go into `Organization` `sameAs`.
- **After checkout goes live:** a Google Search Ads test, exact match on document terms only ("project report for bank loan", "cma data format in excel", "dscr calculator excel"), ₹350 to ₹500 a day, never a brand name.

Once:
- Review each illustrative 2026 model case before its industry page goes live.

## Not to do

- FAQ blocks under the tools (D-BIZ-65); on a guide page they are allowed with matching `FAQPage` data (D-BIZ-85). Question-led sections in the page are fine: on a guide page a short `<h2 data-qa>` question may head one (D-UX-452); elsewhere the heading names the topic (D-UX-445).
- Amount or salary clones of a calculator (D-BIZ-72); per-bank pages; new addresses for live pages.
- "No AI-hallucinated math" or any trust line beside a result.
- Cloudflare Web Analytics or GA4: counting stays ours, in D1, with no cookie.
- AdSense on any business-loan page.

## Questions for Rahul

1. **fastlegal.in**: read its sitemap and titles, as finline was read on 17-12-2026? *Recommended:* yes, in row 7 (`/project-report/excel/`), a fetcher errand.

## Done

| Row | Date | What Rahul got |
|---|---|---|
| COPY-ONE | 29-12-2026 | One mandatory copy skill (`plain-finance-copy`); the twenty guides’ Answer Boxes rewritten to stand alone and skip no step, no paragraph over 75 words (D-UX-466; five pages calibrated first and approved, UX-108, then the other fifteen, UX-109, D-UX-467); rates read “p.a.” and labels “Annual …” or “Monthly …” (D-UX-464); invented business and person names off every guide, calculator and table. The 71 issued documents are byte for byte the same. Draft PR #717, waiting for Rahul’s “merge” |
| AIO3 | 29-12-2026 | Five more pages at the AI Overview standard: `/repayment-schedule/prepayment/`, `/dscr/average-or-lowest/`, `/eligibility/by-salary/` and `/break-even/` rebuilt as calculators (A2), and the answers, tables, questions and sources around `/project-report/dairy-farm/`’s workbench (A1), which is unchanged. Merged on Rahul’s word (PR #715) |
| AIO2 | 29-12-2026 | The primary-sources contract and its guard (`npm run source-guard`), and five more pages at the AI Overview standard: `/repayment-schedule/business-loan-emi/` and `/project-report/pmfme/` (A2), `/project-report/poultry-farm/`, `/project-report/hotel/` and `/project-report/restaurant/` (A1). Merged on Rahul’s word (PR #713) |
| AIO1 | 28-12-2026 | The page standard for AI Overviews (`docs/AI-OVERVIEW-TEMPLATE.md`), and five indexed pages rebuilt to it, all A2: `/project-report/mudra/`, `/project-report/cgtmse/`, `/project-report/pmegp/`, `/project-report/msme-loan/`, `/repayment-schedule/term-loan-emi/`. Merged, PR #711 |
| SEO-UNIFY | 20-12-2026 | One plan (`SEO-PLAN.md`), one page list (the shortlist, with archetype and status), one scoreboard (this file, Stages 0 to 3); D-BIZ-83, D-TECH-151 |
| SEO-READY | 20-12-2026 | The page register (`site/src/seo/catalog.ts`) driving the hubs, `/site-map/`, `sitemap.xml` and `llms.txt`; the three archetype contracts (the dairy page on `IndustryWorkbench`); `npm run seo-guard` and the masked twin check in `npm run thin`; the score of 20-12-2026 |
| SEO-RESET | 19-12-2026 | This plan and order; the buyer-intent score; the first Search Console log; `/account/` unlisted; the two hero fixes |
| DAIRY2 | 19-12-2026 | The dairy page on one illustrative 2026 baseline (D-BIZ-77); SEO3's first page |
| SEO17 + HLP1 to HLP3 | 18 and 19-12-2026 | One home loan calculator at `/home-loan/` with quick-answer tables (D-BIZ-72) |
| SEO2c | 17-12-2026 | Prepayment, EMI or equal principal, cost per sq ft, LAP eligibility, eligibility by salary, what CMA data holds |
| SEO2b | 16-12-2026 | Break-even, business loan EMI, working capital, CGTMSE; scheme lines on PMEGP and Mudra |
| SEO2b+ | 14-12-2026 | Term loan EMI, the specimen retitled, PMEGP report and list, Mudra, MSME loan, PMFME, ODOP |
| SEO2a | 14-12-2026 | The 8 DSCR guides, the template, the thin-page check, the tools retitled |
| SEO7, SEO6, SEO0 | 14-12-2026 | Search words in the tool headings; `llms.txt` and structured data; the first score |

Each done row's detail is in git history (`git log -- docs/SEO-PLAN.md docs/SEO-TODO.md`) and in `docs/HANDOFF.md`'s history.
