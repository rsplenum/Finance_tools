import { detents } from './scrub';

/** The one timing manifest: the nine shots, the sounds and the voice. Both shapes of the film read it. */
export const FPS = 30, TOTAL = 1260;

/** Guides for the parts of a phone's screen an app covers (the bottom 20%, the right 15% lower down). Never on in a render. */
export const DEBUG_SAFE_ZONE = false;

export const SHOTS = [
  { id: '1-ColdOpen', from: 0, to: 105 },
  { id: '2-Suite', from: 105, to: 240 },
  { id: '3-Pain', from: 240, to: 345 },
  { id: '4-Cockpit', from: 345, to: 600 },
  { id: '5-Flyover', from: 600, to: 825 },
  { id: '6-Formulas', from: 825, to: 990 },
  { id: '7-Files', from: 990, to: 1095 },
  { id: '8-Trust', from: 1095, to: 1170 },
  { id: '9-End', from: 1170, to: 1260 },
] as const;
const at = (n: number) => SHOTS[n - 1].from;

/**
 * The voice. Record scripts/voiceover-script.txt, save it as public/voiceover.mp3 and render: it is found by itself and
 * plays from `from`, with the sounds turned down to `duck` of their level under it. Nothing in the picture moves for it,
 * so the recording must fit the 42 seconds; the render stops when it runs past the end.
 */
export const VOICE = { file: 'voiceover.mp3', from: 6, duck: 0.45 };

/** Every sound: its stem in public/sfx (made by scripts/generate-sfx.mjs), the film frame it starts on, and its level. */
export interface Cue { stem: string; at: number; level: number }
export const CUES: Cue[] = [
  { stem: 'pulse', at: 0, level: 1 },
  /* a soft low thump under each change of ground, dark or light */
  ...[1, 2, 6, 7, 8, 9].map((n) => ({ stem: 'thump', at: at(n), level: 0.85 })),
  { stem: 'hit', at: at(1) + 4, level: 0.5 }, { stem: 'hit', at: at(1) + 50, level: 0.6 },
  { stem: 'whoosh', at: at(2) + 4, level: 0.55 }, { stem: 'whoosh', at: at(2) + 124, level: 0.6 },
  { stem: 'cascade', at: at(3) + 20, level: 0.5 }, { stem: 'whoosh', at: at(3) + 44, level: 0.6 }, { stem: 'thump', at: at(3) + 49, level: 0.8 },
  { stem: 'whoosh', at: at(4), level: 0.35 },
  ...detents.map((f) => ({ stem: 'tick', at: at(4) + f, level: 0.42 })),
  { stem: 'whoosh', at: at(4) + 240, level: 0.6 },
  { stem: 'tick', at: at(5) + 30, level: 0.5 }, { stem: 'tick', at: at(5) + 36, level: 0.5 },
  { stem: 'paper', at: at(5) + 74, level: 0.55 }, { stem: 'paper', at: at(5) + 146, level: 0.75 },
  ...[56, 63, 70, 77, 84].map((f) => ({ stem: 'tick', at: at(6) + f, level: 0.42 })),
  { stem: 'hit', at: at(6) + 88, level: 0.6 }, { stem: 'chime', at: at(6) + 89, level: 0.8 },
  ...[4, 11, 18].map((f) => ({ stem: 'paper', at: at(7) + f, level: 0.5 })),
  ...[2, 22, 42].map((f) => ({ stem: 'hit', at: at(8) + f, level: 0.8 })),
  { stem: 'chime', at: at(9) + 14, level: 0.45 },
];
