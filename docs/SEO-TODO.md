# SEO to-do, Q4 FY 2026-27: 102 days to 31 March 2027

Rewritten 19-12-2026 (D-BIZ-78) with `docs/SEO-PLAN.md`, from the first Search Console data (`docs/seo/gsc-2026-12-19.md`) and the buyer-intent score (`docs/seo/score-2026-12-19.md`). Every SEO row lives here, open, parked and done; `docs/TODO.md` holds none. SEO and reading the data come before every other row in the repo (D-BIZ-67). One row a session, in this order; the order of 17-12-2026 and its rows are in git history.

## Active priority order (weeks 1 to 14)

| Order | Weeks | Row | What Rahul gets | Size, effort, model | Plan; skills |
|---|---|---|---|---|---|
| 1 | 1, then weekly | **SEO5** Ground truth, weekly | ~~`/account/` out of `sitemap.xml` (`unlisted`: `noindex`, still on the menu and `/site-map/`) and the two homepage hero fixes ("sanction a loan", "in a few minutes")~~ done 19-12-2026 in this rewrite. Left: add the Indexing → Pages CSV once Rahul exports it (indexed, not indexed and Google's reason, per address); then each week a dated `docs/seo/gsc-<date>.md` from the Performance exports (pages, queries, devices, countries), with what moved | S, medium, Opus | `docs/seo/gsc-2026-12-19.md`; seo-ai-visibility |
| 2 | 1 to 2 | **SEO11 + ANALYTICS1** The funnel, counted | Cookie-free counts in D1 (UD1): landed from a search engine (referrer host and landing page, never the query), paper preview opened, checkout started, paid, downloaded. Then a private page for Rahul, refreshed daily: search landings by page beside Search Console's clicks, where people stop in each tool, phone against desktop; the `researcher` agent turns each week into ranked findings | M, high, Opus | D-TECH-37, D-TECH-38; `docs/TODO.md` ANALYTICS1 |
| 3 | 2 to 3 | **SEO10** `/methodology/` + **SEO8** `/for-cas/` | `/methodology/`: the engine, every rule's data file with its source and date, generated from `engine/data/` (never typed), how each figure is worked twice; every guide links to it. `/for-cas/` for CAs, GST practitioners and DSAs: the CMA read from an audited PDF and confirmed by the user, client data kept in the browser, editable Excel and Word, the firm's name and logo on every paper, the ₹4,999 a year Pro plan from `price.json`, one client walked through on Rahul's fictional case. Claims only what the site does today | M, high, Opus | brief-first, show-dont-tell, walk-and-space, no-slop, money-maths-checks |
| 4 | 3 to 4 | **SEO9** Readable samples | `/samples/` as pages: the project report, CMA, DSCR statement and construction estimate, each a page with its first tables in HTML and the PDF preview; only Rahul's fictional cases (CLAUDE.md 15). The specimen (`/project-report/specimen/`, "project report format for bank loan" 5,000, score 30,000) links in | M, high, Opus | lender-documents, show-dont-tell; `scripts/thin.mjs` |
| 5 | 4 to 6 | **SEO2d-Excel** The Excel and CMA pages first | `/cma/excel/`, `/project-report/excel/`, `/dscr/excel/` with its downloadable workbook ("dscr worksheet" at 11.0 and "dscr calculator excel" at 64.0 already land there), `/repayment-schedule/excel/`, `/cma/cc-limit/`, `/cma/term-loan/`, `/cma/trading-or-manufacturing/`; each a worked case with the paper's own Excel copy | L, high, Opus | `docs/SEO-PLAN.md`; lender-documents, no-slop, show-dont-tell, money-maths-checks |
| 6 | by mid-January | **P1d** coordination (the row is in `docs/TODO.md`) | Checkout live by mid-January 2027, so the pages above can sell; plus a light prompt after a download ("Did the bank accept it? What was missing?"), one tap, stored with the paper's counts | note only here | `docs/TODO.md` P1d |
| 7 | 6 to 9 | **SEO3-Core** Ten industry project reports | Poultry, dairy (built, DAIRY2), restaurant, kirana, flour mill, medical store, garments, bakery, hotel, cloud kitchen: each on an illustrative 2026 model case reviewed by Rahul, labelled "Illustrative 2026 model case (every figure editable; replace with your quotations)", anchored to PMEGP, Mudra and CGTMSE norms in `report.json`; machinery in `engine/businesses.ts`, worked by hand in `tests/businesses.test.ts`. No KVIC PDF needed (D-BIZ-77) | L, high, Opus | D-BIZ-76, D-BIZ-77; no-slop, show-dont-tell, money-maths-checks, loan-cash-model |
| 8 | 9 to 10 | **HUB2** Hub upgrades | `/estimate/cost-per-sq-ft/` and `/cma/working-capital/` as interactive hubs with quick-answer tables in the HTML, modelled on `/home-loan/` (D-BIZ-72): cities × finishes for the cost; turnover × method (turnover against stock and debtors, MPBF) for working capital | M, high, Opus | show-dont-tell, walk-and-space, money-maths-checks |
| 9 | 10 to 12 | **SEO18** Widgets + **SEO14** Films | An embeddable DSCR and construction cost widget for CAs, DSAs and civil engineers, worked by our engine, with a plain attribution link back; a page that gives the code. Then the YouTube walkthroughs embedded on their tool pages with `VideoObject` | M, medium, Opus | frontend-design, film-craft |
| 10 | 12 to 14 | **SEO16-Surgical** Five Hindi pages + **TAX1** Tax for borrowers | Hindi: PMEGP, Mudra, CMA, DSCR and `/home-loan/`, each read by a human before it goes live, with `hreflang`. Tax for borrowers: ITR-4 and presumptive income (section 58 of the Income-tax Act 2025; the 1961 Act's sections 44AD and 44ADA) turned into the income a bank counts for a loan, in Income-tax Act 2025 terms (tax year), worked by the engine from `engine/data/tax.json` | M, high, Opus | money-maths-checks, no-slop |
| monthly | | **SEO24** What an AI answer says | The same eight questions put to ChatGPT, Perplexity, Gemini and Claude; who is named and which sources are cited, in `docs/seo/ai-answers-<date>.md`; never a score | S, low, Sonnet | seo-ai-visibility |

**Ride-alongs, done inside the rows above when they touch a page** (not rows of their own): share cards from each page's case (was SEO21); `lastmod` from git, IndexNow, crawlers named in `robots.txt` (was SEO22); links between guides drawn from each case's facts (was SEO23); question-led sections with anchors for passage ranking, their H2 a statement, never a question (D-UX-445; `docs/SEO-PLAN.md`).

## Parked (post-March 2027 backlog)

| Row | Why parked |
|---|---|
| SEO15 The 45-page home loan rollout | Superseded and closed: one calculator at `/home-loan/` with quick-answer tables (D-BIZ-72) |
| EDU1 Education loan in the eligibility engine | Consumer loan; intent 0.2, winnability 0.3 |
| SEO17 Car, gold, personal and education loan waves | Bank and aggregator head terms; Search Console puts retail EMI at pages 7 to 9 |
| SEO19 (with FINSIGHT1) Salary and tax clones for salaried people | Consumer volume, not our buyer; TAX1 keeps the borrower's side of tax |
| SEO4 Businesses 11 to 60 | After the ten flagship pages show what ranks |
| SEO13 LRD eligibility | In no export |
| ADS3 AdSense | Never on a business-loan tool or guide page: a rival's ₹5 advert can take a ₹199 to ₹4,999 buyer |
| SEO3b The other 19 businesses of the first 30 | As SEO4 |

## Rahul's own to-dos (no code)

Each week, from week 1:
- **Search Console:** the Performance exports (Pages, Queries, Devices, Countries) into `docs/seo/`; this week also **Indexing → Pages, Export CSV** as `gsc-pages-<date>.csv`. Link Search Console to Google Ads (Tools, Linked accounts) so Keyword Planner shows our position.
- **Beta outreach:** 30 to 50 CAs and DSAs over the quarter (about 4 a week): the tool on their own client's case, free while in beta, asking what the bank sent back.
- **One worked-case post a week**, 4 a month, on CAclubindia, TaxGuru and LinkedIn: a fictional case through the tool, never a bank's material (CLAUDE.md 19).
- **One short YouTube demo a week**, 4 in all to start (DSCR, CMA, project report, construction estimate); the channel and LinkedIn page then go into `Organization` `sameAs`.
- **After checkout goes live:** a Google Search Ads test, exact match on document terms only ("project report for bank loan", "cma data format in excel", "dscr calculator excel"), ₹350 to ₹500 a day, never a brand name.

Once:
- Say which name operates the site on `/about/`, Contact and the terms: Tripadi International, or the present wording (no firm named; Neeti Pathak runs it as the Razorpay account holder, 13-12-2026). Law and money, so yours.
- Review each illustrative 2026 model case before its SEO3-Core page goes live.

## Not to do

- `FAQPage` markup or FAQ blocks under the tools (D-BIZ-65). Question-led sections in the page are fine, under a heading that is not a question (D-UX-445).
- Amount or salary clones of a calculator (D-BIZ-72); per-bank pages; new addresses for live pages.
- "No AI-hallucinated math" or any trust line beside a result.
- Cloudflare Web Analytics or GA4: counting stays ours, in D1, with no cookie.
- AdSense on any business-loan page.

## Questions for Rahul

1. **The operator on About** (above): Tripadi International or the present wording.
2. **fastlegal.in**: read its sitemap and titles in SEO9 or SEO2d-Excel, as finline was read on 17-12-2026? *Recommended:* yes, in SEO9, a fetcher errand.

## Done

| Row | Date | What Rahul got |
|---|---|---|
| SEO-RESET | 19-12-2026 | This plan and order; the buyer-intent score; the first Search Console log; `/account/` unlisted; the two hero fixes |
| DAIRY2 | 19-12-2026 | The dairy page on one illustrative 2026 baseline (D-BIZ-77); SEO3's first page |
| SEO17 + HLP1 to HLP3 | 18 and 19-12-2026 | One home loan calculator at `/home-loan/` with quick-answer tables (D-BIZ-72) |
| SEO2c | 17-12-2026 | Prepayment, EMI or equal principal, cost per sq ft, LAP eligibility, eligibility by salary, what CMA data holds |
| SEO2b | 16-12-2026 | Break-even, business loan EMI, working capital, CGTMSE; scheme lines on PMEGP and Mudra |
| SEO2b+ | 14-12-2026 | Term loan EMI, the specimen retitled, PMEGP report and list, Mudra, MSME loan, PMFME, ODOP |
| SEO2a | 14-12-2026 | The 8 DSCR guides, the template, the thin-page check, the tools retitled |
| SEO7, SEO6, SEO0 | 14-12-2026 | Search words in the tool headings; `llms.txt` and structured data; the first score |

Each done row's detail is in git history (`git log -- docs/SEO-PLAN.md docs/SEO-TODO.md`) and in `docs/HANDOFF.md`'s history.
