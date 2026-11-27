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
- Rahul's word on the look; checks never judge taste. Rahul's answer, an outside review: below.

## The outside review, read for us (27-11-2026)

Rahul took the fan and Apple's loop to an outside reviewer ("More polished and sophisticated than that") and sent its
answer back: "We need to learn our approach to video production." The lessons: `docs/lessons/rahul.md`, "A loop that
plays by itself is a film". The review against our own capture (`hero2/fan-1440.mp4`, `fan-strip-1440.jpg`):

| The review says | Ours, measured |
|---|---|
| Discrete states read as PowerPoint: no pause, overlapping action, the swap at peak speed | 57% of the loop still (6.8 of 11.8 s at 1440; 6.4 of 11.7 s at 390), from ffmpeg's freezedetect; each turn rises, holds, folds |
| Flat opacity washes colour to chalky pastels; use gradients, multiply, motion blur | The six pages behind are flat tints at part opacity; no blur on the turn |
| A shrunk A4 page is high-frequency noise; show 2 or 3 parts at editorial scale | The page is 286 px wide on a phone; its body text is about 4 px |
| The metaphor must match the product: Apple's fan means "upgrade after upgrade" | Ours says "this paper has more pages"; nothing about what the tool does |
| The medium sets the ceiling: a hero loop is a film rendered offline, the DOM is for what the user touches; Three.js is a trap here | Made in Astro and CSS, so no motion blur and no frame-exact timing |
| The 0.25 s frame shows a ghosted double exposure | Our 0.25 s frame: "Asha Packaging" shows through the estimate |

Where it does not fit us, and what we take instead:

- **"Dossier slabs", a "sculptural DSCR gauge", light-sheets for tax returns**: no invented card or number. The parts
  shown are the real paper's, with the engine's figures for its sample case (rules 12 and 15); the sheets that fly in
  are the borrower's own answers. Cool wins a tie (D-UX-261); finance theatre does not (D-UX-167).
- **A Three.js prototype**, its offer at the end: no. A new rig unasked is how FILM1e fell (D-UX-394).
- **How Apple made it** (After Effects or Cinema 4D): the reviewer could not see the source. It does not matter: the
  principle, beauty made once offline and a light video delivered, stands on its own, and our studio already renders
  frame by frame (FILM1c).
- **A 1.5 MB loop**: home loads 507 KB now. Poster first, the video after the page has loaded, about 1 MB each for
  light and dark.
- **Rive or Lottie**: they need a designer on a timeline tool; our studio renders from code.

**Recommended: don't merge the fan; remake it as a film (HERO2b, the plan below).** What HERO2 adds that stays: the
loop's Pause and the check that presses it, the samples' "architect" guard, the estimate's fictional preparer.

### HERO2b, the plan

- **One idea, ours**: your figures in, a bank-ready paper out (HERO1's). Each tool's turn, about 3 s: the sample case's
  own few answers (the DSCR's profit, loan, rate, years) arrive from the edges as soft chips in HOME5's glow colours,
  along curves, staggered, a little blurred while fast; they meet and condense into the paper's strongest part, large:
  the DSCR's verdict with its year bars drawing; the report's cash against repayments; the estimate's total by trade;
  the CMA's totals tied. The camera eases back only until the paper's name and verdict still read at 360 px, a short
  hold while the bars draw, and the next tool's answers are already arriving before it settles. One loop of about
  12 s, its last frame flowing into its first.
- **Real**: every figure from the sample paper's case (`home/samples.ts`); the render stops if one differs, as FILM1's
  run does. Never "architect".
- **Light**: multi-stop gradients that deepen where they overlap (multiply on light, screen on dark), a soft contact
  shadow under the paper, motion blur from sub-frames averaged in the studio.
- **Made in video-studio** with motion-craft, open-and-close and bold-variants loaded and the film gate on: three
  variants, the boldest shown to Rahul as a clip. Rendered for light and dark, each on the page's exact background;
  MP4 and WebM, `autoplay muted loop playsinline`, poster first; Pause beside it (WCAG 2.2.2); under reduced motion the
  poster, the DSCR's verdict. The four names under it stay real links to the sample PDFs.
- **Judged** beside Apple's loop and FILM1c, a strip every 0.1 s of each: the still share measured (the fan's: 57%), no
  frame with two papers see-through, the smallest figure that matters read at 360 px.
- **Traps**: the home's background behind the film must be the film's own (HOME5's glow and the speck sky would show a
  box's edge round an opaque video); the poster is the first frame Rahul sees on a slow phone.
- **First, in the studio**: these lessons into `references/film-lessons.md` and the `motion-craft` skill (D-TECH-106:
  film lessons live in the studio). This session could not attach video-studio.
