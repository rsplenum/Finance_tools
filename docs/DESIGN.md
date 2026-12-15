# Design system: the site as built (DT1, D-UX-58)

A reference for the look as it stands today: the principles earlier pages were built on, the tokens, the shared parts. **Grep it for the part you need; it is not a rulebook.** A new design starts from the result wanted (`CLAUDE.md`), with `docs/lessons/rahul.md` and `docs/lessons/design.md` as what we have learned; where this file and a better page differ, the page wins and this file is updated. Only accessibility, the engine's figures and the law hold fast. The owner's inputs: `docs/design-inputs/cognitive-matrix.md`. Astro, Preact and Tailwind 4; the tokens in `site/src/global.css`. The project report's page patterns (the door, steps, the check page as a statement, What if, choices as cards), settled with Rahul and meant for every tool: `docs/PATTERNS.md`.

The look is FinSight's own (D-UX-72, `docs/design-reference/finsight.md`; how it landed on each page before the builder: `docs/archive/DESIGN-SITE.md`), on every page (`look="new"` in `site/src/Base.astro`, listed in `NEW_LOOK`).

**The go-to reference** for the look, motion, the intro film and UI/UX: antigravity.google, read for what each effect says and where it belongs, then adapted to our reader (D-UX-388, `docs/design-reference/antigravity.md`). **Other reference sites** (the owner's matrix, `docs/design-inputs/cognitive-matrix.md`): GOV.UK (forms, errors), Our World in Data (chart labels), Linear (speed), Stripe's docs (an explanation beside its subject), ciechanow.ski (a control beside its effect). Borrow patterns, never looks.

## Say it once (binds; Rahul, 08-12-2026, after the eighth time: "How is repetition an intuitive form of communication")
A word, a button or a tag on every row is noise; the reader learns it on the first row and must then skip it on every other. Rahul has asked for this in EL-7, FLOW1, UX-34.1 and 34.2, and each time a new list brought it back ("Change", "Meets", "Assumed", "Yours", "Balance", "a month"). Written rules did not hold, so this one is checked (row REP1).

- **The rule.** On one screen or one paper page, no word, label, button or tag stands on more than three rows of a list. Say it once instead: in the list's head, which the rows line up under; or let the thing itself be the cue (the value is the tap target, the box is the button).
- **Mark the exception, never the rule.** When most rows are one kind, the odd ones carry the mark: a box typed over says Yours, the assumed ones say nothing; a year that fails is named, the years that pass are not; a fact still needed shows Add.
- **A picture before a word.** A kind is a colour or a shape keyed once beside the list (Your case: the bar's colours, the dots in its key, the reason's edge in the colour for assumed), never the kind's name again on each row.
- **The ways to say it once**: the unit or scale in the column's head ("₹ lakh", "Against one EMI"); the word on the first row only, the rest carrying it for screen readers alone; a ditto mark ″ under a repeated cell; one key line beside the list (Meets on the benchmark tiles, the tight years' swatch past three); Less and Add drawn as − and + past three lines; flags of the same kind past three grouped into one that names the years. A box's own read-back (its figure in words, `-said`) is the figure, not a repeat.
- **Before handover**, count by eye: every repeated word or button on each screen and paper page of what you touched, at 390 and 1440 px. Three is the ceiling (REP1); no check holds it since D-TECH-141.

## No equations in a sentence (binds; Rahul, 10-12-2026, ledger UX-41 and UX-42.1)
**"If at all an equation is to be shown then don't write it in sentence form, write it in equation format. That's it. I never asked you to write all the math formulas"** (Rahul, 10-12-2026). Show no more working than the page needs; never add a formula. Only where a sentence already sets figures against each other, write that as an equation instead: `Limit = lower of (Gap ₹3,77,556, Turnover method ₹15,84,000) = ₹3,77,556`.

"Never write equations in paragraph form, they increase the cognitive load." A figure set against another (a ratio and its benchmark, a payment and an average, a need and what is held, and what falls short) is a comparison, and the eye compares down a column, not along a line. So: a sentence holds at most one figure; two or more that are weighed against each other stand in a ledger, each on its own row with its label at the left and the figure at the right edge, the result under a rule (`Cause` in `site/src/worked/Mend.tsx`), or in a picture when its shape says more (a bar against its level). Words carry the why; the figures carry the how much. Choose the tool that says it fastest: text where text is best, a picture where a picture is, both where both are.

The forms in use (EQN1, 10-12-2026): a change `Term loan: ₹A → ₹B`; a working `Result = a − b = c`; a limit `₹a > ₹b, the most …`; a mismatch `≠`; the sign of a comparison from the two figures, never from the verdict. An equation adds up as printed, from the engine's own formula; where none holds exactly, split the sentence, one figure each. `tests/no-equation-in-sentence.test.ts` fails on two figures joined by a word of comparison ("against", "instead of", "(now …)", "above").

## No disclaimers (binds; Rahul, 10-12-2026, ledger UX-42.4, D-UX-439)
"You keep inserting these disclaimer here and there without me asking for it … You are going to destroy any credibility we may have." No page or paper says what it is not (a CA's certificate, an opinion, a valuation, an offer, a lender's schedule), that its figures are unchecked or our own, or that the lender decides. A paper a CA orders reads as theirs. Assumptions keep their reasons; data files keep their sources. Only Rahul adds one; `tests/no-disclaimers.test.ts` holds it.

## No AI slop (binds; Rahul, 13-12-2026, ledger UX-50, D-BIZ-56, D-TECH-144)
"the pricing page appears to be AI slop … record it and enforce checks for it so that we dont accidently build ai slop again in future." A page is made for its reader's job, never by filling a template with prose: Prices shows each paper's first page, its price in ₹ and a Start button; Contact gives email and phone as buttons; About draws how a figure is made; only the five legal pages use `Policy.astro`, with its "· Policies" kicker and "Last changed". Headings name the thing (no run of What/Why/How, no "X, never Y"); no stock phrases; a fact said once; no paragraph over 120 words; a long page gets contents. Never compare with or run down accountants and consultants: they are our users (D-BIZ-56). `npm run slop` checks the marks in CI after the build; skill `no-slop` says how to fix each, by rewriting, never by loosening the rule.

## Room on purpose (binds; Rahul, 08-12-2026 and 07-12-2026)
Rahul, whole: "Make deliberate and thoughtful use of whitespace it should look well thoughtout not accidental and certainly not do stretching UI elements just to fill the screen, full screen width horizontal bars convey that this is not organic it's is a patch work and it is not designed for this screen size instead it is retrofitted. Which is not desirable" (ledger EL-26, D-UX-430; before it UX-31: "proportional UI, deliberate not accidental use of whitespace").

- **One measure a page.** The page, its top bar and its foot share one width (`--page-w`), sized to what the page holds, never to the screen. On a wider screen the room left over is two equal margins.
- **A part is as wide as what it holds.** A step, a box, a dropdown, a card, a bar of a chart and a note keep the width their content calls for (a step 40rem, text a line of about 70 characters, a box the width of its longest likely value). Nothing is stretched to reach an edge.
- **No bar across the page.** A band, a rule or a note that runs the full width only because the page does is cut to its words or to the column it belongs to.
- **Gaps are chosen.** Between two columns one stated gutter; never the space left when one part is pinned left and another right. Edges line up with something: the logo, a column, the last control.
- **Each width is designed.** Walk 390, 1024, 1440 and 1920 px: each is a layout of its own, never the phone's column with room around it, nor the desktop's squeezed.
- **Where it stands.** Every tool and the home (MEASURE1, `site/src/global.css`): a tool page is 77rem (`data-measure`), the DSCR with its rail of heads 84rem (`data-measure="railed"`: rail 11rem, step 38rem, case 22rem, 3rem gutters, `site/src/worked/Desk.tsx`); without a rail the step is 40rem and the case or companion 24rem; a verdict page and its tables 56rem (`MEASURE`). Below the full measure the columns give way together, never wider on a narrower screen. The case sentence (`.ans-case`) is a sheet as wide as its column, no longer a band across the window.

## Craft: sizes, space and panels (binds; Rahul, 08-12-2026, ledger EL-29, D-UX-431)
Taken from Vercel's design system on Rahul's word ("Proportions and sizing, Spacing and whitespace, Panels, edges and shadows"), **in our own fonts and colours** ("I want our font"; "i like our fonts but i dont like our craftmanship"). Vercel's colours are only a comparison (`node scripts/answer-shots.mjs <dir> <tag> vercel`).

- **One frame deep.** A panel holds blocks; a block never draws its own box inside it. Blocks in a panel are parted by one hairline (`border-line`) with 32 px above and below (`SEC` in `site/src/eligibility/Eligibility.tsx`). A tappable card (a way, a need) is the one box allowed inside, because it acts.
- **A panel is a white card on the page with a hairline**, at most a whisper of shadow: the answer (32 px inside, from 640 px) and the rail (24 px inside). On a phone the answer has no frame at all: the screen is its frame.
- **Cards**: 12 px corners, 16 px across and 12 px down inside, a hairline at rest, the chosen one in ink.
- **Type steps** (Inter, one family since TYPE1; `docs/design-reference/typography/ANALYSIS.md`): the figure 48 to 56, a page title 32 to 36, a block title 20 on a 28 line, text 16 on 24, notes 14 on 20, small marks 12 on 16. Headings tighten slightly as they grow; text never does.
- **Space from one scale**: 4, 8, 12, 16, 24, 32, 40, 64. More between blocks (32) than inside them (8 to 16).
- **One layout, reflowed** ("Same blocks, reflowed"): the same blocks in the same order at every width; one column on a phone, the rail beside from 1024 px. No block exists at one width only.
- **The least that says it all** (EL-29: "why invent a space suited pen"): before adding a block, name what it says that no other block does; a figure the headline says is not said again beside it, in the rail or in a card's foot.

## The wizard test (binds every UI/UX; Rahul, 08-12-2026; Rahul is the reviewer, no automated check yet)
Rahul's words, whole: "break the experience into a conversational, multi-step wizard with progressive disclosure and a persistent summary rail. In financial services, high-friction forms fail because users feel overwhelmed by a wall of inputs and lose trust if they cannot track their progress or verify their entries or go back and make changes in data entered, add new data or delete entered data". And: "save this for future guidance of all UI/UX, make it a test that has to be passed but for now I am the reviewer for it so don't write checks at this moment, we do that later" (ledger EL-25, D-UX-429).

A screen that asks a person for facts passes when the reviewer can say yes to each of the nine:

1. **A conversation.** A step opens with a question in a person's words; a choice is tapped from what is offered, never picked from a dropdown that says "Pick".
2. **Steps, one topic each.** Never a wall of inputs: one topic on the screen, with the one main button that moves on.
3. **Progressive disclosure.** A step shows only what the answers so far call for; what an answer rules out is gone, and what it calls for appears where it belongs.
4. **A summary that stays in view.** The case so far stands beside the step on a desktop and one tap away on a phone (a bar that says the step and the figure so far, and opens the list).
5. **Progress is always said.** Which step this is, how many there are and what is left to fill; a total only once the path is known, never a count that jumps.
6. **Every entry is read back**, in the user's own figures, where they can check it without going looking.
7. **Go back and change** any entry, any number of steps back, with nothing after it lost, and a way back to where they were.
8. **Add new data** at any time: an applicant, an income, a loan, a year, a lump sum, also after the answer.
9. **Delete entered data** at any time, also after the answer, with no dead end left behind.

- **How it is judged, for now.** Rahul walks the page and says whether it passes. Before showing him, the session walks the same at 390 and 1440 px, light and dark: the first screen, half-filled, a full case, the largest case (four applicants, six incomes each), going back three steps and changing a figure, adding and removing after the answer; and says in the PR what it saw. No script checks the nine yet, on Rahul's word; row WIZ1 writes the checks when he says so.
- **Where it stands.** The first page built to it is the eligibility's Simple way (`site/src/eligibility/Wizard.tsx`, ELIG18). The other tools do not pass yet: FLOW3 carries it to them.
- **A Professional way** is a whole form for someone who knows it (the eligibility's is ELIG17's one sheet, kept on Rahul's word "for now"). Our reading, for Rahul to confirm: it is outside points 1 to 3 and still owes 5 to 9.

## The vision, from first principles (a draft; ANSWER2a, on Rahul's word of 04-12-2026: "go back to first principles")
Rahul: "What we are building is not unique, we are building by the same principles." So the page is derived, not styled. Six lines, each one a reason to keep or drop a thing; until Rahul says yes, they bind nothing.

1. **The reader came with a question.** The page is its answer, in their words, as a good lender would say it across the desk. What answers no question of theirs goes.
2. **The answer follows from the facts.** So each fact sits beside the answer, is changed where it stands, and the answer follows at once.
3. **One truth, told once, by the one who knows.** The model writes the story (`site/src/dscr/answer.ts`, words in `words.ts`); the page, both modes and the paper only set it down.
4. **The form follows the kind of reading.** A conclusion is a sentence; a comparison is a picture; a lookup is a table; a document is a document.
5. **The paper is the product.** It is shown as it is, never described and never behind a tap.
6. **Nothing before it is true, nothing assumed in silence.**

The test (a draft): a first-time borrower on a phone can say back the answer and its reason after one look, and finds the one change that fixes a shortfall without reading a table; a lender can take the paper as it is. The first half needs a real person. The outside work it is measured against: `docs/design-reference/answer2/bench.html`.

When the page does not come out as these lines say, the limit is named and removed, whatever it is: the stack, a check, or a rule of ours (`docs/rows/ANSWER2.md`, "Limits met").

### The answer's four blocks (`site/src/worked/answer/parts.tsx`; the DSCR is the first tool on them)
Each block is a question the borrower asks, with its answer as the heading: the question in grey, the answer in ink, one sentence. Parts by name:

| Part | What it is | Its one meaning |
|---|---|---|
| `Asked` | A block: a rule above, the question and its answer as one heading | A new question starts here |
| `Columns` | A column a year: cash for the loan as an outlined box, what the loan takes as an ink bar, the benchmark as a line | The comparison, year by year |
| red hatch | Only where the cash is under the benchmark | Short, and by how much |
| `Key` | The lowest year's three figures in rupees | What the picture's marks stand for |
| `Facts` | A short list of a label and its figure (the DSCR: the EMI, the interest over the loan) | What a reader could find nowhere else once a block is dropped |
| `Tests` | A row a test: looked for, yours, passes | The lender's verdicts, from the engine's `ok` |
| `Paper` | The statement as a sheet with numbered notes | The document to hand over |
| `Pin` | The answer in a line, in sight while a figure is changed | The answer follows |
| the case card (`dscr/Case.tsx`) | The borrower's own figures, each one a tap away from its box | Yours to change; the answer follows |

Do: write a heading that reads right alone; keep red for a shortfall and the word "No"; give a figure in rupees where it is looked up and in lakh where it is said. Don't: add a block that asks no question; draw a second picture of the same years; put a figure in the page that the story object does not hold; hide the paper behind a tap (it is the product).

## Principles
Each: the friction it removes; its evidence.
1. **Answer first.** The result the user came for shows above the tables and without opening More options. Friction: hunting for the point. Evidence: NN/g, "Inverted pyramid: writing for comprehension"; the owner's brief (`brief-first`, D-UX-10).
2. **Ask only what changes the answer**; the rest is a stated assumption or sits under one closed More options. Friction: questions that change nothing. Evidence: NN/g, "Progressive disclosure" (2006); GOV.UK Service Manual, "Structuring forms" (know why you ask each question); the owner's ceiling on fields (D-UX-12).
3. **One thing per page where a flow has steps** (a single tool page that answers as you type is one thing). Friction: losing one's place. Evidence: GOV.UK Service Manual, "Structuring forms" (start with one thing per page).
4. **A control beside the figure it changes** (Make it viable's sliders, the estimate's). Friction: split attention, holding one in mind while looking for the other. Evidence: Chandler and Sweller (1992), the split-attention effect.
5. **Labels on the chart or table**, at the end of the bar or line, never in a distant legend; one colour per thing across a page. Friction: the same split attention. Evidence: Chandler and Sweller (1992); Our World in Data's practice.
6. **One accent colour, kept for the main action and the chosen option**; one filled button a screen. Friction: searching for what to do. Evidence: GOV.UK Design System, Button (avoid more than one primary button on a page).
7. **Lines of 45 to 75 characters** for running text (`max-w-prose` or the page's `max-w-3xl` column). Friction: losing the line on the return sweep. Evidence: Bringhurst, *The Elements of Typographic Style*; WCAG 1.4.8 (AAA) caps at 80.
8. **A reset always in reach**: Reset and its Undo in every tool's first row (UX-60), Undo after "Use this plan", every change reversible. Friction: fear of trying. Evidence: Nielsen's heuristic 3, "User control and freedom" (NN/g).
9. **An answer within 100 ms** of leaving a field: the engine runs in the page, no spinner. Friction: waiting breaks the flow of thought. Evidence: Nielsen, "Response times: the 3 important limits" (NN/g, 1993).
10. **Every element says something, or goes** (the owner, 18-10-2026): no shadow, gradient, blur, icon, box or space that tells nothing; each size, gap and colour from the maths in `docs/archive/DESIGN-MATHS.md`; each section or line says what no other does (lesson 11, HOME1b; TRUST1). Evidence: Tufte's data-ink principle (1983).
11. **No pure black behind white text in dark mode** (the canvas is a dark grey). Evidence: Material Design, "Dark theme" (a guideline).
12. **Plain words on screen**, the owner's words; a CA's terms in the documents. Evidence: GOV.UK, "Writing for GOV.UK"; `docs/lessons/rahul.md`.
13. **Alive, never busy** (Rahul, 23-11-2026, after antigravity.google; D-UX-387). A page feels alive through three quiet layers, never through heavy graphics or animation: the words write themselves as the reader scrolls to them (`write.ts`), a soft glow of light sits under what matters (`data-aura`), and a faint sky of specks drifts behind and stirs at the cursor or a finger (`sky.ts`). Its parts:
    - *Life from the page's own material*: its words, its light, its air. No object is added to make it lively: no mascot, scene, spinning chart or decorative film.
    - *Felt, not seen*: each layer alone is below notice; if a reader can point and say "an animation", it is too loud. Low contrast, tiny marks, slow drift.
    - *It answers, it does not perform*: motion follows the reader (a scroll writes, a hand stirs) and stops when they stop, by 5 s (F9).
    - *The content stands still*: figures, charts and controls never move to decorate; only the words' first arrival and the background live. A figure appears as the engine gave it.
    - *Whitespace is the stage*: the layers need room; a crowded screen cannot feel alive this way.
    - *Light to carry*: a few kilobytes of code and one canvas, no video, nothing that slows a phone.

## The three moments, one hierarchy in every tool (UX1)
Rahul, 01-12-2026 (UX-1): "pockets of great UI/UX but not from start to finish at every turn". Every tool has three moments; each takes the same shape and order in the DSCR, the project report, the estimate, the CMA and the eligibility, and adapts only what it holds. Today beside this, all five tools at 390 and 1440 px: the UX1a page, linked in `docs/rows/UX1.md`. Rahul's yes 02-12-2026 (D-UX-408). Words on screen: everyday speech with a professional finish, never filler; a heading says what the block holds, as a person would say it to a borrower across the desk.

**1. The first screen: the question, the picture of its answer, one way in.**
- 1440: two columns sharing one top edge. Left (5 of 12): the tool's question as `h1`, one line on what it gives, one filled action (Start: the questions one at a time), then two text links: "Every figure on one form" (Professional) and "Load a worked example" with its case in a few words. Right (7 of 12): the picture of the answer from that worked case (`Example`), as tall as the left column. Nothing else in the screen but the bar.
- 390: the question, the line, the picture (about a third of the screen), the action, the two links: all in the first 844 px.
- Said once: where the figures stay (the footer); Reset is greyed on this screen (nothing to clear).
- Not: two big cards for Simple and Professional (two actions); a form or a stepper as the first screen (the report today); a half left empty (the DSCR today on a desktop); a list of words standing in for the picture.

**2. The journey: where I am, this one question, what I have said.**
- Top line, both widths: Back, a bar of the steps left and "Now: X, then N more" (ELIG8's line; it shrinks as answers rule steps out). Example, Reset and Client sit in the mode row above it (UX-60). One shape in every tool, replacing "3 of 11", "Question 2 of 4" and the numbered stepper.
- The card, still: the question (`h2`), what it is for in one line (as the DSCR), the box, a one-line read-back, Next. It holds its place at the top of the flow; the tool's title and intro are gone while asking.
- Under the card: where to find the figure (the borrower's own paper, `AskHelp`), then the answers so far, newest first, each a tap to change it in place (`AnswersRail`).
- 1440: the flow on the left (7 of 12); on the right (5 of 12) the answer taking shape, sticky: a figure as soon as one fact allows, marked with what it leaves out (D-UX-358), else the count and chips of what is needed.
- The footer stays below the screen while asking.

**3. The answer: the figure, what changes it, how it is worked out, the report.** Four `h2` blocks, in this order in every tool; nothing in them at another level.
1. *The answer*: the heading is the verdict as a sentence with the one figure large (the DSCR's "Your business can repay up to about ₹12.36 lakh"), its picture against what was asked or the benchmark, the verdict in words (Meets, Falls short), and the one action, Get the report, which goes to block 4. On 1440 the facts given sit beside it as cards, each a tap to change it.
2. *What changes it*: every fix and every "if things go worse" in one list (Make it work, scenarios, stresses, the ways to repay, the levels), each with its effect beside it.
3. *How it is worked out*: the year by year or where the money goes, then what we assumed (drawn where it has a shape), then the forms and tables, the last ones closed.
4. *Your report*: the download row, the only one; provisional until its facts are in, and it says so.
- Said once: the verdict (in block 1, never again before the download); each figure the user gave (the fact cards); Reset (the mode row).

## The flow's rules, one for every tool (FLOW2)
Rahul, 04-12-2026 (UX-9): "why can't we come up with a general design of workflow and then tailor or adapt it to each module". Every tool collects answers, works them out and hands a report, so every tool's page stands at one of five places, in one of two ways, with a count of the answers its figures still wait on. The contract is `site/src/worked/Flow.tsx`: a page says where it stands (`FlowMark`), asks `may` what it may show, and never decides either by itself. The parts were shared before; where and when each one showed was each page's own choice, which is why a fix in one tool never reached the next.

| Place | What it is | DSCR | Project report | Estimate | CMA |
|---|---|---|---|---|---|
| door | the first screen: Simple or Professional | intro | none (MODE3) | intro | intro |
| ask | one question a screen, in both ways (MODE1; since MODE3 to MODE2 each tool is one form in heads, Professional its assumed boxes in place, and the panel under each question is gone, MODE2b) | `Ask` | none (MODE3) | `Ask` | `Ask` |
| edit | one answer changed from the answer | `Ask`, single | a sheet | `Ask`, single | `Ask`, single |
| form | every field on one page (Professional: after the questions, or by "All fields on one page") | the stepped form | the form in six heads, from the first screen, in both views | the full page | the full page |
| answer | the figure and the report | Simple's reading | the check step | the reading | the reading |

The rules, each held by the journeys (`npm run journeys`, `scripts/journeys.mjs`: every tool, both ways, 390 and 1440 px, seeded taps and typed answers, plain, extreme and messy):
- **Switch.** Simple | Professional is on every screen past the door, once, the same part (`ModeSwitch`), in both ways, in the same place: the first row under the top bar, at the left (`ModeRow`, ledger UX-20.6). Arriving on a screen, it is in view, never under the top bar. On a short phone (under 700 px tall) a question draws it under Next, so the box and Next stay above the keyboard.
- **One walk.** Rahul, ledger UX-20.4: "one screen with a toggle, not two different flows". Both doors open the same questions. In Professional each head shows its extra boxes in place, in the accent (`ProSlot` in `worked/Assumed.tsx`; the MODE1 panel under each question, `ProFields`, is gone since MODE2b), filled with the tool's stated assumptions from the answers so far; each can stay or be changed, and a changed one is kept when the reader goes back to Simple. A field shows once, on its own question; one an answer brings in later shows once under "From your last answers". The pill never changes by itself: a walk in Professional ends on the form.
- **Turn.** A tap on it always does something and keeps every answer. On a question it turns in place: Professional's fields show or go, and the question stays. From the form or the answer, to Simple with answers still open: the first open question. To Simple with none open: the answer. To Professional: the form, at its top. There and back to the same screen leaves the count as it was.
- **Nothing early.** While the count is above zero: no way to the report or its files, nothing "filled in for you", no "how it adds up". In their place, the count and what is left (D-UX-358 still lets a first figure show, marked with what it leaves out). The count is of the facts the figures wait on: the DSCR's figures stand without a lender's target, marked provisional.
- **Land at the top.** A new screen starts at its top: the title, the switch, then the first thing to do.
- **Everywhere.** A way home; nothing wider than the screen; one main heading; no NaN or undefined in the words; a refused answer says why; no script error.

**One form, two views (MODE3; Rahul, ledger UX-24).** The project report is the first tool on the pattern every tool moves to (rows MODE4, MODE4b, MODE4c, MODE2): no door and no walk. It opens on its form, the fields under heads, a head a page, with the rail of heads above (`worked/Rail.tsx`: each head tappable, the one in hand marked, a done head ticked, what a head still needs counted on it, one count of questions left over them). Professional is the whole form; Simple shows only the boxes no one can assume, and one line a head counts the rest (`worked/Assumed.tsx`). In Professional every other box is a real box filled with the engine's value, set apart by the marigold rule and tagged Assumed; typed over it is tagged Yours, with "Put it back". The pill is at the top of the form and on every head's line; it only chooses which boxes show, and never changes an answer, a figure or the reader's place. On this pattern the rules above read: **Switch** as written; **One walk** and **Turn** give way to "the pill turns in place, on every head"; the rest stand.

A new tool, or a new screen in one, takes its place in the table, draws `FlowMark` and is walked by the journeys before it ships. A rule changes here and in `Flow.tsx` together, and every tool follows.

## The look as built (AG2, D-UX-72)
The brief: `docs/design-reference/finsight.md`. These describe today's look so a new part can match it when matching is wanted; they are a record, not a law, and a design may leave them (several were bent before a look Rahul chose could ship). No check holds the look (CHECKS1, D-TECH-113): *Tested* marks what a check once measured, and `npm run look` prints what a page shows; only money, law, privacy, accessibility and the question ceiling fail a build.
- **F1 Type**: Inter (OFL) for everything on screen: text, headings, `figure` (weight 600, tabular) and the sheet, its optical-size axis open at small sizes and tight from 32 px; weights 400 to 700 only; tracking only on large type, at most -0.015em. Anek only for the name in the top bar (`--font-brand`). TYPE1, D-UX-444, replacing Figtree, Anek headings and Inter Tight (D-UX-383, D-UX-431). *Tested*.
- **F2 Small headings, one ladder** (POL2, UX-32 §1 and §3): the answer's figure `--text-figure` (40 to 56 px since EL-28 point 12, `b[data-fig]` or `Fig` in `worked/answer/Headline.tsx`) is the loudest thing on a tool page; then the page title, h1 `text-page` (26 to 36) on every tool; then a step's heading and the answer's other blocks `text-title` (24 to 28); then `Section` and an h3 under a step, `text-sub` (18 to 20). The answer's sentence is `--text-say`. A verdict word beside a figure drops to `text-title`; its count after the colon to the sentence's size. The intro (`data-tool-intro`: the lead, the line on what is kept, the drawing) folds once `[data-answered]` is on the page. Not a fold's line or an sr-only one (D-UX-106). *Tested*.
- **F3 Boxed cards**: a panel is set off by its fill, never a border all round. *Tested*.
- **F4 Square buttons**: a filled link or button is a 44 px pill. *Tested*.
- **F5 Accent-filled buttons**: pills are `bg-ink text-canvas`, soft `bg-ink/5`, or on a desk `bg-on-desk`; the accent keeps to the tool pages. *Tested*.
- **F6 A narrow page**: sections run to `max-w-7xl`; running text `max-w-prose`. *Tested*.
- **F7 Tight sections**: `py-16 sm:py-24` or more; the story's `py-16` and the hero's `pb-24` by the owner's word (D-UX-81). *Tested*.
- **F8 Lone links underlined**: the bar's, the foot's, titles' and pills' carry no line; one in a sentence does. *Tested*.
- **F9 Motion that does not end**: settle, tick and count only (tick and count yield to principle 13: figures stand still), loose to settled; what moves by itself stops within 5 s; the story lands whole with "Show it all"; nothing moves under reduced motion; a block lands once its top is in view; scrolled through, all shows. *Tested*.
- **F10 Words or figures only once moved**: headings and counted figures are in the page, as the engine gave them, from the start. *Tested*.
- **F11 A tool two taps away**: every tool in the top bar, in the first screen. *Tested*.
- **F12 A one-line foot**: it links every tool, says what happens to the figures, the name large on a ledger rule. *Tested*.
- **F13 Another order**: hero, tools, closing, each tool once in one block with one link (D-UX-117). *Tested*.
- **F14 Anything from another site.** *Tested*.
- **F15 A heavy page**: home 168 KB unzipped (14-10-2026, D-UX-81), cap 170 KB. *Tested*, printed.
- **F16 Another's own**: the reference's words, images, footage, logo, font or code; a custom cursor; a hijacked scroll. The critic's.
- **F17 Shadows**: only paper (`shadow-paper`) casts one. *Tested*.
- **F18**: retired (D-UX-117).
- **F19 Tab against the eye**: the next control in the page's order sits left in the same row, or above in the same column, at 360, 1024 or 1280 (WCAG 2.4.3; D-UX-81). *Tested*.

Colour: ink, ledger red (the margin rule only, never a figure) and marigold (highlighter, ticks, glow), one highlight per screen; the critic's. Principle 6 yields: two ink pills may share a screen, never an accent fill; principle 10 yields for the glow (never behind a figure, still under reduced motion).

## Tokens (`site/src/global.css`)
A token is a role, needing no `dark:` twin. New work uses tokens; raw palette classes (`text-slate-600`) and arbitrary values (`text-[11px]`) stood at nil from UX6, and no check counts them now (CHECKS1).

Tokens and their use: `canvas` the page; `surface` a panel set off from it; `field` inside a field; `ink` / `ink-muted` text / hints and second lines; `line` dividers that only group (never a control's edge); `edge` a field's edge; `accent` / `on-accent` / `accent-hover` the chosen option (on the tool pages) / its text; `link`; `focus` the ring, 2 px, offset 2 px; `good` `warn` `bad` (+ `-tint` grounds) meets, provisional or a caution, misses or wrong; `stage` / `on-stage` the closing panel / its text; `spark-1` to `-3` the fields' dashes only (ink, red, marigold); `desk` `paper` `margin` `marigold` the ink desk, paper, the ledger red, the highlighter.

Ratios: every pair but `line` at least 3.5:1, on surface and the tints too, checked by eye since D-TECH-141. Colour never carries meaning alone: a miss says "Misses" in words.
- **Type**: F1 and F2; 16 px for body and fields (it stops phones zooming); 14 px (`text-sm`) for hints, second lines and table cells; 12 px (`text-xs`) only for labels in a chart. Figures in tables: `tabular-nums`, right-aligned (GOV.UK Table).
- **Space**: Tailwind's 4 px scale; use 1, 2, 3, 4, 6, 8, 10, 12 (4 to 48 px). Related things sit closer than unrelated ones (Gestalt proximity).
- **Radius**: `rounded-control` (6 px) for fields, `rounded-card` (8 px) for panels, `rounded-full` for buttons (F4) and status pills.
- **Motion**: never needed to understand anything; F9; the moves in `docs/archive/DESIGN-MOTION.md`.

## Shared parts (`site/src/fields.tsx` and its neighbours)
- **Field** (`TextField`, `INPUT`): label above, hint between label and field, the field 44 px tall with a 3:1 edge, the read-back or error under it. Never a placeholder as the label or the only hint (NN/g, "Placeholders in form fields are harmful", 2014); a format example ("like 12 L") may sit in the field only where a read-back under it confirms what was understood. An error says what is wrong and how to fix it, beside the field (GOV.UK).
- **Choice** (radio cards): one question, the options as whole clickable cards; the chosen card takes the accent edge.
- **Buttons**: pills (F4); `FILLED`, in ink, the page's main act, one a screen; `BUTTON` for the rest; a text link for moving about.
- **Table**: a table at 640 px and wider, cards below; numbers right-aligned; the total last and bold.
- **Drawer and "Why?"**: closed `<details>`, opened by a tap; never holds a field the default path needs.
- **Download row**: the formats in a row with what each is for; provisional until what it needs is in, and says so.
- **Notice**: a line on the `warn` or `bad` tint, in words first.
- **Focus**: a control that removes or replaces itself ("Make it viable", "How far can sales fall?") moves the focus to what replaces it, a box with `tabIndex={-1}` focused after the render; the design check fails a state whose last step leaves the focus on the page (WCAG 2.4.3; lesson 1).
- **Targets**: a link that stands alone (not in a sentence) and every `<summary>` at least 24 px tall (`min-h-6`; global.css gives it to summaries); a sticky band leaves a `scroll-padding-bottom` of its height, so Tab never stops under it (WCAG 2.5.8, 2.4.11; lesson 1).

## Page templates
Tool pages: `docs/archive/DESIGN-SITE.md`. Home: FinSight's order (F13); each tool's words are `site/src/site.ts`'s `what` and `gives` (D-UX-65).

## States, the critic's checklist
Each tool is reviewed empty, partly filled, provisional (a fact missing), with an error, with a result, missing a default benchmark ratio, an optional input empty, at the download, with focus and hover; at 360 px and on a desktop, 1024 too for a change in `lg:`, light and dark. `npm run design-review -- /dscr/` drives the states listed in `scripts/design-review.mjs` and prints what it measures; screenshots (`--shots <dir>`) only for pages a change touches.

## Measured checks
Since D-TECH-142 (Rahul, 13-12-2026), in `npm run smoke`: axe-core (WCAG 2.2 A and AA) on every page at 390 px light and 1440 px dark, as it opens and with its worked example in, and nothing running past the screen's edge at 320, 390 and 1440 px (`main` clips, so a page never scrolls sideways: what is too wide is cut off, and each element is measured). The look, the words and the count of questions stay Rahul's, by eye (D-TECH-141). The old, wider list (contrast of field edges, targets, Tab reach, repeats) is in git history, `scripts/design-checks.mjs` before CHK5.

## Acceptable and unacceptable
- Acceptable: the DSCR's verdict in a sentence with the average and the lowest year beside it, the years marked against the target. Unacceptable: the verdict only as a colour, or below the table.
- Acceptable: "Short by ₹4,19,502 of cash to pay the loan" on the bar it explains. Unacceptable: a legend under the chart naming the bar's colours.
- Acceptable: one filled "Make it viable", the rest outlined or links. Unacceptable: three filled buttons in a row.
- Unacceptable anywhere: `text-[11px]`, a `#hex` class, `outline-none` without a ring, a raw palette class.

## How the team works
The designer builds the bold version for real, with one recommendation, and shows it beside what it replaces; the critic reviews alone as a user would, ranks findings and checks each fix, and keeps taste apart from faults; the writer puts the words plain; the researcher turns test notes into ranked findings. What is worth remembering goes into `docs/lessons/`. Agents never merge.
