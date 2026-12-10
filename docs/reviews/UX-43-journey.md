# UX-43: the end of the project report, walked on a phone

Walked on 10-12-2026 in Chromium at 390 x 844 px, on the built site (`site/dist`), as a borrower would: the worked example "Patil Grain Traders" from step 12 "Your report" to the PDF in hand, then a fresh real case. Script: `scratchpad/j43/walk.mjs` (node, Playwright). Screenshots show the window only. A "screen" is 844 px.

## Summary

- **Taps:** 11 from the top of step 12 to the PDF (2 more to load the example). Not one figure was typed: the example has them all.
- **Scroll:** 17,627 px, about **21 phone screens**, of which 5.1 just to reach "These are right" and 7.1 inside the write-up after "Accept".
- **Questions and boxes met:** the write-up asks **25 questions** in 8 chapters (18 shown, 7 under "More") and lists **18 "Still to add"**. Giving one record each opens **46 boxes**. Then 3 note boxes, 6 more boxes after "Draft the words", 1 tick, 3 cover facts (5 in Professional), 4 trade chips, 3 covers and 3 report levels.
- **Worst 1:** "Accept the write-up" sends you back to the top of the write-up. The cover, the next thing to do, is then 4,954 px (5.9 screens) below, past all 8 chapters again.
- **Worst 2:** the rest of the job hides in one sheet. "Read the write-up" opens all of step 11 over step 12, 5,621 to 7,436 px tall (6.7 to 8.8 screens): chapters, AI words, facts and cover, with no steps. **Worst 3:** "Accepted as it reads" and "All questions answered" both show a tick, yet the PDF still prints 12 lines "Still to be written by the owners". The contents on the screen's sample are not the PDF's contents either.

## The walk, step by step

Taps and scroll count from the top of step 12. Scroll is the total distance the reader moved, in px. "Page" is the page height, or the sheet's height inside a sheet.

| # | What the user sees | What they must do | Taps | Scroll (px) | The problem, if any | Screenshot |
|---|---|---|---|---|---|---|
| 1 | Step 1 of 12, "What is the report for?", three choices, and the "Worked example" pill | Tap "Worked example" | (start) | 0 | none | [01](ux43-journey/01-step1-start.png) |
| 2 | Sheet "Worked examples": four fictional cases | Tap "Patil Grain Traders" | (start) | 0 | none | [02](ux43-journey/02-examples-sheet.png) |
| 3 | Lands on step 12 "Your report". Band "Worked example", bar "Step 12 of 12 · 1 left", the answer "Works", ₹17,47,000. Page 5,268 px | Read | 0 | 0 | The bar says "1 left" while the page says all is answered. That 1 is the write-up, but the page never says so | [03](ux43-journey/03-step12-top.png) |
| 4 | "At a glance": the paper's first page drawn on the screen (cost, DSCRs, returns, DSCR chart) | Scroll | 0 | 880 | none | [04](ux43-journey/04-glance.png) |
| 5 | Still the glance: P&L chart, a returns table, 8 benchmark cards, "1.1 The proposal" | Scroll | 0 | 2,568 | Three screens of numbers before any way on. The same glance shows again in the sample and again in "See every page" | [05](ux43-journey/05-glance-tables.png) |
| 6 | "Fine-tune it yourself": 5 closed extras (your own changes, ways to repay, benchmarks, if things go worse, cases) | Scroll past | 0 | 3,800 | Offered before the report is even confirmed, in the path to the end | [06](ux43-journey/06-fine-tune.png) |
| 7 | "Report sample": pages 1 to 3 as small pictures | Scroll | 0 | 4,293 | Page 3 is the glance just read, a third time | [07](ux43-journey/07-sample.png) |
| 8 | "See every page", "The PDF, an Excel copy and a Word copy come here once you confirm your figures", "These are right". Bar: "Get the report" | Find the button | 0 | 4,337 | 5.1 screens to reach the one button that moves things on | [08](ux43-journey/08-these-are-right.png) |
| 9 | Tap "See every page": a sheet "Your report so far", 6,187 px of paper (8.5 sheet heights). It opens half way down, on "1. The project at a glance", not on the cover | Tap, scroll, "Back to the questions" | 1 | 4,337 | The text is too small to read at 390 px without "Larger". It opens mid-paper. Its close button says "Back to the questions", but there are no questions left | [09](ux43-journey/09-every-page.png) |
| 10 | Half way down the paper: the balance sheet and cash flow in tiny type | Scroll | 1 | 7,431 | Unreadable on a phone | [10](ux43-journey/10-every-page-mid.png) |
| 11 | Back on step 12 at the same place | Tap "These are right" | 2 | 7,431 | none | (none) |
| 12 | The page grows to 8,031 px: "Download", "All questions answered", "The write-up is not yet accepted: accept it, or amend it first. Read the write-up", the level choice, four file cards and a second "Report sample" | Read | 3 | 7,431 | A tick says all is answered, and the line under it says it is not. The bar already offers "Download" before the write-up is read | [11](ux43-journey/11-after-confirm.png) |
| 13 | "How full a report": Basic 9, Advanced 12, Professional 13 chapters, each with a bar of chapter marks | Choose (left at Advanced for now) | 3 | 7,443 | The chapter counts do not match the sample's contents just seen (7 numbered parts) | [12](ux43-journey/12-level-choice.png) |
| 14 | Tap "Read the write-up": a sheet "The write-up" opens over step 12 with all of step 11 in it. "Also here: 2 optional. See them", then "Read it through. Tap a chapter's title to amend it." | Read 8 chapters | 4 | 7,443 | A second walk inside a sheet, with no steps and no progress shown | [13](ux43-journey/13-writeup-sheet.png) |
| 15 | Each chapter as it prints, then "Still to add": 18 items across 8 chapters (owners, why this business, place, now, buyers, market and more) | Read, or tap a title to amend | 4 | 7,547 | The worked example's write-up is empty: it is not treated as an example (see the code answers below) | [14](ux43-journey/14-still-to-add.png) |
| 16 | After the 8th chapter: "Accept the write-up" | Scroll 3,861 px in the sheet, then tap | 4 | 11,408 | 4.6 screens of chapters to reach the button | [15](ux43-journey/15-accept-button.png) |
| 17 | After Accept, the sheet jumps from 3,965 to **0**: "Accepted as it reads" at the top, chapter 1 under it | Scroll back down | 5 | 11,408 | **Thrown back to the top.** The words start 4,457 px down and the cover 4,954 px down | [16](ux43-journey/16-after-accept.png) |
| 18 | "The report's words", closed. Opened: a paragraph on AI, three boxes ("The promoter", "How it is made or done", "Who will buy, and where", each "if you like") and "Draft the words" | Scroll 4,257 px, tap to open | 6 | 15,665 | A new task begins right after "Accept". Three boxes appear after the write-up was "accepted" | [18](ux43-journey/18-words-open.png) |
| 19 | Tap "Draft the words": "Drafting the words is not switched on yet: write them yourself." Then six empty boxes (Introduction, The products, The process, The market, The promoter, Conclusion) and "I have read these words and they are true" | Tap | 7 | 15,803 | The button fails and leaves 6 more empty boxes and a tick. 9 boxes in all | [19](ux43-journey/19-words-drafted.png) |
| 20 | The cover's facts: Business's name, What the business does, Business's address (3 boxes). Lender and Prepared by show only in Professional | Scroll | 7 | 17,068 | Facts the report has had since step 12's top are asked at the very end | [20](ux43-journey/20-facts.png) |
| 21 | "A cover drawn from what you make": 4 trade chips, 3 covers (Colour, Line, Plain), then "Done" | Scroll, tap a cover | 7 | 17,383 | Reached only after 7.1 screens of scrolling since Accept | [21](ux43-journey/21-cover-pick.png) |
| 22 | A cover picked; "Done" under it | Tap "Done" | 8 | 17,406 | "Done" closes the sheet, the one way out after 8.8 screens | [22](ux43-journey/22-cover-done.png) |
| 23 | Back on step 12 where the Download block was. "1 left" has gone from the bar | Scroll to the level | 9 | 17,406 | The focus goes to the page's first link ("Skip to content"), not to the place you came back to | [23](ux43-journey/23-after-done.png) |
| 24 | Level "Professional" picked; under it Download PDF, Excel, Word, Print | Tap Professional, then "Download PDF" | 10 | 17,627 | none | [24](ux43-journey/24-pdf-button.png) |
| 25 | The file arrives: "Worked example - Project report, Professional - Patil Grain Traders.pdf", 486,078 bytes, 30 pages | (done) | 11 | 17,627 | Page 4 prints "Still to be written by the owners" with 12 items, though the screen said "Accepted as it reads" and "All questions answered". The PDF's contents (At a glance, The project in brief, 1. Who will run the business … 13.) differ from the screen sample's (1. The project at a glance … 7. Repayment, Annex, Declaration) | (file) |
| 26 | The write-up with a chapter's title tapped: its questions as rows ("The owners · None yet", "More about the business · None yet") | (count only) | n/a | n/a | Each list question opens more boxes a record | [25](ux43-journey/25-amend-open.png) |
| 27 | A real case: "Start a new business", then Continue. Step strip: 16 questions over 10 steps, "11 The write-up, 3 left" | Open the step list | (B) 3 | 0 | none | [27](ux43-journey/27-real-steps-list.png) |
| 28 | A real case on step 12 with answers missing: "13 questions left: answer it", "Show which", "The PDF, an Excel copy and a Word copy come here, once the report shows figures." No sample, no "See every page" | (end of B) | (B) 4 | 0 | The bar says "16 left" and the page says "13 questions left". The 3 between them are the write-up's, and nothing says so | [28](ux43-journey/28-real-step12.png) |

## Answers from the code

**Does a real report show the whole sample?** No. Only the worked example, or a paid report, shows every page. `site/src/report/Report.tsx:430`: `const open = paid || ex.on;`. The button reads `{open ? 'See every page' : SAMPLE_WORDS}` (`Report.tsx:1285`), where `SAMPLE_WORDS = 'View report sample'`. A real report gets pages 1 to 3 and the line `Pages 1 to ${SAMPLE} show here. The other ${n - SAMPLE} open with the download.` (`Companion.tsx:22`). Before the figures stand, it gets no sample at all, only "The PDF, an Excel copy and a Word copy come here, once the report shows figures." (`Report.tsx:1300`), as walked in row 28.

**What "These are right" confirms.** The figures as they stand, held in the page's own memory only: `const confirm = () => { setChecked(key); setSeen(true); focusNext('#download-h'); };`, with `key = checkKey(s)` (`Report.tsx:327-337`). Its comment says "the page's own state, never the draft's … so a reload asks again". It does not touch the write-up, the words or the cover.

**What "How full a report" chooses between** (as shown):
- "Basic: 9 chapters. The short report for a small loan: who runs it, what it sells, the money, the repayment year by year, the risks and the statements."
- "Advanced: 12 chapters. The full report most lenders ask for: every chapter, the cases of things going worse, every ratio worked." (chosen by default)
- "Professional: 13 chapters. Advanced, and the first year month by month, a better case beside the worse ones, each loan and limit, and the dates that matter."

**How many write-up questions exist** (`site/src/report/read.ts`, `asksOf`). There are 25 in this case: 18 shown and 7 under "More". Chapter 9's first two follow the case's own "worse" cases.
1. Who will run the business: The owners; *More:* More about the business
2. What it will make: Why this business; Why this place; Why now
3. Who will buy: Who has said they will buy; What you know of your market; *More:* Who sells to these buyers today
4. How the unit will work: The steps the work goes through; The site; What it buys, and from whom; Who does the work; *More:* The slowest step; Why it is the slowest; How it runs
5. From the loan to the first sale: What happens before the first sale
6. (ch. 9) If things go worse: What would make things go worse; What would make things go much worse; What you would do if things go worse; What you would do if things go much worse
7. (ch. 10) What could go wrong: The risks you see
8. (ch. 12) What is still to be done: Still to be done; Papers with this report; *More:* The paper the building is priced on; The paper the machines are priced on

Twelve are boxes of words. Thirteen are lists that open 2 to 4 boxes a record, so giving one record each makes 46 boxes. "The report's words" (`Words.tsx`) adds 3 note boxes and then 6 section boxes and a tick. Patil Grain Traders is not counted as an example here, because `isExample` matches only the page's one specimen: `(['name', 'activity', 'address'] as const).every((k) => s.doc[k].trim() === EXAMPLE_DOC[k])` (`document.ts:503`). So its write-up is empty and asks for everything.

**Where Accept lands, and why.** At the top of the write-up, on the line "Accepted as it reads". The accept handler ends with `afterDraw(() => document.getElementById('rep-read-state')?.focus());` (`site/src/report/Read.tsx:147`). `rep-read-state` is the first line of the write-up, above chapter 1, so the sheet scrolls from 3,965 px to 0. What comes next, "The report's words" and then the cover, sits under all the chapters, at 4,457 and 4,954 px. Within the step, `Words` and the cover come after `Read` (`Report.tsx:718-725`).
