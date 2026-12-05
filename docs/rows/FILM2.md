# FILM2: the project report's film

The row: `docs/HANDOFF.md` (roll-up by the next session that may edit it). Written 26-11-2026, night. Size M.

## State, 05-12-2026: the film is stale and its recipe no longer runs (FILM2b remakes it)

- **The figures moved.** `tests/report-example.test.ts` now holds the example's average DSCR at **2.90** and the first
  year's cash at **10,60,358** against 4,58,936; `site/public/film/report.mp4` and `site/src/films/report.json` still say
  2.91 and ₹10.62 lakh. Home does not play it (no `report.jpg`, so `filmFor('report')` is empty): **do not wire it as
  it is.**
- **The recipe stopped.** video-studio `videos/project-report/film.mjs` reads `tests/report-door.test.ts`, which is gone,
  and films a five-question door the page no longer has: `/project-report/` now opens on Simple (21 questions),
  Professional and "Load a worked example" (D-UX-413, D-UX-414).
- **FILM2b, the remake:** on `scripts/film-rig.mjs` (as FILM3 and FILM6), never a copy; the example's figures put on the
  map (`docs/twins.json`, a WORK line each in `tests/map.test.ts`) and read with `say`, so the film cannot fall behind
  the engine again. The rig needs one addition for it: the report's view is a modal `dialog.peek`, drawn in the top
  layer, so the camera's layers and the film's own band, glow and touch must reach it (the old recipe did this with
  `__raise`, popovers raised after the dialog opens). The walk is Rahul's to pick: which door the film takes.
- The site's films reviewed by the studio's new check (video-studio `node studio.mjs review`, D-TECH-134's change): all
  four (dscr, estimate, schedule, report) hold a still title for about 3 s at the start, and the schedule's and the
  report's hold still past 2.5 s six to eight times (frames at each end of a hold about 54 dB apart: still to the eye).

**What it is.** An 81 s film of the live project report at `/project-report/`, made the way FILM1c (`site/public/film/dscr.mp4`) was: one Playwright run at 30 fps, every frame stepped by the clock, a camera over the real page, one plain line at a time in the band, a figure in gold only once the box holds it. Silent. 1080 × 1350.

**Files.** `site/public/film/report.mp4`, `report.webm` and `site/src/films/report.json` (same shape as `site/src/home/film.json`: seconds, size, every line with its second). No page uses them yet: wiring the card is the home's row, not this one.

**The recipe** lives in video-studio, `videos/project-report/film.mjs`. Run: `cd Finance_tools && npm run build && node ../video-studio/videos/project-report/film.mjs <out-dir> [--site]`. The task named `videos/dscr-walkthrough` at f7e5da0 as FILM1c's recipe; it is not there. FILM1c's actual recipe is `scripts/film1-clip.mjs` here, and FILM2 is built from it. FILM1e's rig (`lib/live.mjs`, `scenes/dscr-live`) is not used.

## The walk

| s | On screen | Line |
|---|---|---|
| 0 | Title over question 1 | A snack maker needs an ₹18 lakh loan. The bank asks for a project report. |
| 4–25 | The five questions typed key by key: Roasted snacks, 26 L, 18 L, 1.32 Cr, 30.24 L; each "Reads as" held | It answers five plain questions. / The project costs ₹26 lakh. / … |
| 25–34 | "See what it carries": the glow, then the verdict card | Then it works out the whole report. / It works: the business can repay the loan. |
| 34–39 | "answer it": the name and address typed (Meera Foods, Example village, Nashik) | The paper still needs its name and address. |
| 39–58 | "See the report": the report's view; lowest and average DSCR; the year-by-year bars | Lowest DSCR 2.31, average 2.91 … / First year: ₹10.62 lakh of cash for ₹4.59 lakh due. |
| 58–63 | The pages, the cover in the business's name | Every page of it, for Meera Foods. |
| 63–76 | Back to Step 6, "These are right", "Download PDF"; the PDF's page 1 rises and the camera reads Cost to Lowest DSCR | Check the figures, then take the PDF. / Cost ₹29,63,403; lowest DSCR 2.31, average 2.91. |
| 76–81 | The close title, as FILM1c | Arthaganit. Loan papers, worked out. |

## Every figure, and where it is checked (rules 12, 15)

The film computes nothing. The run stops if the page or the PDF shows anything other than these, or if a test no longer holds them:

| Figure | Held by |
|---|---|
| 26 L, 18 L, 1.32 Cr, 30.24 L give the worked example | `tests/report-door.test.ts` ("1,32,00,000 of sales leaving 30,24,000 gives its 68% and 1,00,000") |
| Lowest DSCR 2.31, average 2.91 | `tests/report-example.test.ts` ('Lowest DSCR: 2.31', 'Average DSCR: 2.91') |
| Cost ₹29,63,403 | `tests/report-example.test.ts` ('Cost of the project: ₹29,63,403') |
| First year 10.62 lakh against 4.59 lakh | `tests/report-example.test.ts` (10,62,086 and 4,58,936) |
| Loan ₹18,00,000 | `tests/report-example.test.ts` (amount 1800000) |

The PDF is the one the page itself downloads; the film reads it with pdftotext and fails on "Provisional" or "architect".

## For Rahul

- **A coincidence worth a look, not shown on film:** the verdict says "The largest loan your business can repay is ₹30,24,000", the same as the 30.24 L typed as what is left. It looks like the project-cost cap ((26,00,000 + 2,73,403) ÷ 0.95 ≈ 30,24,635), not the profit. No test holds ₹30,24,000, so the film does not say it. If it reads as wrong, it is the report row's to check.
- The report's view carries a "Sample" tag while 8 figures are still the example's; the film shows it as the page does.

## Frame review against FILM1c

Watched at 1 and 2 frames a second beside FILM1c. Fixed before shipping: the page behind showing round the report's view on a pull-back (its backdrop now matches the view), a close-up on the tiny cover that landed on the view's top (cut; the pages are held whole instead), a frame of the folding check after "These are right" (now a cut to the downloads), a poster with an empty band.

**The poster is not shipped.** The site check allows only `favicon.svg` and `film/dscr.jpg` as images (`scripts/site-check.mjs`, OURS; docs/TRADEMARKS.md rule 1). The film's still (the year-by-year bars with its line) shows no brand. It needs Rahul's word to widen the list to every film's still (`film/<name>.jpg`), which FILM3, FILM4 and HERO1 will hit too. Until then `film.mjs --site` writes `report.jpg`, and it is left out of git.
