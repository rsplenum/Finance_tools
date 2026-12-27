/**
 * Reads the two sound files and writes src/cues.json, which every shot, snap and sound in the film is timed from.
 *
 *   npm run analyze        (the render runs it too, when either file has changed)
 *
 * The voice: ffmpeg finds the silences; there must be one stretch of speech for each line of voiceover-script.txt.
 * Inside a line, each word is placed by Whisper (on this machine, no upload) and stretched to the line's true start and
 * end, since Whisper alone runs a quarter of a second late; with no Whisper, by the length of its letters.
 * The music: its bar, its brass and its bass breakdown, then one cut of it on bar lines to fit the film's three acts
 * (public/audio/music_v2_edit.wav, made again whenever it is missing).
 * With no voice file the film falls back to the script at a steady reading pace, 64 seconds, and says so in one line.
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HERE = fileURLToPath(new URL('../', import.meta.url)), VOICE = `${HERE}public/audio/voiceover_v2.mp3`, MUSIC = `${HERE}public/audio/music_v2.mp3`, EDIT = `${HERE}public/audio/music_v2_edit.wav`, CUES = `${HERE}src/cues.json`;
const SCRIPT = `${HERE}scripts/voiceover-script.txt`, LENGTH = 64.4;
const r3 = (x) => Math.round(x * 1000) / 1000, sha = (f) => (existsSync(f) ? createHash('sha256').update(readFileSync(f)).digest('hex').slice(0, 16) : '');
const ff = (cmd, args) => { const r = spawnSync(cmd, args, { maxBuffer: 1 << 28 }); if (r.error || r.status) throw new Error(`${cmd}: ${r.error?.message ?? String(r.stderr).slice(-300)}`); return r; };
const seconds = (f) => Number(String(ff('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).stdout));
const samples = (f, rate, af) => { const raw = ff('ffmpeg', ['-v', 'error', '-i', f, ...(af ? ['-af', af] : []), '-ar', `${rate}`, '-ac', '1', '-f', 'f32le', '-']).stdout; return new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)); };
/** The lines of the script, each with whether a blank line comes before it. */
const lines = () => readFileSync(SCRIPT, 'utf8').split('\n').filter((l) => !l.startsWith('#')).reduce((out, l) => { if (l.trim()) out.push({ text: l.trim(), gap: out.open ?? false }), (out.open = false); else out.open = true; return out; }, []);
const letters = (w) => w.replace(/[^a-z0-9]/gi, '').length + 1.5;
const byLetters = (text, from, to) => { const words = text.split(' '), all = words.reduce((s, w) => s + letters(w), 0); let t = from; return words.map((w) => { const d = ((to - from) * letters(w)) / all, x = { t: w, from: r3(t), to: r3(t + d) }; t += d; return x; }); };

/** The stretches of speech between silences of `d` seconds under `noise` dB. */
const speech = (noise, d, end) => {
  const log = String(ff('ffmpeg', ['-hide_banner', '-nostats', '-i', VOICE, '-af', `silencedetect=noise=${noise}dB:d=${d}`, '-f', 'null', '-']).stderr), out = []; let from = 0;
  for (const [, kind, at] of log.matchAll(/silence_(start|end): (-?[\d.]+)/g)) if (kind === 'end') from = Number(at); else if (Number(at) - from > 0.08) out.push([Math.max(0, from), Number(at)]);
  if (end - from > 0.08 && !(log.lastIndexOf('silence_start') > log.lastIndexOf('silence_end'))) out.push([from, end]);
  return out;
};
const inLines = (count, end) => { for (const noise of [-38, -42, -34, -30, -46]) for (let d = 0.12; d < 0.36; d += 0.01) { const s = speech(noise, d.toFixed(2), end); if (s.length === count) return { s, noise, d: r3(d) }; } };

const heardBy = async () => {
  try {
    const { pipeline, env } = await import('@huggingface/transformers'); env.cacheDir = `${HERE}.whisper`;
    const hear = await pipeline('automatic-speech-recognition', 'onnx-community/whisper-small.en_timestamped', { dtype: 'q8' });
    return (await hear(samples(VOICE, 16000), { return_timestamps: 'word', chunk_length_s: 30, stride_length_s: 5 })).chunks.map((c) => ({ t: c.text.trim(), from: c.timestamp[0], to: c.timestamp[1] ?? c.timestamp[0] + 0.3 }));
  } catch (e) { console.log(`analyze-audio: no Whisper (${String(e.message).split('\n')[0].slice(0, 90)}), words placed by their letters`); return []; }
};
const NUMBERS = { 84: 'eightyfour', 387: 'three' }, plain = (w) => { const p = w.toLowerCase().replace(/[^a-z0-9]/g, ''); return NUMBERS[p] ?? p; };
/** Each word of a line at its place: the ones Whisper heard are stretched to the line's own start and end, the rest fall between. */
const place = (text, from, to, heard) => {
  const near = heard.filter((h) => h.to > from - 0.05 && h.from < to + 0.3 && (h.from + h.to) / 2 - 0.2 > from - 0.12 && (h.from + h.to) / 2 - 0.2 < to + 0.12), out = byLetters(text, from, to);
  if (near.length < 2) return out;
  const a = near[0].from, b = near.at(-1).to, map = (t) => from + ((Math.min(b, Math.max(a, t)) - a) / (b - a)) * (to - from), pins = [[0, from]]; let n = 0;
  out.forEach((w, i) => { const at = near.findIndex((h, j) => j >= n && plain(h.t) === plain(w.t)); if (i && at > 0) { pins.push([i, map(near[at].from)]); n = at + 1; } });
  pins.push([out.length, to]);
  for (let k = 1; k < pins.length; k++) { const [i0, t0] = pins[k - 1], [i1, t1] = pins[k]; byLetters(out.slice(i0, i1).map((w) => w.t).join(' '), t0, t1).forEach((w, j) => { out[i0 + j] = w; }); }
  return out;
};
/**
 * The track's own shape: the length of a bar, found where the sound best repeats itself four bars on, and the eight-bar
 * blocks where the brass comes in, drops out for the bass and comes back.
 */
const shapeOf = (file) => {
  const R = 11025, x = samples(file, R), like = (a, lag, n) => { let s = 0, p = 0, q = 0; for (let i = 0; i < n; i++) { const u = x[a + i], v = x[a + lag + i] ?? 0; s += u * v; p += u * u; q += v * v; } return s / Math.sqrt(p * q + 1e-9); };
  let best = [-1, 0]; for (let lag = Math.round(7.4 * R); lag < 9 * R; lag++) { const r = like(Math.round(4 * R), lag, 2 * R); if (r > best[0]) best = [r, lag]; }
  /* the first pass finds the repeat; the second, over a long stretch, its exact length */
  const near = best[1]; best = [-1, near]; for (let lag = near - 40; lag <= near + 40; lag++) { const r = like(Math.round(4 * R), lag, 6 * R); if (r > best[0]) best = [r, lag]; }
  const bar = best[1] / 4 / R, high = samples(file, R, 'highpass=f=400'), loud = (k) => { let s = 0; const from = Math.round(k * 8 * bar * R), n = Math.round(7 * bar * R); for (let i = from; i < from + n; i++) s += (high[i] ?? 0) ** 2; return 10 * Math.log10(s / n + 1e-9); };
  const e = Array.from({ length: Math.floor(x.length / R / bar / 8) }, (_, k) => loud(k)), rise = (from) => { for (let k = from; k < e.length; k++) if (e[k] - e[k - 1] > 4) return k; }, fall = (from) => { for (let k = from; k < e.length; k++) if (e[k - 1] - e[k] > 4) return k; };
  const brass = rise(1), bass = fall(brass + 1), back = rise(bass + 1); if (!brass || !bass || !back) throw new Error(`the track is not intro, brass, breakdown, brass: ${e.map((v) => v.toFixed(1))}`);
  return { bar: Math.round(bar * 1e5) / 1e5, brass: brass * 8, bass: bass * 8, back: back * 8, like: (a, b) => like(Math.round((a - 0.5) * bar * R), Math.round((b - a) * bar * R), Math.round(bar * R)) };
};
/**
 * The track cut to the film, every join on a bar line: the bass intro (its middle first, then from its first full bar) under Act I, the brass in on the
 * first word of Act II, two bars of the groove played twice so that its breakdown falls in the breath before Act III,
 * which then plays on under the last words, for src/timing.ts to fade: the track's own last beat, a horn, is left out. One file, exact to the sample; it stays out of git with the rest.
 */
const LEAD = 1 / 3, TAIL = 5 / 3;
/** The bed only: a dip where consonants are heard and a little off the top, so the brass keeps its beat and leaves the words alone. */
/** The way out: one second from the end of the last word, falling by the same share each moment (20 dB over the second), then silence. Kept in the file, not in the film's volume, whose small steps are rounded. */
const WAY_OUT = (end) => `if(lt(t,${end.toFixed(4)}),1,max(0,(pow(10,-(t-${end.toFixed(4)}))-0.1)/0.9))`;
const POCKET = 'equalizer=f=2200:t=q:w=1.0:g=-3.5,highshelf=f=6000:g=-2.5';
const cutMusic = (m, phrases, length) => {
  const at = (start) => phrases.find((p) => p.text.startsWith(start))?.from + LEAD, act2 = at('Any tool'), act3 = at('No sign-up'), total = length + LEAD + TAIL, { bar } = m;
  const run = Math.floor((act3 - 0.1 - act2) / bar), extra = run - (m.bass - m.brass), intro = m.brass - act2 / bar; // the bar of the track at the film's first frame, were the intro long enough
  if (extra < 0 || extra > 4) throw new Error(`Act II is ${run} bars and the groove ${m.bass - m.brass}`);
  let join = [-1, m.brass + 6]; for (let k = m.brass + 6; k < m.bass - 2; k++) { const r = m.like(k + extra, k); if (r > join[0]) join = [r, k]; }
  const end = act2 + run * bar;
  if (total - end > (m.back - m.bass) * bar) throw new Error('the last act is longer than the breakdown');
  /* [film second it starts, the bar of the track it starts from] */
  const parts = [[0, intro + 4], [act2 - (m.brass - 1) * bar, 1], [act2, m.brass], ...(extra ? [[act2 + (join[1] + extra - m.brass) * bar, join[1]]] : []), [end, m.bass]].map(([film, from], i, all) => ({ film, from: from * bar, to: all[i + 1]?.[0] ?? total }));
  const x = 0.012, f = parts.map((p, i) => { const a = Math.max(0, p.from - (i ? x : 0)), d = p.to - p.film + (i ? x : 0) + (i < parts.length - 1 ? x : 0), delay = Math.max(0, p.film - (i ? x : 0)); return `[0:a]atrim=start=${a.toFixed(5)}:duration=${d.toFixed(5)},asetpts=PTS-STARTPTS,afade=t=in:d=${i ? 2 * x : 0.004},afade=t=out:st=${(d - 2 * x).toFixed(5)}:d=${2 * x},adelay=${Math.round(delay * 48000)}S:all=1[p${i}]`; });
  ff('ffmpeg', ['-v', 'error', '-y', '-i', MUSIC, '-filter_complex', `${f.join(';').replace(/\[0:a\]/g, '[0:a]aresample=48000,')};${parts.map((_, i) => `[p${i}]`).join('')}amix=inputs=${parts.length}:normalize=0:duration=longest,${POCKET},asetpts=N/SR/TB,asetnsamples=n=64,volume='${WAY_OUT(phrases.at(-1).to + LEAD)}':eval=frame`, '-c:a', 'pcm_s16le', EDIT]);
  return parts.map((p) => ({ film: r3(p.film), bar: Math.round((p.from / bar) * 1000) / 1000, to: r3(p.to) }));
};

export const analyze = async ({ force = false } = {}) => {
  const files = { voice: sha(VOICE), music: sha(MUSIC), script: sha(SCRIPT), cut: 3 }, had = existsSync(CUES) ? JSON.parse(readFileSync(CUES, 'utf8')) : undefined;
  if (!force && had && (!files.music || existsSync(EDIT)) && JSON.stringify(had.files) === JSON.stringify(files)) return had;
  const said = lines(); let phrases, length = LENGTH, how;
  if (!files.voice || !files.music) console.log(`analyze-audio: ${[!files.voice && 'voiceover_v2.mp3', !files.music && 'music_v2.mp3'].filter(Boolean).join(' and ')} not found: drop voiceover_v2.mp3 and music_v2.mp3 into video/public/audio/ and run this again${files.voice ? '' : `; using the scripted ${LENGTH} s timing`}`);
  if (files.voice) {
    length = seconds(VOICE); const found = inLines(said.length, length);
    if (!found) throw new Error(`no silence setting splits voiceover_v2.mp3 into the ${said.length} lines of voiceover-script.txt: does the script hold the words as spoken, one line a breath?`);
    const heard = await heardBy(); phrases = said.map((l, i) => { const [from, to] = found.s[i]; return { text: l.text, from: r3(from), to: r3(to), words: place(l.text, from, to, heard) }; });
    how = `${said.length} lines split at ${found.noise} dB over ${found.d} s, ${heard.length} words heard`;
  } else {
    /* the scripted map: every line at one pace, a breath between lines and a longer one between acts, to fill the length */
    const pace = said.map((l) => Math.max(0.35, letters(l.text) / 15)), gaps = said.map((l, i) => (i ? (l.gap ? 0.6 : 0.25) : 0)), rest = gaps.reduce((a, b) => a + b, 0) + 0.4, k = (LENGTH - rest) / pace.reduce((a, b) => a + b, 0); let t = 0;
    phrases = said.map((l, i) => { const from = t + gaps[i], to = from + pace[i] * k; t = to; return { text: l.text, from: r3(from), to: r3(to), words: byLetters(l.text, from, to) }; }); how = `the scripted ${LENGTH} s map`;
  }
  const shape = files.music ? shapeOf(MUSIC) : undefined, cues = { files, length: r3(length), phrases, music: shape ? { length: r3(seconds(MUSIC)), bar: shape.bar, brass: shape.brass, bass: shape.bass, back: shape.back, cut: cutMusic(shape, phrases, length) } : null };
  writeFileSync(CUES, JSON.stringify(cues).replace(/\{"text"/g, '\n{"text"').replace(/,"(length|phrases|music)"/g, ',\n"$1"') + '\n');
  console.log(`analyze-audio: ${how}; voice ${cues.length} s${cues.music ? `, music ${cues.music.length} s at ${(240 / cues.music.bar).toFixed(1)} beats a minute, cut at ${cues.music.cut.map((c) => `${c.film} s (bar ${c.bar})`).join(', ')}` : ''}`);
  return cues;
};
if (process.argv[1] === fileURLToPath(import.meta.url)) await analyze({ force: true });
