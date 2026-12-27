# The films

Video 1: the 49-second product film (1,468 frames at 30 a second), in two shapes. One sheet is on screen from the first frame to the last and keeps changing: page, spreadsheet, browser, cockpit, papers, formula bar, folio, browser tab. The voice sets every cue. A workspace of its own: nothing in `site/`, `engine/` or `worker/` imports it, and the root `npm test` and `npm run build` do not touch it.

```
npm run build               # in the repo's root, once: the pages filmed come from the built site
cd video && npm install
npm run prepare:assets      # the real Kiran Packaging PDF, workbook and Word copy as pictures, and every figure (about 30 s)
npm run render:both         # reads the voice, makes the sounds, then out/flagship-16x9.mp4 and out/flagship-9x16.mp4
npm run contact-sheets      # preview/: nine frames of each film
npm run stills -- both 60 536                  # single frames into out/stills while working
node scripts/strip.mjs vertical 1186 1220 2    # a run of small frames in one picture: how a handover moves
node scripts/odd-frames.mjs out/flagship-16x9.mp4   # frames the browser may have drawn badly (the render runs it too)
```

- **Voice and music**: put them at `public/audio/voiceover.mp3` and `public/audio/music.mp3`. They stay out of git, since this repository is public and the music has its own licence. `npm run analyze` (the render runs it when either file changes) finds each line of `scripts/voiceover-script.txt` in the take by its silences and each word by Whisper on this machine, and writes `src/cues.json`. With no voice file the film falls back to the script at a steady 45 seconds and says so.
- **Timing** is in `src/timing.ts`: `T` names each spoken word's frame, `musicAt` turns the music down under speech. `SHOW_CAPTIONS` shows the lower-third captions on the vertical film; `DEBUG_SAFE_ZONE` shows the parts of the screen that a social app covers.
- **Acts** are `src/acts/1-Monday.tsx` to `8-Tab.tsx`, on one global clock. An act hands over by matching the hero's place and size at the peak of a move, never by a dissolve.
- **Figures** are never typed in an act. `prepare:assets` reads them from the tool, the PDF, the workbook and the engine, works them out a second way, stops if any two differ, and writes `src/kiran.json`. The slider passes through 58 cases, each worked by the engine; only the values between two of them are smoothed.
- **Small sounds** are worked out from plain maths by `scripts/generate-sfx.mjs` into `public/sfx/` (not kept in git: every run gives the same bytes), and placed in `src/Sound.tsx`.
- **A render stops** on any page error or warning, a letter the loaded Inter does not hold, a wrong frame count, or a silent or clipped sound. The sound is brought to −14 LUFS at the end.
- Remotion is free for a person or a company of up to three; a larger company needs its licence (remotion.dev/license).
