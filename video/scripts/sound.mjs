/**
 * Lays a recorded voice and a piece of music on a film, from its cut sheet: each line of the voice starts at its second of the film, and
 * the music keeps only the parts named, joined on the beat. Where the sheet names a `hush`, [from, to] in seconds of the film, the music is
 * heard as if through a wall, and comes back whole on the moment it ends. `even` brings a track’s soft parts up towards its loud ones.
 *
 *   node scripts/sound.mjs src/dots/films/dscr-sound.json
 *   node scripts/mix.mjs <out.m4a> --seconds 88 --music public/audio/dscr-music.wav --voice public/audio/dscr-voice.wav --at 0 --sheet src/dots/films/dscr-sound.json
 *
 * A cut falls in the quiet between two lines, with 0.1 s of it kept on each side and faded, so no word is touched (UX-121). The
 * recordings stay in `public/audio/`, which git leaves out.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

const KEPT = 0.1, JOIN = 0.06, stop = (s) => { console.error(s); process.exit(1); };
if (!process.argv[2]) stop('Name the cut sheet: node scripts/sound.mjs src/dots/films/dscr-sound.json');
const { seconds, voice, music } = JSON.parse(readFileSync(process.argv[2], 'utf8'));
for (const part of [voice, music]) if (!existsSync(part.from)) stop(`There is no file at ${part.from}. Put the recording there and run this again.`);
const run = (a) => { const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-y', ...a], { encoding: 'utf8' }); if (r.status) stop(r.stderr.split('\n').slice(-6).join('\n')); };

voice.lines.forEach((l, i) => { const next = voice.lines[i + 1], ends = l.at + l.to - l.from; if (ends + 2 * KEPT > (next?.at ?? seconds)) stop(`Line ${i + 1} ends at ${ends.toFixed(2)} s and the next starts at ${next?.at ?? seconds} s: leave more room.`); });
const says = voice.lines.map((l, i) => { const a = Math.max(0, l.from - KEPT), long = l.to + KEPT - a, late = Math.round((l.at - (l.from - a)) * 1000); return `[0:a]atrim=${a}:${l.to + KEPT},asetpts=PTS-STARTPTS,aresample=48000,afade=t=in:d=0.05,afade=t=out:st=${(long - 0.05).toFixed(3)}:d=0.05,adelay=${late}[v${i}]`; });
run(['-i', voice.from, '-filter_complex', `${says.join(';')};${says.map((_, i) => `[v${i}]`).join('')}amix=inputs=${says.length}:normalize=0:dropout_transition=0,apad,atrim=0:${seconds}[o]`, '-map', '[o]', '-ac', '1', voice.to]);

const half = JOIN / 2, last = music.keep.length - 1, parts = music.keep.map(([a, b], i) => `[0:a]atrim=${i ? a - half : a}:${i < last ? b + half : b},asetpts=PTS-STARTPTS[m${i}]`);
const joined = music.keep.slice(1).map((_, i) => `[${i ? `j${i - 1}` : 'm0'}][m${i + 1}]acrossfade=d=${JOIN}:c1=qsin:c2=qsin[j${i}]`), end = last ? `j${last - 1}` : 'm0';
const [h0, h1] = music.hush ?? [0, 0], k = `clip((t-${h0})/0.7,0,1)*clip((${h1}-t)/0.12,0,1)`, flat = `${music.even ? 'dynaudnorm=f=400:g=15:m=9,' : ''}aresample=48000,apad,atrim=0:${seconds}`;
const shape = music.hush ? `${flat},asplit[a][b];[a]volume='1-(${k})':eval=frame[open];[b]lowpass=f=420,lowpass=f=420,volume='0.9*(${k})':eval=frame[shut];[open][shut]amix=inputs=2:normalize=0[o]` : `${flat}[o]`;
run(['-i', music.from, '-filter_complex', [...parts, ...joined, `[${end}]${shape}`].join(';'), '-map', '[o]', music.to]);
console.log(`${voice.to}: ${voice.lines.length} lines; ${music.to}: ${music.keep.length} parts; both ${seconds} s.`);
