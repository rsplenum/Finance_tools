# HOME4: the home, second pass after antigravity.google

Rahul, 27-11-2026, with a screen recording of antigravity.google: "I like 'Figures you can trust: every one follows a written rule and every rule is checked twice.'" Notes: 1. the statement says trust, not "source and date" or "the lender"; 2. Antigravity types small text too, differently from the big headings: match how they do it; 3. everything else slides up softly as it comes into view; 4. each tool gets its own icon, floating on a sine wave as on Antigravity, instead of plain text. Size L. The site goes up Monday 30-11-2026.

## What the recording shows (taken as a principle, never copied)

| Theirs | What it does | Ours |
|---|---|---|
| Big headings | Typed letter by letter behind a caret (HOME3 measured: about 23 a second) | Kept as HOME3: `data-type`, the hero, the statement, the closing |
| Small text (the line under a heading, card text, captions) | Not typed: a soft edge sweeps left to right across each line, the line before it done, about 200 letters a second, the next line starting before the last ends | `data-sweep` in `write.ts`: a mask with one layer per line (`linesOf`, `sweepMask`), a 3em soft edge, `letters × 5 ms` between 0.35 and 1.5 s, lines overlapping by 40%; held from the first paint by CSS (as HOME3's typed lines), whole in print, a screenshot and for a reader |
| Everything else | Rises a little and fades in as it comes into view, one after another, ease-out, no bounce | `data-settle="rise"` in `global.css` and `look.ts`: up from 1.5rem, 0.9 s, 80 ms between siblings (`--i`) |
| Row of feature icons | Thin-line icons on round soft badges, each keeping its place across and moving only up and down, a wave running through the row (about one wavelength to the row) | `ToolMarks.astro`, `marks.ts`, `wave.ts`: the six tools, each its own mark (a gauge, a page with bars, the CMA's grid, a house with its measure, a shield with a tick, a calendar), names beneath, the two coming marked "Soon" and no links |

## Choices and their reasons

- **Statement:** Rahul's "I like" wording, "every rule is checked twice"; note 1's "is checked twice" is a one-word swap if he prefers it.
- **The wave rests after 4.5 s** each time the row comes into view (WCAG 2.2.2: motion that starts by itself stops within 5 s or has a pause), and calms within 0.6 s under the pointer or the focus, so a tap never chases a target. Antigravity's floats always; a small Pause button would let ours too. Rahul's call.
- **Still under reduced motion and without scripts:** CSS stands each mark on the wave's shape (`sin()` of its column), so the still page and the start of the float match; no type, no sweep, no rise.
- **Set aside:** the yardstick's "one lift per section at most" (antigravity.md), for note 3.

## Checked

- `tests/home-films.test.ts`: the sweep's pace and mask layers, a mark for each of the six tools.
- Site check (home): the six marks in order with their links; every frame of the typed and swept lines at 390 px held until its turn (no flicker); the marks float from the first screen, timed from their own start (`data-floating`), and rest within 5 s; a line that leaves view unfinished is shown whole; after a scroll-through nothing is still masked or unrisen.
- Walked at 390 and 1440 px, light and dark, and still under reduced motion (screenshots sent to Rahul on the PR).

## Left for later

- **HOME5**, Rahul, 27-11-2026, on this row's screenshots: "The dscr video sites in a frame doesn't look good. The anti gravity videos sits on the white Canvas of the website and is only differentiated by the colourful glow around it. The placements of images and videos should look organic. Not an after thought." So: take off the tinted panels round each tool's film or page and the sample papers' dark box; each sits on the page with a soft colourful glow, as a class across the home. This sets aside antigravity.md's "the glow means the engine is working" for films and pictures.
- The tool pages' `data-settle` could rise the same way (not this row's files).
- A Pause button on the row, if Rahul wants it to float always.
