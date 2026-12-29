# The SEO plan, Q4 FY 2026-27 (to 31 March 2027)

**This is the one SEO plan** (D-BIZ-81, D-BIZ-83). It holds the strategy and nothing that another file holds:
- **What each page is and holds:** the topic shortlist, `docs/seo/arthaganit-seo-topic-shortlist-2026-12.md` (its pages, keyword, scheme fit, drivers, archetype and status).
- **How every page is built:** CLAUDE.md, "ArthaGanit SEO Page Standard" (three archetypes, the answer capsule, one visual mechanism, one clickable table, `Copy link` and carry-in, sourcing, credentials, layout at 360, 390 and 1440 px).
- **The order and each row's state:** `docs/SEO-TODO.md`, the one scoreboard: Stage 0 (measure and plumb: SEO5 + SEO11 + ANALYTICS1, WB2, DSCR-WB, TRUST), then Stages 1 to 3, the shortlist's Batches 1 to 3. Every page is already in the page register (`site/src/seo/catalog.ts`) with its batch, keyword and archetype.

The shortlist's heading says 35 new pages; its tables hold 39 new pages and 2 upgrades, all 41 in the register. Parked to after 31 March 2027: SEO15 (closed), EDU1, SEO17, the bulk of SEO19, SEO4, SEO13, any `/us/` pilot, and ADS3 for good on business-loan pages.

**Search Console baseline, 16 to 17 December 2026** (`docs/seo/gsc-2026-12-19.md`, lines 47 and 56): 24 impressions; 83.3% on MSME, DSCR and project report pages at a weighted average position of 9.35; `/project-report/` at 8.5 for "project report for bank loan". The score of 20-12-2026 is `docs/seo/score-2026-12-20.md`.

Rewritten 19-12-2026 from the first real Search Console data and the buyer-intent score (D-BIZ-78), unified 20-12-2026 (D-BIZ-83). Older plans are in git history (`git log -- docs/SEO-PLAN.md`). Where an older note in `docs/seo/` disagrees with this file, this file holds; Rahul can overrule.

## The thesis

**Win the documents a bank asks for before it sanctions an MSME loan (the project report, CMA data, the DSCR statement, the financial projections and the construction estimate or BOQ) and the people who make and buy them: CAs, GST practitioners, DSAs and MSME borrowers, ahead of 31 March 2027.** finline.in and fastlegal.in are the sites to beat on this ground.

March is when CAs file renewals, banks close their year and MSMEs apply for limits: the 102 days from 19 December are the season. Every row in `docs/SEO-TODO.md` either brings one of these buyers from search or turns a visit into a paid paper (₹199 to ₹499 a paper, ₹4,999 a year for Pro: `engine/data/price.json`).

## Why: what Google already told us (15 to 17 December 2026)

- 24 impressions, 0 clicks in the first 48 hours of indexing. **Business and core pages took 20 of 24 (83.3%) at a weighted position of 9.35**, with no links from other sites: `/dscr/gross-and-net/` at 4.5, `/dscr/iscr/` at 4.6, `/project-report/` at 11.3, and "project report for bank loan", finline's money term, at 8.5.
- The one retail page, the EMI and repayment schedule, sat at 66.5; "repayment schedule" and "loan schedule" at 84 to 88 (pages 7 to 9), where banks and aggregators hold the head terms.
- Mobile at 9.0, desktop at 35.3; India 75% of impressions.

So Google trusts our credit-underwriting pages and does not rank us for consumer EMI. We go where we already rank and where the buyer pays, not where fincalculator.in's volume is.

## The competitors

| Site | What it is | Where we beat it |
|---|---|---|
| finline.in | Paid project reports, CMA and DPRs since 2017; 523 pages by business, 4 persona pages (CA firms, GST practitioners, MSMEs, DSAs), about 30 pages under bank names; about 3,100 visits a month and falling (`docs/seo/strategy-2026-12-17.md`) | Figures worked live by our engine and checked twice, a free answer and a watermarked preview with no sign-up, a DSCR and CMA on their own pages, editable Excel and Word |
| fastlegal.in | Named by Keyword Planner as a main competitor on project-report terms (`docs/seo/competitors-2026-12-17.md`); not yet read page by page | Read its sitemap and titles in the next SEO row that touches the project report |
| fincalculator.in | Consumer calculators: salary, tax, EMI, 709 addresses, Hindi twins | Not our fight before April 2027. Its pages meet ours only at the DSCR, break-even and working-capital calculators, which our worked cases already answer better |

## How a page is scored: buyer intent

`node scripts/seo-score.mjs <date>` writes `docs/seo/score-<date>.md`.

**Score = Band × BuyerIntent × Winnability × Fit**, × 1.25 when the term's top-of-page high bid is ₹80 or more.

- **Band**: the Keyword Planner band of the page's one best term (50, 500, 5,000, 50,000). Bands are never added: close variants share one figure.
- **BuyerIntent**: 3 for a paid document or professional search (project report, CMA, DSCR Excel or statement, PMEGP, Mudra, CGTMSE, MSME DPR, a construction BOQ or estimate for a loan, working capital MPBF or limit); 1 for a supporting loan tool (prepayment, moratorium, LAP, FOIR, term or business loan EMI); 0.2 for a textbook, student or consumer search (break-even theory, car, gold, personal or education loan, salary, tax).
- **Winnability**: 2 on MSME and bank-document ground with no organic giant (DSCR, CMA, project reports, schemes, industry DPRs, a bank's construction estimate); 1 moderate (business loan EMI, LAP, construction cost); 0.3 for a retail head held by banks and aggregators, or a textbook head held by the same giants (read as one class: "break even point" and "working capital" are owned by encyclopaedias and aggregators just as "home loan emi calculator" is owned by banks).
- **BidBonus**: advertisers paying ₹80 or more a click signal a buyer. Competition is never a penalty.
- Unchanged: a term naming a bank never counts; Fit is 1 or 0.5; a page with no term in the export has no score yet.

The old formula, Band × Fit × (1 − Competition ÷ 200), docked a term for its advertisers and put "break even point" (50,000) first and "cma report format in excel" (500) at 18th (now 16th, above break-even). On the same exports (19-12-2026):

| | Old top 15 (16-12-2026) | New top 15 (19-12-2026) |
|---|---|---|
| Moved in | | `/estimate/for-bank-loan/` (13th: "house construction estimate", bid ₹119), `/project-report/excel/` (14th), `/project-report/mudra/` (15th) |
| Moved out | `/break-even/` (1st, now 22nd), `/eligibility/by-salary/` (12th, now 45th), `/dscr/excel/` (15th, now 18th) | |
| Top 4 | break-even, business loan EMI, working capital, CGTMSE | CGTMSE, business loan EMI, PMEGP report, the project report specimen |

Thirteen of the new top 15 are built. The unbuilt pages that score highest are the construction estimate for a loan and the Excel pages (project report, CMA, DSCR workbook): Stage 1 of `docs/SEO-TODO.md`. The construction estimate's sample waits for after March; the cost hub (HUB2) is a Stage 3 row.

## Page patterns: which shape for which search

**Three archetypes, each a contract and a shell** (D-BIZ-80); a new page fills one, never a fourth shape without Rahul. What each must hold (the answer capsule, the one visual mechanism, the clickable 4 to 5 row table, `Copy link` and carry-in) is CLAUDE.md's "ArthaGanit SEO Page Standard"; the code that holds it:
- **A1 IndustryWorkbench** (`site/src/guide/IndustryWorkbench.astro`, contract `engine/data/industries/types.ts`, checked by `engine/industries.ts`): the dairy farm's shape. 3 to 5 sector drivers, the mechanism picture, 5 scale presets in a static table whose rows set the case, the scheme fit checked against `pmegp-list.json` and `report.json`, and the report prefill.
- **A2 RuleWorkbench** (`site/src/guide/RuleWorkbench.astro`, `RuleBench` in `report-guides.ts`, checked by `ruleBenchProblems`): a rule's workbench with its own table of cases under it (break-even, CGTMSE).
- **A3 FormatShowcase** (`site/src/guide/FormatShowcase.astro`, contract `format-showcase.ts`, checked by `formatProblems`): the Excel, Sample and List pages. Static preview tables, a real `.xlsx` or a watermarked specimen `.pdf`, and the tool that makes the reader's own, its figures kept in the browser, with the audited-PDF reader.

**Numeric or comparative searches get one interactive hub with static reference tables** (D-BIZ-72): one calculator, the figures in its address, quick-answer tables in the HTML. `/home-loan/` is the model: it replaces the 30 to 40 thin amount and salary pages of the 17-12-2026 plan ("50 lakh home loan EMI", "home loan on 50,000 salary"), which are never built. The pattern is used only where the searcher wants a number or a comparison:
- construction cost per sq ft (`/estimate/cost-per-sq-ft/`: cities × finishes);
- CMA working capital and MPBF (`/cma/working-capital/`: turnover method against stock and debtors, by turnover);
- prepayment and moratorium (`/repayment-schedule/prepayment/`, a moratorium table on the schedule hub).

**Bank-document searches get a worked-case guide and a readable sample.** A borrower or a CA searching "project report for bank loan", "cma data format in excel" or "dscr worksheet" wants to see the paper: a worked case run by the engine, the paper's first tables in HTML, the PDF preview and an editable Excel or Word copy. No per-amount clones, no per-city clones beyond the cities with a sourced band.

**Industry project reports (T3)** are worked-case pages too: one per business, on an illustrative 2026 case (below).

## Questions on the page, without FAQ rich results

- FAQ blocks under the tools stay retired (D-BIZ-65). A guide page may carry a short block of the bank queries people type, with `FAQPage` data that says word for word what the page shows (D-BIZ-85, 28-12-2026): it is there for AI answers and assistants, not for Google's old FAQ results. `npm run seo-guard` fails a page whose data says anything the reader cannot see.
- **Standard on every guide page:** an Answer Box in static HTML at the top, no paragraph over 75 words, that stands alone when quoted (skill `plain-finance-copy`), and static `<h2>` sections each answering one question. This is what Google's passage ranking and AI Mode quote; it is page content, not markup.
- **Allowed and encouraged:** short question-led HTML sections, each with its anchor (`#ltv-limits`, `#foir-and-emis`, `#gross-and-net`): the section answers one question a searcher types, in its first two sentences, from the page's own figures. Google ranks passages and AI Overviews quote them. No schema is added; they are part of the page, not a list at its foot.
- **The H2 names the topic as a report does** ("LTV limits by loan size", "FOIR and your other EMIs"), as D-UX-445 asks. **On a guide page alone, a short question may head a section** (D-UX-452, 20-12-2026): `<h2 data-qa>`, 12 words or fewer, in the `.astro` file, its answer in the first two sentences from the page's own figures. `npm run slop` fails any other question heading.

## Industry project reports: unblocked

**Rules from dated primary sources, prices from one baseline** (D-DATA-34): a statutory figure (RBI's LTV and WALR, PMEGP's O.M. of 07-12-2023 paras 9 and 30(iv), CGTMSE's slabs, PMFME's caps, the Income-tax Act 2025 for tax year 2026-27) comes only from a dated file in `engine/data/`; an industry price is one editable 2026 illustrative baseline, labelled for the reader to replace with local quotes. No 2016 toggle, and no page waits on the KVIC PDFs that return 404.

The 404 KVIC PDFs no longer block SEO3. **The shortlist's 15 flagship and 5 emerging industry pages ship on illustrative 2026 model cases** (D-BIZ-77, as the dairy page did): dairy (built) and seven more in Stage 2 (poultry farm, restaurant, hotel, garments, kirana, bakery, cold storage), the rest in Stage 3.

**PMEGP, as verified** (MoMSME O.M. PMEGP/UdhyamReg./01/2023 of 07-12-2023, read from `engine/data/pmegp-list.json`): dairy farming is allowed (para 30(iv), allowed (a)) and poultry is allowed, layers and broilers alike (para 30(iv), allowed (b)); other animal husbandry for meat, such as goats reared for meat, is on the negative list. Para 9 caps fixed capital at ₹3 lakh per full-time worker in plain areas and ₹4.50 lakh in hilly areas. Trading is allowed only in the areas para 4.1 names. A page reads these from the data file, never from prose.
- Each case is reviewed by Rahul as an underwriter and labelled on the page: "Illustrative 2026 model case (every figure editable; replace with your quotations)".
- Anchored to the current PMEGP, Mudra and CGTMSE norms in `engine/data/report.json`; a public model (NABARD, KVIC) gives only the cycle and the layout, cited for that alone.
- Every figure runs through the engine and is worked a second time in the page's test (CLAUDE.md 12, 15); each value in the case file carries its basis and date (CLAUDE.md 13).
- Businesses beyond the shortlist (SEO3b, SEO4) are parked to after March 2027.

## Hindi: five surgical pages, later

Not a Hindi twin of every page. **Five MSME pages in Hindi**: PMEGP, Mudra, CMA, DSCR and `/home-loan/`, each read by a human before it goes live, joined to its English page by `hreflang`. They run after checkout (P1d) and the core English Excel and sample pages ship (parked as SEO16 in `docs/SEO-TODO.md`). A translation with nothing added is one of Google's examples of scaled content, so each Hindi page carries the same engine-worked case, not a word-for-word copy.

## Who stands behind the figures, and privacy

**D-BIZ-82, 20-12-2026:** every page names its reviewer, "Rahul Sharma", linked to `/about/`; the NIBM bio and the `ProfilePage` and `Person` JSON-LD sit on `/about/` alone, named elsewhere by `@id`. No bank or employer anywhere; examples are named by type, never an invented name (D-UX-463; once Asha Traders, Kiran Packaging), never a real firm or a home address. `npm run seo-guard` fails a built page that breaks this.

- **Rahul Sharma's bio lives on `/about/` alone**: NIBM certified Credit Management Professional, 6+ years in credit management (`MAKER` in `site/src/site.ts`; D-BIZ-75). `/about/` carries the `ProfilePage` and `Person` JSON-LD; every other page names the reviewer and links to that `Person` by its `@id` (`/about/#rahul-sharma`), never repeating the bio. No bank, employer or certificate date anywhere (CLAUDE.md 19; D-BIZ-02, D-BIZ-07).
- **`/about/` says who operates the site and who reviews the calculations**: run by Neeti Pathak (`RUN_BY`, the Razorpay account holder), with Rahul Sharma reviewing the engine’s calculations; no firm is named (Rahul, 19-12-2026, D-BIZ-79). Done 19-12-2026; `tests/about-operator.test.ts` holds it.
- **No AdSense on any business-loan tool or guide page** (ADS3 parked). An advert for a rival service worth ₹5 a click can take a buyer worth ₹199 to ₹4,999.

## The rules every page keeps

1. **Every figure from the engine**, worked when the site is built, never typed and never by an AI, with a test against an independent second working (CLAUDE.md 12, 15).
2. **Dated primary sources** for every rule and rate, in `engine/data/` (CLAUDE.md 13): the Commercial Banks (Credit Facilities) Directions 2025 (already cited in `engine/data/`); the RBI's HFC Directions, added with their own dated entry when a page first relies on them; the RBI's weighted average lending rate from its press releases (8.45%, October 2026, press release 2026-2027/1602); the Income-tax Act 2025 and its "tax year" (Tax Year 2026-27), as `engine/data/tax.json` already writes them.
3. **No page under a bank's name**, in its address, title or headings (`docs/TRADEMARKS.md` rule 7).
4. **The thin-page check** (`npm run thin`) fails a page with too few values of its own, no prefilled tool, no source and date, or a paragraph repeated on another page.
5. **A page with no answer of its own** is not built, or carries `noindex`. Sign-in and team pages are `unlisted`: `noindex` and out of `sitemap.xml` (`/account/` and `/cases/`, 19-12-2026).
6. **The wizard test and walk-and-space** at 390 and 1440 px like any tool page (CLAUDE.md 25).

## Google's rules, and the five tests

Google: "Scaled content abuse is when many pages are generated for the primary purpose of manipulating search rankings and not helping users … no matter how it's created." Its doorway examples include "multiple … pages targeted at specific regions or cities that funnel users to one page". On AI: "using generative AI tools … to generate many pages without adding value for users may violate Google's spam policy on scaled content abuse." (developers.google.com/search/docs: spam policies, updated 28-08-2026; "Creating helpful, reliable, people-first content", 05-10-2026; "Using generative AI content", 01-10-2026.)

A page is made only when it passes all five:
1. **Its own data changes the answer**: values from a dated file that no other page has, and the tool on it opens with them, marked as an example to change.
2. **A working tool, not a funnel**: the calculator works on the page.
3. **The words come from the data**: headings, read-back and worked example from the page's own figures; no paragraph shared word for word beyond the footer.
4. **A hierarchy you can browse**: under its tool's hub, with a breadcrumb.
5. **Sourced and dated**: every figure shows its source and date.

## Measured, not guessed

- **Search Console weekly (SEO5)**: impressions, position and clicks per page and query, logged in `docs/seo/gsc-<date>.md`; the Indexing → Pages CSV once Rahul exports it. Linked to Google Ads so Keyword Planner shows our organic position.
- **Our own counts (SEO11, ANALYTICS1)**: search landing page, paper preview, checkout started, paid, downloaded; in D1, no cookie, nothing typed (UD1).
- **Keyword Planner** for demand, re-scored with each export; Semrush at most monthly.
- 30 days is the earliest a change shows; no page is moved on one week's data.

## Sources (in `docs/seo/`)

- **Demand:** Rahul's Keyword Planner exports, India: `keyword-planner-stats-2026-10-20a.csv` and `…b.csv` (1 Oct 2025 to 30 Sep 2026), `keyword-planner-stats-2026-12-16b.csv` (about 8,800 terms, 1 Dec 2025 to 30 Nov 2026, bank names written "a bank", D-BIZ-01); forecasts `keyword-planner-forecast-2026-10-20.csv` and `…-12-16.csv`.
- **What people type after a seed:** Google's autocomplete for India, `autocomplete-2026-10-20.txt`, `…-12-14.txt`, `…-12-16.txt` (`node scripts/seo-suggest.mjs`, seeds in `SEEDS.md`).
- **Search Console:** `gsc-2026-12-16.md` (before indexing), `gsc-2026-12-19.md` (first data).
- **Competitors:** `competitors-2026-12-17.md`, `strategy-2026-12-17.md` (finline, fincalculator, Semrush); `gaps-2026-12-18.md`.

**How to read the counts.** An account that has not run ads gets bands, not counts: 50 means 10 to 100 a month, 500 means 100 to 1,000, 5,000 means 1,000 to 10,000, 50,000 means 10,000 to 100,000. Keyword Planner folds close variants into one figure: "dscr formula", "debt service coverage ratio formula" and four more each show 50,000 with the same bids, so they are one search counted six times, never added.

**The ad forecast** (Rahul's export, 16-12-2026): ₹460 a day in January 2027 gives about 1,036 clicks for ₹14,260 at ₹13.76 a click. Ads wait for checkout (P1d); then an exact-match test on document terms only, ₹350 to ₹500 a day, never on brand names (`docs/TRADEMARKS.md` rule 10).

## The page types

| Type | Address | Archetype | State, 20-12-2026 (rows in `docs/SEO-TODO.md`) |
|---|---|---|---|
| T1 Tool pages | `/dscr/`, `/project-report/`, `/cma/`, `/estimate/`, `/projections/`, `/eligibility/`, `/repayment-schedule/`, `/home-loan/` | the tool, titled for its head term | built; `/project-report/` reads prefill figures from its address in Stage 0 (WB2) |
| T2 DSCR questions | `/dscr/<question>/` (8) | A2 | built; all 8 upgraded at once in Stage 0 (DSCR-WB); `/dscr/excel/` moves to A3 in Stage 1; four more spokes in Stage 3 |
| T3 Project report by business | `/project-report/<business>/` | A1 | dairy built; 7 in Stage 2, 12 in Stage 3; the rest parked |
| T4 Scheme pages | PMEGP, PMEGP list, Mudra, MSME loan, ODOP, PMFME, CGTMSE | A2 | built; the workbench on five of them in Stage 0 (WB2); Stand-Up India parked |
| T5 CMA questions | `/cma/<question>/` | A2, A3 | what it holds and working capital built; Excel and CC limit in Stage 1; the other spokes in Stage 3 |
| T6 Construction estimate | `/estimate/cost-per-sq-ft/`, the estimate for a loan | A2 | cost per sq ft built; the hub upgrade (HUB2) in Stage 3; the estimate's sample parked |
| T7, T8 Loan questions | break-even, EMI questions, eligibility questions | A2 | built where scored; the rest parked |
| T9 Projections | `/projections/<question>/` | A2 | balance sheet in Stage 1; provisional vs projected and CC renewal in Stage 2; three more in Stage 3 |
| Samples | `/samples/<paper>/` | A3 | project report and CMA data in Stage 1; construction estimate and DSCR parked |
| For buyers | `/for-cas/`, `/methodology/` | landing page; generated source list | Stage 0 (TRUST: SEO8, SEO10) |

## Not to build

- Amount and salary clones of any calculator (D-BIZ-72); per-city pages without a sourced band.
- Per-bank formats or pages ("<bank> cma data format"): `docs/TRADEMARKS.md` rule 7.
- Students' searches ("project report for mba", "ignou"), and US-only terms ("dscr mortgage", "heloc").
- Before April 2027: consumer loan waves (car, gold, personal, education), salary and tax clones, LRD, AdSense: parked in `docs/SEO-TODO.md`.

## The reading, offloaded (D-TECH-53)

Where Rahul runs Gemini on a long read: the session writes the prompt and the hosts, Rahul saves the answer as `docs/inbox/<row>-gemini.md`, each fact a quote with its address and date. Claude fetches only the quoted lines, checks every figure and about one in five of the rest, and marks each same, differs or unclear; only checked lines enter a dated data file. No figure, page text or code comes from Gemini unchecked.
