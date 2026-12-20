# SEO to-do, Q4 FY 2026-27: the topic shortlist to 31 March 2027

Rewritten 20-12-2026 (D-BIZ-81) to the topic shortlist (`docs/seo/arthaganit-seo-topic-shortlist-2026-12.md`) and its three batches. Every SEO row lives here, open, parked and done; `docs/TODO.md` holds none. One row a session, in this order. The order of 19-12-2026 is in git history.

**Every page in the shortlist is already in the page register** (`site/src/seo/catalog.ts`, `PLANNED`, with its batch, keyword and archetype; D-TECH-150). Building one: make the page, move its entry from `PLANNED` to live, and the hub, `/site-map/`, `sitemap.xml` and `llms.txt` list it with no other edit. The build stops on a page not in the register; `npm run seo-guard` stops on a page with no static h1 or h2, no self-canonical, no link from its hub, or the reviewer's credential off `/about/` (D-BIZ-82).

**The count.** The shortlist's heading says 35 new pages; its tables hold 41 rows: 39 new pages plus 2 upgrades (`/project-report/dairy-farm/` and `/dscr/excel/`). "Remaining 7" in Batch 3 lists 8 industries. The register holds all 41 (`tests/catalog.test.ts` counts them).

**Where each page starts** (D-BIZ-80): an industry page on `IndustryWorkbench.astro` over its `engine/data/industries/<slug>.ts` contract, as the dairy farm runs; a rule page on `RuleWorkbench.astro` with a `RuleBench`; an Excel, Sample or List page on `FormatShowcase.astro` with a `FormatShowcase`. Prices: one illustrative 2026 baseline the reader replaces with local quotes; rules only from dated primary sources in `engine/data/` (D-DATA-34).

**Search Console baseline, 16 to 17 December 2026** (`docs/seo/gsc-2026-12-19.md`, lines 47 and 56): 24 impressions; 83.3% (20 of 24) on MSME, DSCR and project report pages, at a weighted average position of 9.35; `/project-report/` at 8.5 for "project report for bank loan". The score of 20-12-2026 is `docs/seo/score-2026-12-20.md`.

## Active order

| Order | Weeks | Row | What Rahul gets | Size, effort, model | Archetype; plan |
|---|---|---|---|---|---|
| 1 | weekly | **SEO5** Ground truth | Each week a dated `docs/seo/gsc-<date>.md` from the Performance exports; the Indexing → Pages CSV once Rahul exports it | S, low, Sonnet | `docs/seo/gsc-2026-12-19.md` |
| 2 | 1 | **B1-1** `/cma/excel/` | CMA data format in Excel with formula: the six forms as static tables from the worked case, a real `.xlsx` of Asha Traders, the CMA tool on the reader's own figures and the audited-PDF reader | M, high, Opus | FormatShowcase; `lender-documents` |
| 3 | 1 | **B1-2** `/cma/cc-limit/` | CMA data for a cash credit limit: MPBF by the second method, the drawing power, a table by turnover that sets the workbench | M, high, Opus | RuleWorkbench; `loan-cash-model` |
| 4 | 1 to 2 | **B1-3** `/project-report/excel/` | The project report's own Excel copy: the statements as tables, the `.xlsx` download, the report tool | M, high, Opus | FormatShowcase |
| 5 | 2 | **B1-4** `/dscr/excel/` upgrade | The live page moved onto FormatShowcase with a downloadable workbook of the case | S, high, Opus | FormatShowcase |
| 6 | 2 | **B1-5** `/samples/project-report/` + `/samples/cma-data/` | `/samples/` hub and two specimen pages: first tables in HTML, a watermarked PDF, fictional firms only (Asha Traders, Kiran Packaging) | M, high, Opus | FormatShowcase |
| 7 | 2 to 3 | **B1-6** `/projections/balance-sheet-for-bank-loan/` | Projected balance sheet for a bank loan: the first projections spoke, so the projections hub lists guides | M, high, Opus | RuleWorkbench |
| 8 | 3 | **B1-7** `/for-cas/` + `/methodology/` | `/for-cas/`: the CMA read from an audited PDF and confirmed, client data in the browser, editable Excel and Word, the firm's name on every paper, the Pro plan from `price.json`. `/methodology/`: every rule's data file with its source and date, generated from `engine/data/`, how each figure is worked twice | M, high, Opus | landing; the reviewer by `@id` (D-BIZ-82) |
| 9 | 4 to 6 | **B2** Batch 2 | Dairy farm locked as the template; poultry farm, restaurant, hotel, garments, kirana, bakery, cold storage; `/projections/provisional-vs-projected/`, `/projections/cc-renewal/` | one row a page, M, high, Opus | IndustryWorkbench, RuleWorkbench |
| 10 | 7 to 10 | **B3** Batch 3 | Flour mill, oil mill, medical store, clinic, automobile workshop, fly ash bricks, rice and dal mill, beauty parlour; CBG and pellets, solar and EV charging, paper plates and boxes, cattle feed and masala; the DSCR, CMA and projections spokes; CM Yuva | one row a page, M, high, Opus | as Batch 2 |
| 11 | by mid-January | **P1d** coordination (row in `docs/TODO.md`) | Checkout live, so the pages above can sell | | |
| 12 | 11 to 12 | **HUB2** The construction cost hub | `/estimate/cost-per-sq-ft/` as an interactive hub with quick-answer tables ("house construction estimate" scores 3,750 though off the shortlist) | M, high, Opus | RuleWorkbench |
| 13 | 2 to 3 | **SEO11 + ANALYTICS1** The funnel, counted | Cookie-free counts in D1: search landings, preview, checkout, paid, downloaded; a private page for Rahul | M, high, Opus | D-TECH-37, D-TECH-38 |
| monthly | | **SEO24** What an AI answer says | The same eight questions to ChatGPT, Perplexity, Gemini and Claude; who is named, which sources | S, low, Sonnet | seo-ai-visibility |

**Ride-alongs, inside the rows above:** share cards from each page's case; `lastmod` from git, IndexNow; links between guides from each case's facts; question-led sections under `<h2 data-qa>` (12 words or fewer, in an `.astro` file, D-UX-452), never FAQPage markup.

## Parked (post-March 2027 backlog)

| Row | Why parked |
|---|---|
| SEO15 The 45-page home loan rollout | Superseded and closed: one calculator at `/home-loan/` with quick-answer tables (D-BIZ-72) |
| EDU1 Education loan in the eligibility engine | Consumer loan; intent 0.2, winnability 0.3 |
| SEO17 Car, gold, personal and education loan waves | Bank and aggregator head terms; Search Console puts retail EMI at pages 7 to 9 |
| SEO19 bulk (with FINSIGHT1) Salary and tax clones for salaried people | Consumer volume, not our buyer; TAX1 keeps the borrower's side of tax |
| SEO4 Businesses 11 to 60 | After the ten flagship pages show what ranks |
| SEO13 LRD eligibility | In no export |
| ADS3 AdSense | Never on a business-loan tool or guide page: a rival's ₹5 advert can take a ₹199 to ₹4,999 buyer |
| SEO3b The other 19 businesses of the first 30 | As SEO4 |
| SEO9 construction estimate and DSCR samples | The shortlist keeps the project report and CMA samples (Batch 1); the other two after March |
| SEO16 Hindi, SEO18 widgets, SEO14 films, TAX1 | After the 41 shortlist rows (D-BIZ-81) |

## Rahul's own to-dos (no code)

Each week, from week 1:
- **Search Console:** the Performance exports (Pages, Queries, Devices, Countries) into `docs/seo/`; this week also **Indexing → Pages, Export CSV** as `gsc-pages-<date>.csv`. Link Search Console to Google Ads (Tools, Linked accounts) so Keyword Planner shows our position.
- **Beta outreach:** 30 to 50 CAs and DSAs over the quarter (about 4 a week): the tool on their own client's case, free while in beta, asking what the bank sent back.
- **One worked-case post a week**, 4 a month, on CAclubindia, TaxGuru and LinkedIn: a fictional case through the tool, never a bank's material (CLAUDE.md 19).
- **One short YouTube demo a week**, 4 in all to start (DSCR, CMA, project report, construction estimate); the channel and LinkedIn page then go into `Organization` `sameAs`.
- **After checkout goes live:** a Google Search Ads test, exact match on document terms only ("project report for bank loan", "cma data format in excel", "dscr calculator excel"), ₹350 to ₹500 a day, never a brand name.

Once:
- Review each illustrative 2026 model case before its industry page goes live.

## Not to do

- `FAQPage` markup or FAQ blocks under the tools (D-BIZ-65). Question-led sections in the page are fine, under a heading that is not a question (D-UX-445).
- Amount or salary clones of a calculator (D-BIZ-72); per-bank pages; new addresses for live pages.
- "No AI-hallucinated math" or any trust line beside a result.
- Cloudflare Web Analytics or GA4: counting stays ours, in D1, with no cookie.
- AdSense on any business-loan page.

## Questions for Rahul

1. **fastlegal.in**: read its sitemap and titles in SEO9 or SEO2d-Excel, as finline was read on 17-12-2026? *Recommended:* yes, in SEO9, a fetcher errand.

## Done

| Row | Date | What Rahul got |
|---|---|---|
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
