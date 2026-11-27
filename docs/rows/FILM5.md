# FILM5: the eligibility film

## State (27-11-2026): waiting on ELIG1

**Not started.** The lane said to start FILM5 only once ELIG1 (PR #258, the `/eligibility/` page) has merged. On 27-11-2026 at 05:00 IST, #258 was still an open draft. A film of a page that is not on main would film figures main does not show, and it would need re-shooting each time the page changed in review.

**The plan, once #258 merges.** Make it FILM1c's way, the same as FILM6 (`docs/rows/FILM6.md`):
- **The rig.** Use `scripts/film-rig.mjs` (FILM6), not a copy of `scripts/film1-clip.mjs`. Add `scripts/film5-clip.mjs` on `/eligibility/`.
- **The case.** Use case E1, the page's own sample: its inputs and the figures its paper shows.
  - Its figures go on the map (`docs/twins.json`, the case's `figures`), with a WORK entry each in `tests/map.test.ts`, held to `engine/eligibility.ts`.
  - The band reads them with `say` from `scripts/figures.mjs`, and `must` stops the run unless the page shows each one.
- **The walk.**
  - The open: the case in two lines.
  - The income typed into the page's own boxes, then the loan kind and the running EMIs.
  - The answer: the largest loan, its EMI, and the income bar.
  - "What income would this loan need?"
  - The paper the page makes, then the close.
- **Checks.** Point 14 at 0 cut frames (`FILM_CUTS=list` to find them). Walk it at 390 px.
- **Outputs.** `site/public/film/eligibility.mp4` and `.webm`, and `site/src/films/eligibility.json`.
  - No still is committed: the site check allows only `film/dscr.jpg` (FILM2 and FILM6 did the same).
  - The home page plays a film only for an id in `FilmId` (`site/src/home/films.ts`), which has no `eligibility` yet.

**Traps from FILM6 that apply here.**
- A hold right after a box's read-back can catch the page re-laying itself, which cuts a box. Leave at once.
- Scales below 1 on the camera do nothing on a full-width page. Frame the part you want instead.
- `docs/twins.json` is in a hand format, one line per figure. Insert by text; never re-dump it.

## For Rahul

- FILM5 waits on your word on ELIG1 (#258). Once it merges, the next lane makes this film.
