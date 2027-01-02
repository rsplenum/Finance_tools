/* Lays the sound of the project report's film: the voice as it was spoken, at its seconds, small sounds of the workroom, and the music under both, which falls silent at the tear and opens out at the mend and the name.
   Run: node scripts/thread-sound.mjs public/audio/report-music-1.wav out/report-sound.wav   (the music is the take report-music-c-1) */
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
/** What is torn is heavy: a low blow with an edge a phone's speaker can carry, and cloth giving way under it. */
const blow = (at, a = 0.7) => { const n = noise(0.06); let ph = 0; add(at, 0.9, a, (t) => { ph += 6.283 * (40 + 46 * Math.exp(-t * 9)) / R; return Math.exp(-t * 5.2) * (Math.tanh(2.2 * Math.sin(ph)) * 0.75 + 0.3 * Math.sin(ph * 2)) * Math.min(1, t * 300) + Math.exp(-t * 16) * n() * 1.6; }); };
const rend = (at, long, a) => { const n = noise(0.14), m = noise(0.5); add(at, long, a, (t) => { const k = t / long, grain = Math.sin(t * (150 + 190 * k)) > 0.1 ? 1 : 0.25; return (n() * 2.6 + m() * 0.5) * grain * (1 - k) ** 0.7 * Math.min(1, t * 90); }); };
/** A thread drawn tight: one bowed note that climbs a little as the pull grows; `e(k)` is its loudness from its start (0) to its end (1). */
const drawn = (at, long, a, f0, f1, e) => { let ph = 0; add(at, long, a, (t) => { const k = t / long; ph += 6.283 * (f0 + (f1 - f0) * k * k) * (1 + 0.0025 * Math.sin(t * 37)) / R; let y = 0; for (let n = 1; n < 8; n++) y += Math.sin(ph * n) / n ** 1.5; return y * e(k) * (0.82 + 0.18 * Math.sin(t * (26 + 30 * k))); }); };

{ /* the title, the unit, the answers */
  sew(0.3, 3, 10, 0.1); sew(said('thread', 'Every'), done('thread') - 1.6, 13, 0.06); cloth(said('thread', 'Pull one'), 0.5); cloth(said('unit') - 0.6, 0.5); thud(said('unit') - 0.15, 0.16); sew(said('unit', 'Its owner'), said('unit', 'Its owner') + 1.4, 12, 0.07);
  for (const p of ['What the machines', 'How many', 'What a shirt']) { const t = said('asks', p); cloth(t - 0.4, 0.3); thud(t, 0.16); sew(t + 0.1, t + 0.9, 12, 0.07); }
  cloth(said('chalk') - 0.5, 0.35); scratch(said('chalk', 'it chalks'), 0.9); for (let i = 0; i < 3; i++) scratch(said('chalk', 'writes the reason') + i * 0.5, 0.45, 0.1); cloth(said('gap') - 0.3, 0.5, 0.25); }
{ /* the cloth is cut, and the pieces are joined */
  const m = said('match'), long = said('pieces', 'Each piece'); for (let i = 0; i < 4; i++) snip(m + 0.5 + i * 0.38, 0.2); sew(said('match', 'What the project'), said('match', 'match to'), 13, 0.05); thud(said('match', 'match to') + 0.35, 0.28);
  for (const p of ['Sales', 'Profit', 'Cash', 'The balance']) { cloth(said('pieces', p) - 0.35, 0.3); thud(said('pieces', p), 0.22); } sew(long - 0.1, done('pieces') + 0.1, 16, 0.08); cloth(done('pieces') + 0.1, 0.5, 0.25); }
{ /* the bank pulls, and it tears */
  const a = said('pull', 'It pulls'), b = said('tear', 'Twelve'), n = noise(0.05); add(a, b - a, 0.3, (t) => { const k = t / (b - a); return k * k * (0.5 * Math.sin(6.283 * (52 + 26 * k) * t) * (0.6 + 0.4 * Math.sin(t * (9 + 30 * k))) + n() * 1.4); });
  for (let i = 0; i < 10; i++) tick(said('tear', 'the business') + 0.4 + i * 0.12, 0.08); drawn(a, b + 0.6 - a, 0.085, 293.7, 311, (k) => k ** 2.2 * Math.min(1, (1 - k) * 60));
  /* the two stitches go under the words, lightly; the weight falls as the loan drops, when "due" has been said */
  const due = done('tear'); pop(b + 0.35, 0.4); pop(b + 0.6, 0.4); rip(b + 0.4, due - b - 0.4, 0.16); blow(due + 0.02, 0.95); rend(due - 0.04, 0.75, 0.6);
  /* and then nothing but the stitches that are left, drawn tight, until the voice comes back */
  const back = said('where') + 0.1; drawn(due + 0.3, back - due - 0.3, 0.016, 880, 890, (k) => Math.min(1, k * 5, (1 - k) * 4)); for (const d of [1.7, 2.1, 2.7]) tick(b + d, 0.045); const fall = said('where', 'is not handed') - 0.3; for (let i = 0; i < 3; i++) pop(fall + i * 0.3, 0.24); scratch(said('where', 'shown where') + 0.1, 0.7); scratch(said('where', 'by how much') - 0.3, 0.7); }
{ /* the ways, and the mend: a button is sewn back on each half second, and the last of them is "All 8 met" */
  const w = said('ways'); for (let i = 0; i < 5; i++) cloth(w - 0.5 + i * 0.1, 0.25, 0.2); for (const p of ['Borrow', 'Start', 'Take']) tick(said('ways', p) + 0.3, 0.2); thud(said('ways', 'The choice') + 0.35, 0.25);
  const s = said('mend', 'More stitches'), p2 = said('mend', 'The first year') - 0.2, fix = said('mend', 'Twelve') - 0.15, n = noise(0.05), hold = fix - p2 + 0.6; cloth(said('mend'), 0.5); sew(s - 0.1, s + 2.2, 24, 0.13); add(p2, hold, 0.16, (t) => Math.sin(Math.PI * t / hold) * (Math.sin(6.283 * 58 * t) * 0.5 + n())); for (let i = 0; i < 8; i++) tick(fix + i * 0.5, i < 3 ? 0.24 : 0.1); thud(said('mend', 'It holds'), 0.45); }
{ /* the change, the back, the pages and the end */
  const k = said('back'), pages = done('back') + 0.15; sew(said('ripple'), done('ripple'), 20, 0.08); cloth(k + 0.45, 1.5, 0.35); for (let i = 0; i < 6; i++) { tick(said('back', 'every figure') + i * 0.2, 0.1); tick(said('back', 'by two') + i * 0.2, 0.1); tick(said('back', 'only when') + i * 0.12, 0.13); }
  for (let i = 0; i < 14; i++) cloth(pages + i * 0.06, 0.16, 0.16); sew(said('book'), said('book', 'ready'), 14, 0.06); thud(said('book', 'In PDF') - 0.3, 0.2); for (const p of ['PDF', 'Word', 'Excel']) thud(said('book', p), 0.22); sew(said('end') - 0.2, said('end') + 2.4, 13, 0.08); snip(said('end') + 4.1, 0.34); }

const buf = Buffer.alloc(44 + N * 2); buf.write('RIFF'); buf.writeUInt32LE(36 + N * 2, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(R, 24); buf.writeUInt32LE(R * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 2, 40); for (let i = 0; i < N; i++) buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, fx[i])) * 32767), 44 + i * 2);
const small = `${out}.fx.wav`, voice = `${out}.voice.wav`; writeFileSync(small, buf);
const run = (a) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a], { stdio: 'inherit' });
/* ---- the voice as it was spoken: its tempo and its words are its own; "It holds." and the name are a shade closer and warmer, by 1.2 dB */
const read = (f, ch, ...af) => { const r = execFileSync('ffmpeg', ['-v', 'error', '-i', f, ...af, '-ac', String(ch), '-ar', String(R), '-f', 'f32le', '-'], { maxBuffer: 1 << 29 }); return new Float32Array(r.buffer.slice(r.byteOffset, r.byteOffset + r.length)); };
const save = (f, x, ch) => execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(R), '-ac', String(ch), '-i', '-', '-c:a', 'pcm_s24le', f], { input: Buffer.from(x.buffer) });
/** A line through points [second, value], read anywhere, its corners rounded. */
const line = (...p) => (t) => { let i = 0; while (i < p.length - 2 && p[i + 1][0] <= t) i++; const k = Math.min(1, Math.max(0, (t - p[i][0]) / (p[i + 1][0] - p[i][0]))); return p[i][1] + (p[i + 1][1] - p[i][1]) * k * k * (3 - 2 * k); }, dB = (x) => 10 ** (x / 20);
/** What lies under about 200 Hz, added back by `g`: warmth, and weight. */
const warmed = (x, ch, g, level) => { const k = 1 - Math.exp(-2 * Math.PI * 200 / R), low = Array(ch).fill(0), low2 = Array(ch).fill(0); for (let i = 0; i < x.length / ch; i++) { const t = i / R, w = g(t), l = level(t); for (let c = 0; c < ch; c++) { const v = x[i * ch + c]; low[c] += k * (v - low[c]); low2[c] += k * (low[c] - low2[c]); x[i * ch + c] = (v + w * low2[c]) * l; } } return x; };
const twelve = said('tear', 'Twelve'), holds = said('mend', 'It holds'), held = done('mend'), rip0 = said('ripple'), name = said('end'), last = done('end'), lift = line([0, 0], [holds - 0.3, 0], [holds - 0.02, 1], [held + 0.1, 1], [held + 0.4, 0], [name - 0.3, 0], [name - 0.02, 1], [whole, 1]);
const V = new Float32Array(N); V.set(read(here('../public/audio/report/voice-laid.wav').pathname, 1, '-af', 'highpass=f=60,volume=-3dB').subarray(0, N)); save(voice, warmed(V, 1, (t) => 0.3 * lift(t), (t) => dB(1.2 * lift(t))), 1);
/* ---- the music, cut only on its own beats. Each piece: the film's second it starts at, the second of the take it starts from, and how long the two overlap.
   The take plays one note and then nothing until 8.2 s; its tune comes round every four bars (10.67 s), so the film opens on the second round and steps back at a bar line, 10.84 s.
   At the tear it stops. It comes back so that its turn to the major (91.33 s) is heard on "It holds."; three bars of that tune are played twice, and its last chord (110.2 s) falls as the name has been said. */
const turn = holds + 0.37 - 91.33, again = 100.57, bars3 = 7.99, close = last + 0.2 - 110.2, M = read(music, 2), Y = new Float32Array(N * 2);
const cues = [[0, 10.67, 0.12], [10.84, 10.84, 0.04], [twelve + 1.5, twelve + 1.5 - turn, 0.04], [again + turn, again - bars3, 0.06], [104.05 + close, 104.05, 0.3]];
cues.forEach(([at, from, lap], n) => { const next = cues[n + 1], end = next ? next[0] + next[2] : whole; for (let i = Math.round(at * R); i < Math.min(N, end * R); i++) { const t = i / R, j = Math.round((from + t - at) * R), g = Math.sin(Math.PI / 2 * Math.min(1, (t - at) / lap)) * (next && t > next[0] ? Math.cos(Math.PI / 2 * (t - next[0]) / next[2]) : 1); for (const c of [0, 1]) Y[i * 2 + c] += (M[j * 2 + c] ?? 0) * g; } });
/* its own rise and fall is kept (an even loudness was what made every second sound alike); on top of that, it thins under the pull, is gone at the tear, and opens after "It holds." and at the name */
const pull = said('pull', 'It pulls'), swell = line([0, -7.5], [said('pull') - 0.5, -7.5], [pull + 0.5, -9.5], [twelve, -11], [said('where') + 1.6, -8], [said('ways'), -7.5], [said('mend', 'The first year'), -8.5], [holds - 0.1, -10.5], [held, -8], [held + 0.9, -4], [held + 1.7, -4], [rip0 + 0.4, -9], [done('back'), -9], [done('book') - 0.3, -7.5], [name - 0.1, -4.5], [last + 0.1, -2.5], [whole, -2]), gone = line([0, 1], [twelve + 0.33, 1], [twelve + 0.6, 0], [said('where') - 0.3, 0], [said('where') + 1.5, 1], [whole, 1]), warm = line([0, 0], [holds, 0], [held + 0.6, 0.9], [held + 1.7, 0.9], [rip0 + 1, 0.15], [done('book'), 0.15], [name, 0.6], [last, 0.9], [whole, 0.9]);
const bed = `${out}.music.wav`; save(bed, warmed(Y, 2, warm, (t) => dB(swell(t)) * gone(t)), 2);
run(['-i', bed, '-i', voice, '-i', small, '-filter_complex', `[0]afade=t=out:st=${whole - 0.9}:d=0.9[m];[1]aformat=channel_layouts=stereo,asplit[v][k];[m][k]sidechaincompress=threshold=0.05:ratio=3:attack=120:release=700[mm];[2]aformat=channel_layouts=stereo,volume=0.9[f];[mm][v][f]amix=3:normalize=0,volume=1.32,alimiter=limit=0.8:level=disabled,atrim=0:${whole}[o]`, '-map', '[o]', '-ar', '48000', out]);
console.log(`${out}: ${whole.toFixed(2)} s`);
