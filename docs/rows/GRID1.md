# GRID1: the squared ground and the band rhythm (28-11-2026)

Rahul, verbatim: "I like the background square lines on Jasper and a lot of other elements in the images attached, what
can we take from each to adapt to our platform". References: `docs/design-reference/hero-film-2026-11-28/`.

## Where it stopped (paused by the orchestrator, 05:26 UTC, 28-11-2026)

Done: skills loaded (brief-first, show-dont-tell, impeccable); today's main ("before") shot at 390 and 1440 px, light
and dark, in `docs/design-reviews/grid1/*-before.jpg` (home first screen, home tools, home closing, DSCR with a result
and its desk band, CMA with case K), by `node scripts/shots-grid1.mjs <dist> <out> <tag>`. No site file changed yet.

## The plan, settled (pick up here)

1. **Shared layer** (`site/src/global.css`): tokens `--sq` (one square, 1.5rem), `--sq-line` and `--sq-major` (a heavier
   line every 5 squares) per theme, and on the ink desk lighter lines. One utility `[data-squares]` drawing the grid as a
   pseudo-element, `aria-hidden` by nature, masked so it fades before any text, field or figure:
   - `floor`: the home hero's ground, a static perspective floor receding to a horizon under the tool marks.
   - `rest`: a radial patch behind a result paper (tools) or a tool's picture (home); the paper covers its middle and
     casts its one shadow on it.
   - `stage`: the closing ink band, lines in the desk's rule colour.
   Never inside a form. Try with and without the sky of specks; keep the better and say why.
2. **Band rhythm on home**: the tool groups become full-bleed bands, canvas and surface in turn; the `border-t` rules
   between tools go; the closing desk turns from a rounded inset box to a full-bleed ink band with the stage squares.
3. **The product as the picture**: where a tool on home has no film, its shrunk PDF page gives way to its own answer
   cropped large (`AmountBars` / the year bars from `worked/`, server-rendered, static), the engine's figures for its
   fictional worked case, resting on the squares with a soft marigold underglow. Films keep HOME5's halo (Rahul's word).
4. **Tool pages**: a wrapper `data-squares="rest"` round the DSCR's answer card (`dscr/Case.tsx`) and the CMA's result
   paper.
5. **Hero film (HERO3)**: film box untouched; write here the ground it renders on (canvas per theme, square size, line
   colours) once the tokens are set.
6. `docs/DESIGN.md`: new F-lines with their reasons, and why Jasper's isometric tiles, gradients and second colour stay out.
7. After shots with the same script, the PR body linking both.
