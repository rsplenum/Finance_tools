# COVER1: three covers drawn from what the business makes

Plan (L, high): REVIEW.md "The plan" 4, D-UX-437. The project report's paper gets a cover drawn from what the business makes, in three styles: bold colour motifs; lines and sketches that print as well in black and white; sober and minimal. No figure on the cover: At a glance says them. Motifs drawn in code, a set a trade, tested; the words for what the business makes are matched to a trade, confirmed by a tap.

What is built:

- `site/src/doc/cover-art.ts`: the drawings as pure geometry in points (`coverArt(style, trade)`), four trades (food and grain, boxes and packaging, cloth and garments, metal and engineering), each in three styles, inside one frame a style (`FRAMES`). Inks are tokens (ink, paper, navy, marigold): navy is the firm's accent on paper, the sheet's ink on screen. `tradeOf(words)` matches the borrower's words to a trade by word lists; nothing goes on the paper until a tap.
- The PDF (`site/src/doc/layout.ts` `art`) and the screen (`CoverArt` in `site/src/Paper.tsx`, a canvas) draw the same items, so the page and the paper match; dark mode draws in the sheet's own ink.
- The picker (`site/src/report/Cover.tsx`), in the words step under the business: the trade guessed from "what you make" with a chip row to change it, three live thumbnails of the real cover, the choice read back with "No drawing" to take it off. Buttons only: no new input (rule 17).
- The loan figure left the cover (the tree paper and `pageDoc`): D-UX-437 says no figure on the cover.
- `tests/cover-art.test.ts`: the matcher, every trade × style inside its frame, deterministic, line style in ink only, minimal with its one accent, every trade distinct, the text of the PDF the same with and without a drawing.

Shots: `docs/rows/cover1/` (the picker at 390 dark and 1440 light; page 1 of four real PDFs).

Carried:
- The Word copy's cover has no drawing yet (an image in the docx); the Excel copy needs none.
- More trades: services, trading, salons, clinics, transport, construction; until then those businesses pick the nearest or "No drawing".
- Matching by the AI drafting worker when it is switched on; word lists until then.
- A guard for a very long business name with the provisional mark on the colour cover.

End: (filled at merge)
