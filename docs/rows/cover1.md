# COVER1: three covers drawn from what the business makes

Plan (L, high): REVIEW.md "The plan" 4, D-UX-437. The project report's paper gets a cover drawn from what the business makes, in three styles: bold colour motifs; lines and sketches that print as well in black and white; sober and minimal. No figure on the cover: At a glance says them. Motifs drawn in code, a set a trade, tested; the words for what the business makes are matched to a trade, confirmed by a tap.

What is built:

- `site/src/doc/cover-art.ts`: the drawings as pure geometry in points (`coverArt(style, trade)`), four trades (food and grain, boxes and packaging, cloth and garments, metal and engineering), each in three styles, inside one frame a style (`FRAMES`). Inks are tokens (ink, paper, navy, marigold): navy is the firm's accent on paper, the sheet's ink on screen. `tradeOf(words)` matches the borrower's words to a trade by word lists; nothing goes on the paper until a tap.
- The PDF (`site/src/doc/layout.ts` `art`) and the screen (`CoverArt` in `site/src/Paper.tsx`, a canvas) draw the same items, so the page and the paper match; dark mode draws in the sheet's own ink.
- The picker (`site/src/report/Cover.tsx`), in the words step under the business: the trade guessed from "what you make" with a chip row to change it, three live thumbnails of the real cover, the choice read back with "No drawing" to take it off. Buttons only: no new input (rule 17).
- The loan figure left the cover (the tree paper and `pageDoc`): D-UX-437 says no figure on the cover.
- `tests/cover-art.test.ts`: the matcher, every trade × style inside its frame, deterministic, line style in ink only, minimal with its one accent, every trade distinct, the text of the PDF the same with and without a drawing.

Shots: `docs/rows/cover1/` (the picker at 390 dark and 1440 light; page 1 of four real PDFs).

Review (one fresh reviewer, the diff and the preview): no rule broken, no figure on the cover, the PDF's text the same with and without a drawing. One MUST, fixed: a very long name with a lender, a preparer and the provisional box ran into the facts under the drawing; the cover now measures its words, steps the title from 30 pt to 26 and 22, and rises only past that (`cover` in `site/src/doc/layout.ts`, tested on all three styles, failing before the fix). Also fixed, as the borrower sees it at once: short stems matched inside longer words ("Roasted nuts" read as metal, "Paper mill" as food); they now match whole words, with the misfires as tests.

Carried:
- The Word copy's cover has no drawing yet (an image in the docx); the Excel copy needs none.
- More trades: services, trading, salons, clinics, transport, construction; until then those businesses pick the nearest or "No drawing".
- Matching by the AI drafting worker when it is switched on; word lists until then.
- "No drawing" unmounts itself, so keyboard focus falls to the page (WCAG 2.4.3); move it to the style group.
- The plain mark's navy is the firm's colour in the PDF but the sheet's ink on screen.
- At 390 px the plain thumbnail's mark is tiny and the hints wrap to four lines; the PDF's "Provisional" stamp sits on the colour drawing.
- "Until then the cover is plain" reads oddly beside the style named Plain; the live region holds the "No drawing" button.
- A chosen cover keeps its trade when the business's words change to another trade; an unknown style or trade in a saved draft would throw (the draft check reads shape, not values).

End: merged #480, the report's cover drawn from what the business makes, four trades in three styles, picked by a tap, no figure on it. Carried: the points above. For Rahul: pick a cover on the project report (words step) and download the paper; done is your word.
