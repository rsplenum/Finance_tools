/**
 * The film's sounds, worked out from plain maths and written as 16-bit WAV into public/sfx: nothing is downloaded and
 * two runs give the same bytes. `npm run sfx`; the render runs it too. Where each one plays is in src/timing.ts.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const OUT = fileURLToPath(new URL('../public/sfx/', import.meta.url)), RATE = 48000, FILM = 42, TAU = Math.PI * 2;
/** The bed under the whole film, as the root mean square of its samples: low enough to leave room for a voice. */
const BED_DB = -22;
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
/* six dominoes: each knock lower and closer to the next, a semitone apart so that it sounds wrong */
const cascade = () => { const n = noise(67), bp = filter('band', 3), knocks = [0, 0.15, 0.28, 0.39, 0.48, 0.56].map((at, i) => [at, 622 / 2 ** ((i * 1.5) / 12), 0.6 + i * 0.08]); return make(0.86, (t) => { let y = 0, air = 0; for (const [at, hz, g] of knocks) if (t >= at) { const u = t - at, e = g * ease(u, 0.0015) * Math.exp(-24 * u); y += e * (Math.sin(TAU * hz * u) + 0.6 * Math.sin(TAU * hz * 1.0595 * u) + 0.25 * Math.sin(TAU * hz * 2.02 * u)); air += g * Math.exp(-150 * u); } return y * 0.5 + bp(n(), 2400) * air * 0.7; }); };
/* D, A, D, F sharp: a clean major chord, each note a moment after the last */
const chime = () => { const notes = [[587.33, 0, 1, 3], [880, 0.045, 0.75, 3.4], [1174.66, 0.09, 0.6, 3.9], [1479.98, 0.135, 0.42, 4.6]]; return make(1.9, (t) => ease(1.9 - t, 0.12) * notes.reduce((s, [hz, at, g, d]) => { const u = t - at; return u < 0 ? s : s + g * ease(u, 0.004) * Math.exp(-d * u) * (Math.sin(TAU * hz * u) + 0.16 * Math.sin(TAU * hz * 2 * u) * Math.exp(-5 * u)); }, 0)); };
/* the bed: a soft beat every second and muted notes every half second (each cut in the film falls on one), over a slow open chord */
const pulse = () => {
  const n = noise(79), lp = filter('low', 0.8), hat = filter('band', 1.4), NOTES = [293.66, 440, 369.99, 440, 293.66, 493.88, 369.99, 440], CHORD = [146.83, 220, 293.66];
  return make(FILM, (t) => {
    const beat = t % 1, half = t % 0.5, k = Math.floor(t / 0.5), hz = NOTES[k % 8], breath = 0.55 + 0.45 * Math.sin(TAU * t / 14 - 1.4);
    const low = Math.sin(TAU * 58 * beat + 1.6 * (1 - Math.exp(-30 * beat))) * ease(beat, 0.012) * Math.exp(-7 * beat);
    const pluck = lp((Math.sin(TAU * hz * half) + 0.35 * Math.sin(TAU * hz * 2 * half)) * ease(half, 0.006) * Math.exp(-11 * half), 1500);
    const pad = CHORD.reduce((s, c, i) => s + Math.sin(TAU * c * t) * (0.5 + 0.5 * Math.sin(TAU * t / (9 + i * 2.5) + i)), 0) / 3;
    return (low * 0.75 + pluck * 0.34 + pad * 0.2 * breath + hat(n(), 7200) * 0.05 * Math.exp(-60 * ((t + 0.25) % 0.5))) * ease(t, 0.8) * ease(FILM - t, 1.8);
  });
};
/** Mono, 16 bits: the RIFF head and the samples. */
const wav = (x) => { const b = Buffer.alloc(44 + x.length * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + x.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(x.length * 2, 40); x.forEach((v, i) => b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), 44 + i * 2)); return b; };
const peak = (x) => x.reduce((m, v) => Math.max(m, Math.abs(v)), 0), rms = (x) => Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length);

export const makeSounds = () => {
  mkdirSync(OUT, { recursive: true });
  return Object.entries({ thump, hit, tick, whoosh, paper, cascade, chime, pulse }).map(([name, sound]) => {
    const x = sound(), last = Math.round(0.012 * RATE);
    if (name !== 'pulse') for (let i = 0; i < last; i++) x[x.length - 1 - i] *= i / last;
    const gain = name === 'pulse' ? db(BED_DB) / rms(x) : db(-4) / peak(x), y = x.map((v) => v * gain);
    if (peak(y) > 1 || !y.every(Number.isFinite)) throw new Error(`${name} does not fit in a sample`);
    writeFileSync(`${OUT}${name}.wav`, wav(y));
    return `${name} ${(x.length / RATE).toFixed(2)} s, ${(20 * Math.log10(rms(y))).toFixed(1)} dB`;
  });
};
if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(makeSounds().join('\n'));
