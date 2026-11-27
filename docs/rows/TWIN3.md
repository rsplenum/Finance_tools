# TWIN3: the year by year, one part

The row: `docs/HANDOFF.md` (M, high), ranked 1st in `docs/TWINS.md`. Built 27-11-2026 in the review lane, after NEW3.

**Deliverable.** The year cards the DSCR's statement drew on its own (`YearCard` and `YearWheel` in `dscr/Calculator.tsx`) are now one part, `site/src/worked/YearByYear.tsx`. The DSCR, the project report (its DSCR table) and the CMA (a new DSCR year by year) show each year's cash against what falls due the same way: a wheel of year tiles, each with its DSCR; the year's card with the sum drawn as a bridge and the lines as a receipt; and the years side by side on a wide screen.

## What changed
- **The part.** `YearByYear({ pre, title, sub, items, start, space, children })` holds the wheel, the swipe, the card and their words (`Y`), moved whole from the DSCR. `pre` prefixes every test id, so the DSCR keeps `year-by-year`, `card-<fy>` and `year-wheel`, the report has `rep-dscr-…` and the CMA `cma-dscr-…`. Bars grow from the year before only within the same `group` (past and projected years are different sheets).
- **`SideBySide`**, the fold with the years in a grid, is part of the part too. Its arrow used `group-open`, so on the DSCR it showed open whenever the working fold around it was open (seen at 1440 px). It now has a named group (`group/side`) in one place for all three tools.
- **The DSCR** (`StatementTable`) builds its items from the past and projected statements and renders the part. Its words for the card moved to `Y`; `dscr/words.ts` keeps only its own.
- **The project report**'s DSCR table is now the strip (opening on all the years together), with the table kept under "Every year side by side" (`rep-dscr`, so the site check still reads 2.51). Its rows `Cash available (A)` and `Debt service (B)` carry an `id`, so the card reads them.
- **The CMA** had a DSCR level but no year by year. It now shows one, from the years that have a DSCR, opening on the projection. The engine gives each year its `principal` (the year before's term-loan instalments due within 12 months; `engine/cma.ts`, `engine/cma-check.ts`), so the debt service shows its two parts. No new figure is worked out on the page (rule 12).

## Checked
- **Figures, by hand from the example rows** (rule 15, `tests/cma.test.ts`, in lakh):

  | Year | Cash available (A) | Debt service (B) | DSCR |
  |---|---|---|---|
  | Case K, 2024-25 | 26.2 + 6 + 3 = 35.2 | 3 + 6 = 9 | 3.91 |
  | Case K, 2025-26 | 30.4 + 7 + 2.5 = 39.9 | 2.5 + 6 = 8.5 | 4.69 |
  | Case K, 2026-27 | 35.2 + 8 + 2 = 45.2 | 2 + 6 = 8 | 5.65 |
  | Case K, 2027-28 | 42 + 9 + 3 = 54 | 3 + 6 = 9 | 6.00 |
  | Case M, 2027-28 | 0.75 + 5 + 2.5 = 8.25 | 4 + 2.5 = 6.5 | 1.27 |
  | Report case R, all years | 89,99,636 + 16,04,001 + 1,00,000 + 6,35,417 = 1,13,39,054 | 25,00,000 + 6,35,417 = 31,35,417 | 3.62 |

  The average of case K (99.2 ÷ 17 = 5.84) still matches the existing level check.
- **Tests:** case K's year by year in the engine (`tests/cma.test.ts`) and on the page (`tests/cma-document.test.ts`), where each total adds up and service − interest = principal. The site check covers the CMA's tiles and a picked year, and the report's strip opening on all the years with 2.51 on its first tile. 1198 tests pass; tsc is clean.
- **Rules.** 12: the page shows only engine figures. 13: no new rate. 14: the CMA's strip shows only once a year has a DSCR (with sales alone it stays hidden). 17: no field is added. 19 to 21: no data, no marketing, and no "architect".
- **Looked at** 390 and 1440 px, light: the DSCR (a result, six years and the total), the report (case R, five years and the total), the CMA (case K; case M, which misses; sales only; one sale). No page scrolls sideways and there were no script errors.

## Found and fixed
- The side-by-side arrow showed open inside an open fold (above).
- The CMA strip's lead ran to six lines on a phone and repeated the principal line. It is now one line: "The first year given is left out: no balance sheet before it shows what fell due in it."
- **The focus ring on the year shown** read 1.00:1 on the CMA (the design check): the tile's colour fade (`transition-colors`) took in the outline too, so the ring faded in from the tile's white words, on a white sheet. The fade now covers the fill and the words only, and the ring shows at once on all three tools.
- **The strip opened off its year on the CMA**: it sits in a fold that is closed when the page draws it, so its first centring had no width and the pointer stood on 2024-25 while the card showed 2027-28. It centres again whenever its width changes (a fold opened, a window resized).
- **Tab moved the year**: every tile was a stop, so tabbing through scrolled the strip and the scroll picked the tile in the middle, not the one with the focus. The strip is now one stop, on the year shown; the arrow keys move the year and the focus together (as the hint says).

## Left
- **The papers** (the DSCR, report and CMA PDF, Word and Excel copies) keep a year a column as a table: that is the paper's form, so they are on the twins row as copies by design.
- **The shared chart** (`YearChart`) still draws beside the DSCR's cards only. The report and the CMA could take it with no new figures; I left it out because neither page has asked for a second picture of the same years.

## Traps
- The twins map flags a file that stops matching its row. A part moved into a new file needs its name as a signature (`\bYearByYear\b`) and its new file on every row it now matches (swipe, headings, motion).
- Tailwind's `group-open:` matches *any* open ancestor with `group`: inside a fold, name the group.
- The report's statements render only with the paper open (`?paper=open`, PAY1), so a walk without it finds no `rep-dscr`.
- `scripts/twins.mjs` must not be fed a reformatted `docs/twins.json`: edit it as text, since `json.dump` rewrites every line.
- The CMA's case M walk read "misses 3 of 8" once, on a build that passes it every other time (typed by hand too: 5 of 8, every field as typed). Run `--failed` again before chasing a miss on that walk.
- `npm run build` after a `git stash pop`: a check run on a build made while the change was stashed tests the old page.
