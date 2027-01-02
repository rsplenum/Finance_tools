/* Lays the sound of the project report's film: the stand-in voice at its seconds, small sounds of the workroom, and the music under both.
   Run: node scripts/thread-sound.mjs public/audio/report-music-1.wav out/report-sound.wav */
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
const [music, out] = process.argv.slice(2), here = (p) => new URL(p, import.meta.url), T = JSON.parse(readFileSync(here('../src/thread/times.json'), 'utf8')), L = JSON.parse(readFileSync(here('../src/thread/script.json'), 'utf8'));
const whole = Math.max(...L.map(({ id }) => T[id].s + T[id].d)) + 4.2, R = 48000, N = Math.ceil(whole * R), fx = new Float32Array(N);
const said = (id, phrase, end) => { const say = L.find((l) => l.id === id).say, i = phrase ? say.indexOf(phrase) : 0; if (i < 0) throw new Error(phrase); return T[id].s + T[id].d * (i + (end ? phrase.length : 0)) / say.length; };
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

sew(0.3, 3.4, 9, 0.1); cloth(said('thread', 'Pull one'), 0.5); cloth(said('unit') - 0.6, 0.5); for (const p of ['What the machines', 'How many', 'What a shirt']) { cloth(said('asks', p) - 0.4, 0.3); thud(said('asks', p), 0.16); sew(said('asks', p) + 0.1, said('asks', p) + 1, 11, 0.07); }
scratch(said('chalk', 'it chalks'), 1.3); for (let i = 0; i < 3; i++) scratch(said('chalk', 'writes the reason') + i * 0.75, 0.7, 0.1); cloth(said('gap'), 0.5, 0.25);
for (let i = 0; i < 5; i++) snip(said('match') + 0.55 + i * 0.43, 0.2); sew(said('match', 'What the project'), said('match', 'match to'), 12, 0.06); thud(said('match', 'match to') + 0.5, 0.3); for (const p of ['Sales', 'Profit', 'Cash', 'The balance']) { cloth(said('pieces', p) - 0.4, 0.3); thud(said('pieces', p), 0.22); } sew(said('pieces', 'Each piece'), said('pieces', 'Each piece') + 2.4, 13, 0.08);
{ const a = said('pull', 'It pulls'), b = said('tear', 'Twelve'), n = noise(0.05); add(a, b - a, 0.3, (t) => { const k = t / (b - a); return k * k * (0.5 * Math.sin(6.283 * (52 + 26 * k) * t) * (0.6 + 0.4 * Math.sin(t * (9 + 30 * k))) + n() * 1.4); }); pop(b + 0.35); pop(b + 0.62, 0.55); rip(b + 0.4, 0.55); }
for (let i = 0; i < 3; i++) pop(said('where', 'is not handed') + i * 0.28, 0.24); scratch(said('where', 'shown where') + 0.1, 0.7); for (let i = 0; i < 5; i++) cloth(said('ways') - 0.7 + i * 0.1, 0.25, 0.2); for (const p of ['Borrow', 'Start', 'Take']) tick(said('ways', p) + 0.4, 0.2); thud(said('ways', 'The choice') + 0.5, 0.25);
sew(said('mend', 'More stitches') - 0.3, said('mend', 'More stitches') + 2, 24, 0.13); { const a = said('mend', 'The first year') - 0.2, n = noise(0.05); add(a, 5, 0.16, (t) => Math.sin(Math.PI * t / 5) * (Math.sin(6.283 * 58 * t) * 0.5 + n())); } thud(said('mend', 'It holds'), 0.45);
sew(said('ripple'), said('ripple') + 4.2, 20, 0.09); cloth(said('back') + 0.9, 1.5, 0.35); for (let i = 0; i < 12; i++) tick(said('back', 'every figure') + i * 0.36, 0.12); for (let i = 0; i < 14; i++) cloth(said('book') - 0.6 + i * 0.09, 0.16, 0.16); thud(said('book', 'for the bank'), 0.2); for (const p of ['PDF', 'Word', 'Excel']) thud(said('book', p), 0.22); sew(said('end') + 0.3, said('end') + 3.4, 11, 0.08); snip(said('end') + 3.95, 0.34);

const buf = Buffer.alloc(44 + N * 2); buf.write('RIFF'); buf.writeUInt32LE(36 + N * 2, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(R, 24); buf.writeUInt32LE(R * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 2, 40); for (let i = 0; i < N; i++) buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, fx[i])) * 32767), 44 + i * 2);
const small = `${out}.fx.wav`, voice = `${out}.voice.wav`; writeFileSync(small, buf);
const lines = L.filter(({ id }) => existsSync(here(`../public/audio/thread/${id}.wav`))), run = (a) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a], { stdio: 'inherit' });
run([...lines.flatMap(({ id }) => ['-i', here(`../public/audio/thread/${id}.wav`).pathname]), '-filter_complex', `${lines.map(({ id }, i) => `[${i}]adelay=${Math.round(T[id].s * 1000)}[v${i}]`).join(';')};${lines.map((_, i) => `[v${i}]`).join('')}amix=${lines.length}:normalize=0,highpass=f=70,loudnorm=I=-16:TP=-2:LRA=7,aresample=48000,apad,atrim=0:${whole}[o]`, '-map', '[o]', voice]);
const first = +(/silence_start: 0\b(?!\.\d)[\s\S]*?silence_end: ([\d.]+)/.exec(spawnSync('ffmpeg', ['-i', music, '-af', 'silencedetect=n=-45dB:d=0.2', '-f', 'null', '-'], { encoding: 'utf8' }).stderr)?.[1] ?? 0);
run(['-ss', String(first), '-i', music, '-i', voice, '-i', small, '-filter_complex', `[0]aformat=channel_layouts=stereo,aresample=48000,loudnorm=I=-22:TP=-3:LRA=11,aresample=48000,apad,atrim=0:${whole},afade=t=out:st=${whole - 1.6}:d=1.6[m];[1]aformat=channel_layouts=stereo,asplit[v][k];[m][k]sidechaincompress=threshold=0.05:ratio=3:attack=120:release=700[mm];[2]aformat=channel_layouts=stereo,volume=0.9[f];[mm][v][f]amix=3:normalize=0,volume=1.5,alimiter=limit=0.8:level=disabled,atrim=0:${whole}[o]`, '-map', '[o]', '-ar', '48000', out]);
console.log(`${out}: ${whole.toFixed(2)} s, music cut in at ${first.toFixed(2)} s`);
