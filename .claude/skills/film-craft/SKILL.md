---
name: film-craft
description: How anything that moves by itself is made in this repo - a tool's film, the hero film, a hero loop, a fan or deck of papers, a page animation that plays without a tap - from the idea to the frame, the light, the motion, the delivery and the check beside the reference. Never for a film's first draft, which is free (D-UX-469, docs/rows/FILMS.md); for a film, once Rahul likes a draft. Use it before planning, building, reviewing or showing anything else that moves, on the home or a tool's page, even when it is "just a page part" in Astro or CSS. Built from Rahul's film reviews (the slideshow, the downgrade, HERO2's fan beside Apple's loop) and the outside review of 27-11-2026.
---

# Film craft

A loop that plays by itself is a film, whatever it is built with. HERO2's fan (27-11-2026) was made as a page part, so none of this was in the room; 57% of its loop stood still, its pages were too small to read, its tints were flat and its fan borrowed Apple's shape without Apple's meaning. Rahul's verdict, through an outside review: not polished or sophisticated enough. These are the reasons, so it is not said a fifth time.

**Not for a film’s first draft** (Rahul, 01-01-2027, D-UX-469: "the first draft of every film has to be from … [one] that knows no rules"). If you are making one, stop here and read only `docs/rows/FILMS.md`. This skill and `docs/lessons/films.md` come in once Rahul likes a draft, to find its good, bad and ugly. They judge the draft as the film it is, and never pull it back towards an older one.

## 1. Which medium

| The motion | Made as | Why |
|---|---|---|
| Plays by itself: a tool's film, the hero, a loop on home | A film, in the studio (rsplenum/video-studio), rendered frame by frame | Motion blur, blending and exact timing are free offline and cost the viewer nothing |
| Answers the user: the glow while the engine works, a chart drawing, a card rising into view | Page code (`look.ts`, the shared layer) | It must react; keep it short and at rest by 1.5 s |
| The user handles an object in 3D | Not ours today | Three.js looks sterile without studio lighting and shaders; a new rig unasked is how FILM1e fell (D-UX-394) |

A loop on a page ships silent (a film with a voice ships as `docs/rows/FILMS.md` says): MP4 (H.264) and WebM, `autoplay muted loop playsinline`, the poster first and the video after the page loads, rendered for light and dark on the page's exact background (a glow or speck sky behind it shows the video's box), about 1 MB each. Beside it, in real HTML: its links, its words, and Pause when it runs past 5 s (WCAG 2.2.2). Under reduced motion, the poster.

## 2. Before a frame

- **A loop starts from what Rahul approved; a film never does** (D-UX-469). For a loop that shows a tool’s pages, FILM1c is the base (D-UX-394). Bold builds on it and must beat it side by side, frame for frame, before Rahul sees it.
- **One idea, ours.** Your figures in, a bank-ready answer out. A reference is read for its reasons (`docs/design-reference/antigravity.md`, the jewellery map): say what its effect means for its product, then what the move would mean for ours. Apple's fan means "upgrade after upgrade"; a fan of our pages said only "it has more pages".
- **Plan it as motion at phone size,** a rough clip, never a sheet of stills. At 360 px wide the smallest figure that matters reads.

## 3. The frame

- **One focal thing, read in a glance.** Never a whole page shrunk: at 286 px an A4 page is 4 px grey lines the eye tries to read and fails. Show the paper's two or three strongest parts large (the verdict, the year bars, the total), cropped from the real thing.
- **Close, not cut.** Film the page at phone width, whole across; pull back only for where-am-I, and never past where the verdict reads.
- **A silent film narrates in words on screen,** one plain line a beat, held its letters ÷ 15 s plus 1 s.

## 4. The motion

- **Continuous and overlapping.** Nothing starts or stops on the same frame; the next begins before the last settles; parts trail and follow through. The swap happens at the peak of a move, hidden by it.
- **Never** hold-then-change, a cross-fade with two things see-through at once, nine screens in five seconds, or a dissolve that resets the eye. A slide or a pull-back carries the eye.
- **A hold is for the payoff** (about 3 s for a figure, 1.5 to 2 s for a loop's beat), and something still moves in it: the bars drawing, the glow settling.
- Eased on curves, along arcs; the camera is the only thing that moves the view.

## 5. The light

- Colour as soft gradients of several stops, never a flat tint at part opacity, which washes to chalky pastel.
- Where coloured layers overlap they deepen: multiply on light, screen on dark.
- Fast edges carry a little motion blur, as a camera shutter would: render sub-frames and average them in the studio.
- A paper sits on a soft contact shadow; a still glow round it says "this is the product".

## 6. The lines that do not bend

- Every figure on film is the engine's, for a fictional worked case with its test (rules 12 and 15); the render stops if one differs from the test or the paper.
- The voiceover Rahul gives is used as spoken: no word is re-voiced, dubbed or swapped, the name least of all (UX-121).
- Never the word "architect" (rule 21), in the film, its words or a paper it shows. No PAN, no GSTIN, nothing from Rahul's bank.

## 7. Before Rahul sees it

1. Ask what a top motion designer would add; make three variants and show the boldest (the studio's `bold-variants`). Rahul's notes are a floor.
2. Put it beside the reference and FILM1c: a strip every 0.1 s of each, and say why each effect of theirs works and what ours does instead.
3. Measure: the still share, `ffmpeg -i film.mp4 -vf "freezedetect=n=-60dB:d=0.25" -f null -` (sum the freezes over the length; HERO2's fan was 57%); no frame with two things see-through; the smallest figure at 360 px; nothing cut by the frame's edge, checked in motion, not only at rest.
4. Show it as a clip, with the strip.

## Where more is kept

- The studio: `references/film-lessons.md` (every lesson from the films Rahul showed us, D-TECH-106) and its skills `motion-craft`, `open-and-close`, `bold-variants`, which its hook makes a session load before editing a film.
- `docs/rows/FILM1.md`: how FILM1c was filmed (a paused clock stepped a frame at a time, `lib/render.mjs`) and each cut Rahul turned down, with why.
- `docs/lessons/rahul.md`: Rahul's own words on films.
