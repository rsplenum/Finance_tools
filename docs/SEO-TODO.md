# SEO to-do, from the outside blueprint (14-12-2026)

The source: "Arthaganit: Upgraded SEO Strategy & Implementation Blueprint" (outside review, 14-12-2026), read against the live site and this repo on the same day. SEO is paused (D-BIZ-61): nothing here starts until Rahul lifts the pause, and HUB1 still comes first. These rows sit beside SEO2b, SEO3, SEO4 and ADS3 in `docs/TODO.md` "Paused: SEO" and `docs/SEO-PLAN.md`; they do not replace them.

## What the blueprint gets right, and what it gets wrong

Checked on the live site (curl of 11 pages, `robots.txt`, `llms.txt`) and in the repo, 14-12-2026.

| Blueprint says | What is true today | So |
|---|---|---|
| Titles hide the search ("CMA data - Arthaganit") | Stale. SEO2a retuned all seven: "DSCR calculator: year-wise DSCR for a term loan", "CMA data format for a bank loan, Forms I to VI" and so on | No new titles. But the H1s are still the warm questions ("Can your business repay the loan?") and so are the descriptions: SEO7 |
| Change slugs to `/dscr-calculator/` etc. | It says keep the short ones too | Keep every live address |
| Personal Gmail on Contact | Stale. `support@arthaganit.com` since 13-12-2026 (`site/src/site.ts`) | Done |
| GA4 would break "the tools set no cookies" | GA4 was never planned. Counting is our own, in D1, with no cookie (UD1) | Keep it. Cloudflare Web Analytics loads a script from another host, which the smoke check fails: not used. SEO11 adds the few missing events |
| Scheme pages: Mudra, PMEGP, CGTMSE, CC limit, LRD | Mudra, PMEGP, PMEGP list, MSME loan, PMFME, ODOP built (SEO2b+). CC limit is in SEO2b. CGTMSE scored 25 in SEO0, waits on demand (SEO4) | Only LRD is new: SEO13 |
| Generic explainers lose to AI answers; FAQs under each tool | Matches Rahul's own note (HUB1): the guides run to about 20 printed pages, too long | Folded into HUB1 |
| Samples as their own pages | `/project-report/specimen/` exists; `/samples/` serves PDFs and pictures only, no page | SEO9 |
| Free papers carry "Calculated at arthaganit.com" | Done: "Made with Arthaganit" on free papers, dropped for plan holders (SUBS8) | Done |
| `Organization`, `WebSite`, `SoftwareApplication`, `BreadcrumbList` | Tool pages carry `Organization` and `WebApplication`; guides carry `BreadcrumbList`. The home page carries none. No `llms.txt` (404) | SEO6 |
| Write for CAs, DSAs: `/for-cas/` | Nothing aims at them, though `/clients/` and the Pro and Enterprise plans (SUBS8) are for them | SEO8 |
| Named author and reviewer, `/methodology/` | No method page; About names no person | SEO10, with Rahul's question 2 |
| No AdSense on business pages | One ad slot on each guide page (ADS2); plans drop ads (SUBS8) | Rahul's question 1 |
| Trust line "No AI-hallucinated math" beside results | Reads as slop and as a disclaimer on a tool (CLAUDE.md 18). Each figure already shows its source and date | Not doing |
| FAQ rich results retired by Google in May 2026; a YouTube channel `@ArthaGanit` takes the brand search | Not checked: no source given, and neither changes a row. FAQs are for readers either way | Check in SEO5 |
| Volumes, prices (₹235 to ₹589) | Not taken: prices come only from `engine/data/price.json` | |

## The rows, in order

| Row | What Rahul gets | Size, effort, model | Plan; skills |
|---|---|---|---|
| HUB1 (already in TODO.md, first) | As written there. Add from the blueprint: 5 or 6 questions under each tool, one worked figure from the engine in an answer where it helps, no reliance on FAQ rich results; the three lender-rule notes the blueprint asks for (DSCR in a moratorium, how the business's form changes tax and DSCR, the reconciliation checks a bank runs) become answers here, not long pages | as in TODO.md | as in TODO.md |
| SEO5 Ground truth | Search Console (Domain property) and Bing Webmaster Tools (import from Search Console) set up by Rahul from `docs/OWNER.md`; then a session reads which pages Google has indexed and for what queries, and writes it into `docs/seo/` as a dated file. Checks the two unverified claims above. Every later row is re-ordered by this data | S, medium, Opus | `docs/OWNER.md` "AdSense: ready to apply" steps 1 and 2; seo-ai-visibility |
| SEO6 Machine-readable basics | `/llms.txt` (what each tool makes, who it is for, prices read from `price.json` at build, contact); `Organization` and `WebSite` on the home page; `offers` on each tool's `WebApplication` from `price.json` (free to work, the paper's price); `BreadcrumbList` on the tool pages; `robots.txt` stays open to all crawlers | S, medium, Opus | `site/src/Base.astro`, `site/sitemap.mjs`; seo-ai-visibility, lender-documents (prices) |
| SEO7 Headings and descriptions | On the seven tools and the home: a short line naming the tool in search words above the human question ("DSCR calculator" over "Can your business repay the loan?"); the home page's H1 says what the site makes; each description opens with what the tool makes, not the question. Rahul reviews the words by eye | S, high, Opus | writer agent; no-slop, show-dont-tell |
| SEO8 For accountants | `/for-cas/`: store a client's books once, every tool filled from them, the firm's name and logo on every paper, the Pro and Enterprise plans from `price.json`, one real client walked through on Rahul's fictional case. Linked from the home and `/clients/`. Claims only what the site does today | M, high, Opus | brief-first, show-dont-tell, walk-and-space, no-slop |
| SEO9 Samples you can read | `/samples/` as a page: each fictional specimen (project report, CMA, DSCR, estimate) gets its own page with its first tables in HTML and the PDF to download; only Rahul's fictional cases (CLAUDE.md 15) | M, high, Opus | lender-documents, show-dont-tell; `scripts/thin.mjs` |
| SEO10 How the numbers are made | `/methodology/`: the engine, every rule's data file with its source and date (generated from `engine/data/`, never typed), how each figure is worked twice in the tests; About says who runs the site as Rahul decides (question 2) | M, high, Opus | money-maths-checks, no-slop |
| SEO11 Counting the path | Add to UD1's own counting the few steps it lacks: landed from a search engine (referrer host only), paper preview opened, checkout started, paid; no cookie, nothing typed. Feeds ANALYTICS1 | S, medium, Opus | `docs/DECISIONS.md` D-TECH-37, D-TECH-38 |
| SEO12 Construction cost by city, as a table | `/estimate/cost-per-sq-ft/`: the cities' sourced cost bands from `engine/data/architect.json`, each with its source and date, the estimate opened for the city picked. A page others can cite. Only sourced cities | S, high, Opus | `docs/SEO-PLAN.md` T6; money-maths-checks |
| SEO13 LRD eligibility | `/eligibility/lease-rental-discounting/`, under SEO-PLAN's five tests: one fictional case through the eligibility engine, the rent rules from a dated data file. Only if SEO5 or a fresh export shows the demand; the eligibility engine must already handle rent (check first) | S, high, Opus | `docs/SEO-PLAN.md` T8; money-maths-checks |
| SEO14 Films on the tool pages | Each tool's film embedded on its page with `VideoObject`, once the film rows have made them; the same films on an official Arthaganit YouTube channel (Rahul's) | S, medium, Opus | film-craft |

## Rahul's own to-dos (no code)

- Search Console and Bing Webmaster Tools (SEO5).
- An official YouTube channel and LinkedIn page, named in `Organization` `sameAs` once they exist.
- Posts where accountants read (CAclubindia, TaxGuru, LinkedIn): a worked case and the tool, never a bank's material (CLAUDE.md 19).

## Not to do

- New addresses for live pages, or per-bank pages (`docs/SEO-PLAN.md` "Not to build").
- Scheme pages in bulk; CGTMSE and Stand-Up India only on demand (SEO4).
- "No AI-hallucinated math" or any trust line beside a result.
- Cloudflare Web Analytics or GA4.

## Questions for Rahul (money, law, the name)

1. **Ads.** The blueprint says ads on pages that sell a paper lose more than they earn: an advert for a rival service can take a buyer worth hundreds for a click worth a few rupees. *Recommended:* no ads on any tool page (none today) and none on the guide pages that open a paid paper; keep ADS3 paused until Search Console shows which guides bring readers who never buy.
2. **A named person.** Google and borrowers trust a page more when a named person stands behind it. Naming you on About or `/methodology/` touches your employer (D-BIZ-01, D-BIZ-02). *Recommended:* name the firm that runs the site and show the method in full; name a person only on your word.
3. **The pause.** When you lift it: HUB1, then SEO5, then SEO6 and SEO7, then the rest above, merged with SEO2b by SEO5's data.

## Competitor: fincalculator.in (read 14-12-2026)

**A partial competitor: for search, not for the paper.** 709 addresses in its sitemap, 92 calculators, every one also in Hindi under `/hi/` (296 pages). Mostly personal money: salary, tax, SIP, FD, PPF, retirement, EMI (40 pages such as "50 lakh home loan EMI" and one per city), kids' lessons, open APIs.

Where it meets us: `/dscr-calculator` (one year, one loan, against 1.25), `/working-capital-calculator` (current ratio, quick ratio, cash cycle), `/break-even-calculator`, `/home-loan-eligibility` (FOIR), `/loan-prepayment-calculator`. These go after the same searches as our DSCR, eligibility and SEO2b's break-even page.

Where it does not: no project report, no CMA data, no projections, no construction estimate, no year-wise DSCR, no moratorium, no papers to hand a bank, nothing paid, no accountant's workspace.

What it does well that we lack: an `llms.txt` and a `robots.txt` that names each AI crawler; a named builder and a named reviewer with their real credentials and limits ("not a chartered accountant"); a short "formula, with your numbers" and FAQs under every calculator; Hindi on every page. The first three are SEO6, SEO10 and HUB1. Hindi stays later (`docs/SEO-PLAN.md` tradeoff 2).
