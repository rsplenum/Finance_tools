# EST3: the estimate's answer, rethought

The row: `docs/HANDOFF.md` (L, high). Review E-3, points 2 to 6 (`docs/REVIEW-LEDGER.md`), Rahul in chat on 01-12-2026 with a desktop screenshot (the Pune flat, Simple), a recording of reboot.studio and a recording of an estimate walk (Chennai, interiors, 4 BHK, Bespoke). Point 1 (the band) was done in ELIG8. Build it with UX1's first and last screens in mind: this is the first tool it reaches.

**Deliverable.** The estimate's answer page, rebuilt so a reader takes it in from the top down without tapping through layers: the cost bars alive, the five levels readable, the page balanced on a desktop.

## The points, and the plan
1. **The grey cost bars** (point 2): "something creative … not boring", after the way reboot.studio sets each discipline word in its own craft. Taken as a principle, not a copy: each part's word (Kitchen, Doors and windows, Flooring, …) set in its own material's look as it comes into view (wood grain, glass, stone, tile, drawn in CSS or SVG), and its bar drawn from the engine's figure, the bar's length still the share. Motion only in view, ends in about a second, none under reduced motion. Rahul sets aside DESIGN.md principle 13's "never add an animation to make it lively" for this block. Every figure is the engine's.
2. **Too many links and layers** (point 3): count the taps to each thing on the answer page (a table of before and after in this file), then fold the layers: what a reader needs shows open; one "More" at most.
3. **The five levels chart** (point 4): today each part is on a scale set by the dearest part, so the picked Bespoke dot is not at the end and reads as if a level sits above it. Each part on its own scale from Basic to Bespoke (the picked level marked where the reader looks for it), or one total scale with the parts as shares; pick the one a borrower reads in two seconds, and say why.
4. **Everything on one side** (point 5): the first screen and the answer laid out for 1440 px as well as 390 (D-8), with UX-1.1.
5. **Rough edges** (point 6): walk the whole estimate at 390 and 1440, light and dark, Simple and Professional, the Pune flat and the Chennai 4 BHK Bespoke; list every edge here first, then fix it as a class (`docs/TWINS.md`).

## Checks
Every figure the engine's; the site check's counts of fields unchanged; the walk's screenshots before and after published for Rahul (brief-first, "before and after first").

## What was done (EST3, 01-12-2026)

**Point 2, the bars.** Each part has a craft (`site/src/estimate/Craft.tsx`, the materials and moves in `craft.css`): its word acts out its trade once as its row comes into view (concrete pours, bricks are laid, water rises, tiles drop, the paint is brushed on, the ceiling lowers, the stone and steel shine, the wardrobe slides open, the door swings, the furniture is planed, the light flickers on, the smart home types itself, the grass sprouts, the fabric waves), about a second, staggered; its bar is laid in its material (stone speckle, wood grain, tile with grout, brick courses, mosaic, copper, chrome, brushed steel, laminate, gypsum panels, circuit, grass, fabric), light and dark, its length the engine's figure. Only transforms, clips and visibility move, so the ink never half-fades (axe); nothing moves under reduced motion or in print. The same parts are the first screen's list (point 5) and Professional's section bars (twin).

**Point 3, the taps** (the answer page, Simple):

| To see | Before | After |
|---|---|---|
| The five level totals | 2 (Every room, then the strip) | 0, open under the reading |
| Switch the level | 2, and it leaves the page | 1, in place; Undo in the bar |
| A part across the levels | 1 (Compare fold) | 0, five columns beside each part |
| Every figure at every level, as a table | 2 | 1, the one "More" |
| What we assumed, drawn | 1 | 0, an open section |
| The download's boxes | 1 | 0, an open section; the top button lands on its first box |
| Fit my budget | 1 | 1 |
| Every room, item and rate | 1 | 1 |

**Point 4, the chart: each part on its own scale.** Five small columns beside each part, Basic to Bespoke, the picked one in ink. A part's tallest column is always its own dearest level, so a Bespoke pick sits at the end and nothing reads as above it; the question a borrower asks of a row ("how much more would this part cost me?") is answered by the row alone. One total scale is kept where it is the right answer: the five level totals, open under the reading, which are also the buttons that switch. Professional's Compare got the same rows (shared `CompareBody`), and its least and most in words under each part.

**Point 5, one side.** On a desktop the first screen's right half holds the parts in their crafts, with no figure (EMPTY1); the answer's right column (download, Fit my budget, the answers, Every room) stays in view beside the long picture.

**Point 6, the edges found** (walk at 390 and 1440, light and dark, both modes, the Pune flat and the Chennai 4 BHK Bespoke; before shots in the PR):
1. The desktop first screen left its right half empty: fixed (point 5).
2. The answer's right column ended after three items beside a long picture: it is sticky now.
3. "Download the estimate" said twice, the button and the fold: the section is now "Your estimate as PDF, Excel or Word".
4. The levels sat two taps away on Simple and switched only on another page: open and in place.
5. A Compare row said its amount twice and its scale's head ran to 16 words: one amount, a one-line head.
6. The bars were grey and alike in both modes: their materials, both modes (point 2).
7. The parts' word and bar were apart from their five levels (two blocks saying one thing): one row each.
8. Professional's "Off" rows take a full row's height: noted, left for its own row (it is Professional's list, not the answer).
