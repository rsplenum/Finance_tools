/* Lays the sound of the project report's film: the voice as it was spoken, at its seconds, small sounds of the workroom, and the music under both.
   Run: node scripts/thread-sound.mjs public/audio/report-music-1.wav out/report-sound.wav */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
const [music, out] = process.argv.slice(2), here = (p) => new URL(p, import.meta.url), T = JSON.parse(readFileSync(here('../src/thread/times.json'), 'utf8')), L = JSON.parse(readFileSync(here('../src/thread/script.json'), 'utf8'));
const whole = T.end.total, R = 48000, N = Math.ceil(whole * R), fx = new Float32Array(N);
/* the same clock as the picture (src/thread/scene.ts): a phrase's second is read between the two heard nearest to it */
const atChar = (id, i, end) => { const a = T[id].at; for (let k = 1; k < a.length; k++) { const [i0, t0] = a[k - 1], [i1, t1] = a[k]; if (i < i1 || (end && i === i1)) return i1 === i0 ? t0 : t0 + (t1 - t0) * (i - i0) / (i1 - i0); } return a.at(-1)[1]; };
const said = (id, phrase, end = false) => { const say = L.find((l) => l.id === id).say, i = phrase ? say.indexOf(phrase) : 0; if (i < 0) throw new Error(`${id}: no "${phrase}"`); return atChar(id, i + (end ? (phrase ?? say).length : 0), end); }, done = (id) => T[id].s + T[id].d;
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
/** One sound: `f(t)` gives its wave, `a` how loud. */
const add = (at, long, a, f) => { const s0 = Math.round(at * R); for (let i = 0; i < long * R && s0 + i < N; i++) if (s0 + i >= 0) fx[s0 + i] += a * f(i / R); };
const noise = (cut) => { let y = 0, z = 0; return () => { const x = rnd() * 2 - 1; y += cut * (x - y); z += cut * 0.3 * (y - z); return y - z; }; };
const tick = (at, a = 0.16) => { const n = noise(0.5), f = 1500 + rnd() * 500; add(at, 0.05, a, (t) => Math.exp(-t * 130) * (0.6 * n() + 0.4 * Math.sin(6.283 * f * t)) + 0.5 * Math.exp(-t * 70) * Math.sin(6.283 * 170 * t)); };
const sew = (a, b, rate, loud) => { for (let t = a; t < b; t += 1 / rate) tick(t + rnd() * 0.006, loud * (0.8 + rnd() * 0.3) * Math.min(1, (t - a) * 3 + 0.3)); };
const cloth = (at, long = 0.3, a = 0.3) => { const n = noise(0.22); add(at, long, a, (t) => n() * Math.sin(Math.PI * Math.min(1, t / long)) ** 2); };
const thud = (at, a = 0.3) => { const n = noise(0.12); add(at, 0.16, a, (t) => Math.exp(-t * 34) * (Math.sin(6.283 * (88 - 90 * t) * t) + 0.5 * n())); };
const snip = (at, a = 0.3) => { for (const d of [0, 0.07]) { const n = noise(0.85); add(at + d, 0.07, a, (t) => Math.exp(-t * (d ? 60 : 38)) * (n() + 0.25 * Math.sin(6.283 * 3900 * t))); } };
const scratch = (at, long, a = 0.12) => { const n = noise(0.6); add(at, long, a, (t) => n() * (0.35 + 0.65 * Math.abs(Math.sin(t * 21))) * Math.min(1, t * 20, (long - t) * 20)); };
const pop = (at, a = 0.5) => { const n = noise(0.4); add(at, 0.2, a, (t) => Math.exp(-t * 26) * (Math.sin(6.283 * (210 - 500 * t) * t) + n() * 0.8)); };
const rip = (at, long, a = 0.5) => { const n = noise(0.5); add(at, long, a, (t) => n() * (0.4 + 0.6 * (Math.sin(t * 240) > 0.2 ? 1 : 0)) * (1 - t / long)); };

{ /* the title, the unit, the answers */
  sew(0.3, 3, 10, 0.1); sew(said('thread', 'Every'), done('thread') - 1.6, 13, 0.06); cloth(said('thread', 'Pull one'), 0.5); cloth(said('unit') - 0.6, 0.5); thud(said('unit') - 0.15, 0.16); sew(said('unit', 'Its owner'), said('unit', 'Its owner') + 1.4, 12, 0.07);
  for (const p of ['What the machines', 'How many', 'What a shirt']) { const t = said('asks', p); cloth(t - 0.4, 0.3); thud(t, 0.16); sew(t + 0.1, t + 0.9, 12, 0.07); }
  cloth(said('chalk') - 0.5, 0.35); scratch(said('chalk', 'it chalks'), 0.9); for (let i = 0; i < 3; i++) scratch(said('chalk', 'writes the reason') + i * 0.5, 0.45, 0.1); cloth(said('gap') - 0.3, 0.5, 0.25); }
{ /* the cloth is cut, and the pieces are joined */
  const m = said('match'), long = said('pieces', 'Each piece'); for (let i = 0; i < 4; i++) snip(m + 0.5 + i * 0.38, 0.2); sew(said('match', 'What the project'), said('match', 'match to'), 13, 0.05); thud(said('match', 'match to') + 0.35, 0.28);
  for (const p of ['Sales', 'Profit', 'Cash', 'The balance']) { cloth(said('pieces', p) - 0.35, 0.3); thud(said('pieces', p), 0.22); } sew(long - 0.1, done('pieces') + 0.1, 16, 0.08); cloth(done('pieces') + 0.1, 0.5, 0.25); }
{ /* the bank pulls, and it tears */
  const a = said('pull', 'It pulls'), b = said('tear', 'Twelve'), n = noise(0.05); add(a, b - a, 0.3, (t) => { const k = t / (b - a); return k * k * (0.5 * Math.sin(6.283 * (52 + 26 * k) * t) * (0.6 + 0.4 * Math.sin(t * (9 + 30 * k))) + n() * 1.4); });
  for (let i = 0; i < 10; i++) tick(said('tear', 'the business') + 0.4 + i * 0.12, 0.08); pop(b + 0.35); pop(b + 0.62, 0.55); rip(b + 0.4, 0.55); const fall = said('where', 'is not handed') - 0.3; for (let i = 0; i < 3; i++) pop(fall + i * 0.3, 0.24); scratch(said('where', 'shown where') + 0.1, 0.7); scratch(said('where', 'by how much') - 0.3, 0.7); }
{ /* the ways, and the mend: a button is sewn back on each half second, and the last of them is "All 8 met" */
  const w = said('ways'); for (let i = 0; i < 5; i++) cloth(w - 0.5 + i * 0.1, 0.25, 0.2); for (const p of ['Borrow', 'Start', 'Take']) tick(said('ways', p) + 0.3, 0.2); thud(said('ways', 'The choice') + 0.35, 0.25);
  const s = said('mend', 'More stitches'), p2 = said('mend', 'The first year') - 0.2, fix = said('mend', 'Twelve') - 0.15, n = noise(0.05), hold = fix - p2 + 0.6; cloth(said('mend'), 0.5); sew(s - 0.1, s + 2.2, 24, 0.13); add(p2, hold, 0.16, (t) => Math.sin(Math.PI * t / hold) * (Math.sin(6.283 * 58 * t) * 0.5 + n())); for (let i = 0; i < 8; i++) tick(fix + i * 0.5, i < 3 ? 0.24 : 0.1); thud(said('mend', 'It holds'), 0.45); }
{ /* the change, the back, the pages and the end */
  const k = said('back'), pages = done('back') + 0.15; sew(said('ripple'), done('ripple'), 20, 0.08); cloth(k + 0.45, 1.5, 0.35); for (let i = 0; i < 6; i++) { tick(said('back', 'every figure') + i * 0.2, 0.1); tick(said('back', 'by two') + i * 0.2, 0.1); tick(said('back', 'only when') + i * 0.12, 0.13); }
  for (let i = 0; i < 14; i++) cloth(pages + i * 0.06, 0.16, 0.16); sew(said('book'), said('book', 'ready'), 14, 0.06); thud(said('book', 'In PDF') - 0.3, 0.2); for (const p of ['PDF', 'Word', 'Excel']) thud(said('book', p), 0.22); sew(said('end') - 0.2, said('end') + 2.4, 13, 0.08); snip(said('end') + 4.1, 0.34); }

const buf = Buffer.alloc(44 + N * 2); buf.write('RIFF'); buf.writeUInt32LE(36 + N * 2, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(R, 24); buf.writeUInt32LE(R * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 2, 40); for (let i = 0; i < N; i++) buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, fx[i])) * 32767), 44 + i * 2);
const small = `${out}.fx.wav`, voice = `${out}.voice.wav`; writeFileSync(small, buf);
const run = (a) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a], { stdio: 'inherit' });
/* the voice as it was spoken: only its level is set, its tempo and its tone are its own */
run(['-i', here('../public/audio/report/voice-laid.wav').pathname, '-af', `highpass=f=60,volume=-3dB,aresample=48000,apad,atrim=0:${whole}`, voice]);
/* This take plays one note and then nothing until 8.2 s. Its tune comes round every four bars (10.67 s), so the film opens on the second round and steps back to the first at a bar line, 10.84 s; from there the piece plays at its own seconds. */
const ROUND = 10.67, BAR = 10.84, LAP = 0.04;
run(['-i', music, '-i', voice, '-i', small, '-filter_complex', `[0]asplit[a][b];[a]atrim=${ROUND}:${ROUND + BAR + LAP},asetpts=PTS-STARTPTS,afade=t=in:d=0.12[a1];[b]atrim=${BAR},asetpts=PTS-STARTPTS[b1];[a1][b1]acrossfade=d=${LAP},aformat=channel_layouts=stereo,aresample=48000,loudnorm=I=-22:TP=-3:LRA=11,aresample=48000,apad,atrim=0:${whole},afade=t=out:st=${whole - 1.6}:d=1.6,volume='1+0.8*exp(-pow((t-${(said('mend', 'It holds') + 1.1).toFixed(2)})/1.3\\,2))':eval=frame[m];[1]aformat=channel_layouts=stereo,asplit[v][k];[m][k]sidechaincompress=threshold=0.05:ratio=3:attack=120:release=700[mm];[2]aformat=channel_layouts=stereo,volume=0.9[f];[mm][v][f]amix=3:normalize=0,volume=1.32,alimiter=limit=0.8:level=disabled,atrim=0:${whole}[o]`, '-map', '[o]', '-ar', '48000', out]);
console.log(`${out}: ${whole.toFixed(2)} s`);
