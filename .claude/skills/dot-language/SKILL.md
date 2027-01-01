---
name: dot-language
description: Our own drawing language and its ready drawings - flat colour, one red dot, gears, pipes, people, buildings, the seven services as pictures, a disc against the bank's ring - and the rig that makes a film, a clip or a still picture from them. Not needed for a film's first draft, which is free (D-UX-469, docs/rows/FILMS.md), and never for Arthametic's films. Use it whenever a film in this language, a tool's clip, an illustration for a page, a post, a cover or a poster is wanted for Arthaganit, whenever Rahul says "the dot", "version 7", "version 9", "The works" or "the same visual language", and before drawing any new illustration, so that it is built from this and not started from nothing.
---

# The dot language

Rahul, 01-01-2027, on version 7 of the home's film: "I thought It had lot of promise let's not throw it away, let's use more complex and elaborate drawings to explain the product and services using the same visual and design language … and we can make a template out of this work to use in our future work." This is that template. It lives in `video/src/dots/`; the full guide is `video/TEMPLATE.md`. Read that first, then open the picture of every drawing there is, `docs/rows/film-works/catalogue.jpg`.

**A film’s first draft is free** (Rahul, 01-01-2027, D-UX-469; `docs/rows/FILMS.md`). This kit is there for it to use or to leave alone, and nothing below binds it until Rahul likes the draft. Arthametic’s films never use this language: they get their own.

## What to make with what

| Wanted | Do |
|---|---|
| A film or a clip, once its draft is liked | Its own place and idea: "every film should be unique" (Rahul, 01-01-2027, UX-129). The kit is the language, never the story; the DSCR’s is a bridge with a pier for each year, the home’s a building cut open, and neither is used twice. Then copy `video/src/dots/films/starter.ts`, rename it, write the story one line a scene, and draw. A tool’s film shows the tool’s features at a pace a first-time viewer follows, as long as that takes. `film-craft` still holds for the idea, the pace and the check before Rahul sees it. |
| A picture for a page, a post or a cover | One scene in a file under `films/`, then `node scripts/dots.mjs still <film> <file.png> <time> --w 3200`. On a page, give it an `alt` that says what it shows. |
| A drawing that is missing | A small one in `parts.ts`, a whole scene in `pictures/`; then its place in `films/catalogue.ts`, and the catalogue made again. |
| A new version of the home's film | Its own number and folder (`video/VERSIONS.md`). A finished version is never changed or removed. |

## What made the difference between version 7 and version 9

Rahul on version 7: "monotonous and lazy in visual design. It lacks creativity and depth in visual narrative" (UX-124), and later that it "had lot of promise". The language was right and the drawings were thin.

1. **A mechanism, not an icon.** Each service is a working thing: cash runs through a tank with a pipe in and a pipe out, a caliper measures a coin, trees grow one year at a time. Ask what the service does, then draw the machine that does it.
2. **A place, not a slide.** The rooms are one building cut open, and the camera goes from room to room. What was seen close is seen again from far, with everything in it still working.
3. **Full colour, side by side.** Seven strong grounds in turn. Rahul: "I don't like the washed out colors" (UX-125).
4. **The dot always has a job.** It is the eye's guide: when the scene changes, the eye is already on it.
5. **A small change is shown from close by, and counted.** A bridge road that rose by a few pixels “goes unnoticed” (Rahul, UX-131). Move the camera to the one thing that changes, draw only the part that changes, leave the empty place of what has gone, and put its amount beside it.
6. **People at work.** A few, small, doing something. They give the size of everything else.

## Before Rahul sees it

- The whole film on sheets, four moments a second, every one looked at: words covered, a drawing cut by the frame, a leg that floats, smoke over letters. Motion hides these from nobody.
- Figures read from the engine (`src/kiran.ts`, `src/dscr-case.ts`, or the film’s own), none typed: `cd video && npm test`.
- No captions along the bottom, no subtitle file given to a player, and no button on the picture (Rahul, 01-01-2027).
- The smallest words that matter at 360 px wide.
- Sound: same length as the picture, and its checksum equal to the source's when it is copied.
- The film under 15 MB, its phone copy under 8 MB.
