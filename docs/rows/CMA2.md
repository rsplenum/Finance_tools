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
