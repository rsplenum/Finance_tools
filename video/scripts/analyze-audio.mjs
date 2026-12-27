/**
 * Reads the two sound files and writes src/cues.json, which every shot, snap and sound in the film is timed from.
 *
 *   npm run analyze        (the render runs it too, when either file has changed)
 *
 * The voice: ffmpeg finds the silences; there must be one stretch of speech for each line of voiceover-script.txt.
 * Inside a line, each word is placed by Whisper (on this machine, no upload) and stretched to the line's true start and
 * end, since Whisper alone runs a quarter of a second late; with no Whisper, by the length of its letters.
 * The music: the moment its bass comes back after the breakdown, which the film lands on "Say hello to Arthaganit".
 * With no voice file the film falls back to the script at a steady reading pace, 45 seconds, and says so in one line.
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HERE = fileURLToPath(new URL('../', import.meta.url)), VOICE = `${HERE}public/audio/voiceover.mp3`, MUSIC = `${HERE}public/audio/music.mp3`, CUES = `${HERE}src/cues.json`;
const SCRIPT = `${HERE}scripts/voiceover-script.txt`, LENGTH = 45;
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
/** Where the bass comes back for good after its longest gap: the drop. */
const dropOf = (file) => {
  const x = samples(file, 4000, 'lowpass=f=110,lowpass=f=110'), n = 200, e = []; for (let i = 0; i + n <= x.length; i += n) { let s = 0; for (let k = 0; k < n; k++) s += x[i + k] ** 2; e.push(Math.sqrt(s / n)); }
  const sum = e.reduce((o, v) => (o.push(o.at(-1) + v), o), [0]), mean = (a, b) => (sum[b] - sum[a]) / (b - a), W = 160; let best = [0, 0];
  for (let i = W; i + W < e.length; i++) { const d = mean(i, i + W) - mean(i - W, i); if (d > best[1] && i / 20 > 13) best = [i, d]; }
  let i = best[0] - 10, top = 0; for (let k = i; k < best[0] + 10; k++) if (e[k + 1] - e[k] > top) { top = e[k + 1] - e[k]; i = k + 1; }
  return i / 20;
};

export const analyze = async ({ force = false } = {}) => {
  const files = { voice: sha(VOICE), music: sha(MUSIC), script: sha(SCRIPT) }, had = existsSync(CUES) ? JSON.parse(readFileSync(CUES, 'utf8')) : undefined;
  if (!force && had && JSON.stringify(had.files) === JSON.stringify(files)) return had;
  const said = lines(); let phrases, length = LENGTH, how;
  if (!files.voice || !files.music) console.log(`analyze-audio: ${[!files.voice && 'voiceover.mp3', !files.music && 'music.mp3'].filter(Boolean).join(' and ')} not found: drop voiceover.mp3 and music.mp3 into video/public/audio/ and run this again${files.voice ? '' : `; using the scripted ${LENGTH} s timing`}`);
  if (files.voice) {
    length = seconds(VOICE); const found = inLines(said.length, length);
    if (!found) throw new Error(`no silence setting splits voiceover.mp3 into the ${said.length} lines of voiceover-script.txt: does the script hold the words as spoken, one line a breath?`);
    const heard = await heardBy(); phrases = said.map((l, i) => { const [from, to] = found.s[i]; return { text: l.text, from: r3(from), to: r3(to), words: place(l.text, from, to, heard) }; });
    how = `${said.length} lines split at ${found.noise} dB over ${found.d} s, ${heard.length} words heard`;
  } else {
    /* the scripted map: every line at one pace, a breath between lines and a longer one between acts, to fill the length */
    const pace = said.map((l) => Math.max(0.35, letters(l.text) / 15)), gaps = said.map((l, i) => (i ? (l.gap ? 0.6 : 0.25) : 0)), rest = gaps.reduce((a, b) => a + b, 0) + 0.4, k = (LENGTH - rest) / pace.reduce((a, b) => a + b, 0); let t = 0;
    phrases = said.map((l, i) => { const from = t + gaps[i], to = from + pace[i] * k; t = to; return { text: l.text, from: r3(from), to: r3(to), words: byLetters(l.text, from, to) }; }); how = `the scripted ${LENGTH} s map`;
  }
  const cues = { files, length: r3(length), phrases, music: files.music ? { length: r3(seconds(MUSIC)), drop: dropOf(MUSIC) } : null };
  writeFileSync(CUES, JSON.stringify(cues).replace(/\{"text"/g, '\n{"text"').replace(/,"(length|phrases|music)"/g, ',\n"$1"') + '\n');
  console.log(`analyze-audio: ${how}; voice ${cues.length} s${cues.music ? `, music ${cues.music.length} s with its drop at ${cues.music.drop} s` : ''}`);
  return cues;
};
if (process.argv[1] === fileURLToPath(import.meta.url)) await analyze({ force: true });
