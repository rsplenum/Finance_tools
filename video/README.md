# The films

Every film home has had, and which one it shows: `VERSIONS.md`.

**Version 9 of the home’s film** is `src/dots/`: “The works”, in version 7’s language with far more drawn in it. One red dot goes from the street at night into a building cut open, through nine rooms that each work one thing the voice names, and out to the bank in the morning. The same folder is our **template** for later films, clips and pictures: what it can do, every drawing in it and how to start one are in `TEMPLATE.md`.

```
node scripts/dots.mjs look works <folder> 5.1,33.0 --w 800                       # single moments, in seconds, while working
node scripts/dots.mjs film works <folder> --sound ../site/public/film/v7/arthaganit.mp4 --as arthaganit   # the whole film, about 7 minutes
```

**Version 8 of the home’s film, kept and not finished,** is `src/page/`: “The blank page”, a sheet of paper in a handmade paper-and-clay world that wants to be read by the bank. `shots.ts` is the whole film in order: each shot’s picture or moving shot, its time, and the words we set over it. `Page.tsx` cuts them together and sets every word as cut-out letters, 12 steps a second like the puppet. The pictures (`public/page/`) are made by a picture model from our own description of the hero and the set: no name, figure or case ever goes into a description, and nothing readable is asked for. Every word, figure and report page on screen is set by our own code.

```
node scripts/page-film.mjs look 5.1,33.0      # single moments, in seconds, into out/page/
node scripts/page-film.mjs cut                # the whole cut with the site’s own sound, into out/page/cut.mp4
```

**“The run”** (`src/run/`), a red ball through a house of built rooms, was set aside before it was filmed.

**Version 7 of the home’s film** is `src/dot/`: one dot, in flat colour. A dot is an amount: a ratio is a disc and the bank’s minimum a ring round it, so a figure passes when its disc fills the ring, and areas, never widths, carry the sizes. Each scene opens out of a dot of the one before. `kit.ts` holds the drawing helpers, `film.ts` the ten scenes, on a plain 2D canvas. Each frame is worked out from its own time and averaged over the shutter, but a running figure is read once a frame, so its digits never ghost. The figures are read from `src/kiran.json`, never typed.

```
node scripts/dot-look.mjs <new folder> 5.1,33.0 --w 800 --passes 8       # single moments, in seconds, while working
node scripts/dot-film.mjs                                                 # the whole film into site/public/film/v7/, 60 frames a second (30 for phones)
```

**Version 6 of the home’s film** is `src/sun/`: one day, from first light to night, at an observatory built of the reports. A ratio is the shadow a ledge throws on a wall, and the bank’s minimum is a brass line across it, so a figure passes when its shadow crosses the line. Every ledge is cut to its own figure ÷ its own minimum, so one line serves them all. `engine.ts` is the light and the camera, `kit.ts` the parts, `sets.ts` the eleven places, `film.ts` the cut. Each frame is worked out from its own time. The figures are read from `src/kiran.json`, never typed.

```
node scripts/sun-look.mjs <new folder> 5.1,33.0 --w 800 --passes 8       # single moments, in seconds, while working
node scripts/sun-film.mjs                                                 # the whole film into site/public/film/v6/ (it goes on where it stopped)
```

Video 1: the 66-second product film (1,991 frames at 30 a second), in two shapes and three acts, on warm paper and deep navy in turn. One file of reports keeps changing: a dossier, a tray of seven parts, five questions, four projected statements, the engine’s rule check, the live cockpit, a loupe on two equal totals, the formula bar, three files (a folio on the wide film, a deck of whole pages on the tall one), one browser tab. The voice sets every cue. A workspace of its own: nothing in `site/`, `engine/` or `worker/` imports it, and the root `npm test` and `npm run build` do not touch it.

```
npm run build               # in the repo's root, once: the pages filmed come from the built site
cd video && npm install
npm run prepare:assets      # the real Kiran Packaging PDF, workbook and Word copy as pictures, and every figure (about 30 s)
npm run render:both         # reads the voice, makes the sounds, then out/flagship-16x9.mp4 and out/flagship-9x16.mp4
npm test                    # Kiran's sums add up, and no act types a rupee figure
npm run contact-sheets      # preview/: twelve frames of each film
npm run stills -- both 60 536                  # single frames into out/stills while working
node scripts/strip.mjs vertical 1186 1220 2    # a run of small frames in one picture: how a handover moves
node scripts/odd-frames.mjs out/flagship-16x9.mp4   # frames the browser may have drawn badly (the render runs it too)
```

- **Voice and music**: put them at `public/audio/voiceover_v2.mp3` and `public/audio/music_v2.mp3`. They stay out of git, since this repository is public and the music has its own licence. `npm run analyze` (the render runs it when either file changes) finds each line of `scripts/voiceover-script.txt` in the take by its silences and each word by Whisper on this machine, and writes `src/cues.json`. With no voice file the film falls back to the script at a steady 64 seconds and says so.
- **Timing** is in `src/timing.ts`: `T` names each spoken word's frame, `musicAt` holds the music at 0.09 under speech and lifts it to 0.26 in the breath between two thoughts, and fades it out over one second after “arthaganit.com”; `analyze-audio.mjs` takes 3.5 dB out of the music around 2,200 Hz and 2.5 dB off its top, so the voice stays in front. `SHOW_CAPTIONS` is off: both films are clean, for the captions each platform lays over them. On, it adds small light words 14% up from the vertical film's foot and moves nothing else; `DEBUG_SAFE_ZONE` shows the parts of the screen that a social app covers.
- **Acts** are `src/acts/1-Dossier.tsx` to `8-Tab.tsx`, on one global clock. An act hands over by matching the hero's place and size at the peak of a move, never by a dissolve; a change of ground opens in a circle over the scene that is still there (`Reveal`).
- **The mark** is `src/brand/Logo.tsx`, in three themes (`light`, `dark`, `deboss`), with the same shape as a file at `public/assets/arthaganit-logo.svg`. That folder is ignored by git, so add a changed file with `git add -f`.
- **Figures** are never typed in an act. `prepare:assets` reads them from the tool, the PDF, the workbook and the engine, works them out a second way, stops if any two differ, and writes `src/kiran.json`. The sliders and the benchmark pass through 37 cases, each worked by the engine; only the values between two of them are smoothed. Every act takes its figures from `src/kiran.ts`, which stops the film if a sum does not add up (`src/reconcile.ts`: outlay = term loan + promoter's contribution, and eight more).
- **Small sounds** are worked out from plain maths by `scripts/generate-sfx.mjs` into `public/sfx/` (not kept in git: every run gives the same bytes), and placed in `src/Sound.tsx`.
- **A render stops** on any page error or warning, a letter the loaded Inter does not hold, a wrong frame count, or a silent or clipped sound. The sound is brought to −14 LUFS at the end.
- **Every film is drawn twice** and the two are compared, since now and then the browser leaves a panel out of a frame. A frame that is wrong is drawn again and put in its place (`scripts/mend.mjs`). `node scripts/render.mjs landscape --sound` keeps the pictures in `out/`, lays the sound again and does the same check.
- Remotion is free for a person or a company of up to three; a larger company needs its licence (remotion.dev/license).
