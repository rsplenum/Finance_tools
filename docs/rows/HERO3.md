# HERO3: the hero film, at a new level

**Size L, high.** Rahul, 28-11-2026: "We need to upgrade the hero film to whole another level. The apple video
analysis and what we are missing in production quality. I can't do it in another software, you are all I have. I saw
some video great designs on getdesign.md, can we take inspiration from that."

## What it is

The loop that opens the home's hero, under "Know your loan before the bank does", in place of HERO2's fan
(`site/src/home/Fan.astro`): 10 to 14 s, silent, a seamless loop, rendered frame by frame in rsplenum/video-studio
(`videos/hero-loop/`, `films/hero-loop/`) and shipped as MP4 (H.264) and WebM, about 1 MB each, for light and dark, each
on the page's exact background; poster first, the video after the page loads; Pause in real HTML; the poster alone under
reduced motion; the four sample papers' links beside it in real HTML. HOME5 holds: the loop opens the hero, the 31 s film
plays on a tap further down. HERO2b (the four papers, made as a film) is folded in here.

One idea: your figures in, a bank-ready answer out. Every figure on film is the engine's, for the home's fictional DSCR
sample (Example Traders, `SAMPLE_DSCR_CASE` in `site/src/home/samples.ts`), exported by `scripts/hero-figures.mjs`; the
studio's render stops if a figure on screen is not in that export (rules 12, 15).

## The plan

1. Three concepts from three makers who never see each other (the person, the object, the form), each a rough moving
   clip at phone size (360 x 450), from one brief (`films/hero-loop/brief.md` in the studio).
2. A reviewer who made none of them judges all three and may reject all three.
3. The story, the world and an animatic, reviewed again.
4. Production: sub-frame motion blur, multi-stop light, multiply on light and screen on dark, a contact shadow.
5. Three variants; the boldest shown. Measured (film-craft section 7): the still share under 20%, never two things
   see-through at once, the smallest figure read at 360 px, nothing cut by the frame in motion, a strip every 0.1 s
   beside FILM1c and the review's Apple frames.

Each stage's clips go on the PR.

## For Rahul

- **The greenlight.** The studio's film gate asks for `films/<name>/GREENLIGHT.md` with your words. This lane's
  `GREENLIGHT.md` quotes your words of 28-11-2026 above, relayed by the orchestrator with your word for the whole lane,
  and the reviewer's choice of concept; it is not a separate yes from you on the chosen concept. If you want to pick
  among the three concepts yourself, say so on the PR and the pick is a flag, not a rebuild.

## Where it stopped (paused by the orchestrator, 28-11-2026, 05:25 UTC)

Done, on `hero3` in both repos (studio PR rsplenum/video-studio#26):

- **The brief, the facts and the rig** in the studio: `films/hero-loop/brief.md`; `films/hero-loop/facts.json` (from
  `scripts/hero-figures.mjs` here); `videos/hero-loop/clip.mjs`, which films a scene's `render(t)` frame by frame with
  motion blur from averaged sub-frames and stops on any figure not in facts.json (tested: 1.37 stops it);
  `videos/hero-loop/film.mjs`, which renders light and dark, MP4 and WebM at about 1 MB each, the poster, and measures the
  still share and the seam (written, not yet run).
- **Stage 1, three concepts**, in `films/hero-loop/concepts/` with a side-by-side GIF, posted on the studio PR:
  A, the person (the owner's sums on the back of an envelope; turned over, it is addressed to Example Bank and the answer
  slides out), 12.0 s, 2.5% still; B, the object (figures pressed into the back of one sheet, the answer raised on its
  face), 10.8 s, 0% still; C, the form (four answers as ribbons of light poured into nine years that clear 1.25),
  10.0 s, 12.7% still.
- **The site, work in progress**: `site/src/home/Loop.astro` and `loop.ts` take the fan's place on home (poster first,
  the film after load, Pause, the poster under reduced motion, the four sample papers as links under it); `Fan.astro`
  and `fan.ts` are removed; `docs/twins.json` moves their rows to the loop; `HERO_FILM` is 'open' (HOME5: the 31 s film
  under the loop, on a tap). The film's files `site/public/film/hero-loop-{light,dark}.{mp4,webm,jpg}` are not made yet,
  so home shows empty posters until production. This commit went without `npm run ship`'s checks (the pause asked for a
  push at once); run `npm run ship` on the next commit.

Next, in order:

1. Stage 2: a fresh reviewer (the studio's `creative-reviewer`) on the three concepts; it was started and stopped by
   the pause. Its prompt: the brief, facts, film-lessons, the three skills, the three folders; produce, develop or
   reject each; name one or none.
2. Stage 3: the story, the world and an animatic of the chosen concept, reviewed again; post on the studio PR.
3. Write `films/hero-loop/GREENLIGHT.md` on the basis in "For Rahul" above.
4. Stage 4: the production scene at 432 x 540 CSS px (864 x 1080), light and dark, then
   `node videos/hero-loop/film.mjs <scene> --site ../Finance_tools/site/public/film`.
5. Stage 5: three variants, the boldest shown; the measures and a strip every 0.1 s beside FILM1c and the review's
   Apple frames.
6. On the site: the screen-reader lines in `Loop.astro` worded to the chosen film (from the engine, not typed); a site
   check that the six files are served; walk 390 and 1440 px, light and dark; `npm run ship`; the PR ready when green.
