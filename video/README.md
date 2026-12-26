# The films

Video 1: the 42-second product film (1,260 frames at 30 a second), in two shapes from one set of nine shots. A workspace of its own: nothing in `site/`, `engine/` or `worker/` imports it, and the root `npm test` and `npm run build` do not touch it.

```
npm run build               # in the repo's root, once: the pages filmed come from the built site
cd video && npm install
npm run prepare:assets      # the real Kiran Packaging PDF, workbook and Word copy as pictures, and every figure (about 30 s)
npm run render:both         # makes the sounds, then out/flagship-16x9.mp4 and out/flagship-9x16.mp4
npm run contact-sheets      # preview/: one frame of each of the nine shots, both shapes
npm run stills -- both 60 536   # single frames into out/stills while working
```

- **Shots** are `src/shots/1-ColdOpen.tsx` to `9-End.tsx`. A shot that needs another layout on a phone has its own there: no page is shrunk to fit.
- **Figures** are never typed in a shot. `prepare:assets` reads them from the tool, the PDF, the workbook and the engine, works them out a second way, stops if any two differ, and writes `src/kiran.json`. The slider in shot 4 passes through 58 cases, each worked by the engine; only the dots and bars between two of them are smoothed.
- **Timing and sound cues** stand in `src/timing.ts`; the phone's safe-zone guide is `DEBUG_SAFE_ZONE` there, off.
- **Sounds** are worked out from plain maths by `scripts/generate-sfx.mjs` into `public/sfx/` (not kept in git: every run gives the same bytes). The bed under the film sits at −22 dB.
- **Voice**: record `scripts/voiceover-script.txt`, save it as `public/voiceover.mp3`, and render. The sounds turn down under it by themselves.
- **A render stops** on any page error or warning, a letter the loaded Inter does not hold, a wrong frame count, a voice that runs past the end, or a silent or clipped sound.
- Remotion is free for a person or a company of up to three; a larger company needs its licence (remotion.dev/license).
