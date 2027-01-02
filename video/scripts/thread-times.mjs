/* Lays Rahul's recorded voice along the film. The voice is cut only inside its own silences, so every word is heard as it was spoken; the rest after each piece is the picture's.
   Run: node scripts/thread-times.mjs public/audio/report/voice.wav   (writes src/thread/times.json and public/audio/report/voice-laid.wav) */
import { execFileSync } from 'node:child_process'; import { readFileSync, writeFileSync } from 'node:fs';
const here = (p) => new URL(p, import.meta.url), src = process.argv[2], R = 48000, lines = JSON.parse(readFileSync(here('../src/thread/script.json'), 'utf8')), LEAD = 0.9;
/* The voice runs on after this piece into a stray half sound (“EMIs-it”, 47.58 to 47.83 s), so it stops dead on its last word with a 16 ms fade and no air after. Every other piece’s end was scanned for the same and is clean. */
const HARD = new Set([47.578]);
/* The rests are uneven on purpose: short inside a thought, long where the picture has to be felt (the tear, 2.8 s; “It holds.”, 2.7 s). */
/* A piece: where it starts and stops in the recording, the words it holds, the rest after it; then words heard inside it, with their second in the recording. */
const P = {
  thread: [[0.02, 2.14, 'A project report is sewn with one thread.', 0.4], [2.41, 4.72, 'Every figure in it is tied to every other.', 0.45], [4.95, 6.42, 'Pull one, and they all move.', 1.2]],
  unit: [[6.69, 8.9, 'Take a small unit that will stitch school uniforms.', 0.35], [9.1, 11.2, 'Its owner needs fourteen lakh rupees from the bank.', 1.05]],
  asks: [[11.32, 13.9, 'अर्थगणित asks what the owner already knows.', 0.35], [14.17, 15.32, 'What the machines cost.', 0.5], [15.58, 16.84, 'How many shirts they will make.', 0.5], [17.04, 18.17, 'What a shirt sells for.', 0.95]],
  chalk: [[18.47, 22.15, 'Where the owner is not sure, it chalks in a figure, and writes the reason beside it.', 0.6, ['it chalks', 19.72], ['and writes', 20.72]], [22.42, 24.35, 'Keep it, or rub it out and put your own.', 0.85]],
  gap: [[24.67, 26.56, 'Skip a question, and it will not guess.', 0.35], [26.79, 28.63, 'It keeps the gap open until you come back.', 0.95]],
  match: [[28.83, 30.3, 'Then the answers are cut into cloth.', 0.35], [30.61, 31.68, 'What the project costs,', 0.25], [31.84, 33.1, 'and where the money comes from,', 0.28], [33.38, 34.44, 'match to the last rupee.', 1.15]],
  pieces: [[34.7, 35.25, 'Sales.', 0.9], [35.5, 35.89, 'Profit.', 1], [36.09, 36.51, 'Cash.', 1], [36.71, 37.44, 'The balance sheet.', 0.85], [37.63, 39.65, 'Each piece is sewn to the one before it.', 1.5]],
  pull: [[39.93, 41.27, 'Now it does what the bank will do.', 0.4], [41.51, 42.12, 'It pulls.', 1.2]],
  tear: [[42.38, 44.58, 'The owner wants to clear the loan in two years.', 0.55], [44.78, 45.53, 'In the first year,', 0.25], [45.83, 47.578, 'the business has money for ten EMIs.', 0.94], [48.02, 48.8, 'Twelve fall due.', 2.8]],
  where: [[49.08, 51.21, 'A report that tears is not handed over.', 0.4], [51.49, 52.87, 'You are shown where it gives way,', 0.2], [53.03, 54.18, 'and by how much.', 1.15]],
  ways: [[54.45, 55.72, 'Then come the ways to mend it.', 0.45], [55.99, 56.69, 'Borrow less.', 0.75], [56.96, 57.97, 'Start repaying later.', 0.7], [58.21, 59.09, 'Take longer to repay.', 1.3], [59.27, 62.24, 'Each one is worked out in full, and each is enough by itself.', 0.5], [62.47, 63.39, 'The choice is yours.', 1.0]],
  mend: [[63.64, 64.87, 'Five years, instead of two.', 0.5], [65.06, 65.89, 'More stitches,', 0.3], [66, 67.19, 'and less strain on each.', 0.6], [67.39, 69.84, 'The first year now has money for twenty-four EMIs.', 0.75], [70.08, 70.84, 'Twelve fall due.', 0.7], [71.08, 71.7, 'It holds.', 2.7]],
  ripple: [[71.97, 73.29, 'And the change runs down the thread,', 0.25], [73.57, 74.51, 'through every page.', 0.95]],
  back: [[74.76, 76.33, 'A good tailor will show you the back.', 0.55], [76.56, 78.67, 'Here, every figure is worked out twice,', 0.3], [78.9, 81.74, 'by two separate methods, and shown only when the two agree.', 1.1, ['and shown', 80.18]]],
  book: [[81.98, 82.8, 'Fourteen pages,', 0.3], [83.04, 84.28, 'ready for the bank to pull at.', 0.4], [84.48, 86.26, 'In PDF, Word and Excel.', 1.7, ['PDF', 84.66], ['Word', 85.3], ['Excel', 85.82]]],
  end: [[86.52, 88.73, 'Make yours at अर्थगणित dot com.', 4.5]],
};
const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', src, '-ar', String(R), '-ac', '1', '-f', 'f32le', '-'], { maxBuffer: 1 << 28 }), A = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)), out = {}, laid = []; let t = LEAD, was = 0;
for (const { id, say } of lines) { const at = [], s = t; let end = t; if (P[id].map((p) => p[2]).join(' ') !== say) throw new Error(`${id}: the pieces do not add up to the line`);
  let i = 0; for (const [from, to, text, rest, ...inside] of P[id]) { if (from < was) throw new Error(`${id}: ${from}`); was = to; at.push([i, +t.toFixed(3)]); for (const [w, sec] of inside) { const k = text.indexOf(w); if (k < 1) throw new Error(w); at.push([i + k, +(t + sec - from).toFixed(3)]); } end = t + to - from; at.push([i + text.length, +end.toFixed(3)]); laid.push([from, to, t]); t = end + rest; i += text.length + 1; }
  out[id] = { s: +s.toFixed(2), d: +(end - s).toFixed(2), at }; }
out.end.total = +t.toFixed(2); writeFileSync(here('../src/thread/times.json'), `{\n${Object.entries(out).map(([k, v]) => ` ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n}\n`);
const N = Math.ceil(t * R), B = new Float32Array(N), F = 0.012 * R; laid.forEach(([from, to, at], k) => { const before = Math.min(0.06, k ? (from - laid[k - 1][1]) / 2 : 0.02), hard = HARD.has(to), after = hard ? 0 : Math.min(0.11, k < laid.length - 1 ? (laid[k + 1][0] - to) / 2 : 0.1), a = Math.round((from - before) * R), b = Math.min(A.length, Math.round((to + after) * R)), o = Math.round((at - before) * R); for (let i = a; i < b; i++) B[o + i - a] += A[i] * Math.min(1, (i - a) / F, (b - i) / (hard ? 0.016 * R : F)); });
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(R), '-ac', '1', '-i', '-', '-c:a', 'pcm_s24le', here('../public/audio/report/voice-laid.wav').pathname], { input: Buffer.from(B.buffer) });
const spoken = laid.reduce((a, [f, to]) => a + to - f, 0); console.log(Object.entries(out).map(([k, v]) => `${k} ${v.s} +${v.d}`).join(' · '), `\nwhole ${t.toFixed(1)} s, ${spoken.toFixed(1)} s spoken, ${(t - spoken).toFixed(1)} s rest`);
