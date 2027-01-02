# The home film’s versions

One voice, one script, one music (64.9 seconds); each version is a new set of pictures. A finished version is never changed or removed: a new film gets a new number and its own folder. Home shows the one `VERSION` names in `site/src/home/Explainer.astro`.

| Version | The pictures | Made by | Files |
|---|---|---|---|
| v5 (Rahul also calls it 4.2), on home 29-12-2026 to 31-12-2026 | The product’s cards and pages on warm paper and deep navy | not in this repo; only the finished film is kept, with the name in the voiceover’s own words (PR #726) | `site/public/film/v5/` |
| v6, on home from 31-12-2026 until v7 | One day at an observatory: a ratio is the shadow a ledge throws on a wall | `src/sun/`, `scripts/sun-film.mjs` | `site/public/film/v6/` |
| v7 | One dot, flat colour: it writes the name, splits into every figure the voice names, and ends as the point in arthaganit.com | `src/dot/`, `scripts/dot-film.mjs` | `site/public/film/v7/` |
| v8, kept and not finished | “The blank page”: a blank sheet of paper, in a handmade paper-and-clay world, wants to be read by the bank and earns its seven coloured parts | `src/page/`, `public/page/`, `scripts/page-film.mjs` | the cut in pictures and four moving shots: `docs/rows/film-page/the-blank-page-cut-1.mp4` |
| v9 | “The works”: version 7’s dot, colours and letters, with drawings that explain. One building cut open, a room for each thing the voice names, the street outside it from night to morning | `src/dots/` (`films/works.ts`), `scripts/dots.mjs`; the template for later films, `TEMPLATE.md` | `site/public/film/v9/` |
| (not rendered) | “The run”: the dot as a red ball through a house of built rooms, set aside before it was filmed | `src/run/`, `scripts/run-film.mjs` | none |

## The tools’ films

| Film | The pictures | Made by | Files |
|---|---|---|---|
| The DSCR’s first, November 2026 | The tool’s own pages on a phone | `scripts/film1-clip.mjs` | `site/public/film/dscr.mp4`, `.webm`; kept, on no page now |
| The project report’s “One thread”, 02-01-2027, on `/project-report/` | A tailor’s cutting table: a report cut from cloth and sewn with one red thread, and the seam at the loan that the bank pulls | `src/thread/`, `scripts/thread-film.mjs` (`--cover` draws the cover); figures `scripts/thread-case.ts` | `site/public/film/one-thread.mp4`, `.webp`, and the tall copy a phone plays, `one-thread-tall.mp4`, `.webp`; Rahul’s own recording, 121 seconds (words in `scripts/voiceover-report.txt`); covers and posts in `docs/rows/film-report/` |
| The DSCR’s “The bridge”, 01-01-2027, on `/dscr/` | A loan as a bridge: a pier for each year’s cash, the road where the bank asks for it, the loan driven over it | `src/dots/films/dscr.ts`, `scripts/dots.mjs` | `site/public/film/dscr-bridge.mp4`, `-small.mp4`, `.webp`; Rahul’s second recording, 88 seconds (words in `scripts/voiceover-dscr.txt`) over “Gimme that Groove!” (Michael Ramir C., Mixkit 872), placed by `scripts/sound.mjs` from `src/dots/films/dscr-sound.json` and mixed by `scripts/mix.mjs` |

Each home film opens by itself at `arthaganit.com/film/<version>/arthaganit.mp4`.
