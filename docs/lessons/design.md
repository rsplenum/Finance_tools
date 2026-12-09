# Design lessons: layout, look and flow

Read this when the work is a page's design. Start from the result wanted, not from these lines: they say what earlier pages taught us, and each one bends when a better page needs it. Say in a line which one you set aside. `rahul.md` comes first; `docs/DESIGN.md` has the tokens and shared parts as built.

## What a money tool's page owes its reader

Six first principles, from the review of Rahul's videos of the four tools (D-UX-105, 18-10-2026):

1. The answer sits where the eye rests.
2. Cause and effect are in view together: the control and the figure it moves.
3. Every figure carries its unit and its status (provisional, meets, misses).
4. Precision matches certainty: an estimate says "about".
5. A statement is a table that adds up.
6. Space goes to the data, not to the frame around it.

## Flow

- **A walk with its answers in view.** A conversational step at a time, more only when asked, and a summary rail where each answer is read, changed, added to or deleted (UX-35, 08-12-2026; skill `walk-and-space`). FLOW2 built the rail for the DSCR only; the other tools waited on a row, and Rahul asked again for the whole site. RAIL1 (09-12-2026) made it one part, `worked/CaseRail.tsx`, on all six tools: the rail of heads with each answer read back under its head as typed, the answer itself the button (no "Change" on every row), and below 1024 px one slim pinned bar that opens the whole case in the one sheet. Three things it taught: a rail that spans the grid's rows stretches the head row on a short step unless the last row takes the slack (`grid-template-rows: auto 1fr`); a one-page form needs no row of dots on a phone, the bar alone (`strip={false}`); and a figure typed in a card that commits on Done is not an answer yet, so the rail reads it back only once it is. A case too long for the window folds to the head in hand rather than scroll in a small box; and anything pinned (the DSCR answer pin) is a tab inside the page from 1024 px, never a band across the window. The demos for the six other tools (`docs/design-reference/step-demos/`, 09-12-2026) found one shape that serves them all: a step is one topic of one to three boxes, so a long ledger (the CMA's 25 heads) is cut into eight steps by the accounts' own sections, never one grid; the rail reads a single answer on the step's own line, a list as one block, and a ledger of several years as a small table with the years and the ₹ said once; its title stays put as the case scrolls; the total of steps is said only once the deciding answer is in.
- **Decisive facts first.** A short set of questions gives an answer early, marked provisional until complete. (Carried from an earlier project.)
- **The engine solves; the user picks.** Offer whole plans that work, each with its cost, none marked best. A user is never asked to combine levers to find a pass. (D-UX-229, D-UX-251, D-UX-346)
- **Every red line has a way forward** in reach of it: a button, never only a verdict. (D-UX-347)
- **One job a screen, said once.** A long scroll packed with every figure reads as "a mind bender". (D-UX-347)
- **A "No" hides its follow-up questions; a choice that changes the answer brings its own.**
- **Offer the better option when the default falls short** ("this gives less than asked; that gives more: use it?").
- **With every ratio passing, cash can still run out.** Say it apart from the ratios. (D-UX-247)
- **A question the answer needs is never dropped to look simple.** It goes behind a stated assumption the user can change. (D-UX-225; CLAUDE.md on questions)
- **The answer stays in view of the control that changes it.** A figure that changes out of sight is the one fault the load measure found for real: on a phone, a slider moved figures the reader could not see. (LOAD-MEASURE, 13-10-2026)
- **Few words stand before the first question.** A reader came to do something.
- **A sudden change needs a cause the reader saw.** Rahul found "the big shadow that appears suddenly"; no review or check had. Watch the page move, do not only measure it at rest. (D-UX-106)

## Figures and charts

- An amount is shown by position or length on one scale, and always also as a figure in words. Hue says only a kind (meets, misses, which room), never how much. Pies, areas and 3D read worse than bars. (Cleveland and McGill 1984, by way of `docs/archive/DESIGN-MATHS.md`; cited from the literature, not reread)
- Say only what changed: a changed figure shows was and now; a live region reads out the answer, not the page.
- A reference line must not cross the figures read against it: "1.06" read as "1.86". Figures side by side at 360 px run together ("1.331.311.29"). (AG1, AG2, 13-10-2026)
- Lakh and crore where a reader skims; full rupees where a lender reads. (D-UX-152)
- A number arrives whole. It never counts up through figures the engine never made. (D-UX-295)

## Typing into a form

- Keep what is being typed in a local draft until the field is left. A re-render from another field wiped a typed 0.
- A half-typed value never makes the whole state invalid: an invalid state rebuilt the screen and made it jump.
- A figure not understood is never taken as zero.
- **A field's keypad types what its hint asks.** The decimal pad has no minus, L, Cr or comma: a loss year could not be typed on an iPhone though the hint said "with a minus" (RC1). A box that may hold a loss opens the full keyboard.
- **The user's own details take the browser's fill** (WCAG 1.3.5): `autofill(fact)` in `fields.tsx` gives the name, business name and address their tokens in every tool (RC1).

## The look

- **Each block keeps its measure on a wide screen; space is chosen, never left over.** A full-window bar, button or banner reads as retrofitted (Rahul, UX-35.4); side-by-side blocks share edges or a stated ratio (UX-35.5). Look at 1440 before calling a page done, not only at 390.
- Our own language, built by eye from a clear idea. The one design Rahul praised ("it's coming along nicely", home at AG3c) came from Rahul's direct notes and a look judged by eye, not from counts. (D-UX-83)
- A reference gives principles, structure and a level to reach; never its look to copy. (D-UX-68, D-UX-70, D-UX-357)
- A showcase gives a glimpse, like a trailer. Write its size (lines, seconds) before building it. (D-UX-76)
- Motion is there when it shows something: a cause, a change, a feeling that fits. Judge it by smoothness on a cheap phone, not by kilobytes. (D-UX-122, D-UX-166)
- An effect stays if the viewer would miss it, not merely notice it. (D-UX-330)
- **One answer type on every tool, sized to its column** (UX-19.4, 06-12-2026): the DSCR's headline (the question muted, the one word large in Anek, the sentence) is `Headline` in `worked/answer/Headline.tsx` over the DSCR's own CSS; a new verdict takes it, never its own `text-title`. Sizes go by the column (`cqi`), not the window: a side panel and a phone then hold it whole and a wide desktop column is filled, not hugged on the left (Rahul: "you design for phone only"). A figure as the word passes `chars` so ₹1,40,52,000 never runs out of its column; a miss's long sentence drops to the question's size. A heading is never smaller than the line under it (a bare figure under its label is the answer shown large, and passes): `audit` in the site check fails it.
- In dark mode a result is a dark sheet, never a white block: Rahul read white paper in dark mode as a fault. (D-UX-91)
- A reference's effect is read for what it says and where it is worn before it is taken ("head jewellery on the hand", Rahul, 23-11-2026). antigravity.google is the go-to reference (D-UX-388), but each effect is mapped to its meaning and its place in `docs/design-reference/antigravity.md` and adapted to a reader who is anxious about money, often on a phone: spectacle on first screens and endings, quiet on working steps, every motion meaning one thing, resting by 5 s, still under reduced motion. Where the reference is weak (reduced motion, blank typed text, endless loops), we do better on purpose.
- The look as built on one day (pill shapes, one shadow, section padding, a byte cap) is a record, not a law. Several of those "rules" had to be bent by decision before a look Rahul chose could ship. (D-UX-119, D-UX-120, D-UX-128)

## Accessibility (these are checked, because a user is stopped when they fail)

- Mobile from the start: no sideways scroll at 320 px, 16 px in fields (a smaller field makes a phone zoom), tables become cards.
- Targets 24 px at least, 44 px for fields and main buttons on a phone. Focus is always seen, at 3:1, and not under a sticky band. Tab follows the eye.
- **One desk at 1440** (POL5, 08-12-2026): from 1024 px every tool sits on twelve columns with 4rem gaps, its left edge on the logo's, the questions in seven and the answer taking shape in five (`Desk` in `worked/Desk.tsx`; the report's `.builder` and the projections on the same split); a verdict page and its tables on one measure, `MEASURE` (56rem). A cap on one tool's width (the old 80rem) moves its edge off the logo's. The schedule keeps its narrow form and wide chart: the chart is its answer.
- A sticky panel holds at most one screen: `useFitsScreen` in `fields.tsx` pins it only while it fits, else it flows and the answer bar carries its line; the design check flags any sticky panel that scrolls inside (UX-32 B1). A band that grows (the report's bar with a missed verdict) sets the page's scroll padding from its measured height, never a fixed guess (B3).
- Nothing moves under reduced motion, and the page reads whole without it. Nothing flashes more than three times a second.
- A control's spoken name begins with its visible text (WCAG 2.5.3): "Basic 8.40 L" was named "Basic: Rs. 8,40,271".
- A link that covers a whole card shows focus on the whole card.
- A control hidden by its own timer needs the care of one the user removes. A mark hidden from screen readers must be decoration only.
- **Anything pinned under the top bar carries `data-under-bar`** (`global.css`): it stops below the bar while the bar shows and follows it up when it hides. A `top-0` or `top-4` hid the estimate's Edit answers, the DSCR's Professional answer and the projections' answer under the returning bar (RC1).
- **A button that takes itself away hands the focus on, at commit** (`useLayoutEffect`): Use this and Undo to the answer they changed, See the answer to the answer's heading, the eligibility's last answer to its result. A frame later, the browser has already dropped it to the page (RC1).
- A label and its figure in one row wrap (`flex-wrap`, `min-w-0` on the label, `whitespace-nowrap` on the figure), or the figure is cut at 360 (`YearChart`, RC1).
- Dark mode without a flash on load. A token reset in one theme is looked at in the other: on paper in dark mode the filled button read 1.1:1.

## Reviewing a design

- Look at the page as a user would: at 360 px and on a desktop, light and dark, filled with a case that fails and a case with an optional answer left empty.
- Scroll it slowly, fast, and again after the motion ends. Walk across states and across tools: reload, back, the same figure in two tools.
- A fix on a shared part is looked at on every page that uses it.
- Every page has its states in the design review (`STATES` in `scripts/design-checks.mjs`); a page without them was never walked (RC1: the eligibility, projections and schedule had none). Critics run side by side write to their own files.
- Ask what each section says that no other does.
- Show Rahul the new beside the old, as something they can open.
- For a paper's look, draw the target first as a web page and print it with Chromium (REPORT-GRADE, 14-11-2026: 15 pages with charts in about 25 steps, `docs/design-reference/report-specimen/`). It shows what our writers cannot yet do before a row is spent finding out, and gives the build row a picture to match. Look at a contact sheet of every page once; a count of words does not see a page that runs over.
- A shared part does not make a shared flow: where and when a part shows is decided by the page that places it, and that choice was copied four times (FLOW2, 04-12-2026, Rahul: "something is broken somewhere"). A change to how a tool moves goes into `site/src/worked/Flow.tsx` and `docs/DESIGN.md`, "The flow's rules", then `npm run journeys` walks every tool. A note from Rahul on how a tool moves becomes a rule in `scripts/journeys.mjs`, so a machine meets it next time.
- A picture for Rahul is the window as the reader sees it, never the whole page stitched: a stitched capture draws the pinned top bar in the middle of the page (FLOW2: Rahul took it for the page being broken, and it hid that the page had landed 156 px down).
- Never measure a page in screens of scroll: a page gets short by hiding, and Rahul reads that as things left out (ANSWER1, 04-12-2026: 21 things behind taps, "where is the creativity in that"; the estimate, 27-11-2026: "hid it under the rug"). Count what is left out, what is said twice and how many kinds of shape the eye must learn; report the length, never chase it. A heading that states a finding may only restate what the engine says.
- **Research and a benchmark before a design** (UX-12, 04-12-2026): ANSWER1 opened no outside source and measured itself against today’s page, so it re-dressed what was there. Before any look or page: open the best outside work, write down what ours must stand beside, and start from the reader’s questions. A note that things were left out is not a brief to keep everything.
- **A block dropped takes its figures with it** (ANSWER2a, 04-12-2026): the on-page schedule went, and with it the EMI and the loan's interest; the notes on the sheet were tidied, and each lost its reason (Rahul's NEW4). The site check found both, an hour later. Before a block goes, list what a reader could find only there and give each a place, or say it is dropped.
- **In a headline the figure is the loudest thing, never the words around it; a heading's size follows its weight on the page** (UX-32 lessons 1 and 2, POL2, 08-12-2026): the answer's figure, then the page title, then sections, then sub, on every tool. Mark the figure inside its sentence (`Fig`), so a screen reader and a test read the sentence word for word; measure with every visible text's size sorted, at 390 and 1440, in every state, never by eye on one page.
- **Say it once on a list of places: name the set, not its members** (REP4, 08-12-2026): the bill said "Living and dining, Main bedroom, Bedroom 2, Kitchen, Passage and foyer" on line after line; said as "Every room but the bathrooms and balcony" once over the lines it covers, and the units once in each table's head, the bill and Annex 1 passed the count on all six examples. The detailed estimate by room had the same item many times; by item, once, with the rooms left to the bill. A size inside an item's name (12 mm, 25 litres) is data, like a date, not a word said again (`size` in `scripts/read-doc.mjs`).
