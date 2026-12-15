# SEO to-do, from the outside blueprint (14-12-2026)

The source: "Arthaganit: Upgraded SEO Strategy & Implementation Blueprint" (outside review, 14-12-2026), read against the live site and this repo on the same day. SEO was paused (D-BIZ-61); Rahul lifted the pause on 14-12-2026 (D-BIZ-64): the open rows run one at a time, HUB1 retired (D-BIZ-65), SEO6 first. Every SEO row lives here, open and done; `docs/TODO.md` holds none (moved 14-12-2026, Rahul: "Move all seo rows from todo list to seo-todo list"). The plan behind them is `docs/SEO-PLAN.md`.

## What the blueprint gets right, and what it gets wrong

Checked on the live site (curl of 11 pages, `robots.txt`, `llms.txt`) and in the repo, 14-12-2026.

| Blueprint says | What is true today | So |
|---|---|---|
| Titles hide the search ("CMA data - Arthaganit") | Stale. SEO2a retuned all seven: "DSCR calculator: year-wise DSCR for a term loan", "CMA data format for a bank loan, Forms I to VI" and so on | No new titles. But the H1s are still the warm questions ("Can your business repay the loan?") and so are the descriptions: SEO7 |
| Change slugs to `/dscr-calculator/` etc. | It says keep the short ones too | Keep every live address |
| Personal Gmail on Contact | Stale. `support@arthaganit.com` since 13-12-2026 (`site/src/site.ts`) | Done |
| GA4 would break "the tools set no cookies" | GA4 was never planned. Counting is our own, in D1, with no cookie (UD1) | Keep it. Cloudflare Web Analytics loads a script from another host, which the smoke check fails: not used. SEO11 adds the few missing events |
| Scheme pages: Mudra, PMEGP, CGTMSE, CC limit, LRD | Mudra, PMEGP, PMEGP list, MSME loan, PMFME, ODOP built (SEO2b+). CC limit is in SEO2b. CGTMSE scored 25 in SEO0, waits on demand (SEO4) | Only LRD is new: SEO13 |
| Generic explainers lose to AI answers; FAQs under each tool | Rahul, 14-12-2026: Google has retired FAQ-based SEO | Not doing: no FAQs under the tools; HUB1 retired (D-BIZ-65) |
| Samples as their own pages | `/project-report/specimen/` exists; `/samples/` serves PDFs and pictures only, no page | SEO9 |
| Free papers carry "Calculated at arthaganit.com" | Done: "Made with Arthaganit" on free papers, dropped for plan holders (SUBS8) | Done |
| `Organization`, `WebSite`, `SoftwareApplication`, `BreadcrumbList` | Done in SEO6: the home carries `Organization` and `WebSite`; each tool page its `WebApplication` with `offers` and a `BreadcrumbList`; guides their own `BreadcrumbList`; `/llms.txt` written at each build | SEO6 done |
| Write for CAs, DSAs: `/for-cas/` | Nothing aims at them, though `/clients/` and the Pro and Enterprise plans (SUBS8) are for them | SEO8 |
| Named author and reviewer, `/methodology/` | No method page; About names no person | SEO10, with Rahul's question 2 |
| No AdSense on business pages | One ad slot on each guide page (ADS2); plans drop ads (SUBS8) | Rahul's question 1 |
| Trust line "No AI-hallucinated math" beside results | Reads as slop and as a disclaimer on a tool (CLAUDE.md 18). Each figure already shows its source and date | Not doing |
| FAQ rich results retired by Google in May 2026; a YouTube channel `@ArthaGanit` takes the brand search | Rahul confirms the FAQ part (14-12-2026, D-BIZ-65); the YouTube channel not checked | FAQs not built; the channel checked in SEO5 |
| Volumes, prices (₹235 to ₹589) | Not taken: prices come only from `engine/data/price.json` | |

## The rows, in order

| Row | What Rahul gets | Size, effort, model | Plan; skills |
|---|---|---|---|
| SEO5 Ground truth | Search Console (Domain property) and Bing Webmaster Tools (import from Search Console) set up by Rahul from `docs/OWNER.md`; then a session reads which pages Google has indexed and for what queries, and writes it into `docs/seo/` as a dated file. Checks the two unverified claims above. Every later row is re-ordered by this data | S, medium, Opus | `docs/OWNER.md` "AdSense: ready to apply" steps 1 and 2; seo-ai-visibility |
| SEO8 For accountants | `/for-cas/`: store a client's books once, every tool filled from them, the firm's name and logo on every paper, the Pro and Enterprise plans from `price.json`, one real client walked through on Rahul's fictional case. Linked from the home and `/clients/`. Claims only what the site does today | M, high, Opus | brief-first, show-dont-tell, walk-and-space, no-slop |
| SEO9 Samples you can read | `/samples/` as a page: each fictional specimen (project report, CMA, DSCR, estimate) gets its own page with its first tables in HTML and the PDF to download; only Rahul's fictional cases (CLAUDE.md 15) | M, high, Opus | lender-documents, show-dont-tell; `scripts/thin.mjs` |
| SEO10 How the numbers are made | `/methodology/`: the engine, every rule's data file with its source and date (generated from `engine/data/`, never typed), how each figure is worked twice in the tests; About says who runs the site as Rahul decides (question 2) | M, high, Opus | money-maths-checks, no-slop |
| SEO11 Counting the path | Add to UD1's own counting the few steps it lacks: landed from a search engine (referrer host only), paper preview opened, checkout started, paid; no cookie, nothing typed. Feeds ANALYTICS1 | S, medium, Opus | `docs/DECISIONS.md` D-TECH-37, D-TECH-38 |
| SEO12 Construction cost by city, as a table | `/estimate/cost-per-sq-ft/`: the cities' sourced cost bands from `engine/data/architect.json`, each with its source and date, the estimate opened for the city picked. A page others can cite. Only sourced cities | S, high, Opus | `docs/SEO-PLAN.md` T6; money-maths-checks |
| SEO13 LRD eligibility | `/eligibility/lease-rental-discounting/`, under SEO-PLAN's five tests: one fictional case through the eligibility engine, the rent rules from a dated data file. Only if SEO5 or a fresh export shows the demand; the eligibility engine must already handle rent (check first) | S, high, Opus | `docs/SEO-PLAN.md` T8; money-maths-checks |
| SEO14 Films on the tool pages | Each tool's film embedded on its page with `VideoObject`, once the film rows have made them; the same films on an official Arthaganit YouTube channel (Rahul's) | S, medium, Opus | film-craft |
| SEO2b (second by SEO0's numbers) | The 500-band pages, then the rest, in SEO0's order (`docs/SEO-PLAN.md` "The cut", rows 8 to 16): the DSCR case's Excel copy on `/dscr/excel/`, break-even (`/break-even/`, moved up from SEO4), project report in Excel (new), CMA data format in Excel, house construction loan EMI (moved up from SEO4), house construction cost in Bengaluru, what CMA data holds, the three CMA questions at 50; then the 14 pages the export never measured, in order of Google's live suggestions (repayment schedule in Excel, eligibility by salary, loan against property eligibility, moratorium, Delhi NCR, FOIR, Chennai, Hyderabad, prepayment, Pune, co-applicant, EMI or equal principal, Mumbai, near retirement). Same template and `npm run thin`; break-even needs a small engine entry point on `engine/report.ts`'s own sum | L, high, Opus | `docs/SEO-PLAN.md`; no-slop, show-dont-tell, money-maths-checks |
| SEO3 (waits on Rahul's KVIC and NABARD model PDFs) | The first 30 pages by business (T3), each from a checked model case in `engine/data/businesses/`, in SEO0's order: poultry farm (500), then hotel, restaurant, flour mill, medical store, photo studio, xerox, tent house, boutique, cafe, fabrication, garments, oil mill (band 50), then the 16 the export never measured, dairy farm among them, by live suggestions. A business without a checked case is skipped | L, high, Opus | `docs/SEO-PLAN.md` T3 and tradeoff 1; no-slop, show-dont-tell, money-maths-checks |
| SEO4 (after SEO3) | T3 to about 60 businesses; CGTMSE and Stand-Up India pages only if a fresh export shows demand (SEO0 scored CGTMSE 25 and could not measure Stand-Up India) | L, high, Opus | `docs/SEO-PLAN.md`; no-slop, show-dont-tell |
| ADS3 | Google's own security policy on guide pages before ads show (ADS2, D-TECH-146): a Pages Function on the guide pages alone (`_routes.json`) that puts a fresh nonce on every script and sends AdSense's strict policy (help 16283098: `script-src 'nonce-…' 'strict-dynamic' https:`, `object-src 'none'`, `base-uri 'none'`), replacing the per-page rules in `_headers` (100 at most); tried on a preview with `ADS_TEST=1` before Rahul's ad unit ID goes in | S, high, Opus | `site/csp.mjs`, `docs/GOTCHAS.md` ADS2 |

## Rahul's own to-dos (no code)

- Send the KVIC and NABARD model project report PDFs (SEO3).
- When you can: a fresh Keyword Planner export of the seeds in `docs/seo/SEEDS.md`, saved as `docs/seo/keyword-planner-stats-<date>.csv`; it measures the 17 pages and 16 businesses SEO0 could not score, and the next SEO row re-runs the score with it.
- AdSense: Search Console, the sitemap, your publisher ID, then apply: the steps are in `docs/OWNER.md`, "AdSense: ready to apply" (ADS2).
- Search Console and Bing Webmaster Tools (SEO5).
- An official YouTube channel and LinkedIn page, named in `Organization` `sameAs` once they exist.
- Posts where accountants read (CAclubindia, TaxGuru, LinkedIn): a worked case and the tool, never a bank's material (CLAUDE.md 19).

## Not to do

- FAQs under the tools, or FAQ blocks for search: Rahul, 14-12-2026, "Remove faq under each tool and retire hub1. Google has retired faq based seo" (D-BIZ-65). HUB1 is retired; none was ever merged.
- New addresses for live pages, or per-bank pages (`docs/SEO-PLAN.md` "Not to build").
- Scheme pages in bulk; CGTMSE and Stand-Up India only on demand (SEO4).
- "No AI-hallucinated math" or any trust line beside a result.
- Cloudflare Web Analytics or GA4.

## Questions for Rahul (money, law, the name)

1. **Ads.** The blueprint says ads on pages that sell a paper lose more than they earn: an advert for a rival service can take a buyer worth hundreds for a click worth a few rupees. *Recommended:* no ads on any tool page (none today) and none on the guide pages that open a paid paper; keep ADS3 paused until Search Console shows which guides bring readers who never buy.
2. **A named person.** Google and borrowers trust a page more when a named person stands behind it. Naming you on About or `/methodology/` touches your employer (D-BIZ-01, D-BIZ-02). *Recommended:* name the firm that runs the site and show the method in full; name a person only on your word.
3. **The pause.** Lifted 14-12-2026 (D-BIZ-64); HUB1 retired (D-BIZ-65): SEO5 (once Search Console is set up), then SEO6 and SEO7, then the rest above, merged with SEO2b by SEO5's data.

## Done

| Row | What Rahul got | Size, effort, model | Plan file; skills |
|---|---|---|---|
| ~~SEO7~~ done (14-12-2026) | On the seven tools and the home: a short line naming the tool in search words above the human question ("DSCR calculator" over "Can your business repay the loan?"); the home page's H1 says what the site makes; each description opens with what the tool makes, not the question. Rahul reviews the words by eye Made: a small line in search words inside each tool's h1, over its question (`search` in `site/src/tool-cards.ts`, words from the keyword data in `docs/seo/`; `ToolTitle` in `site/src/fields.tsx`): DSCR calculator; CMA data format for a bank loan; Project report for a bank loan; House construction cost calculator; Projected balance sheet for a bank loan; Loan eligibility calculator; EMI calculator and repayment schedule. The project report, projections and schedule, which had a name and no question, now ask their home tile's question. The eight descriptions open with what the page makes (the tools' `WebApplication` reads them, so SEO6's markup follows). The home h1 is Rahul's own line from HOME7 and already says what the site makes: kept as it is | S, high, Opus | writer agent; no-slop, show-dont-tell |
| ~~SEO6~~ done (14-12-2026; D-BIZ-66) | `/llms.txt` (what each tool makes, who it is for, prices read from `price.json` at build, contact); `Organization` and `WebSite` on the home page; `offers` on each tool's `WebApplication` from `price.json` (free to work, the paper's price); `BreadcrumbList` on the tool pages; `robots.txt` stays open to all crawlers. Made: `/llms.txt` written at each build (`site/src/pages/llms.txt.ts` over `site/src/seo.ts`): the seven tools with their lines from `site.ts`, every guide page, the six sample PDFs, the prices and plans from `price.json` (free today while `live` is false), the contact address; `Organization` and `WebSite` on the home; each tool's `WebApplication` with `offers` (one free offer while downloads are free; the document's price, by level for the report, joins once `live` is true, with no code change) and a `BreadcrumbList` (Home, then the tool); the site map leaves out files that are not pages; `robots.txt` unchanged, open to all. Tests: `tests/seo.test.ts` | S, medium, Opus | `site/src/Base.astro`, `site/sitemap.mjs`; seo-ai-visibility, lender-documents (prices) |
| ~~SEO2a~~ done (14-12-2026; D-BIZ-57; `docs/SEO-PLAN.md` "What SEO2 builds") | The 8 DSCR question pages at `/dscr/<slug>/` (`site/src/pages/dscr/[guide].astro` over `site/src/guide/dscr-guides.ts`, cases in `site/src/guide/cases.ts`, figures from `engine/guide.ts`, worked again by hand in `tests/hand-dscr.ts`), each with its case, statement, sheet, a live calculator prefilled with the case (`GuideCalc.tsx`), a dated source, breadcrumbs and a hub list on `/dscr/`; `npm run thin` in CI (`scripts/thin.mjs`); the seven tool pages with search titles, canonicals and `WebApplication` data; the plan refreshed for seven tools | L, high, Opus | done |
| ~~SEO0~~ done (14-12-2026; `docs/SEO-PLAN.md` "The cut, from the numbers", `docs/seo/score-2026-12-14.md`) (Rahul, 14-12-2026: "well researched and decision should be data based") | The guide pages chosen by what people search, with numbers: a fresh Keyword Planner export (Rahul's, from his Google Ads account: the seed list in `docs/seo/SEEDS.md`) and Google's suggestions for each seed; each candidate page scored by monthly searches, competition and fit to a tool, the cut written into `docs/SEO-PLAN.md` with its figures, and SEO2b, SEO3 and SEO4 re-ordered from it. From the 20-10-2026 export: "dscr formula" 50,000 a month, "home loan eligibility calculator" 50,000, "pmegp project report" 5,000, "pmegp project list" 5,000, "mudra loan project report" 500, "cma report format in excel" 500, "dscr formula excel" 500, "project report excel format for bank loan" 500; ODOP and PMFME were not in it | S, high, Opus | `docs/SEO-PLAN.md`, `docs/seo/`; no-slop |
| ~~SEO2b+~~ done (14-12-2026; `docs/SEO-PLAN.md` "What SEO2 builds from this") (Rahul, 14-12-2026; first by SEO0's numbers) | The 5,000-band pages and the scheme pages, in SEO0's order (`docs/SEO-PLAN.md` "The cut", rows 1 to 7): term loan EMI (`/repayment-schedule/term-loan-emi/`, "term loan emi calculator" 5,000), the specimen retitled for "project report format for bank loan" (5,000; title, line and lead only), PMEGP project report (5,000) and the PMEGP project list (5,000; the activities and their PMEGP fit), Mudra project report (500; its four tiers are in `report.json`), project report for an MSME loan (500), then ODOP and PMFME from ODOP1's data file (not in the export; the most live suggestions of any page). Each through SEO2a's template and `npm run thin` (add each hub to `HUBS` in `scripts/thin.mjs` and a group to `site-map.astro`), with a worked case from the engine and a hub list on its tool's page. If Rahul's fresh export has come, re-run `node scripts/seo-score.mjs` first | M, high, Opus | `docs/SEO-PLAN.md`; no-slop, show-dont-tell, money-maths-checks |

## Competitor: fincalculator.in (read 14-12-2026)

**A partial competitor: for search, not for the paper.** 709 addresses in its sitemap, 92 calculators, every one also in Hindi under `/hi/` (296 pages). Mostly personal money: salary, tax, SIP, FD, PPF, retirement, EMI (40 pages such as "50 lakh home loan EMI" and one per city), kids' lessons, open APIs.

Where it meets us: `/dscr-calculator` (one year, one loan, against 1.25), `/working-capital-calculator` (current ratio, quick ratio, cash cycle), `/break-even-calculator`, `/home-loan-eligibility` (FOIR), `/loan-prepayment-calculator`. These go after the same searches as our DSCR, eligibility and SEO2b's break-even page.

Where it does not: no project report, no CMA data, no projections, no construction estimate, no year-wise DSCR, no moratorium, no papers to hand a bank, nothing paid, no accountant's workspace.

What it does well that we lack: an `llms.txt` and a `robots.txt` that names each AI crawler; a named builder and a named reviewer with their real credentials and limits ("not a chartered accountant"); a short "formula, with your numbers" and FAQs under every calculator; Hindi on every page. The first two are SEO6 and SEO10 (HUB1 retired, D-BIZ-65). Hindi stays later (`docs/SEO-PLAN.md` tradeoff 2).
