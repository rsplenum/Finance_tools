/**
 * The sound of a dot film, from Rahul's own files: the music, and the voice when there is one.
 *
 *   node scripts/mix.mjs <out.m4a> --seconds 89.83 --music public/audio/dscr-music.wav [--voice public/audio/dscr-voice.wav] [--at 0] [--under 10] [--duck 2]
 *
 * With a voice, the music sits 10 dB under it (`--under`), whatever the loudness of its file, and drops further while someone speaks, then comes back in the
 * breaths. A lively track wants to be heard in the gaps: `--under 6 --duck 1.5` lets it up between the lines and holds it down under them. The
 * music starts at once, since its first beat is its first sound, and fades out over the last 1.2 seconds. The whole is brought to
 * -14 LUFS, as the home's film is; with a voice by one steady gain and a limiter, since a level that adapts lifts the music in every pause. Both files stay in `public/audio/`, which git leaves out.
 */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';

const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args[i + 1]; };
const stop = (s) => { console.error(s); process.exit(1); };
const out = args[0], music = opt('music', ''), voice = opt('voice', ''), long = Number(opt('seconds', 0)), from = Math.round(Number(opt('at', 0.3)) * 1000);
if (!out || out.startsWith('--') || !music || !(long > 0)) stop('Give the file to make, --music and --seconds (the film’s length). See the top of this script.');
if (!existsSync(music)) stop(`There is no music at ${music}. Put the file there and run this again; the film plays without sound until then.`);
if (voice && !existsSync(voice)) stop(`There is no voice at ${voice}. Leave --voice out for the music alone, or put the recording there.`);

const run = (a) => { const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-y', ...a], { encoding: 'utf8', maxBuffer: 1e8 }); if (r.status) stop(r.stderr.split('\n').slice(-6).join('\n')); return r.stderr; };
const read = (log) => JSON.parse(log.slice(log.lastIndexOf('{'), log.lastIndexOf('}') + 1)), loud = (file) => Number(read(run(['-i', file, '-af', 'loudnorm=print_format=json', '-f', 'null', '-'])).input_i);
/** How far the music goes down to sit that far under the voice, however loud its own file is. */
const under = Number(opt('under', 10)), duck = Number(opt('duck', 2)), down = voice ? (-15 - under - loud(music)).toFixed(2) : 0;
const flat = 'aresample=48000,aformat=channel_layouts=stereo', whole = `apad,atrim=0:${long}`, leave = `afade=t=out:st=${(long - 1.2).toFixed(3)}:d=1.2`;
const graph = voice
  ? `[1:a]${flat},highpass=f=70,loudnorm=I=-15:TP=-2:LRA=7,${flat},adelay=${from}|${from},${whole},asplit[say][key];[0:a]${flat},${whole},volume=${down}dB[bed];[bed][key]sidechaincompress=threshold=0.02:ratio=${duck}:attack=${duck < 2 ? 80 : 120}:release=${duck < 2 ? 500 : 700}:knee=4[low];[low]${leave}[under];[say][under]amix=inputs=2:normalize=0[mix]`
  : `[0:a]${flat},${whole},${leave}[mix]`;
const inputs = ['-i', music, ...(voice ? ['-i', voice] : [])];
const m = read(run([...inputs, '-filter_complex', `${graph};[mix]loudnorm=I=-14:TP=-2:LRA=11:print_format=json[o]`, '-map', '[o]', '-f', 'null', '-']));
const gain = (-14 - Number(m.input_i)).toFixed(2), level = voice ? `volume=${gain}dB,alimiter=limit=0.78:attack=3:release=60:level=disabled` : `loudnorm=I=-14:TP=-2:LRA=11:linear=true:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:print_format=json`;
run([...inputs, '-filter_complex', `${graph};[mix]${level},aresample=48000[o]`, '-map', '[o]', '-c:a', 'aac', '-b:a', '160k', out]);
const now = read(run(['-i', out, '-af', 'loudnorm=print_format=json', '-f', 'null', '-']));
console.log(`${out}: ${long} s, ${now.input_i} LUFS, peak ${now.input_tp} dB${voice ? ', voice over music' : ', music alone'}`);
