# Copy and UX communication audit, 14-12-2026

Skill `human-copy-ux-audit`, run across the whole repository. Also loaded: `no-slop`, `show-dont-tell`, `smooth-flow`, `walk-and-space`, `frontend-design:frontend-design` and `lender-documents`. No source file was changed. This report is the only file written in the repo.

## 1. Executive assessment

**Borrowers.** The tools mostly read plainly. The DSCR answer ("Yes … ₹13.97 lakh") is clear, and the UXR1/UXR2 word passes show. Three things let them down:
- The errors say "Not understood. Type …" in about twenty places and never name the field.
- Five dead ends say "Please report this" and give no way to do it.
- Key terms (DSCR, FOIR, LTV, "library") go unexplained where the borrower first meets them.

**Lenders and accountants.** The generated documents carry this audit's most serious problems:
- The schedule PDF, including the public sample, prints an internal note naming "Claude", a row id and "until Rahul confirms".
- The project report prints a broken bracket from an internal reference, and a disclaimer that D-UX-439 forbids.
- Several annexes tell the lender which screen of the tool to look at.

**Everyone.** Several site-wide claims no longer match the code:
- About says what you type "is never sent to us", though AI reads and account sync both send data.
- The delete dialog says "everything we hold goes at once", though a log is kept.
- Pricing promises an invoice email that no code sends.
- The home headline promises to "get your credit facility renewed", and ends on a broken phrase, "building a new."

**Counts (consolidated):** 11 P0, 30 P1, 16 P2, 6 P3. These come from 159 raw findings by eight readers, merged into patterns. Four of the P0s are one-line fixes. Five need Rahul's or legal's word before the words change (section 9, batch 0).

## 2. Scope, method and limitations

**Read.** Every route in `site/src/pages/`, the shared parts (`site/src/worked/`, `fields.tsx`, `Base.astro`, `Downloads.tsx`, `PlanBuy.tsx`, the account pages), every tool's `words.ts`, model and components, the document builders (`site/src/doc/`, each tool's `document.ts`, `engine/report-compose.ts` and the libraries under `engine/data/report/`), the shown fields of `engine/data/*.json`, and the Worker's user-facing errors. The work was split among seven source readers (DSCR, project report, CMA and eligibility, estimate/projections/schedule, documents, legal/privacy/AI, and the shell/home/pricing) plus one visual reader. I checked every P0 against its source line myself.

**Run.**
- `npm run build`: passes, 37 pages.
- `npm run slop`: passes ("37 pages, none reads as machine copy").
- A coverage measure of the slop check's built-script reader, using Babel tokens (`/tmp/claude-0/s/480572623668/scratchpad/bundle-cover.mjs`).
- A Playwright capture at 390 and 1440 px, light and dark, of each tool's first screen, its worked example and an error. 140 PNGs are in `/tmp/claude-0/s/480572623668/scratchpad/shots/`.

**Limitations.**
- **The visual review is partial.** It was stopped early, as you asked: no reader should keep running. Only the home at 390 and the DSCR first screen and answer were read by eye. Dark mode, the 1440 px answers, error states, reduced motion, accessible names and the other six tools were captured but **not reviewed**. Treat them as unreviewed, not as clean.
- No state behind a login or a payment was walked. No PDF, Word or Excel file was opened as a file: the document findings come from the builders and data. The two "same figure, two casts" findings (P1-15) need a run through `money-maths-checks`.
- The DSCR reader did not read `MakeItWork`, `CheckStep`, `Losses`, `Fold`, `Mend`, `viable` or `what-if` in full.
- Line numbers are as of commit `HEAD` on 14-12-2026.

**Where the source documents conflict, and what this report followed:**

| # | Conflict | Status | Followed |
|---|---|---|---|
| 1 | `PRODUCT.md` "Name: Project FinSight" against `site.ts` and D-BIZ-31 "Arthaganit". DESIGN.md says "FinSight's own" look, and `ToolHead.astro`'s comment says "FinSight's look" | Open | Arthaganit (D-BIZ-31). "FinSight" never reaches the built site |
| 2 | `PRODUCT.md` "Rs. 999 a report; Rs. 6,500 a year" against `engine/data/price.json` (DSCR ₹199, D-BIZ-54) and the monthly plan at ₹999 (D-BIZ-58) | Open | The engine's prices |
| 3 | `PRODUCT.md` "Pages now" leaves out eligibility, projections, schedule, pricing, about, account, clients, samples and the guides | Open | The live routes |
| 4 | DESIGN.md (three moments) quotes "can carry up to about ₹12.36 lakh", against EL-22's "supports" | Open. Live code still says "carry" (P1-04) | EL-22 |
| 5 | STOCK bans "seamless", "may fall by", "may rise to" and "leverage" everywhere | Open. "seamless joints" in `engine/data/library/kitchen.json:24` is correct and is only safe because the check misses it (section 7) | Domain use protected |
| 6 | D-UX-439 (no disclaimers, no "the lender decides") against lines printed in documents (P0-10, P1-10, P1-11) | Open | D-UX-439 |
| 7 | DESIGN.md names `npm run design-review` and `npm run look`, and the writer agent names `npm run load`. None is in `package.json` | Open | P3-02 |
| 8 | "As a person would to a friend" (EL-22) | Read as plain, never chatty | Not a conflict |
| 9 | **New.** CLAUDE.md rule 13 says to mark lender values "unverified", while D-UX-439 bans saying what a document is not. The documents print "illustrative … needs review" (`engine/sure.ts`) | Open, for Rahul | Flagged at P1-10 |
| 10 | **New.** `price.json:52` `freeWhy` says the estimate is free "until he says", against `pricing.astro:123` "Free, always". The `free` list leaves out projections | Open, for Rahul | P1-09 |
| 11 | **New.** UXR1 settled "building a new one", but `Headline.astro:30` still has the old words | Settled, not applied | P0-01 |
| 12 | **New.** The lender-documents skill says "There is no status line once it is complete", but the DSCR prints one | Open | The skill (P1-11) |
| 13 | **New.** "Provisional" per D-UX-247 against D-UX-88 (only while figures may change) in the report | Open | D-UX-88 |

**The intended voice** (DESIGN.md, `docs/lessons/words.md`, the skill):
- Plain and direct, a careful finance professional to a borrower.
- One word for one idea. Income "supports" a loan; "the limit" restrains it.
- "Ready to take to your lender", never "accepted".
- No equations in a sentence. Money in lakh and crore in a sentence, full rupees in a table.
- No disclaimers. No digs at accountants. AI text marked as a draft.
- Documents formal, in the language of a CA's statement.

## 3. Findings summary by priority

| ID | Sev | Category | Surface | Problem |
|---|---|---|---|---|
| P0-01 | P0 | Grammar | Home headline | "…or building a new." |
| P0-02 | P0 | Misleading claim | Home headline | "get your credit facility renewed" promises a lender's decision |
| P0-03 | P0 | Privacy claim | `/about/` | "It is never sent to us" is false (AI reads, account sync) |
| P0-04 | P0 | Grammar | `/pricing/` plans | Subheading has no main clause |
| P0-05 | P0 | Financial meaning | Eligibility answer and PDF | "Your income supports up to ₹X" when the property, not income, caps X |
| P0-06 | P0 | Financial meaning | Projections fix lead | "finds the funds short" says the opposite of the fix |
| P0-07 | P0 | Contradictory status | Schedule | An empty box is labelled "Not understood" |
| P0-08 | P0 | Document, trust | Schedule PDF/Word/Excel and sample | Prints "Set by Claude for REPAY1 … until Rahul confirms" |
| P0-09 | P0 | Document, grammar | Project report annex | Prints "(Row CONV3, 13-12-2026." with an unclosed bracket |
| P0-10 | P0 | Disclaimer (D-UX-439) | Project report method | Prints "Our own reading, not a lender's norm…" |
| P0-11 | P0 | Privacy claim | Account delete | "Everything we hold goes at once"; a log is kept (legal to confirm) |
| P1-01 | P1 | Error language | All tools | "Not understood. Type …" names no field (≈20 places) |
| P1-02 | P1 | Recovery | DSCR, estimate, report, CMA, schedule | "Please report this" with no way to report |
| P1-03 | P1 | Unexplained term | DSCR, eligibility, estimate, CMA | DSCR, FOIR, LTV, "library", MPBF not explained at first use |
| P1-04 | P1 | Word lesson EL-22 | DSCR, eligibility | "carry" and "holds" for what supports and limits a loan |
| P1-05 | P1 | Unit lost | DSCR answer | "each ₹1 the loan takes has 1.10 of cash" |
| P1-06 | P1 | Financial label | DSCR | "the loan takes" labels debt service that includes running loans |
| P1-07 | P1 | Two names, wrong unit | DSCR | benchmark/target; chips in months while the step asks years |
| P1-08 | P1 | Wrong premise | Project report | Rate and tenure hints point to a sanction letter not yet issued |
| P1-09 | P1 | Unsupported claim | Pricing, report levels, home, eligibility | "Most asked for", "most lenders ask for", "Free, always", "bank-ready", "most often 75" |
| P1-10 | P1 | Disclaimer, Rahul | Report, DSCR, CMA, projections documents | "the sanction letter decides", "each lender sets its own", "illustrative … needs review" |
| P1-11 | P1 | Status, disclaimer | DSCR document | Complete statement still prints "Status: … A lender will still ask…" |
| P1-12 | P1 | Audience | Document annexes | Lender annexes give screen directions ("in Professional mode") |
| P1-13 | P1 | Audience | Documents | Lender text addresses the user: "You apply for", "What we asked" |
| P1-14 | P1 | Financial meaning | DSCR in report | "the business earns at least X times what it must pay" (DSCR is cash) |
| P1-15 | P1 | Figures, verify | DSCR and estimate documents | One figure shown with two casts (3,42,603 vs 3,42,602) |
| P1-16 | P1 | Sample honesty | `/samples/` | Sample report built by another builder than the paid one |
| P1-17 | P1 | Audience | Report "At a glance" | Headings are wizard step names ("What you sell") |
| P1-18 | P1 | Privacy and AI claims | Privacy, About, CMA read, tools | AI drafting described but not offered; the AI read hides the provider; "browser only" while sync is on |
| P1-19 | P1 | Payment claims | Pricing, account, pay gate | Invoice email no code sends; AI reads 30 each vs 90 shared; raw errors |
| P1-20 | P1 | Contradiction | `/refunds/` | "but for one reason" after a second reason is given |
| P1-21 | P1 | Unclear metric | Projections | An unnamed ceiling; "Half the year is over" on any date; "work for the bank?" |
| P1-22 | P1 | Financial label | Schedule | "Loan repaid" = amount borrowed when holiday interest is added |
| P1-23 | P1 | False count | Estimate | "six questions" (5 for a shed, 7 for commercial) |
| P1-24 | P1 | Financial meaning | CMA | "A bank may lend ${limit}" is all banks together; above ₹5 crore says turnover method |
| P1-25 | P1 | Compressed, contradictory | Eligibility | "To one scale: the lowest is the most you can borrow."; "our fault, not your answers" |
| P1-26 | P1 | Metaphor for metric | Home tiles | "The weakest year's cover"; "The EMI a month for 77 months" |
| P1-27 | P1 | Unclear status | DSCR, report, projections rail | "Name not added yet" heads the case before a name is asked |
| P1-28 | P1 | Equation in sentence | DSCR sensitivity box | Four clauses and two figures in one sentence |
| P1-29 | P1 | Visual | Home at 390 | Moving mark covers "report"; grey clauses read as disabled |
| P1-30 | P1 | Unclear CTA | Project report | Points to "Check", "Fix it for me", which nothing is called; "Change the words" opens facts |
| P2-01…16 | P2 | Various | | Section 4, table |
| P3-01…06 | P3 | Housekeeping | | Section 4, table |

## 4. Detailed findings

### P0-01 · P0 · Unnatural English (broken grammar)
- **Where:** `site/src/home/Headline.astro:30`, route `/`, the headline · screenshot `shots/home-first-390-light-view.png`
- **Now:** "…and work out the estimate for upgrading your home or building a new."
- **Surface:** the first sentence of the site, in its approved long form (D-UX-442)
- **Reader:** every visitor
- **Why it fails here:** "a new" has no noun. UXR1 (`docs/rows/UXR1.md:86`) settled "building a new one", but the change never reached the file.
- **Replace with:** `{ w: 'building a new one', … tail: '.' }`. Words only; the order and the moving marks stay.
- **Check before merging:** `nowrap` still holds at 390 px with one more word.
- **Confidence:** High · **Status:** confirmed user-facing copy

### P0-02 · P0 · Misleading claim
- **Where:** `site/src/home/Headline.astro:25`
- **Now:** "get your credit facility renewed,"
- **Surface:** home headline, the CMA clause
- **Reader:** a business owner whose limit is up for renewal
- **Why it fails here:** only the lender renews a facility. The tool prepares the CMA data for the renewal. The skill names this exact phrase as a misleading claim.
- **Replace with:** "prepare the CMA data to renew your credit facility,"
- **Check before merging:** Rahul approved the headline's words with HOME6 (D-UX-442). This is a change of words, not of structure, but it is his line: ask him first.
- **Confidence:** High · **Status:** confirmed user-facing copy

### P0-03 · P0 · Trust and disclosure (privacy claim)
- **Where:** `site/src/pages/about.astro:14` (step 1 of "how a figure is made")
- **Now:** "What you type is worked out in your browser. It is never sent to us."
- **Surface:** `/about/`, first step
- **Reader:** borrower or accountant deciding whether to type client figures
- **Why it fails here:** two features send data. First, the CMA and projections AI read sends a statement's text to our server and on to Google (`privacy.ts:42`). Second, account sync sends clients, sealed (`privacy.astro:18`). The same page says so at `about.astro:43`. The sentence is false in both cases, and contradicts its own page.
- **Replace with:** "Your figures are worked out in your browser. They leave it only when you choose: a statement you send for the AI to read, or your clients, sealed, if you keep an account."
- **Check before merging:** match `site/src/privacy.ts` and `/privacy/` word for word; legal to confirm.
- **Confidence:** High · **Status:** confirmed user-facing copy

### P0-04 · P0 · Unnatural English (broken grammar)
- **Where:** `site/src/pages/pricing.astro:51-52` (`plansSub` while `price.json` `live` is false)
- **Now:** "Once paid downloads start, for anyone who makes documents for many borrowers: every document, at every level, for a month or a year."
- **Surface:** `/pricing/`, the plans subheading
- **Reader:** accountant or DSA comparing plans
- **Why it fails here:** the sentence has no main clause. The live version ("For anyone who…") is a heading-style fragment, but the not-live prefix turns it into a broken sentence.
- **Replace with (not live):** "Once paid downloads start, a plan gives anyone who makes documents for many borrowers every document, at every level, for a month or a year."
- **Check before merging:** the `LIVE` version still reads; `npm run slop`.
- **Confidence:** High · **Status:** confirmed user-facing copy

### P0-05 · P0 · Unclear financial communication (financial meaning changed)
- **Where:** `site/src/eligibility/Eligibility.tsx:336`; `site/src/eligibility/document.ts:130`
- **Now:** "Your income supports up to **{rs(main.largest)}**." / "fits inside the ${rs(main!.largest)} the income supports"
- **Surface:** eligibility answer, under the loan asked; the eligibility PDF
- **Reader:** home-loan borrower; lender reading the PDF
- **Why it fails here:** `engine/eligibility.ts:1848-1849` sets `out.carries = m.carries ?? m.largest` and `out.limit = m.capped ? 'property' : 'income'`. When the property's value caps the loan, `main.largest` is the property-capped figure, not what income supports. The page's own limits table knows this: `Eligibility.tsx:290` shows `e.carries` for income in that case. The sentence names the wrong limit.
- **Replace with:** when `e.limit === 'property'`, "The property's value limits the loan to **{rs(main.largest)}**; your income supports up to {rs(e.carries)}." Otherwise keep "Your income supports up to …". In the PDF, the same split.
- **Check before merging:** a property-capped case in `tests/` (eligibility) reads both figures; `money-maths-checks`.
- **Confidence:** High (code path read) · **Status:** confirmed user-facing copy and document output

### P0-06 · P0 · Financial meaning (says the opposite)
- **Where:** `site/src/projections/words.ts:114` `fixWhat`, read at `words.ts:105,113` and `projections/model.ts:245`
- **Now:** "…meets every benchmark missed and finds the funds short"
- **Surface:** every fix lead on the projections page
- **Reader:** borrower choosing a fix
- **Why it fails here:** "finds the funds short" reads as "discovers a shortfall", which is the problem, not the fix.
- **Replace with:** `funds && 'covers the shortfall in funds'`
- **Check before merging:** the joined sentence reads with one part and with both.
- **Confidence:** High · **Status:** dynamically generated text

### P0-07 · P0 · Contradictory status, Weak error language
- **Where:** `site/src/schedule/RepaySchedule.tsx:284` (`amount`), shown through `:404 → :493 → :618`
- **Now:** status "One box is still empty:" with the chip "Not understood. Type like 25 L or 1.2 Cr."
- **Surface:** repayment schedule, amount box left blank
- **Reader:** borrower
- **Why it fails here:** the box is empty, not misread. The chip blames an entry that was never made, under a heading that says the box is empty.
- **Replace with:** empty: "Loan amount, for example 25 L or 1.2 Cr". Misread: "Type the loan amount as a figure, for example 25 L or 1.2 Cr."
- **Check before merging:** the reader's trace from empty to this string; `fields.tsx:120` tests `/^Not understood/` to mark a box invalid (P1-01), so change that test with the words.
- **Confidence:** Medium (string verified; empty-path trace is the reader's) · **Status:** confirmed user-facing copy

### P0-08 · P0 · Trust (internal note printed), Audience mismatch
- **Where:** `engine/data/schedule.json:6` `status`, printed by `site/src/schedule/document.ts:115` ("Conventions dated …: ${DATA.status}"). Also in `/samples/`.
- **Now:** "Set by Claude for REPAY1 from the conventions engine/loan.ts already follows … not checked against a lender's own schedule … (unverified until Rahu[l confirms])". The conventions also carry ids such as "SCHED2, UX-20.13".
- **Surface:** schedule document, section 4 "How it is worked", in PDF, Word and Excel, and the public sample
- **Reader:** lender, accountant
- **Why it fails here:** a lender reads an AI's name, a row code, a file path and the owner's first name in a client's document, followed by a disclaimer (D-UX-439).
- **Replace with:** print only the dated conventions: "Conventions as at {date}." Keep `status` as a data note that no builder prints. Strip codes from each convention line as `forLender` does.
- **Check before merging:** `tests/no-disclaimers.test.ts` exempts `status`, `source` and `note` fields as "never printed" (section 7). Prove they are not printed, or remove the exemption.
- **Confidence:** High · **Status:** document output

### P0-09 · P0 · Document grammar, Internal reference printed
- **Where:** `engine/data/report.json:93` (`wcUsed`), passed through `forLender` (`site/src/dscr/document.ts:547`)
- **Now:** "…grow with the business (Row CONV3, 13-12-2026." The source is "(Row CONV3, 13-12-2026; docs/CONVENTIONS.md rows 34 and 71)". `split(/; docs\//)` cuts it before the closing bracket, and the later bracket-stripping regex no longer matches.
- **Surface:** project report, assumptions annex
- **Reader:** lender
- **Why it fails here:** a broken bracket and an internal row code in a formal annex.
- **Replace with:** move the reference out of the shown text in `report.json`. Fix `forLender` so it strips a bracket that holds a row code (`Row [A-Z0-9]+`) whole.
- **Check before merging:** a test that no printed line holds "Row ", "docs/" or an unclosed bracket.
- **Confidence:** High · **Status:** document output

### P0-10 · P0 · Disclaimer (D-UX-439), Trust
- **Where:** `engine/data/report.json:63` `status`, printed via `site/src/report/document.ts:273-274` (`WORTH.status`)
- **Now:** "Our own reading, not a lender's norm: a lender may discount at its own cost of capital or a hurdle rate, … it never changes the verdict"
- **Surface:** project report, the method (net present value and IRR)
- **Reader:** lender
- **Why it fails here:** D-UX-439 forbids a paper saying what it is not, or that the lender decides. The line also speaks of "the verdict", a page word.
- **Replace with:** state the basis only: "Discounted at {rate}% over {years} years, with no value at the end." Use the engine's slots; no new figure.
- **Check before merging:** the slots exist in the WORTH data; `tests/no-disclaimers.test.ts` gains this phrase.
- **Confidence:** High · **Status:** document output

### P0-11 · P0 · Privacy claim (legal to confirm)
- **Where:** `site/src/account/Account.tsx:195`; `site/src/account/Dashboard.tsx:355` (delete dialog)
- **Now:** "Everything we hold goes at once, and the sealed backups within 30 days; each device keeps its own copy."
- **Surface:** account notice, delete dialog
- **Reader:** accountant holding client data
- **Why it fails here:** the reader reports that the sealed log of each account is kept 366 days after deletion (`privacy.ts`, "sealed beside each line of its log"). The dialog also does not say that a paid plan is deleted with no refund.
- **Replace with:** "Your clients and documents go at once, and the sealed backups within 30 days. A record of sign-ins and payments, sealed, is kept for {days} days as the law asks. A plan ends with the account and is not refunded."
- **Check before merging:** the Worker's actual retention (`worker/src/`), the policy text, and legal. The days come from data, not from this report.
- **Confidence:** Medium · **Status:** confirmed user-facing copy, claim uncertain

### P1-01 · P1 · Weak error language (pattern, about 20 places)
- **Where:**
  - DSCR, 7 places (`site/src/dscr/words.ts`, the `bad*` keys)
  - `site/src/schedule/RepaySchedule.tsx:284`
  - `site/src/projections/Projections.tsx:75-76`
  - `site/src/estimate/PlanEstimate.tsx:75,697,713`
  - `site/src/estimate/Estimate.tsx:92,95`
  - `site/src/fields.tsx:205`
  - CMA, 7 places (`site/src/cma/words.ts`)
  - project report (`site/src/report/words.ts`)
- **Now:** "Not understood. Type like 25 L or 1.2 Cr." (the examples vary by tool)
- **Why it fails here:** it names no field and no cause, and it reads as the machine's failure, not the entry's. Each tool gives a different example for the same kind of box.
- **Replace with:** a shared `badAmount(field, example)` in `site/src/words.ts`: "Type {field} as a figure, for example {example}." Dates: "Type the date as dd-mm-yyyy." Rates: keep the existing rate line, which already says what to type.
- **Check before merging:** `site/src/fields.tsx:120` and `site/src/AmountField.tsx:13` detect an invalid box by matching `/^Not understood/`. Replace that with a flag, in the same change. Walk Rahul's repeat 1 (`walk-and-space`).
- **Confidence:** High · **Status:** confirmed user-facing copy

### P1-02 · P1 · Weak recovery (pattern)
- **Where:**
  - `engine/dscr.ts:356`, shown at `dscr/Calculator.tsx:850` ("The two computations disagree … Please report this.")
  - `engine/estimate.ts:38`
  - report and CMA internal-error lines
  - `schedule/RepaySchedule.tsx:637` ("Please tell us…")
- **Why it fails here:** no link, address or button is given, so the reader is stuck.
- **Replace with:** "The two ways of working this out do not agree, so no figure is shown. Write to us from the Contact page and we will look into it." Make "Contact page" a link to `/contact/`. One shared line.
- **Confidence:** High · **Status:** confirmed user-facing copy

### P1-03 · P1 · Unclear financial communication (terms not explained at first use)
- **Where:**
  - DSCR: `dscr/words.ts:323-326`. A plain definition exists at `words.ts:311` (`intro.lead`) but is unused.
  - FOIR and LTV in eligibility (`eligibility/words.ts`, the limits table).
  - "library" in the contractor's-quotation check: `estimate/Estimate.tsx:124,136,143`, `estimate/model.ts:196-199`.
  - MPBF, never named in CMA Form I (`cma/`).
- **Replace with (first use, borrower screens):**
  - "DSCR (debt service coverage ratio): how many times the year's cash covers the year's loan payments".
  - "FOIR: the share of monthly income that goes to EMIs".
  - "LTV: the loan as a share of the property's value".
  - "our list of rates for materials and work" for "library".
- **Check before merging:** documents keep the formal term; the definition does not repeat on every screen (Say it once).
- **Confidence:** High · **Status:** confirmed user-facing copy

### P1-04 · P1 · Word lesson EL-22 broken (pattern)
- **Where:**
  - "carry": `dscr/words.ts:302` ("the largest your figures carry"), `eligibility/Mend.tsx`, and a bundle string "so it can carry the average past a benchmark".
  - "holds": `dscr/words.ts:691,742-745,764,812` ("no benchmark to hold it against").
  - "what holds it": `eligibility/Eligibility.tsx:4` (comment only; not reported).
- **Replace with:** "the largest loan your figures support"; "what limits it"; "no benchmark to test it against".
- **Not a finding:** "Whether the house can carry the new floors is for a structural engineer" is correct structural language.
- **Confidence:** High · **Status:** confirmed user-facing copy

### P1-05 · P1 · Unit lost
- **Where:** `site/src/dscr/words.ts:703-704` (`aboveRatio`, `belowRatio`), called at `dscr/answer.ts:108,112` with `low.text`, a bare ratio
- **Now:** "each ₹1 the loan takes has 1.10 of cash; lenders look for 1.25."
- **Why it fails here:** the ₹ is dropped before the figure, so "1.10 of cash" has no unit.
- **Replace with:** "For each ₹1 due on the loans, the year has ₹{yours} of cash. The benchmark is ₹{bench}." Pass the figure with its ₹, or build the ₹ in the string.
- **Check before merging:** `bench` is from `engine/data/dscr.json`, never a literal.
- **Confidence:** High · **Status:** dynamically generated text

### P1-06 · P1 · Financial label
- **Where:** `dscr/words.ts:696-715,773` ("the loan takes", "What the loan takes", "Loan takes, B")
- **Why it fails here:** B is debt service on all loans, running ones included (Mend shows "Of which, loans already running"). With a running loan, "the loan" reads as the new loan alone.
- **Replace with:** "Due on the loans, B" / "what is due on the loans"
- **Confidence:** Medium (misleads only when running loans exist) · **Status:** confirmed

### P1-07 · P1 · One idea, two names; wrong unit
- **Where:**
  - `engine/dscr.ts:912-915,933,970` and `dscr/Worked.tsx:544-545,567-568`: "Misses the benchmark: … is below the target", and the box "Average DSCR target".
  - `dscr/Calculator.tsx:476-500`: a still-needed chip says "Whole tenure in months" while the step asks years, and "this year's profit" while the walk asks for the latest audited year.
- **Replace with:** "benchmark" throughout. The chip copies the step's own unit and wording.
- **Confidence:** High

### P1-08 · P1 · Wrong premise
- **Where:** `site/src/report/words.ts:155-158`
- **Now:** "From the bank's offer or sanction letter: type 10 for 10%." / "From the sanction letter: the years to repay after the holiday, 5 here."
- **Why it fails here:** a project report is written before sanction. Most borrowers have no sanction letter yet.
- **Replace with:** "The rate the bank has quoted, or the one you expect: type 10 for 10%." / "The years to repay after the holiday, as the bank has quoted or you expect: 5 here."
- **Confidence:** High

### P1-09 · P1 · Unsupported claims (pattern)
- **Where and now:**
  - `engine/data/report/rules/levels.json:17`: "The full report most lenders ask for: …"
  - `pricing.astro:81`: "Most asked for"
  - `pricing.astro:123`: "Free, always" (conflict 10)
  - `pages/index.astro:19,31-41`, `about.astro:17`, `site-map.astro:70`: "in the format lenders expect" and "A bank-ready loan file has seven parts"
  - eligibility: "most often 75" and "common Indian banking practice" (no dated source, rule 13)
- **Replace with:**
  - "The full report: every chapter, each ratio worked, and how the figures stand if sales fall or costs rise."
  - "Our default"
  - "Free"
  - "laid out as a lender reads them"
  - "Seven tools for a loan file: …"
  - the eligibility figures sourced in `engine/data/` with a date, or the claim dropped
- **Check before merging:** the eligibility figures need a dated source before any wording; Rahul decides "always".
- **Confidence:** High

### P1-10 · P1 · Disclaimers in documents (D-UX-439), for Rahul
- **Where:**
  - `engine/data/report/library/close.json:65`: "the sanction letter decides"
  - `close.json:76`: "to be set from a dated source"
  - `engine/data/dscr.json:310`: "Lenders set their own level for it…"
  - `dscr.json:279`: "arithmetic, not a norm"
  - `dscr.json:195`: "does not audit them"
  - `engine/data/defaults.json:24`: "each lender sets its own"; it also prints a file name, "dscr.json"
  - `engine/data/cma.json:55`: "15 days is our own choice, from no published source"
  - `engine/sure.ts`, the "How sure the rules are" block in the CMA, projections and report: "illustrative: an example or our own choice, not a rule" and "needs review: not yet confirmed at its source"
- **Why it fails here:** each tells the lender what the document is not, or that the lender decides. That is the class D-UX-439 bans. The `sure.ts` block may also be false for the published turnover method.
- **Replace with:** state the basis only ("Average DSCR benchmark: 1.25 (source, date)"; "Days of stock assumed: 15"). The `sure.ts` block is Rahul's call (conflict 9).
- **Confidence:** High (wording) · **Status:** document output

### P1-11 · P1 · Status line on a complete document
- **Where:** `site/src/dscr/document.ts:643,655`
- **Now:** "Status: Every input given. A lender will still ask for the documents behind these figures."
- **Replace with:** no Status row once complete (the lender-documents skill); "Provisional" plus the box of what is needed while incomplete.
- **Confidence:** High

### P1-12 · P1 · Audience mismatch: screen directions in lender annexes
- **Where:** `engine/data/defaults.json:74,90,99,100,102,109,147,196,216,227`, and the CMA and projections annexes
- **Now:** "the profit asked on the first screen", "in Professional mode", "None is taken unless you type it under More options"
- **Replace with:** the basis alone, e.g. "None: the profit stated is before all interest."
- **Check before merging:** these reasons also show on screen (rule 14). Split a `shown` (page) and a `basis` (document) wording where they differ.
- **Confidence:** High

### P1-13 · P1 · Audience mismatch: documents speak to the user
| Now | Source | Replace with |
|---|---|---|
| "You apply for ${x}" | `dscr/words.ts:366` | "Loan applied for: ${x}" |
| "Your income allows up to ${rs(t.room)}" / "All your income allows" | `eligibility/words.ts:244` | "The income supports up to …" / "The whole income supports it" |
| "What we asked, and the answers given" | `eligibility/document.ts:153` | "Facts stated by the applicant" |
| "Its fact not given" | `eligibility/document.ts:126` | "${fact}: not given" |
| "The limit you have today" | `cma/model.ts:283`, `projections/model.ts:260` | "Existing working-capital limit" |

### P1-14 · P1 · Financial meaning in the report
- **Where:** `engine/data/report/library/money.json:154`, `cover-summary.json:104`
- **Now:** "the business earns at least {dscr.low} times what it must pay the bank"
- **Why it fails here:** the DSCR compares cash available with debt service, not earnings.
- **Replace with:** "the cash available covers what is due to the bank at least {dscr.low} times a year"
- **Confidence:** High

### P1-15 · P1 · One figure, two casts (verify with `money-maths-checks`)
- **Where:**
  - DSCR document: "Cash available (A)" shows 3,42,603 and "Cash before interest (A)" shows 3,42,602; interest shows 71,179 and 71,180.
  - Estimate: the abstract has "8. Doors and windows | 2,08,975" and the annex "Total of doors and windows | 2,08,976".
- **Why it fails here:** a lender checking across the page finds a rupee off. The same quantity also has two names: "cash available" and "cash before interest".
- **Replace with:** one rounding of one figure (the engine's `n`), and one name.
- **Check before merging:** this is a rounding question, not copy. It needs a worked case per `money-maths-checks`, and the estimate has no cast test today.
- **Confidence:** Medium · **Status:** document output

### P1-16 · P1 · Sample not the real thing
- **Where:** `/samples/project-report.pdf` is built with `pageDoc`; the paid download uses `reportDoc`. Their chapters, declaration and dates differ.
- **Fix (behaviour):** build the sample from `reportDoc`, marked Sample.
- **Confidence:** Medium

### P1-17 · P1 · Wizard step names as document headings
- **Where:** `site/src/report/steps.ts:23,31,33`, used as "At a glance" headings
- **Now:** "Who borrows", "What you sell", "Your report"
- **Replace with:** "The borrower", "Products and sales", and a heading that names that group's contents (for example, "Loan and level of report").

### P1-18 · P1 · Privacy and AI claims against the code (pattern; legal to confirm)
| Now | Where | Why | Replace with or check |
|---|---|---|---|
| AI drafting of the report's words described as a choice | `privacy.ts:43,79-80`, `privacy.astro:16`, `about.astro:43` | `site/src/report/Words.tsx` is imported nowhere: no page offers drafting, though `worker/src/draft.ts` still serves `/draft` | Drop the drafting lines until it is offered again, or offer it. `tests/privacy.test.ts` only checks that `Words.tsx` exists |
| "only its text leaves it" | `cma/Read.tsx:196-198` (also projections) | Does not say an AI reads it, who (Google), or that it leaves India | "Only the statement's text leaves your device: our server sends it to Google's AI, in the US, to read. Nothing is kept." Confirm against `worker/src/read.ts` |
| PAN, GSTIN and names in a read statement | the read path | D-DOC-34 | Verify what is sent; redact or say so |
| "Your answers are saved on this device, in this browser only" | `fields.tsx:693` (`KEPT_LINE`), 6 tools | A signed-in user's work syncs | When signed in: "…saved in this browser and, sealed, on your account." |
| "We keep nothing that names you" | `privacy.ts:91` | The account log is sealed per user | Match the retention list above it |
| "Nothing of it is kept" | `privacy.ts:80` | Leaves out the provider's own retention | Legal to confirm |
| Session sent "with a plan" | privacy | `plan.ts:80-83` sends it whenever signed in | Match the code |
| Ad cookies in the present tense; plan sells "no adverts" | privacy; `terms.astro:18`, `pricing.astro:47` | No ads run | Future tense, or drop it |
| "device" where the pass lives | `terms.astro:16`, `refunds.astro:12`, `delivery.astro:18`, `pricing.astro:38`, `Downloads.tsx:151` | The pass is per browser | "browser" |
| "a fingerprint that cannot be turned back" | privacy | True only if `CAP_SECRET` is set (`worker/src/caps.ts`) | Verify the deploy |

### P1-19 · P1 · Payment claims and raw errors
- `site/src/prices.ts:16`, shown at `pricing.astro:129`: "We email you an invoice for each payment, with no GST on it." No email is collected and no invoice code exists, while `Dashboard.tsx:217` says Razorpay sends the receipt. **Replace with:** drop the line and keep "Razorpay sends you a receipt."
- `Dashboard.tsx:214` "30 AI reads a month for each person" against `pricing.astro:105` "90 a month, shared". **Check before merging:** which is true in `engine/data/price.json`, then one sentence from it.
- `Dashboard.tsx:189`: "Each document's final copy is paid on its own…", while nothing is charged (`live: false`). **When not live:** "Every download is free today. Once paid downloads start, a plan opens every document for a month or a year."
- `PlanBuy.tsx:29`, `Downloads.tsx:112`: "sign in on Your clients" and "Renew it under Your account on Your clients". Sign-in and renewal live on `/account/`. **Replace with** a link: "Sign in or make an account, then buy it here." / "Renew it on your account."
- Errors from `worker/src/pay.ts`, `worker/src/plan.ts` and `site/src/account/api.ts:26,33,35`, shown by `site/src/pay.ts:138` and `PlanBuy.tsx:34`: "Not a paid paper." / "Bad payment." / "the payment did not check" / "offline" / "refused (${r.status})". **Replace with** one sentence per code: "We could not confirm this payment. Tap Open what you paid for to check again; you will not be charged twice." / "You seem to be offline. Check the connection and try again."

### P1-20 · P1 · Contradiction in the refund policy
- **Where:** `site/src/pages/refunds.astro:24` and `:27`
- **Now:** line 24 refunds a payment when the browser's data is cleared before the days end. Line 27: "…a payment is not refunded, but for one reason: a figure on it wrong through our working…"
- **Replace with:** "…is not refunded, except in the two cases on this page: …" Legal to confirm.
- **Confidence:** Medium (the sections may be meant as separate cases)

### P1-21 · P1 · Projections
- `projections/words.ts:85`: "above the turnover method's line: a lender works this limit another way". **Replace with:** name the ceiling from `engine/data/cma.json` `maxLimit` (₹5 crore) and the method that applies above it (the working-capital gap).
- `projections/words.ts:54` (`estHint`): "Half the year is over" on any date. Use the engine's months elapsed, or drop the clause.
- "Do these projections work for the bank?" implies acceptance. **Replace with** "Do these projections meet the usual benchmarks?" Keep "Make it work", the shared name for fixes (`smooth-flow` 11).

### P1-22 · P1 · Schedule
- The rail's "Loan repaid" shows the amount borrowed. When holiday interest is added to the loan, the principal repaid is larger, and "Interest" counts the added interest too. **Replace with** "Principal repaid" from the engine's own total, and say "includes interest added in the holiday" where it applies.
- "holiday" here; "moratorium" in eligibility, the report and `defaults.json`. Choose one (glossary, section 8; D-UX-174).

### P1-23 · P1 · Estimate's question count
- **Where:** `estimate.astro:8` meta, `estimate/worked-words.ts:55`, `estimate/model.ts:138`
- **Now:** "six questions". The count is 5 for a shed and 7 for commercial work.
- **Replace with:** "a few questions", or the count from the step list.

### P1-24 · P1 · CMA
- "A bank may lend ${limit}": the limit is the total from all banks. **Replace with** "The working-capital limit the figures support, from all banks together: ${limit}".
- Above ₹5 crore, Form I still says turnover method. Name the method that applies, and MPBF where the form uses it.

### P1-25 · P1 · Eligibility
- `Eligibility.tsx:347`: unit="To one scale: the lowest is the most you can borrow." **Replace with** "Each bar is one limit on the loan. The shortest bar sets the most you can borrow."
- "our fault, not your answers" contradicts the error's own ask. Drop the blame; say what is wrong and how to fix it.

### P1-26 · P1 · Home tiles: metaphors and compressed labels
- **Where:** `site/src/home/tiles.ts:112,116,120,128,137`; `site/src/site.ts:27`
| Now | Replace with |
|---|---|
| "The project's return, its cost paid back and more" | "Return on the project (IRR)" |
| "The weakest year's cover, ${d.lowestYear}" | "Lowest DSCR, in ${d.lowestYear}" |
| "The limit five years of forms set, ${…}" | "The limit the CMA data supports, ${…}" |
| "The limit one year's books support to ${…}" | "The limit one year's books support, to ${…}" |
| "The EMI ${s.hero.per}, after a ${…}-month holiday" (renders "The EMI a month for 77 months…") | "EMI ${s.hero.per}, after a ${…}-month holiday" (check `per`) |

### P1-27 · P1 · Unclear status on first screen
- **Where:** `site/src/dscr/words.ts:322`, `site/src/report/Review.tsx:25`, `site/src/projections/words.ts:26` · screenshot `shots/dscr-first-1440-light-view.png`
- **Now:** the case rail is headed "Name not added yet" before any name is asked.
- **Why it fails here:** on the first screen it reads as an error.
- **Replace with:** "Your case" until a name is given (walk-and-space: the rail says "Your case").

### P1-28 · P1 · Equation in a sentence
- **Where:** DSCR answer, the box beside the profit-headroom figure. The sentence is built from parts, so the reader did not find one source line; start at the engine's headroom result in `dscr/words.ts`.
- **Now:** "Profit can fall this far in every year before the average without 2031-32 misses its benchmark; or interest can rise 8.41 points."
- **Replace with:** two ledger rows: "Profit can fall by | 14.1% | before {test} misses its benchmark" and "Interest rate can rise by | 8.41 percentage points |". "may fall by" is correct here (conflict 5).
- **Confidence:** Medium

### P1-29 · P1 · Visual: home at 390
- **Where:** `site/src/home/Headline.astro` · `shots/home-first-390-light-view.png`
- At 390 the moving mark overlaps the end of "report" in the first line.
- Four of the five clauses are set in a grey that reads as disabled, and no action is in the first view.
- **Recommend:** give the mark its own space, and raise the clause colour to the body ink. Structure, order and motion stay (D-UX-442). Rahul to review by eye.
- **Confidence:** Medium (one capture)

### P1-30 · P1 · CTAs that point to names nothing has (project report)
- "Go to Check": no step is called Check.
- "Fix it for me": no control is called that.
- "Change the words" opens the fact questions, not the words.
- The PMEGP pause notice shows only in flags, and writes "Rs.".
- **Replace with:** the real control and step names (read `site/src/report/steps.ts`), and the PMEGP notice beside the scheme's choice, in ₹.

### P2 (improve)
| ID | What | Where (representative) | Replace with |
|---|---|---|---|
| P2-01 | Equations in sentences; full rupees in sentences (C13) | report Mudra/CGFMU lines; `dscr/words.ts:705` `why.average`; `guide/report-guides.ts:147,230,271,316,361,406` ("A ₹25,00,000 term loan…") | ledger rows; lakh/crore formatter for principal slots |
| P2-02 | One idea, many names | the glossary, section 8 | the one word chosen there |
| P2-03 | First person left over | `dscr/words.ts:811` "I cannot bring more money"; "Fit my budget"; `Dashboard.tsx:351` "Delete my account" | "your" (UXR2 C11) |
| P2-04 | Fragments and odd phrasing | "Any of these two." (`dscr/words.ts:729,810`), "benchmarks miss" (`:792`), "in ${n} years ahead" (`projections/model.ts:233`), "whoever draws the plan decide" (`PlanEstimate.tsx:749`), "or complain" (`privacy.ts:90`), "Reads comfortable" (`specimen.astro:33`), "(↑ where the level is a most)" (`money.json:186`), "Holds until…", "Self loan", "Used: these figures changed.", "A lender reads the same on its pages.", a double negative in eligibility, "the bank the rest" in the CMA lead | "Either of these two."; "benchmarks missed"; "in ${n} years"; "decides"; "or to complain"; "Reads as comfortable"; "a ceiling"; rewrite each in a full clause |
| P2-05 | Casual or unclear headings in lender documents | "To look at", "How sure the rules are", "How the money goes out", "Assumed until changed, as set on …"; Word and Excel "Answer" column blank when met; a "Limit" column that holds the basis; `doc.ts:98` "under each" in the PDF only | "Points to note"; "Basis of the rules"; "Repayment"; "Assumptions"; fill or drop the column; "Basis"; one wording |
| P2-06 | Benchmark hard-coded in help text (rule 13) | `dscr/words.ts:554` "1.25" | read from `engine/data/dscr.json` |
| P2-07 | Said twice | `Downloads.tsx:42` (at `:91` and `:157` together); DSCR answer at 390: "Get the statement", then the whole statement; locked buttons named "Download PDF" (the 🔒 is aria-hidden, `:124,130`) | once; one route; "Download PDF, needs payment" |
| P2-08 | "Rs." in shown text | `engine/data/library/plumbing.json` notes, shown at `PlanEstimate.tsx:428`; `bathrooms.json:17-19` in the estimate's bill; `Downloads.tsx:153-155` (GST rows, not shown yet); "(Rs. in lakh)" in `cma/template.ts` | ₹ (D-DOC-19) |
| P2-09 | Internal words on screen | "the engine"; an internal key shown in a CMA error | "the working"; the field's name |
| P2-10 | Sample labels | `specimen.astro:15,28` "made-up businesses … the report library"; `LoadExample.tsx:17,19,21` "Worked example: sample" vs the watermark "WORKED EXAMPLE" vs `/samples/` "Sample" | "three sample businesses"; one word, "Sample" |
| P2-11 | Jargon in the account | `Dashboard.tsx:88` "sealed on each"; `:345` "a folder a client" | "locked so only your passkey opens it"; "a folder for each client" |
| P2-12 | FY in two formats | year chips "27-28", text "2027-28" (DSCR) | "2027-28" |
| P2-13 | A question that does not fit every case | schedule tool card "What will each EMI be?" (some ways have no EMI); "the Code" before the National Building Code is named | "What will each payment be?"; name it first |
| P2-14 | Competing first action | "Where to find these" pill above the who-borrows radios (`site/src/words.ts` near :36) | hide it on steps with nothing to find in the books (Low confidence) |
| P2-15 | Monthly plan named "a month" for 30 days | `engine/price.ts` `periodOf`, `pricing.astro`, Renew button | "30 days" (D-BIZ-58/62) |
| P2-16 | Logo shows "Arthaganit" in some captures and "अर्थganit" in others | shots | uncertain: likely the approved morph caught mid-way; check the reduced-motion capture |

### P3 (housekeeping)
| ID | What | Where |
|---|---|---|
| P3-01 | Dead strings | DSCR `W.lead` "Seven questions" (the page asks 11), `site/src/report/Words.tsx` (imported nowhere), unused keys in `estimate/words.ts`, `worked-words.ts` and `cma/words.ts`, `ToolHead.astro` unused, Title Case fallback "Cost Estimate" |
| P3-02 | Documentation drift | `PRODUCT.md` (name, prices, "Rs.", pages: conflicts 1-3); DESIGN.md "carry" quote and "Short by Rs. 4,19,502" (line 227); missing scripts `design-review`, `look` and `load`; `docs/REVIEW-LEDGER.md` UX-51 rows say "Open" though UXR1/UXR2 merged them; `engine/drawing.ts` named in docs does not exist (it is `site/src/estimate/drawing.ts`) |
| P3-03 | Small document marks | `cover-summary.json:38` "Made using Arthaganit" with no stop; a long date in the report header vs "dd-mm-yyyy" elsewhere; "llp" in lower case (`dscr/document.ts:328` `toLowerCase`) |
| P3-04 | Terms names a trade name, not a legal person | `terms.astro:8` (D-BIZ-55): Rahul's call |
| P3-05 | "asks … for a project" | `cover-summary.json:50` → "seeks" |
| P3-06 | Shell odds | no `og:image`; the 404 page's `<main>` has no side padding; dates in two formats ("14 Dec 2026" in PlanBuy, "14-12-2026" in Downloads); the scheme note's aria-label "Not settled yet" (`SchemePage.astro:50`); the PMEGP pause worded two ways (`report-guides.ts:148,199`); preparedBy hint worded differently on the two estimate download paths |

## 5. Product-specific language review

| Tool | Terms used | One word for one idea? | Needs a first-use explanation |
|---|---|---|---|
| DSCR | DSCR, benchmark/target, debt service ("the loan takes"), cash available / cash before interest, holiday, cover | No: benchmark and target; "the loan takes" and debt service; two names for A; "What we assumed" has six names | DSCR (the definition exists, unused: P1-03) |
| Project report | levels (Basic, Standard, Professional), write-up / words / chapters / sections, holiday, Provisional, sanction letter | No: "Professional" is both a level and a mode; four names for the narrative; holiday vs moratorium | IRR, NPV, DSCR on borrower screens |
| CMA | Forms I–VI, turnover method, MPBF (unnamed), working-capital limit (four names), owes/owns vs liabilities | No: the limit has four names | Turnover method, working-capital gap, MPBF |
| Eligibility | FOIR, LTV, moratorium, "supports", tiers, "carries" (code) | Mostly; "carries" survives in Mend | FOIR, LTV |
| Estimate | library, levels, the Code, bill, abstract | Mostly | "library" (P1-03); National Building Code before "the Code" |
| Projections | turnover method, funds short / shortfall, benchmarks, limit today | No: "The limit you have today" vs existing limit | The ceiling and the method above it (P1-21) |
| Schedule | holiday, Loan repaid, balance / owed / still owed, "Rate a year" / "Rate of interest" | No | — |

Across documents the formal terms hold up well (DSCR, debt service, working-capital limit, Forms I–VI). The faults are leftovers from the screen: user-addressed lines, step names, screen directions, disclaimers and internal notes (P0-08 to P0-10, P1-10 to P1-17).

## 6. Visual and responsive review

Reviewed by eye: the home at 390 light; the DSCR first screen at 390 and 1440 light; the DSCR worked answer at 390 light. Captured but **not reviewed**: every other tool, dark mode, the 1440 answers, error states, the static pages and reduced motion (`/tmp/claude-0/s/480572623668/scratchpad/shots/`).

| Criterion | Home 390 | DSCR first (390/1440) | DSCR answer 390 |
|---|---|---|---|
| Purpose clear at once | Partly: seven lines, four clauses in grey that reads as disabled | Yes | Yes: "Yes … ₹13.97 lakh" |
| Heading reads without animation | Yes in words, but the mark overlaps "report" (P1-29); the broken end (P0-01) | Yes | — |
| Primary action obvious | No action in the first view | "Continue" clear; the "Where to find these" pill competes (P2-14) | "Get the statement" clear, but the statement then follows in full (P2-07) |
| Labels by their values | — | The rail heading "Name not added yet" reads as an error (P1-27) | The year chips "27-28" vs the text "2027-28" (P2-12) |
| Result without a long paragraph | — | — | The sensitivity box needs a four-clause sentence (P1-28) |
| Errors beside the field | not reviewed | the capture reached no number box (the first step is radios) | — |
| Colour and badges mean something | Grey reads as disabled | Yes | Yes |
| With motion reduced | not reviewed | not reviewed | not reviewed |
| Accessible names = visible labels | not reviewed | not reviewed | Locked download buttons lose "needs payment" (P2-07, from source) |
| Redundant prose before the next action | Yes, on a phone | No | The statement shown twice |

## 7. Detector assessment (`npm run slop`)

**What it catches today:** stock phrases, formula headings, a sentence said twice, a list ending alike, a long paragraph, "Rs." before a figure, digs at accountants, and the legal shell off legal pages, on `<main>` text, the title and the description of 37 pages. It passes with `KNOWN` empty.

**What it misses, with evidence:**
1. **The built-script reader loses sync.** `bundleViolations` tokenises with one regex for `"…"`, `'…'` and `` `…` ``. An apostrophe inside a template literal (`"…'s Rs. 600–800."` in `architect.*.js`) starts a 4,287-character single-quote match. The code filter (`/[;{}]|&&|\|\||==|=>/`) then throws it away. Measured against Babel's tokens, it reads **6,310 of 20,072 word strings (31.4%)**. Real misses this audit found:
   - "the most they can" in `site/src/report/model.ts:1371` and `site/src/cma/levers.ts:164,210`
   - "Papers still to come…" at `engine/data/report/rules/standard.json:28` (likely not rendered: `report-compose.ts:565-566`; uncertain)
   - **Recommend:** tokenise with `@babel/parser` (already in `node_modules`). Test: a template literal holding an apostrophe, followed by a STOCK phrase, fails.
2. **Built scripts are checked for STOCK only.** "Rs.", the accountant rule and the said-twice rule do not run there. 11 "Rs." strings reach screens or documents through scripts (P2-08). **Recommend:** run rules 7 and 8 on script strings. Test: `"Rs. 1,403"` in a script fails, and `"Rs."` in a comment passes.
3. **Attributes are never read.** `text()` strips `aria-label`, `title`, `alt` and `placeholder`. **Recommend:** extract and check them. Test: `aria-label="Seamless download"` fails.
4. **Only `<main>` is read**, so the header, menu and footer get no check. Neither do Open Graph fields. **Recommend:** read the header and footer once per build, and add `og:*`.
5. **The documents are not read at all.** P0-08 to P0-10 pass every check. `tests/no-disclaimers.test.ts` exempts `"status"`, `"source"` and `"note"` lines as "never printed", but the schedule and report print them. **Recommend:** the no-disclaimers test builds each document (as the papers' tests do) and reads its text, without the field exemption. Test: the schedule document's text does not contain "Claude", "Rahul", "Row " or "unverified".
6. **`tests/privacy.test.ts` checks that `Words.tsx` exists, not that it is reachable** (P1-18).

**False-positive risks:** "seamless joints" (`engine/data/library/kitchen.json:24`) is correct construction language. It passes today only because of miss 1: fixing the tokenizer will make it fail. Change the rule with a test that "seamless joint(s)" passes and "seamless experience" fails, and name it in the PR. Never add it to `KNOWN`. The same applies to "may fall by" in the DSCR sensitivity rows (P1-28) and to "leverage" as a ratio.

**Never** an LLM score or "AI probability" as a gate.

## 8. Terminology glossary

| Keep (domain term) | Plain explanation at first mention on borrower screens |
|---|---|
| DSCR | debt service coverage ratio: how many times the year's cash covers the year's loan payments |
| Debt service | what is due on all loans in the year, principal and interest |
| FOIR | the share of monthly income that goes to EMIs |
| LTV | the loan as a share of the property's value |
| EMI | the fixed monthly instalment |
| Moratorium | the months before repayment starts (see below) |
| CMA Forms I–VI | the bank's standard set of tables for a working-capital limit |
| Turnover method / working-capital gap / MPBF | the two ways a bank sizes the limit; MPBF is the gap method's result |
| Working-capital limit | the cash credit or overdraft the bank allows |
| IRR, NPV | return on the project; its value today at a stated rate |
| Benchmark | the level a lender looks for |
| Provisional | only while a figure may still change (D-UX-88) |

**One word where the product uses several (proposed; Rahul decides):**

| Idea | Words in use | Choose |
|---|---|---|
| The months before repayment | holiday, moratorium | "moratorium" in documents; on screens "moratorium (repayment holiday)" at first use |
| The level a lender looks for | benchmark, target, level, cover | benchmark |
| Due on loans in a year | the loan takes, debt service, what is due | debt service (documents); "due on the loans" (screens) |
| The case panel | View sheet, At a glance, Your case, Your case so far | "Your case" on screen; "At a glance" only in documents |
| What we assumed | six names | "Assumed" |
| The report's narrative | write-up, words, chapters, sections | "chapters" |
| The working-capital limit | four names | "working-capital limit" |
| A demonstration | sample, made-up, example, fictional | "sample" (UXR1) |
| Making an account | Sign up, Make an account, make one | "Make an account" |
| The paid file | final copy, document, what you paid for | "final copy" (UXR1) |
| The monthly plan | a month, 30 days | "30 days" |
| Amount still owed | balance, owed, still owed | "balance" |
| A financial year | 27-28, 2027-28 | "2027-28" |

## 9. Remediation plan

**Batch 0: Rahul or legal first (no code until answered)**
- P0-02: the headline's CMA clause.
- P0-11 and P1-18: privacy and retention claims, against the Worker.
- P1-10: whether `sure.ts`'s "how sure the rules are" block prints (conflict 9).
- P1-09: "Free, always" and the free list (conflict 10).
- P1-19: AI reads per person vs shared.
- P1-20: the refund cases.
- P3-04: the legal name.
- The glossary's choices (section 8), above all holiday vs moratorium.

**Batch 1: P0 words, one small row (S)**
- P0-01: `Headline.astro`.
- P0-04: `pricing.astro`.
- P0-03: `about.astro`, after batch 0's privacy wording.
- P0-05: `Eligibility.tsx` and eligibility `document.ts`, with a property-capped test.
- P0-06: `projections/words.ts`.
- P0-07: `RepaySchedule.tsx` with `fields.tsx`.
- Tests: preflight on these files, then `npm run slop`.

**Batch 2: documents clean of internal text (M, skill `lender-documents`)**
- P0-08, P0-09 and P0-10: `schedule.json`, `report.json`, `forLender`.
- P1-10 to P1-14 and P1-17: the data `say`/`shown`/`status` fields, `defaults.json` reasons split into page and document wordings, and the document builders.
- Detector item 5: `no-disclaimers` reads the built documents.

**Batch 3: shared errors and recovery (M, skills `smooth-flow` and `walk-and-space`)**
- P1-01: one `badAmount` helper, and replace the `/^Not understood/` matching with a flag.
- P1-02: one contact line.
- P1-27: the rail heading.
- One change in the shared parts, walked across all seven tools.

**Batch 4: terms and meaning, per tool (M)**
- DSCR: P1-03 to P1-07, P1-28.
- Report: P1-08, P1-30.
- CMA: P1-24.
- Eligibility: P1-25.
- Projections: P1-21.
- Schedule: P1-22.
- Estimate: P1-23.
- Home tiles: P1-26.
- Run `money-maths-checks` on any line that names a figure.

**Batch 5: claims on pricing, account and pay (S)**
- P1-09, P1-19, P2-15.

**Batch 6: the detector (S)**
- Section 7, items 1 to 4 and 6, each with its failing and passing test.
- The "seamless joint" rule change named in the PR.

**Batch 7: P2 and P3 polish (S each)**
- The P2 table by file; P3-01 dead strings; P3-02 docs drift.
- P1-15 figure casts, after a `money-maths-checks` look.
- P1-16 sample builder.
- P1-29 home at 390, by eye with Rahul.

**Also:** the visual review left open (section 6) is worth a short session of its own at 390 and 1440, light and dark, with reduced motion. The screenshots are already taken.

## 10. Release acceptance checklist

- [ ] No P0 open: no broken grammar, false statement, misleading lending or privacy claim, contradictory status, or changed financial meaning. **Open: 11.**
- [ ] Every P1 fixed or accepted by Rahul in words. **Open: 30.**
- [x] `npm run slop` passes with `KNOWN` empty. (Passes; see section 7 for what it misses.)
- [ ] No approval, sanction, renewal or acceptance claimed; indicative results say so. **Open: P0-02, P1-08, P1-21.**
- [ ] Every domain term is explained at first use on borrower screens; lender documents keep the formal terms. **Open: P1-03.**
- [ ] Every error names the field, what is wrong and how to fix it, beside the field. **Open: P1-01, P0-07, P1-19.**
- [ ] Every CTA says what it does; every step says where the user is and what is left. **Open: P1-30, P1-27.**
- [ ] Privacy, AI, payment and retention claims match the implementation and the policy pages; AI text is marked as a draft. **Open: P0-03, P0-11, P1-18, P1-19.**
- [x] No comparison with or dig at accountants, consultants or DSAs; no disclaimer added. (No dig found. But existing disclaimers print in documents: P0-10, P1-10, P1-11.)
- [ ] Accessible names match visible labels; content reads with motion reduced; 390 and 1440 px, light and dark, walked. **Open: partial review (section 6).**
- [ ] One word for one idea across screen, PDF, Word and Excel. **Open: section 8.**
- [x] Source-of-truth conflicts listed for Rahul, none silently resolved (section 2).
