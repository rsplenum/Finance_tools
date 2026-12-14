# UXR1 and UXR2: the whole-site UI/UX review of 13-12-2026

Rahul, 13-12-2026: "Do a No-AI-Slop analysis (be critical as required that is find genuine faults not imagined and give solutions) of the entire UI/UX and /web-design-guidelines critically analyse the current UI/UX of the website … do give the rationale behind every recognised fault and every given solution." Then: "Replace AI-SLOP words and phrases like paper. Find more and replace with what real people expect and use." Then: "save this analysis and make exactly two rows that fix all these." Ledger UX-51.

How it was found: every page built from main at 0aaf42ba, shot at 390 and 1440 px with each tool's worked example opened, the text of every page read, the code read against `.claude/skills/web-design-guidelines/references/command.md`. `npm run slop` passed; these are faults the check does not catch.

Two rows fix all of it:

- **UXR1, the layout and the flow:** A1 to A6, B7 to B10, D14 to D23, E1, E2.
- **UXR2, the words:** C, the "paper" sweep and the table of plain words, C11 to C13, on every page and in every PDF, Word and Excel copy.

Each point: what is wrong, why it matters, the fix. Walk each at 390 and 1440 px, light and dark, with the extreme case (CLAUDE.md 23).

## UXR1: the layout and the flow

### A. Broken

- **A1. The DSCR answer at 1440 px: the "Every year" figures overlap** ("2.194.08 2.5 4.26…", seen in a close-up crop). Why: the answer sits in a middle column squeezed between the left step list and the rail, so the year chips have no room; a borrower cannot read the one row they came for. Fix: once the answer shows, give it the full middle width (hide the left step list, narrow the rail), or let the year row scroll sideways with each year whole. Check every tool's answer for the same squeeze.
- **A2. The same squeeze wraps "The lender's tests" table one word per line, and the step names split.** Why: a table read one word per line is not read at all. Fix: the same as A1; a table never narrower than its longest word.
- **A3. The project report's write-up sections are numbered 1, 2, 3, 4, 8, 10.** Why: gaps say "something is missing" and make the report look broken to a lender. Fix: number what shows, 1 to 6, or show titles only.
- **A4. The estimate's rail says "KEY RATIOS" over rupee cost heads.** Why: the label promises ratios and gives costs; the reader stops to work out which is wrong. Fix: "Biggest costs".
- **A5. "Prepared 2026-12-13" beside 13-12-2026 elsewhere** (`site/src/report/Report.tsx:605` passes the ISO date). Why: two date forms on one page look careless, and 2026-12-13 is not how an Indian reader writes a date. Fix: one form everywhere, for example "13 Dec 2026", from one shared function.
- **A6. The project report's "Instalments and interest it can pay ₹2,97,483" is in red.** Why: red means danger; a figure that is good news, shown red, tells the borrower they failed. Fix: ink, or green when it covers the payments.

### B. Said twice

- **B7. The first screen shows the left step list and also the rail's empty copy of it with dashed rows.** Why: two lists of the same steps, one empty, make the first screen look unfinished and split the eye. Fix: one list; the rail starts as "Your answers will show here" and grows with each answer.
- **B8. The DSCR statement shows both in the rail and in the preview; "The questions this statement answers" shows twice.** Why: the reader cannot tell which copy is the real one. Fix: once, in the preview.
- **B9. Downloads in up to three places** (project report: a Download button mid-page and the list at the end; estimate: "Download the estimate" and then the PDF, Excel and Word buttons). Why: three doors to one room make people wonder if they lead to different files. Fix: one place, at the end.
- **B10. "Questions left" twice on one screen** (projections "3 questions left"; schedule "4 facts left" and "4 questions left"). Why: two counts, in two words, look like two different things left to do. Fix: once, in the rail, in one word.

### D. Layout

- **D14. The home page has one button but names five jobs.** Why: a visitor who came for one job has to guess where it lives. Fix: link each job, or a row of the seven tools; show a real first page of a report.
- **D15. The hero sentence is 43 words.** Why: no one reads 43 words before deciding to stay. Fix: a short headline and one line under it.
- **D16. Home on a phone: the arrow sits far from the button's words, and "before you / meet the lender" breaks mid-phrase.** Why: a lone arrow reads as a separate control; a broken phrase reads badly. Fix: the arrow beside the words; keep the phrase together.
- **D17. Tools hide their H1.** Why: the reader does not see which tool they are in. Fix: the title shows above the Simple and Professional switch.
- **D18. On a phone the tool menu pill reads "DSCR" with no ▾.** Why: nothing says it opens a menu. Fix: "DSCR ▾".
- **D19. Question patterns differ.** Eligibility has a big heading and tap-tiles with no radio mark; the others use a small heading, radio buttons and Continue; Continue is on the left in the DSCR and on the right in the project report. Why: each tool teaches its own way to answer, so every tool must be learnt again. Fix: one pattern for every tool, Continue in one place.
- **D20. The DSCR's step names change after answers.** Why: a step list that renames itself makes people think they are lost. Fix: fixed names.
- **D21. The preview opens on a mostly blank cover.** Why: the first thing shown is empty. Fix: open on "At a glance".
- **D22. The price cards have no "Free now" tag, and their bottom edge is missing.** Why: the most useful fact is hidden, and a card without its edge looks broken. Fix: a "Free now" tag; the edge whole.
- **D23. The background dots look like dust on a phone and behind text.** Why: they compete with reading. But Rahul asked for them (D-8, after antigravity.google), so: **ask Rahul first**; the suggestion is to keep them on the home only. Do what Rahul says.

### E. Technical

- **E1. No `theme-color` meta.** Why: the phone's browser bar stays the default colour and does not match the page in light or dark. Fix: one for light and one for dark.
- **E2. Stray spaces before the commas in the hero's accessible name.** Why: a screen reader pauses oddly. Fix: remove them.

The code otherwise passes the guidelines: reduced motion is honoured, zoom is not blocked, labels and `inputmode` are present, and the `outline: none` rules in `site/src/global.css` sit on programmatic focus targets or have a `:focus-within` in their place.

### UXR1, at its end (13-12-2026)

- Merged: A1 to A6, B7 to B10, D14 to D18, D21 to D23, E1, E2; D19 in part (Continue then Back, on the left, on every tool; the report was the one with Continue on the right).
- Carried to UXR1b: D19's other half (the eligibility's tap-tiles against the radios of the others, one pattern) and D20 (the DSCR's steps change once the year is answered, because the walk before that answer is the plan's, which the examples also use; showing the audited steps first needs the bar's walk split from the example's).
- For Rahul: D23 keeps the dots on the home only, as you asked; one date form, dd-mm-yyyy (the form most of the site and its tests already use; the report's cover keeps its long date); the home's headline is now "Loan papers your bank reads, from your own figures.", with the seven jobs listed beside it.

### UXR1b, at its end (14-12-2026)

- Merged: one question pattern on every tool (D19). A choice is a radio card with its mark, from one shared part (`RadioCard` in `site/src/fields.tsx`), the picked one ringed: the eligibility's tap-tiles (no mark, inverted, folded to an underlined "Change") are gone, every option stays in view, a choice that may be left blank clears on a second tap; every tool's step heading is one size (`STEP_HEAD`), the eligibility's no longer the page title's; the home loan's purpose is its own step, so a step asks one thing. The DSCR's bar is fixed from the first screen (D20): until the year is answered it shows the audited accounts' steps, so naming a year changes nothing in it, and only "A new business" swaps them for the plan and its growth; a step of the accounts reached before the year says so with one way to the year and is never ticked (`tests/dscr-steps.test.ts`). The walk's figures stay the plan's until the year is named, as the examples use them.
- Carried: from the review (SHOULD): Professional at the DSCR's "The year ahead" before the year shows a count of six boxes it does not show (they sat in Growth before); the DSCR's answer page before the year lists the plan's Profit and Growth as needed, never the year; the eligibility's "For" (`forWhom`) for a mortgage or loan against property is still a second list under the loan's heading, and wants its own step as the purpose now has. MINOR: Space on a picked optional card does not clear it; the loan cards' ids carry the raw key; kept plan figures with no year read back under "Audited year"; after Carry on, focus falls to the page body (older). The questions-left count falls from 10 to 7 when an audited year is named (the plan's facts counted till then).
- For Rahul: on the eligibility, the loan's nine kinds and the home's eight purposes are now cards with a radio mark, two across on a desktop, as on the DSCR; the professional sheet keeps its short yes/no buttons and lists, sized for a line.

## UXR2: the words

### C. Words people expect

- **"Paper(s)" appears about 120 times across the site.** Why: no one calls a loan document "a paper"; it reads as translated or machine-made, the mark Rahul named. Fix: say what it is: report, statement, document, PDF. Sweep every page, every tool's text, `engine/data/` labels shown on screen, and the PDF, Word and Excel copies.

| Now | Say instead |
|---|---|
| clean paper | final copy, without the Preview mark |
| Loan papers, worked out in the open | Loan reports you can check line by line |
| the paper opens | you can download it |
| Paid for by papers | How we earn |
| fictional | sample |
| not given yet (a name) | Name not added yet |
| It sets the tax. | We need this to work out the tax. |
| Tap a year to weigh it. | Tap a year to see its numbers. |
| Pro forma (in Simple) | Last year, with the new loan added |
| > ₹24 lakh you asked for | More than the ₹24 lakh you asked for |
| PBDIT may fall by (in Simple) | Profit can fall by |
| The rate may rise over 20.00 points | The interest rate can rise by more than 20 percentage points |
| No page lives at this address. | There's no page at this address. |
| Home: "covers every angle", "zero guesswork", "ready in minutes", lists of fragments | cut them |
| Home: "…building a new." | "…building a new one." |

The table is a start, not the full set: read every page for more of the same kind (CLAUDE.md 16) and add each new stock phrase to `STOCK` in `scripts/slop.mjs` with its test in `tests/slop.test.ts`, so it cannot come back.

- **C11. "Your" and "my" switch** (the DSCR's H1 against the answer's question). Why: the voice changes who is speaking. Fix: "your" throughout.
- **C12. The DSCR's "Get the report" button.** Why: the DSCR makes a statement, not a report. Fix: "Get the statement".
- **C13. Money in mixed forms on one screen** (₹65.63 lakh, ₹65,63,141, 65.6). Why: the reader cannot compare figures written three ways. Fix: headlines in lakh or crore, full rupees only in tables, from the engine's one formatter.

Words in the documents a lender reads are checked against the skill `lender-documents`; the writer agent may draft, the engine's figures never change.

### UXR2, at its end (13-12-2026)

- Merged: "paper" said as what it is on every page, tool and copy (the DSCR's statement, the report, the schedule, the estimate, the CMA data, documents, PDF; "final copy" for the clean paper); the table of plain words, each row; "sample" for fictional; "Name not added yet"; "We need this to work out the tax"; "Tap a year to see its numbers"; "Profit can fall by"; "more than 20.00 percentage points"; "There's no page at this address."; the home's stock lines cut and its run of fragments made one sentence; "more than" for ">" in the engine's sentences (Mudra, CGTMSE, PMEGP, the CMA's and the projections' growth, the odd holiday and limit); C11 "your" on every tool's heading and question (an answer the user picks, such as "My own skill", stays in their voice); C12 "Get the statement".
- The slop check now also reads the words the tools draw in the browser (rule 9: every string of two words or more in the built scripts), and `STOCK` holds the review's words, "paper" among them, so they cannot come back. Paper the stuff a box is made of (the box maker's kraft paper, the paper dealer) is plain words and passes, with a test.
- Kept, on purpose: "pro forma" in the DSCR's PDF year heads and table columns, which a lender reads (the page's lead and year label are plain); "Printing and paper", an industry's name on the cover pictures.
- Carried to UXR2b: C13, money in lakh or crore in sentences (the DSCR's answer sentences in full rupees beside the lakh hero; about 18 tests and the documents' figure match move with it).


### UXR2b, at its end (14-12-2026)

- Merged: C13 on the DSCR, the project report and the engine's needs and flags. A headline or a sentence writes money with `lakhCrore` (₹7.14 lakh, ₹10.02 crore; "about" when it rounds). Two amounts set against each other in one sentence use the new `saidApart` (`engine/util.ts`), which adds places until the two read apart ("₹10.004 lakh, more than ₹10 lakh") and writes every rupee when no places part them. Covered: the DSCR's headroom, "Profit can fall by", the depreciation fall and the largest loan; the report's carry lines, bar, reach and interest lines; Mudra, CGTMSE, PMEGP, PMFME and the odd limit (`engine/report.ts`, `engine/odd.ts`).
- Kept in full rupees, on purpose: equations (EQN1's `=` and `−` lines), tables and ledger rows, the limits chart and its table, the Weigh and cause rows, the from-to closer labels, and the amount the user typed ("You apply for ₹4,22,30,000"). Their figures must add up by hand.
- The PDF's key-figures strip: a rounded figure's "about" sits small on its own line over the figure, so the figure keeps its width and the strip keeps one row (`site/src/doc/layout.ts`; Tripadi's page 1 still holds its contents list). This applies to every tool's strip.
- The tests' quoted strings moved with the words. No figure moved. `saidApart` is tested in `tests/indian-numbering.test.ts`.
