# Competitors and demand, read 17-12-2026

Read in one session with Rahul, 17-12-2026, for the strategy in `docs/SEO-PLAN.md` ("The strategy, 17-12-2026"). Sources: three Google Ads Keyword Planner exports Rahul made that day (location India, 1 Dec 2025 to 30 Nov 2026), Semrush free-account screenshots of finline.in and fincalculator.in (India, desktop, 16-12-2026), and fincalculator.in's own `robots.txt`, `sitemap.xml`, `llms.txt` and two pages, fetched 17-12-2026. The raw exports are not kept: they name banks in their terms (CLAUDE.md 19 spirit; the 16-12 export was kept with bank names written "a bank"). Bands, as Keyword Planner gives them without ad spend: 5,000,000 = 10 lakh to 1 crore a month; 500,000 = 1 to 10 lakh; 50,000 = 10,000 to 1 lakh; 5,000 = 1,000 to 10,000; 500 = 100 to 1,000; 50 = 10 to 100. Semrush figures are its own estimates, not Google's.

## 1. Keyword Planner, "start with a website"

These are the terms Google relates to each site, not proof that it ranks for them.

**fincalculator.in** (1,213 terms): SIP and mutual funds ("sip calculator" 5,000,000), EMI ("emi calculator" 5,000,000), home loan ("home loan emi calculator" 500,000), personal loan (500,000), compound interest (500,000), income tax ("income tax calculator", "new regime calculator" 500,000 and 50,000), salary and CTC (50,000). Business loans: almost none ("loan calculator business loan" 5,000 is the top).

**finline.in** (1,333 terms): Mudra ("mudra loan" 500,000; "mudra loan eligibility" 5,000), DSCR ("debt service coverage ratio", "dscr formula" 50,000; top-of-page bid up to ₹233, the highest in all three exports), PMEGP ("pmegp loan apply" 50,000), project report ("project report for bank loan", its format, sample and template, 5,000 each), CMA ("cma data for bank loan" 500, "balance sheet projections" 5,000), bill and invoice discounting (5,000).

## 2. Keyword Planner, "start with keywords" (2,264 terms from ten seeds)

| Loan | EMI term, band | Eligibility term, band | Highest top-of-page bid |
|---|---|---|---|
| Home loan | "home loan emi calculator" 500,000 | "home loan eligibility calculator" 50,000 | ₹161 ("check home loan eligibility") |
| Personal loan | "personal loan emi calculator" 500,000 | 5,000 | ₹93 |
| Car loan | "car loan emi calculator" 500,000 | "car loan eligibility calculator" 5,000 | ₹44 (low for its band) |
| DSCR | "dscr formula" 50,000 | n/a | ₹233 |
| Gold loan | "gold loan calculator" 50,000 | 5,000 | ₹33 |
| Education loan | "education loan emi calculator" 50,000 | "education loan eligibility calculator" 500 | ₹86 |
| Business loan | "business loan emi calculator" 50,000 | 500 | ₹43 |
| Loan against property | "loan against property calculator" 5,000 | 500 | ₹47 |
| CMA | "cma data format in excel" 500 | n/a | ₹124 |
| Mudra calculator | n/a | "mudra loan eligibility calculator" 50 | none |

827 of the 2,264 terms name a bank. We answer the generic term only: a page under a bank's name would pose as the bank, and lender values are unverified (CLAUDE.md 13).

What it says: EMI terms outnumber eligibility terms about ten to one, so a loan page carries both, EMI in its title. People search "mudra loan" (500,000) to learn and apply, almost never for a Mudra calculator (50).

## 3. Semrush (free account, India, 16-12-2026)

| | finline.in | fincalculator.in |
|---|---|---|
| Visits a month from Google (estimate) | 3,100 | 63,300 |
| Terms in the top 100 | 441 | 2,900 |
| Visits from its own name | 565 | 0 |
| Value of that traffic as ads | ₹51,800 a month | ₹4,09,200 a month |
| Trend | Falling: indexed pages 409 (Jan 2026) to 143; terms from about 4,000 at the 2025 peak to 441 | Rising: flat until mid-2025, then a steep climb |
| Cited in Google's AI Overview | 48 terms | 578 terms |
| Top terms (position, monthly volume) | "project report for bank loan" (1, 2,400; KD 21); "sample project report for bank loan" (AI Overview, 1,000; KD 16); "cma report" (AI Overview, 1,300; KD 10); its own name | "income tax calculator fy 2024-25" (6, 201,000; 12.7% of its traffic); "pf calculator" (5, 33,100); "nsc calculator" (2, 22,200); "6 lpa in hand salary" (AI Overview, 12,100); "3 lpa in hand salary" (1, 9,900) |
| Top pages by traffic | home 71%; "how to prepare CMA report online" 6.3%; project report for Mudra loan 3%; project report for bank loan 1.8%; one page per industry (iron foundry, red gram, dairy farm, marriage hall) | income tax FY 2024-25 16%; NSC 8.3%; in-hand salary 7.3%; EPF 6.3%; salary 6.3% |
| Main competitors | fastlegal.in, fortriskconsulting.com, startupguruz.com, mudraready.in, credlook.in (the largest about 1,900 visits) | salaryinhand.in, in-hand.in, rupeetools.in, salarypayslip.org, jupiter.money |

The DSCR terms are not among finline's top terms: no site holds them.

## 4. How fincalculator.in is built (its own files, 17-12-2026)

1. **709 addresses in its site map, against our 45.** One page per exact search: 33 salary pages (`/salary-calculator/6-lpa-in-hand-salary` and the like, 2.5 to 15 LPA), 40 EMI pages (`/emi/50-lakh-home-loan-emi`, ₹10 lakh to ₹5 crore; car loan ₹3 to ₹25 lakh; `/emi/home-loan-in-pune` and five other cities), goal pages (`/goal-sip/how-to-make-1-crore-in-5-years`), one income tax page per financial year.
2. **The answer is in the title and description.** "6 LPA In-Hand Salary: ₹42,598/Month – Old vs New Regime" (their figure, not checked by us). The searcher sees the answer in Google and clicks; the AI Overview quotes it.
3. **Each page is a whole calculator with the working shown**: about 7,000 words, a payslip breakdown, "the formula, with your numbers", both regimes side by side, `FAQPage` markup.
4. **Hindi twin of every page**: 296 pages under `/hi/`, joined by `hreflang` (en-IN, hi-IN, x-default).
5. **Every crawler invited by name** in `robots.txt` (Googlebot, GPTBot, ClaudeBot, PerplexityBot and others), with `Content-Signal: search=yes, ai-input=yes`; a 45 KB `llms.txt`.
6. **Reasons for other sites to link**: embeddable widgets, 81 pages of API documentation, money lessons for children and first jobs, comics.
7. **Fresh**: labelled FY 2026-27, site-map dates current.
8. **Thin on business**: one working-capital page; eligibility only for the home loan; no DSCR, project report or CMA.
