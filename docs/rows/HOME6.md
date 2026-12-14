# HOME6: the home as before UXR1, with the tiles back (D-UX-442)

Rahul, 14-12-2026: "change it back the way it was then add the tiles (that we had removed them) in between somewhere appropriate, clicking on the tiles opens the tool directly".

## Done
- The hero is the long headline again (`site/src/home/Headline.astro`, as at `49af5b0^`): each job with its moving mark, the opening clause lit at landing. The heading's spoken name (UXR1 E2) kept.
- The short headline's line under it, the list of seven links and the sample report page beside them are gone (`site/src/pages/index.astro`).
- The seven tiles (`site/src/home/Tiles.astro`, on the home until #505) stand right under the headline, before the two beats and the close: each its sample's figure and small picture from the engine, standing still on its last frame; a tap is a plain link to the tool, never a film. Their CSS is back in `site/src/home/home.css`, inside `@layer components` (GOTCHAS, HOME6).
- Kept from after UXR1: the beats' wording, the close's arrow riding with its last word (D16), the night headline's words (UXR2).

## For Rahul
- Before and after, 390 and 1440 px, light and dark: `docs/reviews/HOME6/before-*.png` (the live site on 14-12-2026) and `after-*.png`.
- Placement: the tiles go straight under the headline, so a visitor reaches any tool in one tap from the first screen; the two beats follow them. Say if you want them lower, between the beats and the close.
