import cues from './cues.json';

/**
 * The one timing manifest. Every beat is a word of the voice, found in the take by scripts/analyze-audio.mjs, so a new
 * recording moves the whole film with it. Both shapes read this file.
 */
export const FPS = 30;
/** Frames before the voice starts, and after it ends. */
export const LEAD = 10, TAIL = 50;
/** Clean lower-third captions, on the vertical film only: Shorts and Reels are often watched with the sound off. */
export const SHOW_CAPTIONS = true;
/** Guides for the parts of a phone's screen an app covers (the bottom 20%, the right 15% lower down). Never on in a render. */
export const DEBUG_SAFE_ZONE = false;

export const frameOf = (seconds: number) => Math.round(LEAD + seconds * FPS);
export const TOTAL = frameOf(cues.length) + TAIL;
export const FILES = { voice: 'audio/voiceover.mp3', music: 'audio/music.mp3' };

export interface Said { text: string; from: number; to: number; words: { t: string; from: number; to: number }[] }
export const PHRASES: Said[] = cues.phrases.map((p) => ({ text: p.text, from: frameOf(p.from), to: frameOf(p.to), words: p.words.map((w) => ({ t: w.t, from: frameOf(w.from), to: frameOf(w.to) })) }));
/** The line that starts so, and the frame a word of it starts on: a script that no longer says it stops the film. */
const line = (start: string) => PHRASES.find((p) => p.text.startsWith(start)) ?? (() => { throw new Error(`the script has no line "${start}"`); })();
const word = (start: string, w: string) => (line(start).words.find((x) => x.t.toLowerCase().startsWith(w)) ?? (() => { throw new Error(`"${start}" has no word "${w}"`); })()).from;

/** Every beat of the film, by the words it lands on. */
export const T = {
  business: word('You built', 'solid'), seven: word('now the bank', 'seven'), reports: word('now the bank', 'reports'), reportsEnd: line('now the bank').to, monday: word('by Monday', 'monday'), mondayEnd: line('by Monday').to,
  change: line('You change').from, moratorium: word('You change', 'moratorium'), date: word('You change', 'date'), six: word('You change', 'six'), explode: word('You change', 'explode'), ref: line('REF').from, div: line('DIV').from, divEnd: line('DIV').to,
  hello: line('Say hello').from, name: word('Say hello', 'arthaganit'), nameEnd: line('Say hello').to,
  shift: line('Shift').from, shiftEnd: line('Shift').to, scale: line('Scale').from, scaleEnd: line('Scale').to, ratio: line('Every ratio').from, stress: word('Every ratio', 'stress'), all: word('Every ratio', 'all'), eighty: word('Every ratio', 'eighty'), allEnd: line('Every ratio').to, rebuilt: line('rebuilt').from, rebuiltEnd: line('rebuilt').to,
  docs: ['Project report', 'CMA', 'DSCR', 'Projections', 'Eligibility', 'Estimates', 'Schedules'].map((d) => line(d).from),
  matched: line('Matched').from, exact: word('Matched', 'exact'), rupee: word('Matched', 'rupee'), rupeeEnd: line('Matched').to,
  formulas: line('Three hundred').from, live: word('Three hundred', 'live'), formulasEnd: line('Three hundred').to, variance: line('Variance').from, zero: line('Zero').from, zeroEnd: line('Zero').to,
  pdf: line('Print-ready').from, excel: line('Formula-checked').from, word: line('Editable').from, letterhead: word('Editable', 'letterhead'), wordEnd: line('Editable').to,
  power: line('All that').from, powerEnd: line('All that').to, signup: line('No sign-up').from, otp: line('No OTP').from, quiet: line('Sitting').from, tab: word('Sitting', 'browser'), quietEnd: line('Sitting').to, dotcom: line('Arthaganit').from,
};

/** The music: its drop lands on "Say hello", under speech it sits low, in each pause of a third of a second or more it rises. */
export const MUSIC = { under: 0.18, open: 0.42, from: cues.music ? Math.max(0, Math.round(cues.music.drop * FPS) - T.hello) : 0 };
/** The one silence: from the last word about the files until "All that horsepower". */
export const HUSH = { from: T.wordEnd, to: T.power };
const LEVELS: [number, number][] = (() => {
  const out: [number, number][] = [[0, MUSIC.open]];
  PHRASES.forEach((p, i) => {
    const next = PHRASES[i + 1]?.from ?? TOTAL;
    if (p.from > out[out.length - 1][0]) out.push([Math.max(out[out.length - 1][0] + 1, p.from - 1), MUSIC.under]);
    if (next - p.to >= 10) out.push([p.to, MUSIC.under], [p.to + 5, MUSIC.open], [next - 6, MUSIC.open]);
  });
  return out.filter(([f], i) => i === 0 || f > out[i - 1][0]);
})();
export const musicAt = (f: number): number => {
  const i = LEVELS.findIndex(([at]) => at > f), [f0, a] = LEVELS[i < 0 ? LEVELS.length - 1 : i - 1], [f1, b] = LEVELS[i < 0 ? LEVELS.length - 1 : i], t = f1 > f0 ? (f - f0) / (f1 - f0) : 1, v = a + (b - a) * t * t * (3 - 2 * t);
  /* out at the hush in four frames, back low under the last lines, and away over the last second */
  const hush = f < HUSH.from ? 1 : f < HUSH.to ? Math.max(0, 1 - (f - HUSH.from) / 4) : Math.min(1, 0.7 + 0.3 * Math.max(0, (f - T.quietEnd) / 14)) * Math.min(1, (f - HUSH.to) / 10);
  return v * hush * Math.min(1, Math.max(0, (TOTAL - 2 - f) / 32)) * Math.min(1, (f + 3) / 8);
};
