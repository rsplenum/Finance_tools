# WRITE1: the write-up as read and confirm

The row: `docs/HANDOFF.md`; the plan: `docs/WORKED-PAGE.md` §7 ("WRITE1"), `docs/REPORT-REVIEW.md` §6 row 5, `docs/REPORT-GRADE.md` §7. Built 27-11-2026 at extra-high effort.

## What it is

The write-up step shows each chapter of words as it will print, made by the factory (`engine/report-compose.ts`) from the owners' answers, with what it still lacks named in place and a box for each fact only the owners know, opened where it is read (`site/src/report/Read.tsx`, `read.ts`). One tap says a chapter is right. A change to its words asks again; a figure moving alone does not (the fingerprint turns every figure into `#` and the paper's date into `@`). Nothing is required (rule 17, no count rises): a chapter not confirmed prints its title and one line saying the owners have not confirmed it, and every fact not given is listed in the report as still to be written. The example's chapters count as confirmed and print whole. The bar and the Check step say how many chapters are left to confirm.

## Checked, found, fixed

- **Numbers in words are figures** (D-DOC-23, the plan's trap). `engine/words-check.ts` refuses "twenty per cent", "one lakh", "double" outside a slot, in the library and in an AI draft (`engine/narrative.ts`); the library's few such words became slots (`money.json`).
- **Every count and case size on the paper is a figure** from a slot, and the working-capital shares in the rules are read from their data, not typed in the words (rule 13; `cover-summary.json`, `rules/manufacturing.json`, `rules/service.json`).
- **What the owners type cannot carry a PAN, a GSTIN or an Udyam number** (rule 19), nor letters the PDF cannot print: the box says why, in place (`whyNot`).
- **Nothing empty on the paper.** An exhibit with no rows, an owner named with no other fact, a risks or people table with nothing in it, and the buyers' picture and price ladder with no buyers or sellers each printed an empty frame. They are now left out and the fact is named as needed (`hollow`, `people()`, `buyers()`); the library's market and buyers sentences have a variant for when no buyer is named (`borrower.json`, conditions `buyers` and `sellers`, tested both ways).
- **The proposal's labels read inside a sentence** ("instalments, EMI every month", not "Instalments, EMI…"), with the board's `inSentence`.
- **"1 owner, 1 to finish"**: a list record typed but not yet complete is counted as to finish, not as none.
- **Chapters to confirm are not questions** (rule 17, CHECK1; the site check found it). The first build counted them with the questions: with every question answered the status still showed, the answer bar read "· 8 chapters to confirm", the file was named provisional, and an unconfirmed chapter 2 dropped the words the owners had ticked as true. Now they are said as what they are: one line in the download ("8 chapters not yet confirmed: each prints as a line saying so", with a link to the first), the write-up step's own count and its step on the bar. The ticked words print under chapter 2's line, as the tick confirmed them (`readLine`, `paperFromTree`).
- **LIB2's trade packs said counts in words** ("two months running", "three or five layers", "one or two wholesalers", "thousands of small units", "a month or two later"), found by the words check once LIB2 merged. Reworded without the count in all four packs ("month after month", "a few wholesalers"); the specimens' stories are the owners' own typed words and stay as typed.
- **REC1's record, brought in before either merged, met the chapters to confirm in two places.** The record's line ("This version was made from the answers…") sat under "What this report is", a heading of the closing chapter, so while that chapter waited for confirming the line silently went: it says how the paper was made, not what the owners say, so it now prints under the chapter's unconfirmed line. And confirming a chapter changes the paper while REC1's answers fingerprint did not see it, so two different papers would have carried the same number and version: the chapters still waiting are now part of the answers. Both tested (`tests/report-read.test.ts`). The two rows each had a `fingerprint`; REC1's is imported as `answersPrint` in `document.ts`.
- **Looked at** 390 and 1440 px, keyboard and focus (confirm moves to the next chapter's heading, then to the count), no console errors, no sideways scroll. The paper read back as text: the unread line appears once per unconfirmed chapter; the example prints whole; "Still to be written by the owners" lists past, risk, why (three), buyers, market and the cases.
- Tests: `tests/report-read.test.ts` (new), `tests/report-compose.test.ts`, `tests/narrative.test.ts`.

## Set aside, in one line each

- The plan said an unconfirmed chapter "stays out of the paper". It prints its title and the unread line instead, so the chapter numbers and the contents stay the same as the owners confirm chapter by chapter, and a reader sees the gap rather than a missing number.

## Known, not done here

- **The summary still reads facts from chapters not yet confirmed** (the cover and the decision brief quote the owners' words before their chapter is confirmed). The next paper row should take the summary's words only from confirmed chapters, or mark them.
- **The brief reader** (D-DOC-25): the measurement of Sonnet at high effort against Gemini at medium on the same briefs needs the keys, which live in Cloudflare and not in this container. Its own row.
- **Photos** kept on the device in IndexedDB: not built; the paper has no photo part yet (PAPER2b).
- **The machines** are read from the cost step; they have no editor of their own on this step.
- **Trade packs' steps:** checked against LIB2. LIB2 gives each specimen its trade pack (`specimen.ts`), but a borrower's own paper still passes only the general rules for making or for a service (`treeInput` in `document.ts`), so a pack's steps, buyers and usual words reach only the specimens. Asking the borrower's trade is a later row's, inside the question ceiling (rule 17).
- Out of my files: the estimate lowercases labels with `.toLowerCase()` in a few places, which would break a label starting with two capitals ("GST"); `inSentence` is the fix there.
