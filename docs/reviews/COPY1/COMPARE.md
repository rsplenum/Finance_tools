# Three copy audits of 14-12-2026, compared

The three reports:

- **Ours:** `COPY-UX-AUDIT-14-12-2026.md` in the repo root. It counts 11 P0, 30 P1, 16 P2 and 6 P3, read from the source and the built site.
- **A:** `outside-A.md`, "AI-Slop, Language and UI/UX Communication Audit".
- **B:** `outside-B.md`, "Improved Copy, Clarity & UI/UX Audit", which rewrites A as text ready to paste.

A and B read a ZIP of the repo without a build. Some of their line numbers and quotes are older than the code: the pricing "AI reads" line has changed, and "seven parts" and "papers behind these figures" are no longer in `site/src`. So find each string again before changing it.

This file is the one list the COPY rows work from (`docs/TODO.md`). Each row fixes its items as a class, across every tool, following skill `take-a-review`.

## 1. All three agree: fix

| Item | Where | Row |
|---|---|---|
| "never sent to us", although the AI read sends a statement | `site/src/pages/about.astro:14` | COPY2, after Rahul's privacy answer |
| "get your credit facility renewed" promises the bank's decision; "building a new" breaks off | `site/src/home/Headline.astro:25,30` | COPY2 (words only, D-UX-442) |
| "Most asked for" shows on the default level; nobody counted what people ask for | `site/src/pages/pricing.astro:81` | COPY2: remove the badge |
| "Not understood. Type …", about twenty places | `fields.tsx:120`, `AmountField.tsx:13`, `Partners.tsx`, `Dues.tsx`, `board-model.ts`, `RepaySchedule.tsx:284`, `cma/front-words.ts` | COPY4: one helper that names the field and its unit, with an example |
| Home tile labels are metaphors ("the weakest year's cover") | `site/src/home/tiles.ts` | COPY5: name the measure; each label matches its sample's figure |
| CMA first-screen lines are compressed (see 2 below) | `site/src/cma/front-words.ts` | COPY5 |
| Eligibility: the lead, `NO_INCOME_LINE`, `NOTHING_LINE`, `ELIG_STUCK` and the four ways to repay | `site/src/eligibility/words.ts` | COPY5 |
| Projections: "Cash for the loan", "Times its payments", "as a CA lays them out" | `site/src/projections/words.ts` | COPY5 |
| `PRODUCT.md` still says "Project FinSight" | `PRODUCT.md:59` | COPY8 |
| The slop check does not read attributes (`aria-label`, `title`, `alt`, `placeholder`) | `scripts/slop.mjs` | COPY7 |

## 2. Found by A or B, missed by ours or ranked lower: adopt

| Now | Where | Write instead (keep every `${…}` slot) |
|---|---|---|
| "The same figures in give the same document out, every step shown, in the format lenders expect." | `about.astro:17` | "The same figures always give the same document, with every step shown." (This drops "the format lenders expect", our P1-09.) |
| "…you bring 5%, ${margin}; the bank the rest." | `cma/front-words.ts:85` | "By the turnover method, a quarter of your sales is needed, ${need}. You bring 5% of sales, ${margin}, and the bank lends the rest." (Check the 25% and 5% against `engine/data` first.) |
| "It shows once these are given." | `cma/front-words.ts:20` | "The limit shows once these are filled in." |
| "…the limit is worked whole" | `cma/front-words.ts:65` | "With last year's audited books, the limit takes in the working capital you already have" |
| "In pencil: your books' growth carried on." | `cma/front-words.ts:80` | "Filled in from your books' growth so far. Type your own figure to change it." |
| "…which can only lower it. Give us the audited statement to see it whole." (three forms) | `cma/front-words.ts:86-89` | "This leaves out the working capital already in your books, which can only lower the limit. Add last year's audited figures to include it." For the dynamic forms, name what is missing: "…To include it, add ${what} for ${fy}." |
| "Your own share is taken at the least a lender asks, 5% of sales…" | `cma/front-words.ts:94` | "Your own share is taken at 5% of sales, the least a lender asks. Each rupee more of your own lowers the bank's part by a rupee." |
| The possession, EMI-start and interest questions are run into one line | `eligibility/words.ts:17` | Now: "When the home will be ready, whether the EMIs start only then, and if so, whether the interest until then is paid or added to the loan". Splitting it into three steps changes behaviour, so it belongs to row WIZ1. |
| "…so a longer tenure or another way cannot carry it." | `eligibility/Mend.tsx:49` | "The loan is above what the property's value allows, so a longer tenure or another way to repay will not raise it." (EL-22) |
| "not possible for this loan; the surpluses cannot repay it." | `schedule/RepaySchedule.tsx:143` | "${label}: the cash the business has left each year does not cover these payments." |
| "Leave out names, account numbers and anything else that says who you are: we do not need them." | `contact.astro:47` | "Please leave out names, account numbers and anything that identifies you. We do not need them to check a figure." |
| "answers complaints about your data, a payment or our policies" | `contact.astro:51` | "handles complaints about your data, payments or our policies" |
| "…to show what the document looks like: it is not a document to hand to a lender." | `LoadExample.tsx:21` | "${EXAMPLE_MARK}. Every figure is from a made-up case, to show what the document looks like." The second clause says what the document is not, which D-UX-439 forbids; "made-up" already says it. |
| The DSCR answer's sub-headings: "The bank's harder tests, and this loan taken other ways", "How much debt it can service", "Cash for the loan", "What the loan takes" | Find them in `site/src/dscr/` (seen in A's screenshot) | "Other checks a bank makes, and other ways to repay"; "The largest loan the business can repay"; "Cash available for the loan"; "Loan payments due" |

## 3. Found by ours, missed by A and B: keep

These are the most serious items, because a lender or a borrower is misled:

- **P0-05:** "Your income supports up to {largest}" prints the income figure even where the property caps the loan (`Eligibility.tsx:290,336` against `engine/eligibility.ts:1848`).
- **P0-08:** `engine/data/schedule.json` `status` ("Set by Claude … unverified until Rahul …") is printed in the lender's repayment schedule (`schedule/document.ts:115`).
- **P0-09 and P0-10:** `engine/data/report.json` prints an internal row reference with an unclosed bracket, and a "not a lender's norm" note, in the report.
- **P0-04:** the pricing line "Once paid downloads start, for anyone who…" has no main verb.
- **P0-06:** "finds the funds short" on the projections page.
- **P0-07:** the repayment schedule calls an empty box "Not understood".
- **Account and refunds:** "Everything we hold goes at once" on the account page; the refunds page contradicts itself ("but for one reason").
- **Privacy:** `privacy.ts` describes AI drafting, but no page offers it. `report/Words.tsx` is imported nowhere, so A and B's "The report's words" item has no surface.
- **The check itself:** the slop tokenizer reads only 31% of the built scripts' word strings, because it loses its place at an apostrophe inside a template string. The `no-disclaimers` test also skips the `status`, `source` and `note` fields, which are printed.

## 4. Rejected from A or B, and why

| Suggestion | Source | Why not |
|---|---|---|
| Replace the long headline with a short H1 and a subhead; delete the "seven parts" beat; tone down the tile colours and the moving marks | A and B | The home's structure is approved (D-UX-442, HOME6). Only its words change. |
| "For CAs, tax practitioners, and DSAs … with your firm's letterhead" on Prices | B | No CA on Prices (skill `no-slop` rule 8, D-BIZ-56). No letterhead feature exists, so the line invents a capability. |
| "Recommended", "Standard bank format", "using standard lender income rules", "bank-ready", "lender-ready" | B | Each is a claim nobody has checked (rule 13; our P1-09). Remove the badge; say what the level holds (`levels.json` `says`). |
| "Your lender will still require supporting financial records…", "do not submit it to a lender" | A and B | No line on a tool or its document may say what the paper is not, or what the lender does (D-UX-439). |
| `ELIG_STUCK`: "…or verify that existing EMIs do not exceed eligible income" | B | It guesses at a cause. Name the field the engine found; otherwise give a neutral line. |
| "Arthaganit's deterministic calculation engine…" | B | It is jargon to a borrower. Say "Every amount is worked out by fixed rules, never by an AI." |
| "maximum LTV" on the property cap; "MPBF / working-capital gap method" | B | Both are correct terms but unexplained on a borrower's screen. Use them in Professional and in the documents. On Simple, explain them on first use. |
| "Max loan eligibility (up to 4 applicants)" on the eligibility tile | B | The tile shows a sample with two incomes, so the label must match its figure. |
| "moratorium" in place of "holiday" everywhere | A and B | This is Rahul's choice (glossary, our section 8). |
| Title Case ("Profit & Loss", "Liabilities & Owners' Funds") and "&" | B | Screens use sentence case and "and". |
| Split the project report into five stages; run the wizard test on every tool | A and B | These are layout changes, not words. They belong to row WIZ1, which is already on the list. |

## 5. Rahul's answers (14-12-2026, D-UX-443 and D-BIZ-63)

1. **The headline's renewal clause** becomes "prepare CMA data for credit facility renewal".
2. **The About privacy line** goes; the Privacy page says what leaves the device, the AI read's statement included.
3. **"Free, always"** goes from Prices, and no line promises that anything stays free.
4. **AI reads on a team plan** are per person once seats are built.
5. **The refund cases** stand; only the words change, each case said once.
6. **Holiday or moratorium:** "repayment holiday (moratorium)" at first use on screens, then "holiday"; "moratorium" in lender documents. **Benchmark or target:** "benchmark" everywhere.

## COPY2, done (14-12-2026)

- **Merged:** the home headline says "prepare CMA data for credit facility renewal" and "building a new one" (words only, D-UX-442); About drops "It is never sent to us" and says "The same figures always give the same document, with every step shown"; the Privacy lead no longer says "never sent to us" and names the statement sent for an AI read; Prices' plans line has its verb and the "Most asked for" badge is gone; where the property holds the loan, the eligibility answer, its working and its PDF say "the property allows" with the income's own figure beside it on the page (P0-05, tested on R1 with a ₹1 crore home); projections' fix lead says "covers the shortfall in funds"; the schedule's empty amount box says "The loan amount", and a misread one "Type the loan amount as a figure, for example 25 L or 1.2 Cr."; the CMA's first line says "…and the rest is the bank's part".
- **Carried:** every other "Not understood" (COPY4); the rest of the CMA's first-screen lines in section 2 and the DSCR sub-headings (COPY5); `privacy.ts` names only the CMA page for an AI read while the projections also reads a statement (audit P1-18, COPY6). From the review: `privacy.ts` and Privacy's "Stays on your device" still say typed names are not sent to us, though an AI draft sends the business's name, address and notes (`DRAFT_SENDS`), and the same line has "do Your clients" (COPY6); when the loan wanted does not fit and the property holds it, the PDF and working give only the income needed, not that the property limits it (the screen says so, `overCap`) (COPY6); "the property allows" also covers a vehicle's or goods' price; on the tiered schedule plan a misread amount takes the single-loan words; About says "fixed rules" in step 1 and heads step 2 "Fixed rules"; the CMA's "bank's part" line shows above ₹5 crore, where the gap method holds (before COPY2) (COPY4 to COPY6 as they touch).
- **For Rahul:** nothing to decide; read the headline at 390 px, it now runs one line longer.

## COPY3, done (14-12-2026)

- **Merged:** no paper says a rule is unverified, illustrative or "our own", that each lender sets its own or the sanction letter decides, "to be set from a dated source", "not a norm" or "does not audit" (P0-08 to P0-10, P1-10, D-UX-439): the "How sure" blocks left the report, CMA and projections papers and stay on the pages; the schedule's "Illustrative" mark is gone; the scheme and guarantee sources print without overdue notes. A complete DSCR paper has no status line (P1-11). Screen directions ("More options", "in Professional", "first screen", "on the page") are cut from every paper line by `paperLine` in `doc.ts`, and a reason that needs other words for a lender has a `paper` wording beside `why` in `defaults.json` (P1-12). The papers no longer speak to "you": "Loan applied for", "The income supports up to", "Facts stated by the applicant", "Existing working-capital limit", "as given" (P1-13). The report says the cash available covers what is due to the bank N times, never that the business earns it (P1-14). The report's glance heads read "The borrower", "Products and sales", "Lender and report", the page's step names unchanged (P1-17). The lender's target is "The benchmarks" on the paper (D-UX-443). Guards: `tests/paper-words.test.ts` and a second test in `tests/no-disclaimers.test.ts` build every paper (`tests/papers.ts`: the six samples, the DSCR cases in five variants, the report at each level, the projections) and read its text, with no field exemption (detector item 5).
- **Conflict 9 resolved:** the data keeps its sure marks and the pages show them; the papers print none (D-UX-439).
- **Carried:** the eligibility paper still says "your salary", "your income" and "your last ITR" in its plan and working, shared with the page (`eligibility/words.ts`, COPY5); COPY2's carried items stand.
- **For Rahul:** the schedule's "Illustrative" mark is removed (set aside, you can overrule); the DSCR paper is one page shorter, as the assumption reasons lost the page's words.

## COPY4, done (14-12-2026)

- **Merged:** one error pattern on every tool (P1-01). When a box cannot read what was typed, it says beside it which figure, its unit and an example ("Type the interest rate as a percentage, for example 10.5."; a grid cell: "Sales, FY 2025-26: type a figure in rupees, for example 1,50,000 or 1.5 L."). The words come from one helper, `misread` in `site/src/words.ts`. Each line it makes is registered by `fault()`, and the shared box marks itself wrong (`aria-invalid`, `data-fault`) from that flag, in place of the `/^Not understood/` match. "Not understood" is gone from every tool and the benchmarks, and the edge walk (`scripts/edge.mjs`) now reads `data-fault`. On the tiered schedule, a misread loan amount says it may be left empty for the largest loan the tiers repay. The schedule's tier, run, lump-sum and balloon boxes now say a misread at the box too.
- **Merged:** one contact line (P1-02). Every engine's "The two computations disagree … Please report this." now reads "The two ways of working this out do not agree on …". Under it, on every tool, sits "Write to us from the Contact page and we will look into it.", with the link (`TellUs`). The schedule's "Please tell us the figures you typed" is replaced by the same line.
- **Merged:** the rail heading reads "Your case" until a name is given (P1-27), on the DSCR, report, projections, CMA and schedule.
- **Carried:** the estimate's rail still opens "Your home, not described yet" (not in P1-27's list); a below-nil cell in the CMA books still says "Cannot be below 0 here." without its row's name. From the review: the report's cost, head, product and days boxes say "this figure" in place of their own name (`figOf`, Report.tsx: pass the label through `figureOf`); a few DSCR Professional and estimate boxes turn red with no line beside them (Calculator.tsx, Estimate.tsx: give each a `misread` line); `misread.month` reads "Type the month the loan is first drawn as a month" (drop "as a month"); the projections and CMA lists of several boxes lowercase their names and join without "and"; the contact line can show twice when two parts of the estimate or the CMA block at once (show it once a screen); `TYPED_FIX.amount` in RepaySchedule.tsx is no longer read; the CMA's gross-profit disagreement names its key, `grossProfit`, in place of words.
- **For Rahul:** on a narrow box at 390 px a misread line wraps to three or four lines (the tiered loan amount); it is one sentence and stays beside the box.

## COPY5, done (14-12-2026)

- **Merged:** each tool's words name the measure (audit batch 4). The DSCR's sub-headings, chart, cause ledger and engine lines say "cash available" against "loan payments due" and "benchmark" in place of "target" (P1-03 to P1-07); the room is two tiles, profit's fall in % and the rate's rise in percentage points (P1-28); the paper's heading is "The largest loan the business can repay". The CMA's first screen names the working-capital limit, and its 25%, 5% and ₹5 crore come from `TURNOVER` in `engine/data/cma.json`; Form I says when the need is over the line (P1-24). The eligibility's lead names the largest loan, its paper notes are in the third person ("the applicant's salary", "the last ITR"), and its no-income, nothing-counts and stuck lines are rewritten with no "our fault" (P1-25). The projections, report and schedule use the DSCR's labels, the report's hints and buttons say their real names, and the schedule's interest says when the holiday's interest is in it (P1-21, P1-08, P1-30, P1-22). The estimate says "a few questions" and "our list of rates", the home tiles name their measure, and the sample line ends at what the document shows (P1-23, P1-26).
- **Carried:** from the review: on the CMA first screen above the line, the line `F.above` shows twice (`Front.tsx`, drop the `cma-above` paragraph there); the CMA bars still type "25% of sales" and "5% of sales", and `aboveLineText` in `engine/cma.ts` still types "₹5 crore" (read `TURNOVER`); the eligibility page now says "the applicant's" where it spoke to "you" (a voice for the shared helpers: "your" on the page, "the applicant's" on the paper); the schedule's paper says plain "Interest" where the page says the holiday's interest is in it; "Target" is still used in `dscr/words.ts` and a few engine lines (`engine/dscr.ts`, `engine/dscr-plan.ts`); NOTHING_LINE's "needs both boxes ticked" is not true of a pension or of incomes that ask no ticks; a rate that holds at any rise gets no tile; "The benchmark is ₹1.25" can read as a sum (say "Lenders look for ₹1.25 for each ₹1"); Form I's over-the-line row has an empty amount (show it as a note); the PMEGP notice beside the scheme choice, in ₹ (P1-08), was not done.
- **For Rahul:** the schedule's "Loan repaid" stays: it is the loan, and the holiday's added interest sits in "Interest", so the two add to what is paid.

## COPY6, done (14-12-2026)

- **Merged:** Prices drops "Free, always" and every "stays free", on Refunds too (D-BIZ-63); a plan is "30 days or a year", "₹999 for 30 days" (`periodOf`, P2-15); its AI reads come from the data in one line, `READS_SAID` ("Enterprise, 90 a calendar month, shared by its one account", as the Worker counts them until seats, D-BIZ-60); "no adverts" shows only when ads are on; no line promises an emailed invoice (P1-19); a pass opens "in the browser you paid in"; Refunds names its four cases once, in one list; the account's delete says the plan ends unrefunded, the log lines stay `LOG_DAYS` days and the backups lapse within 30 (P0-11); a failed payment or account call never shows the server's bare code (`payProblem`, `said`); Privacy drops the AI draft no page offers, names the CMA and projections reads and the session sent when signed in, says "do your clients", and keeps "little that names you" (P1-18); the plan sign-in and renew lines link to the account page; the GST sum says ₹; the eligibility paper says when the property limits a wanted loan (COPY2 carried).
- **Carried:** from the review: Refunds and Terms do not yet say that deleting an account ends its plan unrefunded (only the delete sheet says it); Refunds still says the wrong-figure case a second time under "After the document opens" (fold the correction into the list item); Privacy says we hold Razorpay's payment record "as the tax law asks" while deleting an account wipes the plan payments (`planRowsGone`): say where that record is kept, or drop the clause (Rahul's, as it touches tax law); the report's "cannot move up" refusal and the account's 403 "not open yet" now show the general line (map each); `engine/data/price.json` `plansWhy` still says "the device it was paid on" (not shown); COPY2 to COPY5's other carried lines stand (the KEPT_LINE "this browser only" in `fields.tsx` among them).
- **For Rahul:** Enterprise holds 90 reads a month shared by its one account until seats are built (D-BIZ-60); say if it should hold 30 until then. The Terms say "Today the answer on every page is free": a fact, not a promise.

## COPY7, done (14-12-2026)

- **Merged:** the slop check reads what it missed (audit section 7). Script strings are found by `@babel/parser` in place of the quote-matching regex, which lost its place at an empty string followed by an apostrophe and read about a third of the strings. The check now reads every string and template of two words or more, 18,651 of them, and the data files inlined as `JSON.parse(...)` value by value. In scripts it reads "Rs." before a figure, a dig at accountants and "Not understood", not only stock phrases. On pages it reads the attributes (`aria-label`, `title`, `alt`, `placeholder`), the Open Graph fields, and the header and footer once a build. "Not understood" is a rule of its own. Each rule has a failing and a passing test in `tests/slop.test.ts`.
- **Fixed by the new reads:** "Rs. N" became ₹N and "paper" became "document" in the notes and sources of `engine/data` (the price library, the report's trades and rules, the architect, DSCR, CMA, tax, schedule and accounts data); the DSCR document's "(not understood)" now says what it could not read ("not read as a percentage", "as a figure", "as a month"); "the most they can bring is not typed" on the report and CMA, and "a month to live on", rewritten; the PMEGP para 9 and PMFME para 4.1 quotes are paraphrased in ₹, without quote marks; an outside floor is "jointless", not "seamless".
- **Rule changes (true false alarms, each with a test):** "seamless joint(s)" passes, the builder's word for a solid-surface counter ("seamless experience" fails); a stock word followed by a digit is a row's name ("PAPER1d") and passes.
- **Carried:** "may fall by" and "leverage" as a ratio hit nothing today; change their rules with a test when a true use appears. Audit item 5 (the documents' words) was done by COPY3; audit item 6 (a test that the privacy page's claims are reachable, P1-18) stays open. COPY2 to COPY6's carried lines stand.
- **For Rahul:** nothing to decide.

## COPY8, done (14-12-2026)

- **Merged:** the eligibility page's voice: the shared lines in `site/src/eligibility/words.ts` take a `Voice` ('page' or 'paper'), so the page says "your salary", "you keep", "you do not own the home you live in" and the document keeps "the applicant's"; `NOTHING_LINE` became `nothingLine`, which names only the causes the case has (boxes not ticked, cash, future rent without an owned home) in place of "needs both boxes ticked". The small carried points: Terms and Refunds say that deleting an account ends its plan with its days unrefunded; Refunds says the wrong-figure correction once; the DSCR's shown "target" lines say "benchmark" (engine/dscr.ts, dscr-plan.ts, cases/run.ts, the DSCR's words); `misread.month` drops its second "as a month"; "benchmarks miss" → "benchmarks missed" (DSCR, report); the account page's "sealed on each one" and "a folder for each client"; Privacy's "or complain to us"; the report cover's "Made using Arthaganit." and "{name} seeks a term loan". `PRODUCT.md` is up to date: the name Arthaganit (D-BIZ-31), the prices read from `engine/data/price.json` in ₹ with no GST yet, the full list of pages and tools (eligibility, projections and the repayment schedule added). `docs/DESIGN.md`: "can repay up to" and ₹ for "Rs.".
- **Carried:** audit P1-18 (a test that the privacy page's claims are reachable); P1-15 (the figure casts), P1-16 (the sample builder) and P1-29 (the home at 390) belong to layout rows, not copy; the CMA's F.above said twice in `site/src/cma/Front.tsx`; "Lenders look for ₹1.25 for each ₹1" in place of "The benchmark is ₹1.25"; price.json's plansWhy "the device it was paid on"; `TYPED_FIX.amount` unused in `RepaySchedule.tsx`; "I cannot bring more money" (first person on the locks: a button the borrower speaks, kept by choice). "target" stays only in code comments and the internal check `engine/prove/examine.ts`.
- **For Rahul:** two lines in law are yours: Privacy keeps the Razorpay record "as the tax law asks" while the account's plan rows go at deletion (confirm the period), and Terms still need the business's legal name (audit P3-04).
