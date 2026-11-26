# The product and commercial audit (26-11-2026): our answer, point by point, and the plan

An outside review Rahul passed on ("ArthaGanit — Comprehensive Website, Product & Commercial Audit"). Each point was
checked against the code on `main` (f8dd7cc) before it was answered. Verdicts: **Take** (right, and not yet done),
**Done** (already on the site; the review missed it or saw the home before HOME2), **Take, differently** (the
problem is real, the fix should be another), **Not now** or **Not for us** (with the reason).

## 1. What the review gets right that we had not faced squarely

1. **The DSCR's level is said as one number when it is two.** `site/src/dscr/words.ts` (`intro.lead`) says "Most
   look for 1.50 or more". The engine holds two levels (`engine/data/ratios.json`: 1.50 on average, 1.25 in the
   lowest year), so a year at 1.47 passes and the report's 1.25 line is right, but the page never says so. Worse,
   "most look for" is stronger than our own data file, which marks both levels `illustrative` and "not yet checked
   against an RBI publication". This is a trust fault on the page every borrower opens first. **Take.**
2. **Nobody outside has worked our figures.** Every golden case is Rahul's own or model-worked (`docs/GOLDEN-CASES.md`).
   The second computations (`engine/*-check.ts`) catch slips in code, not a wrong idea shared by both routes. AUD1 asked
   for an outside CA or lender to work one case blind; it has not happened. The review's first recommendation is ours
   too, and it is still open. **Take.**
3. **Where your data goes is said well on the privacy page, and almost nowhere else.** `site/src/privacy.ts` is
   careful and true. But inside a tool, only the report's write-up step says what an AI receives. And the privacy page
   contradicts itself: its first section says the DSCR's answers stay on the device; "Who else sees your visit" says
   every tool but the report keeps them "for this tab only". The code (`site/src/worked/kept.ts`) keeps the DSCR's on
   the device. **Take.**
4. **Four tools, three ways of keeping answers.** The DSCR and the report keep them on the device; the CMA and the
   estimate only for the tab (`useKept` in `site/src/fields.tsx`; D-UX-157 said "local storage later"). A
   professional who closes a tab loses a CMA. **Take.**
5. **A coming promise will break.** D-DOC-23 makes the paid paper on our server at the download. The moment that ships,
   the hero's "the figures you type stay in your browser" is false. The review did not see this; its privacy point
   leads to it. **Take**: the words change in the same PR as PAPER2, and a check holds them together.
6. **Borrowers do not come back; professionals do.** Our vision puts the borrower first (D-UX-10) and professionals
   "second, on a plan, once paid reports are behind it". The review is right that revenue that lasts comes from
   accountants and DSAs who make files every week, and that today nothing brings them back: no saved files, no client
   list, no letterhead. The front door stays the borrower's (search brings them, and the answer is free); the
   professional layer should come straight after payment, not "after launch, if the data asks". **Take, and the one
   decision in this file that is Rahul's** (section 4).
7. **Reliability before features.** The review says it twice. Our own Next queue (`docs/HANDOFF.md`) is mostly films
   (FILM1e to FILM6, HERO1). Films sell; a wrong figure on a lender's desk ends the business. The trust rows below
   (A1 to A4) should run before FILM2 to FILM4. **Take.**
8. **The new hero overclaims a little.** HOME2's line "Understand your business. Plan your finances. Prepare for
   funding." promises business insight the tools do not give yet: they plan a loan and prepare its papers. The review's
   own test (say the outcome the user gets) cuts against it. **Take**: Rahul's words to change (section 4).
9. **The AI read is praised, but it is off.** The CMA's statement read and the report's write-up answer "not switched
   on" until the Worker has its key (`docs/OWNER.md`, "Before READ1"). The best feature the review found is not live.
   **Take**: Rahul's action.

## 2. Point by point

### Homepage and positioning (review §1, §2, §9)
| Point | Verdict | Why |
|---|---|---|
| Headline "Loan documents lenders ask for…" | Done | Replaced in HOME2 (26-11-2026) by "Know your loan before the bank does" |
| Outcomes before documents ("can I afford it?") | Done, mostly | HOME2's hero and groups; the hero's second line overclaims (§1.8) |
| Separate the audiences | Done, partly | HOME2 groups: for your business, for your home, for any loan |
| Banking professionals and credit analysts as an audience | **Not for us** | D-BIZ-01: bank staff are not customers. Rahul's employment condition, a hard line |
| Sample reports | Done | HOME2: a sample PDF per tool, figures checked by hand (`tests/home-samples.test.ts`) |
| Methodology, formulas, assumptions, version dates, limitations | **Take** | Parts exist ("How it adds up", the paper's method section, `/not-advice/`), but no page says how each tool works with its sources and dates. Row A3 |
| Three-stage ladder (documents, modelling, intelligence) | Take as a direction, not as words on the site | Stage 2 is mostly built (projections, stress, Make it work). Stage 3 is another product for another buyer (§2, "Business intelligence") |
| Problem-first doors ("What would you like to do?") | Not now | HOME2 shipped today on Rahul's word; reopen only when the funnel says the groups fail (rule 10) |
| Global search, recently used tools | Not now | Six tools fit on one row; "recently used" comes free with saved files (B2) |

### DSCR (review §3A)
| Ask | Verdict |
|---|---|
| Indicative DSCR at once | Done (D-UX-358: a figure from the first fact, marked with what it leaves out) |
| Numerator and denominator apart | Done ("How it adds up"; the paper's statement) |
| Running loans apart from the new one | Done (running loans in both modes) |
| Interest and principal apart | Done (schedule by year and by month, D-DOC-01) |
| Monthly, quarterly, yearly repayment; balloon; holidays | Partly: monthly and moratorium are in; balloon, tiered, bullet and others are REPAY1 (D-BIZ-32), already planned |
| Moratorium and interest during it | Done (`engine/loan.ts`, `engine/repayment.ts`) |
| Several new loans | Take: check in A4; today one new term loan plus running loans |
| The lender's own levels | Done (the target fields, the four lender tests in Professional) |
| Largest loan that works | Done ("Ways that work", the largest loan and the fewest whole years, D-POL-24, D-POL-25) |
| Sensitivity to rate, tenure, sales, costs | Done in part (`engine/what-if.ts`, stresses in Professional); a side-by-side scenario view is B4 |
| 1.50 against 1.47 against 1.25 | **Take** (§1.1, row A1) |
| "10 questions" while the new-business case asks 11 | **Take** (found in FILM1d, still open; row A1) |

### Construction estimate (review §3B)
| Ask | Verdict |
|---|---|
| Item-wise bill with rate sources, labour and material, GST, contingency | Done (the bill of quantities, each rate's source and date, GST and contingency in `engine/estimate.ts`) |
| Compare a contractor's quote | Done for a typed quote (`engine/quote.ts`); **Take** the upload and read of a quote's PDF (C3) |
| Room-wise view | Take as a view of what the engine already holds (part of C3) |
| Budget against actual while building | **Take**: the one estimate feature that brings a family back for months (C3) |
| Rate revision | Done in the data (each rate dated, `reviewBy`); a "what changed since your estimate" line comes with saved files (B2) |
| Six questions, then a second set for the bill | Take: say on the quote path how it uses the six answers (A1) |

### Project report (review §3C)
Most of the seventeen asks are in: products with their own sales, capacity use, stock and credit days, working capital,
depreciation, tax by constitution, break-even, the stress chapter, Make it work, every statement tied by one engine
with the balance sheet balanced and checked by a second route (`engine/report-check.ts`). Open:
- running loans by their own terms: **O3**, planned;
- several loan facilities and repayment kinds: **REPAY1**, planned;
- best, base and worst side by side: **B4**;
- the first year month by month, and an implementation schedule: **D1** (both are asked by lenders for a new unit);
- "13 more answers" counted against "5 questions": the companion's count is honest, but the first screen should say
  the whole length (A1).

### CMA data (review §3D)
| Ask | Verdict |
|---|---|
| Read a PDF statement, page and line for each figure, confirm | Built (U1), off until the key is set (§1.9) |
| Import from Excel or Tally's export | **Take** (C1), read by code, not AI: a sheet's cells are exact |
| Map to CMA heads, reconcile, flag mismatches | Done (Form VI must close; the projection test flags) |
| Forms I to VI | Form IV and the second MPBF method are on the roadmap, after launch: keep them there |
| Bank-specific formats | **Not for us** as banks' own formats (rule 19); public formats only |
| Drawing power and stock statements | **Take** (C2): a borrower with a cash-credit limit files one every month: our best borrower return visit |

### Bugs and tests (review §4)
B01 and B02: §1.1. B03: done in HOME2. B04, B05: A1. B06, B07 (drafts): LEGAL2, Rahul's lawyer; they hold payment,
not the free launch. B08 (no price): PAY1, priced at the final launch (D-BIZ-29); Refunds is already out of the footer
while nothing has a price. B09 (privacy): §1.3 to §1.5.

Of F01 to F22, most are guarded today: golden cases and a second computation per engine, the balance sheet balanced,
the loan closing to nil, PDF, Excel and Word read back the same on the report, the estimate and the plan
(`tests/*-page.test.ts`), the write-up never carrying a figure (REP2's check). Open, and taken into A4: extreme and
odd inputs by generated tests (F17), Back, Forward and Reset (F18), export parity for the DSCR and the CMA (F16).

### Retention, money and the platform (review §6 to §8, §10 to §14)
| Point | Verdict | Why |
|---|---|---|
| Design around the repeat professional | **Take, after PAY1** | §1.6; rows B1 to B3 |
| Client workspace, document history | Take, in two steps | First a saved file on the device (B2, no server, the privacy promise intact); then an optional account whose server holds only what it cannot read (B5) |
| Prices: ₹199 to ₹699 a paper; ₹499 to ₹1,999 a month | Not as given | Guesses; ours are set at PAY1 against Finline (₹999 a report, ₹6,500 a year). ₹499 a month is about Finline's year; ₹1,999 is near four times it. Test two prices, do not adopt a table |
| Freemium, then a plan, then firms | Take | It is our model (`docs/PROJECT.md`), with the plan brought earlier |
| Banks and NBFCs as customers; an API for lenders | **Not for us unless Rahul's lawyer says yes** | D-BIZ-01; a bank officer selling to other banks is a question for the lawyer, not a session |
| Document ingestion: statements into every tool | **Take**: the strongest idea in the review | Rule 12 already allows it: AI reads, page and line shown, the engine cross-checks, the borrower confirms. C1 |
| Credit readiness score | Take as a checklist, never a score | A score reads as eligibility; D3 (the borrower's checklist) is on the roadmap |
| Business dashboard, benchmarking, early warning | Not now | Another buyer, data we may not hold (no bank data, rule 19), and Tally, Zoho and others already sit there. Revisit when professionals ask |
| Metrics | Take (A5) | One thing to change: "return users in 30 days" needs an ID we chose not to keep. Count "a saved file reopened" instead, which names no one |
| "Time to a verified, lender-ready paper" | Take | The best single measure in the review; the events already hold it (A5) |

## 3. The plan

Sizes as in `docs/HANDOFF.md` (S about 60 steps, M about 120, L about 200). Each row is one session on its own branch.
What is already a row keeps its name.

### Phase A — trust, before launch (about 5 sessions)
| Row | Deliverable | Size | Done when |
|---|---|---|---|
| **A1 WORDS2** | The levels said whole and true on every tool, page and paper: "a common level is 1.50 on average and 1.25 in any one year; your lender sets its own", never "most banks", read from `ratios.json` with its `sure`; the Simple count read from the walk the case takes (10 or 11); the estimate's quote path says it builds on the six answers; the report's first screen says its whole length | S | a check fails "most banks/lenders look for" and any level typed in words rather than read from data; 390 and 1440 px walked |
| **A2 PRIV2** | One way of keeping answers: all four tools on the device until "Clear all", said in one shared line; the privacy page's two sections made to agree; in each tool a small "Where your figures go" panel (worked out here; sent only if you choose: the AI read, the AI write-up; the paper: made here today); the hero line tested against it | M | the site check reads the panel's facts from the same source as `privacy.ts`; a test fails if a tool's storage and its words differ; PAPER2 cannot merge without changing them (§1.5) |
| **A3 METHOD1** | "How it is worked out", one page per tool, made from `engine/data/`: each formula in words, each level and rate with its source, date and how sure; what the tool does not do; the engine's version and the data's date printed in every paper's footer. ABOUT1 folds in | M | every value on the page is read from data (none typed); the paper's footer carries the version; a reader can trace any figure on a sample paper to its rule |
| **A4 VAL1** | Generated tests for every engine (any valid input: the second route agrees, the balance sheet balances, the loan closes to nil, no NaN, a blank is never 0); Back, Forward, Reset and reload kept; export parity for the DSCR and the CMA; several new loans checked or refused plainly | M | the generated tests run in `npm run verify` with a fixed seed; anything they find is fixed as a class |
| **A4b** | Rahul's: an outside CA works two or three of our fictional cases blind (AUD1), never his office's (D-BIZ-02) | owner | their figures match ours, or the gap is found and fixed |
| **A5 FUNNEL1** | A short report from the events already counted: home to tool, started to answer, answer to download, and the time from opening a tool to its paper; "a saved file reopened" added once B2 is in | S | `npm run usage` prints it from the live D1 |

Also Rahul's, before launch: the lawyer (LEGAL2), the AI key on the Worker, and the hero's second line (§4).

### Phase B — paid, and worth coming back to (launch to about three months after)
| Row | Deliverable | Size | Done when |
|---|---|---|---|
| **PAY1** (planned) | The paper paid; two prices tried, not one guessed | M | a paid paper end to end in Razorpay's test mode, then live |
| **B2 SAVE1** (H-1's point 17, CASE1) | The loan file: save every answer of every tool to one file on your device, open it later or on another device; one business's facts typed once feed the DSCR, the report and the CMA | L | a file saved on one tool opens the others filled; nothing reaches our server |
| **B1 PRO1** | For accountants and DSAs: their name, firm, membership number and logo on the paper; a list of their clients' files on the device; a file copied as a new version | L | a CA makes three clients' papers in a row without retyping their own details |
| **B4 SCEN1** | Versions side by side: base, low and high on the report and the DSCR, each a saved version, one table comparing the lowest and average DSCR, the loan and the own share | M | every figure in the table is the engine's for that version; worked twice |
| **B5 VAULT1** | Optional sign-in that keeps files across devices, locked with a key only the user holds: our server stores what it cannot read, so "we cannot see them" stays true; using the site without signing in stays whole | L, Extra | Rahul's yes and the lawyer's read first (H-1's point 21); a test proves the server holds no readable answer |

### Phase C — save their typing (after B2)
| Row | Deliverable | Size | Done when |
|---|---|---|---|
| **C1 READ2** | A statement read once fills every tool: the CMA's read (page and line, cross-checked, confirmed) carried to the DSCR's past years and the report's running business; an Excel or Tally sheet read by code, cell by cell | L | a case's statement fills all three tools, each figure traceable; nothing counts unconfirmed (rule 12) |
| **C2 DP1** | The monthly drawing power: stock and debtors in, the margin the borrower's bank sets typed (a common margin only as a stated assumption), the drawing power and its statement out; saved month on month in the file | M | a worked case by hand matches; no bank's own format (rule 19) |
| **C3 QUOTE2** | A contractor's quote as a PDF: its lines read and confirmed, set against our rates line by line, missing items named; then the budget against what was spent, trade by trade, as the work goes | L | a fictional quote of 40 lines reads, matches and flags as a hand check says; never "architect" (rule 21) |

### Phase D — modelling gaps (as their turn comes)
REPAY1 and O3 (planned); **D1** the report's first year month by month and an implementation schedule (M); the CMA's
second method and Form IV (on the roadmap, after launch); several new term loans in the DSCR if A4 finds them missing (M).

### Phase E — later, and why
The business dashboard, benchmarking and early warnings (another product; reopen when professionals ask). Anything for
banks, NBFCs or their staff (D-BIZ-01; only on the lawyer's word). A readiness score (as D3's checklist instead).

### The order, against the queue we have
A1, A2 and A4 before FILM2 to FILM4: a film that shows "most look for 1.50" spreads the fault. FILM1e can run beside
them (it is the DSCR, and A1 changes words it films, so A1 first). Then A3, A5, LEGAL2 and LAUNCH; PAY1; B2, B1, B4;
C1; the rest.

## 4. What only Rahul can answer
1. **Professionals sooner?** Bring the professional layer (B2, B1, B4) right after PAY1, ahead of more tools and
   films. Recommended: yes.
2. **The hero's second line.** "Understand your business" promises what the tools do not do yet. Recommended: say
   what they do, for example "Plan the loan. Prepare the papers. Know what the bank will see."
3. **Trust rows before the films.** A1, A2 and A4 before FILM2 to FILM4. Recommended: yes.
4. **The outside check** (A4b): who works the cases.
5. **Signing in** (B5): whether to offer it at all, after the lawyer's read.
