# HOME5: the home's films and pictures on the page, no frame

Rahul, 27-11-2026, on HOME4's screenshots: "The dscr video sites in a frame doesn't look good. The anti gravity videos sits on the white Canvas of the website and is only differentiated by the colourful glow around it. The placements of images and videos should look organic. Not an after thought." Size M. Branch `home5-glow`.

## What changed (as a class across home)

| Was | Now |
|---|---|
| Each tool's picture in a tinted panel (`bg-surface`) | On the page itself, a soft colourful glow round its edge (`[data-halo]` in `global.css`) |
| The DSCR film in a dark frame, with a strip on top holding its name and the Play button | The film alone on the page in its glow, rounded corners; the one button (Play the film, Pause, Play again) a pill under it, so it still never covers the film; the name stays for a screen reader |
| The four sample papers on the dark desk | On the page, each paper its own glow, fanned as before; heading and labels in ink |
| The hero film (when HERO1 lands) in a tinted panel | On the page, in its glow (same `Film.astro`) |
| Every row's picture on the right | On a desktop the rows take turns, picture right then left; a sample page lies turned 1.5°, as a paper on a desk; on a phone the picture stays under the words, straight |

The glow: the new look's three colours (ink-blue `spark-1`, `marigold`, `margin`) with a sky and a green between, a conic wash blurred 30 px behind the edge (20 px and closer for a paper). Still; it brightens while its film plays (`data-playing`, set by `film.ts`), with no transition under reduced motion; never printed, never under words (labels and captions stand clear of it).

## Choices and their reasons

- **Set aside** antigravity.md's "the glow means the engine is working" for home's films and pictures, as Rahul's note says; the working pages keep the one meaning (`data-aura`, `data-land`). The design reference says so now.
- **The closing desk stays** a dark stage: it is an ending, not a film or a picture (antigravity.md: "Our `stage`: endings and the film only"), and Rahul's note names the frames round films and pictures.
- **No film made or changed** (the films are re-made last). The DSCR film's own dark closing title is inside the film; only how it sits changed.
- **The tool marks' round badges** in the hero and beside each row's name keep their soft fill: they are icons, not pictures.

## Checked

- Walked at 390 and 1440 px, light and dark, under reduced motion and at 320 px (the narrowest phone): the glow stays inside the screen, labels and captions stand clear of it.
- Site check (`--quick`, home): 15 pages at 390 px, light and dark, 0 violations; design checks 0 findings; home 436 KB as it loads.
- Before (left) and after (right): `home5/before-after-1440-light.jpg`, `-1440-dark`, `-390-light`, `-390-dark`.

## For Rahul

- The turns: picture right, then left, down the page, and the sample pages turned a little. Say if you want them all on one side, or straight.

## Left for later

- When the films are re-made, a film whose own edge is white (the DSCR film's first frames) melts into a white page with only the glow to part them: that is the look asked for; if it reads too faint, the glow's strength is one number (`--halo-o`).
