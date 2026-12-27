/**
 * The film's sounds, worked out from plain maths and written as 16-bit WAV into public/sfx: nothing is downloaded and
 * two runs give the same bytes. `npm run sfx`; the render runs it too. Six small hits and no tune: the
 * music is a real track. Where each one plays is in src/Sound.tsx.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const OUT = fileURLToPath(new URL('../public/sfx/', import.meta.url)), RATE = 48000, TAU = Math.PI * 2;
const db = (x) => 10 ** (x / 20);
/** Noise from a fixed seed (mulberry32), so every run is the same. */
const noise = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2147483648 - 1; };
/** A two-pole filter whose centre may move from sample to sample; `band` or `low`. */
const filter = (kind, q) => { let a = 0, b = 0; return (x, hz) => { const g = Math.tan(Math.PI * Math.min(hz, RATE * 0.45) / RATE), k = 1 / q, h = 1 / (1 + g * (g + k)), v1 = (a + g * (x - b)) * h, v2 = b + g * v1; a = 2 * v1 - a; b = 2 * v2 - b; return kind === 'band' ? v1 * k : v2; }; };
const make = (seconds, at) => Float64Array.from({ length: Math.round(seconds * RATE) }, (_, i) => at(i / RATE, i));
const ease = (t, a) => (t < a ? Math.sin((t / a) * Math.PI / 2) ** 2 : 1);
/** A sine whose pitch falls from `from` to `to`: its phase is the running sum, so it never clicks. */
const fall = (from, to, speed) => (t) => Math.sin(TAU * (to * t + ((from - to) / speed) * (1 - Math.exp(-speed * t))));

const thump = () => { const body = fall(96, 41, 16), over = fall(192, 82, 16), n = noise(11), lp = filter('low', 0.7); return make(0.7, (t) => Math.tanh(1.5 * ease(t, 0.004) * (body(t) * Math.exp(-6.2 * t) + 0.22 * over(t) * Math.exp(-11 * t))) + lp(n(), 420) * 0.25 * Math.exp(-46 * t)); };
const hit = () => { const body = fall(170, 62, 34), n = noise(23), bp = filter('band', 0.9); return make(0.42, (t) => ease(t, 0.002) * body(t) * Math.exp(-11 * t) + bp(n(), 1900) * 0.5 * Math.exp(-85 * t)); };
/* the click of a detent: a short knock of two ringing parts over a small wooden body */
const tick = () => { const n = noise(37), a = filter('band', 9), b = filter('band', 6); return make(0.07, (t) => { const x = n() * Math.exp(-900 * t); return a(x, 3300) * 2.2 + b(x, 1750) * 1.8 + 0.35 * Math.sin(TAU * 260 * t) * ease(t, 0.001) * Math.exp(-95 * t); }); };
const whoosh = () => { const n = noise(41), bp = filter('band', 1.1), lp = filter('low', 0.7), D = 0.62; return make(D, (t) => { const p = t / D, env = Math.sin(Math.PI * p ** 0.62) ** 2.2; return lp(bp(n(), 380 + 2300 * Math.sin(Math.PI * p ** 0.7) ** 2), 5200) * env; }); };
/* paper: bright noise in quick uneven flutters, over a softer breath of air */
const paper = () => { const n = noise(53), m = noise(59), hi = filter('band', 0.8), air = filter('band', 0.9), D = 0.5, flicks = [0.012, 0.055, 0.088, 0.135, 0.17, 0.225, 0.29].map((at, i) => [at, [0.9, 0.55, 1, 0.6, 0.8, 0.45, 0.3][i]]); return make(D, (t) => { const flutter = flicks.reduce((s, [at, g]) => s + (t < at ? 0 : g * ease(t - at, 0.003) * Math.exp(-(t - at) * 58)), 0); return hi(n(), 4300 - 1500 * (t / D)) * flutter + air(m(), 1100 + 900 * t) * 0.42 * Math.sin(Math.PI * Math.min(1, t / D)) ** 2; }); };
/* a lock closing: two small knocks of metal, then one short clear ring that dies at once; one note, never a tune */
const lock = () => { const n = noise(83), a = filter('band', 7), b = filter('band', 5); return make(0.75, (t) => { const u = t - 0.045, x = n() * (Math.exp(-700 * t) + (u > 0 ? 0.9 * Math.exp(-500 * u) : 0)); return a(x, 2600) * 1.5 + b(x, 4700) * 1.1 + (u > 0 ? ease(u, 0.002) * ease(0.7 - u, 0.1) * (0.5 * Math.sin(TAU * 1568 * u) * Math.exp(-9 * u) + 0.2 * Math.sin(TAU * 4327 * u) * Math.exp(-17 * u) + 0.3 * Math.sin(TAU * 196 * u) * Math.exp(-26 * u)) : 0); }); };
/** Mono, 16 bits: the RIFF head and the samples. */
const wav = (x) => { const b = Buffer.alloc(44 + x.length * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + x.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(x.length * 2, 40); x.forEach((v, i) => b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), 44 + i * 2)); return b; };
const peak = (x) => x.reduce((m, v) => Math.max(m, Math.abs(v)), 0), rms = (x) => Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length);

export const makeSounds = () => {
  mkdirSync(OUT, { recursive: true });
  return Object.entries({ thump, hit, tick, whoosh, paper, lock }).map(([name, sound]) => {
    const x = sound(), last = Math.round(0.012 * RATE);
    for (let i = 0; i < last; i++) x[x.length - 1 - i] *= i / last;
    const gain = db(-4) / peak(x), y = x.map((v) => v * gain);
    if (peak(y) > 1 || !y.every(Number.isFinite)) throw new Error(`${name} does not fit in a sample`);
    writeFileSync(`${OUT}${name}.wav`, wav(y));
    return `${name} ${(x.length / RATE).toFixed(2)} s, ${(20 * Math.log10(rms(y))).toFixed(1)} dB`;
  });
};
if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(makeSounds().join('\n'));
