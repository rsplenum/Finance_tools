---
name: walk-and-space
description: The bar every screen of this site is held to (Rahul, 08-12-2026, ledger UX-35) - a conversational walk of a few questions a step, more shown only when asked, a summary rail always in view where every answer can be checked, changed, added to or deleted, and space, symmetry and proportion that look designed for the screen, never stretched to fill it. Use it whenever building, changing or reviewing any page, step, form, list, rail, card, bar, button or layout on any tool (DSCR, project report, estimate, CMA, eligibility, schedule, projections) or the home, at 390 and 1440 px, and before handing a page to Rahul. Rahul reviews against it by eye for now; there is no check yet.
---

# Walk and space

## Rahul's repeats: walk these first, every time (EL-28, 08-12-2026)

Rahul: *"My complaints are same everytime. Because you keep making the SAME MISTAKES."* Each item below came back after a rebuild left out an earlier fix. Before handing over any screen, walk each item on that screen. For the eligibility, `npm run rahul-walk` walks them, and `tests/rahul-repeats.test.ts` holds the parts a machine can check.

1. **A wrong figure says its fix where it is typed.** A figure out of range ("300 years") names the likely slip and what to type ("If you meant 300 months, type 25"), before the box is left. Never let it fail later as "the figures did not agree".
2. **A blank box is named before the step is left.** Continue, Done or any way out first lists the empty boxes, one tap to each; a second tap carries on.
3. **A date takes its dashes by itself.** Every date box goes through `dateMask` (`site/src/fields.tsx`).
4. **An action is a button, never an underlined link.** Back, Clear all, Undo, Remove, Cancel and Change use the shared soft pill (`LINK_BUTTON`, `QUIET`). Underline only a link to another page, or one inside a sentence.
5. **An unasked fact is never mentioned.** No running loan given means no word about running loans, no tier for one and no assumption about one. Read the engine's result, not the generic sentence.
6. **Say it once.** The figure, a step count or a set of bars shows once on a screen. Under the headline: one line, not the figure again.
7. **In proportion, not filling the room.** The answer's figure is at most 56 px and a page title at most 36 px. Panels side by side start on one line. A scroll box keeps a gutter for its scrollbar. A rail at the end says "Your case", not "so far", and is not squeezed into a small scroll box.
8. **A chart is lines and light washes, never a solid dark block.**
9. **A stated default is said where it is asked.** When a box left blank stands for a rule ("nil", "4% of value", "the usual take-home"), the words go right under the box, and in the assumptions with their reason.

Why they repeat: a fix made in one component, then the component rebuilt. So **make the fix in the shared part, and add a check where a machine can tell right from wrong** (this sets aside "never a check for taste" for these nine. Rahul can overrule).

Rahul, 08-12-2026 (ledger UX-35), for the whole site and every module:

> "break the experience into a conversational, multi-step wizard with progressive disclosure and a persistent summary rail. In financial services, high-friction forms fail because users feel overwhelmed by a wall of inputs and lose trust if they cannot track their progress or verify their entries or go back and make changes in data entered, add new data or delete entered data"

> "Make deliberate and thoughtful use of whitespace it should look well thoughtout not accidental and certainly not do stretching UI elements just to fill the screen, full screen width horizontal bars convey that this is not organic it's is a patch work and it is not designed for this screen size instead it is retrofitted … Pay special attention to symmetry and proportionality of UI elements and Keep UI/UX looking organic not forced."

It binds every screen (`docs/DESIGN.md`, "Room on purpose" and "The wizard test"; the same ask was saved there by ELIG18 as D-UX-429 and D-UX-430). It works with `smooth-flow` (how a user moves) and `show-dont-tell` (how a block reads); where they say the same, this is the one copy of the walk's and the space's rules. **Rahul is its reviewer for now: write no check for it until he asks** (row WIZ1 in `docs/TODO.md` holds that).

## 1. The walk: a conversation, not a wall

- **A step asks one thing, in plain words, as a person would** ("What does the business earn in a year?"), with the one to three boxes that answer it. Never a wall of inputs: a step that needs more than about four boxes is two steps, or its extras sit closed under it.
- **Progressive disclosure.** The default path asks only the page's listed inputs (CLAUDE.md 17). Everything else is a stated assumption shown in one line, or closed beside the question it belongs to, saying what it adds. Nothing opens by itself.
- **Back is always there and keeps every answer.** Next and Back sit in the same place on every step; Back never loses a figure, Next never skips a step unasked.
- **The order follows the borrower's own story** (who, what, the money in, the money owed, the loan), and an early answer takes away every step it rules out (`smooth-flow` 6).

## 2. The summary rail: progress and trust

- **Always in view.** From 1024 px, on the right of the step (Rahul, 09-12-2026, D-UX-433; FLOW2's left rail on the DSCR moves right in FLOW3); on a phone, a slim bar under the top bar with the step and the count left, which opens the whole summary as a sheet. Never hidden behind a menu.
- **It says where you are**: every step by name, the one in hand marked, done ones ticked, each with what it still needs; one count of what is left.
- **It shows what was entered**: each answer as typed, in the borrower's words, so it can be checked at a glance without going back.
- **Every entry can be changed, added to or deleted from it**: a tap on an answer changes it in place (`smooth-flow` 7, the one sheet); a list (loans, incomes, years, rooms, partners) has one Add and a delete on each item, and a delete can be undone. One cue for the list, never a button on every row (`docs/DESIGN.md`, "Say it once").
- **A change re-works the answer at once,** and the rail and the answer say what moved.

## 3. Space by design

- **Every block has its measure, and keeps it on a wide screen.** Words about 60 to 72 characters a line; a question column about 36 to 40 rem; a table as wide as its columns need; a figure or chart as wide as it reads well. A wider screen gets more room around the content, or a second column that earns it (the rail, the answer beside the questions), never the same blocks pulled wider.
- **No bar across the whole window.** A progress bar, a divider, a button, a banner, a tab strip or a field stops at its column's edge. Full-window bars read as a page made for another screen and patched to this one. On a phone the column is the screen less its 16 px gutters, and a main button may fill that column; from a tablet up, nothing spans the window except the top bar's own background.
- **Space is chosen, from one scale** (the tokens' 4 and 8 px steps): more space between groups than inside them, so the eye sees what belongs together; the same gap for the same relation everywhere. Empty space is allowed only where it frames something; a gap that is left over is a layout fault (`show-dont-tell`, empty space).
- **Symmetry and proportion.** Blocks side by side share a top and a bottom edge, or stand in a stated ratio (the desk's 7 to 5, POL5); cards in a row are one size; margins equal on both sides of what they hold; a button as wide as its words plus its padding, the pair of Back and Next one height. Align to a few shared edges (the logo's, the column's), never many near-misses.
- **Organic, not forced.** Ask of each screen at 1440 and at 390: "was this drawn for this width, or stretched to fill it?" and "what is this space for?" If either has no answer, redraw the block, do not pad it.
- **Craft from one system** (EL-29, D-UX-431; `docs/DESIGN.md` "Craft"): one frame deep (a panel's blocks parted by a hairline and 32 px, never a box in a box); panels white with a hairline; cards 12 px corners, 16 by 12 inside; space from 4, 8, 12, 16, 24, 32, 40, 64; block titles 20 on 28. Our fonts and colours stay.
- **One layout, reflowed** (EL-29: "we can't have two"): the same blocks in the same order at every width, one column on a phone, side by side where the desktop has room. No block that lives at one width only.

## 4. Before handover

- Walk the tool you touched end to end at 390 px dark and 1440 px light (and 1024, where the rail arrives): empty, half-filled, complete and the extreme case. On each step ask the five questions: Can I see where I am? Can I check what I typed? Can I go back and change it? Can I add or delete an item? Does each block keep its own width?
- Then the same on every other tool the part reaches (`docs/TWINS.md`): a fix on one module is a class (CLAUDE.md 23).
- Show Rahul a before and after at both widths; he reviews it by eye. Done is his word.
