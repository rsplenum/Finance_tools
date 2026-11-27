# HERO2: the home's stage, four papers, each fanning its own pages

Rahul, 27-11-2026, with Apple's Upgrade page video: "Build our own version for the home hero, not a copy: the four sample
papers (DSCR, project report, estimate, CMA), one at a time, about 2.5 s each. The real first page sits in front, and
its own next pages fan open behind it in HOME5's glow colours. The paper's name sits under it, level. On a phone it's
adapted to fit, not shrunk. Under reduced motion, one paper fanned and still. Decide with me whether it replaces the hero
film or opens it." Size M to L. Branch `hero2-fan`.

## For Rahul

- **Replace or open the hero film: I recommend replace, and built it that way.** The fan shows what you hand the lender
  with no tap, weighs less than a film, and each tool's own film already plays in its row further down. To have the fan
  open the film instead, change one word in `site/src/pages/index.astro`: `HERO_FILM = 'replace'` to `'open'`. The film
  then follows under the fan, once its files are there (HERO1).
- **The sample estimate now reads "Prepared by Example Engineers".** Its first page used to end "For the engineer or
  architect who adopts this estimate", the document's own line when no one is named. The fan shows that page, so rule 21
  put the word on home. The sample now names a fictional firm (`home/samples.ts`), and a test fails if any sample paper
  ever says "architect". The estimate tool's own line, when no preparer is typed, is unchanged (D-DOC-08); it is the
  downloaded paper, never the screen. Say if you want that line changed too.

## What it is

- In front, each paper's real first page; behind it, its own pages 2 to 7, three a side, each tinted a colour of HOME5's
  glow (from the paper outward: indigo, sky, green on the left; plum, red, marigold on the right), deeper near the paper
  and paler outward. Real pages, drawn from the sample PDFs as the site is built, never a mock-up.
- Each paper's turn: the page rises in over the last, its pages fan open from the inside out and its name follows; at
  2.05 s the pages fold behind it from the outside in; at 2.5 s the next rises over it. White over white, so the stage is
  never empty and never see-through.
- The name sits under the paper, level, with "sample PDF"; the whole paper is a link to its PDF.
- **Pause** under it (WCAG 2.2.2: it runs past 5 s). It also holds while the stage is off screen, the tab is hidden,
  focus is on a paper, or a pointer rests on the deck, so the paper under the pointer is the one a click opens.
- **Reduced motion or no script:** the DSCR fanned and still. Tab still reaches all four, each shown fanned while it
  has focus.
- **Phone:** the paper takes three quarters of the width (286 px at 390, 230 px at 320) and the fan turns less, its outer
  pages running off the screen's edges. The section clips them; the page never scrolls sideways.

## Choices and their reasons

- **Our own, not the reference's:** its copies stack straight behind the product; here the pages turn about a point low
  on the paper, as a hand of papers opens, each ring a little smaller and further back, in our glow colours. No Apple
  look, words or assets.
- **The pages behind:** WebP, 320 px wide, quality 50 (`home/pictures.ts` BACK): soft on a 2x screen by design, as
  they sit behind and under a tint. AVIF was tried and smeared the text at any size worth saving.
- **Order:** DSCR, project report, estimate, CMA, as Rahul named them.
- **Papers.astro removed:** the fan replaces the old four-paper row.
- **Its loop:** `data-loop` with a Pause button that names it (`aria-controls`); `scripts/forbidden-checks.mjs` now
  presses that button and fails if the loop still moves. Twins: `Fan.astro` and `fan.ts` are on Motion's row.

## Checked

- **Weight, home as it loads:** 438 KB on main, 507 KB here, at 1280 and 390 px. The +69 KB is the DSCR's six pages
  behind (55 KB) and the markup; the other papers' pages (about 170 KB) load one paper ahead, only while the stage is in
  view. Not this row: `dscr.jpg` (146 KB, the DSCR film's poster) loads at once.
- **Smoothness:** 11.5 s (four turns) at 1440 and 390 px with no frame over 34 ms, headless, without the recorder. The
  next paper's pictures are decoded before its turn. Recording adds a few 50 ms frames at 1440, none at 390.
- **Reviews:** a motion review (impeccable-motion-reviewer) and a design review (critic). Applied: the change is
  white over white, a 0.18 s fade, not a see-through page over tinted ones; the closed-fan gap at a turn is about
  0.2 s, not 0.6 s with no name; the old name stays until the new page is up; a pointer on the deck holds the fan; the
  link changes only once the new page is up; outer pages more solid in dark; the phone paper larger; the Pause button
  is spoken "Pause the papers".
- **Walks** at 320, 390 and 1440 px, light and dark, reduced motion: nothing cut, no sideways scroll, 1280×640 fits.

Captures in `hero2/`:

- `fan-strip-1440.jpg`: one turn, every quarter second;
- `fan-1440.mp4`, `fan-390-dark.mp4`: four turns;
- stills `1440-light`, `1440-dark`, `390-light`, `390-dark`, `320-light`;
- reduced motion: `1440-light-reduced-motion`, `390-dark-reduced-motion`.

## Left

- `'open'` needs the hero film's files (HERO1, its own lane).
- The pages behind are soft on 2x screens (by design, see above); sharper would cost about twice the weight.
- Rahul's word on the look; checks never judge taste.
