# How well our pages serve a searcher (SEO15, 17-12-2026)

Read from the built site (`site/dist`, this branch) and the 16-12-2026 Keyword Planner export. Plain words, for Rahul to decide.

## The searcher's first question, and what we ask first

| The searcher types | What they want first | What our page shows first |
|---|---|---|
| "50 lakh home loan emi" (about 5,000 a month, each amount) | One figure: the EMI on that amount | `/repayment-schedule/`: "Repayment method", the first of four steps. No EMI until three steps are answered. |
| "home loan eligibility for 50000 salary" (about 50 a month, each salary; about 5,000 for "based on salary") | One figure: the loan on that salary | `/eligibility/`: "Purpose of the loan", then who repays, date of birth, salary, deductions. No figure until the salary step. |
| "dscr calculator" | A place to type their own figures | `/dscr/`: step 1 of 11. Right for this searcher: they came to work their own case. |

The calculator searches are well served. The answer searches ("on ₹50,000 salary", "EMI on ₹50 lakh") are not: our tools answer only after the reader rebuilds the question they already typed.

## Point by point

1. **The answer above the fold before any input.** No tool page does it. The guides do (`/eligibility/by-salary/` opens with "₹45,82,000 … an EMI of ₹35,797"), but for one fictional case, not the searcher's figure. The demo `/home-loan/on-50000-salary/` shows ₹39.19 lakh above the fold at 390 px.
2. **Title, description and first screen carry the answer.** Tool titles name the tool ("Loan eligibility calculator"); the guides' titles carry their case's figure. No page title carries the searcher's figure. The demo's title and description carry the engine's answer.
3. **Text without JavaScript.** The islands are rendered on the server, so the first step's words are in the HTML (checked: the eligibility page's built HTML reads "Purpose of the loan … Home loan … Mortgage loan"). What is missing is not text but an answer: a crawler sees a form. The guides and the demo put the answer in plain HTML above the island.
4. **One address per case.** Each guide has its own address, but one address per question, not per figure: there is no page for ₹30 lakh or ₹50,000 a month. The demo is the first page per figure.
5. **FAQs and the formula with your numbers.** The guides show the formula with their case's numbers ("Income counted = gross ₹85,000 − deductions ₹12,000 = ₹73,000"). The tools show it only in the answer, after the walk. No page has FAQ structured data (`FAQPage`): none found in the build.
6. **Hindi twin.** None. Only the logo has Hindi words. The export holds Hindi searches ("होम लोन", "ईएमआई"), not yet weighed.

## Where our interface is the obstacle, and the fix

1. **The walk starts from nothing.** A searcher who typed "₹50,000 salary home loan" is asked the loan's purpose first. Fix: the answer page (D-BIZ-69), built here; the address gives the facts and the walk opens at the first fact missing (age).
2. **The amount searches have no page at all.** "10 lakh home loan emi" and its siblings are the biggest demand in the export, and the schedule tool asks the method first. Fix: one answer page per amount (`/home-loan/emi-on-50-lakh/`): the EMI at 20, 25 and 30 years in the title and first screen, the salary it needs (the take-home rule run backwards), then the schedule's walk from those facts. Build these before more salary pages.
3. **The example picker on an answer page.** "6 sample cases" sat above the walk on the demo; a searcher with their own case does not need it. Fixed on this branch: an answer page shows no example picker.
4. **The read-back facts and the rail disagree in words.** The page says "a ready home, not let out"; the walk's rail says "A ready flat from a builder" (the engine's purpose label). Fix: one word list for both, in the engine's labels.
5. **Answers stay generic until the slip's deductions are typed.** The engine gives no figure without them, so the page takes them as nil and says so. Fix: the dated provident fund and professional tax entry in `defaults.json` (Rahul to decide), so "₹50,000 salary" can be read as gross with a stated deduction.
6. **No FAQ block.** Searchers ask "can I get a home loan on ₹50,000 salary at 45?" Fix: three to five questions on each answer page, each answered by the engine's figure for that page, with `FAQPage` data. Not on tool pages.
7. **No Hindi pages.** Fix: a Hindi twin of each answer page, same engine, same figures, after the English ones prove out (row SEO15 plan).
8. **The rate differs between pages.** The by-salary guide works at 8.5%, the demo at 8.45% (RBI's average, dated). Each is stated on its page, but a reader moving between them sees two rates. Fix: once a housing rate is dated, the answer pages and new guides read it from the data file.

## What this branch built

- `/home-loan/on-50000-salary/`: the title, description and first screen carry the engine's answer; the facts read back as entries that open their question; each assumption on one line with its reason; a table at ages 30, 40 and 50; then the eligibility walk, starting at date of birth.
- `engine/answer-home.ts`, worked twice (the engine and the closed form), and again month by month in `tests/answer-home.test.ts`.

## Why the walk could not start mid-way as it stood, and what changed

1. The engine's question map (`questions()` in `engine/eligibility.ts`) stops at the first unanswered choice: the loan, its purpose, whether one person repays. A salary page gives the loan only, so it states two assumptions (a ready home; one applicant) in `engine/data/defaults.json`, both changeable.
2. A salary counts only once it is marked regular and paid into the bank, with a retirement age: two more stated assumptions (`answerSalary`, `answerRetire`).
3. `EligibilityTool` took no facts: it started blank, opened at the first step, kept one draft for the whole site and printed its own h1. It now takes `given` (the facts, its own draft name, an h2 title), opens at the first step with a box left, and opens a step when a fact or an assumption above it is tapped.
4. "More options" (co-applicant, other income, future rent, property value) is not one closed group: the steps come from the engine's one map, which the eligibility page shares. They stay steps the reader may pass; the answer stays provisional without the property's value. Grouping them would change the map for both pages: Rahul's call.
5. The engine gives no figure until the payslip's deductions are typed, so the page runs it with none and says so on a line of its own.
