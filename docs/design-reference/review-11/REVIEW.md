# Review 11: the live draft, the front pages and the stack

Rahul's bundle of 10-12-2026 ("Website UIUX review-11"), kept here whole but for one file. What it is, and Claude's views on it, for Rahul to decide on. Nothing here is built yet.

## The plan, on Rahul's answers of 10-12-2026 (this replaces sections 1 to 5 where they differ)

Rahul: "Say no to AI slop and always say no to the common minimum denominator option"; "as the user types, we organize the data in a very sleek paragraph, table, charts (as required) manner and that becomes the data review for the user and that is also a page in the report"; "instead of displaying it on the website we create an 'at a glance' page"; the cover "inspired by the business itself, the product and services it offers"; on failures: "This is our USP, we can suggest ways to make it work, the user can also fine tune it himself"; "There is no way that a plan can not work with any option. Unless the user is playing around and enters unworkable data"; "We need more robust failure handling, more robust data handling"; "Let's implement the plan". Decisions D-UX-436 to D-UX-439.

The report, in the order the user meets it:

1. **REVIEW1, the data review** (the row LIVE1 was). One page, one Simple | Professional switch (D-UX-435): Simple asks the few, assumes the rest; Professional asks more. Both fill the same data review: as each answer lands, it is set as a finished report page, each part in the form that suits it (a short paragraph, a table, a chart), every assumption marked Assumed until typed over. It is the borrower's check of their own figures, our check of the figures, and a page of the report: nothing typed twice. Sums from the engine. Section 1's fixes still bind (fits one screen, an empty part shows its shape, the phone's bar and sheet, one frame, the line just filled marked once, change in place).
   **Robust data, at the line, as typed** (D-UX-438): every input has hard limits (what cannot be: a negative quantity, costs that move with sales above the sales, sales above the plant's capacity, a holiday longer than the term) worked by logic, no source needed, and the figure that breaks one is flagged where it shows on the data review with the one fix. Usual bands by trade (a price, a margin, a capacity used far outside the usual) come later, from dated, sourced data only (CLAUDE.md 13): a flag to confirm, never a block (row RANGE1).
2. **MEND1, the check that makes it work** (the selling point). After the last answer, never before (D-UX-433): the engine checks every benchmark. Then, on one screen, the same on every tool:
   - the verdict in one line ("Works", or "Does not work yet: 2 of 8 benchmarks miss");
   - the cause shown on the At a glance chart itself: the DSCR bars by year with the benchmark line, the years that miss marked, the gap drawn on the bar, and one line of the real cause the engine finds (which input drives the miss);
   - up to three whole plans that pass (`engine/solve.ts`; DSCR `dscr-plan.ts`; eligibility the room by year; projections `projections-fix.ts`), each showing only what changes, was to becomes, with a small copy of the chart all above the line; one tap applies, Undo always; least strain first (D-UX-176);
   - fine-tune: sliders for the levers each within what is possible (capacity, scheme caps), the bars moving live; **locks** ("I cannot bring more money"): a locked lever stays, and the plans are worked again without it;
   - the plan picked flows back: the data review's changed lines marked "changed at the check", so the report is what the borrower agreed;
   - no plan passing means the data is unworkable or the engine has a gap (Rahul): the page names the figures that make it so and opens them; a case of sane data with no plan is an engine bug, caught by a test on Rahul's fictional failing cases before this row ships (each plan engine is first run on them).
   The project report first; then the DSCR, eligibility and projections in the same shape.
3. **GLANCE1, At a glance**: the findings as a page of the report, not explained on the website; the site shows the page itself. Packed and designed, no verdict prose: the DSCR as one bar a year (the cash for debt service its height, the debt service a band within it, the ratio on top); the P&L as one bar a year (sales its height, cut into materials, fixed costs, tax and profit after tax, EBITDA marked); IRR, NPV, ROE, ROCE and what else the case calls for. All from the engine (`engine/worth.ts`, `report-check.ts`).
4. **COVER1, three covers drawn from the business**, never repeating At a glance (no figures on it): (a) bold, colour, the trade's own motifs at full creativity; (b) line and sketch, compelling on a black-and-white print; (c) sober, minimal, modern. HTML canvas. Motifs drawn in code, one set a trade, tested; the AI's only part is matching the borrower's own words for what they make to a motif, which they confirm with a tap (D-UX-437). Three or four trades first, then more.
5. **STACK1, the move into the report**: about 3 seconds from these pages into the whole report stacked behind, a tab to each chapter, the downloads beside; skippable, instant after the first time and under reduced motion. Last, once the pages exist.

The look: not the Ledger (cream paper, a serif display): too common on AI-made pages (D-UX-436). Our fonts and craft stay (D-UX-431); what sets the pages apart is their content and drawing.

## What is in the folder

- `Project Report Flow.dc.html`: the live draft. The questions on the left, a draft of the report on the right that fills in as each answer is given.
- `Report Glance Transitions`, `Report Reveal` v1 to v4: turns 3 to 7 of how the draft becomes page 1 and the report is put together (v4 is the latest: the answers glide into page 1, the chapters gather beneath, the contents and then the cover are laid on top, about 11 seconds).
- `Report Front Matter Fresh.dc.html`: the strongest of the report ideas. Three pages a bank officer sees first: the cover, the answer at a glance, the contents. White A4, two inks, safe on a photocopier; the phone gets its own layout; a list of eight transitions.
- `Report Front Matter`, `Report Page One` v1 to v4, `Report Pages v5`, `Report Demo A/B/C`: earlier versions of the same pages.
- `Arthaganit Workspace.dc.html`, `DSCR Result Layout.dc.html`: the DSCR with its workings and answer beside the questions.
- `Home*`, `Arthaganit Design System*`, `guidelines/`, `styles.css`, `readme.md`, `SKILL.md`: the "Ledger" design system and home page explorations.
- `assets/report/p01–p14.jpg`: the pages of the Tripadi Enterprises sample report (already cleaned: page 1 says "Submitted to Bank").

Changed on the way in:
- `uploads/Project report - Tripadi Enterprises.pdf`: the sample report itself, as Rahul gave it (it names a lender on page 1 and the last page; reference material keeps its names, D-BIZ-51).
- **Renamed: `CLAUDE.md` to `design-tool-notes.md`.** A file named `CLAUDE.md` in a folder is read as instructions by every AI session that works there; these notes were for the design tool, not for this repo.

To view a `.dc.html` file, open it through a web server (they load each other with `fetch`, which a `file://` page cannot). The `*standalone*` and plain `.html` files open by themselves.

## 1. The live draft: what you type, shown as it will be printed

**The idea, and why it is right.** Today's rail ("Your case so far", RAIL1) is a list of steps with the answers under each. The mockup turns that list into a draft of the report itself: the business name becomes the page title, the costs become a small ledger with a line under them, the loan reads as the loan's lines. What the borrower sees filling in is the thing the bank will read. Then, at the end, this same draft becomes page 1 of the report. One object from the first answer to the download: that is a better story than a checklist that disappears into a result, and it answers the wizard test's point 4 ("the case so far in view") and point 6 ("every entry read back") in one go. **Recommend: build it.**

**What the mockup gets wrong, and how to fix it when it is built:**

1. **It is a scroll box.** At 1440 px the draft is 1,209 px tall inside 631 px of room. Rahul has said a rail must never be a small scroll box (walk-and-space, repeat 7). Fix: only the section in hand is open; a done section folds to one line (its name and its key answer: "The cost · ₹26,00,000"); an untouched one is one faint line. The whole draft fits one screen at every step of the default path.
2. **It says the same thing eleven times.** At the start, "Not answered yet" and "1 left" are on every section (say it once; Rahul has had to say it eight times). Fix: an empty section shows its shape, not words: faint ruled lines where its figures will go, and the one count of what is left at the top.
3. **On a phone it does not work.** The draft sits above the question and pushes it off the screen, and its right edge is cut off. Fix: on a phone keep today's slim bar under the top bar (the step and the count left); a tap opens the draft as the one sheet. Same blocks, reflowed (D-UX-431), not a second design.
4. **Two frames deep.** A white sheet inside a grey tray inside the page. Fix: one white sheet with a hairline, as every panel now (`docs/DESIGN.md`, "Craft").
5. **The title fills last.** "Your business: its name and place come from the last step". The first thing on the page is the last thing asked. Either ask the name in the first step (one box, it costs nothing), or show the title as a blank line to be written, not a placeholder sentence.
6. **Nothing says what just changed.** When an answer lands, the eye has to hunt for where it went. Fix: the line just filled is marked once, briefly (the marigold highlighter sweeping under it, the Ledger system's own move), then stands still; none under reduced motion. One cue, the same on every tool.
7. **Totals are figures, so they come from the engine.** The draft shows "Total, before the margin ₹26,00,000" and "Your share ₹8,00,000". Those are sums: they must come from the engine (CLAUDE.md 12), shown from the first figure and marked with what they leave out (D-UX-358: "before the margin"), as the mockup already does in words.
8. **Change from the draft.** "Click a section to answer it" is right; it must open that step in the one sheet in place (KIT1, `useStepPop`), never jump the page.
9. **Professional mode.** In Professional each assumption shows on the draft marked Assumed, and Yours once typed over (D-UX-435), so the draft is also where the reader sees what was assumed.

**One conflict for Rahul:** `Arthaganit Workspace` and `DSCR Result Layout` show the DSCR's answer live beside the questions. On 09-12-2026 Rahul chose the DSCR's answer at the end, with no live figure beside its questions (D-UX-433). The live draft does not break that: it reads back answers and their sums, not the verdict. The Workspace layout would; it stays a reference until Rahul says otherwise.

## 2. The report's front: cover, at a glance, contents

**Right three pages, right order.** A bank officer reads the cover, then the answer, then where to find the rest. `Report Front Matter Fresh` does this best:

- **The cover is drawn from the business's own figures**: grains heaped by year for a snack maker (marigold grains repay the loan), rings of a spun plate for a metal works, a weave for textiles. No stock picture, no two covers alike, nothing an illustrator has to make. This is original and it is ours. Two cautions: every grain and ring must be the engine's figure (one grain says ₹5,000 on the A4 cover and ₹20,000 on the phone in the mockup); and six trades means six drawings to build and test, so start with two (making goods, and a shop or trading) and let the rest use the plain ruled cover.
- **At a glance** says the verdict in one sentence ("The business can repay the loan, with room to spare"), then the loan, the project and the sales, the DSCR by year against the 1.25 line, the five checks, and the IRR, payback and break-even. The engine already works all of these out (`engine/worth.ts`, `report-check.ts`). It says "meets" three times (the stamp, the sentence, the tick on every check): keep the sentence and the ticks, and let the stamp be the only mark beside the title.
- **Contents** with a short answer beside each chapter ("Means of finance · Loan 62%, own 38%") and the chapters a bank reads first highlighted: good; it is a map that already tells.
- **Printing rules** (white A4, 15 mm margins, navy and marigold only, nothing under 0.75 pt, reads the same on a black-and-white photocopy): right, and the "Preview as a photocopy" button is worth keeping on the real page.

## 3. The stack: the report put together behind the first pages

`Report Reveal v4` is the strongest of the reveals: the answers on the draft glide into their places on page 1, the chapters gather beneath, the contents and then the cover are laid on top. It says the one true thing: your answers became this report. Recommend it, with these changes:

1. **Shorter.** About 11 seconds is a film, not a transition. Make the first time about 3 seconds (the answers into page 1, the pages settle beneath, done), skippable by any tap, and instant every time after and under reduced motion.
2. **The cover is white.** v4's dark brown cover with a seal contradicts the front matter's own printing rule (no dark floods: office printers streak them). Use the white cover from Front Matter Fresh.
3. **The stack stays as the result.** After the reveal, the three front pages stand fanned slightly, with the chapters' edges showing beneath; each edge is a tab to its chapter; Download the PDF and Excel beside it. This is where the "pages stacking behind" effect earns its place: it shows how much report there is, and lets the reader open any part of it.
4. **Cut v2's engine scene.** v3 and v4 already dropped it rightly: a machine with inputs and outputs firing is a slide, not the user's story.

## 4. Two things to watch

- **The Ledger look** (cream paper, Young Serif, Kalam notes) differs from the site's current fonts and craft (D-UX-431, `FUSION.md`). Cream paper with a serif display is also one of the commonest looks of AI-made pages today, so it would not by itself set us apart; what sets these mockups apart is the content (the cover from the business's own figures, the draft that becomes the report). Rahul's call whether the site takes the Ledger look; the ideas above work in either.
- **Sample figures.** The mockups say their worked figures are samples. Every figure on the built pages comes from the engine, worked on Rahul's own fictional cases (CLAUDE.md 12 and 15).

## 5. Suggested rows

- **LIVE1** (M): the live draft on the project report, replacing its case rail: sections in report order, one open at a time, the just-filled line marked once, sums from the engine, the phone's bar and sheet. Then the same on the DSCR, the estimate, the CMA (each tool's draft is page 1 of its own paper).
- **FRONT1** (L): the report's front three pages on paper and on the page, from the engine: white cover with the business's own drawing (two trades first), at a glance, contents with answers.
- **STACK1** (M): the 3-second reveal from the draft into page 1 and the stack that stays as the result, with chapter tabs and the downloads.
