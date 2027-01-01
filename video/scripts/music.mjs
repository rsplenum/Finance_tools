/**
 * A film's own music, made by Google's Lyria from a written brief (docs/rows/FILMS.md, "The sound"; Rahul, 01-01-2027, D-UX-469).
 *
 *   node scripts/music.mjs <brief.txt> public/audio/<film>-music.wav [--takes 2] [--ref public/audio/<track>.wav] [--model lyria-4]
 *
 * The brief is kept in git as scripts/music-<film>.txt; the sound goes to public/audio/, which git leaves out. The brief gives the length, the beats a
 * minute and the second where each part begins, so the track turns where the film does. "Instrumental only, no vocals" is added when the brief does not
 * say it, since Lyria sings unless told not to. With --takes, each take is its own file (-1, -2), for Rahul to choose by ear. With --ref, an instrumental
 * track to follow in feel. Prints each take's length, its first and last sound and its loudness: the first take ever made (music-trial.txt) began with
 * 2.5 silent seconds though its brief asked for the first beat at once, so a track is cut to its first sound before it is laid under a film. A take is
 * charged: about $0.10 on 01-01-2027.
 *
 * In the cloud the session's own connection signs the request. Elsewhere set GEMINI_API_KEY; it is never written here.
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, extname, join } from 'node:path';

const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args[i + 1]; };
const stop = (s) => { console.error(s); process.exit(1); }, [brief, out] = args;
if (!brief || !out || out.startsWith('--')) stop('Give the brief and the file to make. See the top of this script.');
const words = readFileSync(brief, 'utf8').trim(), text = /instrumental only/i.test(words) ? words : `Instrumental only, no vocals. ${words}`, takes = Number(opt('takes', 1)), ref = opt('ref', ''), kind = extname(out).slice(1) || 'wav';
const input = ref ? [{ type: 'text', text }, { type: 'audio', data: readFileSync(ref).toString('base64'), mime_type: ref.endsWith('.mp3') ? 'audio/mpeg' : 'audio/wav' }] : text;
const body = join(tmpdir(), `music-${process.pid}.json`); writeFileSync(body, JSON.stringify({ model: opt('model', 'lyria-4'), input, response_format: { type: 'audio', mime_type: kind === 'mp3' ? 'audio/mpeg' : 'audio/wav' } }));
mkdirSync(dirname(out), { recursive: true });
for (let n = 1; n <= takes; n++) {
  const to = takes > 1 ? out.replace(/(\.\w+)$/, `-${n}$1`) : out;
  const r = spawnSync('curl', ['-sS', '--max-time', '400', '-X', 'POST', 'https://generativelanguage.googleapis.com/v1beta/interactions', '-H', 'Content-Type: application/json', '-H', 'Api-Revision: 2026-05-20', '-H', `x-goog-api-key: ${process.env.GEMINI_API_KEY ?? 'signed-by-the-session'}`, '-d', `@${body}`], { encoding: 'utf8', maxBuffer: 1e9 });
  let said; try { said = JSON.parse(r.stdout); } catch { rmSync(body); stop(`No answer from Lyria: ${(r.stderr || r.stdout).slice(0, 400)}`); }
  const parts = (said.steps ?? []).filter((s) => s.type === 'model_output').flatMap((s) => s.content ?? []), sound = parts.find((p) => p.type === 'audio')?.data;
  if (!sound) { rmSync(body); stop(`Lyria sent no sound: ${JSON.stringify(said.error ?? said).slice(0, 600)}`); }
  writeFileSync(to, Buffer.from(sound, 'base64'));
  const log = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', to, '-af', 'silencedetect=n=-45dB:d=0.3,loudnorm=print_format=json', '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 1e8 }).stderr;
  const first = /silence_start: 0\b(?!\.\d)[\s\S]*?silence_end: ([\d.]+)/.exec(log)?.[1] ?? '0', last = [...log.matchAll(/silence_start: ([\d.]+)/g)].at(-1)?.[1];
  console.log(`${to}: ${/Duration: ([\d:.]+)/.exec(log)?.[1] ?? '?'}, ${/"input_i" : "([-\d.]+)"/.exec(log)?.[1] ?? '?'} LUFS, sound from ${Number(first).toFixed(2)} s${last && Number(last) > Number(first) ? ` to ${Number(last).toFixed(2)} s` : ''}, id ${said.id ?? 'none'}`);
  for (const p of parts) if (p.type === 'text' && p.text) console.log(p.text.trim().split('\n').slice(0, 24).join('\n'));
}
rmSync(body);
