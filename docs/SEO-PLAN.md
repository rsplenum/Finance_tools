# The pSEO plan (SEO1, 20-10-2026; D-BIZ-08; refreshed for seven tools by SEO2a, 14-12-2026, D-BIZ-57)

What people in India search for that our seven tools answer (the DSCR, the project report, CMA data, the estimate, the projections, and since SEO1 the eligibility and the repayment schedule), the page types that meet it, how many pages, and the data each page carries. SEO2 builds the template and the pages that need no new source (SEO2a, then SEO2b+ and SEO2b in the order SEO0 cut from the numbers); SEO3 the pages by business once their model cases come; SEO4 the rest (`docs/ROADMAP.md` rows 7 to 8b). The site is indexed since LAUNCH; every page but the unlisted ones carries its canonical address (SEO2a).

## Sources (all in `docs/seo/`, read 20-10-2026)
- **Demand:** the owner's Google Ads Keyword Planner exports, location India, 1 Oct 2025 to 30 Sep 2026 (`keyword-planner-stats-2026-10-20a.csv`, 596 terms; `…b.csv`, 30 terms; the ad forecast `keyword-planner-forecast-2026-10-20.csv`). Google Trends was not read: the export gives bands, which Trends' relative index cannot add to.
- **What people type after a seed:** Google's autocomplete for India (`suggestqueries.google.com`, `gl=in`, `hl=en`), each seed alone and with a to w after it (`autocomplete-2026-10-20.txt`; a `~` line is a suggestion that does not start with the seed). Read again on 14-12-2026 for the 41 seeds of `SEEDS.md`, each alone and with a to z after it (`autocomplete-2026-12-14.txt`, `node scripts/seo-suggest.mjs`).
- **Competitors' page counts:** their `robots.txt` sitemaps, every URL counted by pattern (below).
- **Google's rules:** the spam policies (updated 28-08-2026), "Creating helpful, reliable, people-first content" (05-10-2026) and "Using generative AI content" (01-10-2026), all on developers.google.com/search/docs.

**How to read the counts.** An account that has not run ads gets bands, not counts: 50 means 10 to 100 a month, 500 means 100 to 1,000, 5,000 means 1,000 to 10,000, 50,000 means 10,000 to 100,000. Keyword Planner also folds close variants into one figure: "dscr formula", "debt service coverage ratio formula", "debt coverage formula", "dscr ratio formula", "debt service ratio formula" and "loan coverage ratio formula" each show 50,000 with the same bids, so they are one search counted six times, never to be added. The same holds for "project report format for bank loan" and "sample project report format for bank loan" (5,000 each).

## The cut, from the numbers (SEO0, 14-12-2026)
Every planned page, and six the numbers added, scored in `docs/seo/score-2026-12-14.md` by `node scripts/seo-score.mjs`. There was no fresh export (Rahul, 14-12-2026): demand is the 20-10-2026 export, and Google's live suggestions of 14-12-2026 are the only evidence for terms the export never asked about (ODOP, PMFME, most eligibility and schedule questions, five of the six cities). A fresh export of `SEEDS.md` is scored with the old ones beside it, so terms it leaves out keep their figures: `node scripts/seo-score.mjs <date> docs/seo/keyword-planner-stats-2026-10-20a.csv docs/seo/keyword-planner-stats-2026-10-20b.csv <the new export>`.

**Score** = band of the page's strongest term × fit × (1 − competition ÷ 200). Fit is 1 when a built tool answers the search on the page with its own case, 0.5 when it answers part; competition is Keyword Planner's indexed value, which counts advertisers. The four 50,000 heads ("dscr formula", "interest service coverage ratio", "home loan eligibility calculator", "house construction cost calculator") are already on built pages (T1, T2), so they rank nothing here.

| Order | Row | Page | Strongest term (band, competition) | Score |
|---|---|---|---|---|
| 1 | SEO2b+ | Term loan EMI, `/repayment-schedule/term-loan-emi/` | "term loan emi calculator" (5,000, 3) | 4,925 |
| 2 | SEO2b+ | The specimen retitled for the search: title, line and lead of `/project-report/specimen/`, no new page | "project report format for bank loan" (5,000, 6; "sample project report format for bank loan" is the same search) | 4,850 |
| 3 | SEO2b+ | PMEGP project report, `/project-report/pmegp/` | "pmegp project report" (5,000, 8; 50 terms in the export, 173 live suggestions) | 4,800 |
| 4 | SEO2b+ | PMEGP project list, `/project-report/pmegp/list/` (fit 0.5: the activities and their PMEGP fit; each business's figures wait for SEO3) | "pmegp project list" (5,000, 1) | 2,488 |
| 5 | SEO2b+ | Mudra project report, `/project-report/mudra/` (the four tiers are in `report.json`, sourced 20-10-2026) | "mudra loan project report" (500, 5; 42 terms in the export) | 488 |
| 6 | SEO2b+ | Project report for an MSME loan, `/project-report/msme-loan/` | "project report for msme loan" (500, 23) | 443 |
| 7 | SEO2b+ | ODOP and PMFME, `/project-report/odop/`, `/project-report/pmfme/`, after ODOP1 | not in the export; 354 and 292 live suggestions, most of them the districts' product lists and the scheme's rules rather than a project report | none yet |
| 8 | SEO2b | DSCR in Excel: the case's Excel copy on the built `/dscr/excel/` | "dscr formula excel" (500, 0) | 500 |
| 9 | SEO2b | Break-even calculator, `/break-even/` (was SEO4) | "break even calculator" (500, 0) | 500 |
| 10 | SEO2b | Project report in Excel, `/project-report/excel/` (new: the report's own Excel copy) | "bank loan project report excel" (500, 1; 24 terms) | 498 |
| 11 | SEO2b | CMA data format in Excel, `/cma/excel/` | "cma report format in excel" (500, 1; 50 terms) | 498 |
| 12 | SEO2b | House construction loan EMI, `/emi/house-construction/` (was SEO4) | "construction loan calculator" (500, 15) | 463 |
| 13 | SEO2b | House construction cost in Bengaluru, `/estimate/bengaluru/` | "house construction cost in bangalore" (500, 42) | 395 |
| 14 | SEO2b | What CMA data holds, `/cma/what-it-holds/` (fit 0.5) | "cma report full form" (500, 0) | 250 |
| 15 | SEO2b | CMA data for a cash credit limit, for a term loan, trading or manufacturing | 50 each | 50 |
| 16 | SEO2b | Not in the export, in order of live suggestions: repayment schedule in Excel (new, 89), eligibility by salary (63), loan against property eligibility (new, 35), moratorium (29), Delhi NCR (22), FOIR (22), Chennai (14), Hyderabad (11), prepayment (11), Pune (8), EMI or equal principal (7), co-applicant (6), Mumbai (5), near retirement (1) | | none yet |
| 17 | SEO3 | The first 30 businesses, once the model PDFs come: poultry farm (500), then hotel, restaurant, flour mill, medical store, photo studio, xerox, tent house, boutique, cafe, fabrication, garments, oil mill (band 50 each), then by live suggestions kirana, goat, mineral water, gym, bakery, mushroom, beauty parlour, fly ash bricks, masala, e-rickshaw, dairy farm, cement bricks, cloud kitchen, dal mill, furniture, cyber cafe | | 493 to none |
| 18 | SEO4 | T3 to about 60 businesses; CGTMSE (score 25, fit 0.5) and Stand-Up India (not in the export) only if a fresh export shows demand | | |

What moved: break-even and the construction EMI (T7) up from SEO4 to SEO2b, as they outscore every city but Bengaluru; the specimen's retitle and the project report and schedule in Excel added, as the export's "format", "sample" and "in excel" terms point at papers the tools already make; eligibility by salary from SEO2b+ to SEO2b, as the export never measured it.

## Google's rules, and the test every page passes
Google: "Scaled content abuse is when many pages are generated for the primary purpose of manipulating search rankings and not helping users … no matter how it's created." Its doorway examples include "multiple … pages targeted at specific regions or cities that funnel users to one page" and "substantially similar pages that are closer to search results than a clearly defined, browseable hierarchy". On AI: "using generative AI tools … to generate many pages without adding value for users may violate Google's spam policy on scaled content abuse."

So a page is made only when it passes all five, and SEO2's thin-page check fails the build otherwise:
1. **Its own data changes the answer.** Each page carries values from a dated, sourced data file that no other page has (a business's project cost and output, a city's rates, a worked DSCR case), and the tool on it opens with them filled in, marked "an example from <source>, change any figure".
2. **A working tool, not a funnel.** The calculator works on the page itself; the page never only links to the tool.
3. **The words come from the data.** Headings, the read-back and the worked example are written from the page's own figures by the engine; no paragraph is shared word for word beyond the common footer and the method link. AI writes no page text (CLAUDE.md).
4. **A hierarchy you can browse.** Every page sits under its tool's hub, linked from a list there (`/project-report/` lists the businesses), with a breadcrumb.
5. **Sourced and dated.** Every figure shows its source and date, as on the tools now; a value not yet checked is marked so, and a page with any unchecked core value is not published.

## Demand, by tool (bands as above; the strongest terms)
| Tool | Head terms (band) | The long tail it opens |
|---|---|---|
| DSCR | "dscr formula" cluster (50,000); "debt service coverage calculation", "calculate dscr ratio" (5,000); "dscr calculator", "debt service coverage ratio calculator", "dscr ratio calculator" (500 each, YoY +900%); "interest service coverage ratio" (50,000, three-month +900%) | "dscr formula for term loan", "dscr formula in bank", "dscr formula with example", "dscr ratio ideal", "gross dscr formula", "average dscr formula", "dscr formula excel" (500 each); autocomplete adds "dscr and iscr", "benchmark ratio for msme", "dscr in pmegp", "dscr in project report" |
| Project report | "project report for bank loan", "pmegp project report", "project report format for bank loan", "pmegp project list" (5,000 each) | "project report for msme loan", "mudra loan project report", "detailed project report for bank loan", "project report for business loan", "pmegp project report pdf/sample", "kvic project report", "project report for poultry farm" (500 each); by business at 50 each: boutique, cafe, fabrication, flour mill, garments, hotel, restaurant, shop, warehouse, tent house and some 30 more; autocomplete adds dairy farm, goat farming, atta chakki, oil mill, bakery, kirana, medical store, beauty parlour, gym, fly ash bricks, mineral water plant, masala, mushroom, cyber cafe, e-rickshaw, CM Yuva and other state schemes |
| CMA | "cma data format", "cma report for bank loan", "cma report format", "cma data format in excel", "cma data for bank loan", "cma report full form" (500 each) | for a CC limit, a term loan, working capital, a proprietorship, manufacturing or trading (50 each); per-bank formats (four banks by name; 50 each): **not to be built**, below |
| Estimate | "house construction cost calculator" (50,000; three-month −90%); "house construction cost in bangalore", "house construction cost per sq ft" (500); "construction loan calculator", "home construction loan calculator", "house building loan calculator", "home construction loan emi calculator" (500 each); "construction estimate for home loan" (no band: too few) | autocomplete: "house construction cost in" Chennai, Kerala, Lucknow, Hyderabad, Jaipur, Indore, Dehradun, Bhubaneswar, Coimbatore, Ahmedabad, Delhi, Goa, Gurgaon and more, often "per sq ft" and "2026" |
| Others | "term loan emi calculator" (5,000); "break even calculator" (500); "working capital loan calculator", "working capital limit calculation" (50) | |

**The ad forecast** (owner's export): ₹460 a day in November 2026 gives about 889 clicks for ₹13,800 at ₹15.53 a click, three-quarters on mobile. Recorded for later; see tradeoff 5.

## Competitors (sitemap URLs on 20-10-2026)
| Site | URLs read | Project report pages | Calculators | DSCR or CMA tools |
|---|---|---|---|---|
| niir.org | 7,960 | 5,974 (`/project-reports/…`, paid reports) | 0 | 0 |
| finline.in | 546 | 526 (`/project-report/restaurant` …) | 0 | 0 (a paid CMA service) |
| paisabazaar.com | 10,750 | 4 (`/business-loan/mudra-loan-project-report/` …) | 210 (EMI per bank) | 0 |
| groww.in | 42,869 | 0 | 218 | 0 |
| bankbazaar.com | 32,558 (80 of 316 sitemaps read) | 0 | 216 | 0 |
| cleartax.in | 14,389 | 0 | 58 (tax) | one CMA article |
| indiafilings.com, vakilsearch.com | 18,473 (80 of 175 sitemaps read), 139,997 | 0 | 20, 21 | one CMA service page |
| ultratechcement.com | 1,626 | 0 | 3 (cost, EMI) | 0 |

myloancare.in and nobroker.in gave no sitemap URLs to a script. **The gap:** no site has a working DSCR or CMA tool on a page of its own, and the project-report sites sell a PDF per business rather than letting the borrower work their own figures. Our pages per business win only if each carries a real model case the borrower can change.

## The page types, their count and each page's data
| Type | Address | Pages | Each page's data (its source) | Batch |
|---|---|---|---|---|
| T1 The tool pages, retuned | `/dscr/`, `/project-report/`, `/cma/`, `/estimate/`, `/projections/`, `/eligibility/`, `/repayment-schedule/` | 0 new (7 titles, lines, `WebApplication` data; the DSCR's hub list) | **Built, SEO2a**: titles take the head terms ("DSCR calculator: year-wise DSCR for a term loan", "Project report for a bank loan", "CMA data format for a bank loan, Forms I to VI", "House construction cost calculator and estimate", "Financial projections for a cash-credit renewal", "Loan eligibility calculator", "Loan repayment schedule and EMI calculator"); the other tools' hub lists come with their question pages | SEO2a |
| T2 DSCR questions | **Built, SEO2a**: `/dscr/formula/`, `/dscr/benchmark/`, `/dscr/average-or-lowest/`, `/dscr/gross-and-net/`, `/dscr/term-loan/`, `/dscr/iscr/`, `/dscr/excel/`, `/dscr/project-report/` | 8 | one example case each (`site/src/guide/`), run by the engine at build, each figure worked again by hand (`tests/guide.test.ts`); the benchmarks in `engine/data/dscr.json`; ISCR from the engine (D-POL-75) | SEO2a |
| T3 Project report by business | `/project-report/<business>/` | 30 in SEO2's batch, to about 60 in SEO3, never more than the businesses with a checked model case | a model case: project cost by head (land, building, machinery, furniture, other, contingency, preliminary), capacity and its unit, price, use of capacity by year, variable cost share, fixed costs, stock, debtor and creditor days, months to start, and PMEGP's fit (category, area, activity); source: a dated public model profile (KVIC's PMEGP model projects, NABARD's model schemes for dairy, poultry and goats), in a new `engine/data/businesses/` file per business. **Not yet readable from here** (tradeoff 1) | SEO3 (30), SEO4 (the rest) |
| T4 Scheme hubs | `/project-report/pmegp/`, `/project-report/pmegp/list/` ("pmegp project list"), `/project-report/mudra/`, `/project-report/msme-loan/` | 4 | the scheme's rules already in `engine/data/report.json` (`schemes.pmegp`); Mudra's four tiers sourced (`schemes.mudra`, 21-10-2026); each lists its T3 pages | SEO2b+ (with ODOP and PMFME after ODOP1, and the MSME loan page) |
| T5 CMA questions | `/cma/<question>/`: the format in Excel; for a CC limit; for a term loan; trading or manufacturing; what CMA data holds | 5 | one fictional case each through the CMA engine; its Excel download | SEO2b |
| T6 House construction cost by city | `/estimate/<city>/` | 6 now (Bengaluru, Chennai, Delhi NCR, Hyderabad, Mumbai, Pune); more only as each city's band is sourced | the city's reported cost band and factor (`engine/data/architect.json` `cities`), the city's own charges (`byCity` in the library), the estimate opened for that city | SEO2b (Bengaluru first, the only city in the export) |
| T8 Eligibility and schedule questions | `/eligibility/<question>/`: home loan eligibility by salary; FOIR; with a co-applicant; after retirement; `/repayment-schedule/<question>/`: term loan EMI; EMI or equal principal; with a moratorium; prepayment | 8 | one example case each through the eligibility or the schedule engine; the FOIR and LTV rules in their dated data files; the biggest band in the export ("home loan eligibility calculator", 50,000) and "term loan emi calculator" (5,000) | SEO2b+ (term loan EMI), SEO2b (the rest, with the schedule in Excel and loan against property added) |
| T7 Loan tools from the engines | `/emi/house-construction/`, `/break-even/` (the term-loan EMI is the schedule's now, T8) | 2 | the engine's EMI (`engine/util.ts`) and break-even (`engine/report.ts`, a small entry point to add); no rate filled in, as now | SEO2b (moved up by SEO0) |

**Count** (SEO0): 8 built in SEO2a (T2) with T1's 7 retuned; 7 in SEO2b+ and 23 in SEO2b (the order above); 30 in SEO3 (T3's first businesses) and about 30 in SEO4 (T3 to about 60): **about 90 new pages** after SEO2a's 8, about 98 in all, against 526 and 5,974 for the project-report sites. Fewer and richer, as `docs/TRADEMARKS.md` rule 8 asks.

**First 30 businesses for T3**, each seen in the export or in India's autocomplete: dairy farm, poultry farm (layer), poultry farm (broiler), goat farming, flour mill (atta chakki), oil mill, dal mill, masala making, bakery, restaurant, cafe, small hotel, kirana shop, medical store, readymade garments, boutique, beauty parlour, gym, fly ash bricks, cement bricks, mineral water plant, mushroom farming, fabrication workshop, furniture making, photo studio, cyber cafe, xerox and printing, tent house, e-rickshaw, cloud kitchen. A business without a checked model case is skipped, not filled in.

## Not to build
- **Per-bank CMA or project-report formats** ("<a bank's name> cma data format" and the like): D-BIZ-01 forbids pages aimed at the employer bank's customers, and `docs/TRADEMARKS.md` rule 7 keeps brands out of addresses and titles.
- **Students' searches** ("project report for mba", "on dmart pdf", "ignou"): not borrowers.
- **US-only terms** in the export ("dscr mortgage", "fha", "va construction loan", "heloc"): no Indian demand.

## Tradeoffs to decide
1. **Where T3's model cases come from.** KVIC's model-project pages are gone from kvic.gov.in (404) and kviconline.gov.in and nabard.org do not answer this cloud; msme.gov.in and sidbi.in list none; myscheme's PMEGP page needs a browser. *Recommended:* you download KVIC's PMEGP model project PDFs and NABARD's model schemes for the first 30 businesses on your own connection and upload them; a session reads each into a dated file and you confirm. The other ways: build T3 without figures (thin by Google's rule, not recommended) or build only the other 23 pages until the PDFs come (SEO2 does that first in any case).
2. **Hindi.** Autocomplete shows "kya hota hai", "kaise banaye" and "in hindi" for the DSCR, CMA and PMEGP. *Recommended:* English at launch; Hindi pages for the top 10 later, written from the same data, as a translation alone with little added is one of Google's examples of scaled abuse.
3. **The home loan eligibility calculator**, the biggest band in the export: settled, the eligibility exists (D-BIZ-57); its page is retuned (T1) and its questions are T8.
4. **Interest service coverage ratio** (50,000, rising): settled, ISCR is in the DSCR engine (D-POL-75) and `/dscr/iscr/` shows its figures.
5. **Ads before search ranks.** The forecast's clicks are cheap, but payment is not live (P1d). *Recommended:* no ads until P1d is live; then a test on the T3 and T4 terms only, never on brand names (`docs/TRADEMARKS.md` rule 10).

## The reading, offloaded (D-TECH-53)
SEO2 to SEO4 read the most (scheme pages, model profiles, competitors' sitemaps, search terms). Where the owner runs Gemini on it: the session writes the Gemini prompt and the hosts, the owner saves Gemini's answer as `docs/inbox/<row>-gemini.md`, each fact a word-for-word quote with its address and date. Claude then fetches only the quoted lines, checks every figure (a rate, limit, count or price) and about one in five of the rest, and marks each same, differs or unclear; only checked lines go into a dated data file. A figure never comes from Gemini's own words, and no page text or code is taken from it unchecked.

## What SEO2 builds from this
**SEO2a, built 14-12-2026:** the guide template (`site/src/pages/dscr/[guide].astro`: breadcrumb and BreadcrumbList, the case, the year as an equation, the statement, a calculator opened on the case, the dated source, the hub, one ad slot), the thin-page check in CI (`npm run thin`, `scripts/thin.mjs`), T1's 7 retuned with `WebApplication` data, canonicals on every listed page, the guides in sitemap.xml and the site map, and T2's 8 pages. **SEO2b+ and SEO2b:** the pages of "The cut" above, in its order, each type through the same template and check.

**SEO2b+, built 14-12-2026:** rows 1 to 7 of the cut. `/repayment-schedule/term-loan-emi/` (Kaveri Engineering, ₹25 L at 10.5% over 7 years: EMI ₹42,152) and six project report guides, each a case typed as a borrower would and run through the report's engine: PMEGP (Meena Leaf Plates, margin money ₹4,69,710), the PMEGP list (35 activities read against paras 4.1, 9 and 30 of the 07-12-2023 guidelines: 19 allowed, 9 with a condition, 2 to ask, 5 not), Mudra (Sana Tailoring, Tarun), an MSME loan (Shree Box Works), PMFME (Asha Fruit Products, the building and the ₹10 L caps) and ODOP (Gita Raisins).
One shell for all seven (`site/src/guide/SchemePage.astro`, the case in `site/src/guide/report-guides.ts`, the pure splits in `engine/guide-schemes.ts`, the calculators in `SchemeCalc.tsx`); `/project-report/` and `/repayment-schedule/` are hubs in `scripts/thin.mjs`, each with its list under the tool, and two groups on the site map. The specimen is retitled "Project report format for a bank loan" (title, line and lead).
Every figure worked again by hand in `tests/seo2b-plus.test.ts` (the EMI month by month and by the closed form, the margin money, both PMFME caps, the Mudra level, the list's counts, each page's sums and year table); PMFME and ODOP carry the not-settled notes from ODOP1. No fresh keyword export came, so the score was not re-run.

**SEO0, done 14-12-2026:** every planned page scored from the 20-10-2026 export and Google's live suggestions (`docs/seo/score-2026-12-14.md`, `scripts/seo-score.mjs`, `scripts/seo-suggest.mjs`); the cut above, and SEO2b+, SEO2b, SEO3 and SEO4 re-cut in `docs/TODO.md`. Carried: Google's live counts follow each page's pattern, not only its demand (most of Mudra's, ODOP's and CGTMSE's suggestions are about other things), so rows 7 and 16 are the softest part of the order. For Rahul: a fresh export measures the 17 pages and 16 businesses that have no score yet.

The page template (the five tests above as code), T1's 4 retuned and the pages of T2, T4, T5 and T6 in the order above, from data files, a sitemap, canonicals, breadcrumbs and `WebApplication` structured data, and the thin-page check: it fails a page with fewer than its type's own data values, no prefilled tool, no source and date, or a paragraph repeated on another page. Mudra's tiers are sourced (`schemes.mudra`, 21-10-2026). T3 waits on tradeoff 1.
