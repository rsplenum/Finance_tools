# The films

Video 1: the 60-second flagship demo, in two shapes from one set of scenes. A workspace of its own: nothing in `site/`, `engine/` or `worker/` imports it, and the root `npm test` and `npm run build` do not touch it.

```
npm run build               # in the repo's root, once: the captures come from the built site
cd video && npm install
npm run prepare:assets      # the real Kiran Packaging PDF, workbook and input cards, as pictures (about 15 s)
npm run render:both         # out/flagship-16x9.mp4 and out/flagship-9x16.mp4 (about 5 minutes each on 4 cores)
npm run contact-sheets      # preview/: six frames of each, and the phone's safe zone measured
```

- **Figures** are never typed in a scene. `prepare:assets` reads them from the tool, the PDF, the workbook and the engine, stops if any two differ, and writes `src/kiran.json`. When the worked example changes, run it again and render.
- **Voice**: record `scripts/voiceover-script.txt`, save it as `public/voiceover.mp3` or `.wav`, and render. The beats are found by the pauses between paragraphs; `VOICE_STARTS` in `src/timing.ts` sets them by hand.
- **Timing, captions and cues** all stand in `src/timing.ts`.
- **A render stops** on any page error or warning, a letter the loaded Inter does not hold, or a wrong frame count.
- Remotion is free for a person or a company of up to three; a larger company needs its licence (remotion.dev/license).
