# Arthaganit — AI-Slop, Language and UI/UX Communication Audit

**Review date:** 14 December 2026  
**Repository:** `Finance_tools-main` (uploaded ZIP: `Finance_tools-main (6).zip`)  
**Product:** [arthaganit.com](https://arthaganit.com/)  
**Focus:** User-facing words, financial explanations, labels, errors, calls to action, disclosure, page structure and visual communication.

---

## Executive assessment

Arthaganit already has a thoughtful foundation for avoiding generic AI copy. The repository contains a `no-slop` Claude skill, a `scripts/slop.mjs` detector, tests for that detector, and written product/design rules. Those controls are worth retaining.

The audit nevertheless found real copy issues in core customer journeys. The strongest problems are not a parade of fashionable words such as *seamless* or *empower*. They are more practical:

- sentences that sound translated, assembled or over-compressed;
- headings that try to describe too many products and outcomes at once;
- financial labels that use a metaphor where a named measure would be clearer;
- errors that say the user was “not understood” instead of explaining what is wrong;
- statements that may overstate what a lender will do or what happens to customer data;
- repeated explanatory copy that adds length without helping the reader decide what to do next;
- a mismatch between the product's documented UX standard and the current experience of some tools.

**The recommended direction is not to make Arthaganit sound chatty. It is to make it sound like a careful, experienced finance professional explaining the next step clearly.** Use everyday English for the interface, precise financial language where the concept requires it, and formal language in lender-facing documents.

A detector cannot establish whether a human or an AI wrote a sentence. This report flags copy and presentation that may *read* generic, unnatural, unclear or machine-assembled. The proposed replacements are editorial recommendations, not proof of authorship and not a substitute for validating the underlying financial rule.

## Priority key

| Priority | Meaning | Response |
|---|---|---|
| **P0 — Fix now** | Broken grammar or a material contradiction on a core customer-facing page | Correct before the next release |
| **P1 — High** | Can confuse a borrower, misstate a product outcome, weaken trust or obscure a financial concept | Fix in the next copy/UX pass; verify the rule where noted |
| **P2 — Improve** | Sounds awkward, vague, repetitive or visually competes with the main task | Improve as part of the next page refinement |
| **P3 — Housekeeping** | Internal documentation or maintenance inconsistency | Correct the source of truth; no urgent customer impact |

---

## 1. Scope and method

### What was reviewed

- The uploaded repository, including **318 source files under `site/src`** in Astro, TypeScript/TSX, JavaScript and JSON formats.
- A repository-wide text search for common AI-style phrases, awkward sentence patterns, repeated wording, error messages, customer-facing labels and claims.
- The existing no-slop skill, the slop detector, its tests and CI references.
- Product and design guidance in `PRODUCT.md`, `docs/DESIGN.md` and `docs/lessons/words.md`.
- Focused customer-facing copy modules for the homepage, pricing, About, Contact, CMA, loan eligibility, projections, project-report narrative and repayment schedule.
- Stored screenshots at mobile and desktop widths, including the HOME6 homepage captures, a DSCR example and a project-report journey.

The repository contains **445 Markdown files**. Documentation was used to understand intended product voice, design decisions and known UX debt; internal-only prose was not treated as customer-facing copy merely because it contained a phrase that a crude detector might flag.

### What was not done

- This was a static repository review. Dependencies and a current production build were not available in the extracted archive, so I did not run a fresh build, run the browser journeys against a local server or verify the current live deployment.
- Screenshots are stored review captures, not proof of the exact current production render. The HOME6 screenshots are associated with the 14 December 2026 design decision; the twin-AG screenshot review records captures from 12 December 2026.
- No Google Search Console, analytics, live user-testing or customer-interview data was available.
- I have not changed the source code. All changes below are recommendations.

### How to interpret findings

A phrase is not “AI slop” merely because it is in a list of fashionable words. The same term can be valid in one context and poor in another. For example, *seamless joints* is a legitimate construction description; *seamless experience* is often empty marketing language. *May fall by* can be correct financial sensitivity wording. A detector should judge the sentence, audience and meaning—not ban the word without context.

---

## 2. Most important findings

| Priority | Area | Finding | Main source |
|---|---|---|---|
| P0 | About | Broken sentence: “The same figures in give the same document out…” | `site/src/pages/about.astro:17` |
| P0 | CMA | Broken result sentence: “…the bank the rest.” | `site/src/cma/front-words.ts:85` |
| P1 | Homepage | Long, overloaded headline; implies Arthaganit can get a credit facility renewed | `site/src/home/Headline.astro:19–30` |
| P1 | Homepage | Incorrectly describes seven unlike outputs as “seven parts” of a bank-ready loan file | `site/src/pages/index.astro:31–40` |
| P1 | Homepage tiles | Labels use vague metaphors instead of the named financial measure or output | `site/src/home/tiles.ts:105–137` |
| P1 | Privacy / AI disclosure | “What you type … is never sent to us” is broader than the adjacent AI workflow disclosure | `site/src/pages/about.astro:14,43` |
| P1 | CMA | Several key instructions and result explanations are compressed or unnatural | `site/src/cma/front-words.ts:8–94` |
| P1 | Loan eligibility | Lead and repayment-method explanations are difficult to parse | `site/src/eligibility/words.ts:10,94–103` |
| P1 | Loan eligibility | No-income and calculation-failure messages are overlong or speculative | `site/src/eligibility/words.ts:172–183` |
| P1 | Pricing | “Most asked for” is shown because a level is the default, not because demand was measured | `site/src/pages/pricing.astro:81` |
| P1 | Pricing | AI extraction allowance and professional plan copy are hard to understand | `site/src/pages/pricing.astro:48,51,105` |
| P1 | DSCR | Some chart labels and report text are too vague for a financial result | Stored DSCR screenshot; see §5 |
| P1 | UX architecture | The design document itself records that non-eligibility tools do not yet pass the nine-point wizard test | `docs/DESIGN.md:52–69` |
| P2 | Projections | Multiple phrases use metaphors or compressed finance language | `site/src/projections/words.ts:51,56,85–99,122–124` |
| P2 | Contact | Privacy instruction and grievance-officer sentence sound unnatural | `site/src/pages/contact.astro:47,51` |
| P2 | Cross-product errors | “Not understood. Type…” blames the reader and does not name the expected input consistently | e.g. `site/src/cma/front-words.ts:77`, `site/src/Partners.tsx:20` |
| P2 | Project report | “The report’s words” and the AI-drafting explanation are awkward and overpacked | `site/src/report/Words.tsx:87–90` |
| P2 | Homepage visual | Long headline, inline pictograms, colourful tiles and repeated lower-page messaging compete for attention on mobile | `docs/reviews/HOME6/after-390-light.png` |
| P3 | Product documentation | `PRODUCT.md` still names the product “Project FinSight”, while current site configuration and later decisions use Arthaganit | `PRODUCT.md:59` |

---

## 3. Detailed copy findings and recommended replacements

The wording below is reproduced from the repository. Suggested replacements preserve the apparent product intent, but any phrase that describes a calculation or lending rule must be checked against the engine before merging.

### 3.1 Homepage and product tiles

#### P1 — The hero headline tries to do too much

**Source:** `site/src/home/Headline.astro:19–30`

**Current copy (assembled across segments):**

> Make the project report your bank reads, show a new loan can be repaid, get your credit facility renewed, find out the home loan you can get and work out the estimate for upgrading your home or building a new.

**Why it does not work**

- It is a long chain of commands rather than one clear product promise.
- “Get your credit facility renewed” sounds as though Arthaganit can secure a renewal. The bank makes that decision; Arthaganit can help prepare or assess the information.
- “Building a new” is incomplete and unnatural in this sentence.
- The reader has to hold several different jobs in mind before reaching the product tiles.

**Recommended H1**

> Prepare the financial documents lenders ask for.

**Recommended supporting sentence**

> Create a project report or CMA data, check whether a business can repay a loan, estimate home-loan eligibility and plan construction costs.

This is more direct and avoids implying that Arthaganit controls a bank's decision. The tiles can then name each tool and show its specific output.

**Additional closing line**

Current: “Read your business’s figures, know your loan, and have the documents ready before you meet the lender.” (`Headline.astro:32–36`)

Suggested: **“Check your figures and prepare the documents before you approach a lender.”**

Consider removing it if the page already communicates the same promise. Repetition is not useful just because the second version is animated or visually separated.

**Important design constraint:** The latest owner decision, `docs/rows/HOME6.md` dated 14 December 2026 (D-UX-442), explicitly restores the long hero and places seven clickable tiles directly below it. Do not remove that approved structure without approval. The H1 wording can be improved independently; any structural change should be tested against that decision.

#### P1 — “Seven parts” is an inaccurate description

**Source:** `site/src/pages/index.astro:31–40`

**Current copy:**

> A bank-ready loan file has seven parts: Cash flow, ratios, projections, CMA forms, schedules, eligibility and estimates.

**Why it does not work**

It groups unlike things together. Cash flow, ratios and projections may be elements in financial analysis; CMA forms are a reporting format; eligibility is an assessment; estimates are a different product. Calling all seven “parts” of a loan file creates a false taxonomy and repeats the product tiles.

**Recommendation: remove the block.**

If a short explanatory sentence is needed, use:

> Arthaganit brings loan calculations and supporting financial documents together in one place.

Only retain this if the current product scope genuinely supports that claim. Removing a redundant block is better than replacing it with a new slogan.

#### P1 — The “checked twice” claim needs an immediate explanation

**Source:** `site/src/pages/index.astro:44–56`

**Current copy:**

> Built on your own numbers, checked twice with steps shown. Five-year statements you can download.

**Why it does not work**

The fragments are not wrong, but “checked twice” can sound like a vague quality claim unless the visitor can understand what was checked and how. The sentence also combines calculation validation and document duration.

**Suggested version, only if supported by the tests:**

> Each result is calculated from the figures you enter and checked against worked examples. You can review the calculations and download the completed statements.

If “checked twice” is a specific validated process, explain that process on the relevant About page rather than leaving it as a badge-like claim.

#### P1 — Homepage tile labels obscure the actual numbers

**Source:** `site/src/home/tiles.ts:105–137`

| Product | Current label | Problem | Recommended label |
|---|---|---|---|
| Project report | “The project’s return, its cost paid back and more” | Vague, padded; hides that the figure is IRR | **“Project IRR”**; add a short explanation that IRR is the annualised project return |
| DSCR | “The weakest year’s cover” | “Cover” is not self-explanatory | **“Lowest DSCR”** with the year; explain once: “Cash available for each rupee of loan repayment.” |
| CMA | “The limit five years of forms set” | Forms do not “set” the limit; the sentence is unnatural | **“Working-capital limit”** plus the applicable method/year |
| Projections | “The limit one year’s books support to…” | Unnatural sentence; does not name whether the figure is projected | **“Projected working-capital limit”** plus financial year |
| Eligibility | “The largest home loan two incomes support” | Awkward and unclear whether both incomes are included | **“Estimated home-loan eligibility for two applicants”** |
| Repayment | “The EMI … after a 6-month holiday” | “Holiday” is informal and can be ambiguous | **“Monthly EMI after a six-month moratorium”**; explain “moratorium” where first used |

Use the exact metric, not a metaphor. Where space is tight, show a short label on the tile and put the explanation in the product page, detail view or accessible name.

#### P2 — Visual communication on the homepage

**Evidence:** `docs/reviews/HOME6/after-390-light.png` (390 × 3001) and `after-1440-light.png` (1440 × 1960).

Observed on the mobile capture:

- The long hero takes up a large amount of the first screen before the visitor reaches the seven tool tiles.
- Inline animated/illustrated marks interrupt the sentence at several points. They are visually distinctive, but the text is harder to scan as a continuous proposition.
- The seven tiles use several strong background colours. Each tile is legible, but together they compete for attention rather than creating one clear primary path.
- The copy beneath the tiles repeats product categories and broad claims already made above.

**Recommendations**

1. Preserve the owner-approved HOME6 structure initially; test readability before making a structural change.
2. Make sure the hero sentence reads naturally with motion disabled and with assistive technology. The `aria-label` in `Headline.astro` should remain the coherent spoken sentence, not a series of fragments.
3. Reduce or simplify decorative interruptions if they make the sentence harder to read. Do not animate figures or controls to decorate.
4. Consider a more restrained colour system: one primary accent, with product colours used consistently as small identifiers rather than making every card a separate visual event.
5. Remove or rewrite the “seven parts” block; use the freed space for nothing unless it answers a distinct visitor question.

This is a visual-communication recommendation, not a finding that the current hero animation is unwanted. The 14 December HOME6 decision explicitly retained the moving marks.

---

### 3.2 About page: trust, privacy and AI disclosure

#### P0 — Broken grammar

**Source:** `site/src/pages/about.astro:17`

**Current:**

> The same figures in give the same document out, every step shown, in the format lenders expect.

**Recommended:**

> Your document uses the figures you entered and shows the calculations behind it, in a format you can share with a lender.

This is an obvious grammar defect on a trust-building page. Avoid “the format lenders expect” unless the repository can substantiate a particular lender-specific format or standard.

#### P1 — Privacy statement is too broad

**Source:** `site/src/pages/about.astro:14`

**Current:**

> What you type is worked out in your browser. It is never sent to us.

**Why it needs review**

The same page later explains that optional AI-assisted statement reading and report drafting send selected content to an AI provider. The first sentence could be read to mean no information ever leaves the browser, which conflicts with the described optional workflow.

**Suggested replacement, subject to a data-flow check:**

> Financial calculations run in your browser. If you choose AI-assisted statement reading or report drafting, the information you submit for that task is sent to the AI provider named in the privacy notice.

Before publishing, verify the exact provider, payload, retention and storage behaviour from the implementation and privacy policy. Do not claim “we do not keep it” unless that is true for every relevant service and log.

#### P2 — Technical explanation is awkwardly phrased

**Source:** `site/src/pages/about.astro:15–16`

Current:

- “Each rule, rate and benchmark is kept in a file with its source and the date it was read.”
- “Each tool is tested against worked cases whose figures were worked out a second way.”

Suggested:

- **“We record each rate and benchmark with its source and the date it was checked.”**
- **“We test each tool with worked examples and verify the results independently.”**

These are simpler without losing the assurance. Confirm that the test process really includes independent verification before making that claim.

#### P1 — AI disclosure is overpacked

**Source:** `site/src/pages/about.astro:43`

**Current:**

> No AI works out an amount, a ratio or an eligibility. An AI helps only when you ask it to: to find the figures in your own statement, each shown with where it is printed for you to confirm, or to draft a report’s words, marked as a draft. Where a fact is missing, the page asks for it rather than guess.

**Recommended:**

> Arthaganit’s calculation engine works out amounts, ratios and loan eligibility; an AI model does not calculate these figures. If you choose AI-assisted statement reading or report drafting, review the extracted figures or drafted text before using them. When information is missing, the tool asks you for it rather than guessing.

If AI reads values from a statement, identify how the user checks the extracted value against the page, line or cell. If drafted text is sent to an AI provider, keep the privacy disclosure close to the action that sends it.

---

### 3.3 CMA: high-priority borrower-facing language

**Source:** `site/src/cma/front-words.ts`

CMA is a professional product. The screen should be understandable to a business owner while retaining correct accounting and bank terminology. The screen can introduce a technical term once; it should not replace it with a metaphor that makes the calculation less clear.

| Line | Current copy | Issue | Recommended copy |
|---:|---|---|---|
| 8 | “A few questions give the limit a bank may lend. The CMA data a lender asks for, Forms I to VI, follows from the same answers.” | Unnatural; implies a few questions alone produce the full CMA | “Answer a few questions to estimate a working-capital limit. Add the remaining financial details to prepare CMA Forms I–VI.” |
| 10 | “A few questions, one at a time, then the limit.” | Fragment and vague | “Answer a few questions to see an initial working-capital estimate.” |
| 12 | “Every year, every figure and Forms I to VI on one page.” | Fragment | “Review each year’s figures alongside CMA Forms I–VI.” |
| 20 | “It shows once these are given.” | “It” is unclear | “The estimate appears when you enter these figures.” |
| 25 | “The limit is worked from last year’s audited books. Without them, from your sales alone.” | Fragment | “We calculate the limit from last year’s audited accounts. Without them, we can show an initial estimate based on sales alone.” |
| 28 | “From the audited profit and loss and balance sheet: 25 figures.” | Fragment | “Enter 25 figures from the audited profit and loss account and balance sheet.” |
| 29 | “A new business: the limit from your sales alone, marked as a first figure.” | Unnatural | “For a new business, we show an initial estimate based on sales alone.” |
| 39 | “The assets are ₹X more/less than what it owes and owns.” | The comparison is grammatically and conceptually confusing | “Assets are ₹X higher/lower than liabilities and owners’ funds. Check the entries against the balance sheet.” |
| 40 | “X boxes are still empty: type 0 where the books show none, and both sides show here.” | “Boxes” and “both sides show here” are vague | “X figures are missing. Enter 0 where the accounts show no amount. The totals will appear when both sides are complete.” |
| 65 | “With last year’s audited books the limit is worked whole” | “Worked whole” is unnatural | “With last year’s audited accounts, the calculation can include your existing working capital.” |
| 69 | “Five years side by side, and Forms I to VI from them, with the PDF and Excel to hand over.” | Fragment | “Compare five years of figures and prepare CMA Forms I–VI. Download the completed data in PDF or Excel.” |
| 80 | “In pencil: your books’ growth carried on. Type your own to change it.” | Unnecessary metaphor; “carried on” is unnatural | “Projected figures use the growth rate from your accounts. Enter your own assumption to change it.” |
| 85 | “…you bring 5%, ₹X; the bank the rest.” | Broken grammar in a live result | “The turnover method sets working-capital need at 25% of sales (₹X). The business contributes 5% (₹Y); the bank may finance the balance.” |
| 94 | “Your own share is taken at the least a lender asks…” | Dense and unnatural | “This estimate assumes that the business contributes 5% of sales. A higher contribution reduces the amount the bank may need to finance.” |

**Calculation caveat for lines 85 and 94:** confirm the 25% need, 5% margin, maximum limit, method eligibility and exact calculation labels against `engine/data` and the CMA engine before using the wording. The replacement must explain the existing rule, not alter it.

#### Repeated “leaves out / see it whole” explanation

**Source:** `site/src/cma/front-words.ts:86–89`

The same sentence is repeated in several forms:

> This leaves out the working capital already in your books, which can only lower it. Give us the audited statement to see it whole.

“See it whole” is not natural English. The explanation should name the missing information and the consequence.

Suggested shared wording:

> This estimate does not include the working capital shown in your audited accounts. Add those accounts to calculate the limit using the full working-capital position.

For a dynamic missing-input state, name the specific item:

> To include your existing working capital, add {missing item} from your {financial year} accounts.

Do not reuse the same vague phrase when the missing item differs. Say exactly what the user needs to add.

#### Balance-sheet labels

**Source:** `site/src/cma/front-words.ts:35–40`

Current labels include “What the business owes and owns” and “What it has”. This is an attempt to explain the balance sheet in everyday words, but it makes liabilities and owners’ funds difficult to distinguish.

Suggested labels:

- **Assets** — “What the business owns” (or simply “Assets”, with one short explanation).
- **Liabilities and owners’ funds** — “What the business owes and the owners have invested.”

The financial statement should keep the recognised accounting terms. A plain-language explanation can sit below them.

---

### 3.4 Loan eligibility: precise explanation beats compressed prose

**Source:** `site/src/eligibility/words.ts`

#### P1 — Product lead

Current (`:10`):

> Every kind of income counted the way a lender counts it, for up to four applicants, and the largest loan it supports each way a loan can be repaid. As PDF, Excel or Word.

Recommended:

> Estimate the loan amount your income may support. Include up to four applicants, compare repayment options and download the result as a PDF, Excel or Word file.

Then, only if the engine rules justify it, add:

> The estimate applies the income rules and assumptions shown in the tool.

This avoids implying every lender uses exactly the same rules.

#### P1 — Construction / possession input combines several questions

Current (`:17`):

> The month of possession or finish, whether the EMIs wait for it, and if they do the interest till then paid or added

This is not just a wording problem: it bundles three independent decisions into one long field description.

Recommended UI treatment: split into separate questions or a progressive follow-up:

1. **When will the property be ready for possession?**
2. **When will EMI payments begin?**
3. **During the moratorium, will you pay the interest each month or add it to the loan?**

Use “moratorium” only with a short explanation the first time, such as “the period before regular EMI payments begin”. Keep dates, interest treatment and repayment-start logic unchanged.

#### P1 — Repayment-method descriptions

Current strings (`:94–103`) and suggested alternatives:

| Method | Current | Suggested |
|---|---|---|
| Tiered EMI | “A new tier only when an applicant’s income stops: each tier’s EMI is the least room in its months” | “The EMI is recalculated when an applicant’s income stops being counted. Each payment is based on the lowest repayment capacity in that period.” |
| Exit-age tiers | “As tiers by exit age, and a tier also starts when a running loan ends and frees its EMI” | “A new period starts when an applicant reaches the age at which income stops counting, or when an existing loan is paid off.” |
| Step-up EMI | “The EMI rises each year, the income taken to rise as much” | “The EMI increases each year at the assumed income-growth rate.” |
| Bullet repayment | “Only the interest each month, the loan repaid at the end from the sum you will have then” | “Pay interest each month and repay the principal in one lump sum at the end.” |

Ensure each explanation describes the actual model, not a generic convention. Do not call a plan “step-up” unless the relevant feature is in fact configured to increase payments as described.

#### P1 — No-income and no-eligibility states

Current `NO_INCOME_LINE` (`:173`) is long and awkward:

> No income to count: every income given is nil or a loss, so it supports no loan. A year of profit, another applicant with an income, or another income that bank entries, Form 26AS or an agreement prove would change it.

Suggested:

> None of the income entered can be counted for this estimate: each amount is zero or shows a loss. Add income supported by bank statements, Form 26AS or an agreement, or include another applicant with eligible income.

Current `NOTHING_LINE` (`:181`) is especially hard to parse: it includes “nor one not ticked both” and multiple eligibility conditions in one sentence.

Recommended approach: **do not replace it with another all-purpose paragraph.** Show the actual reason for each income not being counted. For example:

- “This income is not supported by a document.”
- “This income is not expected to continue.”
- “Cash income is not included in this calculation.”
- “Expected rent is counted only when the rental-income conditions shown here are met.”

Then show a concise next step relevant to the condition that failed. This is more useful than a generic explanation that lists every possible reason.

#### P1 — The calculation-failed message guesses the cause

Current `ELIG_STUCK` (`:183`):

> Every question is answered, yet the loan could not be worked out from these answers. They are all kept: a slip in the new loan’s tenure or rate (months typed as years) is the likeliest cause.

The system should not tell a user that a tenure/rate entry is the “likeliest cause” unless the engine has actually identified that field as the error.

Recommended:

> We couldn’t calculate the loan from these entries. Check the loan term and interest rate, then try again.

**Better still:** return the exact validation error from the engine and identify the field that needs correction. Do not speculate in a financial result.

---

### 3.5 Financial projections

**Source:** `site/src/projections/words.ts`

| Line | Current copy | Recommended copy |
|---:|---|---|
| 51 | “The two sides differ by ₹X: what it owns is more/less. Look at the figures before going on.” | “Assets are ₹X higher/lower than liabilities and owners’ funds. Check the entries before continuing.” |
| 56 | “One rate for sales and every line that moves with them, each year ahead.” | “Use one annual growth rate for sales and the costs that change with sales.” |
| 85 | “The need, ₹X, is above the turnover method’s line: a lender works this limit another way.” | “The business needs more working capital than the turnover method can cover. A lender must assess the limit using the working-capital gap.” |
| 87 | “Cash falls below nil in these years: the bank lends no more than its limit.” | “Cash becomes negative in these years. The bank’s lending is capped at the calculated limit; the business must fund the shortfall.” |
| 98 | “Cash for the loan”, “The loan’s payments”, “Times its payments” | “Cash available for repayments”, “Loan repayments due”, “DSCR” (with a short definition on first use) |
| 122 | “The profit and loss, balance sheet, funds flow and the limit, year by year, as a CA lays them out.” | “See the profit and loss, balance sheet, cash flow and working-capital limit for each year.” |
| 124 | “Your books and the years ahead, carried into the CMA’s forms to finish there.” | “Use these figures to prepare CMA Forms I–VI.” *(only if this action actually prepares those forms)* |

Use the precise term *cash flow* rather than replacing it with “funds” everywhere. The screen can explain the term; the lender-facing report may retain the formal schedule name.

---

### 3.6 Project-report narrative and sample report

#### P2 — “The report’s words” is not a useful section title

**Source:** `site/src/report/Words.tsx:87–90`

Current section title: **“The report’s words”**.

Suggested title: **“Business and project description”** or **“Written sections of the report”**.

Current explanation describes an introduction, products, process, market, promoter and conclusion in one crowded sentence, followed by AI-provider and confirmation disclosures.

Suggested interface copy:

> Arthaganit can draft the written sections of your project report from the details you enter. It does not calculate the financial figures. Review each section, complete the highlighted fields and confirm that the information is correct before adding it to the report.

Keep provider disclosure separate and close to the AI action:

> When you use AI drafting, the details you submit are sent to the AI provider named here for processing. See the privacy notice for more information.

Only use this exact disclosure after checking the actual provider, transmitted fields and retention policy. Do not claim that information “is not kept” unless that statement is fully supported.

#### P2 — Sample document disclaimer

**Source:** `site/src/LoadExample.tsx` (`EXAMPLE_LINE`)

Current:

> Worked example: sample. Every figure is from a made-up case, to show what the document looks like: it is not a document to hand to a lender.

Suggested:

> This is a sample report. All figures are illustrative. Do not submit this example to a lender.

The word “fictional” in comments or internal code is not customer-facing copy and should not be reported as a live UI defect. The current sentence in the generated sample disclaimer is the relevant surface.

---

### 3.7 Pricing page

**Source:** `site/src/pages/pricing.astro`

#### P1 — Popularity claim is not supported by the code

At line 81, the label **“Most asked for”** is rendered when `LEVELS.default === p.level`. That condition indicates which level is the default; it does not establish which level customers ask for most.

**Recommendation:** remove the badge, or change it to **“Default option”** if that accurately describes the setting. Do not make a popularity claim without actual usage or request data.

#### P1 — AI extraction allowance is unclear

Current line 48:

> Figures read from a borrower’s statements, counted by the month and started again on the 1st. Typing them stays free.

Suggested label: **“Statement extractions”** (or “AI-assisted statement reads”, if that is the product's established term).

Suggested explanation:

> Includes {n} statement extractions each month. The allowance resets on the 1st. Entering figures manually remains free.

Check that the plan counter really resets on the 1st and define what counts as one extraction.

#### P2 — Professional plan audience is expressed awkwardly

Current line 51:

> for anyone who makes documents for many borrowers: every document, at every level, for a year.

Suggested:

> For professionals who prepare documents for multiple borrowers. Includes every document type and every report level for one year.

This speaks to DSAs, accountants and consultants as potential customers. Do not compare the service with or talk down to those professionals.

#### P2 — Free-tool proposition

Current wording uses “The answer on every page is free.” This is understandable but not natural product language.

Suggested, if accurate:

> You can use each tool and review its result for free. Payment is only for the finished document.

Retain the precise distinction between free on-screen use and paid downloads. Make sure “free” and “always” remain true as billing and product availability change.

---

### 3.8 Contact page and recurring error messages

#### P2 — Contact privacy instruction

**Source:** `site/src/pages/contact.astro:47`

Current:

> Leave out names, account numbers and anything else that says who you are: we do not need them.

Suggested:

> Do not include names, account numbers or other personal details. We do not need them to investigate a calculation.

The current version sounds translated and does not explain why personal details should be omitted.

#### P2 — Grievance officer wording

**Source:** `site/src/pages/contact.astro:51`

Current: “answers complaints about your data, a payment or our policies”

Suggested: **“handles complaints about your data, payments or our policies”**.

#### P2 — “Not understood. Type…” is a poor error pattern

Found in several UI paths, including:

- `site/src/Partners.tsx:20`
- `site/src/Dues.tsx:28`
- `site/src/board-model.ts:129`
- `site/src/schedule/RepaySchedule.tsx:284`
- `site/src/cma/front-words.ts:77,101,132,136`

The software has not failed to understand a person; the value did not meet the field's expected format or range. Tell the user what to enter.

Examples:

| Instead of | Use |
|---|---|
| “Not understood. Type 1,20,00,000 or 1.2 Cr.” | “Enter the sales amount, for example ₹1,20,00,000 or ₹1.2 crore.” |
| “Not understood. Type like 25 L or 1.2 Cr.” | “Enter an amount, such as ₹25 lakh or ₹1.2 crore.” |
| “Not understood: type a figure above nil, as 1.25…” | “Enter a ratio greater than 0, such as 1.25.” *(if the actual valid range is greater than 0)* |
| “Not understood. Type 2,00,000 or 2 L.” | “Enter an amount, for example ₹2,00,000 or ₹2 lakh.” |

Use the expected unit and an example drawn from the actual field. If the value is out of range, say so directly and display the allowed range. If the format is wrong, say which format is accepted. Do not make the user infer the error from a generic message.

#### P2 — Property-limit explanation uses an unnatural verb

**Source:** `site/src/eligibility/Mend.tsx:49`

Current:

> The loan is above what the property allows, so a longer tenure or another way cannot carry it.

Suggested:

> The requested loan is above the limit allowed by the property value. Changing the repayment schedule will not increase that limit.

Confirm the actual collateral/property cap before using this wording. Avoid saying a longer tenure cannot help unless the engine has established that the property limit—not the EMI—is binding.

#### P2 — Repayment option failure

**Source:** `site/src/schedule/RepaySchedule.tsx:143`

Current:

> not possible for this loan; the surpluses cannot repay it.

Suggested:

> This repayment option does not fit the cash available to repay the loan.

Better: name the shortfall or the particular payment that cannot be met, where the engine can identify it. “Surpluses” may be a valid accounting term in a financial report, but it is not the clearest short on-screen explanation for a borrower.

---

### 3.9 DSCR report and result presentation

**Evidence:** `docs/reviews/twin-ag/after/dscr-example-1440l.png` (stored 1440 px desktop capture).

The central result is strong and should be retained:

> Can my business support this loan? Yes. Your business can support up to about ₹13.97 lakh. You asked for ₹12 lakh.

It gives the user a direct answer, qualifies the amount as approximate, and compares the estimate with the requested amount. The “Why?” explanation also connects the result to the weakest year and the lender's benchmark.

The following copy should be improved:

| Current | Recommended |
|---|---|
| “The bank’s harder tests, and this loan taken other ways” | “Other lender checks and repayment options” |
| “How much debt it can service” | “How much can the business repay?” or “Maximum debt the business can support” |
| “Every input given. A lender will still ask for the papers behind these figures.” | “All details have been entered. Your lender may still ask for records to support these figures.” |
| “Cash for the loan” | “Cash available for loan repayments” |
| “What the loan takes” | “Loan repayments due” |

The phrase “papers behind these figures” should be replaced with “records” or “supporting documents” in user-facing copy. Keep formal document names in the generated lender-facing statement.

Do not simplify DSCR into an inaccurate definition. Introduce the term as **Debt Service Coverage Ratio (DSCR)** once, then explain it in plain language: cash available to meet loan repayments compared with the repayments due.

---

## 4. UI/UX communication review

The repository has a clear design intent: plain words on screen, recognised financial terms in documents, concise explanations, one topic per step, progressive disclosure and a summary that remains accessible. The problem is consistency across the whole product.

### 4.1 The wizard standard is not yet applied to every tool

**Source:** `docs/DESIGN.md:52–69`.

The document defines nine conditions for an input experience:

1. A conversation, with a question in a person's words.
2. One topic per step.
3. Progressive disclosure.
4. A summary that remains available.
5. Clear progress information.
6. Entries read back in the user's own figures.
7. Ability to go back and change entries.
8. Ability to add new data at any time.
9. Ability to delete entered data without creating a dead end.

The same document states that the Eligibility Simple flow is the first page built to this standard and that the other tools do not yet pass it. It also says that no automated check exists yet and that the owner currently reviews it manually.

**Recommendation:** treat this as recorded product UX debt, not a new stylistic preference. Run the same journey for DSCR, CMA, Project Report, Projections and Estimate. At 390 px and 1440 px, test first entry, partial completion, largest realistic case, editing an earlier answer, adding/removing data after the result, and returning to the result. Capture what is missing; do not rebuild every tool just to make its UI look identical.

### 4.2 Project Report is a long mobile journey

**Evidence:** `docs/reviews/twin-ag/after/project-report-example-390d.png` (390 × 4938).

The stored capture shows a long sequence containing the result summary, fine-tuning controls, report narrative sections, business details, cover selection, report-level selection, preview and download actions. That may be necessary for a complete report, but it is a lot to hold in one vertical journey.

Recommendations:

- Group the questions into a small number of named stages, e.g. Business, Product and process, Market, Management, Project and finance. Use the actual information model to decide the groups.
- Keep the current summary available and make the next action obvious at each stage.
- Let users complete optional narrative sections later without blocking a financial result when those sections are not required.
- Keep the lender-facing report structure formal. Simplify the form, not the formal report output.
- Separate the review of generated narrative from the financial calculation and show clearly which content is user-entered, AI-drafted or engine-calculated.

This is a review recommendation, not a claim that the entire flow is defective. The screenshot is a stored example journey, and the documented wizard standard provides the acceptance criteria.

### 4.3 Visual hierarchy: distinguish information from decoration

`docs/DESIGN.md:113–120` says every element should communicate something, the page should feel “alive, never busy”, motion should follow the reader and content should stand still. This is a strong standard.

Apply it consistently:

- Use animation only when it helps explain a process or reveal a result. Do not make the text itself harder to read.
- Keep financial figures, charts and controls still once they appear.
- Use colour to distinguish meaning or state, not just to make every tile feel different.
- Use one primary visual emphasis per section. Do not give the heading, badge, chart and CTA equal emphasis.
- Keep repeated decorative icons from interrupting a sentence or its accessible reading order.
- Test reduced-motion behaviour and ensure the full message is understandable without motion.

The current homepage's bright tile backgrounds and moving marks are an owner-approved design direction under HOME6. The recommendation is to test whether the colours and marks help the visitor distinguish tools, not to unilaterally remove them.

### 4.4 Use the right voice for the right reader

There are at least three readers:

| Reader | Interface voice | Output voice |
|---|---|---|
| Borrower / small-business owner | Plain, direct English; explain technical terms once | A structured financial document with standard accounting and banking terminology |
| DSA / accountant / consultant | Efficient, precise and professionally familiar; do not patronise | Detailed schedules and lender-ready formats |
| Lender / credit officer | Not the primary interactive user | Formal, consistent financial statements and assumptions |

A borrower-facing screen can say “cash available for loan repayments”. A formal DSCR statement may use “cash accruals available for debt service” if that is the accepted term for the methodology. Do not make every surface use the same simplified vocabulary.

---

## 5. Review of the existing no-slop system

### What is already good

The repository already includes:

- `.claude/skills/no-slop/SKILL.md`
- `scripts/slop.mjs`
- `tests/slop.test.ts`
- CI execution after the build
- A written no-slop section in `docs/DESIGN.md`

The existing skill defines slop in a useful way: a page written by filling a template with prose instead of asking what the reader came to do. It explicitly protects the business relationship with accountants and consultants, who are potential customers. It also says that the detector catches marks, not taste, and asks for human review at mobile and desktop widths.

Keep these principles. The existing detector is not wasted work; it should be the first layer in a larger review process.

### What the current detector does

The detector reads built HTML from `site/dist` and checks page text, title and description. It flags a stock-phrase list, digs at accountants/consultants, certain formula headings, repeated sentences, repeated list endings, long paragraphs, “Rs.” formatting and legal-template tokens on non-legal pages. It also scans built JavaScript string literals for stock phrases used in interactive UI and generated document text.

### What it does not fully cover

1. **It is mostly pattern detection, not semantic review.** It cannot reliably tell whether a sentence is grammatically complete, whether the referent of “it” is clear, whether a claim overstates what the bank does, or whether the explanation matches the financial calculation.
2. **It does not review the interface as a user journey.** A label may pass all phrase checks but still appear at the wrong moment, repeat an earlier message or hide the next action.
3. **It does not fully inspect every accessible surface.** The visible-text extraction excludes script, style, SVG and template content, while labels stored in attributes such as `aria-label`, `placeholder`, `title`, `alt` and tooltips can be missed by a page-text-only pass. The built-JS pass does not understand the component or UI context of each string.
4. **It does not assess visual hierarchy.** Colour competition, text interruptions, line length, density, responsive hierarchy, focus state, reduced motion and the position of errors are not semantic phrase checks.
5. **A blanket stock list can produce false positives.** `scripts/slop.mjs:27–39` includes terms such as “seamless”, “leverage”, “paper”, “fictional” and also financial phrases including “may fall by”, “may fall to” and “may rise to”. The detector has a special allowance for literal paper-making terminology, but context-sensitive review is still needed for legitimate finance and construction uses.
6. **Source comments are not UI copy.** A phrase in a comment, test fixture or internal identifier should not be reported as a customer-facing defect unless it affects a prompt or generated customer output.
7. **It cannot establish authorship.** The rules can detect poor copy patterns, not prove that text came from an AI model.

### Recommended architecture: two complementary controls

- **Layer 1 — Automated no-slop checks:** deterministic checks for known phrases, repeated strings, formatting, metadata, unsupported patterns and forbidden accountant comparisons. Keep tests for each rule and permit contextual exceptions only when a real user-facing sentence needs them.
- **Layer 2 — Human-copy and UX audit skill:** semantic review of each actual string in context, domain accuracy, audience, action clarity, trust claims and responsive presentation. The skill prompt is provided in the companion file.

Do not turn the semantic skill into a larger banned-word list. A list can help find candidates; it cannot decide whether a sentence is right.

### Contextual false-positive examples to guard against

- “Seamless joints” in a construction specification can be a real technical description.
- “May fall by 2 percentage points” can be precise financial scenario language.
- “Leverage” may be a recognised financial metric or a vague marketing verb, depending on the sentence.
- “Paper” may be the physical material in a construction or packaging context; in the product UI, use “report”, “statement”, “document” or “PDF” as appropriate.
- “Fictional” in an internal comment is not customer copy; a sample report needs a clear customer-facing “illustrative figures” notice.

---

## 6. Product-documentation inconsistency

**Source:** `PRODUCT.md:59` says:

> Name: Project FinSight

The current site configuration and more recent product decisions use **Arthaganit**. This is an internal source-of-truth conflict. It may cause a future coding agent or content author to reintroduce the old brand name.

**Recommendation:** update `PRODUCT.md` to Arthaganit and explicitly label FinSight as a retired working name if historical context is useful. Search the repo for remaining current-tense brand references and distinguish historical documents from active source-of-truth files.

---

## 7. Recommended implementation order

### Pass 1 — Fix clear language defects

- [ ] Correct `about.astro:17` grammar.
- [ ] Correct the CMA `firstBanker` sentence at `front-words.ts:85`.
- [ ] Replace the homepage headline copy while preserving the HOME6 structure.
- [ ] Remove or rewrite the inaccurate “seven parts” block.
- [ ] Replace vague homepage financial tile labels with actual metrics.
- [ ] Remove “Most asked for” unless actual popularity data supports it.

### Pass 2 — Resolve trust and financial meaning

- [ ] Check the exact browser/AI data flow and rewrite the About privacy copy accordingly.
- [ ] Verify that all AI drafting disclosures name the right provider and describe the actual transmitted information.
- [ ] Rewrite CMA balance, turnover-method and working-capital-gap explanations with the engine owner.
- [ ] Rewrite no-income and calculation-failure states to identify the real condition; stop guessing the cause.
- [ ] Ensure all loan/eligibility copy says “estimate” where the lender retains the decision.

### Pass 3 — Improve every field and result state

- [ ] Replace “Not understood” with field-specific validation messages.
- [ ] Split multi-question descriptions into one topic per step.
- [ ] Use the same term for the same financial concept across the product.
- [ ] Clarify DSCR chart labels and repayment comparison language.
- [ ] Simplify report narrative controls while preserving formal output wording.

### Pass 4 — UX acceptance review

- [ ] Walk through the nine-point wizard standard for every tool.
- [ ] Test 390 px and 1440 px, light/dark and reduced-motion settings.
- [ ] Test first-time, partial, complete, error, maximum-size and post-result edit flows.
- [ ] Check screen-reader labels and keyboard focus for each primary action.
- [ ] Check the position and wording of success, error, warning and empty states.
- [ ] Capture before/after screenshots and include findings in the PR.

### Pass 5 — Improve the automation

- [ ] Retain existing slop tests.
- [ ] Add static extraction for customer-facing attributes and accessible names.
- [ ] Label source strings by surface/context so financial and construction terms are not blindly banned.
- [ ] Keep comments, tests and internal identifiers out of the customer-copy finding list unless they feed generated output.
- [ ] Add an audit report mode that lists location, actual surface, rule, severity and suggested wording.
- [ ] Keep semantic and visual review human-in-the-loop; do not make an LLM's “human-sounding” score a release gate by itself.

---

## 8. Editorial rules to apply everywhere

1. **Name the thing.** Prefer “Lowest DSCR” to “weakest year’s cover”.
2. **Say what happens.** Prefer “The estimate appears when you enter these figures” to “It shows once these are given”.
3. **Name the next action.** “Enter a sales amount” is better than “Not understood”.
4. **Keep the bank's decision with the bank.** Arthaganit calculates, estimates and prepares documents; it does not secure a sanction, renewal or acceptance.
5. **Be precise about data.** Explain which calculations run locally and which optional action sends selected information to an AI provider.
6. **Use a technical term when it is the right term.** Define it once for a borrower; retain the recognised term in the formal document.
7. **One sentence, one main job.** Split sentences that combine a rule, a condition, a result and an instruction.
8. **Do not invent reassurance.** Avoid unsupported statements about accuracy, privacy, popularity, speed, acceptance or customer demand.
9. **Do not put down professionals.** Accountants, consultants and DSAs are potential users and partners.
10. **Remove copy that adds no information.** A clear deletion is better than an extra paragraph written to fill space.
11. **Use examples that match the field.** Show the unit and format the user should enter.
12. **Check the sentence at the actual viewport.** A line that sounds fine in a source file may be confusing when broken across a phone screen or interrupted by an icon.

---

## 9. Final recommendation

Do not replace the existing `no-slop` skill. Extend it with a separate **Human Copy & UX Audit** skill that reviews meaning and experience rather than adding hundreds of extra prohibited words.

The immediate work should be the P0 and P1 corrections, followed by an end-to-end mobile and desktop journey review. Keep the formal lender-document vocabulary where it belongs; make the interactive product clear, precise and natural.

The standard for Arthaganit should be:

> A borrower should understand what a field asks, why a figure matters, what the result means and what to do next—without feeling that a machine has assembled the explanation.

The goal is not to sound “more human” through jokes, filler or forced friendliness. It is to be clear, accurate, restrained and professionally natural.
