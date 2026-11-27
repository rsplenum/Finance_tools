# CMA2: the CMA, said plainly, two ways in

Size L, high effort (design choices and the flow; any change to a figure is money maths: think fully). Branch `cma2` from `main`. Rahul's review: `docs/REVIEW-LEDGER.md`, CMA, C-1 (five points, his words). What he saw: `docs/rows/cma2/first-screen-390.png` (the first screen at 390 px) and `docs/rows/cma2/video-1fps.jpg` (his 18 s video, one frame a second, left to right, top to bottom: types 1,00,00,000; the turnover reading; the statement step; "Or type the figures yourself" opens More options and lands among the limit questions; Clear all, Cleared, Undo; "3 questions left").

## What the page is today

NEW3 (`docs/rows/NEW3.md`, `site/src/cma/Cma.tsx`, `Front.tsx`, `Read.tsx`, `front-words.ts`, `words.ts`): one question (sales next year, "Without GST"), a first limit by the turnover method, then "Give us the audited statement" with "Read a statement (PDF)" and "Or type the figures yourself", then one closed "More options: every figure by year, Forms I to VI, the files", and the limit today and the limit asked below it.

## The deliverable

The CMA page rebuilt so a borrower or their accountant gets it at a glance, on the live preview at 390 and 1440 px, light and dark:

1. **Two ways in, as the DSCR and the estimate (D-UX-360, NEW4's door).** Simple: the few questions one a screen, then the reading. Professional: every year, every figure and Forms I to VI on one page. Both on the same answers; Undo and Start over by the switch. The question ceiling (rule 17) for each path is Rahul's to set: propose the list in brief-first, recommendation first.
2. **Three ways to give the years, said as equals, not one hidden under More options:** read the CA's statement (PDF), type last year's figures, or no audited books yet (a new firm: the projection only). Each says in a line what it needs and what the borrower gets.
3. **Sales in the borrower's own terms (point 1).** Nobody knows "sales without GST" off-hand. Recommended: say where the figure lives ("as in your profit and loss account; it leaves GST out") and, from the statement, show last year's sales beside the box as the anchor. If the borrower can only give a figure with GST, ask the rate, never assume it (rule 14); the engine takes it out (rule 12). Bring this choice to Rahul in brief-first.
4. **The statement step's flow (point 3, `smooth-flow`).** "Type the figures yourself" opens the figures to type, at the top of what it opened, focus on the first box; never the limit questions. Clear all sits with Start over, not between the steps. The "N questions left" count names which and takes you there.
5. **The button's label centred (point 4), fixed as a class:** find the pill's style (`Read.tsx` and the shared button classes in `global.css`); every pill and button on every tool, both modes, at 390 and 1440 px.
6. **More options, made a real card (point 4):** what is inside, said with a picture of the forms (the years and Forms I to VI as tiles), not a sentence of nouns.
7. **`show-dont-tell` over the whole module (point 5):** the turnover reading, the statement's figures with page and line, the pencil years, the limit, the flags, the papers. Each block: the answer first, one picture, the words beside it.

## Traps

- Rule 12 and 15: no figure moves. `tests/cma-ahead.test.ts`, `tests/cma*.test.ts` and the site check must pass unchanged; any new figure (the GST take-out) gets its own worked case and a second computation.
- Rule 17: the site check counts the fields; only Rahul raises the count. NEW3's Simple path was one question; propose, do not assume.
- `docs/TWINS.md`: the CMA's front, its fixes (`Levels.tsx`, a copy) and the year by year. The two ways in should use the DSCR's and the estimate's shared parts (`worked/Ask.tsx`, the door), not a third copy.
- The film FILM4 films this page: say in the handoff that it films the rebuilt page.
- D-8: one review covers phone and desktop; walk both, extreme case first (a statement that does not balance, a firm with no audited years, ₹500 crore sales).

## Done when

Every C-1 point's line in the ledger says how it was answered; the walk at 390 and 1440 px, light and dark, sent to Rahul as screenshots on the draft PR; Rahul says it is better.

## What was built (branch `cma2-plain`)

- **Two ways in** (`site/src/cma/Front.tsx`, the estimate's pattern from NEW4): an opening with the question, a line, the cards Simple and Professional and a picture of what a CMA is (five years as tiles, audited solid, estimate dashed, projection light, then Forms I to VI). Past it, the tabs Simple and Professional, with Undo and Start over beside them. A whole kept draft reopens on the reading; a part-filled one reopens on Professional.
- **Simple, one question a screen** (`worked/Ask.tsx`, shared with the DSCR and the estimate): (1) where your figures are, as three equal cards: read the audited statement, type last year's figures, or no audited books yet; (2) the books, read or typed (25 boxes on one card, profit and loss then both sides, with the engine's gross and net profit and the totals as they come, and ✓ Balances or ✗ Does not balance by ₹X); (3) the sales you expect next year; (4) the limit today, asked only with books. A year whose sides differ stops at Next and says why. A year left part-empty counts the empty boxes ("type 0 where the books show none").
- **Sales and GST (point 1):** the box says "Without GST, as your profit and loss account shows sales". Beside it, last audited year's sales from the books as the anchor, and a picture of one invoice (₹1,18,000 at 18% = ₹1,00,000 sale + ₹18,000 GST; a lender counts the sale). "My figure includes GST" turns the box into two: sales with GST and the rate. The engine takes the GST out (`engine/gst.ts`, worked both ways in `tests/gst.test.ts`). With several rates, the help points to the taxable value in the GSTR-3B.
- **The reading** (the report view): the limit as one sentence, the bars (the limit by turnover against bank borrowing planned and the limit today), the facts as one sentence of tappable figures (each opens its own question and comes back), the chips of what is still needed, the flags, a card leading to Professional with the same picture, and "What we assumed" closed.
- **Professional:** the statement reader and every year and Form I to VI, as before (the calculator, now without its own Clear all: Start over is in the bar).
- **Pills centred as a class (point 4):** `BUTTON` and `FILLED` in `site/src/fields.tsx` now centre their label (`inline-flex items-center justify-center text-center`), so every pill on every tool does. The statement's file button dropped its `inline-block`.
- **Site check:** the CMA's tests now reach the forms through Professional (`toPro`), and NEW3's test walks Simple, the GST way included; no figure changed. Design checks gained the states `books` and `first`.

## For Rahul

1. **Simple's questions (rule 17, yours).** Built and recommended: the way (a choice, not a box), the books (read, or 25 boxes on their own screen), the sales next year, and the limit today (only with books). No screen asks more than 2, the ceiling stays at 2. The typed year's 25 boxes sit in `id="read"`, exempt like the statement reader (NEW3 exempted the books the same way). If you would rather count them, say so: the alternative is to keep typing the books in Professional only.
2. **Sales that include GST (yours).** Built: the borrower types the figure with GST and the rate they charge; the engine takes the GST out, and the rate is never assumed. With several rates, they type the taxable value from the GSTR-3B. Recommended as is.
3. **A very large business (money, flag only).** At ₹560 crore of sales the turnover method can say "no bank limit" (the business's own working capital covers 25% of sales). The engine flags the ₹5 crore line only when the limit is above it. A lender would assess a business this size by the working-capital gap. Recommended next row: say so on the reading whenever the need (25% of sales) is above ₹5 crore, not only the limit.
4. **FILM4** films the CMA page: it must film this rebuilt page.

## Walked

390 and 1440 px, light and dark: the opening, the way, the books (balanced and not), the sales with GST, the limit today, the reading, Professional; extreme cases first: a year that does not balance, ₹500 crore of sales, no audited books.
