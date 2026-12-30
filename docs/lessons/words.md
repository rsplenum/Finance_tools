# Lessons about words on a page

Read this when writing or changing what a page or a paper says.

- **Plain words, the user's own first.** Plain words on the page, the lender's words in the paper. A code or an id never reaches the screen. (D-UX-200, D-UX-345)
- **Say it as a person would to a friend** (Rahul, EL-22, 08-12-2026: "Use natural human language everywhere"): income "supports" a loan, never "carries" it; what restricts a loan is "the limit", never what "holds" it, which reads both ways. A line of figures joined by dots is a "barrage of text": draw it (a bar a period) and name each fact.
- **One word for one idea, everywhere.** "Provisional" only when figures may still change. (D-UX-88)
- **A status names what it counts** ("All questions answered"). A word set beside a verdict is read as part of it. (OR11a, 29-10-2026)
- **An error says what is wrong and how to put it right.**
- **Short sentences help**: about 25 words is where a reader on a phone starts to lose the thread. A guide, not a count to pass.
- **Show, never claim.** Each quality is shown by what the paper really has. "Ready to take to your lender", never "accepted", never a bank's name. Nothing is called sanctioned before it is. No invented quotes. (D-UX-124, D-UX-155, D-UX-194, D-UX-103)
- **A claim on a page must be true and stay true.** "We set no cookies" stops being true the day an ad script is added: hold such a line with a test. (D-BIZ-16, D-BIZ-22)
- **A notice's trigger tests what the page or file shows**, not what the data holds; and a notice shows only where the thing it is about shows. (TM1, D-BIZ-05)
- **Voice on web headings; papers stay formal.** (D-UX-103)
- **An AI may draft words from the user's own inputs, marked as a draft**; never a figure, never a claim a new business cannot have. (D-AI-01, D-AI-02; a hard line)
- **With Rahul, name a setting as their screen shows it.**
- **Say it once.** What one place shows, another in view beside it does not repeat. (D-UX-237)
- **The reader reads the words before the pages are rendered for Rahul.** Epic 1 Batch 1 (23-12-2026, PR #687): the six papers were rendered and their preview sheets made, then the `slop-reader` returned 18 findings (a term half-converted, "Short of the benchmark:", "Income of"; a lesson left in for a banker); the rewrites changed heads and lines on three papers, which were built, printed and looked at again. When a row changes what a paper or a page says, the reader’s pass comes before the render and the screenshots. A list of banned phrases finds only the folk words it names; the half-converted ones were found by reading.

## A screen relabel across eight tools (VOICE1-SITE Batch 3, 24-12-2026)

- **A label is also a key.** The engine’s "still needed" lines and many row labels are matched by their words: prefix tests (`startsWith`), regexes, the guides’ `last('form5', 'Requirement less…')` lookups, `docs/twins.json` signatures, the Excel proofs. A stale matcher fails quietly (a need with no box, a duplicate need, a guide’s figure gone). After a relabel: grep the old words in `site/src`, `engine`, `tests`, `scripts` and `docs/twins.json`, then run the whole suite and `npm run twins`.
- **The 50-paper diff is the proof, and it is cheap**: `COUNTS_OUT=<folder>` on `tests/prove/paper-counts.run.test.ts` before the first edit and after every batch, then `diff -rq`. A map in `VOICE` written for one string can hit a label another paper already prints (narrow it with `^…$`), and a string that prints only in a case outside the 50 is not caught: hold those back.
- **A bulk replace doubles words and reaches comments**: "Repayment schedule schedule", "investedvested", and a doc comment a test mirrors. Scan the changed lines for a doubled word, and read the reader’s findings before trusting a green run.
- **A hero’s words stay one text node.** A comma in its own span reads "ratios ," to a crawler and a screen reader; letters drawn one by one come from CSS `attr()` on an `aria-hidden` layer, never from spans in the text.


## Policies, schemes, industries and older guides in Voice 1 (VOICE1-SITE Batch 4, 24-12-2026)

- **Workers on separate files drift on a shared label.** Three workers each chose a word for the same idea ("Loan to repay", "Loan after subsidy", "Bank loan"; "Loan period", "Loan tenure"). Give every worker the one glossary before they start, and grep the idea across all their files when they return.
- **A constant shared by pages can say a fact twice on one page.** `PREVIEW_SAID` landed on Terms beside the page’s own sentence on previews. After putting a shared line on a page, read the page for the same fact in its own words.
- **A check may read a phrase as a mark.** `scripts/thin.mjs` knows a guide’s calculator by "Change any figure"; rewording it to "Change any of them" failed the hotel and restaurant pages. Grep `scripts/` for a phrase before rewording it.
- **Whole rupees can break a working.** A line such as `35% × ₹13,42,027.40 = ₹4,69,709.59` cannot simply lose its paise: the rounded factors no longer give the rounded product. Cast the parts (`castWithTotal` in `engine/cast.ts`) or leave the paise and ask Rahul.
- **A new ban pattern is tried on the whole built site first.** "interest on one EMI" also matched a row of the cases page; the pattern became "in interest on one EMI".

## Why the slop came back after each ban (UX-114, 30-12-2026)

- **A ban list teaches a writer to swap, not to explain.** "Lenders size the EMI" and "carry the EMI" passed every check: each was a fresh invention in place of a banned phrase. What helped was Rahul's own sentences as the pattern: who does what, why, what you can do.
- **Read the finished sentence, never the template.** A note is built from pieces with figures in them; each piece read well and the whole did not. `npm run -s notes` prints them finished. Read those as the borrower, and say each back in your own words.
- **A confusing sentence can be a wrong one.** "One of the incomes stops before the loan ends" was vague because the code was reading the wrong plan. Ask first whether it is true, then how to say it.
- **Changing a word everywhere by machine writes new faults.** "Lender" became "bank" on every page, so a promoter's friend became "each bank of these loans", and a list that holds NBFCs became "by kind of bank". "A year" became "per year", and a row kept for one year became "kept per year". After any change across the site, read each sentence it touched; the readers found about 30 in 860.
