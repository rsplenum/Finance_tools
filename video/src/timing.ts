import cues from './cues.json';

/**
 * The one timing manifest. Every beat is a word of the voice, found in the take by scripts/analyze-audio.mjs, so a new
 * recording moves the whole film with it. Both shapes read this file.
 */
export const FPS = 30;
/** Frames before the voice starts, and after it ends. */
export const LEAD = 10, TAIL = 50;
/** Off in both films: Shorts, Reels and LinkedIn lay their own captions over a clean picture. On, the vertical film gets small light words 14% up from its foot; nothing else in the picture moves. */
export const SHOW_CAPTIONS: boolean = false;
/** Guides for the parts of a phone's screen an app covers (the bottom 20%, the right 15% lower down). Never on in a render. */
export const DEBUG_SAFE_ZONE = false;

export const frameOf = (seconds: number) => Math.round(LEAD + seconds * FPS);
export const TOTAL = frameOf(cues.length) + TAIL;
export const FILES = { voice: 'audio/voiceover_v2.mp3', music: 'audio/music_v2_edit.wav' };

export interface Said { text: string; from: number; to: number; words: { t: string; from: number; to: number }[] }
export const PHRASES: Said[] = cues.phrases.map((p) => ({ text: p.text, from: frameOf(p.from), to: frameOf(p.to), words: p.words.map((w) => ({ t: w.t, from: frameOf(w.from), to: frameOf(w.to) })) }));
/** The line that starts so, and the frame a word of it starts on: a script that no longer says it stops the film. */
const line = (start: string) => PHRASES.find((p) => p.text.startsWith(start)) ?? (() => { throw new Error(`the script has no line "${start}"`); })();
const word = (start: string, w: string) => (line(start).words.find((x) => x.t.toLowerCase().startsWith(w)) ?? (() => { throw new Error(`"${start}" has no word "${w}"`); })()).from;

/** Every beat of the film, by the words it lands on. */
const at = (start: string) => (w: string) => word(start, w);
const we = at('We make financial'), file = at('A bank-ready'), first = at('cash flow'), few = at('We make these'), ask = at('by asking'), any = at('Any tool'), hard = at('The hard'), comply = at('that comply'), engine = at('Our engine'), raises = at('and raises'), need = at('Need'), costs = at('costs'), even = at('Even the'), every = at('Every projected'), count = at('Three hundred'), print = at('Print-ready'), excel = at('formula-checked'), doc = at('and a Word'), sign = at('Sign in'), last = at('Try a free');
export const T = {
  we: we('we'), financial: we('financial'), reports: we('reports'), banks: we('banks'), sanction: we('sanction'), loanEnd: line('We make financial').to,
  file: file('a'), one: file('one'), seven: file('seven'), partsWord: file('parts'),
  parts: [first('cash'), first('ratios'), first('projections'), line('CMA').from, line('schedules').from, line('eligibility').from, word('eligibility', 'estimates')], partsEnd: line('eligibility').to,
  make: few('we'), minutes: few('minutes'), asking: ask('asking'), few: ask('few'), questions: ask('questions'), questionsEnd: line('by asking').to,
  any: any('any'), emi: any('emi'), hard: hard('the'), projected: hard('projected'), financials: hard('financials'), comply: comply('comply'), bank: comply('bank'), benchmarks: comply('benchmarks'), benchmarksEnd: line('that comply').to,
  engine: engine('our'), analyses: engine('analyses'), information: engine('information'), set: engine('set'), real: engine('real'), engineEnd: line('Our engine').to, raises: raises('raises'), queries: raises('queries'), anything: raises('anything'), unviable: raises('unviable'), unviableEnd: line('and raises').to,
  need: need('need'), numbers: need('numbers'), work: need('work'), tune: line('Fine-tune').from, loan: word('Fine-tune', 'loan'), costs: costs('costs'), timelines: costs('timelines'), sliders: costs('sliders'), slidersEnd: line('costs').to,
  even: even('even'), level: even('benchmarks'), set2: even('set'), requirement: even('requirement'), requirementEnd: line('Even the').to,
  every: every('every'), statement: every('statement'), ratio: every('ratio'), three: every('three-case'), sensitivity: every('sensitivity'), together: every('together'), togetherEnd: line('Every projected').to,
  count: count('three'), live: count('live'), formulas: count('formulas'), excelWord: count('excel'), countEnd: line('Three hundred').to, variance: line('Variance').from, zero: line('zero').from, zeroEnd: line('zero').to,
  pdf: print('print-ready'), excel: excel('formula-checked'), word: doc('word'), letterhead: doc('letterhead'), wordEnd: line('and a Word').to,
  signup: line('No sign-up').from, signupEnd: line('No sign-up').to, signin: sign('sign'), save: sign('save'), signinEnd: line('Sign in').to,
  close: last('try'), preview: last('preview'), dot: last('dot'), closeEnd: line('Try a free').to,
};

/** The music's levels: a bed well under speech, up in the breath between two thoughts (half a second or more). It never rises after the last word: it dies away there over one second. The edit is cut to the film, with its vocal pocket (scripts/analyze-audio.mjs). */
export const MUSIC = { under: 0.09, open: 0.26 };
const BREATH = 14, RISE = 7, FALL = 7;
const LEVELS: [number, number][] = (() => {
  const out: [number, number][] = [[0, MUSIC.open]];
  PHRASES.forEach((p, i) => {
    const next = PHRASES[i + 1]?.from ?? p.to;
    if (i === 0) out.push([Math.max(1, p.from - FALL), MUSIC.open], [p.from, MUSIC.under]);
    if (next - p.to >= BREATH) out.push([p.to, MUSIC.under], [p.to + RISE, MUSIC.open], [next - FALL, MUSIC.open], [next, MUSIC.under]);
  });
  return out.filter(([f], i) => f < TOTAL && (i === 0 || f > out[i - 1][0]));
})();
/** The way out: one second from the end of "arthaganit.com", falling by the same share each frame (40 dB over the second), then silence. */
const FADE = FPS, fade = (f: number) => { const t = Math.min(1, Math.max(0, (f - T.closeEnd) / FADE)); return (10 ** (-2 * t) - 0.01) / 0.99; };
export const musicAt = (f: number): number => {
  const i = LEVELS.findIndex(([x]) => x > f), [f0, a] = LEVELS[i < 0 ? LEVELS.length - 1 : i - 1], [f1, b] = LEVELS[i < 0 ? LEVELS.length - 1 : i], t = f1 > f0 ? (f - f0) / (f1 - f0) : 1, v = a + (b - a) * t * t * (3 - 2 * t);
  return v * fade(f) * Math.min(1, (f + 3) / 8);
};
