# HERO1: the home's hero film, the four tools in about 30 s

The row: Rahul, 26-11-2026 night: "a separate video for the hero featuring all the four tools. Take inspiration from
antigravity.google". Size M. The brief for all the Monday films: `docs/rows/FILM1.md` ("The Monday films").

## What is made

- `site/public/film/hero.mp4` (H.264), `hero.webm` (AV1), `hero.jpg` (the poster: the last frame, the still under
  reduced motion). 1080 × 1350 (4:5, FILM1c's frame), 30 fps, 31.1 s, silent, no cuts (ffmpeg scene check: none).
- `site/src/films/hero.json`: the film's lines with their times, the shape of `site/src/home/film.json`, for screen
  readers and a caption track.
- The recipe: video-studio `videos/hero/film.mjs` (video-studio PR #22, merged). Run from video-studio with
  Finance_tools beside it: `(cd ../Finance_tools && npm run build) && node videos/hero/film.mjs <out-dir> --site`.
  Made FILM1c's way (`scripts/film1-clip.mjs`): a stepped clock, one camera, the band under the page. Not FILM1e's rig.

## The film

| Time | Tool | On screen |
|---|---|---|
| 0–2.7 s | Title | "Your figures in. A bank-ready answer out." over the DSCR's answer; shrinks into the band |
| 2.7–9 s | DSCR statement | Case S: ₹9.11 lakh of the ₹12 lakh, 1.24 / 1.00; the press on "Use this" (over 8 years); ₹12.26 lakh, 1.60 / 1.36 |
| 9–15 s | Project report | The snack maker's sales filled in; "See the report": can repay the full ₹18,00,000, lowest DSCR 2.31, average 2.91, the cash-against-due chart |
| 15–21 s | Construction estimate | The Pune flat's summary; ₹12.5 lakh (exact ₹12,47,185), the five levels; "By section" |
| 21–27.5 s | CMA data | The electrical trader's current ratio misses (1.04 against 1.10); ₹5,55,000 typed as the promoters' capital; "Use this plan"; the same row meets at 1.10 |
| 27.5–31 s | Close | "A bank-ready answer out." Arthaganit, the four tools, arthaganit.com; it rests here |

## Figures and their sources (rules 12, 15)

The film computes nothing; the run stops unless each page shows its case's figures:
- DSCR: `docs/twins.json` case-s (carries, longer-carries, average, lowest, longer-average, longer-lowest).
- Project report: `tests/report-example.test.ts` on the clock date 15-10-2026 (₹18,00,000, 2.31, 2.91, 10.62, 4.59).
- Estimate: `docs/twins.json` home-estimate.total (12,47,185) and `tests/home-story.test.ts`.
- CMA: `site/src/cma/home-case.ts` (1.04 against 1.10, ₹62,00,000) and `docs/twins.json` home-cma.capital (5,55,000);
  after "Use this plan" the run asserts the current-ratio row reads "Meets: 1.10".

The band's lines carry no figure and never say "architect" (rule 21; the estimate's own "Prepared by" hint is the
page's, guarded by the site's checks).

## Deviations, one line each

- The cases are loaded by `?case=home` (DSCR, estimate, CMA) and the report's "See this example worked out", not typed
  with fill(); one key figure is typed on film (the CMA capital). If EMPTY1 removes `?case=home` or the example button,
  the run stops at that page: switch that page's pre-roll to fill() from its case file.
- Each tool is filmed in its own browser context: Playwright's clock belongs to the context, so one shared context froze
  every later page at the first page's paused time.
- 31 s against "about 30": the band's lines are held for their reading time (characters ÷ 15 + 1 s).

## For HOME3 and the roll-up

- Wire it like `site/src/home/film.json`'s film: `<video>` with `hero.webm` then `hero.mp4`, `poster="/film/hero.jpg"`,
  muted, playsinline, no loop (it rests on the poster frame), and only the poster under `prefers-reduced-motion`.
- Sizes: hero.webm about 2.1 MB, hero.mp4 about 3.1 MB, hero.jpg 89 kB.
- Rerender after any change to the four pages' look before Monday: one command, about 10 minutes.

## The poster and the trademark check

`scripts/site-check.mjs` allows only named images beside the favicon (TRADEMARKS rule 1). Rahul allowed `film/hero.jpg`
on 27-11-2026: the poster is the film's closing title (Arthaganit, the four tools, the address), no brand. A later
film's poster needs its own entry there, on Rahul's word.
