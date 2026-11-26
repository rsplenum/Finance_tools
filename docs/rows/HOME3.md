# HOME3: the home beside antigravity.google, the films on it, the typewriter fixed site-wide

Rahul, 26-11-2026 night: "start redesigning the home page as we discussed … Take inspiration from antigravity.google." "There is a flicker in the typewriter text animation, fix that." "Study the antigravity.google implementation, the pace, the speed and the text that they have used animation for … Do not overdo." Size L.

## The flicker: its cause, caught frame by frame

At 390 px, every painted frame of the CMA page's first second (Chromium's screencast), ink counted in the heading's box: on main the heading painted **whole at 52 to 123 ms**, vanished at 146 ms, then typed. The typewriter held the letters back only once its IntersectionObserver fired, a few frames after the first paint; on a quick scroll a heading could also paint whole for one frame (seen on home's "For a family that builds…" line, 5032 ms whole, 5048 ms held). `home3/flicker-before-after.png` shows both runs.

The fix, at the cause: global.css holds a typed line's ink from the first paint (`.js body[data-look='new'] [data-type]:not([data-typing])`, only where the browser has the Highlight API and motion is on), and write.ts hands it to the highlight in the same frame (`data-typing`). After: 0 ink until typing starts, then an even rise. The site check now records every frame of home's typed lines at 390 px and fails on any that paints whole before it types.

## What Antigravity types, and how fast (measured on their site, 26-11-2026, `npm run hosts` said open)

| What | Typed? | Timing |
|---|---|---|
| Hero h1 "Experience liftoff…" (51 letters) | Typed | Waits 1 s, then 2.2 s at an even pace (about 23 a second); caret goes 0.3 s after |
| The one statement sentence (105 letters) | Typed | About 2.1 s (about 50 a second); caret stays, blinking every 0.5 s |
| The "who it's for" card titles, the download heading | Typed | |
| Section h2s ("Built for developers"), feature titles, body, footer | **Still** | |
| Product, pricing, use-case pages | Their one hero line only | |

The recording beside antigravity.md shows the same: its headings and body stand still; only the code inside the product picture types.

**Ours now** (`site/src/write.ts`): only lines marked `data-type` type. Home: the hero headline, one statement sentence, the closing heading. Tools: the page heading in `ToolHead.astro` (project report, estimate, CMA). Every other heading and line on every page stands still (before: every h1, h2, h3 and the line under each, on every page). Pace: a line takes `letters × 42 ms`, between 0.6 and 2.1 s, at an even pace (it was eased, fast then slow); 0.3 s pause before a first screen's line (theirs is 1 s, waiting for their intro); the caret blinks twice and goes (theirs keeps blinking; ours rests by 5 s, WCAG 2.2.2). No typing under reduced motion, in print, or once focus is inside.

**Left for after EMPTY1:** the DSCR's heading is in `site/src/dscr/Worked.tsx` (line 261, not this row's file), so it now stands still. One attribute, `data-type` on that h1, makes it type like the other tools; left out tonight so as not to collide with EMPTY1.

## The home (from HOME2)

- Hero: about a full screen at 1440 (their 1.0), the headline in the book weight (450) with tight tracking, typed; HOME2's words kept.
- Stage: HERO1's film (`site/public/film/hero.mp4`, `.jpg`, `.webm`; words in `site/src/films/hero.json`) on a tinted panel, sized to fit the screen's height; until those files exist, the four sample papers on the ink desk as in HOME2. With the film, the papers move after the tools (their "uses" section).
- Statement (new, their section 3): "Every figure follows a written rule, with its source and date, so you can show the lender how you reached it." Typed. **For Rahul to confirm the words.**
- Tools: each row's picture on a tinted panel at every width; its own film where `site/public/film/<id>.mp4` and `.jpg` and `site/src/films/<id>.json` exist (the DSCR's words stay in `site/src/home/film.json`), else the page from its sample. `site/src/home/films.ts` reads this at build time, so films that land later show with no code change. Tested both ways (`tests/home-films.test.ts`, and a build with stand-in hero and report films: stage film, two rows filmed, two with pages, papers after the tools).
- Closing heading typed; the rest as HOME2.
- Length: 8.8 screens at 1440 (theirs about 9), 10.1 at 390.

## For the roll-up

- Decision to record (product shape): **only a page's lead line types** (home: hero, statement, closing; a tool: its heading), at Antigravity's pace; replaces "every heading writes itself" (D-8 point 2, D-UX-386's write layer). antigravity.md's jewellery row "Heading typed behind a gradient caret" should say so.
- GOTCHA: a typed line must be hidden by CSS from the first paint; hiding it from an IntersectionObserver callback paints it whole for a few frames first.
- HANDOFF: HOME3 done; next, `data-type` on the DSCR's h1 once EMPTY1 is in; Rahul to confirm the statement's words.
