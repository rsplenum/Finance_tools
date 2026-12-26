/**
 * The one timing manifest. Both shapes of the film read it, and so does the render script.
 *
 * Every scene is written in *film frames*: the silent cut's 1800 frames at 30 a second, with the beats where BEATS puts
 * them. When a voice is added, its beats fall at other seconds; `filmFrame` then stretches or squeezes each beat of the
 * picture to the voice's own beat, so scenes and captions follow the voice without a scene being touched.
 *
 * To add the voice: save it as public/voiceover.mp3 or public/voiceover.wav and render. `npm run render:both` finds the
 * four longest pauses near the beats and syncs to them. To set the seconds by hand, fill VOICE_STARTS.
 */
export const FPS = 30, TOTAL = 1800;

export const BEATS = [
  { id: 'hook', from: 0 },
  { id: 'friction', from: 150 },
  { id: 'instrument', from: 450 },
  { id: 'proof', from: 960 },
  { id: 'end', from: 1560 },
] as const;

/** The second at which the voice starts each beat, set by hand: [0, 5.2, 15.4, 32.1, 51.8]. Null: found by the render script, else the silent cut's. */
export const VOICE_STARTS: number[] | null = null;
export const SILENT_STARTS: number[] = BEATS.map((b) => b.from / FPS);

/** The film frame the picture shows at a frame of the video, given the second each beat starts at. */
export const filmFrame = (frame: number, starts: readonly number[]): number => {
  const real = [...starts.map((s) => s * FPS), TOTAL], film = [...BEATS.map((b) => b.from), TOTAL];
  for (let i = 0; i < BEATS.length; i++) if (frame < real[i + 1] || i === BEATS.length - 1) return film[i] + ((frame - real[i]) * (film[i + 1] - film[i])) / (real[i + 1] - real[i]);
  return frame;
};

/** A beat may be this many times shorter or longer than in the silent cut before the picture reads as hurried or stuck. */
export const checkStarts = (starts: readonly number[]): string | null => {
  if (starts.length !== BEATS.length || starts[0] !== 0) return `the voice needs ${BEATS.length} starts, the first of them 0`;
  const ends = [...starts.slice(1), TOTAL / FPS], held = [...SILENT_STARTS.slice(1), TOTAL / FPS];
  for (let i = 0; i < starts.length; i++) {
    const by = (ends[i] - starts[i]) / (held[i] - SILENT_STARTS[i]);
    if (!(by > 0.6 && by < 1.7)) return `beat "${BEATS[i].id}" would run at ${by.toFixed(2)} of its length: move its start, or record that part again`;
  }
  return null;
};

/** Captions: still, two lines at most. `wide` shows a beat's lines together; `tall` shows one part at a time. */
export interface Caption { from: number; to: number; lines: string[] }
const HOOK = ['A bank asks for a project report, CMA data, and DSCR —', 'and one small change breaks six Excel sheets.'];
const FRICTION = ['Templates break when a banker adjusts the moratorium.', 'Online portals demand your client’s phone number first.'];
const LIVE = ['Answer structured questions.', 'Every ratio against bank benchmarks updates live in your browser.'];
const PROOF = ['Print-ready PDF, editable Word for your letterhead, and formula-checked Excel.', 'Check the free preview before paying.'];
export const CAPTIONS: { wide: Caption[]; tall: Caption[] } = {
  wide: [
    { from: 0, to: 158, lines: HOOK },
    { from: 162, to: 446, lines: FRICTION },
    { from: 452, to: 952, lines: LIVE },
    { from: 958, to: 1546, lines: PROOF },
  ],
  tall: [
    { from: 0, to: 78, lines: ['A bank asks for a project report,', 'CMA data, and DSCR —'] },
    { from: 80, to: 158, lines: ['and one small change', 'breaks six Excel sheets.'] },
    { from: 162, to: 284, lines: ['Templates break when a banker', 'adjusts the moratorium.'] },
    { from: 287, to: 446, lines: ['Online portals demand your', 'client’s phone number first.'] },
    { from: 452, to: 650, lines: ['Answer structured questions.'] },
    { from: 654, to: 952, lines: ['Every ratio against bank benchmarks', 'updates live in your browser.'] },
    { from: 958, to: 1216, lines: ['Print-ready PDF, editable Word', 'for your letterhead,'] },
    { from: 1220, to: 1380, lines: ['and formula-checked Excel.'] },
    { from: 1384, to: 1546, lines: ['Check the free preview', 'before paying.'] },
  ],
};

/** Cues inside the beats, in film frames. */
export const CUES = {
  fan: [22, 96], leaveFan: [134, 186],
  sheetIn: [140, 184], edit: 206, broken: [214, 292], gate: [286, 318], part: [334, 404],
  ring: [466, 490, 516, 542, 580], loanTyped: 553, means: [588, 614], cardOut: [652, 700],
  ratios: [650, 700], months: [766, 790, 814, 868, 878, 888], ratiosOut: [946, 990],
  glance: [950, 988], turn1: [1052, 1092], turn2: [1148, 1188], turn3: [1222, 1254], cells: [1262, 1284, 1304],
  strip: [1318, 1366], privacy: [1392, 1424], stripOut: [1536, 1566],
  wordmark: [1564, 1604], url: [1584, 1622], line: [1602, 1640], done: 1770,
} as const;
